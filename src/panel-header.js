// هدر پنل مدیریت فصل سوم؛ جدا از قالب سایت خبری.
// بدون جست‌وجوی خبر و منوی دپارتمان‌های خبری: نوار زیر برند فقط
// بخش‌های قابل دسترس نقش فعال را نشان می‌دهد و نوار اضافه زیر هدر نیست.
export const PANEL_HEADER_CSS = `
.panel-site-header{margin:0 0 18px}
.site-masthead{background:#013765!important;color:#fff;border-bottom:3px solid #daa521;padding:0!important;display:block!important;overflow:hidden}
.site-masthead-inner{width:min(1200px,calc(100% - 40px));margin:0 auto;padding:calc(14px + env(safe-area-inset-top,0px)) 0 14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;box-sizing:border-box}
.site-brand{display:flex;align-items:center;gap:6px;color:#fff;text-decoration:none;min-width:0}
.site-brand img{width:52px;height:52px;flex:0 0 52px;object-fit:contain}
.site-brand-text{display:flex;flex-direction:column;line-height:1.4;min-width:0}
.site-brand-text strong{font-size:16px;color:#fff;white-space:nowrap}
.site-brand-text small{font-size:11px;color:#cfe0ee;white-space:nowrap}
.panel-masthead-title{min-width:0;flex:1 1 220px}
.panel-masthead-title h1{font-size:17px;line-height:1.6;margin:0;color:#fff;overflow-wrap:anywhere}
.panel-masthead-title p{margin:0;color:#cfe0ee;font-size:12px;line-height:1.8;overflow-wrap:anywhere}
.site-masthead .header-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.site-masthead .header-actions>*{min-width:0}
.site-masthead #role-switch{display:flex;align-items:center;gap:8px;min-width:0;color:#fff}
.site-masthead #role-switch label{white-space:nowrap;color:#fff;font-weight:700}
.site-masthead #role-switch select,.site-masthead #active-role-select,.site-masthead .role-view-select{min-width:0;max-width:100%;background:#fff!important;color:#013765!important;border:2px solid #daa521;border-radius:12px;font-weight:800;opacity:1}
.site-masthead #role-switch option,.site-masthead .role-view-select option{background:#fff;color:#013765}
.site-masthead .role-view{color:#fff;font-weight:700}
.site-masthead .active-role-label{background:#fff;color:#013765;border:2px solid #daa521;border-radius:12px;padding:8px 14px;font-weight:800;display:inline-flex;align-items:center;min-height:46px}
.panel-access-nav{background:#fff;color:#22668d;border-bottom:1px solid #e2e8eb;min-height:47px}
.panel-access-nav[hidden]{display:none}
.panel-access-nav-inner{width:min(1200px,calc(100% - 40px));margin:auto;display:flex;align-items:center;justify-content:center;min-height:46px;overflow-x:auto;scrollbar-width:none}
.panel-access-nav-inner::-webkit-scrollbar{display:none}
.panel-access-nav a{color:#22668d;font-size:13px;padding:10px 15px;border-left:1px solid #eef1f3;white-space:nowrap;text-decoration:none}
.panel-access-nav a:hover,.panel-access-nav a:focus{background:#fffadd;color:#8a6d1b}
.panel-access-nav a[aria-current="page"]{background:#daa521;color:#013765;font-weight:800}
@media(max-width:700px){
 .site-masthead-inner,.panel-access-nav-inner{width:calc(100% - 28px)}
 .site-masthead-inner{gap:8px 10px;padding-top:calc(30px + env(safe-area-inset-top,0px))}
 .site-brand{flex:0 0 auto}
 .site-brand img{width:44px;height:44px;flex-basis:44px}
 .site-brand-text strong{font-size:14px}
 .panel-masthead-title{flex:1 1 0;min-width:0}
 .panel-masthead-title h1{font-size:15px;line-height:1.5}
 .panel-masthead-title p{font-size:11px;line-height:1.6}
 .site-masthead .header-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;width:100%}
 .site-masthead .header-actions:empty{display:none}
 .site-masthead #role-switch{grid-column:1/-1;width:100%}
 .site-masthead #role-switch select{flex:1 1 auto;width:100%}
 .site-masthead .header-actions .btn,.site-masthead .header-actions button{width:100%;min-height:46px;padding-inline:8px;white-space:normal;text-align:center}
 .site-masthead .header-actions .user-chip{justify-content:center;min-height:46px;overflow-wrap:anywhere;text-align:center}
 .site-masthead .header-actions .role-view{display:flex;align-items:center;gap:8px;grid-column:1/-1;min-width:0}
 .site-masthead .header-actions .role-view select{flex:1 1 auto;min-width:0;width:100%}
 .panel-access-nav{min-height:89px}
 .panel-access-nav-inner{justify-content:center;min-height:88px;flex-wrap:wrap;overflow-x:visible}
 .panel-access-nav a{font-size:12px;padding:9px 11px;flex:1 1 auto;text-align:center}
 .site-masthead #role-switch select,.site-masthead #active-role-select,.site-masthead .role-view-select{font-size:16px}
}
`;
// بخش‌های قابل دسترس از داده واقعی نقش فعال (/api/members/me) ساخته
// می‌شود تا هیچ نقشی بخش اضافه یا کم نبیند.
export const PANEL_HEADER_JS = `<script>
(function(){
if(window.renderPanelAccessNav)return;
window.renderPanelAccessNav=function(){
 var nav=document.querySelector(".panel-access-nav");if(!nav)return;
 var inner=nav.querySelector(".panel-access-nav-inner");if(inner)inner.innerHTML="";nav.hidden=false;nav.setAttribute("aria-busy","true");
 var seq=(window.__panelNavSeq=(window.__panelNavSeq||0)+1);
 var token=null,role=null;
 try{token=sessionStorage.getItem("t");role=localStorage.getItem("fasl3-active-role")||sessionStorage.getItem("active-role")}catch(e){}
 var headers={};if(token)headers.Authorization="Bearer "+token;if(role)headers["x-active-role"]=role;
 fetch("/api/members/me",{credentials:"same-origin",cache:"no-store",headers:headers})
 .then(function(r){return r.ok?r.json():null})
 .then(function(d){
  if(seq!==window.__panelNavSeq)return;
  if(!d){nav.hidden=true;nav.removeAttribute("aria-busy");return}
  var links=[["پیشخوان من","/panel/members"]];
  if(d.can_access_editorial)links.push(["بخش تحریریه","/panel/dashboard"]);
  // این گزینه در منوی نقش «مدیر ارشد» نمایش داده می‌شود؛
  // ورود به صفحه نیز همان نقش را به‌صورت امن و قابل اعتبارسنجی منتقل می‌کند.
  if(d.active_role==="admin")links.push(["تولید کلیپ تحلیلی","/panel/video?role=admin"]);
  if(d.can_access_finance_management)links.push(["مدیریت مالی","/panel/finance#summary"]);
  links.push(["مالی من","/panel/finance#my-articles"]);
  links.push(["ثبت هزینه ایاب‌وذهاب و مأموریت","/panel/finance#my-expense"]);
  links.push(["تیکتینگ","/panel/tickets"]);
  var path=window.location.pathname,hash=window.location.hash||"";
  nav.querySelector(".panel-access-nav-inner").innerHTML=links.map(function(l){
   var parts=l[1].split("#"),linkHash=parts[1]?"#"+parts[1]:"";
   var current=path===parts[0]&&hash===linkHash;
   return '<a href="'+l[1]+'"'+(current?' aria-current="page"':'')+'>'+l[0]+"</a>";
  }).join("");
  nav.hidden=false;nav.removeAttribute("aria-busy");
 }).catch(function(){if(seq!==window.__panelNavSeq)return;nav.hidden=true;nav.removeAttribute("aria-busy")});
};
document.addEventListener("change",function(e){
 if(!e.target||!e.target.matches||!e.target.matches("#active-role-select,.role-view-select"))return;
 var nav=document.querySelector(".panel-access-nav");if(!nav)return;
 var inner=nav.querySelector(".panel-access-nav-inner");
 if(inner){Array.prototype.forEach.call(inner.querySelectorAll("a"),function(a){a.setAttribute("aria-disabled","true");a.style.pointerEvents="none"});inner.innerHTML=""}
 nav.hidden=false;nav.setAttribute("aria-busy","true");
 setTimeout(window.renderPanelAccessNav,0);
},true);
window.addEventListener("hashchange",function(){
 var nav=document.querySelector(".panel-access-nav");if(!nav)return;
 Array.prototype.forEach.call(nav.querySelectorAll(".panel-access-nav-inner a"),function(a){
  var u=new URL(a.href,window.location.origin);
  if(u.pathname===window.location.pathname&&(u.hash||"")===(window.location.hash||""))a.setAttribute("aria-current","page");
  else a.removeAttribute("aria-current");
 });
});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",window.renderPanelAccessNav);
else window.renderPanelAccessNav();
})();
</script>`;
export function panelHeader(title, subtitle, actionsHtml = "") {
  return `<div class="panel-site-header" data-header-version="management-20261222">
<header class="site-masthead"><div class="site-masthead-inner">
<a class="site-brand" href="/panel/members" aria-label="فصل سوم، پیشخوان مدیریت"><img src="/advocate-scales.png" alt="ترازوی عدالت و کتاب — فصل سوم" width="52" height="52"><span class="site-brand-text"><strong>فصل سوم</strong><small>پنل مدیریت</small></span></a>
<div class="panel-masthead-title"><h1>${title}</h1><p>${subtitle}</p></div>
<div class="header-actions">${actionsHtml}</div>
</div></header>
<nav class="panel-access-nav" aria-label="بخش‌های قابل دسترس" aria-busy="true"><div class="panel-access-nav-inner"></div></nav>
</div>${PANEL_HEADER_JS}`;
}
