import app from "./index.js";
import { PANEL_HTML } from "./panel.js";
import { FINANCE_PANEL_HTML } from "./finance-panel.js";
import { MEMBER_PANEL_HTML } from "./member-panel.js";
import { runScheduledFinanceBackup } from "./finance-ops.js";
import { renderHome, renderArticle, renderArticles, renderDesk, renderAbout, renderChapterThree, renderPopular } from "./home.js";
import { radarFetch, runRadar, telegramWebhook } from "./radar.js";
import { runDrafts, draftsFetch } from "./drafts.js";
import { downloadImageFile, bytesToArrayBuffer, storedImageToBytes, commonsFileUrl, loadStoredImageBytes, articleImageInsertStatements, articleImageDeleteStatements } from "./images.js";
import { publicationWorkflowFetch } from "./publication-workflows.js";
import { shortCode, PAGE_SHORT_LINKS } from "./slug.js";
import { handleImageProxy } from "./image-proxy.js";
import { handleShareImage, handleShareCardText } from "./share-image.js";
import { renderCooperation, handleCooperationSubmit } from "./cooperation.js";
import { TICKETS_PANEL_HTML } from "./tickets.js";
import { serveArticleVideo } from "./video-upload.js";

const PANEL_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store, no-cache, must-revalidate",
  "pragma": "no-cache",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' blob:; connect-src 'self'; frame-src https://drive.google.com https://www.youtube-nocookie.com https://player.vimeo.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
};
const SITE = "https://faslesevom.ir";
// ربات‌های پیش‌نمایش پیوند (واتساپ، تلگرام، فیسبوک و...)؛ این‌ها تغییرمسیر ۳۰۱ را
// برای ساخت پیش‌نمایش دنبال نمی‌کنند و بدنه خالی تغییرمسیر برچسب Open Graph ندارد.
const LINK_PREVIEW_BOTS = ["whatsapp", "telegrambot", "facebookexternalhit", "twitterbot", "linkedinbot", "slackbot", "discordbot", "applebot", "pinterest", "googlebot", "bingbot", "duckduckbot", "yandexbot"];
const isLinkPreviewBot = (ua) => {
  const u = String(ua || "").toLowerCase();
  return LINK_PREVIEW_BOTS.some((b) => u.includes(b));
};
async function digestAnalytics(value, secret) {
  const bytes = new TextEncoder().encode(String(secret || "fasl3-analytics") + "|" + value);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2,"0")).join("");
}
async function recordPageView(request, env, pathname) {
  const ua=request.headers.get("user-agent")||"";
  if(/bot|crawler|spider|preview|headless|slurp|facebookexternalhit|whatsapp/i.test(ua))return;
  const ip=request.headers.get("CF-Connecting-IP")||"";
  if(!ip)return;
  let articleId=null;
  if(pathname.startsWith("/news/")){
    let slug;try{slug=decodeURIComponent(pathname.slice(6))}catch{return}
    const article=await env.DB.prepare("SELECT id FROM articles WHERE slug=? AND status='published' LIMIT 1").bind(slug).first();
    if(!article)return;
    articleId=article.id;
  }
  const ref=request.headers.get("referer")||"";
  let host=null;try{if(ref){const u=new URL(ref);host=u.hostname.toLowerCase().slice(0,180)}}catch{}
  const params=new URL(request.url).searchParams;
  const campaign=String(params.get("utm_source")||"").trim().slice(0,80);
  const searchHosts=["google.","bing.com","search.yahoo.","duckduckgo.com","yandex."];
  const socialHosts=["t.me","telegram.me","instagram.com","facebook.com","x.com","twitter.com","linkedin.com","whatsapp.com"];
  const traffic=campaign?"campaign":!host?"direct":["faslesevom.ir","www.faslesevom.ir"].includes(host)?"internal":searchHosts.some(x=>host.includes(x))?"search":socialHosts.some(x=>host===x||host.endsWith("."+x))?"social":"referral";
  const device=/tablet|ipad/i.test(ua)?"tablet":/mobile|android|iphone/i.test(ua)?"mobile":"desktop";
  const country=String(request.cf?.country||"").toUpperCase();
  const validCountry=/^[A-Z]{2}$/.test(country)?country:null;
  const secret=env.ANALYTICS_SALT||env.AUTH_SECRET;
  if(!secret||String(secret).length<32)return;
  const visitorHash=await digestAnalytics(ip+"|"+ua+"|"+(request.headers.get("accept-language")||""),secret);
  const sessionHash=await digestAnalytics(visitorHash+"|"+new Date().toISOString().slice(0,10),secret);
  const now=new Date().toISOString();
  await env.DB.prepare("INSERT INTO site_analytics_events (id,occurred_at,event_date,path,article_id,country,referrer_host,traffic_source,device_type,visitor_hash,session_hash) VALUES (?,?,strftime('%Y-%m-%d','now','+3 hours','+30 minutes'),?,?,?,?,?,?,?,?)")
    .bind(crypto.randomUUID(),now,pathname,articleId,validCountry,host,traffic,device,visitorHash,sessionHash).run();
}
const xml = (value = "") => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" }[c]));
const xmlResponse = (body, type = "application/xml; charset=utf-8") => new Response(body, {
  headers: { "content-type": type, "cache-control": "public, max-age=0, s-maxage=300, stale-while-revalidate=600",
  "pragma": "no-cache", "x-content-type-options": "nosniff" }
});

async function sitemap(env) {
  const [articles, desks] = await Promise.all([
    env.DB.prepare("SELECT slug,updated_at,published_at,content_type FROM articles WHERE status='published' ORDER BY published_at DESC LIMIT 5000").all(),
    env.DB.prepare("SELECT d.code FROM desks d WHERE d.is_active=1 AND EXISTS (SELECT 1 FROM articles a WHERE a.desk_id=d.id AND a.status='published') ORDER BY d.title LIMIT 100").all()
  ]);
  const urls = [
    `<url><loc>${SITE}/</loc></url>`,
    `<url><loc>${SITE}/articles</loc></url>`,
    `<url><loc>${SITE}/about</loc></url>`,
    `<url><loc>${SITE}/chapter-three</loc></url>`,
    `<url><loc>${SITE}/popular</loc></url>`,
    `<url><loc>${SITE}/cooperation</loc></url>`,
    ...(desks.results || []).map(d => `<url><loc>${SITE}/desk/${encodeURIComponent(d.code)}</loc></url>`),
    ...(articles.results || []).map(a => {
      const modified = a.updated_at || a.published_at;
      return `<url><loc>${SITE}/${a.content_type === "article" ? "articles" : "news"}/${encodeURIComponent(a.slug)}</loc>${modified ? `<lastmod>${xml(new Date(modified).toISOString())}</lastmod>` : ""}</url>`;
    })
  ];
  return xmlResponse(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`);
}

async function feed(env) {
  const rows = await env.DB.prepare("SELECT a.title,a.slug,a.lead,a.published_at,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.status='published' AND COALESCE(a.content_type,'news')='news' ORDER BY a.published_at DESC LIMIT 30").all();
  const items = (rows.results || []).map(a => {
    const link = `${SITE}/news/${encodeURIComponent(a.slug)}`;
    const date = a.published_at ? new Date(a.published_at).toUTCString() : "";
    return `<item><title>${xml(a.title)}</title><link>${xml(link)}</link><guid isPermaLink="true">${xml(link)}</guid>${date ? `<pubDate>${xml(date)}</pubDate>` : ""}<description>${xml(a.lead || "")}</description><category>${xml(a.desk_title || "فصل سوم")}</category></item>`;
  }).join("");
  return xmlResponse(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>فصل سوم</title><link>${SITE}</link><description>تازه‌ترین خبرها و گزارش‌های فصل سوم</description><language>fa</language>${items}</channel></rss>`, "application/rss+xml; charset=utf-8");
}

// ردیفی که داده‌اش خالی ذخیره شده را از منبع اصلی (Wikimedia Commons)
// دوباره می‌گیرد و همان کلید را ترمیم می‌کند؛ اگر منبع معتبر نباشد یا
// دریافت ناموفق باشد null برمی‌گردد تا 404 داده شود، نه 200 خالی.
async function healImageFromSource(env, key, stored) {
  const fileUrl = commonsFileUrl(stored.image_source_url);
  if (!fileUrl) return null;
  try {
    const file = await downloadImageFile(fileUrl);
    if (!file.bytes.length) return null;
    const owner = await env.DB.prepare("SELECT article_id,created_by FROM article_images WHERE storage_key=?").bind(key).first();
    if (!owner) return null;
    await env.DB.batch([
      ...articleImageDeleteStatements(env.DB,"storage_key=?",key),
      ...articleImageInsertStatements(env.DB,{key,articleId:owner.article_id,mime:file.mime,bytes:file.bytes,createdAt:new Date().toISOString(),createdBy:owner.created_by})
    ]);
    return { bytes: file.bytes, mime: file.mime };
  } catch (error) {
    console.error("بازیابی تصویر از منبع ناموفق:", key, String(error && error.message).slice(0, 160));
    return null;
  }
}


// کش لبه کلادفلر برای پاسخ‌های عمومی تغییرناپذیر یا کوتاه‌عمر:
// عکس‌های /media از D1 خوانده می‌شوند و کارت اشتراک هر بار ساخته می‌شود؛
// بدون کش لبه، هر بازدید روی گوشی منتظر D1 و تبدیل تصویر می‌ماند.
async function edgeCached(request, ctx, producer) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  if (!cache || request.method !== "GET") return producer();
  const key = new Request(request.url, { method: "GET" });
  try { const hit = await cache.match(key); if (hit) return hit; } catch {}
  const response = await producer();
  if (response && (response.status === 200 || response.status === 301) && ctx?.waitUntil) {
    try { ctx.waitUntil(cache.put(key, response.clone()).catch(() => {})); } catch {}
  }
  return response;
}
// صفحه‌های عمومی حداکثر ۲۰ ثانیه در لبه می‌مانند تا خبر تازه و اصلاح
// تیتر/عکس دیر نرسد، ولی موج بازدید هر بار پنج کوئری D1 نزند.
async function publicPageCached(request, ctx, producer, sMaxAge = 120, swr = 600) {
  if (request.method !== "GET" || new URL(request.url).searchParams.has("q")) return producer();
  return edgeCached(request, ctx, async () => {
    const response = await producer();
    if (!response || response.status !== 200) return response;
    const headers = new Headers(response.headers);
    // کش لبه هر مرکز کلادفلر جداست و با ترافیک کم سرد می‌ماند؛ عمر
    // کوتاه ۶۰ ثانیه‌ای یعنی بیشتر بازدیدها مستقیم به ورکر و D1 می‌خورد.
    headers.set("cache-control", `public, max-age=0, s-maxage=${sMaxAge}, stale-while-revalidate=${swr}, stale-if-error=86400`);
    return new Response(response.body, { status: response.status, headers });
  });
}
// پوسته پنل ۴۹۶ کیلوبایت است و با no-store هر بار کامل دانلود می‌شد؛
// پوسته داده خصوصی ندارد (داده از API با احراز هویت می‌آید)، پس با
// ETag و revalidate خصوصی، بازدید بعدی ۳۰۴ سبک می‌گیرد.
const shellEtags = new Map();
function panelShellResponse(request, html) {
  let etag = shellEtags.get(html);
  if (!etag) {
    let h = 2166136261;
    for (let i = 0; i < html.length; i += 97) { h ^= html.charCodeAt(i); h = Math.imul(h, 16777619); }
    etag = '"shell-' + html.length + "-" + (h >>> 0).toString(36) + '"';
    shellEtags.set(html, etag);
  }
  const headers = { ...PANEL_HEADERS, "cache-control": "private, max-age=0, must-revalidate", etag };
  if (String(request.headers.get("if-none-match") || "").replace(/^W\//, "") === etag) return new Response(null, { status: 304, headers });
  return new Response(request.method === "HEAD" ? null : html, { headers });
}
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (isLinkPreviewBot(request.headers.get("user-agent")) && url.hostname === "www.faslesevom.ir") {
      // برای ربات پیش‌نمایش پیوند، به‌جای تغییرمسیر خالی، درخواست را به میزبان اصلی
      // ببر تا صفحه با برچسب‌های Open Graph رندر شود و پیش‌نمایش نام و تصویر را نشان بدهد.
      url.hostname = "faslesevom.ir";
      request = new Request(url.toString(), request);
    } else if (url.hostname === "www.faslesevom.ir") {
      url.hostname = "faslesevom.ir";
      return Response.redirect(url.toString(), 301);
    }
    const { pathname } = url;
    // تصاویر در همان پایگاه داده D1 نگهداری می‌شوند؛ به فضای ذخیره‌سازی پولی جداگانه نیاز نیست.
    // نسخه سبک جلد اگر ساخته نشده باشد به خود جلد برگردد؛ پیش‌تر نشانی
    // /thumbs/ گمشده به مسیر احراز هویت می‌خورد و عکس کارت ۴۰۱ می‌شد.
    const thumbMatch = pathname.match(/^\/thumbs\/(cover-[a-z0-9-]+\.jpg)$/);
    if (thumbMatch && (request.method === "GET" || request.method === "HEAD")) {
      return new Response(null, { status: 302, headers: { location: "/" + thumbMatch[1], "cache-control": "public, max-age=3600, s-maxage=86400" } });
    }
    if (pathname.startsWith("/media/") && (request.method === "GET" || request.method === "HEAD")) return edgeCached(request, ctx, async () => {
      let key;
      try { key = decodeURIComponent(pathname.slice("/media/".length)); }
      catch { return new Response("نشانی تصویر معتبر نیست.", {status:400}); }
      if (!key || key.includes("..") || key.startsWith("/") || key.length > 500) return new Response("نشانی تصویر معتبر نیست.", {status:400});
      let stored;
      try {
        stored = await env.DB.prepare("SELECT ai.mime_type, ai.image_data, a.image_source_url FROM article_images ai LEFT JOIN articles a ON a.id = ai.article_id WHERE ai.storage_key = ?").bind(key).first();
      } catch (error) {
        console.error("D1 image read failed", error);
        return new Response("فضای تصویر موقتاً در دسترس نیست.", {status:503});
      }
      // نسخه سبک ۶۴۰ برای عکس‌های قدیمی ساخته نشده است؛ اصل عکس برگردد
      // تا کارت خالی نماند. ممیزی ۸ دی ۱۴۰۵: هر ۲۱ عکس ‎-640 روی صفحه
      // اصلی و صفحه بخش زنده ۴۰۴ می‌داد و اصلشان ۲۰۰ بود؛ fallback قبلی
      // فقط وقتی ردیف نسخه سبک اصلاً نبود اجرا می‌شد و خطایش هم بی‌صدا
      // بلعیده می‌شد. حالا با کلید دقیقِ هر پسوند اصل جست‌وجو می‌شود و
      // ردیف خالی/بدون‌تکه نسخه سبک هم به اصل برمی‌گردد.
      const notFound = () => new Response("تصویر پیدا نشد.", {status:404, headers:{"cache-control":"no-store"}});
      let bytes = stored ? await loadStoredImageBytes(env.DB, key, stored) : null;
      if (!bytes && key.endsWith("-640.jpg")) {
        const baseKey = key.slice(0, -"-640.jpg".length);
        for (const ext of ["jpg", "jpeg", "png", "webp", "gif", "avif"]) {
          const candidateKey = baseKey + "." + ext;
          let candidate = null;
          try {
            candidate = await env.DB.prepare("SELECT ai.mime_type, ai.image_data, a.image_source_url FROM article_images ai LEFT JOIN articles a ON a.id = ai.article_id WHERE ai.storage_key = ?").bind(candidateKey).first();
          } catch (error) {
            console.error("D1 thumb fallback read failed", candidateKey, error);
          }
          if (!candidate) continue;
          const candidateBytes = await loadStoredImageBytes(env.DB, candidateKey, candidate);
          if (candidateBytes) { stored = candidate; key = candidateKey; bytes = candidateBytes; break; }
        }
      }
      if (!stored) return notFound();
      let mime = stored.mime_type;
      if (!bytes) {
        const healed = await healImageFromSource(env, key, stored);
        if (!healed) return notFound();
        bytes = healed.bytes;
        mime = healed.mime;
      }
      const headers = new Headers({
        "content-type": mime,
        "cache-control":"public, max-age=31536000, immutable",
        "x-content-type-options":"nosniff",
        "content-security-policy":"default-src 'none'; sandbox"
      });
      headers.set("content-length", String(bytes.length));
      return new Response(request.method === "HEAD" ? null : bytes, {headers});
    });
    // ویدیوی پیوست‌شده توسط دبیر؛ سرو با Range تا پخش در آیفون و مرورگر کار کند.
    if (pathname.startsWith("/media-video/") && (request.method === "GET" || request.method === "HEAD")) {
      let key;
      try { key = decodeURIComponent(pathname.slice("/media-video/".length)); }
      catch { return new Response("نشانی ویدیو معتبر نیست.", {status:400}); }
      return serveArticleVideo(request, env, key);
    }
    if (pathname === "/health/images" && (request.method === "GET" || request.method === "HEAD")) {
      let stats = null;
      try {
        const totals = await env.DB.prepare("SELECT COUNT(*) AS total, COALESCE(SUM(CASE WHEN LENGTH(image_data) = 0 THEN 1 ELSE 0 END), 0) AS empty_count, COALESCE(SUM(byte_size), 0) AS total_byte_size, COALESCE(SUM(LENGTH(image_data)), 0) AS total_data_bytes FROM article_images").first();
        const sample = await env.DB.prepare("SELECT storage_key, mime_type, byte_size, LENGTH(image_data) AS data_length FROM article_images ORDER BY storage_key LIMIT 20").all();
        stats = { ...totals, sample: (sample.results || []) };
      } catch (error) {
        console.error("D1 image storage health check failed", error);
      }
      const ready = stats !== null;
      const response = new Response(JSON.stringify({ ok: ready, storage: ready ? "d1" : "unavailable", ...(ready ? { images: stats } : {}) }), {status:ready ? 200 : 503, headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"}});
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    // جلد خبر از دامنه خود سایت سرو می‌شود؛ هات‌لینک بیرونی (Wikimedia)
    // برای خواننده در ایران جای عکس خالی می‌گذاشت.
    if (pathname.startsWith("/img/") && (request.method === "GET" || request.method === "HEAD")) return handleImageProxy(request, env, ctx);
    // تصویر اشتراک‌گذاری خبر: قالب فصل سوم روی عکس جلد، فقط برای پیش‌نمایش
    // پیوند؛ عکس صفحه خبر تمیز می‌ماند. /share/<slug>.jpg
    if (pathname.startsWith("/share-text/") && pathname.endsWith(".png") && (request.method === "GET" || request.method === "HEAD")) {
      let slug; try { slug = decodeURIComponent(pathname.slice("/share-text/".length, -".png".length)); } catch { return new Response("نشانی معتبر نیست.", { status: 400 }); }
      if (!slug || slug.includes("/")) return new Response("پیدا نشد.", { status: 404 });
      const r = await handleShareCardText(env, slug);
      return request.method === "HEAD" ? new Response(null, r) : r;
    }
    if (pathname.startsWith("/share/") && pathname.endsWith(".jpg") && (request.method === "GET" || request.method === "HEAD")) {
      let slug;
      try { slug = decodeURIComponent(pathname.slice("/share/".length, -".jpg".length)); }
      catch { return new Response("نشانی معتبر نیست.", { status: 400 }); }
      if (!slug || slug.includes("/")) return new Response("تصویر اشتراک پیدا نشد.", { status: 404 });
      try { const r = await env.DB.prepare("SELECT new_slug FROM slug_redirects WHERE old_slug=? LIMIT 1").bind(slug).first(); if (r) return Response.redirect(new URL("/share/" + encodeURIComponent(r.new_slug) + ".jpg", url).toString(), 301); } catch {}
      return edgeCached(request, ctx, () => handleShareImage(request, env, slug));
    }
    if (pathname.startsWith("/api/publication-workflows")) return publicationWorkflowFetch(request, env);
    if (pathname === "/api/telegram/webhook" && request.method === "POST") return telegramWebhook(request, env, ctx);
    // گفت‌وگوی پیگیری صف بازبینی نشانی /api/editorial-review/<queue>/comments
    // دارد و هندلرش در radar.js است؛ بدون این مسیر، کارت تأیید دوگانه
    // با پیام «مسیر موردنظر پیدا نشد» روبه‌رو می‌شد.
    if (pathname.startsWith("/api/radar/") || pathname.startsWith("/api/editorial-review/")) return radarFetch(request, env, ctx);
    if (pathname === "/api/drafts/run") return draftsFetch(request, env, ctx);
    if (pathname === "/robots.txt" && (request.method === "GET" || request.method === "HEAD")) {
      const response = new Response("User-agent: *\nAllow: /\nDisallow: /panel\nDisallow: /api/\nSitemap: https://faslesevom.ir/sitemap.xml\n", {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600", "x-content-type-options": "nosniff" }
      });
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if ((pathname === "/sitemap.xml" || pathname === "/feed.xml") && (request.method === "GET" || request.method === "HEAD")) {
      try {
        const response = await edgeCached(request, ctx, () => pathname === "/sitemap.xml" ? sitemap(env) : feed(env));
        return request.method === "HEAD" ? new Response(null, response) : response;
      } catch (error) {
        console.error("SEO feed generation failed", error);
        return new Response("سرویس موقتاً در دسترس نیست.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
      }
    }
    if (pathname === "/" && (request.method === "GET" || request.method === "HEAD")) {
      const response = await publicPageCached(request, ctx, () => renderHome(request, env));
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname === "/about" && (request.method === "GET" || request.method === "HEAD")) {
      const response = await publicPageCached(request, ctx, () => renderAbout(request), 3600, 86400);
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname === "/chapter-three" && (request.method === "GET" || request.method === "HEAD")) {
      const response = await publicPageCached(request, ctx, () => renderChapterThree(request), 3600, 86400);
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname === "/popular" && (request.method === "GET" || request.method === "HEAD")) {
      const response = await publicPageCached(request, ctx, () => renderPopular(request, env));
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname === "/cooperation" && (request.method === "GET" || request.method === "HEAD")) {
      const response = await publicPageCached(request, ctx, () => renderCooperation(request), 3600, 86400);
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname === "/api/cooperation" && request.method === "POST") return handleCooperationSubmit(request, env);
    if (pathname === "/panel/finance" && (request.method === "GET" || request.method === "HEAD")) {
      return panelShellResponse(request, FINANCE_PANEL_HTML);
    }
    if (pathname === "/panel/members" && (request.method === "GET" || request.method === "HEAD")) {
      return panelShellResponse(request, MEMBER_PANEL_HTML);
    }
    if (pathname === "/panel/tickets" && (request.method === "GET" || request.method === "HEAD")) {
      return panelShellResponse(request, TICKETS_PANEL_HTML);
    }
    if ((pathname === "/panel" || pathname.startsWith("/panel/")) && (request.method === "GET" || request.method === "HEAD")) {
      return panelShellResponse(request, PANEL_HTML);
    }
    if (pathname.startsWith("/desk/") && (request.method === "GET" || request.method === "HEAD")) {
      let code;
      try { code = decodeURIComponent(pathname.slice("/desk/".length)); }
      catch { return new Response("نشانی معتبر نیست.", { status: 400 }); }
      const response = await publicPageCached(request, ctx, () => renderDesk(request, env, code));
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname.startsWith("/s/") && (request.method === "GET" || request.method === "HEAD")) {
      const token = pathname.slice(3);
      if (!/^[A-Za-z0-9_-]{20,24}$/.test(token)) return new Response("پیوند معتبر نیست.", { status: 404 });
      try {
        const base64 = token.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - token.length % 4) % 4);
        const articleId = atob(base64);
        const article = await env.DB.prepare("SELECT slug FROM articles WHERE id=? AND status='published' LIMIT 1").bind(articleId).first();
        if (!article) return new Response("خبر پیدا نشد.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
        return Response.redirect(new URL("/news/" + encodeURIComponent(article.slug), url).toString(), 302);
      } catch {
        return new Response("پیوند معتبر نیست.", { status: 404 });
      }
    }
    // لینک کوتاه مطلب: /n/<code> با کد قطعی ساخته‌شده از اسلاگ (src/slug.js).
    // ریدایرکت ۳۰۱ به نشانی اصلی؛ canonical و سئو روی همان نشانی اصلی می‌ماند.
    if (pathname.startsWith("/n/") && (request.method === "GET" || request.method === "HEAD")) {
      const code = pathname.slice("/n/".length).replace(/\/$/, "");
      const notFound = () => new Response("پیوند کوتاه پیدا نشد.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" } });
      if (!/^[0-9a-z]{6,12}$/.test(code)) return notFound();
      if (PAGE_SHORT_LINKS[code]) return edgeCached(request, ctx, async () => new Response(null, { status: 301, headers: { location: new URL(PAGE_SHORT_LINKS[code], url).toString(), "cache-control": "public, max-age=3600, s-maxage=86400" } }));
      let rows;
      try {
        rows = await env.DB.prepare("SELECT slug,content_type FROM articles WHERE status='published' LIMIT 5000").all();
      } catch (error) {
        console.error("Short link lookup failed", error);
        return new Response("سرویس موقتاً در دسترس نیست.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
      }
      const matches = (rows.results || []).filter((a) => shortCode(a.slug, code.length) === code);
      // کد مبهم (برخورد هش در آن طول) به هیچ مطلبی نمی‌رود؛ لینک‌های
      // تولیدشده برای موارد برخوردی ۹نویسه‌ای و یکتا هستند.
      if (matches.length !== 1) return notFound();
      const target = matches[0];
      const location = new URL((target.content_type === "article" ? "/articles/" : "/news/") + encodeURIComponent(target.slug), url).toString();
      return edgeCached(request, ctx, async () => new Response(null, { status: 301, headers: { location, "cache-control": "public, max-age=3600, s-maxage=86400" } }));
    }
    if (pathname === "/articles" && (request.method === "GET" || request.method === "HEAD")) {
      const response = await publicPageCached(request, ctx, () => renderArticles(request, env));
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname.startsWith("/articles/") && (request.method === "GET" || request.method === "HEAD")) {
      let slug;
      try { slug = decodeURIComponent(pathname.slice("/articles/".length)); }
      catch { return new Response("نشانی معتبر نیست.", { status: 400 }); }
      const response = await publicPageCached(request, ctx, async () => {
        try { const r = await env.DB.prepare("SELECT new_slug,content_type FROM slug_redirects WHERE old_slug=? LIMIT 1").bind(slug).first(); if (r) return Response.redirect(new URL((r.content_type === "article" ? "/articles/" : "/news/") + encodeURIComponent(r.new_slug), url).toString(), 301); } catch {}
        return renderArticle(request, env, slug, "article", ctx);
      }, 300, 600);
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname.startsWith("/news/") && (request.method === "GET" || request.method === "HEAD")) {
      let slug;
      try { slug = decodeURIComponent(pathname.slice("/news/".length)); }
      catch { return new Response("نشانی معتبر نیست.", { status: 400 }); }
      const response = await publicPageCached(request, ctx, async () => {
        try { const r = await env.DB.prepare("SELECT new_slug,content_type FROM slug_redirects WHERE old_slug=? LIMIT 1").bind(slug).first(); if (r) return Response.redirect(new URL((r.content_type === "article" ? "/articles/" : "/news/") + encodeURIComponent(r.new_slug), url).toString(), 301); } catch {}
        try { const moved = await env.DB.prepare("SELECT slug FROM articles WHERE slug=? AND status='published' AND content_type='article' LIMIT 1").bind(slug).first(); if (moved) return Response.redirect(new URL("/articles/" + encodeURIComponent(moved.slug), url).toString(), 301); } catch {}
        return renderArticle(request, env, slug, "news", ctx);
      }, 300, 600);
      if(request.method==="GET")ctx.waitUntil(recordPageView(request,env,pathname).catch(error=>console.error("Site analytics write failed",error)));
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    // جست‌وجوی عمومی روی صفحه اصلی است (/?q=)؛ نشانی حدسی /search هم
    // به همان‌جا می‌رود، نه به پاسخ ۴۰۱ احراز هویت.
    if (pathname === "/search" && (request.method === "GET" || request.method === "HEAD")) {
      const q = url.searchParams.get("q") || "";
      return new Response(null, { status: 301, headers: { location: new URL(q ? "/?q=" + encodeURIComponent(q) : "/", url).toString(), "cache-control": "public, max-age=3600" } });
    }
    // مسیر عمومی ناشناخته ۴۰۴ خوانا می‌گیرد؛ پیش‌تر به API می‌افتاد و
    // بازدیدکننده پاسخ JSON احراز هویت (۴۰۱) می‌دید.
    if ((request.method === "GET" || request.method === "HEAD") && !pathname.startsWith("/api/") && pathname !== "/health") {
      const body = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>صفحه پیدا نشد | فصل سوم</title></head><body style="font-family:Vazirmatn,Tahoma,sans-serif;text-align:center;padding:48px 20px;color:#172633"><h1>صفحه پیدا نشد</h1><p>نشانی خواسته‌شده در فصل سوم وجود ندارد یا جابه‌جا شده است.</p><p><a href="/" style="color:#013765;font-weight:700">بازگشت به صفحه اصلی</a></p></body></html>`;
      return new Response(request.method === "HEAD" ? null : body, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate", "x-content-type-options": "nosniff" } });
    }
    return app.fetch(request, env, ctx);
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(runScheduledEditorialCycle(controller, env).catch(error => console.error("Scheduled editorial job failed", error)));
  }
};

// چرخه زمان‌بندی تحریریه: رادار → پیش‌نویس → پاک‌سازی، به‌ترتیب و پشت سر هم.
// به‌صورت تابع جداگانه صادر می‌شود تا نقطه ورود اصلی (main.js) بتواند آن را
// مستقیم await کند و سپس تصویر را اجرا کند؛ در غیر این صورت runDrafts دو بار
// و هم‌زمان با زنجیره اصلی اجرا می‌شد.
// پاک‌سازی ۴۸ ساعته سوژه‌های استفاده‌نشده (دستور شهرام). شناسه نامزدها
// نخست ثابت می‌شود و همه حذف‌ها با همان شناسه‌ها انجام می‌شود؛ نسخه پیشین
// شرط پیوند رادار را پس از حذف سوژه رادار دوباره می‌سنجید و حذف پرونده
// سوژه صفر می‌شد، پس ۵۰۹ پرونده کهنه بدون پیوند رادار ماندند. سوژه دستی
// انسان (created_by دارد و پیوند رادار ندارد) حفظ و در پنل با علت نشان
// داده می‌شود؛ مطلب ساخته‌شده، گردش فعال، مأموریت باز و تصمیم تأیید یا
// انتشار هرگز حذف نمی‌شود و برای هر حذف سند حسابرسی ثبت می‌شود.
export async function cleanupStaleSubjects(env) {
  const stale = "strftime('%Y-%m-%dT%H:%M:%fZ','now','-48 hours')";
  const marks = (ids) => ids.map(() => "?").join(",");
  // سقف متغیرهای D1 در هر عبارت ۱۰۰ است؛ دسته ۲۰۰تایی در اجرای زنده
  // ۷ دی ۱۴۰۵ با «too many SQL variables» شکست و هیچ پرونده‌ای حذف نشد.
  // دسته ۵۰تایی زیر سقف می‌ماند و ۴۰ دسته در هر اجرا تا ۲۰۰۰ مورد را
  // پوشش می‌دهد.
  const BATCH = 50;
  let storyIdeas = 0, radarItems = 0, queueRows = 0;
  for (let batch = 0; batch < 40; batch++) {
    const rows = await env.DB.prepare(
      "SELECT si.id FROM story_ideas si WHERE si.status IN ('new','reviewing') AND si.created_at < " + stale +
      " AND (si.created_by IS NULL OR EXISTS (SELECT 1 FROM radar_items ri WHERE ri.story_idea_id=si.id))" +
      " AND NOT EXISTS (SELECT 1 FROM articles a WHERE a.story_idea_id=si.id)" +
      " AND NOT EXISTS (SELECT 1 FROM publication_workflows w WHERE w.story_idea_id=si.id AND w.status NOT IN ('cancelled','completed','failed'))" +
      " AND NOT EXISTS (SELECT 1 FROM assignments asn WHERE asn.story_idea_id=si.id AND asn.status IN ('assigned','accepted','in_progress','submitted','revision_requested'))" +
      " AND NOT EXISTS (SELECT 1 FROM editorial_review_queue q JOIN radar_items rq ON rq.id=q.radar_item_id WHERE rq.story_idea_id=si.id AND (q.status IN ('approved','published') OR q.decision_by IS NOT NULL OR q.chief_decision_by IS NOT NULL OR q.site_manager_decision_by IS NOT NULL OR q.dept_editor_approved_by IS NOT NULL))" +
      " ORDER BY si.created_at ASC LIMIT " + BATCH
    ).all();
    const ids = (rows.results || []).map((row) => row.id);
    if (!ids.length) break;
    await env.DB.prepare(
      "INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) SELECT 'story-idea-cleanup-48h-' || si.id,NULL,'story_idea_auto_deleted','story_idea',si.id,json_object('reason','پرونده سوژه رادار ظرف ۴۸ ساعت تعیین تکلیف نشد','created_at',si.created_at,'status',si.status) FROM story_ideas si WHERE si.id IN (" + marks(ids) + ")"
    ).bind(...ids).run();
    const queue = await env.DB.prepare("DELETE FROM editorial_review_queue WHERE radar_item_id IN (SELECT ri.id FROM radar_items ri WHERE ri.story_idea_id IN (" + marks(ids) + "))").bind(...ids).run();
    queueRows += Number(queue.meta?.changes || 0);
    const radar = await env.DB.prepare("DELETE FROM radar_items WHERE story_idea_id IN (" + marks(ids) + ")").bind(...ids).run();
    radarItems += Number(radar.meta?.changes || 0);
    const ideas = await env.DB.prepare("DELETE FROM story_ideas WHERE id IN (" + marks(ids) + ")").bind(...ids).run();
    storyIdeas += Number(ideas.meta?.changes || 0);
    if (ids.length < BATCH) break;
  }
  for (let batch = 0; batch < 40; batch++) {
    const rows = await env.DB.prepare(
      "SELECT i.id FROM radar_items i WHERE i.status='new' AND i.story_idea_id IS NULL" +
      " AND COALESCE(NULLIF(i.published_at,''),i.discovered_at) < " + stale +
      " AND NOT EXISTS (SELECT 1 FROM publication_workflows w WHERE w.radar_item_id=i.id)" +
      " AND NOT EXISTS (SELECT 1 FROM editorial_review_queue q WHERE q.radar_item_id=i.id AND (q.status IN ('approved','published') OR q.decision_by IS NOT NULL OR q.chief_decision_by IS NOT NULL OR q.site_manager_decision_by IS NOT NULL OR q.dept_editor_approved_by IS NOT NULL))" +
      " ORDER BY COALESCE(NULLIF(i.published_at,''),i.discovered_at) ASC LIMIT " + BATCH
    ).all();
    const ids = (rows.results || []).map((row) => row.id);
    if (!ids.length) break;
    await env.DB.prepare(
      "INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) SELECT 'radar-cleanup-48h-' || id,NULL,'radar_item_auto_deleted','radar_item',id,json_object('reason','سوژه خام رادار ظرف ۴۸ ساعت استفاده نشد','discovered_at',discovered_at,'published_at',published_at) FROM radar_items WHERE id IN (" + marks(ids) + ")"
    ).bind(...ids).run();
    const queue = await env.DB.prepare("DELETE FROM editorial_review_queue WHERE radar_item_id IN (" + marks(ids) + ")").bind(...ids).run();
    queueRows += Number(queue.meta?.changes || 0);
    const radar = await env.DB.prepare("DELETE FROM radar_items WHERE id IN (" + marks(ids) + ")").bind(...ids).run();
    radarItems += Number(radar.meta?.changes || 0);
    if (ids.length < BATCH) break;
  }
  const orphanQueue = await env.DB.prepare(
    "DELETE FROM editorial_review_queue WHERE radar_item_id IS NOT NULL AND article_id IS NULL AND created_at < " + stale +
    " AND NOT EXISTS (SELECT 1 FROM radar_items ri WHERE ri.id=editorial_review_queue.radar_item_id)"
  ).run();
  queueRows += Number(orphanQueue.meta?.changes || 0);
  return { storyIdeas, radarItems, queueRows };
}

export async function runScheduledEditorialCycle(controller, env, options = {}) {
  const shouldRunRadar = options.radar !== false;
  const shouldRunDrafts = options.drafts !== false;
  // شکست رادار نباید مانع پردازش سوژه‌هایی شود که دبیران قبلاً انتخاب کرده‌اند.
  // هر مرحله مستقل ثبت می‌شود تا خطای شبکه/خوراک، تولید پیش‌نویس یا پاک‌سازی را
  // از کار نیندازد. ترتیب رادار سپس تدوین حفظ می‌شود.
  const errors = {};
  let result = null;
  let drafts = null;
  // پاک‌سازی سبک و SQLی اول اجرا می‌شود؛ پشت رادار و تدوین طولانی می‌ماند
  // و با پایان مهلت اجرای زمان‌بندی‌شده هرگز به آن نمی‌رسید.
  try {
    const cleaned = await cleanupStaleSubjects(env);
    if (cleaned.storyIdeas || cleaned.radarItems || cleaned.queueRows) console.log("پاک‌سازی سوژه‌های کهنه‌تر از ۴۸ ساعت:", JSON.stringify(cleaned));
  } catch (error) {
    errors.cleanup = String(error?.message || error).slice(0, 240);
    console.error("پاک‌سازی سوژه‌های خام رادار ناموفق بود:", error);
  }

  if (shouldRunRadar) {
    try {
      result = await runRadar(env);
      console.log("رادار فصل سوم:", JSON.stringify(result));
    } catch (error) {
      errors.radar = String(error?.message || error).slice(0, 240);
      console.error("اجرای رادار ناموفق بود؛ پردازش سوژه‌های انتخاب‌شده ادامه می‌یابد:", error);
    }
  }

  if (shouldRunDrafts) {
    try {
      drafts = await runDrafts(env);
      console.log("پیش‌نویس‌های خودکار فصل سوم:", JSON.stringify(drafts));
    } catch (error) {
      errors.drafts = String(error?.message || error).slice(0, 240);
      console.error("تدوین زمان‌بندی‌شده ناموفق بود:", error);
    }
  }

  if (shouldRunDrafts && new Date(controller.scheduledTime).getUTCHours() === 0) {
    try { await runScheduledFinanceBackup(env); } catch (error) { console.error("Finance backup failed", error); }
    try {
      const cleaned = await env.DB.prepare("DELETE FROM site_analytics_events WHERE occurred_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-90 days')").run();
      console.log("پاکسازی داده‌های تحلیل قدیمی:", JSON.stringify(cleaned.meta || {}));
    } catch (error) {
      errors.analyticsCleanup = String(error?.message || error).slice(0, 240);
      console.error("پاک‌سازی آمار قدیمی ناموفق بود:", error);
    }
  }
  return { radar: result, drafts, errors };
}
