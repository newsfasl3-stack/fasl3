// هدر مشترک صفحات پس از ورود، هم‌طرح با هدر صفحات اصلی سایت.
export const PANEL_HEADER_CSS = `
.site-masthead{background:#013765!important;color:#fff;border-bottom:3px solid #daa521}
.site-masthead-inner{max-width:1120px;margin:0 auto;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
.site-brand{display:flex;align-items:center;gap:6px;color:#fff;text-decoration:none;min-width:0}
.site-brand img{width:52px;height:52px;flex:0 0 52px;object-fit:contain}
.site-brand-text{display:flex;flex-direction:column;line-height:1.4}
.site-brand-text strong{font-size:16px;color:#fff;white-space:nowrap}
.site-brand-text small{font-size:11px;color:#cfe0ee;white-space:nowrap}
.site-brand-en{display:flex;flex-direction:column;line-height:1.4;direction:ltr;text-align:left}
.site-brand-en strong{font-size:15px;color:#fff;white-space:nowrap}
.site-brand-en small{font-size:10px;color:#cfe0ee;white-space:nowrap}
.site-masthead .masthead-page{flex:1 1 100%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.site-masthead .masthead-page h1{font-size:17px;margin:0;color:#fff}
.site-masthead .masthead-page p{margin:0;color:#cfe0ee;font-size:12px}
.site-masthead .header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
@media(max-width:700px){.site-brand-en{display:none}.site-brand img{width:48px;height:48px;flex-basis:48px}.site-masthead-inner{padding:12px 14px}.site-masthead .masthead-page{align-items:stretch}.site-masthead .header-actions{width:100%}}
`;
export function panelHeader(title, subtitle, actionsHtml = "") {
  return `<header class="site-masthead"><div class="site-masthead-inner">
<a class="site-brand" href="/" aria-label="فصل سوم، صفحه اصلی"><img src="/advocate-scales.png" alt="ترازوی عدالت و کتاب — فصل سوم" width="52" height="52"><span class="site-brand-text"><strong>فصل سوم</strong><small>پایگاه خبری حقوق ملت</small></span></a>
<span class="site-brand-en" dir="ltr"><strong>Third Chapter News Agency</strong><small>Voicing Civil Rights, Tracking Social Issues</small></span>
<div class="masthead-page"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="header-actions">${actionsHtml}</div></div>
</div></header>`;
}
