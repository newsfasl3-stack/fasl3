import { proxiedImageUrl } from "./image-proxy.js";
import { paragraphizeHtml, promoteAnalyticalReportHeadings } from "./paragraphs.js";
import { shareImagePath } from "./share-image.js";
import { stripInternalDraftNotice } from "./editorial-policy.js";
import { shortUrl } from "./slug.js";
import { storedVideoEmbed } from "./video-embed.js";
const faText = (v = "") => String(v ?? "").replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
const esc = (v = "") => faText(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const escUrl = (v = "") => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// خبر ویدیودار: ویدیو رسانه نخست صفحه است و عکس جلد جدا بالای آن نمی‌آید
// (شهرام، ۲ دی ۱۴۰۵: «عکس رو بردار»). عکس جلد فقط پوستر ویدیو و تصویر
// کارت صفحه اصلی و پیش‌نمایش اشتراک می‌ماند.

// نسخه سبک ۶۴۰ پیکسلی جلدهای ثابت برای کارت‌ها؛ کارت روی گوشی حدود
// ۳۵۰ پیکسل عرض دارد و فرستادن عکس ۱۲۸۰ پیکسلی ۱۲۰ کیلوبایتی برای هر
// کارت، بارگذاری همه عکس‌های صفحه اصلی را دیر می‌کرد.
export function thumbImageUrl(value) {
  const url = proxiedImageUrl(value);
  const m = url.match(/^\/(cover-[a-z0-9-]+\.jpg)$/);
  if (m) return "/thumbs/" + m[1];
  // عکس دستی دبیر نسخه سبک ۶۴۰ پیکسلی کنار اصل دارد؛ کارت همان را
  // می‌گیرد و اگر نسخه سبک نباشد، سرور اصل را برمی‌گرداند.
  const media = url.match(/^(\/media\/articles\/[^/]+\/[A-Za-z0-9-]+)\.(?:jpe?g|png|webp|gif|avif)$/);
  return media && !media[1].endsWith("-640") ? media[1] + "-640.jpg" : url;
}
// بندانگشتی کوچک برای کارت پربازدید و تیتر کناری (۷۲ تا ۱۰۴ پیکسل):
// عکس کامل ۳۳۵ کیلوبایتی ویکی‌مدیا برای قاب ۷۲ پیکسلی فرستاده نمی‌شود.
export function smallThumbImageUrl(value) {
  const url = thumbImageUrl(value);
  return url.startsWith("/img/") ? url + "?w=330&v=4" : url;
}
export function coverSrcset(value) {
  const full = proxiedImageUrl(value);
  const thumb = thumbImageUrl(value);
  return thumb !== full ? ` srcset="${escUrl(thumb)} 640w, ${escUrl(full)} 1280w"` : "";
}
export function articleCoverHtml(article) {
  if (!article || !article.image_url || article.video_url) return "";
  return `<figure class="article-cover"><img src="${escUrl(thumbImageUrl(article.image_url))}"${coverSrcset(article.image_url)} sizes="(max-width: 700px) 50vw, 850px" alt="${esc(article.image_alt || article.title)}" width="1280" height="720" fetchpriority="high" decoding="async"></figure>`;
}
// لید خبر در تولید، پاراگراف نخست بدنه هم هست و قالب آن را بالای جلد
// جدا نشان می‌دهد؛ نمایش دوباره‌اش زیر جلد (و در زیرنویس ویدیو) تکرار
// است (شهرام، ۸ دی ۱۴۰۵: «دوبار لید تکرار میشه»). مقایسه روی متن
// نرمال‌شده انجام می‌شود تا تفاوت نشانه‌گذاری و نیم‌فاصله مانع نشود.
export function normalizeForCompare(value = "") {
  return articlePlainText(value)
    .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/ة/g, "ه")
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[^\p{L}\p{N}]/gu, "");
}
export function isSameText(a = "", b = "") {
  const na = normalizeForCompare(a), nb = normalizeForCompare(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const [short, long] = na.length <= nb.length ? [na, nb] : [nb, na];
  if (long.startsWith(short) && short.length / long.length >= 0.55) return true;
  let i = 0;
  while (i < short.length && na[i] === nb[i]) i++;
  return i >= 80 && i / short.length >= 0.8;
}
// پاراگراف‌های آغازین بدنه که همان لیدند حذف می‌شوند؛ لید یک بار،
// بالای جلد، می‌ماند و بدنه از پاراگراف بعدی آغاز می‌شود.
export function dedupeLeadFromBodyHtml(html = "", lead = "") {
  let result = String(html || "");
  if (!normalizeForCompare(lead)) return result;
  for (let guard = 0; guard < 5; guard++) {
    const match = result.match(/^\s*<p\b[^>]*>([\s\S]*?)<\/p>\s*/i);
    if (!match || !isSameText(match[1], lead)) break;
    result = result.slice(match[0].length);
  }
  return result;
}
// زیرنویس ویدیو اگر همان لید یا متن کامل خبر باشد نمایش داده نمی‌شود؛
// توضیح کوتاه و متفاوت ویدیو سر جایش می‌ماند.
export function isDuplicateVideoCaption(article) {
  const caption = String(article?.video_caption || "").trim();
  if (!caption) return false;
  const lead = String(article?.lead || "");
  const body = articlePlainText(article?.body || "");
  return isSameText(caption, lead) || isSameText(caption, body) || isSameText(caption, lead + " " + body);
}
export function articleVideoHtml(article) {
  if (!article || !article.video_url) return "";
  const caption = article.video_caption && !isDuplicateVideoCaption(article) ? `<figcaption>${esc(article.video_caption)}</figcaption>` : "";
  const embed = storedVideoEmbed(article.video_url, article.video_mime);
  if (embed) return `<figure class="article-video"><iframe src="${escUrl(embed.embedUrl)}" title="ویدیوی خبر" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="no-referrer"></iframe>${caption}</figure>`;
  if (String(article.video_mime || "").startsWith("embed/")) return "";
  return `<figure class="article-video"><video controls playsinline preload="metadata"${article.image_url ? ` poster="${escUrl(proxiedImageUrl(article.image_url))}"` : ""} src="${escUrl(article.video_url)}"></video>${caption}</figure>`;
}
// پیوند فرم همکاری در خبر فراخوان به‌صورت آیکن روشن و قابل لمس می‌آید
// (شهرام، ۲ دی ۱۴۰۵: «فرم همکاری رو در قالب یک ایکون بیار»).
export function cooperationFormIconHtml(html = "") {
  return String(html || "").replace(
    /<p>\s*(?:<a href="https:\/\/faslesevom\.ir\/cooperation"[^>]*>[\s\S]*?<\/a>|فرم همکاری(?: با فصل سوم)?)\s*<\/p>/gi,
    `<p class="cooperation-form-icon-wrap"><a class="cooperation-form-icon" href="https://faslesevom.ir/cooperation#form" aria-label="فرم همکاری"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="M9 10h6M9 13.5h6"/><path d="m9.5 17.5 2 2 3.5-4"/></svg><span>فرم همکاری</span></a></p>`
  );
}
// فهرست اسلاگ‌های منتشرشده برای لینک کوتاه؛ خواندن ۵۰۰۰ ردیف در هر
// بازدید خبر صفحه را کند می‌کرد، پس ۶۰ ثانیه در حافظه ورکر می‌ماند.
let publishedSlugsCache = { at: 0, slugs: [] };
async function publishedSlugs(env) {
  const now = Date.now();
  if (publishedSlugsCache.slugs.length && now - publishedSlugsCache.at < 600000) return publishedSlugsCache.slugs;
  try {
    const sr = await env.DB.prepare("SELECT slug FROM articles WHERE status='published' LIMIT 5000").all();
    publishedSlugsCache = { at: now, slugs: (sr.results || []).map((r) => r.slug) };
  } catch {}
  return publishedSlugsCache.slugs;
}
const clip = (v, n = 180) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
export function renderReferencesHtml(value = "", attachments = []) {
  const paragraphs = String(value || "").trim().split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
  const attachmentItems = (Array.isArray(attachments) ? attachments : []).filter((a) => a && a.href && a.file_name);
  if (!paragraphs.length && !attachmentItems.length) return "";
  const renderParagraph = (paragraph) => {
    const pattern = /https:\/\/[^\s<>"']+/gi;
    let html = "", cursor = 0, match;
    while ((match = pattern.exec(paragraph))) {
      const matchedUrl = match[0];
      const href = matchedUrl.replace(/[.,،؛:!?؟)\]}»”]+$/u, "");
      if (!href) continue;
      const punctuation = matchedUrl.slice(href.length);
      const before = paragraph.slice(cursor, match.index);
      const label = before.trim().replace(/[؛,،:：\-–—]+$/u, "").trim();
      const leading = label ? before.slice(0, before.lastIndexOf(label)) : before;
      html += esc(leading) + '<a class="reference-link" href="' + escUrl(href) + '" target="_blank" rel="nofollow noopener">' + esc(label || "مشاهده منبع") + "</a>" + esc(punctuation);
      cursor = match.index + matchedUrl.length;
    }
    html += esc(paragraph.slice(cursor));
    return html.replace(/\n/g, "<br>");
  };
  const attachmentsHtml = attachmentItems.length
    ? '<ul class="article-attachments">' + attachmentItems.map((a) => '<li><a href="' + escUrl(a.href) + '">' + esc(a.file_name) + "</a></li>").join("") + "</ul>"
    : "";
  return '<section class="article-references"><h2>منابع و مستندات</h2>' + paragraphs.map((p) => "<p>" + renderParagraph(p) + "</p>").join("") + attachmentsHtml + "</section>";
}


const stripArticleMetadata = (value = "") => {
  let s = stripInternalDraftNotice(value);
  // اطلاعات منبع و یادداشت‌های داخلی تحریریه در نسخه عمومی نمایش داده نمی‌شوند.
  s = s.replace(/<p\b[^>]*>[^<]*(?:<strong>)?\s*(?:وضعیت راستی[‌ ]آزمایی|یادداشت راستی[‌ ]آزمایی|یادداشت تحریریه)\s*[:：][\s\S]*?<\/p>/gi, " ");
  s = s.replace(/(?:^|[\s>])(?:وضعیت راستی[‌ ]آزمایی|یادداشت راستی[‌ ]آزمایی|یادداشت تحریریه)\s*[:：][^<\n]*(?:<\/p>)?/gi, " ");
  s = s.replace(/<p\b[^>]*>[\s\S]*?(?:تاریخ رویداد|منبع اصلی|نشانی منبع)\s*[:：][\s\S]*?<\/p>/gi, " ");
  s = s.replace(/(?:تاریخ رویداد\s*[:：]\s*[^<\n]{0,100}\s*)?(?:منبع اصلی\s*[:：]\s*[^<\n]{0,180}\s*)?نشانی منبع\s*[:：]\s*https?:\/\/[^\s<]+/gi, " ");
  s = s.replace(/<strong>تصویر پیشنهادی\s*[:：]<\/strong>[\s\S]*?(?=<strong>منبع\s*[:：]<\/strong>|<\/p>|$)/gi, " ");
  // یادداشت‌های منبع، بازنشر، تاریخ انتشار منبع و توضیحات تکمیلی فقط در پنل می‌مانند.
  s = s.replace(/<p\b[^>]*>((?:(?!<\/p>)[\s\S])*)<\/p>/gi, (whole, inner) =>
    /https?:\/\/[^\s<]+/i.test(inner) && /(?:بازنشر\s+در|نسخه\s+کامل|منبع\s+اصلی|نشانی\s+منبع)/i.test(inner) ? " " : whole
  );
  s = s.replace(/(?:بازنشر\s+در[^<\n]*https?:\/\/[^\s<]+[^<\n]*|نسخه\s+کامل[^<\n]*(?:باید|لازم است)[^<\n]*)/gi, " ");
  // جمله انتساب پایانی گزارش تحلیلی حذف شده است؛ نسخه ذخیره‌شده قدیمی هم نمایش داده نمی‌شود.
  s = s.replace(/<p\b[^>]*>\s*(?:<strong>)?\s*این گزارش تحلیلی توسط تحریریه فصل سوم تهیه شده است\.?\s*(?:<\/strong>)?\s*<\/p>/gi, " ");
  s = s.replace(/این گزارش تحلیلی توسط تحریریه فصل سوم تهیه شده است\.?/g, " ");
  return s;
};
const articlePlainText = (value = "") => stripArticleMetadata(value)
  .replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
  .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/\s+/g, " ").trim();
const eventDateFrom = (value = "") => {
  const match = String(value || "").match(/تاریخ رویداد\s*[:：]\s*([^<\n]{2,80}?)(?=\s*(?:منبع اصلی|نشانی منبع)\s*[:：]|<|$)/i);
  return match ? match[1].trim() : "";
};
const normalizeLead = (lead = "", body = "") => {
  let result = articlePlainText(lead);
  const firstParagraph = (String(body || "").match(/<p\b[^>]*>([\s\S]*?)<\/p>/i) || [,""])[1];
  const firstText = articlePlainText(firstParagraph);
  if ((!result || /(?:^|\s)[\p{L}]{1,2}$/u.test(result) || result.length < 45) && firstText.length > result.length) result = firstText;
  if (result && !/[.!؟؛…»”"')\]]$/.test(result)) result += "。";
  return result;
};
const cleanArticleHtml = (value = "", productionFormat = "") => {
  let html = stripArticleMetadata(value);
  // قالب خبر یکپارچه است: برچسب یا میان‌تیتر «تحلیل حقوقی» در نمایش عمومی
  // ساخته نمی‌شود؛ برچسب ذخیره‌شده حذف و متن تحلیل بند عادی همان خبر می‌ماند.
  html = html.replace(/<h[23]>\s*تحلیل حقوقی(?: فصل سوم)?\s*[:：]?\s*<\/h[23]>\s*/gi, "");
  html = html.replace(/<p>\s*(?:<strong>)?تحلیل حقوقی(?: فصل سوم)?\s*[:：](?:<\/strong>)?\s*/gi, "<p>");
  html = html.replace(/<strong>(?:رویداد و منبع|متن گزارش|تحلیل حقوقی|منبع)\s*[:：]<\/strong>\s*/gi, "");
  html = html.replace(/<p>\s*(?:تاریخ رویداد|منبع اصلی|نشانی منبع|وضعیت راستی‌آزمایی)\s*[:：][\s\S]*?<\/p>/gi, "");
  html = paragraphizeHtml(html);
  if (productionFormat === "analytical_report") html = promoteAnalyticalReportHeadings(html);
  return html.replace(/<\/?([a-z0-9]+)(\s[^>]*)?>/gi, (tag, name, attrs = "") => {
    const t = name.toLowerCase(), closing = /^<\//.test(tag);
    if (!["p","strong","b","em","i","ul","ol","li","h2","h3","blockquote","a"].includes(t)) return "";
    if (closing) return "</" + t + ">";
    if (t === "a") {
      const href = (attrs.match(/\bhref\s*=\s*["']([^"'<>]+)["']/i) || [])[1] || "";
      if (!/^https:\/\//i.test(href)) return "<a>";
      return '<a href="' + escUrl(href) + '" rel="nofollow noopener" target="_blank">';
    }
    return "<" + t + ">";
  });
};

const faNum = faText;
const dateFa = (v) => {
  if (!v) return "";
  try { return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext", { dateStyle: "long", calendar: "persian", numberingSystem: "arabext", timeZone: "Asia/Tehran" }).format(new Date(v)); }
  catch { return ""; }
};
export const pageShell = (title, description, body, canonical, jsonLd = null, breaking = {}, featuredSlides = "", collapsibleNav = false, image = null, ogTitle = null) => {
  const ld = jsonLd ? '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + "</script>" : "";
  const origin = String(canonical || "").replace(/^(https?:\/\/[^\/]+).*$/, "$1");
  const absImage = (u) => {
    if (!u) return "";
    // جلد بیرونی (هات‌لینک Wikimedia) برای خزنده پیش‌نمایش هم از پروکسی
    // هم‌دامنه می‌گذرد تا og:image نشانی مطلق faslesevom.ir باشد.
    if (String(u).startsWith("/share/")) return origin + u;
    const proxied = proxiedImageUrl(u);
    if (proxied.startsWith("/")) return origin + proxied;
    return proxied;
  };
  const ogImage = absImage(image) || (origin ? origin + "/og-image.jpg?v=7" : "");
  const isDefaultImage = ogImage === origin + "/og-image.jpg?v=7";
  const isShareImage = ogImage.startsWith(origin + "/share/");
  const ogImageTags = ogImage
    ? `<meta property="og:image" content="${escUrl(ogImage)}">\n${isDefaultImage || isShareImage ? `<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="${isDefaultImage ? 800 : 630}">\n<meta property="og:image:type" content="image/jpeg">\n` : ""}<meta property="og:image:alt" content="${esc(title)}">\n<meta name="twitter:image" content="${escUrl(ogImage)}">`
    : "";
  const nav = collapsibleNav ? `<nav class="navbar nav home-collapsible-nav" aria-label="دپارتمان‌های خبری"><div class="wrap nav-inner"><details class="home-nav-dropdown"><summary aria-label="باز کردن فهرست دپارتمان‌ها"><span class="home-nav-hamburger" aria-hidden="true"><i></i><i></i><i></i></span><span>دپارتمان‌ها</span><span class="home-nav-chevron" aria-hidden="true">⌄</span></summary><div class="home-nav-panel"><a href="/desk/rights">حقوق شهروندی</a><a href="/desk/society">حقوق و جامعه</a><a href="/desk/education-public">آموزش حقوقی</a><a href="/desk/economy">حقوق کسب‌وکار و اقتصاد</a><a href="/desk/multimedia">چندرسانه‌ای</a><a href="/desk/world">بین‌الملل</a><a href="/desk/daily-report">گزارش روز</a><a href="/articles">مقالات</a><form class="site-search" action="/" method="get" role="search"><input name="q" type="search" placeholder="جست‌وجو در خبرها" aria-label="جست‌وجو در خبرها"><button type="submit">جست‌وجو</button></form></div></details></div></nav>` : `<nav class="navbar nav" aria-label="دپارتمان‌های خبری"><div class="wrap nav-inner"><a href="/desk/rights">حقوق شهروندی</a><a href="/desk/society">حقوق و جامعه</a><a href="/desk/education-public">آموزش حقوقی</a><a href="/desk/economy">حقوق کسب‌وکار و اقتصاد</a><a href="/desk/multimedia">چندرسانه‌ای</a><a href="/desk/world">بین‌الملل</a><a href="/desk/daily-report">گزارش روز</a><a href="/articles">مقالات</a><form class="site-search" action="/" method="get" role="search"><input name="q" type="search" placeholder="جست‌وجو در خبرها" aria-label="جست‌وجو در خبرها"><button type="submit">جست‌وجو</button></form></div></nav>`;`<nav class="navbar nav" aria-label="دپارتمان‌های خبری"><div class="wrap nav-inner"><a href="/desk/rights">حقوق شهروندی</a><a href="/desk/society">حقوق و جامعه</a><a href="/desk/education-public">آموزش حقوقی</a><a href="/desk/economy">حقوق کسب‌وکار و اقتصاد</a><a href="/desk/multimedia">چندرسانه‌ای</a><a href="/desk/world">بین‌الملل</a><a href="/desk/daily-report">گزارش روز</a><a href="/articles">مقالات</a><form class="site-search" action="/" method="get" role="search"><input name="q" type="search" placeholder="جست‌وجو در خبرها" aria-label="جست‌وجو در خبرها"><button type="submit">جست‌وجو</button></form></div></nav>`;
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${escUrl(canonical)}">
<meta property="og:type" content="${jsonLd && ["NewsArticle","Article"].includes(jsonLd["@type"]) ? "article" : "website"}">
<meta property="og:locale" content="fa_IR">
<meta property="og:site_name" content="فصل سوم">
<meta property="og:title" content="${esc(ogTitle || title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${escUrl(canonical)}">
${ogImageTags}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(ogTitle || title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="theme-color" content="#013765">
<link rel="icon" type="image/x-icon" href="/favicon.ico?v=5">
<link rel="manifest" href="/manifest.webmanifest?v=3">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="فصل سوم">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="preload" href="/fonts/Vazirmatn.woff2?v=2" as="font" type="font/woff2" crossorigin>
<style>@font-face{font-family:"Vazirmatn";src:url("/fonts/Vazirmatn.woff2?v=2") format("woff2"),url("/fonts/Vazirmatn.ttf") format("truetype");font-weight:100 900;font-display:swap}</style>
<style>
:root{color-scheme:light;--ink:#172633;--muted:#667783;--line:#e2e8eb;--paper:#ffffff;--card:#fff;--accent-blue:#22668d;--deep:#22668d;--gold:#daa521;--red:#a83f3b;--soft:#8ecdde}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:var(--paper);color:var(--ink);font:15px/2 "Vazirmatn",Tahoma,sans-serif}a{color:inherit;text-decoration:none}a:hover{color:var(--accent-blue)}button,input{font:inherit}.wrap{width:min(1200px,calc(100% - 40px));margin:auto}
.utility{background:#0b2638;color:#d0dce4;font-size:11px}.utility .wrap{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:5px 0}.utility a{color:#e6d5b5}
.masthead{background:var(--deep);color:#fff;border-bottom:4px solid var(--gold)}.masthead-inner{display:flex;align-items:center;justify-content:space-between;gap:25px;padding:21px 0}.brand{display:flex;align-items:center;gap:6px;min-width:220px}.brandmark{width:52px;height:52px;border:0;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:25px;font-weight:900;padding:0;box-sizing:border-box}.brandname{font-size:29px;font-weight:900;line-height:1.2;letter-spacing:-1px}.brandname small{display:block;color:#c5d3df;font-size:11px;font-weight:500;letter-spacing:0;margin-top:5px}.masthead-note{max-width:390px;text-align:left;color:#c8d6e2;font-size:12px;line-height:1.9}
.navbar{background:#173f56;color:#e7eef3}.nav-inner{display:flex;align-items:center;gap:0;min-height:48px;overflow-x:auto;scrollbar-width:none}.nav-inner::-webkit-scrollbar{display:none}.nav a{white-space:nowrap;padding:10px 14px;font-size:12px;border-left:1px solid rgba(255,255,255,.08)}.nav a:first-child{padding-right:0}.nav a:hover,.nav a.active{color:#f0d39a}.site-search{margin-right:auto;display:flex;gap:6px;align-items:center;padding:5px 0 5px 10px}.site-search input{width:155px;min-width:0;background:#fff;border:1px solid rgba(255,255,255,.25);border-radius:3px;padding:5px 9px;font:11px Vazirmatn,Tahoma,sans-serif}.site-search button{background:var(--gold);color:#22668d;border:0;border-radius:3px;padding:5px 10px;font:700 11px Vazirmatn,Tahoma,sans-serif;cursor:pointer}
.breaking{background:#fff;border-bottom:1px solid var(--line)}.breaking-inner{display:flex;align-items:center;gap:14px;min-height:42px;font-size:12px}.breaking-label{background:var(--red);color:white;padding:2px 12px;border-radius:3px;font-weight:800;white-space:nowrap}.breaking-text{color:#5d6e7c;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.featured-slider{padding:22px 0 8px}.featured-shell{position:relative;overflow:hidden;border-radius:8px;background:#22668d;color:#fff;height:clamp(280px,34vw,390px);min-height:0;box-shadow:0 12px 30px rgba(16,47,69,.13)}.featured-slide{display:none;position:absolute;inset:0;min-height:0;height:100%;isolation:isolate}.featured-slide.active{display:flex;align-items:flex-end}.featured-slide>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}.featured-slide:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(7,25,38,.94),rgba(7,25,38,.55) 60%,rgba(7,25,38,.18));z-index:-1}.featured-copy{max-width:780px;padding:34px 42px 54px}.featured-copy .kicker{color:#f0d39a}.featured-copy h2{font-size:clamp(23px,3vw,36px);line-height:1.75;margin:10px 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:3.5em}.featured-copy p{color:#e0e8ee;font-size:13px;line-height:2;margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;min-height:6em}.featured-controls{position:absolute;left:22px;right:22px;bottom:15px;display:flex;align-items:center;gap:8px;z-index:2}.featured-controls button{border:1px solid rgba(255,255,255,.4);background:rgba(7,25,38,.45);color:#fff;border-radius:50%;width:32px;height:32px;cursor:pointer}.featured-count{font-size:10px;color:#e5d6b7;margin-left:10px}.featured-empty{padding:24px;color:#dbe5ed;text-align:center}@media(max-width:600px){.featured-slider{padding:14px 0 4px}.featured-shell{height:300px;min-height:0}.featured-slide{height:100%;min-height:0}.featured-copy{padding:22px 20px 50px}.featured-copy h2{font-size:20px;line-height:1.7;min-height:3.4em}.featured-copy p{font-size:11px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:4em}.featured-controls{left:12px;right:12px;bottom:12px}}@media(prefers-reduced-motion:reduce){.featured-slide{transition:none!important}}.hero{padding:31px 0 25px}.hero-grid{display:grid;grid-template-columns:1.6fr .9fr;gap:20px}.lead-panel{position:relative;overflow:hidden;min-height:310px;border-radius:5px;background:linear-gradient(125deg,#22668d 0%,#22668d 65%,#28627a 100%);color:white;padding:30px;display:flex;flex-direction:column;justify-content:flex-end;isolation:isolate}.lead-panel:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 18% 18%,rgba(211,177,111,.22),transparent 30%),linear-gradient(110deg,transparent 45%,rgba(255,255,255,.04) 45%,transparent 46%);z-index:-1}.lead-panel:after{content:"۰۳";position:absolute;left:24px;top:-35px;color:rgba(255,255,255,.055);font-size:230px;font-weight:900;line-height:1;z-index:-1}.kicker{display:inline-flex;align-self:flex-start;align-items:center;gap:7px;color:#e9cb91;font-size:12px;font-weight:800}.kicker:before{content:"";width:20px;height:2px;background:var(--gold)}.lead-panel h1{font-size:clamp(25px,3vw,39px);line-height:1.65;margin:10px 0 8px;max-width:780px}.lead-panel p{color:#d4dfeb;margin:0;max-width:720px;font-size:14px;line-height:2}.lead-meta{margin-top:20px;color:#c0cfdd;font-size:11px}
.side-headlines{background:#fff;border:1px solid var(--line);border-radius:5px;padding:18px 20px}.side-title,.section-title{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:8px}.side-title h2,.section-title h2{font-size:17px;margin:0;font-weight:900}.side-title span,.section-title span{font-size:10px;color:var(--muted)}.side-item{padding:12px 0;border-bottom:1px solid #edf1f5}.side-item:last-child{border:0}.side-item .tag,.tag{font-size:10px;color:var(--accent-blue);font-weight:800}.tag-hot{background:#fdf3d7;color:#8a6d1b;border:1px solid #e5c27e;border-radius:3px;padding:1px 8px;margin-right:6px}.tag-important{background:#eaf1f5;color:var(--accent-blue);border:1px solid #c4d2df;border-radius:3px;padding:1px 8px;margin-right:6px}.story .meta span{color:var(--muted)}.side-item h3{font-size:14px;line-height:1.9;margin:3px 0}.side-item time{font-size:10px;color:var(--muted)}.side-item.has-image{display:grid;grid-template-columns:104px minmax(0,1fr);gap:12px;align-items:center}.side-thumb{display:block;width:104px;aspect-ratio:4/3;overflow:hidden;border-radius:4px;background:var(--soft)}.side-thumb img{display:block;width:100%;height:100%;object-fit:cover}.lead-panel .lead-image{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.34;z-index:-2}.lead-panel.has-image:before{background:linear-gradient(90deg,rgba(8,29,44,.94),rgba(8,29,44,.55)),radial-gradient(circle at 18% 18%,rgba(211,177,111,.22),transparent 30%)}
.section{padding:16px 0 28px}.section-title{margin-bottom:16px;border-bottom:2px solid var(--deep)}.section-title h2{position:relative;padding-bottom:8px}.section-title h2:after{content:"";position:absolute;bottom:-2px;right:0;width:42px;height:2px;background:var(--gold)}.section-title a{font-size:11px;color:var(--accent-blue);font-weight:700}
.news-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px}.story{background:var(--card);border:1px solid var(--line);border-radius:5px;padding:18px;min-height:190px;display:flex;flex-direction:column;align-items:flex-start;transition:transform .18s ease,box-shadow .18s ease}.story:hover{transform:translateY(-3px);box-shadow:0 10px 25px rgba(20,45,55,.07)}.story h3{font-size:16px;line-height:1.9;margin:7px 0}.story p{font-size:12px;color:var(--muted);line-height:2;margin:0 0 8px}.meta{font-size:10px;color:var(--muted);margin-top:auto;padding-top:10px}.story.feature{grid-column:span 2;background:var(--soft);border-color:#d9e3e9}.story.feature h3{font-size:21px;line-height:1.8}
.desks{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}.desks:has(>:nth-child(7)){grid-template-columns:repeat(7,minmax(0,1fr))}.desks:has(>:nth-child(8)){grid-template-columns:repeat(8,minmax(0,1fr))}.desks:has(>:nth-child(9)){grid-template-columns:repeat(9,minmax(0,1fr))}.desk-card{background:#fff;border:1px solid var(--line);border-radius:4px;padding:15px 13px;min-height:86px;display:flex;align-items:center;gap:10px}.desk-no{width:30px;height:30px;flex:none;border-radius:50%;background:#eaf1f5;color:var(--accent-blue);display:grid;place-items:center;font-size:11px;font-weight:900}.desk-card strong{font-size:12px;line-height:1.8}.desk-card:hover{border-color:#c4d2df;background:#f7f9fc}.desk-card{align-items:flex-start}.desk-card-body{display:flex;flex-direction:column;gap:4px;min-width:0}.desk-card-title{color:inherit}.desk-latest{font-size:11px;line-height:1.9;color:#43586b;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.desk-latest:hover{color:#22668d}.desk-latest-date{font-size:10px;color:#7d8fa0}
.empty{background:#fff;border:1px dashed #cbd5df;border-radius:5px;padding:22px;color:var(--muted);font-size:13px}.mission{margin:8px 0 32px;background:#eaf0f5;border-right:4px solid var(--gold);padding:19px 22px;display:flex;justify-content:space-between;gap:20px;align-items:center}.mission strong{font-size:16px}.mission p{margin:3px 0 0;color:var(--muted);font-size:12px}.mission-mark{font-size:35px;font-weight:900;color:#b8c9d8;white-space:nowrap}
footer{margin-top:20px;background:#22668d;color:#d5e0e9;padding:30px 0 18px;font-size:12px}.footer-grid{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:30px}.footer-brand{font-size:21px;font-weight:900;color:white}.footer-grid p{color:#b9c9d8;font-size:11px;line-height:2}.footer-grid h3{font-size:13px;color:#e6c98f;margin:0 0 9px}.footer-links{display:grid;gap:5px;color:#c9d6e2;font-size:11px}.footer-social{display:flex;justify-content:center;align-items:center;gap:22px;margin:18px 0 4px}.footer-social a{display:inline-flex;flex-direction:column;align-items:center;gap:5px;color:#fff;font-size:11px;text-decoration:none}.footer-social svg{width:30px;height:30px;display:block}.footer-social a:hover{color:#e6c98f}.copyright{border-top:1px solid rgba(255,255,255,.13);margin-top:20px;padding-top:12px;color:#9eafbf;font-size:10px}
 .cooperation-form-icon-wrap{margin:8px 0 28px!important;text-align:center}.cooperation-form-icon{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;min-width:132px;min-height:104px;padding:16px 22px;border:2px solid var(--gold);border-radius:14px;background:#013765;color:#fff!important;font-size:15px;font-weight:900;line-height:1.8;box-shadow:0 8px 20px rgba(1,55,101,.18)}.cooperation-form-icon svg{width:42px;height:42px;color:#f0d39a}.cooperation-form-icon:hover,.cooperation-form-icon:focus-visible{background:#0a4a7d;color:#fff!important;outline:3px solid rgba(218,165,33,.35);outline-offset:3px}.article-actions{display:flex;gap:8px;flex-wrap:wrap;margin:24px 0 6px;padding-top:16px;border-top:1px solid var(--line)}.article-actions button{border:1px solid var(--line);background:#f6f8fb;color:var(--deep);border-radius:4px;padding:7px 13px;font:600 12px Vazirmatn,Tahoma,sans-serif;cursor:pointer}.article-actions button:hover{border-color:var(--gold)}.popular-list{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.popular-item{display:flex;align-items:center;gap:11px;background:#fff;border:1px solid var(--line);padding:11px;border-radius:4px;min-width:0}.popular-thumb{flex:0 0 auto;width:72px;height:54px;object-fit:cover;border-radius:5px;display:block;background:var(--soft)}.popular-body{min-width:0}.popular-item strong{display:block;font-size:13px;line-height:1.9}.popular-meta{display:block;font-size:10px;color:var(--muted);margin-bottom:2px}.article-cover{margin:18px 0 24px;aspect-ratio:16/9;max-height:520px;overflow:hidden;border-radius:8px;background:var(--soft)}.article-cover img{display:block;width:100%;height:100%;aspect-ratio:16/9;object-fit:cover}.article-video{margin:18px 0 24px}.article-video video{display:block;width:100%;max-height:520px;border-radius:8px;background:#000}.article-video iframe{display:block;width:100%;aspect-ratio:16/9;max-height:520px;border:0;border-radius:8px;background:#000}.article-video figcaption{font-size:12px;color:var(--muted);margin-top:8px;line-height:2}.article-cover figcaption{font-size:10px;color:var(--muted);margin-top:6px}.article-cover a{text-decoration:underline}.story-image{display:block;width:100%;flex:0 0 auto;margin:-1px -1px 14px;overflow:hidden;border-radius:5px 5px 0 0;aspect-ratio:16/9;background:var(--soft)}.story-image img{width:100%;height:100%;object-fit:cover;display:block}.story{overflow:hidden}.article{max-width:850px;margin:30px auto 45px;background:#fff;border:1px solid var(--line);border-radius:5px;padding:clamp(22px,5vw,55px)}.article h1{font-size:clamp(19px,2.8vw,28px);line-height:1.8;margin:8px 0;text-align:right}.article .lead{font-size:15.5px;font-weight:400;color:#536779;line-height:2.2;border-right:3px solid var(--gold);padding-right:16px;margin:20px 0;text-align:justify;text-justify:inter-word}.article .byline{font-size:14px;font-weight:700;color:var(--deep);line-height:2;margin:0 0 14px}.article .report-byline{color:#8a6508;margin:2px 0 8px}.article .meta{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin:0 0 16px}.article .event-date{font-size:10px;color:var(--muted);padding:2px 8px;background:var(--soft);border-radius:3px}.article>.kicker{color:#013765;font-size:13px;font-weight:900;line-height:2}.article>.kicker:before{background:var(--gold);width:28px;height:3px}.article.analytical-report>.report-type{color:var(--gold)!important;font-weight:900;display:inline-flex}.article>.report-rotiitr{display:block;color:#013765!important;font-size:13px;font-weight:900;line-height:2;margin:5px 0 2px}.article.analytical-report>.kicker{color:#013765}.articlebody h2,.articlebody h3{color:#013765!important;font-weight:900!important}.articlebody p:has(>strong:only-child),.articlebody p:has(>b:only-child){color:#013765!important;font-weight:900!important;font-size:15px;line-height:1.9;text-align:right;margin:30px 0 12px;padding:8px 14px 8px 0;border-right:4px solid var(--gold);background:linear-gradient(270deg,#eef3f7,transparent 75%)}.article.analytical-report .lead{font-size:15.5px;font-weight:500;color:#24394d;background:#f6f8fa;border-right:4px solid var(--gold);padding:14px 18px;border-radius:4px}.articlebody{white-space:normal;line-height:2.25;font-size:14px;text-align:justify;text-justify:inter-word}.articlebody h2,.articlebody h3{text-align:right}.articlebody p{margin:0 0 28px}.articlebody h2{font-size:15px;font-weight:900;line-height:1.9;color:#013765;margin:34px 0 14px;padding:8px 14px 8px 0;border-right:4px solid var(--gold);background:linear-gradient(270deg,#eef3f7,transparent 75%)}.articlebody h3{font-size:13.5px;font-weight:900;line-height:1.9;color:#013765;margin:32px 0 12px;padding-right:12px;border-right:3px solid var(--gold)}@media(max-width:600px){.articlebody h2{font-size:14px;margin:28px 0 12px}.article.analytical-report .lead{font-size:15px;padding:12px 14px}}.principle{margin:0 0 18px;border:1px solid var(--line);border-radius:5px;padding:16px 18px;background:#fbfcfd}.principle h2{font-size:16px;color:var(--deep);margin:0 0 8px;padding-right:11px;border-right:3px solid var(--gold)}.principle blockquote{margin:0 0 10px;padding:10px 14px;background:#fff;border:1px solid var(--line);border-right:3px solid var(--accent-blue);border-radius:4px;font-size:14px;line-height:2.1}.principle blockquote ol{margin:8px 0 0;padding-right:20px}.principle .plain{margin:0;font-size:13px;color:#536779;line-height:2.1}.principle .plain strong{color:var(--deep)}.article-references{margin-top:28px;padding-top:14px;border-top:1px solid var(--line);line-height:2.25;font-size:13px;text-align:justify;text-justify:inter-word}.article-references h2{font-size:16px;color:var(--deep);text-align:right}.article-references p{margin:0 0 18px}.article-references a{color:var(--accent-blue);text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}.article-references a:hover{color:var(--deep)}.article-sources{margin-top:24px;padding-top:12px;border-top:1px solid var(--line);font-size:11px;line-height:1.9;color:var(--muted)}.article-sources strong{font-weight:700;color:#667783}.article-sources ul{display:flex;flex-wrap:wrap;gap:4px 14px;list-style:none;padding:0;margin:3px 0 0}.article-sources a{color:#607987;text-decoration:underline;text-underline-offset:2px}.article-sources a:hover{color:var(--accent-blue)}.back{color:var(--accent-blue);font-weight:800;font-size:12px}.article-topline{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:15px}
.archive-head{padding:28px 0 20px}.archive-head h1{font-size:30px;margin:4px 0}.archive-head p{color:var(--muted);margin:0}
@media(max-width:850px){.hero-grid{grid-template-columns:1fr}.lead-panel{min-height:280px}.news-grid,.popular-list{grid-template-columns:repeat(2,minmax(0,1fr))}.desks,.desks:has(>:nth-child(7)),.desks:has(>:nth-child(9)){grid-template-columns:repeat(3,minmax(0,1fr))}.desks:has(>:nth-child(8)){grid-template-columns:repeat(4,minmax(0,1fr))}.masthead-note{display:none}.footer-grid{grid-template-columns:1fr 1fr}.footer-grid>div:first-child{grid-column:span 2}}
@media(max-width:600px){.wrap{width:calc(100% - 28px)}.site-search input{width:112px}.site-search{padding:4px 0}.article-actions button{flex:1}.popular-list{grid-template-columns:1fr 1fr;gap:9px}.popular-thumb{width:52px;height:52px}.popular-item{gap:8px;padding:9px}.popular-item strong{font-size:12px;line-height:1.85}.utility .wrap{font-size:10px}.masthead-inner{padding:15px 0}.brandmark{width:45px;height:45px;font-size:21px}.brandname{font-size:25px}.nav a{padding:9px 11px;font-size:11px}.breaking-inner{gap:8px;min-height:39px}.breaking-label{font-size:10px;padding:1px 8px}.breaking-text{font-size:10px}.hero{padding:18px 0 10px}.lead-panel{padding:22px;min-height:275px}.lead-panel h1{font-size:25px}.lead-panel p{font-size:12px}.lead-panel:after{font-size:170px}.side-headlines{padding:15px}.news-grid{grid-template-columns:1fr}.story.feature{grid-column:auto}.story.feature h3{font-size:18px}.desks,.desks:has(>:nth-child(7)),.desks:has(>:nth-child(8)),.desks:has(>:nth-child(9)){grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.desk-card{padding:11px 9px;min-height:74px}.desk-card strong{font-size:11px}.mission{padding:14px;gap:8px}.mission-mark{font-size:25px}.mission strong{font-size:14px}.footer-grid{grid-template-columns:1fr}.footer-grid>div:first-child{grid-column:auto}.article{margin:15px auto 30px;padding:22px}.article h1{font-size:18px}.article .lead{font-size:15px}.archive-head h1{font-size:25px}}

/* هویت بصری فصل سوم */
.masthead{border-bottom:3px solid var(--gold);position:relative;z-index:3}
.masthead-inner{position:relative;justify-content:flex-start;text-align:right;min-height:150px;padding:22px 0}
.masthead-center{display:flex;flex-direction:column;align-items:flex-start;gap:4px;max-width:760px;padding:0;text-align:right}
.masthead-overline{font-size:11px;color:#d9c18f;line-height:1.9}
.masthead .brand{justify-content:center;min-width:0}
.masthead .brandname{font-size:28px;letter-spacing:0}
.masthead .brand-text{justify-content:flex-start}.masthead .brandname{font-size:28px;color:#fff;font-weight:700;letter-spacing:0}
.masthead .brandname small{font-size:13px;color:#e4d4b2;margin-top:3px;white-space:nowrap}
.masthead .masthead-note{display:block;max-width:none;text-align:right;color:#c5d3df;font-size:12px}
.masthead .brandmark{display:block;flex:0 0 52px;width:52px;height:52px;object-fit:contain;background:transparent;padding:5px;box-sizing:border-box;border:0;border-radius:50%;box-shadow:none;margin-right:22px}










.navbar{position:relative;z-index:2;background:#173f56}
.nav-inner{min-height:78px;padding-top:30px;justify-content:center}
.nav a{font-size:13px;padding:10px 17px}
.site-search{margin-right:auto}
@media(max-width:850px){.masthead-inner{min-height:135px;padding:18px 0}.masthead-center{padding:0}.masthead .brandmark{width:50px;height:50px;flex-basis:50px;margin-right:15px}.masthead .brandname{font-size:31px}}
@media(max-width:600px){.masthead-inner{min-height:125px;padding:17px 0}.masthead-center{padding:0}.masthead .brandmark{width:48px;height:48px;flex-basis:48px;margin-right:10px}.masthead-overline{font-size:9px;line-height:1.7}.masthead .brandname{font-size:27px}.masthead .brandname{font-size:30px}.masthead .brandname small{font-size:11px}.masthead .masthead-note{font-size:10px;line-height:1.7}.masthead .brandmark{width:48px;height:48px;font-size:22px}.nav-inner{justify-content:flex-start;min-height:68px;padding-top:26px}.nav a{font-size:11px;padding:9px 10px}.site-search input{width:105px}}

@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
.masthead-side,.masthead-flag,.masthead-justice,.flag-stripe,.iran-flag,.union-flag{display:none!important}\n
/* هم‌ترازی قطعی سربرگ فارسی: نام و شعار در سمت راست، نشان برنزی در کنار آن */
.masthead-inner{direction:rtl!important;display:flex!important;flex-direction:row!important;justify-content:flex-start!important;align-items:center!important}
.masthead-center{direction:rtl!important;display:flex!important;flex:1 1 auto!important;min-width:0!important;align-items:stretch!important;text-align:right!important;margin:0!important}
.masthead .brand{direction:rtl!important;display:flex!important;width:100%!important;justify-content:flex-start!important;text-align:right!important}
.masthead .brandname{display:block!important;width:100%!important;text-align:right!important}
.masthead .masthead-note{display:block!important;width:100%!important;text-align:right!important}
.masthead .brandmark{order:2!important;flex:0 0 52px!important;margin:0 22px 0 0!important}
@media(max-width:850px){.masthead .brandmark{margin-right:15px!important}}
@media(max-width:600px){.masthead .brandmark{margin-right:10px!important}}

/* بازگرداندن نشان برنزی به جایگاه مرکزی روی خط جداکننده سربرگ و منو */
.masthead{position:relative!important;z-index:5!important}
.masthead-inner{position:relative!important;min-height:150px!important;padding:22px 0 38px!important;justify-content:flex-start!important}
.masthead-center{width:100%!important;max-width:none!important;align-items:stretch!important;margin:0!important}
.masthead .brand,.masthead .brandname,.masthead .masthead-note{width:100%!important;text-align:right!important}
.masthead .brandmark{position:absolute!important;left:50%!important;right:auto!important;top:auto!important;bottom:-30px!important;transform:translateX(-50%)!important;z-index:8!important;width:52px!important;height:52px!important;flex:none!important;margin:0!important;background:var(--deep)!important;padding:5px!important;border:0!important;border-radius:50%!important;box-shadow:none!important;object-fit:contain!important}
.navbar{position:relative!important;z-index:2!important}
.nav-inner{padding-top:34px!important}
@media(max-width:850px){.masthead-inner{min-height:145px!important;padding-bottom:36px!important}.masthead .brandmark{width:50px!important;height:50px!important;bottom:-29px!important}}
@media(max-width:600px){.masthead-inner{min-height:145px!important;padding:17px 0 36px!important}.masthead .brandmark{width:48px!important;height:48px!important;bottom:-28px!important}.nav-inner{padding-top:30px!important}}

/* سربرگ و پانوشت روشن به سبک سایت مختاری: کرم روشن، نام متنی، جست‌وجو در سربرگ */
.utility{background:#013765!important;color:#e6f0f7!important;border-bottom:1px solid rgba(255,255,255,.15)!important}
.utility a{color:#daa521!important}
.masthead{background:#013765!important;color:#fff!important;border-bottom:3px solid var(--gold)!important}
.masthead-inner{min-height:0!important;padding:14px 0!important;justify-content:space-between!important;align-items:center!important;flex-wrap:wrap!important;gap:12px!important}
.masthead .brand{display:flex!important;align-items:center!important;gap:6px!important;min-width:0!important;width:auto!important}
.masthead .brandmark{position:static!important;transform:none!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;width:52px!important;height:52px!important;flex:0 0 52px!important;margin:0!important;background:transparent!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;object-fit:contain!important;color:#daa521!important;order:0!important}
.masthead .brand-text{display:flex!important;flex-direction:column!important;line-height:1.4!important}
.masthead .brandname{font-size:16px!important;color:#fff!important;font-weight:700!important;letter-spacing:0!important;white-space:nowrap!important}
.masthead .brand-text small{font-size:11px!important;color:#cfe0ee!important;font-weight:500!important;margin-top:2px!important;white-space:nowrap!important}
.masthead .brand-text-en{display:flex!important;flex-direction:column!important;line-height:1.4!important;direction:ltr!important;text-align:left!important;align-self:center!important}
.masthead .brand-text-en strong{font-size:15px!important;color:#fff!important;font-weight:800!important;letter-spacing:0!important;white-space:nowrap!important}
.masthead .brand-text-en small{font-size:10px!important;color:#cfe0ee!important;font-weight:500!important;margin-top:2px!important;white-space:nowrap!important}
.masthead .masthead-note{display:none!important}
.masthead-center{max-width:none!important;flex:0 0 auto!important}
.masthead .site-search{display:flex!important;gap:6px!important;align-items:center!important;margin:0!important;padding:0!important;flex:1 1 100%!important}
.masthead .site-search input{flex:1!important;width:auto!important;min-width:0!important;background:#fff!important;border:1px solid #d8d2c4!important;border-radius:6px!important;padding:8px 12px!important;font:12px Vazirmatn,Tahoma,sans-serif!important;color:#172633!important}
.masthead .site-search button{background:var(--gold)!important;color:#013765!important;border:0!important;border-radius:6px!important;padding:8px 14px!important;font:700 12px Vazirmatn,Tahoma,sans-serif!important;cursor:pointer!important}
.navbar{background:#fff!important;color:#22668d!important;border-bottom:1px solid #e2e8eb!important}
.navbar .nav-inner{min-height:46px!important;padding-top:0!important;padding-bottom:0!important;justify-content:center!important}
.navbar .nav a{color:#22668d!important;font-size:13px!important;padding:10px 15px!important;border-left:1px solid #eef1f3!important}
.navbar .nav a:hover,.navbar .nav a.active{color:#8a6d1b!important;background:#fffadd!important}
footer{background:#013765!important;color:#e6f0f7!important;border-top:3px solid var(--gold)!important}
footer .footer-brand{color:#fff!important}
footer .footer-grid p{color:#d7e6f2!important}
footer .footer-grid h3{color:#e6c98f!important}
footer .footer-links a{color:#d7e6f2!important;display:block!important}
footer a:hover{color:#f0d39a!important}
footer .copyright{border-top:1px solid rgba(255,255,255,.18)!important;color:#b9d2e6!important}
@media(max-width:700px){.masthead .brand-text-en{display:none!important}}
@media(max-width:600px){.masthead-inner{flex-wrap:wrap!important;gap:10px!important}.masthead .site-search{flex:1 1 100%!important}.masthead .site-search input{flex:1!important;width:auto!important}.masthead .brandname{font-size:14px!important}.masthead .brandmark{width:48px!important;height:48px!important;flex-basis:48px!important}.navbar .nav-inner{justify-content:flex-start!important;min-height:44px!important}.navbar .nav a{font-size:12px!important;padding:9px 11px!important}}
/* منوی کشویی صفحه اصلی؛ لینک‌ها تا زمان نیاز فضای نوار را اشغال نمی‌کنند */
.home-collapsible-nav{position:relative!important;z-index:20!important}
.home-collapsible-nav .nav-inner{min-height:66px!important;overflow:visible!important;justify-content:flex-start!important}
.home-nav-dropdown{position:relative;direction:rtl}
.home-nav-dropdown>summary{list-style:none;display:flex;align-items:center;gap:10px;min-height:38px;padding:7px 13px;border:1px solid #d8d2c4;border-radius:4px;color:#22668d;font-size:12px;font-weight:800;cursor:pointer;user-select:none;background:#fffadd}
.home-nav-dropdown>summary::-webkit-details-marker{display:none}
.home-nav-hamburger{width:17px;display:grid;gap:4px}
.home-nav-hamburger i{display:block;height:2px;border-radius:2px;background:#8a6d1b}
.home-nav-chevron{font-size:16px;line-height:1;margin-right:2px;transition:transform .18s ease}
.home-nav-dropdown[open] .home-nav-chevron{transform:rotate(180deg)}
.home-nav-panel{position:absolute;top:calc(100% + 9px);right:0;z-index:30;width:min(340px,calc(100vw - 32px));padding:8px;background:#fff;border:1px solid #e2e8eb;border-top:3px solid #daa521;border-radius:5px;box-shadow:0 14px 30px rgba(5,20,31,.14);display:grid;grid-template-columns:1fr 1fr;gap:3px}
.home-nav-panel>a{display:flex;align-items:center;min-height:39px;padding:8px 10px;border:0!important;border-radius:3px;color:#22668d;font-size:12px;white-space:normal}
.home-nav-panel>a:hover,.home-nav-panel>a:focus{background:#fffadd;color:#8a6d1b}
@media(max-width:600px){.home-collapsible-nav .nav-inner{min-height:62px!important;padding-top:30px!important}.home-nav-panel{width:min(320px,calc(100vw - 28px));grid-template-columns:1fr 1fr}.home-nav-panel>a{font-size:11px;padding:8px 7px}}
@media(prefers-reduced-motion:reduce){.home-nav-chevron{transition:none}}
/* ناوبری ثابت پایین صفحه به سبک سایت مختاری */
body{padding-bottom:calc(64px + env(safe-area-inset-bottom,0px))!important}
.bottom-nav{position:fixed!important;z-index:40!important;left:0!important;right:0!important;bottom:0!important;display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;padding:.45rem .3rem max(.45rem,env(safe-area-inset-bottom))!important;background:rgba(1,55,101,.98)!important;border-top:1px solid rgba(255,255,255,.15)!important;box-shadow:0 -5px 24px rgba(1,55,101,.28)!important;backdrop-filter:blur(14px)!important}
.bottom-nav a,.bottom-nav button,.bottom-nav summary{min-width:0!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:.1rem!important;color:#f5f5ed!important;text-decoration:none!important;background:transparent!important;border:0!important;font:inherit!important;padding:.2rem!important;cursor:pointer!important}
.bottom-nav svg{width:22px!important;height:22px!important}
.bottom-nav small{font-size:.67rem!important}
.bottom-nav .bottom-home{background:var(--gold)!important;border-radius:50%!important;width:35px!important;height:35px!important;display:grid!important;place-items:center!important;margin-top:-13px!important;border:3px solid #fffadd!important;color:#172633!important}
.bottom-nav .bottom-home svg{width:20px!important;height:20px!important}
.bottom-nav a:hover,.bottom-nav button:hover,.bottom-nav summary:hover{color:#daa521!important}
.bottom-nav-drop{position:static!important;min-width:0!important}
.bottom-nav-drop>summary{list-style:none!important}
.bottom-nav-drop>summary::-webkit-details-marker{display:none!important}
.bottom-nav-panel{position:absolute!important;left:12px!important;right:12px!important;bottom:calc(100% + 12px)!important;z-index:41!important;max-height:min(60vh,420px)!important;overflow-y:auto!important;padding:6px 10px calc(10px + env(safe-area-inset-bottom,0px))!important;background:#fff!important;border:1px solid #e6e2d8!important;border-radius:18px!important;box-shadow:0 12px 40px rgba(5,20,31,.28)!important;display:grid!important;gap:2px!important}
.bottom-nav-panel::before{content:""!important;display:block!important;width:38px!important;height:4px!important;margin:4px auto 6px!important;border-radius:2px!important;background:#d9d4c7!important}
.bottom-nav-panel-title{margin:0 4px 6px!important;padding:0 8px 8px!important;font-size:13px!important;font-weight:700!important;color:#8a6d1b!important;border-bottom:1px solid #efe9dc!important}
.bottom-nav-panel>a{display:flex!important;flex-direction:row!important;align-items:center!important;min-height:44px!important;padding:10px 12px!important;border:0!important;border-radius:10px!important;color:#22668d!important;font-size:14px!important;font-weight:500!important;white-space:normal!important;text-align:right!important}
.bottom-nav-panel>a:hover,.bottom-nav-panel>a:focus{background:#fffadd!important;color:#8a6d1b!important}
.bottom-nav-drop[open] .bottom-nav-panel{animation:navSheetIn .22s ease!important}
@keyframes navSheetIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
@media(prefers-reduced-motion:reduce){.bottom-nav-drop[open] .bottom-nav-panel{animation:none!important}}
.home-sec>summary{list-style:none!important;cursor:pointer!important}.home-articles[open] .news-grid{display:grid}
.home-sec>summary::-webkit-details-marker{display:none!important}
.home-sec .sec-chev{display:inline-grid!important;place-items:center!important;width:26px!important;height:26px!important;border:1px solid #d8d2c4!important;border-radius:50%!important;background:#fff!important;color:#22668d!important;font-size:15px!important;line-height:1!important;flex:0 0 auto!important;transition:transform .2s ease!important}
.home-sec[open] .sec-chev{transform:rotate(180deg)!important}

/* بازگشت به صفحه اصلی در پایان مطلب و دکمه شناور بازگشت به بالای صفحه */
.article-home-return{margin:26px 0 4px;padding-top:18px;border-top:1px solid var(--line);display:flex;justify-content:center}
.article-home-return a{display:inline-flex;align-items:center;gap:9px;max-width:100%;background:#013765;color:#fff;border:1px solid #013765;border-radius:999px;padding:10px 22px;font-size:13px;font-weight:800;line-height:1.8;box-shadow:0 8px 20px rgba(1,55,101,.18)}
.article-home-return a:hover,.article-home-return a:focus-visible{background:#0a4a82;color:#f0d39a;outline:2px solid var(--gold);outline-offset:2px}
.article-home-return svg{width:19px;height:19px;flex:0 0 auto}
.back-to-top{position:fixed;z-index:39;left:16px;bottom:calc(84px + env(safe-area-inset-bottom,0px));width:46px;height:46px;border-radius:50%;border:2px solid #daa521;background:#013765;color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 10px 24px rgba(1,55,101,.32);opacity:0;visibility:hidden;transform:translateY(10px);transition:opacity .2s ease,transform .2s ease,visibility .2s}
.back-to-top svg{width:21px;height:21px}
.back-to-top.is-visible{opacity:1;visibility:visible;transform:none}
.back-to-top:hover,.back-to-top:focus-visible{background:#0a4a82;color:#f0d39a;outline:2px solid var(--gold);outline-offset:2px}
@media(max-width:600px){.back-to-top{left:12px;bottom:calc(82px + env(safe-area-inset-bottom,0px));width:44px;height:44px}.article-home-return a{width:100%;justify-content:center;padding:10px 14px}}
@media(prefers-reduced-motion:reduce){.back-to-top{transition:none}}


/* فراخوان همکاری زیر هدر */
.coop-call{display:flex;align-items:center;gap:14px;margin:14px auto 4px;width:min(1200px,calc(100% - 40px));background:linear-gradient(270deg,#013765,#0a4a82 60%,#8a6d1b);color:#fff;border:2px solid var(--gold);border-radius:12px;padding:12px 18px;box-shadow:0 10px 26px rgba(1,55,101,.25);text-decoration:none}
.coop-call:hover,.coop-call:focus-visible{color:#fff;outline:3px solid rgba(218,165,33,.55);outline-offset:2px}
.coop-call-icon{flex:0 0 auto;width:52px;height:52px;border-radius:50%;background:var(--gold);color:#013765;display:grid;place-items:center;animation:coopPulse 1.8s ease-in-out infinite}
.coop-call-icon svg{width:28px;height:28px}
.coop-call-text{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
.coop-call-text strong{font-size:17px;line-height:1.7;color:#f5d98b}
.coop-call-text small{font-size:12.5px;line-height:1.9;color:#e8f0f7}
.coop-call-cta{flex:0 0 auto;background:#fff;color:#013765;font-weight:900;font-size:13px;border-radius:999px;padding:8px 16px;white-space:nowrap}
@keyframes coopPulse{0%,100%{box-shadow:0 0 0 0 rgba(218,165,33,.55)}50%{box-shadow:0 0 0 12px rgba(218,165,33,0)}}
@media(max-width:600px){.coop-call{width:calc(100% - 24px);gap:10px;padding:10px 12px;margin-top:10px}.coop-call-icon{width:44px;height:44px}.coop-call-icon svg{width:24px;height:24px}.coop-call-text strong{font-size:14.5px}.coop-call-text small{font-size:11.5px}.coop-call-cta{font-size:11.5px;padding:7px 11px}}
@media(prefers-reduced-motion:reduce){.coop-call-icon{animation:none}}

/* قاب موبایل سایت عمومی: بدون سرریز افقی و لرزش صفحه */
html,body{width:100%;max-width:100%;overflow-x:clip}
body{position:relative}
img,video,iframe,canvas,svg,table,pre{max-width:100%}
pre{overflow-wrap:anywhere;white-space:pre-wrap}
:where(.news-grid,.department-grid,.most-viewed-grid,.slider-track)>*{min-width:0;max-width:100%}
@media(max-width:640px){
 .brand{min-width:0}
 .masthead-inner{flex-wrap:wrap;gap:10px}
 .masthead-note{max-width:100%}
 input,select,textarea{font-size:16px}
 .wrap{width:calc(100% - 24px)}
}
</style>
${ld}
</head>
<body>
<div class="utility"><div class="wrap"><span>رسانه‌ای برای حقوق ملت و جامعه</span><span>فصل سوم قانون اساسی؛ حقوق ملت <a href="/chapter-three">بیشتر بخوانید</a></span></div></div>
<header class="masthead"><div class="wrap masthead-inner"><a class="brand" href="/" data-home-link aria-label="فصل سوم، صفحه اصلی"><img class="brandmark" src="/advocate-scales.png" alt="ترازوی عدالت و کتاب — فصل سوم" width="52" height="52"><span class="brand-text"><strong class="brandname">فصل سوم</strong><small>پایگاه خبری حقوق ملت</small></span></a><span class="brand-text-en" dir="ltr"><strong>Third Chapter News Agency</strong><small>Voicing Civil Rights, Tracking Social Issues</small></span><form class="site-search" action="/" method="get" role="search"><input name="q" type="search" placeholder="جست‌وجو در خبرها" aria-label="جست‌وجو در خبرها"><button type="submit">جست‌وجو</button></form></div></header>
<a class="coop-call" href="/cooperation#form" aria-label="فراخوان همکاری با پایگاه خبری فصل سوم؛ فرم همکاری را پر کنید"><span class="coop-call-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/></svg></span><span class="coop-call-text"><strong>فراخوان همکاری با پایگاه خبری «فصل سوم»</strong><small>وکلای جوان و کارآموزان وکالت؛ به خانواده رسانه‌ای نهاد وکالت بپیوندید</small></span><span class="coop-call-cta">فرم همکاری ←</span></a>
<div class="breaking"><div class="wrap breaking-inner"><span class="breaking-label">${esc(breaking.label || "آخرین خبرها")}</span><span class="breaking-text">${esc(breaking.text || "حقوق ملت، قانون اساسی، عدالت و مسائل روز جامعه؛ با تکیه بر سند، روایت و راستی‌آزمایی")}</span></div></div>
${featuredSlides}
${body}
<footer id="about"><div class="wrap"><div class="footer-grid"><div><div class="footer-brand">فصل سوم</div><p>«فصل سوم» پایگاه خبری وابسته به اتحادیه سراسری کانون‌های وکلای دادگستری ایران است که با الهام از فصل سوم قانون اساسی، به پوشش اخبار و موضوعات مرتبط با حقوق ملت می‌پردازد.</p><p>دامنه دیگر فصل سوم: <a href="https://fasl3.ir" dir="ltr">fasl3.ir</a></p></div></div><p class="footer-social"><a href="https://t.me/+d8bjXpM3ams1YTFk" target="_blank" rel="noopener" aria-label="تلگرام فصل سوم"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.6 19 19.3c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6L18.5 7c.4-.3-.1-.5-.6-.2L7.6 13.3 3.2 11.9c-1-.3-1-1 .2-1.4l17.3-6.7c.8-.3 1.5.2 1.2.8z"/></svg><span>تلگرام</span></a><a href="https://www.instagram.com/faslsevom" target="_blank" rel="noopener" aria-label="اینستاگرام فصل سوم"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg><span>اینستاگرام</span></a><a href="https://whatsapp.com/channel/0029Vb9cKlpHrDZo2TfYxY09" target="_blank" rel="noopener" aria-label="کانال واتس‌اپ فصل سوم"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3z"/></svg><span>واتس‌اپ</span></a><a href="https://ble.ir/faslesevom" target="_blank" rel="noopener" aria-label="بله فصل سوم"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3C6.5 3 2 6.9 2 11.7c0 2.7 1.4 5.1 3.7 6.6L5 22l4-2c.9.3 1.9.4 3 .4 5.5 0 10-3.9 10-8.7S17.5 3 12 3zm-3.2 6.2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6.4 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/></svg><span>بله</span></a></p><div class="copyright">© فصل سوم — روایت حقوق ملت، پیگیری مسائل جامعه</div></div></footer>
<button type="button" class="back-to-top" data-back-to-top aria-label="بازگشت به بالای صفحه" title="بازگشت به بالای صفحه"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5"/><path d="m5 12 7-7 7 7"/></svg></button>
<nav class="bottom-nav" aria-label="دسترسی سریع پایین صفحه"><details class="bottom-nav-drop"><summary aria-label="باز کردن فهرست رویدادها"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg><small>رویدادها</small></summary><div class="bottom-nav-panel"><p class="bottom-nav-panel-title">رویدادها</p><a href="/desk/rights">حقوق شهروندی</a><a href="/desk/society">حقوق و جامعه</a><a href="/desk/education-public">آموزش حقوقی</a><a href="/desk/economy">حقوق کسب‌وکار و اقتصاد</a><a href="/desk/multimedia">چندرسانه‌ای</a><a href="/desk/world">بین‌الملل</a><a href="/articles">مقالات</a></div></details><a href="/popular"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg><small>پربازدیدها</small></a><a href="/" aria-label="خانه" data-home-link><span class="bottom-home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg></span><small>خانه</small></a><a href="/desk/daily-report" aria-label="گزارش روز"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 22h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0V9"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8z"/></svg><small>گزارش روز</small></a><details class="bottom-nav-drop"><summary aria-label="بیشتر"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg><small>بیشتر</small></summary><div class="bottom-nav-panel"><p class="bottom-nav-panel-title">بیشتر</p><a href="/about">درباره فصل سوم</a><a href="/chapter-three">فصل سوم قانون اساسی</a><p class="bottom-nav-panel-title">شبکه‌های اجتماعی</p><a href="https://t.me/+d8bjXpM3ams1YTFk" target="_blank" rel="noopener">تلگرام</a><a href="https://www.instagram.com/faslsevom" target="_blank" rel="noopener">اینستاگرام</a><a href="https://whatsapp.com/channel/0029Vb9cKlpHrDZo2TfYxY09" target="_blank" rel="noopener">کانال واتس‌اپ</a><a href="https://ble.ir/faslesevom" target="_blank" rel="noopener">بله</a></div></details></nav>
<script>(function(){if("scrollRestoration" in history)history.scrollRestoration="manual";function topNow(){window.scrollTo({top:0,left:0,behavior:"instant"});document.documentElement.scrollTop=0;document.body.scrollTop=0}var params=new URLSearchParams(location.search);if(location.pathname==="/"&&(params.has("home")||location.hash==="#top")){topNow();requestAnimationFrame(topNow);addEventListener("load",topNow);addEventListener("pageshow",topNow);setTimeout(function(){topNow();history.replaceState(null,"","/")},50)}document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-home-link]");if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button>0)return;e.preventDefault();if(location.pathname==="/"&&!location.search){history.replaceState(null,"","/");topNow();requestAnimationFrame(topNow)}else{location.assign("/?home="+Date.now()+"#top")}});var bt=document.querySelector("[data-back-to-top]");if(bt){var toggleTop=function(){bt.classList.toggle("is-visible",window.scrollY>600)};toggleTop();addEventListener("scroll",toggleTop,{passive:true});bt.addEventListener("click",function(){var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;window.scrollTo({top:0,left:0,behavior:reduced?"auto":"smooth"})})}var d=[].slice.call(document.querySelectorAll(".bottom-nav-drop"));d.forEach(function(x){x.addEventListener("toggle",function(){if(x.open){d.forEach(function(o){if(o!==x&&o.open)o.open=false})}})})})();</script>
</body></html>`;
};


const itemDeskLabel = (a, fallback = "گزارش") => a?.content_type === "article" ? "مقالات" : a?.production_format === "analytical_report" ? "گزارش تحلیلی فصل سوم" : (a?.desk_title || fallback);

const renderFeaturedSlider = (items = [], label = "خبرهای تازه") => {
  const slides = items.slice(0, 8);
  const content = slides.length ? slides.map((a,i)=>`<article class="featured-slide${i===0?" active":""}" data-featured-slide aria-hidden="${i===0?"false":"true"}">${a.image_url ? `<img src="${escUrl(thumbImageUrl(a.image_url))}"${coverSrcset(a.image_url)} sizes="(max-width: 700px) 50vw, 1200px" alt="${esc(a.image_alt || a.title)}" width="1280" height="720" decoding="async" ${i===0?'fetchpriority="high"':'loading="lazy"'}>` : ""}<div class="featured-copy"><span class="kicker">${esc(itemDeskLabel(a, label))}</span><h2><a href="${a.content_type==="article"?"/articles/":"/news/"}${encodeURIComponent(a.slug)}">${esc(a.title)}</a></h2>${a.lead?`<p>${esc(clip(a.lead,230))}</p>`:""}</div></article>`).join("") : `<div class="featured-slide active" data-featured-slide aria-hidden="false"><div class="featured-copy"><span class="kicker">${esc(label)}</span><h2>هنوز خبری برای نمایش در این بخش منتشر نشده است.</h2></div></div>`;
  return `<section class="featured-slider wrap" aria-label="${esc(label)}"><div class="featured-shell" data-featured-slider>${content}<div class="featured-controls"><button type="button" data-featured-prev aria-label="خبر قبلی">‹</button><button type="button" data-featured-next aria-label="خبر بعدی">›</button><span class="featured-count">${esc(label)}</span></div></div></section><script>(function(){var root=document.querySelector("[data-featured-slider]");if(!root)return;var slides=[].slice.call(root.querySelectorAll("[data-featured-slide]")),index=0,timer=null,delay=6000;if(slides.length<2){var p=root.querySelector("[data-featured-prev]"),n=root.querySelector("[data-featured-next]");if(p)p.hidden=true;if(n)n.hidden=true;return}function show(n){index=(n+slides.length)%slides.length;slides.forEach(function(s,i){s.classList.toggle("active",i===index);s.setAttribute("aria-hidden",i===index?"false":"true")})}function stop(){if(timer){clearInterval(timer);timer=null}}function start(){stop();if(!document.hidden)timer=setInterval(function(){show(index+1)},delay)}root.querySelector("[data-featured-prev]").addEventListener("click",function(){show(index-1);start()});root.querySelector("[data-featured-next]").addEventListener("click",function(){show(index+1);start()});document.addEventListener("visibilitychange",function(){document.hidden?stop():start()});start()})();</script>`;
};

const storyCard = (a, i, featured = false) => { const lead = normalizeLead(a.lead || "", a.body || ""); const score = Number(a.importance_score); const importanceBadge = Number.isFinite(score) && score >= 92 ? `<span class="tag tag-hot">اهمیت بالا</span>` : Number.isFinite(score) && score >= 85 ? `<span class="tag tag-important">مهم</span>` : ""; const views = Number(a.view_count) > 0 ? `<span> · ${faNum(a.view_count)} بازدید</span>` : ""; return `<article class="story ${featured ? "feature" : ""}">${a.image_url ? `<a class="story-image" href="/news/${encodeURIComponent(a.slug)}"><img src="${escUrl(thumbImageUrl(a.image_url))}" alt="${esc(a.image_alt || a.title)}" width="1280" height="720" loading="lazy" decoding="async"></a>` : ""}<span class="tag">${esc(itemDeskLabel(a))}</span>${importanceBadge}<h3><a href="/news/${encodeURIComponent(a.slug)}">${esc(a.title)}</a></h3>${lead ? `<p>${esc(clip(lead, featured ? 260 : 170))}</p>` : ""}<div class="meta">${esc(dateFa(a.published_at))}${views}</div></article>`; };
const popularItem = (a, i) => `<a class="popular-item" href="/news/${encodeURIComponent(a.slug)}">${a.image_url ? `<img class="popular-thumb" src="${escUrl(smallThumbImageUrl(a.image_url))}" alt="${esc(a.image_alt || a.title)}" width="72" height="54" loading="lazy">` : ""}<span class="popular-body"><span class="popular-meta">${faNum(i + 1)} · ${esc(itemDeskLabel(a))} · ${faNum(a.view_count)} بازدید</span><strong>${esc(a.title)}</strong></span></a>`;

const essayCard = (a) => { const lead = normalizeLead(a.lead || "", a.body || ""); return `<article class="story">${a.image_url ? `<a class="story-image" href="/articles/${encodeURIComponent(a.slug)}"><img src="${escUrl(thumbImageUrl(a.image_url))}" alt="${esc(a.image_alt || a.title)}" width="1280" height="720" loading="lazy" decoding="async"></a>` : ""}<span class="tag">مقالات</span><h3><a href="/articles/${encodeURIComponent(a.slug)}">${esc(a.title)}</a></h3>${lead ? `<p>${esc(clip(lead, 170))}</p>` : ""}<div class="meta">${a.author_name ? esc(a.author_name) + (a.author_title ? "، " + esc(a.author_title) : "") + " · " : ""}${esc(dateFa(a.published_at))}</div></article>`; };

export async function renderArticles(request, env) {
  const url = new URL(request.url);
  let essays = [];
  try {
    const rows = await env.DB.prepare("SELECT a.id,a.title,a.slug,a.lead,substr(a.body,1,600) AS body,a.image_url,a.image_alt,a.published_at,a.author_name,a.author_title,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.status='published' AND a.content_type='article' ORDER BY a.published_at DESC,a.id DESC LIMIT 48").all();
    essays = rows.results || [];
  } catch (e) { console.error("Articles page D1 read failed", e); }
  const canonical = url.origin + "/articles";
  const body = `<main class="wrap"><nav class="article-topline"><a class="back" href="/" data-home-link>← بازگشت به صفحه اصلی</a></nav><section class="archive-head"><span class="kicker">مقالات فصل سوم</span><h1>مقالات</h1><p>یادداشت‌ها و مقاله‌های تحلیلی حقوقی؛ جدا از جریان خبرهای روزانه.</p></section><section class="section"><div class="section-title"><h2>تازه‌ترین مقالات</h2><span>${faNum(essays.length)} مقاله</span></div>${essays.length ? `<div class="news-grid">${essays.map((a) => essayCard(a)).join("")}</div>` : '<div class="empty">هنوز مقاله‌ای منتشر نشده است.</div>'}</section></main>`;
  return new Response(pageShell("مقالات | فصل سوم", "مقالات و یادداشت‌های تحلیلی حقوقی فصل سوم.", body, canonical, { "@context":"https://schema.org", "@type":"CollectionPage", name:"مقالات", url:canonical }, { label: "مقالات", text: essays.slice(0,4).map(a => a.title).join("　|　") }), { headers:{ "content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=0, must-revalidate", "x-content-type-options":"nosniff" } });
}

export async function renderHome(request, env) {
  const url = new URL(request.url);
  const canonical = url.origin + "/";
  const searchQuery = clip(url.searchParams.get("q") || "", 100).replace(/[%_]/g, " ").trim();
  const searchLike = "%" + searchQuery + "%";
  let articles = [], desks = [], popular = [], essays = [], featured = [], unavailable = false;
  try {
    if (!env.DB) throw new Error("D1 binding unavailable");
    const [a, d, p, f, er] = await Promise.all([
      env.DB.prepare("SELECT a.id,a.title,a.slug,a.lead,a.seo_title,a.image_url,a.image_alt,a.published_at,a.importance_score,a.production_format,d.title AS desk_title,COALESCE(v.view_count,0) AS view_count FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 LEFT JOIN article_views v ON v.article_id=a.id WHERE a.status='published' AND COALESCE(a.content_type,'news')='news' AND (?='' OR a.title LIKE ? OR a.lead LIKE ? OR a.body LIKE ?) ORDER BY a.published_at DESC,a.id DESC LIMIT 12").bind(searchQuery,searchLike,searchLike,searchLike).all(),
      env.DB.prepare("SELECT d.code,d.title,d.description,(SELECT COUNT(*) FROM articles a WHERE a.desk_id=d.id AND a.status='published' AND COALESCE(a.content_type,'news')='news') AS article_count,(SELECT a.title FROM articles a WHERE a.desk_id=d.id AND a.status='published' AND COALESCE(a.content_type,'news')='news' ORDER BY a.published_at DESC,a.id DESC LIMIT 1) AS latest_title,(SELECT a.slug FROM articles a WHERE a.desk_id=d.id AND a.status='published' AND COALESCE(a.content_type,'news')='news' ORDER BY a.published_at DESC,a.id DESC LIMIT 1) AS latest_slug,(SELECT a.published_at FROM articles a WHERE a.desk_id=d.id AND a.status='published' AND COALESCE(a.content_type,'news')='news' ORDER BY a.published_at DESC,a.id DESC LIMIT 1) AS latest_published_at FROM desks d WHERE d.is_active=1 AND d.code IN ('rights','society','education-public','economy','multimedia','world','daily-report','other') ORDER BY CASE d.code WHEN 'rights' THEN 1 WHEN 'society' THEN 2 WHEN 'education-public' THEN 3 WHEN 'economy' THEN 4 WHEN 'multimedia' THEN 5 WHEN 'world' THEN 6 WHEN 'daily-report' THEN 7 WHEN 'other' THEN 8 ELSE 9 END").all(),env.DB.prepare("SELECT a.title,a.slug,a.image_url,a.image_alt,a.published_at,a.production_format,d.title AS desk_title,v.view_count FROM article_views v JOIN articles a ON a.id=v.article_id LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.status='published' AND COALESCE(a.content_type,'news')='news' ORDER BY v.view_count DESC,v.last_viewed_at DESC LIMIT 16").all(),
      env.DB.prepare("SELECT id,title,slug,lead,image_url,image_alt,published_at,production_format,desk_title FROM (SELECT a.id,a.title,a.slug,a.lead,a.image_url,a.image_alt,a.published_at,a.production_format,d.title AS desk_title,ROW_NUMBER() OVER (PARTITION BY a.desk_id ORDER BY a.published_at DESC,a.id DESC) AS desk_rank FROM articles a JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.status='published' AND COALESCE(a.content_type,'news')='news' AND d.code IN ('rights','society','education-public','economy','multimedia','world','daily-report','other')) WHERE desk_rank<=2 ORDER BY published_at DESC,id DESC").all(),
      env.DB.prepare("SELECT a.id,a.title,a.slug,a.lead,substr(a.body,1,600) AS body,a.image_url,a.image_alt,a.published_at,a.author_name,a.author_title,d.title AS desk_title,(SELECT COUNT(*) FROM articles x WHERE x.status='published' AND x.content_type='article') AS total_count FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.status='published' AND a.content_type='article' ORDER BY a.published_at DESC,a.id DESC LIMIT 4").all()
    ]);
    articles = a.results || [];
    desks = d.results || [];
    popular = p.results || [];
    featured = f.results || [];
    essays = er.results || [];
  } catch (e) {
    console.error("Homepage D1 read failed", e);
    unavailable = true;
  }
  const description = "فصل سوم؛ رسانه‌ای برای پیگیری حقوق ملت، فصل سوم قانون اساسی، عدالت و مسائل جامعه.";
  const essaySlides = essays.slice(0, 2).map((a) => ({ ...a, content_type: "article", desk_title: "مقالات" }));
  const seenSlide = new Set(); const featuredAll = [...featured, ...essaySlides].filter((a) => { const k = a.id || a.slug; if (seenSlide.has(k)) return false; seenSlide.add(k); return true; }).sort((x, y) => String(y.published_at || "").localeCompare(String(x.published_at || "")) || Number(y.id || 0) - Number(x.id || 0));
  const featuredSlides = renderFeaturedSlider(featuredAll, "تازه‌ترین خبرهای فصل سوم");
  const lead = articles[0];
  const side = articles.slice(1, 5);
  const rest = articles;
  const leadPanel = lead ? `<a class="lead-panel${lead.image_url ? " has-image" : ""}" href="/news/${encodeURIComponent(lead.slug)}">${lead.image_url ? `<img class="lead-image" src="${escUrl(thumbImageUrl(lead.image_url))}"${coverSrcset(lead.image_url)} sizes="(max-width: 700px) 50vw, 850px" alt="${esc(lead.image_alt || lead.title)}" width="1280" height="720" loading="eager">` : ""}<span class="kicker">${esc(itemDeskLabel(lead, "خبر ویژه"))}</span><h1>${esc(lead.title)}</h1>${lead.lead ? `<p>${esc(clip(lead.lead, 260))}</p>` : ""}<span class="lead-meta">${esc(dateFa(lead.published_at))}　·　مطالعه گزارش</span></a>` : `<div class="lead-panel"><span class="kicker">فصل سوم؛ حقوق ملت</span><h1>روایت حقوق ملت؛ پیگیری آنچه بر زندگی مردم اثر می‌گذارد</h1><p>خبر، تحلیل و گزارش‌های مستند درباره قانون اساسی، عدالت و مسائل جامعه.</p></div>`;
  const sideCards = side.map(a => `<article class="side-item${a.image_url ? " has-image" : ""}">${a.image_url ? `<a class="side-thumb" href="/news/${encodeURIComponent(a.slug)}"><img src="${escUrl(smallThumbImageUrl(a.image_url))}" alt="${esc(a.image_alt || a.title)}" width="104" height="78" loading="lazy" decoding="async"></a>` : ""}<div><span class="tag">${esc(itemDeskLabel(a))}</span><h3><a href="/news/${encodeURIComponent(a.slug)}">${esc(a.title)}</a></h3><time>${esc(dateFa(a.published_at))}</time></div></article>`).join("");
  // «سایر اخبار» همیشه در بخش‌های خبری دیده می‌شود، حتی پیش از نخستین خبرش؛
  // بقیه بخش‌های خالی تا انتشار نخست پنهان می‌مانند.
  const deskCardList = desks.filter((d) => Number(d.article_count) > 0 || d.code === "other").map((d) => `<div class="desk-card"><span class="desk-no" title="${faNum(d.article_count)} خبر">${faNum(d.article_count)}</span><div class="desk-card-body"><a class="desk-card-title" href="/desk/${encodeURIComponent(d.code)}"><strong>${esc(d.code === "other" ? "سایر اخبار" : d.title)}</strong></a>${d.latest_slug ? `<a class="desk-latest" href="/news/${encodeURIComponent(d.latest_slug)}">${esc(d.latest_title || "")}</a><time class="desk-latest-date">${esc(dateFa(d.latest_published_at))}</time>` : `<span class="desk-latest">هنوز خبری در این بخش منتشر نشده است.</span>`}</div></div>`);
  // باکس «مقالات» هم‌قالب باکس‌های بخش‌های خبری: شمار، تازه‌ترین مقاله و تاریخش، پیوند به /articles؛
  // پیش از «سایر اخبار» می‌نشیند تا شبکه ردیف کامل داشته باشد.
  const latestEssay = essays[0];
  const essayCount = latestEssay ? Number(latestEssay.total_count || essays.length) : 0;
  const articlesDeskCard = `<div class="desk-card"><span class="desk-no" title="${faNum(essayCount)} مقاله">${faNum(essayCount)}</span><div class="desk-card-body"><a class="desk-card-title" href="/articles"><strong>مقالات</strong></a>${latestEssay ? `<a class="desk-latest" href="/articles/${encodeURIComponent(latestEssay.slug)}">${esc(latestEssay.title || "")}</a><time class="desk-latest-date">${esc(dateFa(latestEssay.published_at))}</time>` : `<span class="desk-latest">هنوز مقاله‌ای منتشر نشده است.</span>`}</div></div>`;
  const otherIdx = desks.filter((d) => Number(d.article_count) > 0 || d.code === "other").findIndex((d) => d.code === "other");
  if (otherIdx >= 0) deskCardList.splice(otherIdx, 0, articlesDeskCard); else deskCardList.push(articlesDeskCard);
  const deskCards = deskCardList.join("");

  const body = `<main>
<details class="section wrap home-sec" id="latest" open><summary class="section-title"><h2>${searchQuery ? "نتایج جست‌وجو" : "تازه‌ترین خبرها و گزارش‌ها"}</h2><span class="sec-chev" aria-hidden="true">⌄</span></summary>${rest.length ? `<div class="news-grid">${rest.map((a, i) => storyCard(a, i)).join("")}</div>` : `<div class="empty">${unavailable ? "در حال حاضر دریافت مطالب ممکن نیست. لطفاً کمی بعد دوباره مراجعه کنید." : articles.length ? "خبر تازه‌تری برای نمایش وجود ندارد." : "هنوز مطلبی برای انتشار ثبت نشده است. مطالب پس از تأیید تحریریه در این بخش نمایش داده می‌شوند."}</div>`}</details>
<details class="section wrap home-sec home-articles" id="articles" open><summary class="section-title"><h2>تازه‌ترین مقالات</h2><span class="sec-chev" aria-hidden="true">⌄</span></summary>${essays.length ? `<div class="news-grid">${essays.map((a) => essayCard(a)).join("")}</div>` : `<div class="empty">هنوز مقاله‌ای منتشر نشده است.</div>`}</details>
<details class="section wrap home-sec" id="popular" open><summary class="section-title"><h2>پربازدیدترین گزارش‌ها</h2><span class="sec-chev" aria-hidden="true">⌄</span></summary>${popular.length ? `<div class="popular-list">${popular.map((a,i)=>popularItem(a,i)).join("")}</div>` : `<div class="empty">با ثبت بازدید خبرها، این بخش فعال می‌شود.</div>`}</details>
 <details class="section wrap home-sec" id="desks" open><summary class="section-title"><h2>بخش‌های خبری فصل سوم</h2><span class="sec-chev" aria-hidden="true">⌄</span></summary>${deskCards ? `<div class="desks">${deskCards}</div>` : `<div class="empty">بخش‌های خبری در دسترس نیستند.</div>`}</details>
<section class="wrap"><div class="mission"><div><strong>چرا فصل سوم؟</strong><p>تمرکز بر حقوق ملت و فصل سوم قانون اساسی؛ از خبر و گزارش تا تحلیل و راستی‌آزمایی.</p></div><span class="mission-mark">حقوق ملت</span></div></section></main>`;
  const schema = { "@context": "https://schema.org", "@type": "NewsMediaOrganization", name: "فصل سوم", url: canonical, description, logo: { "@type": "ImageObject", url: url.origin + "/icon-512.png?v=3" }, sameAs: ["https://t.me/+d8bjXpM3ams1YTFk", "https://www.instagram.com/faslsevom", "https://whatsapp.com/channel/0029Vb9cKlpHrDZo2TfYxY09", "https://ble.ir/faslesevom"] };
  return new Response(pageShell("فصل سوم | رسانه حقوق ملت و جامعه", description, body, canonical, schema, { label: searchQuery ? "جست‌وجو" : "آخرین خبرها", text: searchQuery ? "نتایج جست‌وجو برای: " + searchQuery : articles.slice(0,4).map(a => a.title).join("　|　") }, featuredSlides, true), {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" }
  });
}

export async function renderArticle(request, env, slug, contentType = "news", ctx = null) {
  const url = new URL(request.url);
  let article = null;
  try {
    article = await env.DB.prepare("SELECT a.id,a.desk_id,a.title,a.slug,a.lead,a.seo_title,a.meta_description,a.body,a.image_url,a.image_alt,a.image_credit,a.image_license,a.image_source_url,a.video_url,a.video_mime,a.video_caption,a.published_at,a.updated_at,a.author_name,a.author_title,a.references_text,a.content_type,a.kicker,a.production_format,d.code AS desk_code,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.slug=? AND a.status='published' AND COALESCE(a.content_type,'news')=? LIMIT 1").bind(slug, contentType).first();
  } catch (e) { console.error("Article D1 read failed", e); }
  if (!article) return new Response("مطلب موردنظر پیدا نشد.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" } });
  const canonical = url.origin + (contentType === "article" ? "/articles/" : "/news/") + encodeURIComponent(article.slug);
  // اشتراک‌گذاری و کپی پیوند با لینک کوتاه /n/<code> انجام می‌شود؛
  // نشانی اصلی و canonical برای سئو دست‌نخورده می‌ماند.
  const slugsPromise = publishedSlugs(env);
  // ثبت بازدید نوشتن در D1 است و نباید نمایش خبر را معطل کند.
  if (request.method !== "HEAD") {
    const writeView = env.DB.prepare("INSERT INTO article_views (article_id,view_count,last_viewed_at) VALUES (?,1,?) ON CONFLICT(article_id) DO UPDATE SET view_count=view_count+1,last_viewed_at=excluded.last_viewed_at").bind(article.id,new Date().toISOString()).run().catch((e) => console.error("Article view tracking failed",e));
    if (ctx?.waitUntil) ctx.waitUntil(writeView); else await writeView;
  }
  // منابع، پیوست‌ها، مطالب مرتبط و شمار بازدید موازی خوانده می‌شوند.
  const [vc, sourceRows, attResult, rr, allSlugs] = await Promise.all([
    env.DB.prepare("SELECT view_count FROM article_views WHERE article_id=?").bind(article.id).first().catch(() => null),
    env.DB.prepare("SELECT s.title,s.url FROM article_sources x JOIN sources s ON s.id=x.source_id WHERE x.article_id=? ORDER BY s.title").bind(article.id).all().catch((e) => { console.error("Article sources read failed", e); return null; }),
    env.DB.prepare("SELECT id,file_name,byte_size FROM article_attachments WHERE article_id=? ORDER BY created_at").bind(article.id).all().catch(() => null),
    env.DB.prepare("SELECT title,slug,image_url,image_alt,published_at,content_type FROM articles WHERE status='published' AND id<>? AND desk_id IS ? ORDER BY published_at DESC LIMIT 4").bind(article.id, article.desk_id).all().catch(() => null),
    slugsPromise
  ]);
  const shareUrl = shortUrl(article.slug, allSlugs, url.origin);
  const viewCount = Number(vc?.view_count || 0);
  let articleSources = sourceRows?.results || [];
  const rawEventDate = eventDateFrom(article.lead + " " + article.body);
  const lead = normalizeLead(article.lead, article.body);
  const bodySourceText = String(article.body || "");
  const sourceMeta = bodySourceText.match(/منبع اصلی\s*[:：]\s*([^<\n]{2,180})/i);
  const sourceParagraph = (bodySourceText.match(/<p\b[^>]*>((?:(?!<\/p>)[\s\S])*?https:\/\/[^<]+)<\/p>/i) || [,""])[1];
  const sourceUrl = (sourceParagraph.match(/https:\/\/[^\s<"']+/i) || bodySourceText.match(/نشانی منبع\s*[:：]\s*(https:\/\/[^\s<]+)/i) || [,""])[1];
  if (!articleSources.length && sourceUrl) {
    const sourceText = sourceParagraph.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const sourceTitle = (sourceText.match(/^(.{2,100}?)(?:،|,|\s+بازنشر\s+در|\s+https?:)/i) || [,"منبع خبر"])[1].trim();
    articleSources.push({title:sourceMeta?.[1] || sourceTitle,url:sourceUrl});
  }
  const sourceNameFor = (source) => {
    const href = /^https:\/\//i.test(String(source.url || "")) ? String(source.url) : "";
    let host = ""; try { host = new URL(href).hostname.toLowerCase().replace(/^www\./, ""); } catch {}
    const known = [
      [/mehrnews\.com$/, "خبرگزاری مهر"], [/irna\.ir$/, "خبرگزاری جمهوری اسلامی"], [/isna\.ir$/, "خبرگزاری ایسنا"],
      [/tasnimnews\.com$/, "خبرگزاری تسنیم"], [/farsnews\.ir$/, "خبرگزاری فارس"], [/ilna\.ir$/, "خبرگزاری ایلنا"],
      [/yjc\.ir$/, "باشگاه خبرنگاران جوان"], [/iribnews\.ir$/, "خبرگزاری صداوسیما"], [/mizanonline\.ir$/, "خبرگزاری میزان"],
      [/khabaronline\.ir$/, "خبرآنلاین"], [/hamshahrionline\.ir$/, "همشهری آنلاین"]
    ];
    const match = known.find(([pattern]) => pattern.test(host));
    if (match) return match[1];
    return String(source.title || host || "منبع خبر").replace(/\s*(?:،|,).*$|\s+به نقل از.*$/u, "").trim();
  };
  const sourceLinks = articleSources.map(source => {
    const href = /^https:\/\//i.test(String(source.url || "")) ? String(source.url) : "";
    return href ? `<a href="${escUrl(href)}" target="_blank" rel="nofollow noopener">${esc(sourceNameFor(source))}</a>` : "";
  }).filter(Boolean);
  const sourcesHtml = sourceLinks.length
    ? `<div class="article-sources"><strong>منابع:</strong><ul>${sourceLinks.map((l) => `<li>${l}</li>`).join("")}</ul></div>`
    : "";
  const cleanBody = dedupeLeadFromBodyHtml(cooperationFormIconHtml(cleanArticleHtml(article.body, article.production_format)), lead);
  const attRows = attResult?.results || [];
  const referencesHtml = renderReferencesHtml(article.references_text, attRows.map((a) => ({
    file_name: a.file_name,
    href: "/api/articles/" + encodeURIComponent(article.id) + "/attachments/" + encodeURIComponent(a.id) + "/download"
  })));
  const plainBody = articlePlainText(article.body);
  const description = (article.meta_description || "").trim() || clip(lead || plainBody, 180);
  const eventHtml = rawEventDate ? `<span class="event-date">تاریخ رویداد: ${esc(rawEventDate)}</span>` : "";
  // پیوندهای بالای مطلب به دستور شهرام برداشته شد؛ بازگشت به صفحه اصلی در پایان مطلب است.
  // نام بخش برای نشان قالب اینستاگرام در data-desk-title می‌ماند.
  const related = rr?.results || [];
  const relatedHtml = related.length ? `<section class="related-articles"><h2>مطالب مرتبط</h2><div class="news-grid">${related.map((r) => `<article class="story">${r.image_url ? `<a class="story-image" href="${r.content_type === "article" ? "/articles/" : "/news/"}${encodeURIComponent(r.slug)}"><img src="${escUrl(thumbImageUrl(r.image_url))}" alt="${esc(r.image_alt || r.title)}" width="1280" height="720" loading="lazy" decoding="async"></a>` : ""}<h3><a href="${r.content_type === "article" ? "/articles/" : "/news/"}${encodeURIComponent(r.slug)}">${esc(r.title)}</a></h3><div class="meta">${esc(dateFa(r.published_at))}</div></article>`).join("")}</div></section>` : "";
  const isReport = article.production_format === "analytical_report";
  const reportKickerSuffix = String(article.kicker || "").split("|").map((s) => s.trim()).filter((s) => s && s !== "گزارش تحلیلی فصل سوم" && s !== "گزارش تحلیلی").filter((s, i, a) => a.indexOf(s) === i).join(" | ");
  // برچسب نوع گزارش و روتیتر دو جزء مستقل‌اند؛ ترتیب نمایش در صفحه:
  // نوع گزارش، روتیتر، تیتر اصلی و سپس نام نویسنده.
  const reportTypeHtml = isReport ? '<span class="kicker report-type">گزارش تحلیلی فصل سوم</span>' : "";
  const reportRotiitrHtml = isReport
    ? (reportKickerSuffix ? `<p class="report-rotiitr">${esc(reportKickerSuffix)}</p>` : "")
    : "";
  const kickerHtml = isReport ? "" : article.kicker
    ? `<span class="kicker report-kicker">${esc(article.kicker)}</span>`
    : contentType === "article" ? '<span class="kicker">مقالات</span>' : "";
  const rawAuthorName = String(article.author_name || "").trim().replace(/^تحرریه فصل سوم$/, "تحریریه فصل سوم");
  // گزارش تحلیلی بی‌نویسنده فیلد نویسنده ندارد؛ فقط روتیتر «گزارش تحلیلی فصل سوم» کافی است.
  const authorName = isReport && rawAuthorName === "تحریریه فصل سوم" ? "" : rawAuthorName;
  const authorTitle = authorName ? article.author_title : "";
  const authorByline = (authorName || authorTitle)
    ? `<p class="byline${isReport ? " report-byline" : ""}">نویسنده: ${esc([authorName, authorTitle].filter(Boolean).join("، "))}</p>` : "";
  const reportBylineHtml = isReport ? authorByline : "";
  const body = `<main class="wrap"><article class="article${isReport ? " analytical-report" : ""}" data-desk-title="${esc(article.desk_title || (contentType === "article" ? "مقالات" : ""))}">${isReport ? reportTypeHtml + reportRotiitrHtml : kickerHtml}<h1>${esc(article.title)}</h1>${reportBylineHtml}<div class="meta"><span>انتشار: ${esc(dateFa(article.published_at))}</span><span>بازدید: ${faNum(viewCount)}</span>${eventHtml}</div>${lead ? `<p class="lead${isReport ? " report-lead" : ""}">${esc(lead)}</p>` : ""}${isReport ? "" : authorByline}${articleCoverHtml(article)}${articleVideoHtml(article)}<div class="articlebody">${cleanBody}</div>${referencesHtml}<div class="article-actions"><button type="button" class="share-article" data-title="${esc(article.title)}" data-url="${escUrl(shareUrl)}">اشتراک‌گذاری مطلب</button><button type="button" class="copy-article-link" data-url="${escUrl(shareUrl)}">کپی پیوند مطلب</button></div>${sourcesHtml}<nav class="article-home-return" aria-label="بازگشت"><a href="/" data-home-link><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg><span>بازگشت به صفحه اصلی</span></a></nav></article>${relatedHtml}<script>(function(){var s=document.querySelector(".share-article"),c=document.querySelector(".copy-article-link");if(s)s.addEventListener("click",async function(){var data={title:s.dataset.title,url:s.dataset.url||location.href};try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.url);s.textContent="پیوند کپی شد";}}catch(e){}});if(c)c.addEventListener("click",async function(){try{await navigator.clipboard.writeText(c.dataset.url||location.href);c.textContent="پیوند کپی شد";}catch(e){c.textContent="کپی پیوند ممکن نشد";}});})();</script></main>`;
  const schema = { "@context": "https://schema.org", "@type": contentType === "article" ? "Article" : "NewsArticle", headline: article.title, datePublished: article.published_at, dateModified: article.updated_at || article.published_at, author: { "@type": authorName ? "Person" : "Organization", name: authorName || "فصل سوم" }, articleBody: clip(plainBody, 5000), description, mainEntityOfPage: canonical, image: shareImagePath(article) ? url.origin + shareImagePath(article) : url.origin + "/og-image.jpg?v=7", publisher: { "@type": "NewsMediaOrganization", name: "فصل سوم", logo: { "@type": "ImageObject", url: url.origin + "/icon-512.png?v=3" }, sameAs: ["https://t.me/+d8bjXpM3ams1YTFk", "https://www.instagram.com/faslsevom", "https://whatsapp.com/channel/0029Vb9cKlpHrDZo2TfYxY09", "https://ble.ir/faslesevom"] } };
  return new Response(pageShell(((article.seo_title || "").trim() || article.title) + " | فصل سوم", description, body, canonical, schema, {}, "", false, shareImagePath(article) || null, article.title), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate", "x-content-type-options": "nosniff" } });
}

export function renderAbout(request) {
  const url = new URL(request.url);
  const canonical = url.origin + "/about";
  const body = `<main class="wrap"><nav class="article-topline"><a class="back" href="/" data-home-link>← بازگشت به صفحه اصلی</a></nav><article class="article"><span class="kicker">درباره فصل سوم</span><h1>فصل سوم؛ رسانه تخصصی حقوق ملت</h1><p class="lead">رسانه‌ای برای شناخت حقوق، فهم رویدادها و آگاهی جامعه</p><div class="articlebody"><p>پایگاه خبری و تحلیلی «فصل سوم» به‌عنوان رسانه خبری وابسته به اتحادیه سراسری کانون‌های وکلای دادگستری ایران و با الهام از فصل سوم قانون اساسی جمهوری اسلامی ایران که به تبیین «حقوق ملت» اختصاص دارد با هدف ایجاد یک پایگاه رسانه‌ای تخصصی، معتبر و هوشمند در حوزه حقوق شهروندی، مسائل اجتماعی، آموزش حقوقی، اقتصاد و حقوق کسب‌وکار و تحولات بین‌المللی پایه‌گذاری شده است.</p><p>در فضای رسانه‌ای امروز، حجم اخبار و اطلاعات به‌صورت مداوم در حال افزایش است؛ اما افزایش کمّی خبرها الزاماً به ارتقای آگاهی عمومی منجر نمی‌شود. بخش قابل توجهی از جریان خبری رایج صرفاً بازتاب‌دهنده سطح بیرونی رویدادهاست و کمتر به پرسش‌های بنیادین مخاطب پاسخ می‌دهد؛ پرسش‌هایی از این دست که یک رویداد دقیقاً چه معنایی دارد، چه تأثیری بر زندگی روزمره مردم می‌گذارد، از منظر حقوقی چه پیامدهایی به همراه دارد، شهروندان در مواجهه با آن از چه حقوق و تکالیفی برخوردارند، چه راهکارهای قانونی و عملی برای پیگیری موضوع وجود دارد و اساساً اطلاعات منتشرشده تا چه اندازه مستند و قابل اعتماد است.</p><p>فصل سوم دقیقاً برای پاسخ‌گویی به همین خلأ شکل گرفته است. مأموریت ما بازنشر ساده خبرهای سایر خبرگزاری‌ها نیست؛ بلکه تلاش می‌کنیم خبر را از یک گزارش خام به آگاهی عمومی، تحلیل حقوقی و شناخت روشن حقوق و مسئولیت‌های اجتماعی تبدیل کنیم.</p><p>در همین راستا، فصل سوم به‌عنوان یک سامانه هوشمند رصد، تحلیل، تولید و انتشار محتوای خبری و حقوقی طراحی شده است. ما با ترکیب فناوری‌های نوین هوش مصنوعی، پایش منابع خبری معتبر و شبکه‌های گزارشگری استانی، نظام چندلایه راستی‌آزمایی و داوری تخصصی تحریریه انسانی، رویدادهای مهم را به‌صورت مستمر شناسایی و در قالب گزارش‌های مستقل، دقیق و دارای ارزش افزوده منتشر می‌کنیم.</p><p>محتوای فصل سوم با رویکردی کاربردی و به زبانی شفاف و قابل فهم برای عموم جامعه، فعالان اقتصادی، مدیران و جامعه حقوقی تولید می‌شود تا پلی استوار میان متن قانون، تحولات واقعی جامعه و نیاز مخاطبان ایجاد کند. چشم‌انداز ما تبدیل شدن به مرجعی قابل اتکا برای فهم عمیق‌تر قانون، ترویج سواد حقوقی و صیانت آگاهانه از حقوق شهروندی است؛ چرا که باور داریم آگاهی حقوقی، نخستین گام برای تحقق عدالت و مسئولیت‌پذیری اجتماعی است.</p></div><div class="article-sources"><strong>شبکه‌های اجتماعی فصل سوم</strong><ul><li><a href="https://faslesevom.ir">وب‌سایت</a></li><li><a href="https://fasl3.ir">دامنه دیگر فصل سوم: fasl3.ir</a></li><li><a href="https://t.me/+d8bjXpM3ams1YTFk" target="_blank" rel="noopener">تلگرام</a></li><li><a href="https://www.instagram.com/faslsevom" target="_blank" rel="noopener">اینستاگرام</a></li><li><a href="https://whatsapp.com/channel/0029Vb9cKlpHrDZo2TfYxY09" target="_blank" rel="noopener">کانال واتس‌اپ</a></li><li><a href="https://ble.ir/faslesevom" target="_blank" rel="noopener">بله</a></li></ul></div></article></main>`;
  return new Response(pageShell("درباره فصل سوم | فصل سوم", "فصل سوم؛ رسانه تخصصی حقوق ملت — رسانه‌ای برای شناخت حقوق، فهم رویدادها و آگاهی جامعه", body, canonical, { "@context":"https://schema.org", "@type":"AboutPage", name:"درباره فصل سوم", url:canonical }, {}), { headers:{ "content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=0, must-revalidate", "x-content-type-options":"nosniff" } });
}

// اصول فصل سوم قانون اساسی (۱۹ تا ۴۲) با متن رسمی و توضیح ساده.
// متن اصول از قانون اساسی جمهوری اسلامی ایران نقل شده است؛ توضیح ساده،
 // برداشت تحریریه از همان متن است و جای متن قانون را نمی‌گیرد.
const CHAPTER_THREE_PRINCIPLES = [
  { n: "۱۹", title: "برابری همه مردم", text: "مردم ایران از هر قوم و قبیله که باشند از حقوق مساوی برخوردارند و رنگ، نژاد، زبان و مانند این‌ها سبب امتیاز نخواهد بود.", plain: "همه مردم ایران، از هر قوم و زبان و نژادی، در برابر قانون برابرند و هیچ‌کس به‌خاطر قوم یا زبانش امتیازی ندارد." },
  { n: "۲۰", title: "برابری زن و مرد در برابر قانون", text: "همه افراد ملت اعم از زن و مرد یکسان در حمایت قانون قرار دارند و از همه حقوق انسانی، سیاسی، اقتصادی، اجتماعی و فرهنگی با رعایت موازین اسلام برخوردارند.", plain: "زن و مرد، هر دو به یک اندازه زیر چتر قانون‌اند و از حقوق انسانی، سیاسی، اقتصادی، اجتماعی و فرهنگی برخوردارند." },
  { n: "۲۱", title: "حقوق زن", text: "دولت موظف است حقوق زن را در تمام جهات با رعایت موازین اسلامی تضمین نماید و امور زیر را انجام دهد:", items: ["ایجاد زمینه‌های مساعد برای رشد شخصیت زن و احیای حقوق مادی و معنوی او.", "حمایت مادران، بالخصوص در دوران بارداری و حضانت فرزند، و حمایت از کودکان بی‌سرپرست.", "ایجاد دادگاه صالح برای حفظ کیان و بقای خانواده.", "ایجاد بیمه خاص بیوگان و زنان سالخورده و بی‌سرپرست.", "اعطای قیمومت فرزندان به مادران شایسته در جهت غبطه آن‌ها در صورت نبودن ولیّ شرعی."], plain: "دولت باید حقوق زن را در همه زمینه‌ها تضمین کند؛ از رشد شخصیت و حمایت از مادران تا دادگاه خانواده و بیمه بیوگان و زنان بی‌سرپرست." },
  { n: "۲۲", title: "مصونیت حیثیت، جان، مال، مسکن و شغل", text: "حیثیت، جان، مال، حقوق، مسکن و شغل اشخاص از تعرض مصون است مگر در مواردی که قانون تجویز کند.", plain: "آبرو، جان، مال، حقوق، خانه و شغل شما محترم است و هیچ‌کس حق ندارد به آن‌ها دست بزند، مگر در مواردی که قانون اجازه داده باشد." },
  { n: "۲۳", title: "منع تفتیش عقاید", text: "تفتیش عقاید ممنوع است و هیچ‌کس را نمی‌توان به صرف داشتن عقیده‌ای مورد تعرض و مواخذه قرار داد.", plain: "هیچ‌کس حق ندارد عقیده شما را بازجویی کند یا به‌خاطر باوری که دارید، شما را آزار دهد." },
  { n: "۲۴", title: "آزادی مطبوعات", text: "نشریات و مطبوعات در بیان مطالب آزادند مگر آن که مخل به مبانی اسلام یا حقوق عمومی باشد. تفصیل آن را قانون معین می‌کند.", plain: "روزنامه‌ها و رسانه‌ها در بیان مطالب آزادند، مگر اینکه به مبانی اسلام یا حقوق عمومی لطمه بزنند." },
  { n: "۲۵", title: "حریم خصوصی نامه‌ها و مکالمات", text: "بازرسی و نرساندن نامه‌ها، ضبط و فاش کردن مکالمات تلفنی، افشای مخابرات تلگرافی و تلکس، سانسور، عدم مخابره و نرساندن آنها، استراق سمع و هر گونه تجسس ممنوع است مگر به حکم قانون.", plain: "نامه، تلفن و پیام‌های شما خصوصی است؛ بازرسی، ضبط، افشا و شنود آن‌ها ممنوع است، مگر به حکم قانون." },
  { n: "۲۶", title: "آزادی احزاب و انجمن‌ها", text: "احزاب، جمعیت‌ها، انجمن‌های سیاسی و صنفی و انجمن‌های اسلامی یا اقلیت‌های دینی شناخته شده آزادند، مشروط به این که اصول استقلال، آزادی، وحدت ملی، موازین اسلامی و اساس جمهوری اسلامی را نقض نکنند. هیچ‌کس را نمی‌توان از شرکت در آن‌ها منع کرد یا به شرکت در یکی از آن‌ها مجبور ساخت.", plain: "حزب، جمعیت و انجمن تشکیل دادن آزاد است، به شرط اینکه استقلال، آزادی، وحدت ملی، موازین اسلامی و اساس جمهوری اسلامی را نقض نکند." },
  { n: "۲۷", title: "آزادی اجتماعات و راهپیمایی‌ها", text: "تشکیل اجتماعات و راهپیمایی‌ها، بدون حمل سلاح، به شرط آن که مخل به مبانی اسلام نباشد آزاد است.", plain: "اجتماع و راهپیمایی بدون سلاح آزاد است، به شرط اینکه مخل مبانی اسلام نباشد." },
  { n: "۲۸", title: "آزادی انتخاب شغل", text: "هر کس حق دارد شغلی را که بدان مایل است و مخالف اسلام و مصالح عمومی و حقوق دیگران نیست برگزیند. دولت موظف است با رعایت نیاز جامعه به مشاغل گوناگون، برای همه افراد امکان اشتغال به کار و شرایط مساوی را برای احراز مشاغل ایجاد نماید.", plain: "هر کس می‌تواند شغلی را که دوست دارد انتخاب کند؛ دولت هم باید برای همه، امکان کار و شرایط برابر برای رسیدن به شغل‌ها را فراهم کند." },
  { n: "۲۹", title: "تأمین اجتماعی", text: "برخورداری از تأمین اجتماعی از نظر بازنشستگی، بیکاری، پیری، ازکارافتادگی، بی‌سرپرستی، در راه ماندگی، حوادث و سوانح، نیاز به خدمات بهداشتی درمانی و مراقبت‌های پزشکی به صورت بیمه و غیره، حقی است همگانی. دولت موظف است طبق قوانین از محل درآمدهای عمومی و درآمدهای حاصل از مشارکت مردم، خدمات و حمایت‌های مالی فوق را برای یک یک افراد کشور تأمین کند.", plain: "تأمین اجتماعی — بازنشستگی، بیکاری، پیری، ازکارافتادگی، بی‌سرپرستی، حوادث و درمان — حق همه مردم است و دولت باید آن را تأمین کند." },
  { n: "۳۰", title: "آموزش رایگان", text: "دولت موظف است وسایل آموزش و پرورش رایگان را برای همه ملت تا پایان دوره متوسطه فراهم سازد و وسایل تحصیلات عالی را تا سر حد خودکفایی کشور به طور رایگان گسترش دهد.", plain: "آموزش و پرورش تا پایان دوره متوسطه رایگان است و دولت باید وسایل تحصیلات عالی را هم تا حد خودکفایی کشور رایگان گسترش دهد." },
  { n: "۳۱", title: "حق مسکن", text: "داشتن مسکن متناسب با نیاز، حق هر فرد و خانواده ایرانی است. دولت موظف است با رعایت اولویت برای آن‌ها که نیازمندترند به خصوص روستانشینان و کارگران زمینه اجرای این اصل را فراهم کند.", plain: "داشتن خانه مناسب، حق هر ایرانی است و دولت باید با اولویت نیازمندترها، زمینه آن را فراهم کند." },
  { n: "۳۲", title: "دستگیری فقط به حکم قانون", text: "هیچ‌کس را نمی‌توان دستگیر کرد مگر به حکم و ترتیبی که قانون معین می‌کند. در صورت بازداشت، موضوع اتهام باید با ذکر دلایل بلافاصله کتباً به متهم ابلاغ و تفهیم شود و حداکثر ظرف مدت بیست و چهار ساعت پرونده مقدماتی به مراجع صالحه قضایی ارسال و مقدمات محاکمه، در اسرع وقت فراهم گردد. متخلف از این اصل طبق قانون مجازات می‌شود.", plain: "هیچ‌کس را نمی‌توان بدون حکم و ترتیبی که قانون معین کرده دستگیر کرد؛ اگر کسی بازداشت شد، اتهام باید فوراً کتباً به او ابلاغ شود و پرونده حداکثر ظرف ۲۴ ساعت به مرجع قضایی برود." },
  { n: "۳۳", title: "منع تبعید", text: "هیچ‌کس را نمی‌توان از محل اقامت خود تبعید کرد یا از اقامت در محل مورد علاقه‌اش ممنوع یا به اقامت در محلی مجبور ساخت، مگر در مواردی که قانون مقرر می‌دارد.", plain: "هیچ‌کس را نمی‌توان از محل زندگی‌اش تبعید کرد یا او را به اقامت در جایی مجبور کرد، مگر در مواردی که قانون مقرر کرده است." },
  { n: "۳۴", title: "حق دادخواهی", text: "دادخواهی حق مسلم هر فرد است و هر کس می‌تواند به منظور دادخواهی به دادگاه‌های صالح رجوع نماید. همه افراد ملت حق دارند این گونه دادگاه‌ها را در دسترس داشته باشند و هیچ‌کس را نمی‌توان از دادگاهی که به موجب قانون حق مراجعه به آن را دارد منع کرد.", plain: "دادخواهی حق هر فرد است؛ هر کس می‌تواند به دادگاه صالح مراجعه کند و هیچ‌کس را نمی‌توان از دادگاهی که قانون حق مراجعه به آن را داده، منع کرد." },
  { n: "۳۵", title: "حق داشتن وکیل", text: "در همه دادگاه‌ها طرفین دعوی حق دارند برای خود وکیل انتخاب نمایند و اگر توانایی انتخاب وکیل را نداشته باشند باید برای آن‌ها امکانات تعیین وکیل فراهم گردد.", plain: "در همه دادگاه‌ها، هر دو طرف دعوا حق دارند وکیل بگیرند و اگر توان مالی ندارند، باید امکان تعیین وکیل برایشان فراهم شود." },
  { n: "۳۶", title: "مجازات فقط با حکم دادگاه", text: "حکم به مجازات و اجرای آن باید تنها از طریق دادگاه صالح و به موجب قانون باشد.", plain: "مجازات و اجرای آن فقط از راه دادگاه صالح و به موجب قانون است." },
  { n: "۳۷", title: "اصل برائت", text: "اصل، برائت است و هیچ‌کس از نظر قانون مجرم شناخته نمی‌شود، مگر این که جرم او در دادگاه صالح ثابت گردد.", plain: "اصل بر برائت است؛ هیچ‌کس مجرم شناخته نمی‌شود مگر اینکه جرم او در دادگاه صالح ثابت شود." },
  { n: "۳۸", title: "منع شکنجه", text: "هرگونه شکنجه برای گرفتن اقرار و یا کسب اطلاع ممنوع است. اجبار شخص به شهادت، اقرار یا سوگند، مجاز نیست و چنین شهادت و اقرار و سوگندی فاقد ارزش و اعتبار است. متخلف از این اصل طبق قانون مجازات می‌شود.", plain: "شکنجه برای گرفتن اقرار یا اطلاعات ممنوع است و اجبار به شهادت، اقرار یا سوگند هم مجاز نیست." },
  { n: "۳۹", title: "منع هتک حرمت دستگیرشدگان", text: "هتک حرمت و حیثیت کسی که به حکم قانون دستگیر، بازداشت، زندانی یا تبعید شده، به هر صورت که باشد ممنوع و موجب مجازات است.", plain: "هتک حرمت و حیثیت کسی که دستگیر، بازداشت، زندانی یا تبعید شده، به هر شکلی، ممنوع و موجب مجازات است." },
  { n: "۴۰", title: "حق، وسیله اضرار به غیر نیست", text: "هیچ‌کس نمی‌تواند اعمال حق خویش را وسیله اضرار به غیر یا تجاوز به منافع عمومی قرار دهد.", plain: "هیچ‌کس نمی‌تواند از حق خودش به‌گونه‌ای استفاده کند که به دیگری زیان برساند یا به منافع عمومی تجاوز کند." },
  { n: "۴۱", title: "تابعیت", text: "تابعیت کشور ایران حق مسلم هر فرد ایرانی است و دولت نمی‌تواند از هیچ ایرانی سلب تابعیت کند، مگر به درخواست خود او یا در صورتی که به تابعیت کشور دیگری درآید.", plain: "تابعیت ایرانی حق هر ایرانی است و دولت نمی‌تواند آن را از کسی بگیرد، مگر به درخواست خودش یا در صورت گرفتن تابعیت کشور دیگر." },
  { n: "۴۲", title: "تابعیت اتباع خارجه", text: "اتباع خارجه می‌توانند در حدود قوانین به تابعیت ایران درآیند و سلب تابعیت اینگونه اشخاص در صورتی ممکن است که دولت دیگری تابعیت آن‌ها را بپذیرد یا خود آن‌ها درخواست کنند.", plain: "اتباع خارجی می‌توانند طبق قوانین، تابعیت ایران را بگیرند و سلب تابعیت آن‌ها فقط وقتی ممکن است که دولت دیگری تابعیتشان را بپذیرد یا خودشان درخواست کنند." },
];

export function renderChapterThree(request) {
  const url = new URL(request.url);
  const canonical = url.origin + "/chapter-three";
  const principles = CHAPTER_THREE_PRINCIPLES.map(p => {
    const items = p.items ? "<ol>" + p.items.map(i => "<li>" + esc(i) + "</li>").join("") + "</ol>" : "";
    return `<section class="principle"><h2>اصل ${esc(p.n)} — ${esc(p.title)}</h2><blockquote>${esc(p.text)}${items}</blockquote><p class="plain"><strong>به زبان ساده:</strong> ${esc(p.plain)}</p></section>`;
  }).join("");
  const body = `<main class="wrap"><nav class="article-topline"><a class="back" href="/" data-home-link>← بازگشت به صفحه اصلی</a></nav><article class="article"><span class="kicker">فصل سوم قانون اساسی</span><h1>فصل سوم قانون اساسی؛ حقوق ملت</h1><p class="lead">فصل سوم قانون اساسی جمهوری اسلامی ایران به «حقوق ملت» اختصاص دارد؛ ۲۴ اصل (۱۹ تا ۴۲) که حقوق و آزادی‌های مردم را بیان می‌کند. پایگاه «فصل سوم» نام خود را از همین فصل گرفته است.</p><div class="articlebody"><p>این اصول، چارچوب حقوقیِ کاری است که فصل سوم هر روز دنبال می‌کند: از حق دادخواهی و آزادی بیان تا امنیت قضایی، حقوق متهم و حقوق گروه‌های اجتماعی. در ادامه، متن رسمی هر اصل و توضیحی ساده از معنای آن برای مردم آمده است؛ توضیح ساده، برداشت تحریریه از همان متن است و جای متن قانون را نمی‌گیرد.</p></div>${principles}<div class="article-sources"><strong>منبع متن اصول:</strong> قانون اساسی جمهوری اسلامی ایران، فصل سوم (حقوق ملت)، اصول ۱۹ تا ۴۲.<ul><li><a href="/desk/rights">خبرهای حقوق شهروندی</a></li><li><a href="/articles">مقالات</a><a href="/about">درباره فصل سوم</a></li></ul></div></article></main>`;
  return new Response(pageShell("فصل سوم قانون اساسی؛ حقوق ملت | فصل سوم", "فصل سوم قانون اساسی جمهوری اسلامی ایران؛ ۲۴ اصل حقوق ملت (۱۹ تا ۴۲) با متن رسمی و توضیح ساده.", body, canonical, { "@context":"https://schema.org", "@type":"WebPage", name:"فصل سوم قانون اساسی؛ حقوق ملت", url:canonical }, {}), { headers:{ "content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=0, must-revalidate", "x-content-type-options":"nosniff" } });
}

export async function renderDesk(request, env, code) {

  const url = new URL(request.url);
  let desk = null, articles = [];
  try {
    desk = await env.DB.prepare("SELECT id,code,title,description FROM desks WHERE code=? AND is_active=1 LIMIT 1").bind(code).first();
    if (desk) {
      const rows = await env.DB.prepare("SELECT a.title,a.slug,a.lead,substr(a.body,1,600) AS body,a.image_url,a.image_alt,a.published_at,a.importance_score,a.production_format,d.title AS desk_title,COALESCE(v.view_count,0) AS view_count FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 LEFT JOIN article_views v ON v.article_id=a.id WHERE a.desk_id=? AND a.status='published' AND COALESCE(a.content_type,'news')='news' ORDER BY a.published_at DESC,a.id DESC LIMIT 48").bind(desk.id).all();
      articles = rows.results || [];
    }
  } catch (e) { console.error("Desk page D1 read failed", e); }
  if (!desk) return new Response("بخش خبری موردنظر پیدا نشد.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" } });
  const canonical = url.origin + "/desk/" + encodeURIComponent(desk.code);
  const cards = articles.map((a, i) => storyCard(a, i)).join("");
  const description = clip(desk.description || ("مطالب و گزارش‌های بخش " + desk.title + " در فصل سوم."), 180);
  const body = `<main class="wrap"><nav class="article-topline"><a class="back" href="/" data-home-link>← بازگشت به صفحه اصلی</a></nav><section class="archive-head"><span class="kicker">آرشیو تخصصی فصل سوم</span><h1>${esc(desk.title)}</h1><p>${esc(desk.description || "آخرین خبرها و گزارش‌های این حوزه")}</p></section><section class="section"><div class="section-title"><h2>مطالب منتشرشده</h2><span>${faNum(articles.length)} مطلب اخیر</span></div>${cards ? `<div class="news-grid">${cards}</div>` : '<div class="empty">هنوز مطلبی در این بخش منتشر نشده است.</div>'}</section></main>`;
  return new Response(pageShell(desk.title + " | فصل سوم", description, body, canonical, { "@context":"https://schema.org", "@type":"CollectionPage", name:desk.title, url:canonical }, { label: desk.title, text: articles.slice(0,4).map(a => a.title).join("　|　") }), { headers:{ "content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=0, must-revalidate", "x-content-type-options":"nosniff" } });
}

export async function renderPopular(request, env) {
  const url = new URL(request.url);
  let articles = [];
  try {
    const rows = await env.DB.prepare("SELECT a.title,a.slug,a.lead,substr(a.body,1,600) AS body,a.image_url,a.image_alt,a.published_at,a.importance_score,d.title AS desk_title,COALESCE(v.view_count,0) AS view_count FROM article_views v JOIN articles a ON a.id=v.article_id LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.status='published' AND COALESCE(a.content_type,'news')='news' ORDER BY v.view_count DESC,v.last_viewed_at DESC,a.published_at DESC LIMIT 48").all();
    articles = rows.results || [];
  } catch (e) { console.error("Popular page D1 read failed", e); }
  const canonical = url.origin + "/popular";
  const cards = articles.map((a, i) => popularItem(a, i)).join("");
  const body = `<main class="wrap"><nav class="article-topline"><a class="back" href="/" data-home-link>← بازگشت به صفحه اصلی</a></nav><section class="archive-head"><span class="kicker">پربازدیدترین‌های فصل سوم</span><h1>پربازدیدها</h1><p>گزارش‌هایی که بیشترین بازدید را داشته‌اند.</p></section><section class="section"><div class="section-title"><h2>پربازدیدترین گزارش‌ها</h2><span>${faNum(articles.length)} مطلب</span></div>${cards ? `<div class="popular-list">${cards}</div>` : '<div class="empty">با ثبت بازدید خبرها، این بخش فعال می‌شود.</div>'}</section></main>`;
  return new Response(pageShell("پربازدیدها | فصل سوم", "پربازدیدترین گزارش‌های فصل سوم؛ خبرها و گزارش‌هایی که بیشترین بازدید را داشته‌اند.", body, canonical, { "@context":"https://schema.org", "@type":"CollectionPage", name:"پربازدیدها", url:canonical }, { label: "پربازدیدها", text: articles.slice(0,4).map(a => a.title).join("　|　") }), { headers:{ "content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=0, must-revalidate", "x-content-type-options":"nosniff" } });
}