// آوردن ویدیو از پیوند اشتراک در پس‌زمینه سرور. دبیر پیوند iCloud یا
// Google Drive یا فضای فایل را در پنل می‌گذارد و صفحه را ترک می‌کند؛
// کرون دقیقه‌ای فایل را بازه‌ای (Range) می‌گیرد، در همان ذخیره تکه‌تکه
// ویدیو می‌نشاند و به خبر/پیش‌نویس وصل می‌کند. هیچ دسترسی به حساب
// خصوصی کاربر نیست؛ فقط پیوندی گرفته می‌شود که خودش داده است.
import { VIDEO_MAX_BYTES, VIDEO_TYPES, VIDEO_CHUNK_BYTES, detectVideoMime, videoStorageKey, articleVideoDeleteStatements } from "./video-upload.js";
import { bytesToArrayBuffer, storedImageToBytes } from "./images.js";

export const VIDEO_IMPORT_STEP_BYTES = 32 * 1024 * 1024;

function hostBlocked(hostname) {
  const host = String(hostname || "").toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (host === "faslesevom.ir" || host.endsWith(".faslesevom.ir")) return true;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) return true; // نشانی IP مستقیم پذیرفته نیست
  if (host.includes(":")) return true; // IPv6
  return false;
}

// پیوند اشتراک رایج به پیوند دانلود مستقیم برگردانده می‌شود؛ بقیه همان
// پیوند کاربر است و هدایت‌هایش هنگام گرفتن با همان بررسی امنیت دنبال می‌شود.
export function normalizeVideoImportUrl(raw) {
  let url;
  try { url = new URL(String(raw || "").trim()); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  if (hostBlocked(url.hostname)) return null;
  const host = url.hostname.toLowerCase();
  if (host === "drive.google.com" || host === "docs.google.com") {
    const match = url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
    const id = (match && match[1]) || url.searchParams.get("id");
    if (id && /^[A-Za-z0-9_-]+$/.test(id)) {
      return "https://drive.google.com/uc?export=download&confirm=t&id=" + id;
    }
    return null;
  }
  if (host.endsWith("dropbox.com")) {
    url.searchParams.set("dl", "1");
    return url.toString();
  }
  return url.toString();
}

export function videoImportProgress(row) {
  const total = Number(row && row.byte_size) || 0;
  const fetched = Number(row && row.fetched_bytes) || 0;
  return {
    status: row ? row.status : null,
    byte_size: total || null,
    fetched_bytes: fetched,
    percent: total ? Math.min(100, Math.floor(fetched / total * 100)) : null,
    error: row ? row.error : null
  };
}

async function fetchRange(url, start, end, fetchImpl) {
  let current = url;
  for (let hop = 0; hop <= 5; hop++) {
    const res = await fetchImpl(current, {
      method: "GET",
      redirect: "manual",
      headers: { range: "bytes=" + start + "-" + end, "user-agent": "FaslSevomVideoImport/1.0" }
    });
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) throw new Error("پیوند فایل به جایی هدایت نشد؛ پیوند اشتراک را بررسی کنید.");
      const next = new URL(location, current);
      if (next.protocol !== "https:" || next.username || next.password || hostBlocked(next.hostname)) {
        throw new Error("پیوند فایل به نشانی نامعتبر هدایت شد؛ پیوند اشتراک را بررسی کنید.");
      }
      current = next.toString();
      continue;
    }
    return { res, finalUrl: current };
  }
  throw new Error("پیوند فایل بیش از حد هدایت شد؛ پیوند مستقیم‌تری بگذارید.");
}

async function readLimited(res, limit) {
  if (!res.body || typeof res.body.getReader !== "function") {
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.slice(0, limit);
  }
  const reader = res.body.getReader();
  const parts = [];
  let total = 0;
  while (total < limit) {
    const { done, value } = await reader.read();
    if (done) break;
    const take = value.slice(0, limit - total);
    parts.push(take);
    total += take.length;
  }
  try { await reader.cancel(); } catch {}
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out;
}

function parseTotal(res, start) {
  const range = res.headers.get("content-range") || "";
  const match = range.match(/\/(\d+)\s*$/);
  if (match) return Number(match[1]);
  if (start === 0 && res.status === 200) {
    const length = Number(res.headers.get("content-length")) || 0;
    if (length) return length;
  }
  return 0;
}

const stamp = () => new Date().toISOString();
const uid = () => (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));

// یک گام از یک آوردن: تا ۳۲ مگابایت گرفته و ذخیره می‌شود. کرون دقیقه‌ای
// این را صدا می‌زند؛ ویدیوی ۲۲۶ مگابایتی در حدود هشت گام تمام می‌شود و
// دبیر در این مدت روی صفحه نمی‌ماند.
export async function processVideoImportStep(env, row, fetchImpl = fetch) {
  const start = Number(row.fetched_bytes) || 0;
  const knownTotal = Number(row.byte_size) || 0;
  const end = knownTotal ? Math.min(knownTotal - 1, start + VIDEO_IMPORT_STEP_BYTES - 1) : start + VIDEO_IMPORT_STEP_BYTES - 1;
  const { res, finalUrl } = await fetchRange(row.final_url || row.source_url, start, end, fetchImpl);
  if (res.status === 416 && knownTotal && start >= knownTotal) return finishImport(env, row);
  if (res.status !== 206 && res.status !== 200) {
    throw new Error("گرفتن فایل از پیوند انجام نشد (خطای " + res.status + ")؛ پیوند اشتراک باید برای هر کس که پیوند را دارد باز باشد.");
  }
  if (start > 0 && res.status === 200) {
    throw new Error("سرور این پیوند فایل را تکه‌تکه نمی‌دهد؛ پیوند iCloud یا Google Drive یا فضای فایل دیگری بگذارید.");
  }
  const total = knownTotal || parseTotal(res, start);
  if (!total) throw new Error("حجم فایل از پیوند خوانده نشد؛ پیوند مستقیم دانلود فایل را بگذارید.");
  if (total > VIDEO_MAX_BYTES) {
    throw new Error("حجم ویدیوی این پیوند " + (total / 1048576).toFixed(1).replace(".", "٫") + " مگابایت و از سقف ۳۰۰ مگابایت بیشتر است.");
  }
  const want = Math.min(VIDEO_IMPORT_STEP_BYTES, total - start);
  const bytes = await readLimited(res, want);
  if (!bytes.length) throw new Error("از پیوند فایل چیزی خوانده نشد؛ پیوند اشتراک را بررسی کنید.");
  let mime = row.mime_type;
  if (start === 0) {
    mime = detectVideoMime(bytes);
    if (!mime || !VIDEO_TYPES[mime]) throw new Error("این پیوند ویدیوی MP4، MOV یا WebM نیست؛ پیوند خود فایل ویدیو را بگذارید.");
  }
  const statements = [];
  for (let offset = 0, i = 0; offset < bytes.length; offset += VIDEO_CHUNK_BYTES, i++) {
    const chunkIndex = Math.floor((start + offset) / VIDEO_CHUNK_BYTES);
    statements.push(env.DB.prepare("INSERT OR REPLACE INTO article_video_chunks (storage_key,chunk_index,video_data) VALUES (?,?,?)")
      .bind(row.storage_key, chunkIndex, bytesToArrayBuffer(bytes.slice(offset, offset + VIDEO_CHUNK_BYTES))));
  }
  const fetched = start + bytes.length;
  statements.push(env.DB.prepare("UPDATE article_video_imports SET status='fetching',final_url=?,mime_type=?,byte_size=?,fetched_bytes=?,error=NULL,updated_at=? WHERE import_id=?")
    .bind(finalUrl, mime, total, fetched, stamp(), row.import_id));
  await env.DB.batch(statements);
  const updated = { ...row, final_url: finalUrl, mime_type: mime, byte_size: total, fetched_bytes: fetched, status: "fetching" };
  if (fetched >= total) return finishImport(env, updated);
  return { status: "fetching", fetched_bytes: fetched, byte_size: total };
}

async function finishImport(env, row) {
  const total = Number(row.byte_size) || 0;
  const sum = await env.DB.prepare("SELECT COALESCE(SUM(LENGTH(video_data)),0) AS total FROM article_video_chunks WHERE storage_key=?")
    .bind(row.storage_key).first().catch(() => null);
  if (!sum || Number(sum.total) !== total) {
    throw new Error("حجم ویدیوی گرفته‌شده کامل نیست؛ آوردن از پیوند دوباره تلاش می‌شود.");
  }
  const head = await env.DB.prepare("SELECT video_data FROM article_video_chunks WHERE storage_key=? AND chunk_index=0")
    .bind(row.storage_key).first().catch(() => null);
  const mime = head ? detectVideoMime(storedImageToBytes(head.video_data)) : null;
  if (!mime || !VIDEO_TYPES[mime]) throw new Error("قالب ویدیوی گرفته‌شده شناخته نشد.");
  const article = await env.DB.prepare("SELECT id,video_url FROM articles WHERE id=?").bind(row.article_id).first();
  if (!article) throw new Error("مطلب این ویدیو پیدا نشد.");
  const videoUrl = "https://faslesevom.ir/media-video/" + row.storage_key;
  await env.DB.batch([
    env.DB.prepare("INSERT OR REPLACE INTO article_videos (storage_key,article_id,mime_type,byte_size,created_at,created_by) VALUES (?,?,?,?,?,?)")
      .bind(row.storage_key, row.article_id, mime, total, stamp(), row.created_by),
    env.DB.prepare("UPDATE articles SET video_url=?,video_mime=?,video_caption=?,updated_at=? WHERE id=?")
      .bind(videoUrl, mime, row.caption || null, stamp(), row.article_id),
    env.DB.prepare("UPDATE article_video_imports SET status='done',mime_type=?,fetched_bytes=?,error=NULL,updated_at=? WHERE import_id=?")
      .bind(mime, total, stamp(), row.import_id)
  ]);
  const previousKey = videoStorageKey(article.video_url);
  if (previousKey && previousKey !== row.storage_key) {
    await env.DB.batch(articleVideoDeleteStatements(env.DB, previousKey)).catch(() => {});
  }
  await env.DB.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES (?,?,?,?,?,?)")
    .bind(uid(), row.created_by || null, "article_video_imported_from_link", "article", row.article_id,
      JSON.stringify({ mime, size: total, import_id: row.import_id })).run().catch(() => {});
  return { status: "done", fetched_bytes: total, byte_size: total, video_url: videoUrl };
}

export async function processPendingVideoImports(env, { limit = 2 } = {}) {
  if (!env.DB) return { processed: 0 };
  const rows = await env.DB.prepare(
    "SELECT * FROM article_video_imports WHERE status IN ('queued','fetching') ORDER BY created_at ASC LIMIT ?"
  ).bind(limit).all().catch(() => null);
  let processed = 0;
  for (const row of (rows && rows.results) || []) {
    try {
      await processVideoImportStep(env, row);
      processed++;
    } catch (error) {
      const message = String(error && error.message || error).slice(0, 300);
      // خطای قطعی پیوند/قالب/حجم دوباره تلاش نمی‌شود؛ خطای گذرا در گام
      // بعدی کرون از همان‌جا ادامه پیدا می‌کند و وضعیت در پیش‌نویس دیده می‌شود.
      const fatal = /پیوند|قالب|سقف|حجم ویدیوی این پیوند|تکه‌تکه نمی‌دهد/.test(message);
      await env.DB.prepare("UPDATE article_video_imports SET status=?,error=?,updated_at=? WHERE import_id=?")
        .bind(fatal ? "failed" : "fetching", message, stamp(), row.import_id).run().catch(() => {});
      if (fatal) {
        await env.DB.batch(articleVideoDeleteStatements(env.DB, row.storage_key)).catch(() => {});
      }
      processed++;
    }
  }
  return { processed };
}
