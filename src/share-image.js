// تصویر اشتراک‌گذاری خبر: عکس جلد تمیز روی سایت می‌ماند و فقط نسخه‌ای که
// در پیش‌نمایش پیوند (واتساپ، تلگرام، ایکس و...) دیده می‌شود قالب فصل سوم
// را دارد — قرص سرمه‌ای لوگو بالا-راست با خط طلایی و منحنی سرمه‌ای/طلایی
// پایین-چپ، بدون تیتر روی عکس (طرح ارسالی شهرام، ۲۳ آذر ۱۴۰۵).
// ترکیب با Image Transformations کلادفلر (cf.image + draw) روی همان
// درخواست انجام می‌شود؛ پوشش شفاف در public/share-overlay.png است و
// حروف لوگو عیناً از طرح ارسالی برداشته شده‌اند، بازطراحی نشده‌اند.
// اگر تبدیل در دسترس نباشد، عکس تمیز جلد برگردانده می‌شود تا پیش‌نمایش
// پیوند هیچ‌وقت بی‌عکس نماند؛ سربرگ x-share-branded وضعیت را نشان می‌دهد.

export const SHARE_WIDTH = 1200;
export const SHARE_HEIGHT = 630;
const SITE = "https://faslesevom.ir";
const GENERIC_IMAGE = SITE + "/og-image.jpg";

// هش کوتاه و پایدار از نشانی عکس و زمان به‌روزرسانی خبر؛ با تغییر عکس
// جلد، نشانی og:image عوض می‌شود و کش پیش‌نمایش‌ها تازه می‌گردد.
export function shareImageVersion(imageUrl, updatedAt = "") {
  const value = String(imageUrl || "") + "|" + String(updatedAt || "");
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

// نشانی تصویر اشتراک برای یک خبر؛ خبر بی‌عکس یا با تصویر عمومی سایت
// همان og-image پیش‌فرض را می‌گیرد و این تابع null برمی‌گرداند.
export function shareImagePath(article) {
  const imageUrl = String(article?.image_url || "").trim();
  if (!article?.slug || !imageUrl || imageUrl.includes("/og-image.jpg")) return null;
  return "/share/" + encodeURIComponent(article.slug) + ".jpg?v=" +
    shareImageVersion(imageUrl, article.updated_at || article.published_at || "");
}

// نشانی مطلق عکس جلد برای دریافت در ورکر؛ نشانی نسبی و دامنه قدیمی
// به دامنه رسمی برگردانده می‌شوند و فقط HTTPS پذیرفته است.
export function coverSourceUrl(imageUrl) {
  const value = String(imageUrl || "").trim();
  if (!value) return null;
  if (value.startsWith("/")) return SITE + value;
  if (value.startsWith("https://dlf.ir/")) return SITE + value.slice("https://dlf.ir".length);
  if (value.startsWith("https://www.dlf.ir/")) return SITE + value.slice("https://www.dlf.ir".length);
  if (value.startsWith("https://www.faslesevom.ir/")) return SITE + value.slice("https://www.faslesevom.ir".length);
  if (/^https:\/\//i.test(value)) return value;
  return null;
}

// ابعاد JPEG/PNG از روی بایت‌ها؛ برای تشخیص اینکه تبدیل کلادفلر واقعاً
// اعمال شده (خروجی دقیقاً ۱۲۰۰×۶۳۰) یا عکس اصلی دست‌نخورده برگشته است.
export function imageDimensions(bytes) {
  if (!bytes || bytes.length < 11) return null;
  // PNG: IHDR در بایت‌های ۱۶ تا ۲۴
  if (bytes.length >= 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { width: view.getUint32(16), height: view.getUint32(20) };
  }
  // JPEG: پیمایش نشانگرها تا SOF0/SOF2
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < bytes.length) {
      if (bytes[offset] !== 0xff) { offset++; continue; }
      const marker = bytes[offset + 1];
      if (marker === 0xd9 || marker === 0xda) break;
      const length = (bytes[offset + 2] << 8) + bytes[offset + 3];
      if (length < 2) break;
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return {
          height: (bytes[offset + 5] << 8) + bytes[offset + 6],
          width: (bytes[offset + 7] << 8) + bytes[offset + 8]
        };
      }
      offset += 2 + length;
    }
  }
  return null;
}

const imageResponse = (bytes, mime, branded, headOnly) => new Response(headOnly ? null : bytes, {
  headers: {
    "content-type": mime || "image/jpeg",
    // نسخه برنددار با ?v= به عکس جلد گره خورده و تغییرناپذیر است؛
    // نسخه پشتیبان کوتاه کش می‌شود تا پس از فعال‌شدن تبدیل، خودبه‌خود برنددار شود.
    "cache-control": branded
      ? "public, max-age=31536000, immutable"
      : "public, max-age=3600",
    "x-share-branded": branded ? "1" : "0",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; sandbox"
  }
});

async function fetchBytes(fetchImpl, url, options) {
  const response = await fetchImpl(url, options);
  if (!response || !response.ok) return null;
  const mime = String(response.headers?.get?.("content-type") || "").split(";")[0].trim();
  if (!mime.startsWith("image/")) return null;
  const bytes = new Uint8Array(await response.arrayBuffer());
  return bytes.length ? { bytes, mime } : null;
}

// مسیر GET/HEAD /share/<slug>.jpg — فقط خبر منتشرشده.
export async function handleShareImage(request, env, slug, fetchImpl = fetch) {
  const headOnly = request.method === "HEAD";
  let article = null;
  try {
    article = await env.DB.prepare(
      "SELECT slug,image_url FROM articles WHERE slug=? AND status='published' LIMIT 1"
    ).bind(slug).first();
  } catch (error) {
    console.error("Share image D1 read failed", error);
    return new Response("سرویس موقتاً در دسترس نیست.", { status: 503 });
  }
  const source = article ? coverSourceUrl(article.image_url) : null;
  if (!article || !source || source.includes("/og-image.jpg")) {
    return new Response("تصویر اشتراک پیدا نشد.", { status: 404 });
  }

  // ۱) ترکیب قالب روی عکس جلد با Image Transformations کلادفلر.
  try {
    const branded = await fetchBytes(fetchImpl, source, {
      cf: {
        image: {
          width: SHARE_WIDTH,
          height: SHARE_HEIGHT,
          fit: "cover",
          quality: 75, // زیر سقف حجم پیش‌نمایش واتساپ بماند
          format: "jpeg",
          draw: [{
            url: SITE + "/share-overlay.png",
            width: SHARE_WIDTH,
            height: SHARE_HEIGHT,
            top: 0,
            left: 0
          }]
        }
      }
    });
    const size = branded ? imageDimensions(branded.bytes) : null;
    if (branded && size && size.width === SHARE_WIDTH && size.height === SHARE_HEIGHT) {
      return imageResponse(branded.bytes, "image/jpeg", true, headOnly);
    }
  } catch (error) {
    console.error("Share image transform failed", slug, String(error?.message || error).slice(0, 160));
  }

  // ۲) پشتیبان: عکس تمیز جلد، تا پیش‌نمایش پیوند بی‌عکس نماند.
  try {
    const clean = await fetchBytes(fetchImpl, source, {});
    if (clean) return imageResponse(clean.bytes, clean.mime, false, headOnly);
  } catch (error) {
    console.error("Share image fallback failed", slug, String(error?.message || error).slice(0, 160));
  }
  return new Response("تصویر اشتراک پیدا نشد.", { status: 404 });
}
