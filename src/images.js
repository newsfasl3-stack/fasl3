// افزودن خودکار تصویر آرشیوی با مجوز آزاد به خبرهای منتشرشده فاقد تصویر.
import { sessionTokenOf } from "./session.js";
// فقط مطالبی که در IMAGE_PLAN آمده‌اند بررسی می‌شوند؛ منبع تصویر Wikimedia Commons است و فقط مجوزهای آزاد پذیرفته می‌شوند.
// ورودی پین‌شده ({pin, alt}) فایل دقیق و از پیش بررسی‌شده را فقط برای خبر بی‌عکس (یا دارای تصویر عمومی جای‌نگهدار) می‌گیرد؛
// عکس موجود — دستی دبیر یا اصلاح‌شده — هرگز با پین قدیمی جایگزین نمی‌شود. برای پین‌ها جست‌وجوی جایگزین (FALLBACK) انجام نمی‌شود.
import { IMAGE_PLAN, FALLBACK } from "./image-plan.js";
import { classifyEditorialRisk } from "./editorial-policy.js";
import { classifyAiCapError, recordAiCapAlert } from "./ai-alerts.js";
import {
  downloadVisualThumbnail,
  verifyImageVisually,
  visualImageMaxChecks
} from "./image-vision.js";

export {
  normalizeVisualVerdict,
  verifyImageVisually,
  visualImageMaxChecks,
  visualThumbnailUrl,
  VISUAL_IMAGE_DEFAULT_MAX_CHECKS,
  VISUAL_IMAGE_TIMEOUT_MS,
  VISUAL_THUMBNAIL_WIDTH
} from "./image-vision.js";

const UA = "Fasl3ImageBot/1.0 (https://faslesevom.ir/)";
const API = "https://commons.wikimedia.org/w/api.php";
const NEGATIVE = " -nude -naked -erotic -dead -corpse -victim -killed -fatal -blood";
const MAX_BYTES = 1024 * 1024;
const MIN_BYTES = 5000;
const DOWNLOADS_PER_ARTICLE = 5;
// سقف سخت کل مرحله تصویر: جست‌وجو و بررسی بصری حداکثر تا ۲۰ ثانیه مانده
// به پایان بودجه ادامه دارد تا برای تولید هوش مصنوعی و تصویر عمومی جا بماند.
// پیش‌تر ۶ بررسی ترتیبی (۸+۱۲ ثانیه) به‌همراه جست‌وجوها و دو تلاش ۴۵ثانیه‌ای
// تولید، از سقف اجرای پس‌زمینه می‌گذشت و گردش در کنترل تصویر می‌ماند.
export const IMAGE_STAGE_BUDGET_MS = 55000;
const IMAGE_SEARCH_TIMEOUT_MS = 4000;
const IMAGE_DOWNLOAD_TIMEOUT_MS = 6000;
const IMAGE_AI_RESERVE_MS = 20000;
const IMAGE_VISUAL_BATCH = 3;
const SEARCH_LIMIT = 50;
// نجات image_blocked دیگر گام‌به‌گام و ساعتی نیست: در هر اجرا کل زنجیره
// (مستند موضوعی ← مستند گسترده ← مفهومی بدون شخص ← تصویر عمومی اختصاصی)
// آزموده می‌شود. سقف زیر فقط فاصله تلاش‌های ناموفق واقعی (خطای ذخیره) را
// با backoff محدود می‌کند و هرگز به «تمام‌شده» دائمی نمی‌رسد.
const IMAGE_RETRY_BACKOFF_MINUTES = [15, 60, 240, 720];
export const GENERIC_BRANDED_IMAGE = Object.freeze({
  imageUrl: "https://faslesevom.ir/og-image.jpg",
  sourceUrl: "https://faslesevom.ir/og-image.jpg",
  license: "تصویر اختصاصی فصل سوم",
  credit: "نیازمند عکس؛ تصویر عمومی فصل سوم، عکس خبر نیست",
  alt: "نیازمند عکس؛ تصویر عمومی فصل سوم، تصویر خبر نیست"
});
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const LICENSE_OK = /^(CC0|CC BY(-SA)? [\d.]+|Creative Commons Attribution( ShareAlike)? [\d.]+|Public domain|PD\b)/i;
const LICENSE_BAD = /(^|[-\s])(NC|ND)([-\s]|$)|GFDL|fair use|non-?free|copyrighted/i;
const BAD_TITLE = /(logo|wordmark|emblem|seal of|flag of|coat of arms|\bmap\b|icon|diagram|chart|poster|screenshot|stamp|\.svg|cartoon|portrait|bust of|og-image|advocate-scales)/i;
// تصویر مفهومی بدون نوشته در سیاست تحریریه مجاز است؛ رد همه فایل‌های
// illustration/drawing/painting صرفاً بر اساس نام فایل، نامزد معتبر را حذف
// می‌کرد. این‌ها فقط در مرحله مستند رد و در مرحله مفهومی با کنترل نوشته/
// شخص/حساسیت پذیرفته می‌شوند.
// اسکرین‌شات، اسکن سند، جدول و نمای رابط کاربری عکس خبری نیستند؛ نمونه واقعی:
// فهرست اسناد دادگاه PACER برای خبر تعرفه اینترنت از درز واژه عمومی «data»
// گذشته بود. فقط پین انسانی بررسی‌شده از این رد معاف است.
const DOCUMENT_METADATA = /\b(screenshot|screen capture|scanned document|document scan|docket|pacer|court filing|filing list|spreadsheet|data table|web ?page capture|website capture|user interface|software interface|login page|search results page)\b/i;
const CONCEPTUAL_TITLE = /\b(illustration|drawing|painting)\b/i;
const CONCEPTUAL_TEXT_METADATA = /\b(text|typography|lettering|poster|banner|sign|signage|logo|infographic)\b/i;
// سیاست تصویر (گزینه ۱ مصوب): جست‌وجوی خودکار فقط نامزد بدون شخص می‌پذیرد،
// چون کنترل خودکار حجاب/چهره کودک قابل اتکا نیست. این فیلتر متادیتایی است و
// محدودیتش صادقانه همین است: اگر متادیتای فایل حضور شخص را ذکر نکند، ممکن
// است عبور کند؛ برای همین عنوان/توضیح/دسته‌های کامنز همه بررسی می‌شوند و
// تصویر پین‌شده انسانی (بررسی‌شده) از این رد معاف است.
const PERSON_METADATA = /\b(woman|women|man|men|people|person|persons|child|children|girl|girls|boy|boys|crowd|worker|workers|student|students|female|male|family|families|protester|protesters|demonstrator|demonstrators|player|players|referee|referees|athlete|athletes|spectator|spectators|fan|fans|coach|coaches|official|officials|judge|judges|lawyer|lawyers|teacher|teachers|doctor|doctors|nurse|nurses|patient|patients|president|presidents|minister|ministers|ambassador|ambassadors|politician|politicians|spokesman|spokesperson|senator|senators|governor|governors|mayor|mayors|chancellor|prime minister|press conference|news conference)\b/i;
// خبر داخلی هرگز جلد سیاسی خارجی نمی‌گیرد: پرچم کشور دیگر، چهره سیاسی خارجی
// شناخته‌شده یا محیط حکومتی خارجی. نمونه واقعی: کنفرانس خبری نتانیاهو با
// پرچم اسرائیل و آمریکا برای خبر داخلی لغو کنسرت‌ها؛ فراداده‌اش واژه شخص
// نداشت و از درز واژه عمومی «دولت/government» گذشته بود.
const FOREIGN_POLITICAL_METADATA = /\b(netanyahu|trump|biden|putin|zelensky|erdogan|macron|starmer|scholz|modi|xi jinping|white house|kremlin|knesset|capitol hill|downing street|elysee|israeli flag|american flag|flag of israel|flag of the united states|flag of russia|flag of ukraine|flag of turkey|flag of france|flag of germany|flag of china|israel flag|united states flag)\b/i;
const PERSON_METADATA_FA = /(زن|زنان|مرد|مردان|مردم|کودک|کودکان|دختر|پسر|دانش‌آموز|دانشجو|کارگر|معلم|پزشک|پرستار|بیمار|خانواده|جمعیت|هوادار|بازیکن|داور|قاضی|وکیل)/;
export const hasPersonMetadata = (value) => PERSON_METADATA.test(String(value || "")) || PERSON_METADATA_FA.test(String(value || ""));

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

// کلید ذخیره‌سازی تصویر را از نشانی /media/ دامنه رسمی استخراج می‌کند.

// D1 هر ردیف را حداکثر حدود ۱ مگابایت می‌پذیرد و جدول article_images هم
// byte_size را به ۱ مگابایت محدود کرده بود، درحالی‌که بارگذاری دستی تا
// ۴ مگابایت اجازه داشت؛ عکس PNG بزرگ با CHECK constraint و پیام کلی
// «خطای داخلی سامانه» رد می‌شد. تصویر بزرگ تکه‌تکه (۵۱۲ کیلوبایت) ذخیره
// و هنگام سرو دوباره یکپارچه می‌شود.
export const IMAGE_CHUNK_BYTES = 512 * 1024;
export function articleImageInsertStatements(db, { key, articleId, mime, bytes, createdAt, createdBy = null }) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  // CAST('' AS BLOB): ArrayBuffer خالی در برخی ران‌تایم‌ها NULL بسته می‌شود
  // و NOT NULL را می‌شکند؛ داده واقعی در تکه‌هاست.
  const statements = [db.prepare("INSERT INTO article_images (storage_key,article_id,mime_type,image_data,byte_size,created_at,created_by) VALUES (?,?,?,CAST('' AS BLOB),?,?,?)")
    .bind(key, articleId, mime, view.length, createdAt, createdBy)];
  for (let offset = 0, index = 0; offset < view.length; offset += IMAGE_CHUNK_BYTES, index++) {
    statements.push(db.prepare("INSERT INTO article_image_chunks (storage_key,chunk_index,image_data) VALUES (?,?,?)")
      .bind(key, index, bytesToArrayBuffer(view.slice(offset, offset + IMAGE_CHUNK_BYTES))));
  }
  return statements;
}
export function articleImageDeleteStatements(db, where, value) {
  // where فقط از دو شکل ثابت داخلی می‌آید، نه ورودی کاربر.
  const chunkWhere = where === "storage_key=?"
    ? "storage_key=?"
    : "storage_key IN (SELECT storage_key FROM article_images WHERE article_id=? AND created_by IS NULL)";
  return [
    db.prepare("DELETE FROM article_image_chunks WHERE " + chunkWhere).bind(value),
    db.prepare("DELETE FROM article_images WHERE " + where).bind(value)
  ];
}
export async function loadStoredImageBytes(db, key, stored) {
  const direct = storedImageToBytes(stored && stored.image_data);
  if (direct) return direct;
  const rows = await db.prepare("SELECT image_data FROM article_image_chunks WHERE storage_key=? ORDER BY chunk_index").bind(key).all().catch(() => null);
  const parts = (rows && rows.results || []).map((row) => storedImageToBytes(row.image_data)).filter(Boolean);
  if (!parts.length) return null;
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) { out.set(part, offset); offset += part.length; }
  return out.length ? out : null;
}

export function mediaStorageKey(imageUrl) {
  const value = String(imageUrl || "").trim();
  for (const prefix of ["https://faslesevom.ir/media/"]) {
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
const termsRe = (terms) => new RegExp("(?:^|[^\\p{L}\\p{N}])(" + terms.map(escapeRe).join("|") + ")(?=$|[^\\p{L}\\p{N}])", "iu");

function signatureOK(mime, b) {
  const s = (from, to) => String.fromCharCode(...b.slice(from, to));
  return (mime === "image/jpeg" && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
    (mime === "image/png" && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) ||
    (mime === "image/webp" && s(0, 4) === "RIFF" && s(8, 12) === "WEBP");
}

async function searchCommons(query, timeoutMs = IMAGE_SEARCH_TIMEOUT_MS) {
  const url = new URL(API);
  url.search = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", origin: "*",
    generator: "search", gsrsearch: query + " filetype:bitmap" + NEGATIVE, gsrnamespace: "6", gsrlimit: String(SEARCH_LIMIT),
    prop: "imageinfo", iiprop: "url|size|mime|extmetadata", iiurlwidth: "1280",
    iiextmetadatafilter: "LicenseShortName|Artist|ImageDescription|ObjectName|Restrictions|Categories|DateTimeOriginal|DateTime"
  }).toString();
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(Math.max(500, Math.min(timeoutMs || IMAGE_SEARCH_TIMEOUT_MS, IMAGE_SEARCH_TIMEOUT_MS))) });
    if (!response.ok) throw new Error("Commons پاسخ " + response.status + " داد.");
    const data = await response.json();
    if (data.error?.code === "cirrussearch-too-busy-error" && attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      continue;
    }
    if (data.error) throw new Error("Commons خطا داد: " + (data.error.code || "نامشخص"));
    return (data.query && data.query.pages ? data.query.pages : []).slice().sort((a, b) => (a.index || 0) - (b.index || 0));
  }
  return [];
}

// دریافت یک فایل دقیق از کامنز با نشانی صفحهٔ آن (برای ورودی‌های پین‌شده).
// برمی‌گرداند: شیء صفحهٔ API، یا null اگر نشانی معتبر نیست یا فایل در کامنز نیست.
export async function fetchCommonsFile(pinUrl, timeoutMs = IMAGE_SEARCH_TIMEOUT_MS) {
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
    iiextmetadatafilter: "LicenseShortName|Artist|ImageDescription|ObjectName|Restrictions|Categories|DateTimeOriginal|DateTime"
  }).toString();
  const response = await fetch(url, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(Math.max(500, Math.min(timeoutMs || IMAGE_SEARCH_TIMEOUT_MS, IMAGE_SEARCH_TIMEOUT_MS))) });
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
  // کف کیفیت تصویری (درخواست شهرام پس از جلد دانه‌دار پالایشگاه آبادان
  // ۱۰۰۵×۸۹۵): نامزد خودکار دست‌کم ۱۲۸۰×۶۴۰ باشد تا روی جلد مقاله و
  // نمایشگرهای تیز بزرگ‌نمایی و تار نشود. عکس پین‌شده توسط دبیر معاف است.
  if (!opts.pinned && !(w >= 1280 && h >= 640)) return "small";
  // ابتکار فشردگی بیش‌ازحد: JPEG با کمتر از ۰٫۰۴ بایت بر پیکسل عملاً
  // محو و بی‌جزئیات است، حتی اگر ابعادش بزرگ باشد.
  const fileBytes = Number(info.size);
  if (!opts.pinned && info.mime === "image/jpeg" && fileBytes > 0 && fileBytes / (w * h) < 0.04) return "low_quality";
  const ratio = w / h;
  if (ratio < 1.2 || ratio > 3) return "ratio";
  const license = val("LicenseShortName");
  if (!LICENSE_OK.test(license) || LICENSE_BAD.test(license)) return "license";
  if (val("Restrictions")) return "restrictions";
  const publicDomain = /^(CC0|Public domain|PD\b)/i.test(license);
  const artist = val("Artist");
  if (!publicDomain && (!artist || /^unknown/i.test(artist))) return "no_artist";
  if (BAD_TITLE.test(page.title || "")) return "title";
  if (!opts.pinned && DOCUMENT_METADATA.test([page.title, val("ObjectName"), val("Categories")].join(" "))) return "document_screenshot";
  if (!opts.allowConceptual && CONCEPTUAL_TITLE.test(page.title || "")) return "conceptual";
  const haystack = [page.title, val("ObjectName"), val("ImageDescription"), val("Categories")].join(" ").toLowerCase();
  if (opts.allowConceptual && CONCEPTUAL_TEXT_METADATA.test(haystack)) return "conceptual_text";
  if (/nudity|sexual|erotic/.test(haystack)) return "sensitive";
  if (!opts.pinned && hasPersonMetadata(haystack)) return "person";
  if (!opts.pinned && opts.domestic && FOREIGN_POLITICAL_METADATA.test(haystack)) return "foreign_political";
  if (!re.test(haystack)) return "irrelevant";
  // ارتباط موضوعی واقعی: واژه‌های عمومی پرس‌وجو (ساختمان، نما، خالی) به‌تنهایی
  // کافی نیستند؛ دست‌کم یک واژه هسته‌ای موضوع باید در فراداده باشد. عکس
  // ساختمان اروپایی برای خبر سکه دقیقاً از همین درز گذشته بود.
  if (!opts.pinned && Array.isArray(opts.requiredTerms) && opts.requiredTerms.length &&
      !termsRe(opts.requiredTerms).test(haystack)) return "irrelevant";
  // ارتباط جلد، تشخیص‌پذیری بصری در نگاه اول است، نه فقط فراداده: برای
  // موضوع‌های مکانی/رویدادی (کنسرت، ورزشگاه، تالار) نمای بیرونی ساختمان
  // عمومی کافی نیست، حتی اگر نام مکان در فراداده باشد؛ خواننده باید خود
  // موضوع را ببیند (سن، صندلی‌ها، پرده، ساز، زمین بازی). نمونه واقعی:
  // نمای بیرونی تالار رودکی برای خبر لغو کنسرت‌ها ساختمان اداری خوانده شد.
  // فقط بنای نمادین و شناخته‌شده (iconicTerms) از این رد معاف است.
  if (!opts.pinned && Array.isArray(opts.recognizableTerms) && opts.recognizableTerms.length) {
    const depicted = [page.title, val("ObjectName"), val("ImageDescription")].join(" ").toLowerCase();
    const iconic = Array.isArray(opts.iconicTerms) && opts.iconicTerms.length && termsRe(opts.iconicTerms).test(depicted);
    if (!iconic && !termsRe(opts.recognizableTerms).test(depicted)) return "not_recognizable";
    if (!iconic && /\b(exterior|facade|façade|outside view|street view|building exterior)\b/i.test(depicted) &&
        !/\b(interior|auditorium|stage|seats|curtain|inside)\b/i.test(depicted)) return "not_recognizable";
  }
  // منشأ و تاریخ: نامزد خودکار خبر جاری بدون تاریخ عکاسی/انتشار نخست
  // پذیرفته نمی‌شود؛ عکس آرشیوی گمراه‌کننده از همین درز می‌گذشت.
  if (!opts.pinned) {
    const taken = val("DateTimeOriginal") || val("DateTime");
    if (!taken || !/\d{4}/.test(taken)) return "unknown_date";
  }
  if (!info.thumburl || !/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(info.thumburl)) return "no_thumb";
  if (!info.descriptionurl || used.has(info.descriptionurl)) return "used";
  return null;
}

export function thumbnailUrlVariants(url) {
  const value = String(url || "");
  const variants = [value];
  // بندانگشتی ۱۲۸۰ پیکسلی PNG/JPEG گاهی از سقف ۱ مگابایت می‌گذرد؛ به‌جای
  // رد نامزد، نسخه ۵۰۰ و سپس ۳۳۰ پیکسلی همان فایل گرفته می‌شود.
  // ویکی‌مدیا فقط عرض‌های استاندارد را می‌دهد و ۱۰۲۴/۸۰۰/۶۴۰ پاسخ
  // ۴۰۰ می‌گیرند، پس آن نسخه‌ها هرگز به دست نمی‌آمدند.
  for (const width of [500, 330]) {
    const smaller = value.replace(/\/(?:1024|1280)px-/, "/" + width + "px-").replace(/([?&]width=)(?:1024|1280)\b/, "$1" + width);
    if (smaller !== value && !variants.includes(smaller)) variants.push(smaller);
  }
  return variants;
}

export async function downloadImageFile(url, timeoutMs = IMAGE_DOWNLOAD_TIMEOUT_MS) {
  let lastError = null;
  const downloadDeadline = Date.now() + Math.max(500, timeoutMs || IMAGE_DOWNLOAD_TIMEOUT_MS);
  for (const variant of thumbnailUrlVariants(url)) {
    const remaining = downloadDeadline - Date.now();
    if (remaining < 500) break;
    try {
      const response = await fetch(variant, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(Math.min(remaining, IMAGE_DOWNLOAD_TIMEOUT_MS)) });
      if (!response.ok) throw new Error("دریافت تصویر " + response.status);
      const mime = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!EXT[mime]) throw new Error("قالب تصویر پشتیبانی نمی‌شود");
      if (Number(response.headers.get("content-length") || 0) > MAX_BYTES) throw new Error("حجم تصویر زیاد است");
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length < MIN_BYTES || bytes.length > MAX_BYTES) throw new Error("حجم تصویر مجاز نیست");
      if (!signatureOK(mime, bytes)) throw new Error("محتوای تصویر با قالب آن مطابقت ندارد");
      return { mime, bytes };
    } catch (error) {
      lastError = error;
      if (!/حجم تصویر|دریافت تصویر/.test(String(error && error.message || error))) throw error;
    }
  }
  throw lastError || new Error("دریافت تصویر ناموفق بود");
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

const TOPIC_IMAGE_QUERIES = [
  // زمین و اراضی مقدم بر فناوری و سکه است: خبر پنجره واحد مدیریت زمین با
  // «فناوری اطلاعات» در متن، از درز «طلا» درون «اطلاعات» جلد سکه‌های طلا
  // گرفته بود. جلد این موضوع نمای هوایی قطعات زمین است، نه سکه و ارز.
  { pattern: /زمین خواری|مدیریت زمین|پنجره واحد مدیریت زمین|تغییر کاربری اراضی|تصرف اراضی|اراضی ملی|کاداستر|land grabbing|land management|cadastre/i,
    documentary: ["aerial view agricultural land parcels", "Iran fields aerial view", "farmland parcels aerial photograph", "agricultural fields from above"],
    conceptual: ["land parcels aerial illustration", "farmland aerial illustration"],
    fa: ["اراضی", "زمین کشاورزی", "مزرعه"], requiredTerms: ["land", "field", "fields", "farmland", "parcel", "parcels", "aerial", "agricultural"],
    recognizableTerms: ["aerial", "fields", "farmland", "parcels", "agricultural land"] },
  // مرز واژه فارسی لازم است: «طلا» درون «اطلاعات» و «سکه» درون واژه‌های
  // دیگر نباید موضوع بازار سکه را فعال کند.
  { pattern: /(?:^|[^\u0600-\u06FF])(?:سکه|طلا)(?:ی|ها|های)?(?=$|[^\u0600-\u06FF])|فلزات گرانبها|gold coin|gold market|bullion/i,
    documentary: ["gold coins close up", "Iranian gold coins", "Tehran Grand Bazaar gold", "gold coin market", "gold bullion coins"],
    conceptual: ["gold coins illustration", "gold market illustration"],
    fa: ["سکه", "طلا", "بازار"], requiredTerms: ["gold", "coin", "coins", "bullion", "bazaar"] },
  { pattern: /فوتبال|باشگاه|فدراسیون فوتبال|football|soccer/i,
    documentary: ["empty football stadium seats pitch", "soccer goal empty field", "football pitch goal net"],
    conceptual: ["football stadium illustration", "soccer goal illustration"], fa: ["فوتبال", "ورزشگاه"], requiredTerms: ["football", "soccer", "stadium", "goal"],
    recognizableTerms: ["pitch", "goal", "seats", "stadium interior", "field"] },
  // وکالت و مؤسسات حقوقی موضوع اختصاصی است، نه دادگاه عمومی: جلد باید
  // دفتر وکالت، کیف وکیل یا کتاب قانون را نشان دهد، نه ترازوی کلی.
  { pattern: /مؤسسه حقوقی|موسسه حقوقی|مؤسسات حقوقی|موسسات حقوقی|کانون وکلا|اتحادیه.*وکلا|وکیل|وکلا|وکالت|پروانه وکالت|law firm|lawyer|attorney|bar association/i,
    documentary: ["lawyer office desk briefcase law books", "attorney briefcase law office", "bar association building", "law books gavel desk office"],
    conceptual: ["law office desk illustration", "attorney briefcase illustration"], fa: ["وکیل", "وکلا", "کانون وکلا", "مؤسسه حقوقی", "دفتر وکالت"], requiredTerms: ["lawyer", "attorney", "briefcase", "law", "legal", "bar"] },
  { pattern: /دادگاه|قوه قضاییه|دادگستری|قضایی|دیوان|court|judiciary|judicial/i,
    documentary: ["courthouse exterior", "empty courtroom bench", "gavel law books"],
    conceptual: ["scales of justice illustration", "courthouse illustration"], fa: ["دادگاه", "دادگستری"], requiredTerms: ["court", "courthouse", "courtroom", "gavel", "justice"] },
  { pattern: /مجلس|پارلمان|نمایندگان|parliament|legislature/i,
    documentary: ["parliament building exterior", "empty parliament chamber"],
    conceptual: ["parliament building illustration"], fa: ["مجلس", "پارلمان"], requiredTerms: ["parliament", "legislature", "assembly"] },
  { pattern: /کنسرت|موسیقی|تالار وحدت|سالن موسیقی|concert|music hall|concert hall/i,
    // نمای داخلی و سن مقدم است؛ نمای بیرونی تالار (حتی تالار وحدت) برای
    // خواننده ساختمان عمومی است و موضوع کنسرت را نشان نمی‌دهد.
    documentary: ["empty concert hall interior stage seats", "Vahdat Hall auditorium interior stage", "concert stage curtain grand piano", "empty theatre auditorium seats stage", "orchestra stage music stands empty"],
    conceptual: ["empty concert stage illustration", "music hall illustration"], fa: ["کنسرت", "تالار وحدت", "سالن موسیقی"], requiredTerms: ["concert", "theatre", "theater", "stage", "music", "auditorium"],
    recognizableTerms: ["stage", "auditorium", "seats", "curtain", "grand piano", "orchestra", "interior", "balcony", "balconies"] },
  { pattern: /دولت|وزارت|رئیس جمهور|government|ministry/i,
    documentary: ["government building exterior", "official building columns"],
    conceptual: ["government building illustration"], fa: ["دولت", "وزارتخانه"], requiredTerms: ["government", "ministry"] },
  { pattern: /بانک|اقتصاد|بورس|مالیات|ارز|تورم|bank|economy|stock market|tax/i,
    documentary: ["bank building exterior", "stock exchange building", "calculator finance documents"],
    conceptual: ["finance illustration", "bank building illustration"], fa: ["بانک", "بورس", "ارز"], requiredTerms: ["bank", "stock", "finance", "calculator", "currency", "exchange"] },
  { pattern: /مدرسه|آموزش|دانشگاه|تحصیل|school|education|university/i,
    documentary: ["empty classroom desks", "school building exterior", "library books shelves"],
    conceptual: ["education books illustration"], fa: ["مدرسه", "دانشگاه", "کلاس"], requiredTerms: ["school", "classroom", "university", "library", "education", "books"] },
  { pattern: /بیمارستان|درمان|سلامت|پزشکی|hospital|health|medical/i,
    documentary: ["hospital building exterior", "empty hospital corridor"],
    conceptual: ["medical care illustration"], fa: ["بیمارستان", "درمانگاه"], requiredTerms: ["hospital", "medical", "health", "clinic"] },
  { pattern: /مسکن|خانه|ساختمان|اجاره|housing|apartment|building/i,
    documentary: ["apartment buildings exterior", "residential buildings street"],
    conceptual: ["housing buildings illustration"], fa: ["مسکن", "ساختمان مسکونی"], requiredTerms: ["apartment", "residential", "housing"] },
  { pattern: /محیط زیست|آب|تالاب|جنگل|هوا|environment|wetland|river|forest/i,
    documentary: ["wetland landscape", "river landscape", "forest landscape"],
    conceptual: ["nature environment illustration"], fa: ["تالاب", "رودخانه", "جنگل"], requiredTerms: ["wetland", "river", "forest", "nature", "environment"] },
  { pattern: /حمل و نقل|جاده|قطار|مترو|فرودگاه|transport|railway|airport/i,
    documentary: ["empty railway station", "airport terminal exterior", "highway landscape"],
    conceptual: ["transport illustration"], fa: ["قطار", "ایستگاه", "فرودگاه"], requiredTerms: ["railway", "airport", "highway", "transport", "station"] },
  { pattern: /انتخابات|رأی|رای|election|voting|ballot/i,
    documentary: ["empty ballot box", "voting booth empty"],
    conceptual: ["ballot box illustration"], fa: ["انتخابات", "صندوق رأی"], requiredTerms: ["ballot", "voting", "election"] },
  { pattern: /فناوری|اینترنت|هوش مصنوعی|دیجیتال|technology|internet|artificial intelligence/i,
    documentary: ["telecommunications tower antenna", "mobile phone mast", "Milad Tower Tehran", "fiber optic cable", "data center servers", "computer circuit board"],
    conceptual: ["technology illustration"], fa: ["رایانه", "اینترنت", "فناوری", "برج میلاد", "مخابرات"], requiredTerms: ["telecommunication", "telecommunications", "antenna", "mast", "internet", "broadband", "fiber", "fibre", "milad", "computer", "circuit", "server", "technology"] },
  { pattern: /کارگر|اشتغال|بیکاری|labor|employment|workplace/i,
    documentary: ["empty office workspace", "factory building exterior"],
    conceptual: ["workplace illustration"], fa: ["کارخانه", "محل کار"], requiredTerms: ["office", "workspace", "factory", "workplace"] },
  { pattern: /کشاورزی|مزرعه|غذا|agriculture|farm|food/i,
    documentary: ["farmland landscape", "wheat field landscape"],
    conceptual: ["agriculture field illustration"], fa: ["مزرعه", "گندم", "کشاورزی"], requiredTerms: ["farmland", "wheat", "farm", "agriculture", "field"] },
  { pattern: /انرژی|برق|نفت|گاز|energy|electricity|oil|gas/i,
    documentary: ["power lines landscape", "solar panels field"],
    conceptual: ["energy illustration"], fa: ["برق", "انرژی", "نیروگاه"], requiredTerms: ["power", "solar", "energy", "electricity"] }
];

const normalizeTopicText = (value) => String(value || "")
  .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/\u200c/g, " ")
  .replace(/\s+/g, " ").toLowerCase();


// اولویت عکس ایرانی برای خبر داخلی (دستور شهرام): بسیاری از عکس‌های ایرانی
// در Wikimedia Commons مجوز آزاد صریح دارند، اما هیچ عکس خبرگزاری ایرانی
// صرفاً به دلیل ایرانی‌بودن آزاد فرض نمی‌شود؛ نامزد فقط وقتی وارد می‌شود که
// فراداده‌اش مجوز آزاد صریح (CC0/CC BY/CC BY-SA/دامنه عمومی) و اعتبار
// عکاس داشته باشد — همان کنترل evaluate برای همه نامزدها.
const IRAN_PLACES = [
  ["تهران", "Tehran"], ["اصفهان", "Isfahan"], ["مشهد", "Mashhad"],
  ["شیراز", "Shiraz"], ["تبریز", "Tabriz"], ["قم", "Qom"], ["کرج", "Karaj"],
  ["اهواز", "Ahvaz"], ["کرمانشاه", "Kermanshah"], ["رشت", "Rasht"],
  ["یزد", "Yazd"], ["کرمان", "Kerman"], ["بندرعباس", "Bandar Abbas"],
  ["ارومیه", "Urmia"], ["زاهدان", "Zahedan"], ["همدان", "Hamadan"],
  ["اراک", "Arak"], ["زنجان", "Zanjan"], ["قزوین", "Qazvin"],
  ["ساری", "Sari"], ["گرگان", "Gorgan"], ["بوشهر", "Bushehr"],
  ["خرم‌آباد", "Khorramabad"], ["سنندج", "Sanandaj"], ["ایلام", "Ilam"],
  ["بیرجند", "Birjand"], ["بجنورد", "Bojnord"], ["شهرکرد", "Shahrekord"],
  ["یاسوج", "Yasuj"], ["اردبیل", "Ardabil"], ["بندرترکمن", "Bandar Torkaman"],
  ["کاشان", "Kashan"], ["گاوخونی", "Gavkhouni"], ["ایران", "Iran"]
];
const IRAN_METADATA_TERMS = [
  "iran", "iranian", "persia", "persian", "ایران", "ایرانی",
  ...IRAN_PLACES.flatMap(([fa, en]) => [fa, en.toLowerCase()])
];
const FOREIGN_MARKERS = /\b(آمریکا|اروپا|لندن|پاریس|برلین|واشینگتن|نیویورک|مسکو|پکن|توکیو|دهلی|بغداد|استانبول|دبی|ریاض|تل‌آویو|غزه|اوکراین|روسیه|چین|هند|پاکستان|افغانستان|عراق|ترکیه|قطر|عربستان)\b/;

export function detectIranPlace(text) {
  const normalized = normalizeTopicText(text);
  return IRAN_PLACES.find(([fa, en]) =>
    normalized.includes(normalizeTopicText(fa)) ||
    new RegExp("\\b" + escapeRe(en.toLowerCase()) + "\\b").test(normalized)) || null;
}

// خبر داخلی است؟ جغرافیای صریح رادار مقدم است؛ دپارتمان بین‌الملل داخلی
// نیست؛ نشانه مکانی/نهادی ایران داخلی است؛ و در نبود این‌ها، خبر فارسیِ
// دپارتمان‌های داخلی سایت داخلی فرض می‌شود، مگر نشانه خارجی روشن داشته باشد.
export function isDomesticImageSubject(article = {}, queries = []) {
  const geography = String(article.geography || article.ai_geography || "").toLowerCase();
  if (geography === "domestic") return true;
  if (geography === "international") return false;
  const desk = normalizeTopicText([article.desk_code, article.deskCode, article.desk_title, article.deskTitle].join(" "));
  if (/\b(world|international)\b/.test(desk) || desk.includes("بین الملل")) return false;
  const text = [article.title, article.lead, (Array.isArray(queries) ? queries : [queries]).join(" ")].join(" ");
  if (detectIranPlace(text)) return true;
  if (/بانک مرکزی|مجلس شورای اسلامی|قوه قضاییه|دولت جمهوری اسلامی|وزارتخانه|شهرداری|استانداری|فرمانداری|دادگستری|سازمان برنامه و بودجه/.test(text)) return true;
  if (FOREIGN_MARKERS.test(text)) return false;
  return /[\u0600-\u06ff]/.test(String(article.title || ""));
}

// امتیاز «ایرانی‌بودن» نامزد از فراداده: محل/موضوع ایرانی در عنوان، شرح یا
// دسته‌های کامنز. ملیت عکاس به‌تنهایی ملاک نیست و مجوز جداگانه کنترل می‌شود.
export function iranianImageScore(page) {
  const info = page?.imageinfo?.[0];
  const meta = info?.extmetadata || {};
  const val = (k) => strip(meta[k] && meta[k].value);
  const fields = [
    [page?.title, 4],
    [val("ObjectName"), 3],
    [val("ImageDescription"), 2],
    [val("Categories"), 3]
  ];
  let score = 0;
  for (const [text, weight] of fields) {
    const normalized = normalizeTopicText(text);
    if (!normalized) continue;
    if (IRAN_METADATA_TERMS.some((term) => normalized.includes(normalizeTopicText(term)))) score += weight;
  }
  return score;
}

// رتبه‌بندی نامزدهای واجد شرایط: دروازه ارتباط موضوعی، مجوز، بدون‌شخص‌بودن
// و افقی‌بودن پیش‌تر در evaluate اعمال شده است. برای خبر داخلی اولویت عکس
// ایرانی ترتیب اجباری است، نه فقط شکستن تساوی (دستور شهرام): نامزد ایرانیِ
// واجد شرایط همیشه پیش از نامزد خارجی می‌آید و ارتباط فقط میان نامزدهای
// همان گروه رتبه‌بندی می‌کند.
export function rankImageCandidates(candidates, { domestic = false } = {}) {
  return [...(candidates || [])].sort((a, b) =>
    (domestic ? Number((b.iranianScore || 0) > 0) - Number((a.iranianScore || 0) > 0) : 0) ||
    (b.score - a.score) ||
    (domestic ? (b.iranianScore || 0) - (a.iranianScore || 0) : 0));
}

// برنامه جست‌وجوی مرحله‌ای: عبارت‌های تولیدشده برای خبر، سپس مترادف‌های
// موضوعی انگلیسیِ بدون شخص، سپس تصویر مفهومی بدون شخص. برای خبر داخلی،
// هر مرحله مستند نخست عبارت‌های ایران‌محور را می‌آورد — نام مکان خبر،
// Iran و دسته کامنز ایران، و عبارت فارسی موضوع — تا عکس ایرانیِ دارای
// مجوز آزاد واقعاً در نامزدها ظاهر شود؛ عبارت‌های عمومی بعد از آن‌ها و
// در همان مرحله جست‌وجو می‌شوند و رتبه‌بندی نهایی با ارتباط موضوعی است.
export function buildImageSearchPlan(article = {}, queries = []) {
  const supplied = (Array.isArray(queries) ? queries : [queries])
    .map((q) => strip(q).slice(0, 120)).filter(Boolean);
  const english = supplied.filter((q) => /[a-z]/i.test(q)).slice(0, 3);
  const persianSupplied = supplied.filter((q) => /[\u0600-\u06ff]/.test(q)).slice(0, 2);
  const topicText = normalizeTopicText([article.title, article.lead, String(article.body || "").slice(0, 1200), supplied.join(" ")].join(" "));
  const topic = TOPIC_IMAGE_QUERIES.find((entry) => entry.pattern.test(topicText));
  // موضوع مکانی/رویدادی: پرس‌وجوی نمای بیرونی ساختمان (حتی اگر مدل آن را
  // پیشنهاد داده باشد) جلد تشخیص‌پذیر نمی‌سازد و از برنامه حذف می‌شود.
  const englishQueries = (topic && (topic.recognizableTerms || []).length)
    ? english.filter((q) => !/\b(exterior|facade|façade|outside)\b/i.test(q))
    : english;
  const domestic = isDomesticImageSubject(article, supplied);
  const documentary = (topic ? topic.documentary : FALLBACK[2])
    .filter((q) => domestic || !/\b(iran|iranian|tehran)\b/i.test(q));
  const conceptual = topic ? topic.conceptual : ["scales of justice illustration", "law books illustration"];
  const place = domestic ? detectIranPlace([article.title, article.lead, supplied.join(" ")].join(" ")) : null;
  const placeFa = place ? place[0] : "ایران";
  const placeEn = place ? place[1] : "Iran";

  const iranVariants = (list) => {
    if (!domestic) return [];
    const variants = [];
    for (const q of list.slice(0, 3)) {
      const clean = q.replace(/\bincategory:"[^"]+"/gi, "").trim();
      if (!new RegExp("\\b" + escapeRe(placeEn) + "\\b", "i").test(clean)) variants.push(placeEn + " " + clean);
      if (!/\biran(?:ian)?\b/i.test(clean)) variants.push("Iran " + clean);
      variants.push(clean + ' incategory:"Iran"');
    }
    const faTerms = topic ? (topic.fa || []) : [];
    if (faTerms.length) {
      variants.push(placeFa + " " + faTerms.join(" "));
      variants.push("ایران " + faTerms.join(" "));
    }
    variants.push(...persianSupplied.map((q) => placeFa + " " + q));
    return variants;
  };

  const seen = new Set();
  const stage = (kind, list, allowConceptual = false) => ({
    kind,
    allowConceptual,
    domestic,
    requiredTerms: topic
      ? [...(topic.requiredTerms || []), ...(domestic ? (topic.fa || []) : [])]
      : [],
    recognizableTerms: topic ? (topic.recognizableTerms || []) : [],
    iconicTerms: topic ? (topic.iconicTerms || []) : [],
    queries: list.filter((q) => {
      const key = q.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 10)
  });
  // برای خبر داخلی مرحله ایران‌محور جداگانه و نخست است تا نامزد خارجیِ
  // مرحله عمومی، پیش از جست‌وجوی عکس ایرانی انتخاب نشود؛ سپس مستند
  // بین‌المللی، سپس مفهومی و در ادامه زنجیره تولید هوش مصنوعی و عمومی.
  return [
    ...(domestic ? [stage("documentary-iranian", [...iranVariants(englishQueries), ...iranVariants(documentary)])] : []),
    stage("documentary", englishQueries),
    stage("documentary-broad", documentary),
    stage("conceptual", conceptual, true)
  ].filter((entry) => entry.queries.length);
}

const GENERIC_IMAGE_TERMS = new Set(["empty", "exterior", "building", "buildings", "illustration", "image", "photo", "landscape", "street", "view", "close", "up"]);
export function imageCoreTerms(query) {
  return [...new Set(String(query || "").toLowerCase()
    .replace(/incategory:"[^"]+"/gi, " ")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((term) => term.length > 2 && !GENERIC_IMAGE_TERMS.has(term)))];
}

// عکس موجود پیش‌نویس با موضوع خبر می‌خواند؟ فقط وقتی موضوع شناخته‌شده است
// داوری می‌شود؛ تصویر عمومی برنددار جایگزین صادقانه و معاف است.
export function imageMetadataRelevant(article = {}) {
  const topicText = normalizeTopicText([article.title, article.lead].join(" "));
  const topic = TOPIC_IMAGE_QUERIES.find((entry) => entry.pattern.test(topicText));
  if (!topic || !(topic.requiredTerms || []).length) return true;
  const metadata = normalizeTopicText([article.image_alt, article.image_source_url, article.image_credit].join(" "));
  if (/og-image|تصویر عمومی|نیازمند عکس/.test(metadata)) return false;
  if (!termsRe([...(topic.requiredTerms || []), ...(topic.fa || [])]).test(metadata)) return false;
  // موضوع مکانی/رویدادی: نام مکان به‌تنهایی کافی نیست؛ فراداده جلد باید
  // خود موضوعِ دیده‌شدنی را بگوید (سن/صندلی/پرده/داخل سالن)، وگرنه نمای
  // بیرونی ساختمان عمومی هم «مرتبط» شمرده می‌شود.
  if ((topic.recognizableTerms || []).length) {
    const faRecognizable = ["سن", "صندلی", "پرده", "داخل سالن", "نمای داخلی", "بالکن", "پیانو", "ارکستر", "زمین بازی", "دروازه", "نمای هوایی", "قطعات زمین", "اراضی", "مزرعه", "زمین کشاورزی"];
    return termsRe([...topic.recognizableTerms, ...faRecognizable]).test(metadata);
  }
  return true;
}

export function imageRelevanceScore(page, query) {
  const info = page.imageinfo && page.imageinfo[0];
  const meta = info?.extmetadata || {};
  const val = (k) => strip(meta[k] && meta[k].value);
  const fields = [
    [page.title, 4],
    [val("ObjectName"), 3],
    [val("ImageDescription"), 2],
    [val("Categories"), 1]
  ];
  const terms = [...new Set(String(query || "").toLowerCase()
    .replace(/incategory:"[^"]+"/gi, " ")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((term) => term.length > 2 && !["empty", "exterior", "illustration", "image", "photo"].includes(term)))];
  let score = 0;
  for (const term of terms) {
    const re = new RegExp("(?:^|[^\\p{L}\\p{N}])" + escapeRe(term), "iu");
    for (const [text, weight] of fields) if (re.test(String(text || ""))) score += weight;
  }
  return score;
}

export async function attachGenericBrandedImage(env, article) {
  const next = await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(article.id).first();
  const snapshot = JSON.stringify({ title: article.title, slug: article.slug, lead: article.lead, body: article.body, status: article.status, seo_title: article.seo_title, meta_description: article.meta_description, image_url: article.image_url, image_alt: article.image_alt, image_credit: article.image_credit, image_license: article.image_license, image_source_url: article.image_source_url });
  const updated = await env.DB.prepare("UPDATE articles SET image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,image_manual=0,updated_at=? WHERE id=? AND " + AUTOMATIC_IMAGE_GUARD)
    .bind(GENERIC_BRANDED_IMAGE.imageUrl, GENERIC_BRANDED_IMAGE.alt, GENERIC_BRANDED_IMAGE.credit, GENERIC_BRANDED_IMAGE.license, GENERIC_BRANDED_IMAGE.sourceUrl, stamp(), article.id).run();
  assertAutomaticUpdateApplied(updated);
  await env.DB.batch([
    ...articleImageDeleteStatements(env.DB, "article_id=? AND created_by IS NULL", article.id),
    env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,NULL,?)")
      .bind(uid(), article.id, Number(next.n), snapshot, "ثبت نسخه پیش از پیوست تصویر عمومی اختصاصی فصل سوم"),
    env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_image_generic_attached','article',?,?)")
      .bind(uid(), article.id, JSON.stringify({ fallback_kind: "generic_branded", source: GENERIC_BRANDED_IMAGE.sourceUrl, event_photo: false }))
  ]);
  return { imageUrl: GENERIC_BRANDED_IMAGE.imageUrl, file: "تصویر عمومی اختصاصی فصل سوم", license: GENERIC_BRANDED_IMAGE.license, fallbackKind: "generic_branded" };
}


// ── تولید تصویر مرتبط با هوش مصنوعی (جایگزین نهایی پیش از تصویر عمومی) ──
// تولید فقط پس از شکست جست‌وجوی تصویر مجاز انجام می‌شود. تلاش نخست از FLUX
// و تلاش بعدی، در صورت باقی‌بودن سقف روزانه، از Lucid Origin برای رندر دقیق‌تر
// عبارت فارسی استفاده می‌کند. مدل متنی سقف مستقل و پایین‌تری دارد تا هزینه
// کنترل شود؛ هر تصویر قبل از اتصال باید از کنترل بصری و املای دقیق عبور کند.
export const AI_IMAGE_MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
export const AI_IMAGE_FALLBACK_MODEL = "@cf/black-forest-labs/flux-1-schnell";
export const AI_IMAGE_TEXT_MODEL = "@cf/leonardo/lucid-origin";
const AI_IMAGE_MAX_BYTES = 1024 * 1024;
const AI_IMAGE_TIMEOUT_MS = 18000;

// قاعده شهرام (۲ دی ۱۴۰۵): در عکس تولیدی خبر، کلیدواژه یا عبارت کوتاه
// موضوع خبر روی عنصر طبیعی صحنه (مانیتور، پوشه، سند، تابلو، جلد کتاب)
// با املای درست و خوانا بیاید تا تناسب عکس با خبر در نگاه اول روشن شود؛
// نوشته غلط، ناقص یا نامرتبط ممنوع است و هر عکس پیش از پذیرش بصری
// بررسی می‌شود. نمونه شهرام: خبر اساسنامه شرکت‌ها با نوشته «اساسنامه
// شرکت‌ها» یا «سامانه کاتب» روی مانیتور.
const COVER_PHRASE_STOP = new Set([
  "در", "به", "از", "با", "را", "و", "که", "شد", "می‌شود", "است", "بود",
  "برای", "تا", "بر", "نیز", "هم", "این", "آن", "پس", "پیش", "بدون",
  "علیه", "درباره", "میان", "هنگام", "چند", "هنوز", "خبر", "داد", "اعلام",
  "کرد", "کردند", "گفت", "گفتند", "افزود", "اظهار", "نمود", "شده", "شدند",
  "راه‌اندازی", "راه", "اندازی", "آغاز", "شروع", "ثبت", "می‌کند", "می‌کنند"
]);
const COVER_SPEAKER_PREFIXES = new Set([
  "سردار", "سرهنگ", "سرتیپ", "سپهبد", "فرمانده", "رئیس", "رییس",
  "وزیر", "معاون", "مدیر", "دادستان", "قاضی", "استاندار", "شهردار",
  "سخنگو", "رئیس‌کل", "رییس‌کل"
]);
export function coverKeywordPhrase(title = "") {
  const words = strip(title).replace(/[؟?!.:؛«»"()]/g, " ").split(/\s+/).filter(Boolean);
  // اگر تیتر با عنوان شغلی/نظامی و نام گوینده شروع شود، آن دو واژه
  // از عبارت جلد کنار گذاشته می‌شوند تا موضوع خبر روی تصویر بیاید.
  const start = COVER_SPEAKER_PREFIXES.has(words[0]) ? 2 : 0;
  const picked = [];
  for (let i = start; i < words.length && picked.length < 4; i++) {
    const word = words[i];
    if (COVER_PHRASE_STOP.has(word)) continue;
    picked.push(word);
  }
  return picked.length >= 2 ? picked.join(" ") : "";
}

export function buildAiImagePrompt(article = {}, queries = []) {
  const supplied = (Array.isArray(queries) ? queries : [queries])
    .map((q) => strip(q).slice(0, 120)).filter((q) => /[a-z]/i.test(q));
  const plan = buildImageSearchPlan(article, queries);
  const broad = plan.find((stage) => stage.kind === "documentary-broad");
  const subject = (supplied[0] || (broad && broad.queries[0]) || "scales of justice and law books")
    .replace(/\b(empty|exterior|illustration|photo|image)\b/gi, " ").replace(/\s+/g, " ").trim();
  const phrase = coverKeywordPhrase(article.title || "");
  const textRule = phrase
    ? "a natural element of the scene (computer monitor, document folder, official document, sign or book cover) displays one large clearly readable Persian headline reading exactly «" + phrase + "» in correct Persian spelling, perfectly legible, and this is the only readable text in the entire image; no other text, no Latin letters, no numbers, no logos, no watermark"
    : "no text, no letters, no numbers, no logos, no watermark";
  return ("Editorial news cover image of " + subject +
    ", wide landscape composition, photorealistic, natural light, high detail, dignified and elegant, " +
    "no people, no faces, no hands, " + textRule).slice(0, 700);
}

function decodeGeneratedImage(result) {
  const b64 = result && typeof result.image === "string" ? result.image : "";
  if (!b64) throw new Error("خروجی مدل تصویر خالی است");
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const mime = signatureOK("image/jpeg", bytes) ? "image/jpeg"
    : signatureOK("image/png", bytes) ? "image/png"
    : signatureOK("image/webp", bytes) ? "image/webp" : "";
  if (!mime) throw new Error("قالب تصویر تولیدشده معتبر نیست");
  if (bytes.length < MIN_BYTES || bytes.length > AI_IMAGE_MAX_BYTES) throw new Error("حجم تصویر تولیدشده مجاز نیست");
  return { mime, bytes };
}

const withTimeout = (promise, ms) => {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("مهلت تولید تصویر تمام شد")), ms); })
  ]).finally(() => clearTimeout(timer));
};

export async function generateAiImageFile(env, prompt, timeoutMs = AI_IMAGE_TIMEOUT_MS, options = {}) {
  if (!env || !env.AI || typeof env.AI.run !== "function") return null;
  let lastError = null;
  // در تلاش دوم، مدل تخصصی‌ترِ رندر متن فارسی را پیش از FLUX امتحان کن.
  // اگر مدل در حساب فعال نباشد یا خطا بدهد، زنجیره قدیمی بدون توقف ادامه می‌یابد.
  if (options.textAccurate) {
    try {
      const result = await withTimeout(env.AI.run(AI_IMAGE_TEXT_MODEL, {
        prompt, width: 1024, height: 768, num_steps: 20, guidance: 7.5
      }), timeoutMs || AI_IMAGE_TIMEOUT_MS);
      return { ...decodeGeneratedImage(result), model: AI_IMAGE_TEXT_MODEL };
    } catch (error) { lastError = error; }
  }
  // تلاش نخست: FLUX.2 [klein] 4B با ابعاد افقی (ورودی multipart).
  try {
    const form = new FormData();
    form.append("prompt", prompt);
    form.append("width", "1280");
    form.append("height", "768");
    const formResponse = new Response(form);
    const firstBudget = Math.max(1000, Math.floor((timeoutMs || AI_IMAGE_TIMEOUT_MS) * 0.6));
    const result = await withTimeout(env.AI.run(AI_IMAGE_MODEL, {
      multipart: { body: formResponse.body, contentType: formResponse.headers.get("content-type") }
    }), firstBudget);
    return { ...decodeGeneratedImage(result), model: AI_IMAGE_MODEL };
  } catch (error) { lastError = error; }
  // تلاش دوم: FLUX.1 [schnell] با ورودی JSON ساده.
  try {
    const result = await withTimeout(env.AI.run(AI_IMAGE_FALLBACK_MODEL, { prompt, steps: 4 }), Math.max(1000, (timeoutMs || AI_IMAGE_TIMEOUT_MS) * 0.4));
    return { ...decodeGeneratedImage(result), model: AI_IMAGE_FALLBACK_MODEL };
  } catch (error) { lastError = error; }
  throw lastError || new Error("تولید تصویر ناموفق بود");
}

export async function attachGeneratedImage(env, article, file, prompt) {
  const key = "articles/" + article.id + "/" + uid() + "." + EXT[file.mime];
  const imageUrl = "https://faslesevom.ir/media/" + key;
  const data = bytesToArrayBuffer(file.bytes);
  if (!data) throw new Error("داده تصویر تولیدشده خالی است؛ ذخیره نمی‌شود.");
  const alt = ("تصویر مرتبط با موضوع خبر: " + strip(article.title)).slice(0, 240);
  const next = await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(article.id).first();
  const snapshot = JSON.stringify({ title: article.title, slug: article.slug, lead: article.lead, body: article.body, status: article.status, seo_title: article.seo_title, meta_description: article.meta_description, image_url: article.image_url, image_alt: article.image_alt, image_credit: article.image_credit, image_license: article.image_license, image_source_url: article.image_source_url });
  const updated = await env.DB.prepare("UPDATE articles SET image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,image_manual=0,updated_at=? WHERE id=? AND " + AUTOMATIC_IMAGE_GUARD)
    .bind(imageUrl, alt, "فصل سوم", "تصویر تولیدشده با هوش مصنوعی (Cloudflare Workers AI)", "workers-ai://" + file.model, stamp(), article.id).run();
  assertAutomaticUpdateApplied(updated);
  await env.DB.batch([
    ...articleImageDeleteStatements(env.DB, "article_id=? AND created_by IS NULL", article.id),
    ...articleImageInsertStatements(env.DB, { key, articleId: article.id, mime: file.mime, bytes: file.bytes, createdAt: stamp() }),
    env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,NULL,?)").bind(uid(), article.id, Number(next.n), snapshot, "ثبت نسخه پیش از پیوست تصویر تولیدشده مرتبط"),
    env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_image_ai_generated','article',?,?)")
      .bind(uid(), article.id, JSON.stringify({ fallback_kind: "ai_generated", model: file.model, prompt, event_photo: false }))
  ]);
  return { imageUrl, file: "تصویر تولیدشده مرتبط با موضوع خبر", license: "تصویر تولیدشده با هوش مصنوعی (Cloudflare Workers AI)", fallbackKind: "ai_generated" };
}

// نگهبان هزینه/سهمیه: سقف روزانه تلاش تولید و حداکثر سه تلاش برای هر
// خبر در شبانه‌روز. تلاش ردشده/ناموفق هم شمرده می‌شود؛ پیش‌تر فقط
// تولید موفقِ پیوست‌شده در سقف بود و رد بصری مکرر سهمیه را بی‌حساب
// می‌خورد. خطای بررسی سقف، تولید را متوقف می‌کند.
async function aiImageAttemptStats(env, article) {
  const perDay = clamp(env.AI_IMAGE_PER_DAY, 20, 1, 60);
  const textPerDay = clamp(env.AI_IMAGE_TEXT_PER_DAY, 2, 1, 5);
  const row = await env.DB.prepare(
    "SELECT COUNT(*) n, SUM(CASE WHEN entity_id=? THEN 1 ELSE 0 END) mine, SUM(CASE WHEN json_extract(details_json,'$.model_strategy')='text_accurate' THEN 1 ELSE 0 END) text_n FROM audit_logs WHERE action='article_image_ai_generation_attempt' AND created_at >= datetime('now','-1 day')"
  ).bind(article.id).first();
  const total = Number(row?.n || 0);
  const mine = Number(row?.mine || 0);
  const textTotal = Number(row?.text_n || 0);
  return { total, mine, textTotal, textAvailable: textTotal < textPerDay, available: mine < 3 && total < perDay };
}

export async function aiImageBudgetAvailable(env, article) {
  return (await aiImageAttemptStats(env, article)).available;
}

export async function tryAttachAiGeneratedImage(env, article, queries, timeoutMs = AI_IMAGE_TIMEOUT_MS) {
  if (!env || !env.AI || typeof env.AI.run !== "function") return null;
  const phrase = coverKeywordPhrase(article.title || "");
  if (!phrase) return null;
  const prompt = buildAiImagePrompt(article, queries);
  // تصویر تولیدشده هم مثل نامزد مستند بررسی بصری می‌شود؛ رد صریح یعنی
  // یک تولید دوباره با همان موضوع، و فقط پس از آن زنجیره به عمومی می‌رسد.
  let lastError = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const attemptStats = await aiImageAttemptStats(env, article);
    if (!attemptStats.available) return null;
    const textAccurate = attemptStats.mine > 0 && attemptStats.textAvailable;
    await env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_image_ai_generation_attempt','article',?,?)")
      .bind(uid(), article.id, JSON.stringify({ attempt: attemptStats.mine + 1, model_strategy: textAccurate ? "text_accurate" : "standard", requested_model: textAccurate ? AI_IMAGE_TEXT_MODEL : AI_IMAGE_MODEL, prompt })).run();
    let file;
    try { file = await generateAiImageFile(env, prompt, timeoutMs, { textAccurate }); }
    catch (error) {
      if (classifyAiCapError(error)) {
        await recordAiCapAlert(env, { provider: "cloudflare", task: "image", error: error?.message,
          fallbackState: "تولید تصویر متوقف است؛ پرونده نیازمند عکس نگه داشته می‌شود." });
      }
      throw error;
    }
    if (!file) return null;
    let visual = null;
    try {
      visual = await verifyImageVisually(env, article, file, {
        domestic: isDomesticImageSubject(article, queries),
        stageKind: "ai-generated",
        expectedPersianPhrase: phrase,
        timeoutMs: 8000
      });
    } catch (error) { lastError = error; }
    if (!visual || visual.unavailable || !visual.verdict || !visual.verdict.accepted) {
      // بدون بررسی بصریِ موفق و عبارت فارسی دقیق و خوانا، تصویر تولیدی
      // هرگز پذیرفته نمی‌شود؛ پرونده با علت دقیق نگه داشته می‌شود.
      console.error("تصویر تولیدشده پذیرفته نشد:", article.id,
        visual?.verdict?.rejection || visual?.code || "visual_unavailable");
      // سهمیه/سقف بررسی بصری با تولید دوم حل نمی‌شود؛ تولید دوباره فقط
      // سهمیه Workers AI و یک فراخوان بصری دیگر می‌سوزاند.
      if (visual?.unavailable && visual.code === "visual_quota") break;
      continue;
    }
    const attached = await attachGeneratedImage(env, article, file, prompt);
    return { ...attached, visual: visual && !visual.unavailable ? visual.verdict : null, visualUnavailable: visual?.unavailable || undefined };
  }
  if (lastError) throw lastError;
  return null;
}


// عکس همان خبر از صفحه منبع اصلی، نخستین نامزد است (دستور شهرام): منشأ
// صفحه منبع و تاریخ انتشار خبر ثبت می‌شود و خود عکس پیش از پذیرش بصری
// بررسی می‌شود؛ واترمارک/لوگو، چهره کودک و شخص غیرموضوع رد است.
export function extractOgImage(html, baseUrl) {
  const text = String(html || "").slice(0, 400000);
  const match = text.match(/<meta[^>]+(?:property|name)=["']og:image(?::url)?["'][^>]+content=["']([^"']+)["']/i)
    || text.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image(?::url)?["']/i);
  if (!match) return null;
  try {
    const url = new URL(match[1].replace(/&amp;/g, "&"), baseUrl);
    return url.protocol === "https:" ? url.toString() : null;
  } catch { return null; }
}

export async function tryAttachSameNewsImage(env, article, sourceUrl, publishedAt, timeoutMs = 12000, onVisualAttempt = null) {
  let pageUrl;
  try { pageUrl = new URL(String(sourceUrl || "")); } catch { return null; }
  if (pageUrl.protocol !== "https:") return null;
  const deadline = Date.now() + Math.max(2000, timeoutMs);
  const page = await fetch(pageUrl.toString(), {
    headers: { "user-agent": UA, accept: "text/html" },
    signal: AbortSignal.timeout(Math.min(6000, Math.max(500, deadline - Date.now())))
  });
  if (!page.ok) return null;
  const ogImage = extractOgImage(await page.text(), pageUrl.toString());
  if (!ogImage) return null;
  const file = await downloadImageFile(ogImage, Math.max(500, deadline - Date.now()));
  // برای داوری بصری نخست بندانگشتی کوچک همان عکس آزموده می‌شود؛ فایل
  // کامل فقط وقتی به مدل می‌رود که بندانگشتی در دسترس نباشد.
  let visualFile = file;
  try { visualFile = await downloadVisualThumbnail(ogImage, Math.max(500, deadline - Date.now())); } catch {}
  if (typeof onVisualAttempt === "function") onVisualAttempt();
  const visual = await verifyImageVisually(env, article, visualFile, {
    domestic: isDomesticImageSubject(article, []),
    stageKind: "same-news",
    allowPersonSubject: true,
    timeoutMs: Math.max(500, deadline - Date.now())
  });
  if (!visual || visual.unavailable || !visual.verdict?.accepted) return null;
  const key = "articles/" + article.id + "/" + uid() + "." + EXT[file.mime];
  const imageUrl = "https://faslesevom.ir/media/" + key;
  const next = await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(article.id).first();
  const snapshot = JSON.stringify({ title: article.title, slug: article.slug, lead: article.lead, body: article.body, status: article.status, seo_title: article.seo_title, meta_description: article.meta_description, image_url: article.image_url, image_alt: article.image_alt, image_credit: article.image_credit, image_license: article.image_license, image_source_url: article.image_source_url });
  const updated = await env.DB.prepare("UPDATE articles SET image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,image_manual=0,updated_at=? WHERE id=? AND " + AUTOMATIC_IMAGE_GUARD)
    .bind(imageUrl, ("عکس همان خبر: " + strip(article.title)).slice(0, 240), "عکس همان خبر از منبع اصلی", "عکس همان خبر؛ منشأ و تاریخ در منبع ثبت شده است", pageUrl.toString(), stamp(), article.id).run();
  assertAutomaticUpdateApplied(updated);
  await env.DB.batch([
    ...articleImageDeleteStatements(env.DB, "article_id=? AND created_by IS NULL", article.id),
    ...articleImageInsertStatements(env.DB, { key, articleId: article.id, mime: file.mime, bytes: file.bytes, createdAt: stamp() }),
    env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,NULL,?)").bind(uid(), article.id, Number(next.n), snapshot, "ثبت نسخه پیش از پیوست عکس همان خبر"),
    env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_image_same_news_attached','article',?,?)")
      .bind(uid(), article.id, JSON.stringify({ source_page: pageUrl.toString(), source_image: ogImage, published_at: publishedAt || null, visual: visual.verdict, model: visual.model }))
  ]);
  return { imageUrl, file: "عکس همان خبر از منبع اصلی", license: "عکس همان خبر؛ منشأ و تاریخ در منبع ثبت شده است", fallbackKind: "same_news", visual: visual.verdict };
}

export async function attachRelevantImageWithResult(env, article, queries, alt, opts = {}) {
  const risk = classifyEditorialRisk({
    title: article?.title, lead: article?.lead, body: article?.body,
    deskTitle: article?.desk_title || article?.deskTitle || "",
    deskCode: article?.desk_code || article?.deskCode || "",
    geography: article?.geography || article?.ai_geography || null
  });
  if (risk.classification === "blocked") {
    return { ok: false, code: "EDITORIAL_POLICY_BLOCKED", reason: risk.reason };
  }
  // عکس دستی دبیر بازبینی انسانی شده و بر هر زنجیره خودکار و پین قدیمی مقدم است.
  if (article?.image_url && isEditorManualCover(article)) {
    return { ok: true, image: { imageUrl: article.image_url, file: "عکس پیوست‌شده توسط دبیر", license: article.image_license || "عکس پیوست‌شده توسط دبیر", fallbackKind: "editor_manual" } };
  }
  const sourceItemUrl = article?.source_item_url || article?.item_url || opts.sourceItemUrl || "";
  let sameNewsVisualChecks = 0;
  if (sourceItemUrl) {
    try {
      const sameNews = await tryAttachSameNewsImage(env, article, sourceItemUrl, article?.source_published_at || opts.sourcePublishedAt || null, 12000, () => { sameNewsVisualChecks++; });
      if (sameNews) return { ok: true, image: sameNews, rejected: {}, visualChecks: sameNewsVisualChecks, visualVerdicts: [{ source: sourceItemUrl, stage: "same-news", ...sameNews.visual }] };
    } catch (error) {
      if (error?.code === "MANUAL_PHOTO_PROTECTED") return { ok: true, image: { imageUrl: article.image_url, file: "عکس پیوست‌شده توسط دبیر", fallbackKind: "editor_manual" } };
      console.error("عکس همان خبر پذیرفته نشد:", article.id, String(error && error.message || error).slice(0, 180));
    }
  }
  const plan = buildImageSearchPlan(article, queries);
  const used = new Set();
  const rejected = {};
  const visualCheckedSources = new Set();
  const visualVerdicts = [];
  const maxVisualChecks = visualImageMaxChecks(env);
  let foundPages = 0, eligibleFiles = 0, searchError = "", lastFileError = "", downloads = 0;
  let visualChecks = sameNewsVisualChecks, visualUnavailable = null, visualBudgetExhausted = false;
  // بودجه سخت کل مرحله: هرگز در کنترل تصویر پارک نمی‌شود. جست‌وجو و
  // بررسی بصری تا ذخیره جایگزین ادامه دارد؛ سپس تولید هوش مصنوعی و در
  // پایان تصویر عمومی، همه در همان اجرا و زیر سقف کلی.
  const stageStartedAt = Date.now();
  const stageBudgetMs = clamp(opts.budgetMs, IMAGE_STAGE_BUDGET_MS, 5000, IMAGE_STAGE_BUDGET_MS);
  const stageDeadline = stageStartedAt + stageBudgetMs;
  const documentaryDeadline = stageDeadline - (opts.allowAiFallback === false ? 3000 : IMAGE_AI_RESERVE_MS);
  const remainingMs = (deadline) => deadline - Date.now();
  const elapsedMs = () => Date.now() - stageStartedAt;
  for (const stage of plan) {
    if (visualUnavailable || visualBudgetExhausted || remainingMs(documentaryDeadline) < 1500) break;
    // جست‌وجوهای یک مرحله هم‌زمان‌اند؛ ترتیبی‌بودن آن‌ها مرحله تصویر را
    // چند دقیقه کش می‌داد. ارزیابی و اولویت عبارت‌ها همان ترتیب قبلی است.
    const stageSearches = [];
    for (let offset = 0; offset < stage.queries.length; offset += 3) {
      stageSearches.push(...await Promise.all(stage.queries.slice(offset, offset + 3).map(async (query) => {
        try { return { query, pages: await searchCommons(query, remainingMs(documentaryDeadline)) }; }
        catch (error) { return { query, pages: null, error: String(error && error.message || error).slice(0, 180) }; }
      })));
    }
    // نامزدهای همه عبارت‌های یک مرحله با هم رتبه‌بندی می‌شوند تا عبارت
    // ایران‌محور و عمومی در یک میدان سنجیده شوند: ارتباط موضوعی اول و
    // برای خبر داخلی، ایرانی‌بودن فقط تساوی ارتباط را می‌شکند.
    const eligibleByUrl = new Map();
    for (const search of stageSearches) {
      const query = search.query;
      const terms = imageCoreTerms(query).slice(0, 8);
      if (!terms.length) continue;
      const re = termsRe(terms);
      if (!search.pages) { searchError = search.error; continue; }
      const pages = search.pages;
      foundPages += pages.length;
      try {
        for (const url of await usedImageSourceUrls(env, pages.map((page) => page.imageinfo?.[0]?.descriptionurl))) used.add(url);
      } catch {
        return { ok: false, code: "IMAGE_LOOKUP_FAILED", reason: "فهرست تصاویر استفاده‌شده قابل بررسی نبود؛ برای جلوگیری از پیوست نامطمئن، تصویر ذخیره نشد." };
      }
      for (const page of pages) {
        const reason = evaluate(page, re, used, { allowConceptual: stage.allowConceptual, requiredTerms: stage.requiredTerms, domestic: stage.domestic, recognizableTerms: stage.recognizableTerms, iconicTerms: stage.iconicTerms });
        if (reason) { rejected[reason] = (rejected[reason] || 0) + 1; continue; }
        const iranianScore = stage.domestic ? iranianImageScore(page) : 0;
        // مرحله ایران‌محور فقط نامزد ایرانی می‌پذیرد؛ نتیجه خارجیِ همان
        // جست‌وجو نباید پیش از پایان جست‌وجوی ایرانی انتخاب شود.
        if (stage.kind === "documentary-iranian" && iranianScore <= 0) { rejected.not_iranian = (rejected.not_iranian || 0) + 1; continue; }
        const score = imageRelevanceScore(page, query);
        // تطابق فقط در دسته‌بندی (امتیاز ۱) ارتباط موضوعی را ثابت نمی‌کند؛
        // واژه هسته‌ای باید در عنوان، نام شیء یا شرح تصویر آمده باشد.
        if (score < 3) { rejected.irrelevant = (rejected.irrelevant || 0) + 1; continue; }
        const key = page.imageinfo[0].descriptionurl;
        const candidate = { page, score, iranianScore };
        const previous = eligibleByUrl.get(key);
        if (!previous || candidate.score > previous.score) eligibleByUrl.set(key, candidate);
      }
    }
    const eligible = rankImageCandidates([...eligibleByUrl.values()], { domestic: stage.domestic })
      .filter(({ page }) => !visualCheckedSources.has(page.imageinfo[0].descriptionurl));
    // بررسی بصری نامزدهای یک مرحله دسته‌ای و موازی است (حداکثر ۳ هم‌زمان)
    // و انتخاب نهایی همچنان بالاترین رتبه پذیرفته‌شده است؛ اولویت ایرانی
    // و ترتیب مرحله‌ها حفظ می‌شود و نامزد ردشده دوباره بررسی نمی‌شود.
    let cursor = 0;
    while (cursor < eligible.length && downloads < DOWNLOADS_PER_ARTICLE) {
      if (visualChecks >= maxVisualChecks) {
        visualBudgetExhausted = true;
        rejected.visual_budget_exhausted = (rejected.visual_budget_exhausted || 0) + 1;
        break;
      }
      if (remainingMs(documentaryDeadline) < 1500) {
        rejected.image_stage_budget_exhausted = (rejected.image_stage_budget_exhausted || 0) + 1;
        break;
      }
      const batch = eligible.slice(cursor, cursor + Math.min(IMAGE_VISUAL_BATCH, maxVisualChecks - visualChecks));
      cursor += batch.length;
      eligibleFiles += batch.length;
      visualChecks += batch.length;
      for (const { page } of batch) visualCheckedSources.add(page.imageinfo[0].descriptionurl);
      const results = await Promise.all(batch.map(async (candidate) => {
        const sourceUrl = candidate.page.imageinfo[0].descriptionurl;
        try {
          const thumbnail = await downloadVisualThumbnail(candidate.page.imageinfo[0].thumburl, remainingMs(documentaryDeadline));
          const visual = await verifyImageVisually(env, article, thumbnail, {
            domestic: stage.domestic,
            stageKind: stage.kind,
            timeoutMs: remainingMs(documentaryDeadline)
          });
          return { ...candidate, sourceUrl, visual };
        } catch (error) {
          return { ...candidate, sourceUrl, thumbnailError: String(error && error.message || error).slice(0, 180) };
        }
      }));
      const accepted = [];
      for (const result of results) {
        if (result.thumbnailError) {
          rejected.visual_thumbnail_failed = (rejected.visual_thumbnail_failed || 0) + 1;
          console.error("بندانگشتی بررسی بصری ناموفق:", article.id, result.thumbnailError);
          continue;
        }
        if (result.visual.unavailable) {
          if (!visualUnavailable) visualUnavailable = result.visual;
          rejected[result.visual.code] = (rejected[result.visual.code] || 0) + 1;
          continue;
        }
        visualVerdicts.push({
          source: result.sourceUrl,
          stage: stage.kind,
          model: result.visual.model,
          ...result.visual.verdict
        });
        if (!result.visual.verdict.accepted) {
          rejected[result.visual.verdict.rejection] = (rejected[result.visual.verdict.rejection] || 0) + 1;
          continue;
        }
        accepted.push(result);
      }
      for (const result of accepted) {
        if (downloads >= DOWNLOADS_PER_ARTICLE) break;
        downloads++;
        try {
          const file = await downloadImageFile(result.page.imageinfo[0].thumburl, remainingMs(stageDeadline) - 2000);
          const imageAlt = stage.allowConceptual
            ? "تصویر مفهومی مرتبط با موضوع خبر؛ عکس رویداد نیست"
            : (strip(alt).slice(0, 240) || ("تصویر آرشیوی مرتبط با " + article.title).slice(0, 240));
          const image = await attach(env, article, result.page, file, imageAlt, {
            ...result.visual.verdict,
            model: result.visual.model,
            stage: stage.kind,
            checks: visualChecks,
            rejectedBeforeAccept: visualVerdicts.filter((item) => !item.accepted)
          });
          return {
            ok: true,
            image: { ...image, fallbackKind: stage.kind, iranian: result.iranianScore > 0 },
            rejected,
            visualChecks,
            visualVerdicts,
            elapsedMs: elapsedMs()
          };
        } catch (error) {
          if (error?.code === "MANUAL_PHOTO_PROTECTED") return { ok: true, image: { imageUrl: article.image_url, file: "عکس پیوست‌شده توسط دبیر", fallbackKind: "editor_manual" }, rejected, visualChecks, visualVerdicts, elapsedMs: elapsedMs() };
          lastFileError = String(error && error.message || error).slice(0, 180);
          rejected.download_or_save_failed = (rejected.download_or_save_failed || 0) + 1;
          console.error("دریافت یا ذخیره تصویر مرتبط ناموفق:", article.id, lastFileError);
        }
      }
      if (visualUnavailable) break;
    }
  }
  if (opts.allowGenericFallback === false) {
    if (visualUnavailable) return { ok: false, code: "IMAGE_VISUAL_UNAVAILABLE", reason: visualUnavailable.reason + " نامزد بدون بررسی بصری پذیرفته نشد.", rejected, visualChecks, visualVerdicts };
    if (!foundPages && searchError) return { ok: false, code: "IMAGE_SEARCH_FAILED", reason: "جست‌وجوی تصویر در Wikimedia Commons با خطا روبه‌رو شد: " + searchError };
    if (!foundPages) return { ok: false, code: "IMAGE_NOT_FOUND", reason: "برای عبارت‌های جست‌وجوی این خبر تصویری در Wikimedia Commons پیدا نشد." };
    if (eligibleFiles && lastFileError) return { ok: false, code: "IMAGE_DOWNLOAD_OR_SAVE_FAILED", reason: "تصویر مرتبط با مجوز قابل قبول پیدا شد، اما دریافت یا ذخیره آن ناموفق بود: " + lastFileError };
    return { ok: false, code: "IMAGE_CANDIDATES_REJECTED", reason: "تصاویر یافت‌شده پس از کنترل رد شدند و تصویر پیوست نشد.", rejected, visualChecks, visualVerdicts };
  }
  // جایگزین نهایی پیش از تصویر عمومی: تولید تصویر مرتبط با هوش مصنوعی
  // (Workers AI رایگان). شکست یا اتمام سهمیه، خبر را متوقف نمی‌کند و
  // زنجیره به تصویر عمومی اختصاصی می‌رسد.
  if (opts.allowAiFallback !== false && visualUnavailable?.code !== "visual_quota") {
    try {
      const aiBudget = remainingMs(stageDeadline) - 3000;
      const generated = aiBudget >= 3000
        ? await tryAttachAiGeneratedImage(env, article, queries, aiBudget)
        : null;
      if (generated) return { ok: true, image: generated, rejected, visualChecks, visualVerdicts, visualUnavailable: visualUnavailable || undefined, searchError: searchError || undefined, elapsedMs: elapsedMs() };
    } catch (error) {
      if (error?.code === "MANUAL_PHOTO_PROTECTED") return { ok: true, image: { imageUrl: article.image_url, file: "عکس پیوست‌شده توسط دبیر", fallbackKind: "editor_manual" }, rejected, visualChecks, visualVerdicts, elapsedMs: elapsedMs() };
      console.error("تولید تصویر مرتبط ناموفق:", article.id, String(error && error.message || error).slice(0, 180));
    }
  }
  // مرحله نهایی: جلد عمومی/لوگو و عکس موجودِ بررسی‌نشده «موفق» نیستند.
  // پرونده با علت دقیق نگه داشته می‌شود تا عکس مرتبط واقعی یا دستی برسد؛
  // عکس دستی قفل‌شده در ابتدای زنجیره حفظ شده و اینجا دست نمی‌خورد.
  const heldReason = visualUnavailable
    ? visualUnavailable.reason + " نامزد بدون بررسی بصری پذیرفته نشد و پرونده نیازمند عکس نگه داشته شد."
    : "عکس همان خبر، نامزد مرتبطِ دارای منشأ و تاریخ و بررسی بصری موفق، یا تصویر تولیدی با عبارت فارسی دقیق و خوانا پیدا نشد؛ پرونده نیازمند عکس نگه داشته شد.";
  return {
    ok: false,
    code: "IMAGE_HELD_NEEDS_PHOTO",
    reason: heldReason,
    rejected,
    visualChecks,
    visualVerdicts,
    visualUnavailable: visualUnavailable || undefined,
    searchError: searchError || undefined,
    elapsedMs: elapsedMs()
  };
}

export async function attachRelevantImage(env, article, queries, alt) {
  const result = await attachRelevantImageWithResult(env, article, queries, alt);
  return result.ok ? result.image : null;
}

export async function attach(env, article, candidate, file, alt, visual = null) {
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
  const updated = await env.DB.prepare("UPDATE articles SET image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,image_manual=0,updated_at=? WHERE id=? AND " + AUTOMATIC_IMAGE_GUARD)
    .bind(imageUrl, alt, credit, license, info.descriptionurl, stamp(), article.id).run();
  assertAutomaticUpdateApplied(updated);
  await env.DB.batch([
    ...articleImageDeleteStatements(env.DB, "article_id=? AND created_by IS NULL", article.id),
    ...articleImageInsertStatements(env.DB, { key, articleId: article.id, mime: file.mime, bytes: file.bytes, createdAt: stamp() }),
    env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,NULL,?)").bind(uid(), article.id, Number(next.n), snapshot, "ثبت نسخه پیش از افزودن خودکار تصویر آرشیوی با مجوز آزاد"),
    env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_image_auto_attached','article',?,?)").bind(uid(), article.id, JSON.stringify({
      file: candidate.title,
      license,
      source: info.descriptionurl,
      ...(replacing ? { replaced: true } : {}),
      ...(visual ? { visual } : {})
    }))
  ]);
  return { imageUrl, file: candidate.title, license, ...(visual ? { visual } : {}) };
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

// عکس پیوست‌شده/تغییریافته توسط دبیر با این نشان ثبت می‌شود و بر هر پین قدیمی مقدم است.
export function isEditorManualCover(a) {
  return Boolean(a) && (
    Number(a.image_manual || 0) === 1 ||
    String(a.image_license || "").includes("عکس پیوست‌شده توسط دبیر") ||
    String(a.image_credit || "").includes("عکس پیوست‌شده توسط دبیر")
  );
}

// شرط اتمیک همه نویسنده‌های خودکار: اگر دبیر در فاصله جست‌وجوی طولانی
// عکس دستی گذاشته باشد، UPDATE خودکار صفر ردیف تغییر می‌دهد و عکس دستی
// و فایل رسانه‌ای آن دست‌نخورده می‌مانند.
export const AUTOMATIC_IMAGE_GUARD = "COALESCE(image_manual,0)=0 AND COALESCE(image_license,'') NOT LIKE '%عکس پیوست‌شده توسط دبیر%' AND COALESCE(image_credit,'') NOT LIKE '%عکس پیوست‌شده توسط دبیر%'";
export class ManualPhotoProtectedError extends Error {
  constructor() { super("عکس دستی دبیر محافظت‌شده است و جایگزین خودکار نمی‌شود."); this.code = "MANUAL_PHOTO_PROTECTED"; }
}
function assertAutomaticUpdateApplied(result) {
  const changes = Number(result?.meta?.changes ?? result?.changes ?? 1);
  if (changes === 0) throw new ManualPhotoProtectedError();
}

export const isGenericPlaceholderCover = (a) =>
  Boolean(a) && (
    a.image_url === GENERIC_BRANDED_IMAGE.imageUrl ||
    a.image_source_url === GENERIC_BRANDED_IMAGE.sourceUrl ||
    /(?:^|\/)og-image\.jpg(?:\?|$)/.test(String(a.image_url || "")) ||
    /(?:^|\/)og-image\.jpg(?:\?|$)/.test(String(a.image_source_url || ""))
  );

// انتخاب خبرهای هدف هر اجرا: خبر بی‌عکس، و هر خبر — منتشرشده هم — که جلدش
// تصویر عمومی/لوگوی سایت است، حتی بدون پین در برنامه. پیش‌تر خبر منتشرشده
// با جلد لوگو و بی‌پین هرگز هدف نمی‌شد و لوگو برای همیشه جلد می‌ماند
// (خبر بندر بیروت و کالابرگ، ۲۵ آذر ۱۴۰۵). عکس واقعی موجود — دستی دبیر یا
// اصلاح‌شده با مهاجرت — هرگز هدف چرخه تصویر و پین‌های قدیمی نمی‌شود.
export function selectImageTargets(rows, plan) {
  const hasImage = (a) => a.image_url && String(a.image_url).trim() !== "";
  return (rows || []).filter((a) => {
    if (isEditorManualCover(a)) return false;
    if (hasImage(a) && !isGenericPlaceholderCover(a)) return false;
    if (isGenericPlaceholderCover(a)) return true;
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

export function imageRetryBackoffMinutes(failedRuns) {
  const index = Math.max(0, Math.min(IMAGE_RETRY_BACKOFF_MINUTES.length - 1, Number(failedRuns || 1) - 1));
  return IMAGE_RETRY_BACKOFF_MINUTES[index];
}

export async function runImagePlan(env, opts = {}) {
  const plan = opts.plan || IMAGE_PLAN, fallback = opts.fallback === undefined ? FALLBACK : opts.fallback;
  const perRun = clamp(opts.limit || env.IMAGE_PER_RUN, 3, 1, 6);
  const rows = await env.DB.prepare(
    "SELECT a.id,a.title,a.slug,a.lead,a.body,a.status,a.seo_title,a.meta_description,a.image_url,a.image_alt,a.image_credit,a.image_license,a.image_source_url,a.image_manual,a.updated_at,d.title AS desk_title,d.code AS desk_code,(SELECT q.classification FROM editorial_review_queue q WHERE q.article_id=a.id ORDER BY q.updated_at DESC LIMIT 1) AS editorial_classification,EXISTS (SELECT 1 FROM publication_workflows w WHERE w.article_id=a.id AND w.status='image_blocked') AS image_blocked FROM articles a LEFT JOIN desks d ON d.id=a.desk_id " +
    "WHERE a.status IN ('published','corrected','approved') OR (a.status='draft' AND EXISTS (SELECT 1 FROM editorial_review_queue q2 WHERE q2.article_id=a.id AND q2.status='awaiting_fact_check')) OR EXISTS (SELECT 1 FROM publication_workflows w WHERE w.article_id=a.id AND w.status='image_blocked') ORDER BY image_blocked DESC,a.updated_at DESC LIMIT 100"
  ).all();
  let todo = selectImageTargets(rows.results || [], plan)
    .sort((a, b) => Number(b.image_blocked || 0) - Number(a.image_blocked || 0) || Number(isGenericPlaceholderCover(b)) - Number(isGenericPlaceholderCover(a)) || String(b.updated_at || "").localeCompare(String(a.updated_at || "")));
  if (opts.onlyBlocked) todo = todo.filter((article) => article.image_blocked);
  const used = new Set();
  const summary = { pending: todo.length, attached: 0, not_found: 0, errors: 0, exhausted: 0, rescued: 0, blocked: 0, backoff: 0, generic: 0, ai_generated: 0, items: [] };
  let processed = 0;

  for (const article of todo) {
    if (processed >= perRun) break;
    const risk = classifyEditorialRisk({ title: article.title, lead: article.lead, body: article.body, deskTitle: article.desk_title || "" });
    if (article.editorial_classification === "blocked" || risk.classification === "blocked") {
      summary.blocked++;
      if (article.image_blocked && typeof opts.onBlocked === "function") {
        try { await opts.onBlocked(env, article); } catch (e) { console.error("Image-blocked policy transition failed", article.id, String(e && e.message).slice(0, 180)); }
      }
      continue;
    }
    const failed = await env.DB.prepare("SELECT COUNT(*) n,MAX(created_at) last_at,(SELECT details_json FROM audit_logs WHERE action='article_image_not_found' AND entity_id=? ORDER BY created_at DESC LIMIT 1) last_details FROM audit_logs WHERE action='article_image_not_found' AND entity_id=? AND created_at>=datetime('now','-1 day')").bind(article.id, article.id).first();
    const runs = Number(failed ? failed.n : 0);
    const lastAt = failed?.last_at ? Date.parse(failed.last_at) : NaN;
    let lastFailureCode = "";
    try { lastFailureCode = JSON.parse(failed?.last_details || "{}").code || ""; } catch {}
    // هر شکست زنجیره تصویر backoff دارد (۱۵ دقیقه تا ۱۲ ساعت بر اساس
    // شکست‌های ۲۴ ساعت گذشته)؛ پیش‌تر فقط خطای ذخیره backoff داشت و
    // خبر image_blocked هر ۱۵ دقیقه کل زنجیره و فراخوان‌های بصری و
    // تولید تصویر را از سر می‌گرفت. اجرای دستی force از آن می‌گذرد و
    // بن‌بست دائمی هم ساخته نمی‌شود.
    if (!opts.force && runs > 0 && Number.isFinite(lastAt) && Date.now() - lastAt < imageRetryBackoffMinutes(runs) * 60000) {
      summary.backoff++;
      continue;
    }
    processed++;
    const entry = plan[article.id];
    const hasPin = Array.isArray(entry) && entry.some(isPinAttempt);
    // جلد لوگو/عمومی روی خبر منتشرشده هم زنجیره کامل نجات می‌خواهد
    // (جست‌وجوی مرتبط، بررسی بصری، تولید هوش مصنوعی)، نه فقط برنامه آرشیو.
    const needsRescueChain = Boolean(article.image_blocked) || ["draft", "approved"].includes(article.status) || isGenericPlaceholderCover(article);
    let done = null, failure = null;

    if (needsRescueChain && !hasPin) {
      const draftSteps = await draftImageQuerySteps(env, article.id);
      const result = await attachRelevantImageWithResult(
        env, article, draftSteps.map((step) => step.q), draftSteps[0]?.alt || ""
      );
      if (result.ok) done = result.image;
      else failure = result;
    } else {
      // آرشیو منتشرشده و پین انسانی: همان فایل/برنامه دقیق آزموده می‌شود و
      // تصویر عمومی جای عکس منتشرشده یا پین بررسی‌شده را نمی‌گیرد.
      const steps = buildImageSteps(entry, fallback);
      const tally = {};
      const visualCheckedSources = new Set();
      const visualVerdicts = [];
      const maxVisualChecks = visualImageMaxChecks(env);
      const archiveDeadline = Date.now() + IMAGE_STAGE_BUDGET_MS;
      let downloads = 0, transient = false, visualChecks = 0, visualUnavailable = null;
      for (const step of steps) {
        if (visualUnavailable || Date.now() >= archiveDeadline) break;
        let pages;
        try {
          if (step.pin) {
            const page = await fetchCommonsFile(step.pin, archiveDeadline - Date.now());
            pages = page ? [page] : [];
          } else {
            pages = await searchCommons(step.q, archiveDeadline - Date.now());
          }
        } catch (e) {
          transient = true;
          console.error("جست‌وجوی Commons ناموفق:", article.id, String(e && e.message).slice(0, 160));
          break;
        }
        try {
          for (const url of await usedImageSourceUrls(env, pages.map((page) => page.imageinfo?.[0]?.descriptionurl))) used.add(url);
        } catch { transient = true; break; }
        for (const page of pages) {
          const reason = evaluate(page, step.re || /(?:)/, used, { pinned: Boolean(step.pin) });
          if (reason) { tally[reason] = (tally[reason] || 0) + 1; continue; }
          if (downloads >= DOWNLOADS_PER_ARTICLE) break;
          // پین دقیق، فایل ازپیش بررسی‌شده انسانی است؛ هر نامزد جست‌وجویی
          // آرشیو نیز مانند زنجیره اصلی باید پیش از پیوست دیده شود.
          let visual = null;
          if (!step.pin) {
            const sourceUrl = page.imageinfo[0].descriptionurl;
            if (visualCheckedSources.has(sourceUrl)) continue;
            if (visualChecks >= maxVisualChecks) {
              tally.visual_budget_exhausted = (tally.visual_budget_exhausted || 0) + 1;
              visualUnavailable = { code: "visual_budget_exhausted", reason: "سقف بررسی بصری این خبر تمام شد." };
              break;
            }
            try {
              const thumbnail = await downloadVisualThumbnail(page.imageinfo[0].thumburl, archiveDeadline - Date.now());
              visualChecks++;
              visualCheckedSources.add(sourceUrl);
              visual = await verifyImageVisually(env, article, thumbnail, {
                domestic: isDomesticImageSubject(article, [step.q]),
                stageKind: "archive-documentary",
                timeoutMs: archiveDeadline - Date.now()
              });
            } catch (e) {
              visualCheckedSources.add(sourceUrl);
              tally.visual_thumbnail_failed = (tally.visual_thumbnail_failed || 0) + 1;
              console.error("بندانگشتی بررسی بصری آرشیو ناموفق:", article.id, String(e && e.message).slice(0, 160));
              continue;
            }
            if (visual.unavailable) {
              visualUnavailable = visual;
              tally[visual.code] = (tally[visual.code] || 0) + 1;
              break;
            }
            visualVerdicts.push({ source: sourceUrl, stage: "archive-documentary", model: visual.model, ...visual.verdict });
            if (!visual.verdict.accepted) {
              tally[visual.verdict.rejection] = (tally[visual.verdict.rejection] || 0) + 1;
              continue;
            }
            visual = {
              ...visual.verdict,
              model: visual.model,
              stage: "archive-documentary",
              checks: visualChecks,
              rejectedBeforeAccept: visualVerdicts.filter((item) => !item.accepted)
            };
          }
          downloads++;
          try {
            const file = await downloadImageFile(page.imageinfo[0].thumburl, archiveDeadline - Date.now());
            done = await attach(env, article, page, file, step.alt, visual);
            used.add(page.imageinfo[0].descriptionurl);
            break;
          } catch (e) {
            tally.download_failed = (tally.download_failed || 0) + 1;
            console.error("افزودن تصویر ناموفق:", article.id, String(e && e.message).slice(0, 160));
          }
        }
        if (done || downloads >= DOWNLOADS_PER_ARTICLE || visualUnavailable) break;
      }
      if (!done) failure = visualUnavailable
        ? { code: "IMAGE_VISUAL_UNAVAILABLE", reason: visualUnavailable.reason + " نامزد بدون بررسی بصری پذیرفته نشد.", rejected: tally, transient: true, visualChecks, visualVerdicts }
        : transient
          ? { code: "IMAGE_SEARCH_FAILED", reason: "جست‌وجوی تصویر با خطای موقت روبه‌رو شد.", rejected: tally, transient: true }
          : { code: "IMAGE_CANDIDATES_REJECTED", reason: "نامزد واجد شرایطی برای برنامه آرشیو پیدا نشد.", rejected: tally, visualChecks, visualVerdicts };
    }

    if (done) {
      summary.attached++;
      if (done.fallbackKind === "generic_branded") summary.generic++;
      if (done.fallbackKind === "ai_generated") summary.ai_generated++;
      summary.items.push({ id: article.id, file: done.file, license: done.license, fallback_kind: done.fallbackKind || "documentary", visual_status: done.visual?.status || null });
      if (article.image_blocked && typeof opts.onImageAttached === "function") {
        try { await opts.onImageAttached(env, article); summary.rescued++; }
        catch (e) { console.error("Image-blocked rescue transition failed", article.id, String(e && e.message).slice(0, 180)); }
      }
    } else if (failure?.transient) {
      summary.errors++;
    } else {
      summary.not_found++;
      await env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_image_not_found','article',?,?)")
        .bind(uid(), article.id, JSON.stringify({ round: runs + 1, code: failure?.code || "IMAGE_NOT_FOUND", rejected: failure?.rejected || {}, next_retry_minutes: imageRetryBackoffMinutes(runs + 1) })).run();
    }
  }
  return summary;
}

async function auth(req, env) {
  const sessionToken = sessionTokenOf(req);
  if (!sessionToken || !env.AUTH_SECRET) return null;
  try {
    const p = sessionToken.split(".");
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
  return json({ ok: true, ...(await runImagePlan(env, { limit, force: true, onImageAttached: opts.onImageAttached, onBlocked: opts.onBlocked })) });
}
