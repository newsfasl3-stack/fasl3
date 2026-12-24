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
// پیش‌نمایش بزرگ واتس‌اپ با og:image نسبت ۱٫۹۱:۱ (۱۲۰۰×۶۳۰) فعال می‌شود؛
// ولی واتس‌اپ از مرکز بوم با نسبت حدود ۳:۱ برش می‌زند (ناحیه امن مرکزی
// ۴۰۰ پیکسل ارتفاع، y=۱۱۵ تا ۵۱۵؛ اسکرین‌شات شهرام ۲۷ آذر). برای همین
// قالب تازه شهرام دقیقاً ۳:۱ است و تمام‌عرض (۱۲۰۰×۴۰۰) وسط بوم
// نشسته و پس‌زمینه تا لبه‌ها ادامه دارد تا هدر (لوگو و برچسب بخش) و
// فوتر (نشانی‌ها) هر دو داخل برش مرکزی بمانند و بریده نشوند. نام فایل
// قالب/پوشش تازه است (share-template-full / share-overlay-full) تا کش
// نسخه کوچک‌شده قبلی با نوارهای خالی دو طرف، دوباره سرو نشود؛ طرح از
// لبه چپ تا لبه راست بوم ۱۲۰۰ پیکسلی است و حاشیه جانبی ندارد.
export const SHARE_SAFE_AREA = { top: 115, bottom: 515 };
export const SHARE_PHOTO = { width: 374, height: 263, left: 38, top: 213 };
export const SHARE_CARD_VERSION = "lalezar1";
const SITE = "https://faslesevom.ir";
const GENERIC_IMAGE = SITE + "/og-image.jpg";

// صفحه‌های ثابت دارای عکس و تیتر/لید اختصاصی هم از همان قاب اشتراک
// تأییدشده خبرها استفاده می‌کنند، نه لوگوی پیش‌فرض سایت. فراخوان
// همکاری نمونه آن است؛ مسیر خواهر تازه را همین‌جا ثبت کنید.
export const STATIC_SHARE_PAGES = {
  cooperation: {
    slug: "cooperation",
    title: "فراخوان همکاری با پایگاه خبری «فصل سوم»",
    lead: "دعوت از وکلای جوان و کارآموزان وکالت برای پیوستن به خانواده رسانه‌ای نهاد وکالت",
    image_url: "/cover-cooperation-call.jpg",
    desk_title: "فراخوان همکاری",
    content_type: "page",
    production_format: "news"
  }
};
export const COOPERATION_SHARE_IMAGE_PATH = "/share/cooperation.jpg?v=" + SHARE_CARD_VERSION + "-coop2";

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
    shareImageVersion(imageUrl + "|" + (article.title || "") + "|" + SHARE_CARD_VERSION, article.updated_at || article.published_at || "");
}

// نشانی مطلق عکس جلد برای دریافت در ورکر؛ نشانی نسبی
// به دامنه رسمی برگردانده می‌شوند و فقط HTTPS پذیرفته است.
export function coverSourceUrl(imageUrl) {
  const value = String(imageUrl || "").trim();
  if (!value) return null;
  if (value.startsWith("/")) return SITE + value;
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
    "x-share-variant": typeof branded === "string" ? branded : branded ? "card" : "clean",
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


const escXml = (v) => String(v || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const plainText = (v) => String(v || "").replace(/<[^>]+>/g," ").replace(/&nbsp;/g," ").replace(/\s+/g," ").trim();
function wrapFa(text, maxChars, maxLines) {
  const words = plainText(text).split(" ").filter(Boolean); const lines=[]; let line="";
  for (const w of words) { const next=line?line+" "+w:w; if (next.length>maxChars && line){lines.push(line);line=w;if(lines.length===maxLines)break;} else line=next; }
  if (line && lines.length<maxLines) lines.push(line);
  if (lines.length===maxLines && words.join(" ").length>lines.join(" ").length) lines[maxLines-1]=lines[maxLines-1].replace(/[،؛:.؟!]*$/,"")+"…";
  return lines;
}
export function shareSummaryPoints(article) {
  const body=String(article?.body||"");
  const heads=[...body.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map(m=>plainText(m[1])).filter(Boolean);
  const md=[...body.matchAll(/^##\s+(.+)$/gm)].map(m=>plainText(m[1])).filter(Boolean);
  let points=[...heads,...md].filter((v,i,a)=>a.indexOf(v)===i).slice(0,3);
  if (points.length<3) {
    const lead=plainText(article?.lead||article?.meta_description||"").replace(/^به گزارش فصل سوم،?\s*/,"");
    const sentences=lead.split(/(?<=[.؟!])\s+/).map(x=>x.trim()).filter(x=>x.length>18);
    for (const x of sentences) { if(points.length>=3)break; if(!points.includes(x))points.push(x); }
  }
  if (!points.length) points=["شرح کامل خبر و تحلیل حقوقی آن را در فصل سوم بخوانید"];
  return points.slice(0,3).map(x=>x.length>58?x.slice(0,57).replace(/\s+\S*$/,"")+"…":x);
}
export function shareCardTextSvg(article, assets = {}) {
  const isReport=article?.production_format==="analytical_report";
  const label=article?.content_type==="article"?"مقالات":isReport?"تحلیل روز":plainText(article?.desk_title||"خبر روز");
  const title=plainText(article?.title||"فصل سوم");
  // تیتر قاب اشتراک مانند اینستاگرام و کانال واتس‌اپ با لاله‌زار است؛
  // لید و برچسب بخش با وزیرمتن می‌مانند تا خوانایی متن کوچک حفظ شود.
  const font=title.length<=34?46:title.length<=60?42:38;
  const lines=wrapFa(title,font>=46?34:title.length<=42?44:font>=42?37:41,3);
  const lineH=Math.round(font*1.22);
  const startY=lines.length===1?288:lines.length===2?264:240;
  const lead=plainText(article?.lead||article?.meta_description||"").replace(/^به گزارش فصل سوم،?\s*/,"");
  const leadLines=wrapFa(lead||"شرح کامل خبر و تحلیل حقوقی آن را در فصل سوم بخوانید",58,3);
  const labelWidth=Math.max(104,Math.min(220,label.length*11+30));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHARE_WIDTH}" height="${SHARE_HEIGHT}" viewBox="0 0 ${SHARE_WIDTH} ${SHARE_HEIGHT}">
<style>text{font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl}.headline{font-family:Lalezar,Vazirmatn,Tahoma,sans-serif}.latin{direction:ltr}</style>
<rect x="18" y="143" width="${labelWidth}" height="36" fill="#0a2c4e"/>
<rect x="${18+labelWidth}" y="143" width="36" height="36" fill="#e9a51f"/>
<text x="${18+labelWidth/2}" y="168" text-anchor="middle" font-size="20" font-weight="800" fill="#ffffff">${escXml(label)}</text>
<g stroke="#ffffff" stroke-width="2.2" fill="none"><rect x="${25+labelWidth}" y="151" width="21" height="19"/><path d="M${29+labelWidth} 157h13M${29+labelWidth} 163h13"/></g>
${lines.map((l,i)=>`<text class="headline" x="1145" y="${startY+i*lineH}" text-anchor="end" font-size="${font}" fill="${i===0?"#f0be37":"#ffffff"}">${escXml(l)}</text>`).join("\n")}
${leadLines.map((l,i)=>`<text x="1145" y="${392+i*29}" text-anchor="end" font-size="20" font-weight="700" fill="#172633">${escXml(l)}</text>`).join("\n")}
</svg>`;
}

let cardAssetsCache = null;
async function shareCardAssets(fetchImpl = fetch) {
  if (cardAssetsCache) return cardAssetsCache;
  const toData = async (url, mime) => {
    try { const r = await fetchImpl(url); if (!r.ok) return null;
      const buf = new Uint8Array(await r.arrayBuffer()); let bin = "";
      for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
      return `data:${mime};base64,${btoa(bin)}`;
    } catch { return null; }
  };
  const [font, logo] = await Promise.all([
    toData(SITE + "/fonts/Vazirmatn.ttf", "font/ttf"),
    toData(SITE + "/share-logo.jpg", "image/jpeg")
  ]);
  cardAssetsCache = { font: font || undefined, logo: logo || undefined };
  return cardAssetsCache;
}
let resvgReady = null;
async function renderShareTextPng(article) {
  const { initWasm, Resvg } = await import("./vendor/resvg.mjs");
  if (!resvgReady) {
    const wasmModule = (await import("./vendor/index_bg.wasm")).default;
    resvgReady = initWasm(wasmModule);
  }
  await resvgReady;
  const [vazirData, lalezarData] = await Promise.all([
    import("./vendor/Vazirmatn.ttf").then((m) => m.default),
    import("./vendor/Lalezar.ttf").then((m) => m.default)
  ]);
  const svg = shareCardTextSvg(article);
  const rendered = new Resvg(svg, { font: { fontBuffers: [new Uint8Array(vazirData), new Uint8Array(lalezarData)], loadSystemFonts: false, defaultFontFamily: "Vazirmatn" } });
  return rendered.render().asPng();
}
export async function handleShareCardText(env, slug) {
  let article=STATIC_SHARE_PAGES[slug] || null;
  if (!article) try { article=await env.DB.prepare("SELECT a.title,a.slug,a.lead,a.body,a.meta_description,a.production_format,a.content_type,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.slug=? AND a.status='published' LIMIT 1").bind(slug).first(); } catch {}
  if(!article) return new Response("پیدا نشد.",{status:404});
  try {
    const png = await renderShareTextPng(article);
    return new Response(png,{headers:{"content-type":"image/png","cache-control":"public, max-age=3600","x-content-type-options":"nosniff"}});
  } catch (error) {
    console.error("Share text render failed", slug, String(error?.message || error).slice(0,160));
    return new Response("رندر متن ممکن نشد.",{status:500});
  }
}

// مسیر GET/HEAD /share/<slug>.jpg — فقط خبر منتشرشده.
export async function handleShareImage(request, env, slug, fetchImpl = fetch) {
  const headOnly = request.method === "HEAD";
  let article = STATIC_SHARE_PAGES[slug] || null;
  try {
    if (!article) article = await env.DB.prepare(
      "SELECT a.slug,a.image_url,a.title,a.lead,a.body,a.meta_description,a.production_format,a.content_type,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.slug=? AND a.status='published' LIMIT 1"
    ).bind(slug).first();
  } catch (error) {
    console.error("Share image D1 read failed", error);
    return new Response("سرویس موقتاً در دسترس نیست.", { status: 503 });
  }
  const source = article ? coverSourceUrl(article.image_url) : null;
  if (!article || !source || source.includes("/og-image.jpg")) {
    return new Response("تصویر اشتراک پیدا نشد.", { status: 404 });
  }

  // ۱) قالب کارت اشتراک (طرح ارسالی شهرام): عکس جلد در قاب زاویه‌دار
  // سرمه‌ای/طلایی، لوگو و برچسب بخش، تیتر و سه نکته خلاصه.
  try {
    const branded = await fetchBytes(fetchImpl, SITE + "/share-template-full.jpg?v=1", {
      cf: { image: {
        width: SHARE_WIDTH, height: SHARE_HEIGHT, fit: "cover", quality: 85, format: "jpeg",
        draw: [
          { url: source, width: SHARE_PHOTO.width, height: SHARE_PHOTO.height, top: SHARE_PHOTO.top, left: SHARE_PHOTO.left, fit: "cover" },
          { url: SITE + "/share-overlay-full.png?v=1", width: SHARE_WIDTH, height: SHARE_HEIGHT, top: 0, left: 0 },
          { url: SITE + "/share-text/" + encodeURIComponent(slug) + ".png?v=" + SHARE_CARD_VERSION + "-" + shareImageVersion((article.title || "") + "|" + (article.lead || "") + "|" + (article.desk_title || ""), ""), width: SHARE_WIDTH, height: SHARE_HEIGHT, top: 0, left: 0 }
        ]
      } }
    });
    const size = branded ? imageDimensions(branded.bytes) : null;
    if (branded && size && size.width === SHARE_WIDTH && size.height === SHARE_HEIGHT) {
      return imageResponse(branded.bytes, "image/jpeg", "card-draw", headOnly);
    }
  } catch (error) {
    console.error("Share card transform failed", slug, String(error?.message || error).slice(0, 160));
  }

  // پشتیبان قالب قبلی، اگر تبدیل کارت در دسترس نباشد.
  try {
    const branded = await fetchBytes(fetchImpl, source, {
      cf: { image: { width: SHARE_WIDTH, height: SHARE_HEIGHT, fit: "cover", quality: 75, format: "jpeg",
        draw: [{ url: SITE + "/share-overlay.png", width: SHARE_WIDTH, height: SHARE_HEIGHT, top: 0, left: 0 }] } }
    });
    const size = branded ? imageDimensions(branded.bytes) : null;
    if (branded && size && size.width === SHARE_WIDTH && size.height === SHARE_HEIGHT) {
      return imageResponse(branded.bytes, "image/jpeg", "old", headOnly);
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
