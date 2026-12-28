// سرو تصویر جلد خبر از دامنه خود سایت.
//
// علت: نشانی ذخیره‌شده بسیاری از خبرها (به‌ویژه منتشرشده‌ها با مهاجرت)
// مستقیم به upload/thumb.wikimedia.org اشاره می‌کند و مرورگر خواننده در
// ایران آن را نمی‌گیرد؛ کارت خبر جای عکس خالی آبی نشان می‌دهد. خط لوله
// تصویر، فایل را در D1 ذخیره و نشانی faslesevom.ir/media می‌سازد، اما
// نشانی‌های قدیمی هات‌لینک مانده‌اند. این ماژول هنگام رندر نشانی بیرونی
// را به /img/<encoded> روی همین دامنه برمی‌گرداند و ورکر تصویر را سمت
// سرور می‌گیرد و در لبه کش می‌کند.
//
// نگهبان پروکسی باز: فقط نشانی‌ای سرو می‌شود که یا میزبانش در فهرست
// مجاز تصاویر سایت باشد (Wikimedia) یا عیناً در articles.image_url
// ذخیره شده باشد؛ قالب محتوا فقط تصویر و سقف حجم مشخص است. شکست منبع
// به‌جای جای خالی، تصویر عمومی اختصاصی فصل سوم را می‌دهد.

export const FALLBACK_IMAGE_PATH = "/og-image.jpg";
const OWN_HOSTS = new Set(["faslesevom.ir", "www.faslesevom.ir"]);
const ALLOWED_IMAGE_HOSTS = new Set(["upload.wikimedia.org", "thumb.wikimedia.org", "commons.wikimedia.org"]);
const ALLOWED_CONTENT_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const PROXY_UA = "Fasl3ImageProxy/1.0 (https://faslesevom.ir/)";

const encodeUrl = (value) => {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

export function decodeProxyTarget(encoded) {
  try {
    const base64 = String(encoded || "").replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

// نشانی نمایشی تصویر: نسبی و هم‌دامنه همان می‌ماند، بیرونی از پروکسی
// هم‌دامنه می‌گذرد و نامعتبر به تصویر عمومی اختصاصی برمی‌گردد.
export function proxiedImageUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";
  // تصویر برنددار اشتراک (/share/<slug>.jpg) فقط og:image است و هرگز
  // نباید جلد کارت، اسلایدر یا صفحه خبر شود؛ جلد نمایشی همیشه تمیز است.
  if (raw.startsWith("/share/")) return FALLBACK_IMAGE_PATH;
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  let url;
  try { url = new URL(raw); } catch { return FALLBACK_IMAGE_PATH; }
  if (OWN_HOSTS.has(url.hostname.toLowerCase())) {
    if (url.pathname.startsWith("/share/")) return FALLBACK_IMAGE_PATH;
    return url.pathname + url.search;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return FALLBACK_IMAGE_PATH;
  return "/img/" + encodeUrl(url.toString());
}

export function isAllowedImageHost(value) {
  try {
    const url = new URL(String(value || ""));
    return (url.protocol === "https:" || url.protocol === "http:") && ALLOWED_IMAGE_HOSTS.has(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

// اصل بزرگ ویکی‌مدیا برای خواننده سنگین است؛ نسخه بندانگشتی ۱۲۸۰
// پیکسلی همان فایل برای کارت و جلد کافی است. اگر بندانگشتی نبود،
// دریافت اصل به‌عنوان تلاش دوم انجام می‌شود.
export function wikimediaThumbUrl(value, width = 1280) {
  let url;
  try { url = new URL(String(value || "")); } catch { return ""; }
  const host = url.hostname.toLowerCase();
  // نشانی ذخیره‌شده بعضی خبرها خودش بندانگشتی thumb.wikimedia است؛
  // همان را به عرض خواسته‌شده برگردان، وگرنه بندانگشتی کوچک (w=330)
  // هیچ نامزدی نداشت و کارت به تصویر عمومی جایگزین می‌افتاد.
  if (host === "thumb.wikimedia.org") {
    const thumb = url.pathname.match(/^\/wikipedia\/([^/]+)\/thumb\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)\/\d+px-(.+)$/i);
    if (!thumb) return "";
    const [, project, first, pair, file, thumbFile] = thumb;
    return `https://thumb.wikimedia.org/wikipedia/${project}/thumb/${first}/${pair}/${file}/${width}px-${thumbFile}`;
  }
  if (host !== "upload.wikimedia.org") return "";
  const match = url.pathname.match(/^\/wikipedia\/([^/]+)\/([0-9a-f])\/([0-9a-f]{2})\/([^/]+)$/i);
  if (!match) return "";
  const [, project, first, pair, file] = match;
  const ext = (file.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase() || "";
  if (!["jpg", "jpeg", "png", "webp", "gif", "svg"].includes(ext)) return "";
  const thumbName = ext === "svg" ? `${width}px-${file}.png` : `${width}px-${file}`;
  return `https://thumb.wikimedia.org/wikipedia/${project}/thumb/${first}/${pair}/${file}/${thumbName}`;
}

async function isStoredArticleImage(env, target) {
  if (!env?.DB) return false;
  try {
    const row = await env.DB.prepare("SELECT 1 AS found FROM articles WHERE image_url = ? LIMIT 1").bind(target).first();
    return Boolean(row);
  } catch (error) {
    console.error("Image proxy stored-url lookup failed", error);
    return false;
  }
}

const fallbackResponse = (request) => new Response(null, {
  status: 302,
  headers: {
    location: new URL(FALLBACK_IMAGE_PATH, request.url).toString(),
    // شکست منبع ممکن است گذرا باشد؛ تغییرمسیر جایگزین کوتاه کش می‌شود
    // تا تلاش بعدی دوباره اصل تصویر را بگیرد، نه اینکه برای همیشه بماند.
    "cache-control": "public, max-age=300",
    "x-content-type-options": "nosniff"
  }
});

async function fetchSourceImage(target, fetchImpl, width = 1280) {
  // برای بندانگشتی کوچک هرگز به اصل چندمگابایتی برنگرد: اصل ویکی‌مدیا
  // ممکن است قاب ۷۲ پیکسلی را خفه کند؛ جایگزین، بندانگشتی ۱۲۸۰
  // پیکسلی است. منبع غیر ویکی‌مدیا بندانگشتی ندارد؛ اصلش فقط با سقف
  // حجم کوچک می‌آید تا کارت به تصویر عمومی جایگزین نیفتد.
  const SMALL_THUMB_MAX_BYTES = 600 * 1024;
  // ویکی‌مدیا فقط عرض‌های استاندارد ۲۵۰/۳۳۰/۵۰۰/۱۲۸۰ را می‌دهد؛
  // ۳۲۰ و ۶۴۰ پاسخ ۴۰۰ می‌گیرند و بندانگشتی کوچک بی‌صدا به اصل
  // ۱۲۸۰ پیکسلی چندصدکیلوبایتی برمی‌گشت.
  const wikiCandidates = [...new Set([width, 500, 1280].map((w) => wikimediaThumbUrl(target, w)).filter(Boolean))];
  const candidates = width < 1280
    ? (wikiCandidates.length
      ? wikiCandidates.map((url) => ({ url, maxBytes: MAX_IMAGE_BYTES }))
      : [{ url: target, maxBytes: SMALL_THUMB_MAX_BYTES }])
    : [...new Set([wikimediaThumbUrl(target, width), target].filter(Boolean))]
      .map((url) => ({ url, maxBytes: MAX_IMAGE_BYTES }));
  let lastError = null;
  for (const { url: candidate, maxBytes } of candidates) {
    try {
      const response = await fetchImpl(candidate, {
        headers: { "user-agent": PROXY_UA, accept: "image/jpeg,image/png,image/webp,image/gif,image/avif" },
        signal: AbortSignal.timeout(15000)
      });
      if (!response.ok) throw new Error("source " + response.status);
      const contentType = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!ALLOWED_CONTENT_TYPES.has(contentType)) throw new Error("content-type " + contentType);
      if (Number(response.headers.get("content-length") || 0) > maxBytes) throw new Error("too large");
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (!bytes.length || bytes.length > maxBytes) throw new Error("size " + bytes.length);
      return { bytes, contentType };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("image fetch failed");
}

export async function handleImageProxy(request, env, ctx, deps = {}) {
  const fetchImpl = deps.fetch || fetch;
  const cache = deps.cache !== undefined ? deps.cache : (typeof caches !== "undefined" ? caches.default : null);
  const url = new URL(request.url);
  const target = decodeProxyTarget(url.pathname.slice("/img/".length));
  let parsed;
  try { parsed = new URL(target); } catch { return fallbackResponse(request); }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return fallbackResponse(request);
  if (OWN_HOSTS.has(parsed.hostname.toLowerCase())) {
    return new Response(null, { status: 302, headers: { location: new URL(parsed.pathname + parsed.search, request.url).toString(), "cache-control": "public, max-age=3600" } });
  }
  if (!isAllowedImageHost(target) && !(await isStoredArticleImage(env, target))) {
    return new Response("تصویر پیدا نشد.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
  }
  const cacheKey = new Request(url.toString(), { method: "GET" });
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return request.method === "HEAD" ? new Response(null, hit) : hit;
    } catch { /* کش لبه اختیاری است؛ نبودنش نباید تصویر را خراب کند */ }
  }
  let image;
  try {
    const requested = Number(url.searchParams.get("w"));
    const width = { 250: 250, 320: 330, 330: 330, 500: 500, 640: 500, 1280: 1280 }[requested] || 1280;
    image = await fetchSourceImage(target, fetchImpl, width);
  } catch (error) {
    console.error("Image proxy source failed:", parsed.hostname, String(error && error.message).slice(0, 160));
    return fallbackResponse(request);
  }
  const response = new Response(image.bytes, {
    headers: {
      "content-type": image.contentType,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox"
    }
  });
  if (cache && ctx?.waitUntil) {
    try { ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {})); } catch { /* اختیاری */ }
  }
  return request.method === "HEAD" ? new Response(null, response) : response;
}
