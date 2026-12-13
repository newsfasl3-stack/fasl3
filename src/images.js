// افزودن خودکار تصویر آرشیوی با مجوز آزاد به خبرهای منتشرشده فاقد تصویر.
// فقط مطالبی که در IMAGE_PLAN آمده‌اند بررسی می‌شوند؛ منبع تصویر Wikimedia Commons است و فقط مجوزهای آزاد پذیرفته می‌شوند.
// ورودی پین‌شده ({pin, alt}) فایل دقیق و از پیش بررسی‌شده را می‌گیرد و اگر عکس فعلی همان پین نباشد، آن را جایگزین می‌کند؛ برای آن‌ها جست‌وجوی جایگزین (FALLBACK) انجام نمی‌شود.
import { IMAGE_PLAN, FALLBACK } from "./image-plan.js";

const UA = "Fasl3ImageBot/1.0 (https://faslesevom.ir/)";
const API = "https://commons.wikimedia.org/w/api.php";
const NEGATIVE = " -nude -naked -erotic -dead -corpse -victim -killed -fatal -blood";
const MAX_BYTES = 1024 * 1024;
const MIN_BYTES = 5000;
const DOWNLOADS_PER_ARTICLE = 3;
// در هر اجرا فقط یک گام جست‌وجو برای هر خبر برداشته می‌شود؛ پیش‌تر در هر دور
// ۶ گام مصرف می‌شد و خبر پس از یک دور ناموفق برای همیشه «تمام‌شده» تلقی می‌شد.
// سقف دورها هم بالا رفت تا همه گام‌ها (عبارت‌های پیش‌نویس + جایگزین) فرصت
// آزمایش پیدا کنند.
const STEPS_PER_RUN = 1;
const MAX_NOT_FOUND_RUNS = 12;
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const LICENSE_OK = /^(CC0|CC BY(-SA)? [\d.]+|Public domain|PD\b)/i;
const LICENSE_BAD = /(^|[-\s])(NC|ND)([-\s]|$)|GFDL|fair use|non-?free|copyrighted/i;
const BAD_TITLE = /(logo|flag of|coat of arms|\bmap\b|icon|diagram|chart|poster|screenshot|stamp|\.svg|cartoon|drawing|illustration|painting|portrait|bust of)/i;
// سیاست تصویر (گزینه ۱ مصوب): جست‌وجوی خودکار فقط نامزد بدون شخص می‌پذیرد،
// چون کنترل خودکار حجاب/چهره کودک قابل اتکا نیست. این فیلتر متادیتایی است و
// محدودیتش صادقانه همین است: اگر متادیتای فایل حضور شخص را ذکر نکند، ممکن
// است عبور کند؛ برای همین عنوان/توضیح/دسته‌های کامنز همه بررسی می‌شوند و
// تصویر پین‌شده انسانی (بررسی‌شده) از این رد معاف است.
const PERSON_METADATA = /\b(woman|women|man|men|people|person|persons|child|children|girl|girls|boy|boys|crowd|worker|workers|student|students|female|male|family|families|protester|protesters|demonstrator|demonstrators)\b/i;
export const hasPersonMetadata = (value) => PERSON_METADATA.test(String(value || ""));

const HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: HEADERS });
const enc = new TextEncoder();
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (s.length % 4)) % 4)), (c) => c.charCodeAt(0));
const uid = () => crypto.randomUUID();
const stamp = () => new Date().toISOString();

// D1 برای ستون BLOB نوع ArrayBuffer را مستند کرده است؛ همیشه برش دقیق
// بافر را بایند کن. (نکته: علت خرابی عکس‌ها در آذر ۱۴۰۵ مسیر نوشتن نبود؛
// D1 مقدار BLOB را به‌صورت آرایه‌ای از اعداد برمی‌گرداند و عبور مستقیم آن
// از new Response در ورکر بدنه صفر بایت می‌دهد — برای همین خواندن باید با
// storedImageToBytes نرمال شود.)
export function bytesToArrayBuffer(bytes) {
  if (!bytes) return null;
  if (bytes instanceof ArrayBuffer) return bytes.byteLength ? bytes : null;
  if (ArrayBuffer.isView(bytes)) {
    const buf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    return buf.byteLength ? buf : null;
  }
  return null;
}

// D1 ستون BLOB را به‌صورت آرایه‌ای از اعداد برمی‌گرداند، نه ArrayBuffer؛
// پیش از ساختن Response باید به Uint8Array برگردد، وگرنه بدنه به‌صورت
// رشته‌ای از اعداد («255,216,...») برگردانده می‌شود.
export function storedImageToBytes(value) {
  if (!value) return null;
  if (value instanceof ArrayBuffer) return value.byteLength ? new Uint8Array(value) : null;
  if (value instanceof Uint8Array) return value.length ? value : null;
  if (Array.isArray(value)) return value.length ? new Uint8Array(value) : null;
  return null;
}

// کلید ذخیره‌سازی تصویر را از نشانی /media/ استخراج می‌کند؛ هم دامنه تازه
// (faslesevom.ir) و هم دامنه پیشین (dlf.ir) پذیرفته می‌شوند تا تصویرهای
// ذخیره‌شده با نشانی قدیمی هنگام جایگزینی عکس، درست پاک شوند.
export function mediaStorageKey(imageUrl) {
  const value = String(imageUrl || "").trim();
  for (const prefix of ["https://faslesevom.ir/media/", "https://dlf.ir/media/"]) {
    if (value.startsWith(prefix)) return value.slice(prefix.length) || null;
  }
  return null;
}

// نشانی صفحه پرونده کامنز را به نشانی فایل (بندانگشتی ۱۲۸۰ پیکسل) تبدیل
// می‌کند تا بتوان تصویر اصلی را دوباره گرفت؛ برای نشانی غیرکامنی null.
export function commonsFileUrl(descriptionUrl) {
  const m = /^https:\/\/commons\.wikimedia\.org\/wiki\/File:(.+)$/i.exec(String(descriptionUrl || "").trim());
  if (!m) return null;
  let name;
  try { name = decodeURIComponent(m[1]); } catch { return null; }
  if (!name) return null;
  return "https://commons.wikimedia.org/wiki/Special:FilePath/" + encodeURIComponent(name) + "?width=1280";
}
const clamp = (value, fallback, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= min ? Math.min(Math.floor(n), max) : fallback;
};
const strip = (html) => String(html || "").replace(/<[^>]*>/g, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#0?39;/gi, "'").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const termsRe = (terms) => new RegExp("\\b(" + terms.map(escapeRe).join("|") + ")", "i");

function signatureOK(mime, b) {
  const s = (from, to) => String.fromCharCode(...b.slice(from, to));
  return (mime === "image/jpeg" && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
    (mime === "image/png" && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) ||
    (mime === "image/webp" && s(0, 4) === "RIFF" && s(8, 12) === "WEBP");
}

async function searchCommons(query) {
  const url = new URL(API);
  url.search = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", origin: "*",
    generator: "search", gsrsearch: query + " filetype:bitmap" + NEGATIVE, gsrnamespace: "6", gsrlimit: "20",
    prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280",
    iiextmetadatafilter: "LicenseShortName|Artist|ImageDescription|ObjectName|Restrictions|Categories"
  }).toString();
  const response = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Commons پاسخ " + response.status + " داد.");
  const data = await response.json();
  return (data.query && data.query.pages ? data.query.pages : []).slice().sort((a, b) => (a.index || 0) - (b.index || 0));
}

// دریافت یک فایل دقیق از کامنز با نشانی صفحهٔ آن (برای ورودی‌های پین‌شده).
// برمی‌گرداند: شیء صفحهٔ API، یا null اگر نشانی معتبر نیست یا فایل در کامنز نیست.
export async function fetchCommonsFile(pinUrl) {
  let title;
  try {
    const u = new URL(pinUrl);
    if (u.hostname !== "commons.wikimedia.org") return null;
    const m = decodeURIComponent(u.pathname).match(/^\/wiki\/(File:.+)$/);
    if (!m) return null;
    title = m[1];
  } catch {
    return null;
  }
  const url = new URL(API);
  url.search = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", origin: "*",
    titles: title, prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280",
    iiextmetadatafilter: "LicenseShortName|Artist|ImageDescription|ObjectName|Restrictions|Categories"
  }).toString();
  const response = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Commons پاسخ " + response.status + " داد.");
  const data = await response.json();
  const pages = (data.query && data.query.pages) || [];
  return pages.find((p) => !p.missing) || null;
}

export function evaluate(page, re, used, opts = {}) {
  const info = page.imageinfo && page.imageinfo[0];
  if (!info) return "no_info";
  const meta = info.extmetadata || {};
  const val = (k) => strip(meta[k] && meta[k].value);
  if (!/^image\/(jpeg|png|webp)$/.test(info.mime || "")) return "mime";
  const w = Number(info.width), h = Number(info.height);
  if (!(w >= 1000 && h > 0)) return "small";
  const ratio = w / h;
  if (ratio < 1.25 || ratio > 2.2) return "ratio";
  const license = val("LicenseShortName");
  if (!LICENSE_OK.test(license) || LICENSE_BAD.test(license)) return "license";
  if (val("Restrictions")) return "restrictions";
  const publicDomain = /^(CC0|Public domain|PD\b)/i.test(license);
  const artist = val("Artist");
  if (!publicDomain && (!artist || /^unknown/i.test(artist))) return "no_artist";
  if (BAD_TITLE.test(page.title || "")) return "title";
  const haystack = [page.title, val("ObjectName"), val("ImageDescription"), val("Categories")].join(" ").toLowerCase();
  if (/nudity|sexual|erotic/.test(haystack)) return "sensitive";
  if (!opts.pinned && PERSON_METADATA.test(haystack)) return "person";
  if (!re.test(haystack)) return "irrelevant";
  if (!info.thumburl || !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(info.thumburl)) return "no_thumb";
  if (!info.descriptionurl || used.has(info.descriptionurl)) return "used";
  return null;
}

export async function downloadImageFile(url) {
  const response = await fetch(url, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("دریافت تصویر " + response.status);
  const mime = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!EXT[mime]) throw new Error("قالب تصویر پشتیبانی نمی‌شود");
  if (Number(response.headers.get("content-length") || 0) > MAX_BYTES) throw new Error("حجم تصویر زیاد است");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length < MIN_BYTES || bytes.length > MAX_BYTES) throw new Error("حجم تصویر مجاز نیست");
  if (!signatureOK(mime, bytes)) throw new Error("محتوای تصویر با قالب آن مطابقت ندارد");
  return { mime, bytes };
}

// فقط نشانی‌های نامزدهای همین جست‌وجو بررسی می‌شوند، نه کل جدول مقالات.
export async function usedImageSourceUrls(env, urls) {
  const unique = [...new Set((urls || []).filter(Boolean))];
  const used = new Set();
  for (let offset = 0; offset < unique.length; offset += 50) {
    const chunk = unique.slice(offset, offset + 50);
    const rows = await env.DB.prepare(
      "SELECT image_source_url FROM articles WHERE image_source_url IN (" + chunk.map(() => "?").join(",") + ")"
    ).bind(...chunk).all();
    for (const row of rows.results || []) used.add(row.image_source_url);
  }
  return used;
}

export async function attachRelevantImageWithResult(env, article, queries, alt) {
  const candidates = (Array.isArray(queries) ? queries : [queries]).map((q) => strip(q).slice(0, 120)).filter(Boolean).slice(0, 3);
  if (!candidates.length) return { ok: false, code: "IMAGE_QUERY_MISSING", reason: "برای خبر عبارت جست‌وجوی تصویر تولید نشده است؛ بدون عبارت معتبر تصویر جایگزین انتخاب نشد." };
  const used = new Set();
  const rejected = {};
  let foundPages = 0, eligibleFiles = 0, searchError = "", lastFileError = "";
  for (const query of candidates) {
    const terms = query.split(/\s+/).filter((x) => x.length > 2).slice(0, 8);
    if (!terms.length) continue;
    const re = termsRe(terms);
    let pages;
    try { pages = await searchCommons(query); }
    catch (error) { searchError = String(error && error.message || error).slice(0, 180); continue; }
    foundPages += pages.length;
    try {
      for (const url of await usedImageSourceUrls(env, pages.map((page) => page.imageinfo?.[0]?.descriptionurl))) used.add(url);
    } catch {
      return { ok: false, code: "IMAGE_LOOKUP_FAILED", reason: "فهرست تصاویر استفاده‌شده قابل بررسی نبود؛ برای جلوگیری از پیوست نامطمئن، تصویر ذخیره نشد." };
    }
    for (const page of pages) {
      const reason = evaluate(page, re, used);
      if (reason) { rejected[reason] = (rejected[reason] || 0) + 1; continue; }
      eligibleFiles++;
      try {
        const file = await downloadImageFile(page.imageinfo[0].thumburl);
        const image = await attach(env, article, page, file,
          strip(alt).slice(0, 240) || ("تصویر آرشیوی مرتبط با " + article.title).slice(0, 240));
        return { ok: true, image };
      } catch (error) {
        lastFileError = String(error && error.message || error).slice(0, 180);
        rejected.download_or_save_failed = (rejected.download_or_save_failed || 0) + 1;
        console.error("دریافت یا ذخیره تصویر مرتبط ناموفق:", article.id, lastFileError);
      }
    }
  }
  if (!foundPages && searchError) return { ok: false, code: "IMAGE_SEARCH_FAILED", reason: "جست‌وجوی تصویر در Wikimedia Commons با خطا روبه‌رو شد: " + searchError };
  if (!foundPages) return { ok: false, code: "IMAGE_NOT_FOUND", reason: "برای عبارت‌های جست‌وجوی این خبر تصویری در Wikimedia Commons پیدا نشد؛ تصویر عمومی یا نامرتبط جایگزین نشد." };
  if (eligibleFiles && lastFileError) return { ok: false, code: "IMAGE_DOWNLOAD_OR_SAVE_FAILED", reason: "تصویر مرتبط با مجوز قابل قبول پیدا شد، اما دریافت یا ذخیره آن ناموفق بود: " + lastFileError };
  const reasons = [];
  if (rejected.license) reasons.push("مجوز آزاد قابل قبول احراز نشد");
  if (rejected.restrictions) reasons.push("محدودیت استفاده ثبت شده بود");
  if (rejected.no_artist) reasons.push("اطلاعات پدیدآورنده برای انتساب مجوز کافی نبود");
  if (rejected.irrelevant) reasons.push("تطبیق موضوعی کافی نبود");
  if (rejected.small || rejected.ratio || rejected.mime || rejected.no_info || rejected.no_thumb) reasons.push("مشخصات فنی تصویر با معیارهای آرشیو سازگار نبود");
  if (rejected.sensitive || rejected.title) reasons.push("محتوا یا عنوان فایل برای استفاده خبری مناسب نبود");
  if (rejected.person) reasons.push("تصویر دارای شخص بود و جست‌وجوی خودکار فقط تصویر بدون شخص می‌پذیرد");
  if (rejected.used) reasons.push("تصویر قبلاً در پرونده دیگری استفاده شده بود");
  return {
    ok: false,
    code: rejected.license || rejected.restrictions ? "IMAGE_LICENSE_NOT_VALID" : rejected.irrelevant ? "IMAGE_NOT_RELEVANT" : "IMAGE_CANDIDATES_REJECTED",
    reason: "تصاویر یافت‌شده پس از کنترل رد شدند: " + (reasons.join("؛ ") || "هیچ نامزد واجد شرایطی باقی نماند") + "؛ تصویر پیوست نشد."
  };
}

export async function attachRelevantImage(env, article, queries, alt) {
  const result = await attachRelevantImageWithResult(env, article, queries, alt);
  return result.ok ? result.image : null;
}

export async function attach(env, article, candidate, file, alt) {
  const info = candidate.imageinfo[0], meta = info.extmetadata || {};
  const val = (k) => strip(meta[k] && meta[k].value);
  const license = val("LicenseShortName").slice(0, 300);
  const artist = val("Artist") || "دامنه عمومی";
  const credit = ("تصویر آرشیوی؛ عکس: " + artist + " / Wikimedia Commons").slice(0, 300);
  const key = "articles/" + article.id + "/" + uid() + "." + EXT[file.mime];
  const imageUrl = "https://faslesevom.ir/media/" + key;
  const data = bytesToArrayBuffer(file.bytes);
  if (!data) throw new Error("داده تصویر خالی است؛ ذخیره نمی‌شود.");
  const next = await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(article.id).first();
  const snapshot = JSON.stringify({ title: article.title, slug: article.slug, lead: article.lead, body: article.body, status: article.status, seo_title: article.seo_title, meta_description: article.meta_description, image_url: article.image_url, image_alt: article.image_alt, image_credit: article.image_credit, image_license: article.image_license, image_source_url: article.image_source_url });
  const replacing = article.image_url && String(article.image_url).trim() !== "";
  const stmts = [
    env.DB.prepare("INSERT INTO article_images (storage_key,article_id,mime_type,image_data,byte_size,created_at,created_by) VALUES (?,?,?,?,?,?,NULL)").bind(key, article.id, file.mime, data, file.bytes.length, stamp()),
    env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,NULL,?)").bind(uid(), article.id, Number(next.n), snapshot, "ثبت نسخه پیش از افزودن خودکار تصویر آرشیوی با مجوز آزاد"),
    env.DB.prepare("UPDATE articles SET image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,updated_at=? WHERE id=?").bind(imageUrl, alt, credit, license, info.descriptionurl, stamp(), article.id),
    env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_image_auto_attached','article',?,?)").bind(uid(), article.id, JSON.stringify({ file: candidate.title, license, source: info.descriptionurl, ...(replacing ? { replaced: true } : {}) }))
  ];
  if (replacing) stmts.unshift(env.DB.prepare("DELETE FROM article_images WHERE article_id=?").bind(article.id));
  await env.DB.batch(stmts);
  return { imageUrl, file: candidate.title, license };
}

const isPinAttempt = (a) => a && typeof a === "object" && !Array.isArray(a) && typeof a.pin === "string" && a.pin.length > 0;

// ساخت گام‌های اجرایی یک ورودی برنامه: ورودی پین‌شده ({pin, alt}) به‌جای جست‌وجو،
// فایل دقیق و از پیش بررسی‌شده را می‌گیرد. ورودی دارای پین، جست‌وجوی جایگزین (FALLBACK) ندارد.
export function buildImageSteps(entry, fallback) {
  // ورودی ممکن است نباشد (پیش‌نویس بی‌پین)؛ در آن صورت فقط جست‌وجوی جایگزین اجرا می‌شود.
  const list = entry || [];
  const hasPin = list.some(isPinAttempt);
  const attempts = (fallback && !hasPin) ? list.concat([fallback]) : list;
  const steps = [];
  for (const attempt of attempts) {
    if (isPinAttempt(attempt)) {
      steps.push({ alt: attempt.alt || "", pin: attempt.pin });
      continue;
    }
    const [alt, any, queries] = attempt;
    const re = termsRe(any);
    for (const q of queries) steps.push({ alt, re, q });
  }
  return steps;
}

// انتخاب خبرهای هدف هر اجرا: بی‌عکس‌های داخل برنامه، به‌علاوه خبرهای عکس‌داری که
// برنامه برایشان پین تازه‌ای دارد و عکس فعلی‌شان همان پین نیست (جایگزینی عکس).
export function selectImageTargets(rows, plan) {
  const hasImage = (a) => a.image_url && String(a.image_url).trim() !== "";
  return (rows || []).filter((a) => {
    if (a.image_blocked && !hasImage(a)) return true;
    if (!plan[a.id]) {
      // پیش‌نویس بی‌عکس و بی‌پین هم هدف است تا با جست‌وجوی جایگزین تصویر بگیرد؛
      // در غیر این صورت پیش‌نویس بی‌عکس برای همیشه در بن‌بست تصویر می‌ماند و منتشر نمی‌شود.
      return !hasImage(a) && (a.status === "draft" || a.image_blocked);
    }
    if (!hasImage(a)) return true;
    const pins = plan[a.id].filter(isPinAttempt).map((x) => x.pin);
    return pins.length > 0 && !pins.includes(a.image_source_url);
  });
}

// عبارت‌های جست‌وجوی عکس پیش‌نویس را از گزارش ساخت آن (ai_draft_created) می‌خوانیم
// تا کرون تصویر برای پیش‌نویس تازه، پیش از جست‌وجوی عمومی، عکس موضوعی را امتحان کند.
export async function draftImageQuerySteps(env, articleId) {
  let row = null;
  try {
    row = await env.DB.prepare("SELECT details_json FROM audit_logs WHERE action='ai_draft_created' AND entity_id=? ORDER BY created_at DESC LIMIT 1").bind(articleId).first();
  } catch { return []; }
  let details = {};
  try { details = JSON.parse(row?.details_json || "{}"); } catch { details = {}; }
  const queries = (Array.isArray(details.image_queries) ? details.image_queries : []).map((q) => String(q || "").trim().slice(0, 120)).filter(Boolean).slice(0, 3);
  const alt = String(details.image_alt || "").slice(0, 240);
  return queries.map((q) => {
    const terms = q.split(/\s+/).filter((x) => x.length > 2).slice(0, 8);
    return { alt, re: terms.length ? termsRe(terms) : /(?:)/, q };
  });
}

export async function runImagePlan(env, opts = {}) {
  const plan = opts.plan || IMAGE_PLAN, fallback = opts.fallback === undefined ? FALLBACK : opts.fallback;
  const perRun = clamp(opts.limit || env.IMAGE_PER_RUN, 3, 1, 6);
  const rows = await env.DB.prepare(
    "SELECT id,title,slug,lead,body,status,seo_title,meta_description,image_url,image_alt,image_credit,image_license,image_source_url,EXISTS (SELECT 1 FROM publication_workflows w WHERE w.article_id=articles.id AND w.status='image_blocked') AS image_blocked FROM articles " +
    // 'approved' هم پوشش داده می‌شود تا مطالب تأییدشده پیش از انتشار تصویر دارای مجوز بگیرند؛
    // بدون این پوشش، کرون تصویر هرگز به مطالب تأییدشده نمی‌رسید و انتشارشان به بن‌بست تصویر می‌خورد.
    // پیش‌نویس‌های در انتظار راستی‌آزمایی هم پوشش داده می‌شوند تا پیش‌نویس بی‌عکس در بن‌بست تصویر نماند؛
    // انتشار خودکار بدون تصویر دارای مجوز انجام نمی‌شود، پس تصویر پیش‌نویس باید در کرون ساعتی تأمین شود.
    "WHERE status IN ('published','corrected','approved') OR (status='draft' AND EXISTS (SELECT 1 FROM editorial_review_queue q WHERE q.article_id=articles.id AND q.status='awaiting_fact_check')) OR EXISTS (SELECT 1 FROM publication_workflows w WHERE w.article_id=articles.id AND w.status='image_blocked') ORDER BY image_blocked DESC,published_at DESC LIMIT 100"
  ).all();
  // پرونده‌های image_blocked در اولویت نجات‌اند تا بن‌بست تصویر زودتر باز شود.
  const todo = selectImageTargets(rows.results || [], plan)
    .sort((a, b) => Number(b.image_blocked || 0) - Number(a.image_blocked || 0));
  const used = new Set();
  const summary = { pending: todo.length, attached: 0, not_found: 0, errors: 0, exhausted: 0, rescued: 0, items: [] };

  for (const article of todo) {
    if (summary.attached + summary.not_found + summary.errors >= perRun) break;
    const failed = await env.DB.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action='article_image_not_found' AND entity_id=?").bind(article.id).first();
    const runs = Number(failed ? failed.n : 0);
    // گام‌های عبارت جست‌وجوی پیش‌نویس پیش از گام‌های برنامه/جایگزین می‌آیند تا
    // عکس موضوعی شانس اول را داشته باشد.
    const draftSteps = await draftImageQuerySteps(env, article.id);
    const steps = [...draftSteps, ...buildImageSteps(plan[article.id], fallback)];
    // پیشرفت گام‌به‌گام: هر دور ناموفق فقط یک گام مصرف می‌کند، نه همه گام‌ها؛
    // پس خبر پس از یک دور ناموفق «تمام‌شده» نمی‌شود و در دورهای بعد گام بعدی را می‌آزماید.
    const start = runs * STEPS_PER_RUN;
    if (runs >= MAX_NOT_FOUND_RUNS || start >= steps.length) { summary.exhausted++; continue; }

    const tally = {};
    let done = null, downloads = 0, transient = false;
    for (const step of steps.slice(start, start + STEPS_PER_RUN)) {
      let pages;
      if (step.pin) {
        try {
          const page = await fetchCommonsFile(step.pin);
          pages = page ? [page] : [];
        } catch (e) {
          transient = true;
          console.error("دریافت فایل پین‌شده ناموفق:", article.id, String(e && e.message).slice(0, 160));
          break;
        }
      } else {
        try {
          pages = await searchCommons(step.q);
        } catch (e) {
          transient = true;
          console.error("جست‌وجوی Commons ناموفق:", article.id, String(e && e.message).slice(0, 160));
          break;
        }
      }
      try {
        for (const url of await usedImageSourceUrls(env, pages.map((page) => page.imageinfo?.[0]?.descriptionurl))) used.add(url);
      } catch { transient = true; break; }
      for (const page of pages) {
        // پین انسانی از پیش بررسی شده و از فیلتر شخص معاف است.
        const reason = evaluate(page, step.re || /(?:)/, used, { pinned: Boolean(step.pin) });
        if (reason) { tally[reason] = (tally[reason] || 0) + 1; continue; }
        if (downloads >= DOWNLOADS_PER_ARTICLE) break;
        downloads++;
        try {
          const file = await downloadImageFile(page.imageinfo[0].thumburl);
          done = await attach(env, article, page, file, step.alt);
          used.add(page.imageinfo[0].descriptionurl);
          break;
        } catch (e) {
          tally.download_failed = (tally.download_failed || 0) + 1;
          console.error("افزودن تصویر ناموفق:", article.id, String(e && e.message).slice(0, 160));
        }
      }
      if (done || downloads >= DOWNLOADS_PER_ARTICLE) break;
    }
    if (done) {
      summary.attached++;
      summary.items.push({ id: article.id, file: done.file, license: done.license });
      if (article.image_blocked && typeof opts.onImageAttached === "function") {
        // گذار پس از نجات (صف/گردش/راستی‌آزمایی هدفمند) در drafts انجام
        // می‌شود و با callback تزریق می‌شود تا چرخه import ساخته نشود.
        try { await opts.onImageAttached(env, article); summary.rescued++; }
        catch (e) { console.error("Image-blocked rescue transition failed", article.id, String(e && e.message).slice(0, 180)); }
      }
    } else if (transient) {
      summary.errors++;
    } else {
      summary.not_found++;
      await env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_image_not_found','article',?,?)").bind(uid(), article.id, JSON.stringify({ round: runs + 1, rejected: tally })).run();
    }
  }
  return summary;
}

async function auth(req, env) {
  const h = req.headers.get("Authorization") || "";
  if (!h.startsWith("Bearer ") || !env.AUTH_SECRET) return null;
  try {
    const p = h.slice(7).split(".");
    if (p.length !== 3) return null;
    const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!(await crypto.subtle.verify("HMAC", key, unb64(p[2]), enc.encode(p[0] + "." + p[1])))) return null;
    const payload = JSON.parse(new TextDecoder().decode(unb64(p[1])));
    if (!payload.sub || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    const user = await env.DB.prepare("SELECT id,status FROM users WHERE id=?").bind(payload.sub).first();
    if (!user || user.status !== "active") return null;
    const roles = await env.DB.prepare("SELECT r.code FROM roles r JOIN user_roles u ON u.role_id=r.id WHERE u.user_id=?").bind(user.id).all();
    return { id: user.id, roles: (roles.results || []).map((x) => x.code) };
  } catch {
    return null;
  }
}

export async function imagesFetch(request, env, opts = {}) {
  if (!env.DB) return json({ error: "پایگاه داده در دسترس نیست." }, 503);
  const actor = await auth(request, env);
  if (!actor) return json({ error: "برای دسترسی باید وارد شوید." }, 401);
  if (!actor.roles.some((x) => ["admin", "media_manager", "chief_editor"].includes(x))) return json({ error: "فقط مدیران می‌توانند افزودن خودکار تصویر را اجرا کنند." }, 403);
  if (request.method !== "POST") return json({ error: "روش درخواست معتبر نیست." }, 405);
  const limit = clamp(new URL(request.url).searchParams.get("limit"), 3, 1, 6);
  return json({ ok: true, ...(await runImagePlan(env, { limit, onImageAttached: opts.onImageAttached })) });
}
