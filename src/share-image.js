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
export const SHARE_CARD_VERSION = "landscape1";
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
    shareImageVersion(imageUrl + "|" + (article.title || "") + "|" + SHARE_CARD_VERSION, article.updated_at || article.published_at || "");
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
  return points.slice(0,3).map(x=>x.length>46?x.slice(0,45).replace(/\s+\S*$/,"")+"…":x);
}
export function shareCardTextSvg(article, assets = {}) {
  const isReport=article?.production_format==="analytical_report";
  const label=article?.content_type==="article"?"مقالات":isReport?"تحلیل روز":plainText(article?.desk_title||"خبر روز");
  const title=plainText(article?.title||"فصل سوم");
  const font=title.length<=42?46:title.length<=68?40:34;
  const lines=wrapFa(title,font>=46?22:font>=40?26:30,3);
  const startY=245; const lineH=Math.round(font*1.55);
  const points=shareSummaryPoints(article);
  const faDigits=["۱","۲","۳"];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<style>@font-face{font-family:Vazirmatn;src:url(${assets.font || "https://faslesevom.ir/fonts/Vazirmatn.ttf"}) format('truetype');font-weight:100 900}text{font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl}</style>
<rect width="1200" height="630" fill="#f7f3ea"/>
<polygon points="0,330 90,330 35,500 0,500" fill="#daa521"/>
<polygon points="560,150 1200,150 1200,190 620,190" fill="#daa521"/>
<polygon points="35,500 90,330 560,330 620,390 620,630 0,630 0,500" fill="#01203e"/>
<rect x="620" y="190" width="580" height="440" fill="#01203e"/>
<rect x="645" y="425" width="520" height="140" fill="#f7f3ea"/>
<rect x="645" y="425" width="520" height="37" fill="#daa521"/>
<polygon points="645,565 700,565 645,510" fill="#daa521"/>
<line x1="35" y1="592" x2="1165" y2="592" stroke="#daa521" stroke-width="2"/>
<rect x="35" y="35" width="170" height="50" fill="#013765"/>
<rect x="205" y="35" width="45" height="50" fill="#daa521"/>
<line x1="250" y1="60" x2="800" y2="60" stroke="#daa521" stroke-width="3"/>
<image href="${assets.logo || "https://faslesevom.ir/share-logo.jpg"}" x="835" y="5" width="330" height="125"/>
<text x="120" y="70" text-anchor="middle" font-size="26" font-weight="800" fill="#ffffff">${escXml(label)}</text>
<rect x="216" y="48" width="22" height="26" fill="none" stroke="#ffffff" stroke-width="2"/><path d="M221 57h12M221 65h12" stroke="#ffffff" stroke-width="2"/>
${lines.map((l,i)=>`<text x="1165" y="${startY+i*lineH}" text-anchor="end" font-size="${font}" font-weight="900" fill="${i===0?"#f0be37":"#ffffff"}">${escXml(l)}</text>`).join("\n")}
<text x="1145" y="452" text-anchor="end" font-size="24" font-weight="900" fill="#01203e">در این مطلب می‌خوانید:</text>
${points.map((pt,i)=>`<text x="1145" y="${492+i*30}" text-anchor="end" font-size="22" font-weight="700" fill="#172633">${escXml(pt)} <tspan fill="#c28a00" font-weight="900">.${faDigits[i]}</tspan></text>`).join("\n")}
<text x="1165" y="620" text-anchor="end" font-size="21" font-weight="800" fill="#ffffff">faslesevom.ir</text>
<text x="35" y="620" text-anchor="start" font-size="21" font-weight="800" fill="#ffffff">@faslesevom</text>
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
export async function handleShareCardText(env, slug) {
  let article=null;
  try { article=await env.DB.prepare("SELECT a.title,a.slug,a.lead,a.body,a.meta_description,a.production_format,a.content_type,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.slug=? AND a.status='published' LIMIT 1").bind(slug).first(); } catch {}
  if(!article) return new Response("پیدا نشد.",{status:404});
  const assets = await shareCardAssets();
  return new Response(shareCardTextSvg(article, assets),{headers:{"content-type":"image/svg+xml; charset=utf-8","cache-control":"public, max-age=3600","x-content-type-options":"nosniff"}});
}


export async function handleShareDebug(env, slug, mode, fetchImpl = fetch) {
  let article=null;
  try { article=await env.DB.prepare("SELECT slug,image_url,title FROM articles WHERE slug=? AND status='published' LIMIT 1").bind(slug).first(); } catch(e){ return Response.json({error:String(e)}); }
  const source=coverSourceUrl(article?.image_url); if(!source) return Response.json({error:"no source"});
  const photo={url:source,width:525,height:360,top:150,left:35};
  const overlay={url:SITE+"/share-card-overlay.png?v=2",width:1200,height:630,top:0,left:0};
  const frame={url:SITE+"/share-frame-overlay.png?v=2",width:1200,height:630,top:0,left:0};
  const text={url:SITE+"/share-text/"+encodeURIComponent(slug)+".svg?v="+SHARE_CARD_VERSION,width:1200,height:630,top:0,left:0};
  const svg=SITE+"/share-text/"+encodeURIComponent(slug)+".svg?v="+SHARE_CARD_VERSION;
  const variants={
    "1":[GENERIC_IMAGE,[overlay]], "2":[GENERIC_IMAGE,[photo,overlay]],
    "3":[GENERIC_IMAGE,[overlay,text]], "4":[svg,[]],
    "5":[svg,[photo]], "6":[svg,[photo,frame]],
    "7":[source,[overlay]], "8":[GENERIC_IMAGE,[text]],
    "9":[GENERIC_IMAGE,[photo]], "10":[source,[]]
  };
  const v=variants[mode]; if(!v) return Response.json({error:"bad mode"});
  try {
    const r=await fetchImpl(v[0],{cf:{image:{width:1200,height:630,fit:"cover",quality:82,format:"jpeg",...(v[1].length?{draw:v[1]}:{})}}});
    const buf=new Uint8Array(await r.arrayBuffer());
    return Response.json({mode,status:r.status,mime:r.headers.get("content-type"),bytes:buf.length,dims:imageDimensions(buf),snippet:new TextDecoder().decode(buf.slice(0,200))});
  } catch(e){ return Response.json({mode,error:String(e?.message||e)}); }
}

// مسیر GET/HEAD /share/<slug>.jpg — فقط خبر منتشرشده.
export async function handleShareImage(request, env, slug, fetchImpl = fetch) {
  const headOnly = request.method === "HEAD";
  let article = null;
  try {
    article = await env.DB.prepare(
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
    const branded = await fetchBytes(fetchImpl, GENERIC_IMAGE, {
      cf: { image: {
        width: SHARE_WIDTH, height: SHARE_HEIGHT, fit: "cover", quality: 82, format: "jpeg",
        draw: [
          { url: source, width: 525, height: 360, top: 150, left: 35 },
          { url: SITE + "/share-card-overlay.png?v=2", width: SHARE_WIDTH, height: SHARE_HEIGHT, top: 0, left: 0 },
          { url: SITE + "/share-text/" + encodeURIComponent(slug) + ".svg?v=" + SHARE_CARD_VERSION, width: SHARE_WIDTH, height: SHARE_HEIGHT, top: 0, left: 0 }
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

  // اگر لایه متن SVG در draw پذیرفته نشد، خود قالب SVG مبنای تبدیل شود.
  try {
    const branded = await fetchBytes(fetchImpl,
      SITE + "/share-text/" + encodeURIComponent(slug) + ".svg?v=" + SHARE_CARD_VERSION, {
      cf: { image: {
        width: SHARE_WIDTH, height: SHARE_HEIGHT, fit: "cover", quality: 82, format: "jpeg",
        draw: [
          { url: source, width: 525, height: 360, top: 150, left: 35 },
          { url: SITE + "/share-frame-overlay.png?v=2", width: SHARE_WIDTH, height: SHARE_HEIGHT, top: 0, left: 0 }
        ]
      } }
    });
    const size = branded ? imageDimensions(branded.bytes) : null;
    if (branded && size && size.width === SHARE_WIDTH && size.height === SHARE_HEIGHT) {
      return imageResponse(branded.bytes, "image/jpeg", "svg-base", headOnly);
    }
  } catch (error) {
    console.error("Share card svg transform failed", slug, String(error?.message || error).slice(0, 160));
  }
  // پشتیبان قالب قبلی، اگر تبدیل کارت در دسترس نباشد.
  try {
    const branded = await fetchBytes(fetchImpl, source, {
      cf: { image: { width: 1200, height: 630, fit: "cover", quality: 75, format: "jpeg",
        draw: [{ url: SITE + "/share-overlay.png", width: 1200, height: 630, top: 0, left: 0 }] } }
    });
    const size = branded ? imageDimensions(branded.bytes) : null;
    if (branded && size && size.width === 1200 && size.height === 630) {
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
