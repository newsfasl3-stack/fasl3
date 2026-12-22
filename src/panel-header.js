// هدر مشترک صفحات پس از ورود، عین ساختار هدر صفحات اصلی سایت:
// نوار بالای صفحه، سربرگ برند و جست‌وجو، نوار سفید دپارتمان‌ها؛
// عنوان صفحه و ابزارهای نقش در نوار روشن زیر آن می‌آید.
export const PANEL_HEADER_CSS = `
.panel-site-header{margin:0 0 18px}
.panel-utility{background:#013765;color:#e6f0f7;border-bottom:1px solid rgba(255,255,255,.15);font-size:11px}
.panel-utility-inner{width:min(1200px,calc(100% - 40px));margin:auto;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:5px 0}
.panel-utility a{color:#daa521;text-decoration:none}
.site-masthead{background:#013765!important;color:#fff;border-bottom:3px solid #daa521;padding:0!important;display:block!important;overflow:hidden}
.site-masthead-inner{width:min(1200px,calc(100% - 40px));margin:0 auto;padding:14px 0;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;box-sizing:border-box}
.site-brand{display:flex;align-items:center;gap:6px;color:#fff;text-decoration:none;min-width:0}
.site-brand img{width:52px;height:52px;flex:0 0 52px;object-fit:contain}
.site-brand-text{display:flex;flex-direction:column;line-height:1.4;min-width:0}
.site-brand-text strong{font-size:16px;color:#fff;white-space:nowrap}
.site-brand-text small{font-size:11px;color:#cfe0ee;white-space:nowrap}
.site-brand-en{display:flex;flex-direction:column;line-height:1.4;direction:ltr;text-align:left;min-width:0}
.site-brand-en strong{font-size:15px;color:#fff;white-space:nowrap}
.site-brand-en small{font-size:10px;color:#cfe0ee;white-space:nowrap}
.panel-site-search{display:flex;gap:6px;align-items:center;margin:0;padding:0;flex:1 1 100%}
.panel-site-search input{flex:1;width:auto;min-width:0;background:#fff;border:1px solid #d8d2c4;border-radius:6px;padding:8px 12px;font:12px Vazirmatn,Tahoma,sans-serif;color:#172633;min-height:38px}
.panel-site-search button{background:#daa521;color:#013765;border:0;border-radius:6px;padding:8px 14px;font:700 12px Vazirmatn,Tahoma,sans-serif;cursor:pointer;min-height:38px}
.panel-navbar{background:#fff;color:#22668d;border-bottom:1px solid #e2e8eb}
.panel-navbar-inner{width:min(1200px,calc(100% - 40px));margin:auto;display:flex;align-items:center;justify-content:center;min-height:46px;overflow-x:auto;scrollbar-width:none}
.panel-navbar-inner::-webkit-scrollbar{display:none}
.panel-navbar a{color:#22668d;font-size:13px;padding:10px 15px;border-left:1px solid #eef1f3;white-space:nowrap;text-decoration:none}
.panel-navbar a:hover,.panel-navbar a:focus{background:#fffadd;color:#8a6d1b}
.panel-pagebar{background:#f7f9fb;border-bottom:1px solid #dbe4ef}
.panel-pagebar-inner{width:min(1200px,calc(100% - 40px));margin:auto;padding:12px 0;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.panel-pagebar .masthead-title{min-width:0}
.panel-pagebar h1{font-size:17px;line-height:1.6;margin:0;color:#013765;overflow-wrap:anywhere}
.panel-pagebar p{margin:0;color:#64748c;font-size:12px;line-height:1.8;overflow-wrap:anywhere}
.panel-pagebar .header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.panel-pagebar .header-actions>*{min-width:0}
.panel-pagebar #role-switch{display:flex;align-items:center;gap:8px;min-width:0}
.panel-pagebar #role-switch label{white-space:nowrap;color:#013765;font-weight:700}
.panel-pagebar #role-switch select{min-width:0;max-width:100%;background:#fff;color:#172633;border:1px solid #dbe4ef}
@media(max-width:700px){
 .panel-utility-inner,.site-masthead-inner,.panel-navbar-inner,.panel-pagebar-inner{width:calc(100% - 28px)}
 .panel-utility{font-size:10px}
 .site-brand-en{display:none}
 .site-masthead-inner{gap:10px}
 .site-brand img{width:48px;height:48px;flex-basis:48px}
 .site-brand-text strong{font-size:14px}
 .panel-navbar-inner{justify-content:flex-start;min-height:44px}
 .panel-navbar a{font-size:12px;padding:9px 11px}
 .panel-pagebar-inner{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-items:stretch}
 .panel-pagebar h1{font-size:16px}
 .panel-pagebar .header-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%}
 .panel-pagebar .header-actions:empty{display:none}
 .panel-pagebar #role-switch{grid-column:1/-1;width:100%}
 .panel-pagebar #role-switch select{flex:1 1 auto;width:100%}
 .panel-pagebar .header-actions .btn,.panel-pagebar .header-actions button{width:100%;min-height:46px;padding-inline:8px;white-space:normal;text-align:center}
 .panel-pagebar .header-actions .user-chip{justify-content:center;min-height:46px;overflow-wrap:anywhere;text-align:center}
 .panel-pagebar .header-actions .role-view{display:flex;align-items:center;gap:8px;grid-column:1/-1;min-width:0}
 .panel-pagebar .header-actions .role-view select{flex:1 1 auto;min-width:0;width:100%}
}
`;
export function panelHeader(title, subtitle, actionsHtml = "") {
  return `<div class="panel-site-header" data-header-version="main-site-20261222">
<div class="panel-utility"><div class="panel-utility-inner"><span>رسانه‌ای برای حقوق ملت و جامعه</span><span>فصل سوم قانون اساسی؛ حقوق ملت <a href="/chapter-three">بیشتر بخوانید</a></span></div></div>
<header class="site-masthead"><div class="site-masthead-inner">
<a class="site-brand" href="/" aria-label="فصل سوم، صفحه اصلی"><img src="/advocate-scales.png" alt="ترازوی عدالت و کتاب — فصل سوم" width="52" height="52"><span class="site-brand-text"><strong>فصل سوم</strong><small>پایگاه خبری حقوق ملت</small></span></a>
<span class="site-brand-en" dir="ltr"><strong>Third Chapter News Agency</strong><small>Voicing Civil Rights, Tracking Social Issues</small></span>
<form class="panel-site-search" action="/" method="get" role="search"><input name="q" type="search" placeholder="جست‌وجو در خبرها" aria-label="جست‌وجو در خبرها"><button type="submit">جست‌وجو</button></form>
</div></header>
<nav class="panel-navbar" aria-label="دپارتمان‌های خبری"><div class="panel-navbar-inner"><a href="/desk/rights">حقوق شهروندی</a><a href="/desk/society">حقوق و جامعه</a><a href="/desk/education-public">آموزش حقوقی</a><a href="/desk/economy">حقوق کسب‌وکار و اقتصاد</a><a href="/desk/multimedia">چندرسانه‌ای</a><a href="/desk/world">بین‌الملل</a><a href="/desk/daily-report">گزارش روز</a><a href="/articles">مقالات</a></div></nav>
<div class="panel-pagebar"><div class="panel-pagebar-inner"><div class="masthead-title"><h1>${title}</h1><p>${subtitle}</p></div><div class="header-actions">${actionsHtml}</div></div></div>
</div>`;
}
