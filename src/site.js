const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const fdate = (s) => { try { return s ? new Date(s).toLocaleDateString("fa-IR") : ""; } catch { return ""; } };

const TITLE = "فصل سوم | حقوق ملت، قانون اساسی و نظارت بر عملکرد نهادها";
const DESC = "فصل سوم؛ رسانه‌ای برای پیگیری حقوق ملت، قانون اساسی، حقوق عمومی و مسائل اجتماعی و نظارت بر عملکرد نهادها.";
const LD = JSON.stringify({ "@context": "https://schema.org", "@type": "NewsMediaOrganization", name: "فصل سوم", url: "https://dlf.ir/" }).replace(/</g, "\\u003c");

const CSS = `
:root{--bg:#f7f5ef;--card:#fff;--ink:#1b1b19;--mut:#66655f;--line:#e4e0d5;--acc:#1f5f4a;--accbg:#e7f0ec}
@media (prefers-color-scheme:dark){:root{--bg:#131312;--card:#1d1d1b;--ink:#efede6;--mut:#a19f97;--line:#34322d;--acc:#6cc2a2;--accbg:#1d2a25}}
*{box-sizing:border-box}
html{scroll-padding-top:env(safe-area-inset-top,0)}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.9 system-ui,"Segoe UI",Tahoma,sans-serif}
.wrap{max-width:900px;margin:0 auto;padding:0 18px}
.top{border-bottom:1px solid var(--line);background:var(--card);padding-top:env(safe-area-inset-top,0)}
.bar{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding-top:12px;padding-bottom:12px}
.brand{font-weight:800;font-size:22px;color:var(--acc);text-decoration:none}
nav{display:flex;gap:6px;flex-wrap:wrap}
nav a{font-size:14px;color:var(--mut);text-decoration:none;border:1px solid var(--line);border-radius:20px;padding:0 12px}
nav a[aria-current]{background:var(--accbg);color:var(--acc);border-color:var(--acc)}
.hero{padding-top:44px;padding-bottom:26px}
h1{font-size:34px;line-height:1.4;margin:0 0 8px}
.hero p{margin:0;color:var(--mut);max-width:640px}
h2{font-size:21px;margin:30px 0 12px}
.item{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:16px 18px;margin-bottom:12px}
.item h3{margin:0 0 4px;font-size:19px;line-height:1.6}
.item p{margin:0 0 6px}
.meta{font-size:13px;color:var(--mut)}
.empty{color:var(--mut);border:1px dashed var(--line);border-radius:12px;padding:22px;text-align:center}
.about{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-bottom:30px}
.about div{background:var(--accbg);border-radius:12px;padding:16px 18px}
.about strong{display:block;color:var(--acc);margin-bottom:4px}
.about p{margin:0;font-size:15px}
footer{border-top:1px solid var(--line);padding:20px 0 calc(24px + env(safe-area-inset-bottom,0));color:var(--mut);font-size:14px}
`;

export async function renderHome(env, deskCode) {
  let desks = [], articles = [], active = null;
  try {
    const d = await env.DB.prepare("SELECT code, title FROM desks WHERE is_active = 1 ORDER BY title").all();
    desks = d.results || [];
    active = desks.find((x) => x.code === deskCode) || null;
    let sql = "SELECT a.title, a.lead, a.published_at, d.title AS desk_title FROM articles a LEFT JOIN desks d ON d.id = a.desk_id WHERE a.status IN ('published','corrected')";
    const vals = [];
    if (active) { sql += " AND d.code = ?"; vals.push(active.code); }
    sql += " ORDER BY a.published_at DESC LIMIT 20";
    const r = await env.DB.prepare(sql).bind(...vals).all();
    articles = r.results || [];
  } catch (e) {
    console.error("home render", e);
  }

  const chips = ['<a href="/"' + (active ? "" : ' aria-current="page"') + ">همه</a>"]
    .concat(desks.map((d) => '<a href="/?desk=' + encodeURIComponent(d.code) + '"' + (active && active.code === d.code ? ' aria-current="page"' : "") + ">" + esc(d.title) + "</a>"))
    .join("");

  const list = articles.length
    ? articles.map((a) => '<article class="item"><h3>' + esc(a.title) + "</h3>" + (a.lead ? "<p>" + esc(a.lead) + "</p>" : "") +
        '<div class="meta">' + [esc(a.desk_title || ""), esc(fdate(a.published_at))].filter(Boolean).join(" · ") + "</div></article>").join("")
    : '<div class="empty">هنوز مطلبی منتشر نشده است. به‌زودی در همین صفحه می‌خوانید.</div>';

  return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(TITLE)}</title>
<meta name="description" content="${esc(DESC)}">
<link rel="canonical" href="https://dlf.ir/">
<meta property="og:type" content="website">
<meta property="og:locale" content="fa_IR">
<meta property="og:site_name" content="فصل سوم">
<meta property="og:title" content="${esc(TITLE)}">
<meta property="og:description" content="${esc(DESC)}">
<meta name="color-scheme" content="light dark">
<script type="application/ld+json">${LD}</script>
<style>${CSS}</style>
</head>
<body>
<header class="top"><div class="wrap bar"><a class="brand" href="/">فصل سوم</a><nav aria-label="میزهای خبری">${chips}</nav></div></header>
<main>
<section class="wrap hero"><h1>فصل سوم</h1><p>پیگیری حقوق ملت، قانون اساسی، حقوق عمومی و مسائل اجتماعی؛ و نظارت بر عملکرد نهادها.</p></section>
<section class="wrap"><h2>آخرین مطالب${active ? " · " + esc(active.title) : ""}</h2>${list}</section>
<section class="wrap" aria-label="درباره فصل سوم"><div class="about">
<div><strong>حقوق ملت و قانون اساسی</strong><p>پیگیری اجرای اصول قانون اساسی و حقوق شهروندان.</p></div>
<div><strong>نظارت بر نهادها</strong><p>بررسی عملکرد نهادهای عمومی بر پایه سند و منبع.</p></div>
<div><strong>مستند و راستی‌آزمایی‌شده</strong><p>ادعاهای مهم پیش از انتشار بررسی و مستند می‌شوند.</p></div>
</div></section>
</main>
<footer><div class="wrap">© فصل سوم</div></footer>
</body>
</html>`;
}
