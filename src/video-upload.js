// ویدیوی پیوست‌شده توسط دبیر: انتخاب فایل از گوشی، ذخیره تکه‌تکه در D1
// (همان الگوی عکس‌های مقاله) و سرو با پشتیبانی Range برای پخش در مرورگر
// و آیفون. تا امروز هیچ مسیر انتخاب/بارگذاری ویدیو در پنل وجود نداشت؛
// صفحه «تولید کلیپ تحلیلی» فقط درخواست ساخت کلیپ با هوش مصنوعی است.
import { bytesToArrayBuffer, storedImageToBytes } from "./images.js";

export const VIDEO_MAX_BYTES = 25 * 1024 * 1024;
export const VIDEO_CHUNK_BYTES = 512 * 1024;
export const VIDEO_TYPES = Object.freeze({
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm"
});

// قالب از روی محتوای فایل سنجیده می‌شود، نه فقط پسوند یا نوع اعلام‌شده:
// MP4/MOV با جعبه ftyp آغاز می‌شوند و WebM با سرآیند EBML.
export function detectVideoMime(bytes) {
  if (!bytes || bytes.length < 12) return null;
  const box = String.fromCharCode(...bytes.slice(4, 8));
  if (box === "ftyp") {
    const brand = String.fromCharCode(...bytes.slice(8, 12)).toLowerCase();
    return brand.startsWith("qt") ? "video/quicktime" : "video/mp4";
  }
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm";
  return null;
}

export function videoStorageKey(videoUrl) {
  const value = String(videoUrl || "").trim();
  const prefix = "https://faslesevom.ir/media-video/";
  return value.startsWith(prefix) ? value.slice(prefix.length) || null : null;
}

export function articleVideoInsertStatements(db, { key, articleId, mime, bytes, createdAt, createdBy = null }) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const statements = [db.prepare("INSERT INTO article_videos (storage_key,article_id,mime_type,byte_size,created_at,created_by) VALUES (?,?,?,?,?,?)")
    .bind(key, articleId, mime, view.length, createdAt, createdBy)];
  for (let offset = 0, index = 0; offset < view.length; offset += VIDEO_CHUNK_BYTES, index++) {
    statements.push(db.prepare("INSERT INTO article_video_chunks (storage_key,chunk_index,video_data) VALUES (?,?,?)")
      .bind(key, index, bytesToArrayBuffer(view.slice(offset, offset + VIDEO_CHUNK_BYTES))));
  }
  return statements;
}

export function articleVideoDeleteStatements(db, key) {
  return [
    db.prepare("DELETE FROM article_video_chunks WHERE storage_key=?").bind(key),
    db.prepare("DELETE FROM article_videos WHERE storage_key=?").bind(key)
  ];
}

// تجزیه سرآیند Range؛ فقط یک بازه پذیرفته می‌شود (رفتار مرورگرها و آیفون).
export function parseVideoRange(header, total) {
  if (!header || !total) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!match) return null;
  let start, end;
  if (match[1] === "") {
    const suffix = Number(match[2]);
    if (!suffix) return null;
    start = Math.max(0, total - suffix);
    end = total - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? total - 1 : Math.min(Number(match[2]), total - 1);
  }
  if (start > end || start >= total) return { unsatisfiable: true };
  return { start, end };
}

export async function serveArticleVideo(request, env, key) {
  if (!key || key.includes("..") || key.startsWith("/") || key.length > 500) {
    return new Response("نشانی ویدیو معتبر نیست.", { status: 400 });
  }
  let stored;
  try {
    stored = await env.DB.prepare("SELECT mime_type, byte_size FROM article_videos WHERE storage_key=?").bind(key).first();
  } catch (error) {
    console.error("D1 video read failed", error);
    return new Response("فضای ویدیو موقتاً در دسترس نیست.", { status: 503 });
  }
  if (!stored) return new Response("ویدیو پیدا نشد.", { status: 404 });
  const total = Number(stored.byte_size) || 0;
  const range = parseVideoRange(request.headers.get("range"), total);
  const headers = new Headers({
    "content-type": stored.mime_type,
    "cache-control": "public, max-age=31536000, immutable",
    "x-content-type-options": "nosniff",
    "accept-ranges": "bytes",
    "content-security-policy": "default-src 'none'; sandbox"
  });
  if (range && range.unsatisfiable) {
    headers.set("content-range", `bytes */${total}`);
    return new Response(null, { status: 416, headers });
  }
  const start = range ? range.start : 0;
  const end = range ? range.end : total - 1;
  headers.set("content-length", String(end - start + 1));
  if (range) headers.set("content-range", `bytes ${start}-${end}/${total}`);
  if (request.method === "HEAD") return new Response(null, { status: range ? 206 : 200, headers });
  const firstChunk = Math.floor(start / VIDEO_CHUNK_BYTES);
  const lastChunk = Math.floor(end / VIDEO_CHUNK_BYTES);
  const rows = await env.DB.prepare("SELECT chunk_index, video_data FROM article_video_chunks WHERE storage_key=? AND chunk_index BETWEEN ? AND ? ORDER BY chunk_index")
    .bind(key, firstChunk, lastChunk).all().catch(() => null);
  const parts = (rows && rows.results || []).map((row) => storedImageToBytes(row.video_data)).filter(Boolean);
  if (!parts.length) return new Response("ویدیو پیدا نشد.", { status: 404 });
  const joined = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) { joined.set(part, offset); offset += part.length; }
  const sliceStart = start - firstChunk * VIDEO_CHUNK_BYTES;
  const body = joined.slice(sliceStart, sliceStart + (end - start + 1));
  return new Response(body, { status: range ? 206 : 200, headers });
}
