const esc = (v = "") => String(v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clip = (v, n = 180) => String(v || "").replace(/\s+/g, " ").trim().slice(0, n);
const dateFa = (v) => {
  if (!v) return "";
  try { return new Intl.DateTimeFormat("fa-IR", { dateStyle: "long" }).format(new Date(v)); }
  catch { return ""; }
};
const page = (title, description, body, canonical, jsonLd = null) => {
  const ld = jsonLd ? '<script type="application/ld+json">' + JSON.stringify(jsonLd).replace(/</g, "\\u003c") + '</script>' : "";
  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="fa_IR">
<meta property="og:site_name" content="فصل سوم">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#142b27">
<style>
:root{color-scheme:light;--ink:#172521;--muted:#66736d;--line:#e4e9e5;--paper:#f5f7f4;--card:#fff;--green:#17624d;--gold:#bd9650}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:16px/2 system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif}
a{color:inherit;text-decoration:none}a:hover{color:var(--green)}.wrap{max-width:1120px;margin:auto;padding:0 22px}
.top{background:#142b27;color:#fff;border-bottom:3px solid var(--gold)}.topline{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:17px 0}.brand{font-size:25px;font-weight:850;letter-spacing:-1px}.brand small{display:block;color:#c5d5cd;font-size:12px;font-weight:400;letter-spacing:0}.nav{display:flex;gap:22px;font-size:14px;color:#e0e9e4}
.hero{padding:42px 0 34px;border-bottom:1px solid var(--line)}.eyebrow{color:var(--green);font-weight:750;font-size:13px}.hero h1{font-size:clamp(27px,4vw,43px);line-height:1.55;margin:8px 0 10px;max-width:800px}.hero p{color:var(--muted);max-width:760px;margin:0}
.section{padding:30px 0}.sectionhead{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:18px}.sectionhead h2{font-size:21px;margin:0}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.story{background:var(--card);border:1px solid var(--line);border-radius:13px;padding:19px;min-height:190px;display:flex;flex-direction:column;align-items:flex-start}.story.feature{grid-column:span 2;background:#eaf1ec}.tag{font-size:12px;color:var(--green);font-weight:750}.story h3{font-size:19px;line-height:1.7;margin:8px 0}.story p{font-size:14px;color:var(--muted);margin:0 0 10px}.meta{font-size:12px;color:var(--muted);margin-top:auto;padding-top:10px}.empty{background:#fff;border:1px dashed #cbd5ce;border-radius:12px;padding:24px;color:var(--muted)}
footer{margin-top:35px;background:#142b27;color:#d9e3dd;padding:24px 0;font-size:13px}.footerrow{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
.article{max-width:820px;margin:40px auto;background:#fff;border:1px solid var(--line);border-radius:14px;padding:clamp(20px,5vw,48px)}.article h1{font-size:clamp(27px,4vw,40px);line-height:1.7}.lead{font-size:19px;color:#53645c;line-height:2.1}.articlebody{white-space:pre-wrap;line-height:2.3}.back{color:var(--green);font-weight:700}
@media(max-width:720px){.wrap{padding:0 16px}.topline{align-items:flex-start;flex-direction:column;gap:8px}.nav{gap:15px;flex-wrap:wrap}.hero{padding:28px 0}.grid{grid-template-columns:1fr}.story.feature{grid-column:auto}.section{padding:22px 0}}
</style>
${ld}
</head>
<body>
<header class="top"><div class="wrap topline"><a class="brand" href="/">فصل سوم<small>رسانه‌ای برای حقوق ملت و جامعه</small></a><nav class="nav" aria-label="ناوبری اصلی"><a href="/">خانه</a><a href="/#latest">تازه‌ترین خبرها</a><a href="/desk/rights">حقوق شهروندی</a><a href="/desk/society">حقوق و جامعه</a><a href="/desk/education-public">آموزش و مشاوره حقوقی عمومی</a><a href="/desk/economy">حقوق کسب‌وکار، نوآوری و اقتصاد</a><a href="/desk/multimedia">چندرسانه‌ای و شبکه‌های اجتماعی</a><a href="/panel">ورود تحریریه</a></nav></div></header>
${body}
<footer><div class="wrap footerrow"><span>فصل سوم؛ روایت مسئله‌ها، پیگیری حقوق ملت</span><span>© فصل سوم</span></div></footer>
</body></html>`;
};

export async function renderHome(request, env) {
  const url = new URL(request.url);
  const canonical = url.origin + "/";
  let articles = [], desks = [], unavailable = false;
  try {
    if (!env.DB) throw new Error("D1 binding unavailable");
    const [a, d] = await Promise.all([
      env.DB.prepare("SELECT a.id,a.title,a.slug,a.lead,a.seo_title,a.published_at,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.status='published' ORDER BY a.published_at DESC LIMIT 12").all(),
      env.DB.prepare("SELECT d.code,CASE WHEN u.title LIKE 'دپارتمان %' THEN substr(u.title,10) ELSE u.title END AS title FROM org_units u JOIN desks d ON d.id=u.linked_desk_id WHERE u.unit_type='editorial' AND u.is_active=1 AND d.is_active=1 ORDER BY u.sort_order").all()
    ]);
    articles = a.results || [];
    desks = d.results || [];
  } catch (e) {
    console.error("Homepage D1 read failed", e);
    unavailable = true;
  }
  const description = "فصل سوم؛ رسانه‌ای برای پیگیری حقوق ملت، قانون اساسی، عدالت و مسائل جامعه.";
  const cards = articles.map((a, i) => `<article class="story ${i === 0 ? "feature" : ""}"><span class="tag">${esc(a.desk_title || "گزارش")}</span><h3><a href="/news/${encodeURIComponent(a.slug)}">${esc(a.title)}</a></h3>${a.lead ? `<p>${esc(clip(a.lead, 210))}</p>` : ""}<div class="meta">${esc(dateFa(a.published_at))}</div></article>`).join("");
  const deskLinks = desks.map(d => `<a class="tag" href="/desk/${encodeURIComponent(d.code)}">${esc(d.title)}</a>`).join("　");
  const body = `<main><section class="hero"><div class="wrap"><div class="eyebrow">رسانه مستقل؛ با تمرکز بر حقوق ملت</div><h1>خبر، فراتر از تیتر؛ پیگیری آنچه بر زندگی مردم اثر می‌گذارد</h1><p>فصل سوم، مسائل عمومی را با تکیه بر سند، روایت و راستی‌آزمایی دنبال می‌کند؛ از حقوق ملت و قانون اساسی تا عدالت، حکمرانی و زندگی روزمره.</p></div></section><section class="section wrap" id="latest"><div class="sectionhead"><h2>تازه‌ترین خبرها و گزارش‌ها</h2><span class="tag">آخرین مطالب منتشرشده</span></div>${cards ? `<div class="grid">${cards}</div>` : `<div class="empty">${unavailable ? "در حال حاضر دریافت مطالب ممکن نیست. لطفاً کمی بعد دوباره مراجعه کنید." : "هنوز مطلبی برای انتشار ثبت نشده است. مطالب پس از تأیید تحریریه در این بخش نمایش داده می‌شوند."}</div>`}</section><section class="section wrap"><div class="sectionhead"><h2>میزهای خبری</h2></div><div class="empty">${deskLinks || "میزهای خبری به‌زودی معرفی می‌شوند."}</div></section></main>`;
  const schema = { "@context": "https://schema.org", "@type": "NewsMediaOrganization", name: "فصل سوم", url: canonical, description };
  return new Response(page("فصل سوم | رسانه حقوق ملت و جامعه", description, body, canonical, schema), {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60, s-maxage=120", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" }
  });
}

export async function renderArticle(request, env, slug) {
  const url = new URL(request.url);
  let article = null;
  try {
    article = await env.DB.prepare("SELECT a.title,a.slug,a.lead,a.body,a.published_at,d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.slug=? AND a.status='published' LIMIT 1").bind(slug).first();
  } catch (e) { console.error("Article D1 read failed", e); }
  if (!article) return new Response("مطلب موردنظر پیدا نشد.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" } });
  const canonical = url.origin + "/news/" + encodeURIComponent(article.slug);
  const description = clip(article.lead || article.body, 180);
  const body = `<main class="wrap"><article class="article"><a class="back" href="/">بازگشت به صفحه نخست</a><div class="eyebrow">${esc(article.desk_title || "فصل سوم")}</div><h1>${esc(article.title)}</h1><div class="meta">${esc(dateFa(article.published_at))}</div>${article.lead ? `<p class="lead">${esc(article.lead)}</p>` : ""}<div class="articlebody">${esc(article.body)}</div></article></main>`;
  const schema = { "@context": "https://schema.org", "@type": "NewsArticle", headline: article.title, datePublished: article.published_at, articleBody: clip(article.body, 5000), description, mainEntityOfPage: canonical, publisher: { "@type": "Organization", name: "فصل سوم" } };
  return new Response(page(article.title + " | فصل سوم", description, body, canonical, schema), { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60, s-maxage=120", "x-content-type-options": "nosniff" } });
}


export async function renderDesk(request, env, code) {
  const url = new URL(request.url);
  let desk = null, articles = [];
  try {
    desk = await env.DB.prepare("SELECT id,code,title,description FROM desks WHERE code=? AND is_active=1 LIMIT 1").bind(code).first();
    if (desk) {
      const rows = await env.DB.prepare("SELECT title,slug,lead,published_at FROM articles WHERE desk_id=? AND status='published' ORDER BY published_at DESC LIMIT 50").bind(desk.id).all();
      articles = rows.results || [];
    }
  } catch (e) { console.error("Desk page D1 read failed", e); }
  if (!desk) return new Response("میز خبری موردنظر پیدا نشد.", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "x-content-type-options": "nosniff" } });
  const canonical = url.origin + "/desk/" + encodeURIComponent(desk.code);
  const cards = articles.map(a => `<article class="story"><h3><a href="/news/${encodeURIComponent(a.slug)}">${esc(a.title)}</a></h3>${a.lead ? `<p>${esc(clip(a.lead,210))}</p>` : ""}<div class="meta">${esc(dateFa(a.published_at))}</div></article>`).join("");
  const description = clip(desk.description || ("مطالب و گزارش‌های میز " + desk.title + " در فصل سوم."),180);
  const body = `<main class="wrap"><section class="hero"><div class="eyebrow">میز خبری فصل سوم</div><h1>${esc(desk.title)}</h1><p>${esc(desk.description || "آخرین خبرها و گزارش‌های این حوزه")}</p></section><section class="section"><div class="sectionhead"><h2>مطالب منتشرشده</h2></div>${cards ? `<div class="grid">${cards}</div>` : '<div class="empty">هنوز مطلبی در این میز منتشر نشده است.</div>'}</section></main>`;
  return new Response(page(desk.title + " | فصل سوم", description, body, canonical, { "@context":"https://schema.org", "@type":"CollectionPage", name:desk.title, url:canonical }), { headers:{ "content-type":"text/html; charset=utf-8", "cache-control":"public, max-age=60, s-maxage=120", "x-content-type-options":"nosniff" } });
}
