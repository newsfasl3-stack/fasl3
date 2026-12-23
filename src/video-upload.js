// ویدیوی پیوست‌شده توسط دبیر: انتخاب فایل از گوشی، ذخیره تکه‌تکه در D1
// (همان الگوی عکس‌های مقاله) و سرو با پشتیبانی Range برای پخش در مرورگر
// و آیفون. تا امروز هیچ مسیر انتخاب/بارگذاری ویدیو در پنل وجود نداشت؛
// صفحه «تولید کلیپ تحلیلی» فقط درخواست ساخت کلیپ با هوش مصنوعی است.
import { bytesToArrayBuffer, storedImageToBytes } from "./images.js";

export const VIDEO_MAX_BYTES = 300 * 1024 * 1024;
// هر درخواست بارگذاری ۸ مگابایت است و پنل چهار تکه را موازی می‌فرستد تا
// گوشی هنگام ذخیره هر تکه در سرور بیکار نماند؛ از سقف بدنه درخواست
// Cloudflare (۱۰۰ مگابایت) هم بسیار پایین‌تر است و قطع اینترنت فقط همان
// تکه را عقب می‌اندازد. ذخیره نهایی در D1 با تکه‌های نیم‌مگابایتی است.
export const VIDEO_UPLOAD_CHUNK_BYTES = 8 * 1024 * 1024;
export const VIDEO_UPLOAD_PARALLEL = 4;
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

// اندازه تکه هر نشست در خود نشست ثبت می‌شود تا بارگذاری ادامه‌پذیری که با
// تکه ۴ مگابایتی آغاز شده، با همان اندازه تمام شود و تکه‌های رسیده گم نشوند.
export function videoUploadPlan(byteSize, chunkBytes = VIDEO_UPLOAD_CHUNK_BYTES) {
  const size = Number(byteSize) || 0;
  const chunk = Number(chunkBytes) > 0 ? Number(chunkBytes) : VIDEO_UPLOAD_CHUNK_BYTES;
  const totalChunks = Math.ceil(size / chunk);
  return { byteSize: size, chunkBytes: chunk, totalChunks,
    chunkLength: (index) => index < 0 || index >= totalChunks ? 0 : Math.min(chunk, size - index * chunk) };
}

// نگاشت تکه بارگذاری به ردیف‌های ذخیره نیم‌مگابایتی D1.
export function videoChunkStorageRange(index, chunkBytes = VIDEO_UPLOAD_CHUNK_BYTES) {
  const per = (Number(chunkBytes) > 0 ? Number(chunkBytes) : VIDEO_UPLOAD_CHUNK_BYTES) / VIDEO_CHUNK_BYTES;
  return { first: index * per, count: per };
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
  // پخش جریانی: هر تکه نیم‌مگابایتی جدا خوانده و فرستاده می‌شود تا ویدیوی
  // ۲۲۶ مگابایتی در حافظه Worker یکجا ساخته نشود.
  let chunkIndex = firstChunk;
  const stream = new ReadableStream({
    async pull(controller) {
      if (chunkIndex > lastChunk) { controller.close(); return; }
      const row = await env.DB.prepare("SELECT video_data FROM article_video_chunks WHERE storage_key=? AND chunk_index=?")
        .bind(key, chunkIndex).first().catch(() => null);
      const bytes = row ? storedImageToBytes(row.video_data) : null;
      if (!bytes || !bytes.length) { controller.error(new Error("video chunk missing")); return; }
      const chunkStart = chunkIndex * VIDEO_CHUNK_BYTES;
      const from = Math.max(0, start - chunkStart);
      const to = Math.min(bytes.length, end - chunkStart + 1);
      controller.enqueue(bytes.slice(from, to));
      chunkIndex++;
      if (chunkIndex > lastChunk) controller.close();
    }
  });
  return new Response(stream, { status: range ? 206 : 200, headers });
}
