// هدر مشترک صفحات پس از ورود، هم‌طرح با هدر صفحات اصلی سایت.
export const PANEL_HEADER_CSS = `
.site-masthead{background:#013765!important;color:#fff;border-bottom:3px solid #daa521;padding:0!important;display:block!important;overflow:hidden}
.site-masthead-inner{max-width:1120px;margin:0 auto;padding:14px 16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;box-sizing:border-box}
.site-brand{display:flex;align-items:center;gap:6px;color:#fff;text-decoration:none;min-width:0}
.site-brand img{width:52px;height:52px;flex:0 0 52px;object-fit:contain}
.site-brand-text{display:flex;flex-direction:column;line-height:1.4;min-width:0}
.site-brand-text strong{font-size:16px;color:#fff;white-space:nowrap}
.site-brand-text small{font-size:11px;color:#cfe0ee;white-space:nowrap}
.site-brand-en{display:flex;flex-direction:column;line-height:1.4;direction:ltr;text-align:left;min-width:0}
.site-brand-en strong{font-size:15px;color:#fff;white-space:nowrap}
.site-brand-en small{font-size:10px;color:#cfe0ee;white-space:nowrap}
.site-masthead .masthead-page{flex:1 1 100%;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;min-width:0}
.site-masthead .masthead-title{min-width:0}
.site-masthead .masthead-page h1{font-size:17px;line-height:1.6;margin:0;color:#fff;overflow-wrap:anywhere}
.site-masthead .masthead-page p{margin:0;color:#cfe0ee;font-size:12px;line-height:1.8;overflow-wrap:anywhere}
.site-masthead .header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.site-masthead .header-actions>*{min-width:0}
.site-masthead #role-switch{display:flex;align-items:center;gap:8px;min-width:0}
.site-masthead #role-switch label{white-space:nowrap;color:#fff}
.site-masthead #role-switch select{min-width:0;max-width:100%}
@media(max-width:700px){
 .site-brand-en{display:none}
 .site-masthead-inner{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;padding:12px 14px}
 .site-brand{justify-self:start}
 .site-brand img{width:44px;height:44px;flex-basis:44px}
 .site-brand-text strong{font-size:15px}
 .site-masthead .masthead-page{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-items:stretch}
 .site-masthead .masthead-page h1{font-size:16px}
 .site-masthead .masthead-page p{font-size:12px}
 .site-masthead .header-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%}
 .site-masthead .header-actions:empty{display:none}
 .site-masthead #role-switch{grid-column:1/-1;width:100%}
 .site-masthead #role-switch select{flex:1 1 auto;width:100%}
 .site-masthead .header-actions .btn,.site-masthead .header-actions button{width:100%;min-height:46px;padding-inline:8px;white-space:normal;text-align:center}
 .site-masthead .header-actions .user-chip{justify-content:center;min-height:46px;overflow-wrap:anywhere;text-align:center}
 .site-masthead .header-actions .role-view{display:flex;align-items:center;gap:8px;grid-column:1/-1;min-width:0}
 .site-masthead .header-actions .role-view select{flex:1 1 auto;min-width:0;width:100%}
}
`;
export function panelHeader(title, subtitle, actionsHtml = "") {
  return `<header class="site-masthead"><div class="site-masthead-inner">
<a class="site-brand" href="/" aria-label="فصل سوم، صفحه اصلی"><img src="/advocate-scales.png" alt="ترازوی عدالت و کتاب — فصل سوم" width="52" height="52"><span class="site-brand-text"><strong>فصل سوم</strong><small>پایگاه خبری حقوق ملت</small></span></a>
<span class="site-brand-en" dir="ltr"><strong>Third Chapter News Agency</strong><small>Voicing Civil Rights, Tracking Social Issues</small></span>
<div class="masthead-page"><div class="masthead-title"><h1>${title}</h1><p>${subtitle}</p></div><div class="header-actions">${actionsHtml}</div></div>
</div></header>`;
}
