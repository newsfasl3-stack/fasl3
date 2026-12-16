import { proxiedImageUrl } from "./image-proxy.js";
const esc = (value = "") => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const fa = value => String(value ?? "").replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const headerMarkup = `
<header class="masthead masthead-redesign">
  <div class="masthead-scene" aria-hidden="true">
    <div class="masthead-glow"></div>
    <svg class="azadi-tower" viewBox="0 0 260 250" role="presentation">
      <defs><linearGradient id="azadiStone" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#f0dfbd"/><stop offset=".48" stop-color="#b99b6d"/><stop offset="1" stop-color="#6f624f"/></linearGradient></defs>
      <path d="M22 220 L55 202 L83 94 Q130 35 177 94 L205 202 L238 220 L238 232 L22 232Z" fill="url(#azadiStone)" opacity=".92"/>
      <path d="M82 95 Q130 20 178 95 L166 109 Q130 61 94 109Z" fill="#d8c29e"/>
      <path d="M106 111 Q130 86 154 111 L164 196 L96 196Z" fill="#243f50"/>
      <path d="M113 119 Q130 103 147 119 L153 188 L107 188Z" fill="#102f45"/>
      <path d="M52 202 L208 202 L222 216 L38 216Z" fill="#d8c29e"/>
      <path d="M26 220 L234 220 L234 229 L26 229Z" fill="#9c8058"/>
      <path d="M70 196 L89 117 M190 196 L171 117" stroke="#f3e5c9" stroke-width="5" opacity=".6"/>
    </svg>
    <div class="masthead-horizon"></div>
  </div>
  <div class="wrap masthead-redesign-inner">
    <div class="masthead-flags">
      <div class="iran-flag" role="img" aria-label="پرچم ایران"><i></i><b></b><em></em><span>الله</span></div>
      <div class="union-flag" role="img" aria-label="پرچم اتحادیه سراسری کانون‌های وکلای دادگستری ایران">
        <img src="/union-logo.svg" alt="نشان رسمی اتحادیه سراسری کانون‌های وکلای دادگستری ایران">
      </div>
    </div>
    <div class="masthead-brand">
      <img src="/wordmark-tile-white.png" alt="فصل سوم" width="220" height="98">
      <p>روایت حقوق ملت، پیگیری مسائل جامعه</p>
    </div>
    <div class="masthead-caption">رسانه‌ای برای پاسداشت حقوق ملت<br>و پیگیری مسائل جامعه</div>
  </div>
</header>`;

const style = `
/* بازطراحی هویت بصری فصل سوم */
.masthead-redesign{height:clamp(210px,22vw,280px);min-height:210px;position:relative;overflow:hidden;border:0;border-bottom:3px solid #c5a15b;background:radial-gradient(ellipse at 50% 70%,#31546a 0,#17394f 48%,#0b2233 100%);isolation:isolate}
.masthead-redesign .masthead-scene{position:absolute;inset:0;z-index:-1;overflow:hidden}
.masthead-redesign .masthead-glow{position:absolute;width:60vw;height:34vw;min-width:500px;min-height:280px;left:50%;bottom:-45%;transform:translateX(-50%);background:radial-gradient(ellipse,rgba(215,178,116,.22),transparent 68%)}
.masthead-redesign .masthead-horizon{position:absolute;left:0;right:0;bottom:0;height:30%;background:linear-gradient(0deg,rgba(4,17,27,.7),transparent)}
.masthead-redesign .azadi-tower{position:absolute;bottom:-15px;left:50%;transform:translateX(-50%);height:92%;width:auto;max-width:45vw;opacity:.34;filter:drop-shadow(0 0 24px rgba(223,190,135,.25));animation:azadi-drift 16s ease-in-out infinite alternate}
.masthead-redesign-inner{height:100%;position:relative;display:grid;grid-template-columns:1fr 1.4fr 1fr;align-items:center;gap:18px;padding:24px 0}
.masthead-brand{display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px}
.masthead-brand img{display:block;width:min(250px,100%);height:auto;max-height:105px;object-fit:contain;filter:drop-shadow(0 4px 12px rgba(0,0,0,.24))}
.masthead-brand p{margin:0;color:#f1d8a8;font-size:clamp(14px,1.55vw,19px);font-weight:800;letter-spacing:-.3px;text-shadow:0 2px 12px rgba(0,0,0,.35)}
.masthead-flags{display:flex;align-items:center;justify-content:center;gap:18px}
.iran-flag{position:relative;width:104px;height:66px;display:flex;flex-direction:column;border-radius:3px;overflow:hidden;box-shadow:0 8px 20px rgba(0,0,0,.25);transform:perspective(220px) rotateY(-7deg)}
.iran-flag i,.iran-flag b,.iran-flag em{display:block;flex:1}
.iran-flag i{background:#239b62}.iran-flag b{background:#fff}.iran-flag em{background:#d64b4b}
.iran-flag span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#d64b4b;font-size:19px;font-weight:900}
.union-flag{width:132px;height:94px;background:#fff;border-radius:3px;display:flex;align-items:center;justify-content:center;padding:3px;overflow:hidden;box-shadow:0 8px 20px rgba(0,0,0,.25);border-right:4px solid #c5a15b;transform:perspective(220px) rotateY(7deg)}
.union-flag img{display:block;width:100%;height:100%;object-fit:contain}
.union-seal{width:36px;height:36px;flex:none;border:2px solid #174b66;border-radius:50%;display:grid;place-items:center;color:#174b66;font-size:12px;font-weight:900;position:relative}
.union-seal i{position:absolute;font-style:normal;font-size:9px;bottom:1px;right:12px;background:#fff}
.union-flag small{font-size:8px;line-height:1.55;text-align:center;color:#193b50;font-weight:800}
.masthead-caption{justify-self:end;text-align:right;color:#d4dfE7;font-size:12px;line-height:2;border-right:2px solid #c5a15b;padding-right:13px}
.masthead-redesign .brandmark,.masthead-redesign .masthead-side{display:none}
.navbar{background:#12384f;border-top:1px solid rgba(255,255,255,.08)}
.nav-inner{min-height:58px;padding-top:0;justify-content:flex-start}
.nav a{padding:10px 15px}
.breaking{display:none!important}
.masthead-note{display:none!important}
.department-latest{padding-top:26px}
.department-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.department-panel{min-width:0;background:#fff;border:1px solid #dfe6ea;border-top:3px solid #c5a15b;border-radius:5px;overflow:hidden;box-shadow:0 5px 18px rgba(13,42,59,.045);transition:transform .2s ease,box-shadow .2s ease}
.department-panel:hover{transform:translateY(-3px);box-shadow:0 12px 24px rgba(13,42,59,.09)}
.department-panel-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 13px;background:#f5f7f8;border-bottom:1px solid #e8edef}
.department-panel-head strong{font-size:13px;color:#173f56}
.department-panel-head a{font-size:10px;color:#9a7843;white-space:nowrap}
.department-panel-body{display:grid;grid-template-columns:104px minmax(0,1fr);gap:12px;align-items:center;padding:12px}
.department-panel-image{width:104px;aspect-ratio:4/3;object-fit:cover;border-radius:3px;background:#eaf0f4}
.department-panel h3{font-size:12px;line-height:1.85;margin:0;color:#1b2d39}
.department-panel time{display:block;color:#788791;font-size:9px;margin-top:5px}
.department-empty{padding:18px 13px;color:#71808a;font-size:11px}
#latest .news-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}
#latest .story{padding:0 0 13px;min-height:0}
#latest .story>.tag,#latest .story>h3,#latest .story>p,#latest .story>.meta{margin-right:13px;margin-left:13px}
#latest .story>.tag{margin-top:3px}
#latest .story h3{font-size:13px;line-height:1.85}
#latest .story p{font-size:11px}
#latest .story-image{width:100%;margin:0 0 10px;border-radius:0;aspect-ratio:16/9}
.mission strong{color:#173f56}
footer .footer-brand{color:#f2d8a6}
@keyframes azadi-drift{from{transform:translateX(-50%) translateY(0)}to{transform:translateX(-50%) translateY(-7px)}}
@media(max-width:850px){.masthead-redesign{height:240px}.masthead-redesign-inner{grid-template-columns:1fr 1.3fr;gap:10px}.masthead-caption{display:none}.masthead-flags{gap:9px}.iran-flag{width:82px;height:54px}.union-flag{width:102px;height:73px}.department-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#latest .news-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){.masthead-redesign{height:218px;min-height:218px}.masthead-redesign-inner{grid-template-columns:1fr;grid-template-rows:auto auto;align-content:center;gap:10px;padding:15px 0}.masthead-flags{grid-row:2;gap:12px}.masthead-brand{grid-row:1}.masthead-brand img{width:180px;max-height:74px}.masthead-brand p{font-size:13px}.iran-flag{width:72px;height:44px}.union-flag{width:94px;height:67px}.masthead-redesign .azadi-tower{height:65%;max-width:70vw;opacity:.22}.department-grid{grid-template-columns:1fr;gap:10px}.department-panel-body{grid-template-columns:92px minmax(0,1fr)}.department-panel-image{width:92px}#latest .news-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}#latest .story h3{font-size:11px;line-height:1.8}#latest .story p{display:none}#latest .story>.tag,#latest .story>h3,#latest .story>.meta{margin-right:9px;margin-left:9px}.nav-inner{min-height:54px}}
@media(prefers-reduced-motion:reduce){.masthead-redesign .azadi-tower{animation:none}.department-panel{transition:none}}
`;

async function latestByDepartment(env) {
  if (!env?.DB) return [];
  const result = await env.DB.prepare(`
    WITH ranked AS (
      SELECT d.code,d.title AS desk_title,a.title,a.slug,a.image_url,a.image_alt,a.published_at,
        ROW_NUMBER() OVER (PARTITION BY d.code ORDER BY a.published_at DESC,a.id DESC) AS position
      FROM desks d
      LEFT JOIN articles a ON a.desk_id=d.id AND a.status='published'
      WHERE d.is_active=1 AND d.code IN ('rights','society','education-public','economy','multimedia','world','daily-report')
    )
    SELECT code,desk_title,title,slug,image_url,image_alt,published_at
    FROM ranked WHERE position=1
    ORDER BY CASE code WHEN 'rights' THEN 1 WHEN 'society' THEN 2 WHEN 'education-public' THEN 3 WHEN 'economy' THEN 4 WHEN 'multimedia' THEN 5 WHEN 'world' THEN 6 WHEN 'daily-report' THEN 7 ELSE 8 END
  `).all();
  return result.results || [];
}

function departmentSection(rows) {
  const panels = rows.map(row => {
    const link = '/desk/' + encodeURIComponent(row.code);
    const story = row.slug ? `<a class="department-panel-body" href="/news/${encodeURIComponent(row.slug)}">${row.image_url ? `<img class="department-panel-image" src="${esc(proxiedImageUrl(row.image_url))}" alt="${esc(row.image_alt || row.title)}" width="104" height="78" loading="lazy">` : '<span class="department-panel-image"></span>'}<span><h3>${esc(row.title)}</h3><time>${esc(fa(row.published_at ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", {dateStyle:"medium",timeZone:"Asia/Tehran"}).format(new Date(row.published_at)) : ""))}</time></span></a>` : '<div class="department-empty">هنوز خبری در این دپارتمان منتشر نشده است.</div>';
    return `<article class="department-panel"><div class="department-panel-head"><strong>${esc(row.desk_title)}</strong><a href="${link}">همه خبرها ←</a></div>${story}</article>`;
  }).join("");
  return `<section class="section wrap department-latest" id="department-latest"><div class="section-title"><h2>آخرین اخبار دپارتمان‌ها</h2><span>هفت حوزه تخصصی فصل سوم</span></div><div class="department-grid">${panels}</div></section>`;
}

export async function refreshPublicSite(response, request, env) {
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/html")) return response;
  const url = new URL(request.url);
  if (url.pathname !== "/" && !url.pathname.startsWith("/news/") && !url.pathname.startsWith("/desk/")) return response;
  let html = await response.text();
  html = html.replace(/<header class="masthead">[\s\S]*?<\/header>/i, headerMarkup);
  const tickerStart = html.indexOf('<div class="breaking">');
  if (tickerStart >= 0) {
    const tickerEnd = html.indexOf("</div></div>", tickerStart);
    if (tickerEnd >= 0) html = html.slice(0, tickerStart) + html.slice(tickerEnd + 12);
  }
  html = html.replace("</style>", style + "\n</style>");
  if (url.pathname === "/" && !url.searchParams.has("q")) {
    try {
      const section = departmentSection(await latestByDepartment(env));
      html = html.replace('<section class="section wrap" id="latest">', section + '<section class="section wrap" id="latest">');
    } catch (error) {
      console.error("Department latest section unavailable", error);
    }
  }
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("etag");
  return new Response(html, { status: response.status, statusText: response.statusText, headers });
}
