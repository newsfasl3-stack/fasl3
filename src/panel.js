import { PANEL_HEADER_CSS, PANEL_HEADER_JS, panelHeader } from "./panel-header.js";
// Independent panel pages: keep submenu URLs bookmarkable and refresh-safe.
// Panel runtime refresh: radar department coverage and pending-score labels.
export const PANEL_HTML = String.raw`<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>پنل تحریریه فصل سوم</title>
<style>
:root{color-scheme:light;--bg:#fffadd;--surface:#fff;--surface2:#8ecdde;--ink:#17263d;--mut:#6d7d94;--line:#e0e6ef;--accent:#22668d;--accent-soft:#ffcc70;--accent-ink:#fff;--danger:#b42318;--shadow:0 8px 28px rgba(22,39,51,.055);--radius:16px}
:root[data-theme="navy"]{--bg:#fffadd;--surface:#fff;--surface2:#8ecdde;--ink:#17263d;--mut:#6d7d94;--line:#e0e6ef;--accent:#22668d;--accent-soft:#ffcc70;--accent-ink:#fff}
:root[data-theme="graphite"]{--bg:#e0d9cf;--surface:#e2e3de;--surface2:#cdc7bb;--ink:#464543;--mut:#787a79;--line:#b1b7b7;--accent:#464543;--accent-soft:#ae9473;--accent-ink:#fff}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.85 system-ui,"Segoe UI",Tahoma,sans-serif}button,input,select,textarea{font:inherit}
#app{min-height:100vh;max-width:1600px;margin:0 auto;padding:0 26px 36px}
header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px 14px;min-width:0;padding:20px 0;margin-bottom:22px;border-bottom:1px solid var(--line)}
header h1{font-size:20px;line-height:1.4;margin:0;font-weight:800;white-space:nowrap}.brand-text{min-width:0}.brand-text .mut{display:block;white-space:nowrap}.mut,.meta{color:var(--mut);font-size:12px}.meta{display:flex;flex-wrap:wrap;gap:8px 14px}
.brand{display:flex;align-items:center;gap:12px;flex:0 1 auto;min-width:0}.brand-mark{width:42px;height:42px;border-radius:14px;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-size:19px;font-weight:900}.header-actions{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;justify-content:flex-end;flex-wrap:wrap}.header-actions .btn{flex:0 0 auto;white-space:nowrap}.user-chip{display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:6px 12px;color:var(--mut)}.user-dot{width:8px;height:8px;border-radius:50%;background:#244c7a}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:17px;margin-bottom:13px;display:flex;flex-direction:column;gap:10px;box-shadow:var(--shadow)}.card p{margin:0}.row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.bar{display:flex;gap:9px;flex-wrap:wrap;margin-bottom:16px;align-items:center}
.btn{background:var(--accent);color:var(--accent-ink);border:1px solid var(--accent);border-radius:10px;padding:9px 16px;font-weight:650;cursor:pointer}.btn:hover{filter:brightness(.96)}.btn:disabled{opacity:.55;cursor:wait}.btn.ghost{background:var(--surface);color:var(--accent);border:1px solid var(--line)}.btn.danger{background:var(--surface);color:#b3261e;border:1px solid #e5b4b0;min-height:44px}.btn.danger:hover{background:#fdf1f0;filter:none}.publish-success-card{border-color:#9fd3ae;background:#f2fbf4}.publish-success-card .bar{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.publish-success-card .publish-success-link{text-decoration:none;display:inline-flex;align-items:center}
input,select,textarea{font:inherit;color:var(--ink);background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;width:100%;outline:none;min-height:42px}input[type="checkbox"]{appearance:auto;-webkit-appearance:checkbox;width:20px;min-width:20px;height:20px;min-height:20px;padding:0;margin:0;flex:0 0 20px;accent-color:var(--accent);cursor:pointer}input[type="radio"]{appearance:auto;-webkit-appearance:radio;width:20px;min-width:20px;height:20px;min-height:20px;padding:0;margin:0;flex:0 0 20px;accent-color:var(--accent);cursor:pointer}.pub-choices{display:flex;flex-direction:column;gap:8px}.pub-choice{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface2);cursor:pointer;line-height:1.7}.pub-choice:has(input:checked){border-color:var(--accent);background:var(--accent-soft);font-weight:700}.pub-schedule{display:flex;flex-direction:column;gap:5px;width:100%;padding-inline-start:42px}.pub-schedule span{font-size:12px;color:var(--mut);font-weight:650}.pub-schedule input{width:100%}.pub-schedule input:disabled{opacity:.55}label.row{justify-content:flex-start;align-items:center;gap:9px;cursor:pointer}input:focus,select:focus,textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}textarea{resize:vertical}.bar select{width:auto;flex:1;min-width:145px}.role-view{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:650;color:var(--mut);white-space:nowrap}.role-view-select{width:auto;min-width:150px;max-width:100%;min-height:40px;padding:7px 10px}.role-view-tag{align-self:center}@media(max-width:850px){.role-view{order:3;flex:1 1 100%;width:100%}.role-view-select{flex:1 1 auto;min-width:0;width:auto}}.f{display:flex;flex-direction:column;gap:5px}.f span{font-size:12px;color:var(--mut);font-weight:650}.role-picker{position:relative}.role-picker>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface2);cursor:pointer;color:var(--ink)}.role-picker>summary::-webkit-details-marker{display:none}.role-picker>summary:after{content:"⌄";color:var(--mut);font-size:16px}.role-picker[open]>summary{border-color:var(--accent);border-radius:10px 10px 0 0}.role-picker-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:9px;border:1px solid var(--line);border-top:0;border-radius:0 0 10px 10px;background:var(--surface);max-height:230px;overflow:auto}.role-picker-options label{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 8px;border-radius:8px;cursor:pointer}.role-picker-options label:hover{background:var(--surface2)}.role-picker-options input{width:18px;min-width:18px;min-height:18px;height:18px;padding:0;accent-color:var(--accent)}.role-selected{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.role-selected:empty{display:none}.role-selected .tag{background:var(--accent-soft);color:var(--accent);border-color:transparent}.role-picker-help{font-size:11px;color:var(--mut);margin-top:5px}@media(max-width:560px){.role-picker-options{grid-template-columns:1fr}}
.jdt{width:100%}.jdt-field{width:100%;min-height:48px;display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;color:var(--ink);font:inherit;cursor:pointer;text-align:right}.jdt-field:disabled{opacity:.55;cursor:not-allowed}.jdt-field .jdt-ph{color:var(--mut)}.jdt-pop{margin-top:8px;background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px;box-shadow:var(--shadow)}.jdt-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.jdt-title{font-weight:800}.jdt-nav{width:44px;height:44px;border:1px solid var(--line);border-radius:10px;background:var(--surface2);color:var(--accent);font-size:18px;cursor:pointer}.jdt-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.jdt-dow{text-align:center;font-size:11px;color:var(--mut);font-weight:700;padding:4px 0}.jdt-day{min-height:44px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--ink);font:inherit;cursor:pointer;padding:0}.jdt-day:hover{border-color:var(--line)}.jdt-day.today{border-color:var(--accent);color:var(--accent);font-weight:800}.jdt-day.sel{background:var(--accent);color:var(--accent-ink);font-weight:800}.jdt-day:disabled{opacity:.35;cursor:not-allowed}.jdt-time{display:flex;align-items:center;gap:8px;margin-top:10px}.jdt-time select{flex:1;min-height:48px;text-align:center}.jdt-time span{color:var(--mut);font-size:12px;font-weight:650}.jdt-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}.jdt-actions .btn{flex:1;min-height:48px}.jdt-err{color:var(--danger);font-size:12px;margin-top:8px;min-height:1em}
.tag{font-size:11px;border:1px solid var(--line);background:var(--surface2);border-radius:999px;padding:3px 10px;color:var(--mut);white-space:nowrap}
main{min-width:0;max-width:1160px;margin:0 auto}.workspace{display:grid;grid-template-columns:224px minmax(0,1fr);gap:22px;align-items:start}.sidebar{position:sticky;top:18px;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:12px;box-shadow:var(--shadow)}.sidebar-label{font-size:11px;color:var(--mut);font-weight:800;padding:9px 12px 7px}.sidebar nav{display:flex;flex-direction:column;gap:4px}.sidebar nav button{width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:10px 12px;border:0;border-radius:10px;background:transparent;color:var(--mut);font:inherit;cursor:pointer}.sidebar nav button:before{content:"";width:7px;height:7px;border-radius:50%;background:var(--line);flex:0 0 7px}.sidebar nav button.on{background:var(--accent-soft);color:var(--accent);font-weight:800}.sidebar nav button.on:before{background:var(--accent)}
.content-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 16px}.journey{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px;margin:0 0 14px;box-shadow:var(--shadow)}.journey-path{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11px;color:var(--mut);margin-bottom:10px}.journey-steps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.journey-step{border:1px solid var(--line);background:var(--surface2);color:var(--mut);border-radius:9px;padding:7px 5px;text-align:center;font-size:11px;line-height:1.6}.journey-step.done{border-color:var(--accent);color:var(--accent)}.journey-step.current{background:var(--accent);color:#fff;border-color:var(--accent);font-weight:800}.journey-step:disabled{opacity:.55}.chat-layout{display:grid;grid-template-columns:230px minmax(0,1fr);gap:12px}.chat-contacts{display:flex;flex-direction:column;gap:6px}.chat-thread{min-height:320px;max-height:55vh;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:12px;background:var(--surface2);border:1px solid var(--line);border-radius:12px}.chat-msg{max-width:85%;padding:9px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--line);white-space:pre-wrap;overflow-wrap:anywhere}.chat-msg.mine{align-self:flex-start;background:var(--accent-soft);border-color:var(--accent-soft)}.chat-compose{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}.chat-compose textarea{min-height:48px}@media(max-width:650px){.journey-steps{grid-template-columns:repeat(3,minmax(0,1fr))}.chat-layout{grid-template-columns:1fr}.chat-contacts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}.content-head h2{font-size:19px;margin:0;font-weight:800}.content-head p{margin:3px 0 0;color:var(--mut);font-size:12px}
#toast{position:fixed;top:calc(10px + env(safe-area-inset-top));bottom:auto;right:50%;transform:translateX(50%);pointer-events:none;background:var(--ink);color:#fff;padding:8px 14px;border-radius:11px;display:none;z-index:99;max-width:min(88vw,360px);font-size:12px;line-height:1.7;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.18)}#toast.bad{background:var(--danger);color:#fff}.auth-shell{max-width:460px;margin:9vh auto 0}.auth-brand{text-align:center;margin-bottom:22px}.auth-brand .brand-mark{margin:0 auto 12px;width:54px;height:54px;font-size:23px}.auth-brand h1{font-size:23px}
/* Mobile Safari zooms the page when a focused input uses text smaller than 16px. Keep the login viewport steady while the keyboard opens. */
@media(max-width:650px){.auth-shell{margin:24px auto 0;padding-bottom:24px}.auth-shell input{font-size:16px;min-height:48px}}
@media(max-width:850px){#app{padding:0 16px 30px}.workspace{grid-template-columns:1fr}.sidebar{position:static}.sidebar nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.sidebar nav button{justify-content:flex-start;font-size:12px;padding:9px 8px}.sidebar-label{padding-top:4px}}
@media(max-width:560px){#app{padding:0 12px 22px}header{padding:14px 0;margin-bottom:15px}header h1{font-size:17px}.brand-mark{width:36px;height:36px;border-radius:11px}.header-actions .user-chip{display:none}.workspace{gap:12px}.sidebar{padding:8px;border-radius:14px}.sidebar nav{grid-template-columns:repeat(2,minmax(0,1fr))}.sidebar nav button{font-size:12px;padding:8px 7px}.content-head h2{font-size:17px}.card{padding:13px;border-radius:13px}.btn{padding:8px 12px;font-size:13px}.meta{font-size:11px}}

/* منوی دسته‌بندی‌شده و جمع‌شونده */
.sidebar nav{display:flex;flex-direction:column;gap:7px}
.sidebar nav>button,.sidebar .nav-group-items button{width:100%;display:flex;align-items:center;gap:9px;text-align:right;padding:10px 11px;border:0;border-radius:10px;background:transparent;color:var(--mut);font:inherit;cursor:pointer}
.sidebar nav>button:before,.sidebar .nav-group-items button:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--line);flex:0 0 6px}
.sidebar nav>button.on,.sidebar .nav-group-items button.on{background:var(--accent-soft);color:var(--accent);font-weight:800}
.sidebar nav>button.on:before,.sidebar .nav-group-items button.on:before{background:var(--accent)}
.sidebar .nav-group{border:1px solid var(--line);border-radius:11px;overflow:hidden;background:var(--surface)}
.sidebar .nav-group summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 12px;color:var(--ink);font-size:12px;font-weight:750}
.sidebar .nav-group summary::-webkit-details-marker{display:none}
.sidebar .nav-group summary:after{content:"＋";color:var(--mut);font-size:13px}
.sidebar .nav-group[open] summary:after{content:"−"}
.sidebar .nav-group[open] summary{color:var(--accent);background:var(--surface2)}
.sidebar .nav-group-items{display:flex;flex-direction:column;gap:3px;padding:4px 6px 7px}
.sidebar .nav-group-items button{font-size:12px;padding:9px 10px}
@media(max-width:850px){.sidebar nav{display:flex;flex-direction:column;gap:6px}.sidebar nav>button,.sidebar .nav-group-items button{justify-content:flex-start}.sidebar .nav-group-items{display:flex}}
@media(max-width:560px){.sidebar nav{display:flex;flex-direction:column;gap:6px}.sidebar nav>button,.sidebar .nav-group-items button{font-size:12px;padding:9px 10px}}

/* پیشخوان فشرده و نمودارهای آماری */
.dashboard-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 14px}
.ai-alert-icons{display:inline-flex;align-items:center;gap:6px;margin-inline-start:auto}
.ai-alert-icon.available{border-color:#9fd3ae;background:#eefaf1;color:#17663a}.ai-alert-icon{position:relative;display:inline-flex;align-items:center;gap:4px;height:34px;padding:0 9px;border:1px solid #b3261e;border-radius:99px;background:#fdecea;color:#b3261e;font:inherit;font-size:11px;font-weight:800;cursor:pointer}
.ai-alert-icon .ai-alert-glyph{font-size:14px;line-height:1}
.ai-alert-badge{min-width:18px;height:18px;padding:0 4px;display:inline-grid;place-items:center;border-radius:99px;background:#b3261e;color:#fff;font-size:10px;font-weight:800}
.ai-alert-popover{position:relative}
.ai-alert-detail{position:absolute;inset-inline-end:0;top:calc(100% + 6px);z-index:40;width:min(340px,calc(100vw - 32px));border:1px solid #e5b4b0;background:#fff;border-radius:12px;padding:9px 11px;margin:0;font-size:11.5px;line-height:1.75;box-shadow:0 12px 32px rgba(23,38,61,.18)}
.ai-alert-detail strong{color:#b3261e;font-size:12px}
.ai-alert-detail p{margin:2px 0}
.ai-alert-detail details{margin-top:4px}
.ai-alert-detail summary{cursor:pointer;color:#b3261e;font-weight:700}
.ai-alert-raw{direction:ltr;text-align:left;word-break:break-word;font-size:10.5px;max-height:96px;overflow:auto}
.dashboard-metric{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:5px;text-align:right;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);cursor:pointer;box-shadow:none}
.dashboard-metric .mut{font-size:11px;line-height:1.5;min-height:30px}
.dashboard-metric-value{font-size:21px;line-height:1.2;font-variant-numeric:tabular-nums}
.dashboard-metric-track,.dashboard-bar-track{display:block;width:100%;height:5px;border-radius:9px;overflow:hidden;background:var(--surface2)}
.dashboard-metric-track>span,.dashboard-bar-track>span{display:block;height:100%;border-radius:9px;background:var(--accent)}
.dashboard-chart{padding:12px 14px;margin:0 0 14px;border:1px solid var(--line);border-radius:13px;background:var(--surface)}
.dashboard-chart-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;font-size:13px}
.dashboard-chart-head .mut{font-size:11px}
.dashboard-bar-row{display:grid;grid-template-columns:minmax(105px,1.1fr) minmax(50px,2fr) 38px;align-items:center;gap:9px;margin:9px 0}
.dashboard-bar-label{font-size:11px;line-height:1.5;color:var(--ink)}
.dashboard-bar-track{height:8px}
.dashboard-bar-value{text-align:left;font-size:12px;font-variant-numeric:tabular-nums}
.publication-stepper{padding:12px 14px;margin:0 0 14px;border:1px solid var(--line);border-radius:13px;background:var(--surface)}
.publication-stepper-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;font-size:13px}
.publication-steps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}
.publication-step{min-width:0;min-height:57px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:7px 4px;border:1px solid var(--line);border-radius:10px;background:var(--surface2);color:var(--ink);cursor:pointer;font:inherit}
.publication-step-number{width:21px;height:21px;display:grid;place-items:center;border-radius:50%;background:var(--accent);color:white;font-size:11px;font-weight:800}
.publication-step strong{font-size:10px;line-height:1.5;text-align:center}
.publication-stepper-note{margin:9px 0 0;color:var(--mut);font-size:10px;line-height:1.7}
@media(max-width:600px){.dashboard-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.dashboard-metric{padding:8px}.dashboard-metric .mut{font-size:10px;min-height:30px}.dashboard-metric-value{font-size:18px}.dashboard-bar-row{grid-template-columns:minmax(90px,1.1fr) minmax(35px,2fr) 34px;gap:6px}.dashboard-bar-label{font-size:10px}.publication-steps{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.publication-step{min-height:53px}}

/* میز واحد: نوار پیشرفت هفت‌مرحله‌ای و اولویت اقدام */
.workflow-progress{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:8px 0 4px}
.workflow-progress-step{min-width:0;padding:6px 2px;border:1px solid var(--line);border-radius:8px;background:var(--surface2);color:var(--mut);text-align:center;font-size:10px;line-height:1.45}
.workflow-progress-step.done{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.workflow-progress-step.current{background:var(--accent);border-color:var(--accent);color:#fff;font-weight:800}
.workflow-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 14px}
.workflow-summary-item{padding:10px;border:1px solid var(--line);border-radius:11px;background:var(--surface);min-width:0;text-align:right;color:var(--ink);font:inherit;cursor:pointer;transition:border-color .15s,box-shadow .15s}.workflow-summary-item:hover{border-color:#1769d2;box-shadow:0 5px 16px rgba(23,105,210,.09)}.workflow-summary-item small{display:block;margin-top:5px;font-size:10px;color:var(--mut)}
.workflow-summary-item strong{display:block;font-size:20px;line-height:1.4;font-variant-numeric:tabular-nums}
.workflow-summary-item span{font-size:11px;color:var(--mut)}
.workflow-action-list{display:grid;gap:7px}
.workflow-action-item{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 11px;border:1px solid var(--line);border-radius:10px;background:var(--surface2)}
.workflow-action-item strong{font-size:12px;min-width:0;overflow-wrap:anywhere}
@media(max-width:600px){.workflow-progress{grid-template-columns:repeat(4,minmax(0,1fr))}.workflow-progress-step{font-size:9px}.workflow-summary{grid-template-columns:repeat(2,minmax(0,1fr))}.workflow-action-item{align-items:flex-start;flex-direction:column}}

/* بازطراحی پوسته آبی مدرن؛ بدون تغییر در منطق یا داده‌های پنل */
:root{
 color-scheme:light;
 --bg:#f3f7fc;--surface:#fff;--surface2:#f7faff;--ink:#172b4d;--mut:#73839b;
 --line:#e4ebf5;--accent:#1769d2;--accent-soft:#eaf3ff;--accent-ink:#fff;
 --danger:#c43c48;--shadow:0 10px 30px rgba(25,65,115,.07);--radius:17px
}
body{background:linear-gradient(180deg,#edf5ff 0,#f6f9fd 240px,var(--bg) 100%);color:var(--ink)}
#app{max-width:1680px;padding:0 30px 42px}
header{padding:18px 22px;margin:18px 0 22px;background:rgba(255,255,255,.92);border:1px solid #e3ecf8;border-radius:20px;box-shadow:0 8px 26px rgba(28,74,130,.06)}
.brand-mark{background:#013765;border-radius:14px;box-shadow:0 7px 16px rgba(1,55,101,.25);padding:5px;box-sizing:border-box;flex:0 0 auto}.brand-mark img{width:100%;height:100%;object-fit:contain;display:block}
header h1{font-size:19px;color:#18365f}
.user-chip{background:#f7faff;border-color:#e4edf8;color:#49617f}
.user-dot{background:#27966b}
.workspace{grid-template-columns:246px minmax(0,1fr);gap:24px}
.sidebar{top:16px;padding:14px;border:1px solid #e4edf8;border-radius:19px;box-shadow:0 10px 28px rgba(28,74,130,.065)}
.sidebar-label{color:#8a9ab0;letter-spacing:.1px;padding:12px 12px 8px}
.sidebar nav{gap:6px}
.sidebar nav>button,.sidebar .nav-group-items button{min-height:43px;padding:9px 12px;border-radius:12px;color:#60748f;transition:background .16s ease,color .16s ease,transform .16s ease}
.sidebar nav>button:hover,.sidebar .nav-group-items button:hover{background:#f1f6fd;color:#1b65bd}
.sidebar nav>button:before,.sidebar .nav-group-items button:before,.sidebar .nav-group summary:before{content:none}
.nav-ico{width:28px;height:28px;flex:0 0 28px;border-radius:9px;background:#f0f5fc;display:inline-grid;place-items:center;color:#5480b6}
.nav-ico svg{width:17px;height:17px;display:block}
.sidebar nav>button.on .nav-ico,.sidebar .nav-group-items button.on .nav-ico{background:#dcecff;color:#1769d2}
.sidebar .nav-group summary{justify-content:flex-start;min-height:44px;padding:8px 10px;border-radius:12px;color:#415a7a}
.sidebar .nav-group[open] summary .nav-ico{background:#dcecff;color:#1769d2}
.sidebar .nav-group summary:after{margin-right:auto}
.sidebar .nav-group{border:1px solid #edf1f7;border-radius:14px;background:#fff;margin:3px 0}
.sidebar .nav-group[open] summary{background:#f5f9ff;color:#1769d2}
.sidebar nav>button.on,.sidebar .nav-group-items button.on{background:#eaf3ff;color:#155fbd;box-shadow:inset -3px 0 #2478df}
.sidebar nav>button.on:before,.sidebar .nav-group-items button.on:before{background:#dcecff;color:#1769d2}
.sidebar select{width:100%;margin-top:5px;border:1px solid #e2eaf5;border-radius:11px;background:#f8fbff;padding:9px 11px;color:#526984}
.content-head{margin:0 0 18px;padding:2px 2px 12px;border-bottom:1px solid #e3ebf5}
.content-head h2{font-size:21px;color:#19395f}
.card{border-color:#e6edf6;border-radius:17px;box-shadow:0 8px 24px rgba(25,65,115,.045);padding:19px}
.btn{border-radius:11px;background:#1769d2;border-color:#1769d2;box-shadow:0 4px 10px rgba(23,105,210,.12)}
.btn.ghost{background:#fff;color:#41658f;border-color:#dfe8f3;box-shadow:none}
input,select,textarea{border-color:#dfe8f3!important;border-radius:11px!important;background:#fff}
.dashboard-metrics{grid-template-columns:repeat(3,minmax(0,1fr));gap:13px;margin-bottom:18px}
.dashboard-metric{position:relative;min-height:122px;justify-content:center;gap:8px;padding:17px 18px 15px 64px;border:1px solid #e5edf7;border-radius:17px;background:#fff;box-shadow:0 7px 22px rgba(31,77,133,.045);transition:transform .16s ease,box-shadow .16s ease}
.dashboard-metric:hover{transform:translateY(-2px);box-shadow:0 12px 26px rgba(31,77,133,.09)}
.dashboard-metric-icon{position:absolute;left:16px;top:18px;width:37px;height:37px;border-radius:12px;background:#eaf3ff;color:#1769d2;display:grid;place-items:center}
.dashboard-metric:nth-child(2) .dashboard-metric-icon{background:#edf8f3;color:#23966b}
.dashboard-metric:nth-child(3) .dashboard-metric-icon{background:#fff5e8;color:#d58b24}
.dashboard-metric:nth-child(4) .dashboard-metric-icon{background:#f3efff;color:#8061ca}
.dashboard-metric:nth-child(5) .dashboard-metric-icon{background:#eaf8fb;color:#2394a8}
.dashboard-metric:nth-child(6) .dashboard-metric-icon{background:#fff0f1;color:#d45a68}
.dashboard-metric:nth-child(7) .dashboard-metric-icon{background:#eaf3ff;color:#1769d2}
.dashboard-metric:nth-child(8) .dashboard-metric-icon{background:#fff5e8;color:#b7791f}
.dashboard-metric .mut{font-size:12px;min-height:0;color:#7789a2}
.dashboard-metric-def{font-size:10.5px;line-height:1.6;color:#93a5bb}
.dashboard-metric-value{font-size:27px;color:#183b67;line-height:1.15}
.dashboard-metric-track{height:6px;background:#edf3fa}
.dashboard-metric-track>span,.dashboard-bar-track>span{background:linear-gradient(90deg,#4b9af0,#1769d2)}
.dashboard-metric-icon svg{width:22px;height:22px}.dashboard-chart,.publication-stepper{padding:18px 19px;margin-bottom:17px;border:1px solid #e5edf7;border-radius:17px;background:#fff;box-shadow:0 7px 22px rgba(31,77,133,.04)}
.dashboard-chart-head{font-size:14px;color:#23466f}
.dashboard-bar-row{margin:12px 0;gap:12px}
.dashboard-bar-track{height:9px;background:#edf3fa}
.dashboard-bar-value{color:#31577f}
.publication-step{border-color:#e5edf7;border-radius:12px;background:#f8fbff}
.publication-step-number{background:#2478df}
.publication-stepper-head{color:#23466f}
.tag{background:#f3f7fc;border-color:#e4ebf5;color:#60748f}
@media(max-width:850px){
 #app{padding:0 16px 30px}
 header{margin:12px 0 16px;padding:14px 16px}
 .workspace{grid-template-columns:1fr;gap:14px}
 .sidebar{position:static}
 .dashboard-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:600px){
 #app{padding:0 11px 22px}
 header{border-radius:15px;padding:12px}
 .workspace{gap:12px}
 .sidebar{padding:9px;border-radius:15px}
 .sidebar nav>button,.sidebar .nav-group-items button{min-height:40px;padding:7px 8px;font-size:11px}
 .nav-ico{width:25px;height:25px;flex-basis:25px}.nav-ico svg{width:15px;height:15px}
 .dashboard-metrics{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .dashboard-metric{min-height:105px;padding:13px 12px 12px 48px}
 .dashboard-metric-icon{left:10px;top:13px;width:30px;height:30px;border-radius:9px}.dashboard-metric-icon svg{width:19px;height:19px}
 .dashboard-metric-value{font-size:23px}
 .dashboard-chart,.publication-stepper{padding:13px;border-radius:14px}
 .content-head h2{font-size:18px}
}

/* مسیر سه‌مرحله‌ای فهرست خبرها: نشانگر غیرتعاملی و مجزای بصری از دکمه‌ها */
.workflow-progress-caption{font-size:10px;font-weight:750;color:var(--mut);margin:2px 0 5px}
.workflow-progress{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:7px 0 3px}
.workflow-progress-step{cursor:default;pointer-events:none;user-select:none;min-height:36px;display:flex;align-items:center;justify-content:center;border-radius:9px;font-weight:650}
.workflow-progress-wrap{padding:10px 11px;border:1px solid var(--line);border-radius:12px;background:var(--surface2)}
.workflow-card-title{background:none;border:0;padding:6px 0;font:inherit;font-weight:700;color:inherit;text-align:right;cursor:pointer;min-height:44px}.workflow-stop-reason{margin:0;padding:8px 10px;border:1px solid #e8c6c6;border-radius:9px;background:#fff7f7;color:#9b3030;font-size:12px}
.workflow-primary-action{align-self:flex-start;min-width:145px;margin-top:3px}
.drafts-delete-bar{position:sticky;top:8px;z-index:20;display:flex;flex-wrap:wrap;align-items:center;gap:9px;padding:11px 12px;margin:0 0 12px;border:1px solid var(--line);border-radius:13px;background:var(--surface);box-shadow:var(--shadow)}
.drafts-delete-bar label{display:flex;align-items:center;gap:7px;min-height:44px;font-weight:750;cursor:pointer}
.drafts-delete-bar input,.draft-select{width:22px;height:22px;flex:none;accent-color:#b42318}
.drafts-delete-count{font-weight:800;color:var(--ink)}
.draft-card-head{display:flex;align-items:flex-start;gap:9px}
.draft-card-head strong{flex:1;min-width:0;overflow-wrap:anywhere}
.draft-delete-action{align-self:flex-start;margin-top:3px}
.draft-card-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:3px}
.draft-card-actions .btn{flex:1 1 150px;min-height:48px}
.draft-publish-action{font-weight:850;background:#174f72;border-color:#174f72}
.draft-action-feedback{margin:0;padding:9px 11px;border:1px solid var(--line);border-radius:10px;background:var(--surface2);font-size:12px;line-height:1.9;overflow-wrap:anywhere}
.draft-action-feedback.bad{border-color:#e8c6c6;background:#fff7f7;color:#9b3030}
.convert-format-control,.production-format-control{grid-column:1/-1;width:100%;min-width:0;display:grid;gap:9px}.production-format-control .production-format-save{width:100%;min-height:48px}.production-format-save:disabled{opacity:.45;cursor:not-allowed}.production-format-save.is-dirty{opacity:1;cursor:pointer;box-shadow:0 6px 16px rgba(23,105,210,.28)}.convert-format-action{width:100%;min-height:48px}.convert-format-status{margin:0;font-size:12px;line-height:1.9;color:var(--mut);font-weight:750;overflow-wrap:anywhere}
.idea-save-changes{width:100%;min-height:48px}.idea-save-changes:disabled{opacity:.45;cursor:not-allowed}.idea-save-changes.is-dirty{opacity:1;cursor:pointer;box-shadow:0 6px 16px rgba(23,105,210,.28)}
.regenerate-feedback-control{grid-column:1/-1;width:100%;min-width:0;display:grid;gap:9px}
.regenerate-feedback-form>.regenerate-article-action{width:100%;min-height:48px;display:inline-flex;align-items:center;justify-content:center;text-align:center}
.regenerate-feedback-toggle{width:100%;min-height:48px}.regenerate-feedback-form[hidden]{display:none!important}.regenerate-feedback-form{display:grid;gap:9px;padding:12px;border:1px solid var(--accent);border-radius:12px;background:var(--surface2);min-width:0}
.regenerate-feedback-form label{display:grid;gap:6px;font-weight:800;color:var(--ink)}
.regenerate-feedback-form textarea{width:100%;min-height:104px;resize:vertical;line-height:1.9}
.regenerate-feedback-help,.regenerate-feedback-status{margin:0;font-size:12px;line-height:1.9;color:var(--mut);overflow-wrap:anywhere}
.regenerate-feedback-status{font-weight:750}
@media(max-width:600px){.drafts-delete-bar{top:4px}.drafts-delete-bar .btn{flex:1 1 100%}.drafts-delete-bar label,.drafts-delete-count{flex:1 1 auto}.draft-delete-action{width:100%}.draft-card-actions .btn{flex-basis:100%}.bar .btn{flex:1 1 auto}.bar select{min-width:0}img,table{max-width:100%}.card{min-width:0;overflow-wrap:anywhere}}
/* شمارنده زنده فعالیت گردش: نشان می‌دهد پردازش هنوز کار می‌کند یا به‌روزرسانی آن متوقف شده است */
.live-activity{display:flex;align-items:center;gap:8px;margin:6px 0 2px;padding:7px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);font-size:12px;font-weight:700;line-height:1.8}
.live-dot{flex:none;width:9px;height:9px;border-radius:50%;background:#1f9d55;animation:livePulse 1.4s ease-in-out infinite}
.live-activity.stale{border-color:#e8c6c6;background:#fff7f7;color:#9b3030}
.live-activity.stale .live-dot{background:#c0392b;animation:none}
@keyframes livePulse{0%,100%{opacity:1}50%{opacity:.25}}
@media(prefers-reduced-motion:reduce){.live-dot{animation:none}}
.article-image-panel{padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface2);display:grid;gap:7px}
/* عکس بیرون و همیشه دیده می‌شود؛ ویدیو و فایل پیوست در بخش جمع‌شونده‌اند */
.photo-outside{display:grid;gap:6px}
.photo-outside .article-image-panel{padding:8px 10px}
.photo-outside .article-image-preview{min-height:0}
.photo-outside .btn{min-height:38px;padding:7px 10px;font-size:13px}
.media-compact{border:1px solid var(--line);border-radius:12px;background:var(--surface2);padding:0 10px}
.media-compact>summary{cursor:pointer;list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 2px;font-weight:800;font-size:13px;min-height:36px}
.media-compact>summary::-webkit-details-marker{display:none}
.media-compact>summary .media-hint{color:var(--mut);font-size:11px;font-weight:600}
.media-compact[open]>summary{border-bottom:1px solid var(--line)}
.media-compact>summary .media-chevron{color:var(--mut);font-size:13px;transition:transform .15s}
.media-compact[open]>summary .media-chevron{transform:rotate(180deg)}
.media-compact-body{display:grid;gap:6px;padding:7px 0}
.media-actions{display:flex;flex-wrap:wrap;gap:6px}
.media-actions .btn{flex:1 1 44%;min-height:38px;padding:7px 8px;font-size:13px;text-align:center}
.file-attachment-compact{display:grid;gap:5px}.file-attachment-compact .media-actions{align-items:center}.file-attachment-compact input[type=file]{flex:1 1 55%;min-width:0;font-size:12px}.file-attachment-compact .btn{flex:0 1 auto;min-height:36px}.file-attachment-compact .mut{margin:0;font-size:11px}
/* پیوست زیر هر خبر/سوژه (دستور شهرام، ۸ دی ۱۴۰۵): سه دکمه همیشه
   دیده می‌شوند و داخل بخش جمع‌شونده پنهان نیستند؛ روی گوشی سه ستون
   هم‌اندازه با ارتفاع لمسی کافی. */
.item-attachments{display:grid;gap:5px;margin-top:2px}
.item-attachment-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.item-attachment-actions .btn{min-height:40px;padding:6px 4px;font-size:13px;display:inline-flex;align-items:center;justify-content:center;text-align:center}
.item-attachment-status{margin:0;font-size:12px;font-weight:700;line-height:1.9}
.item-attachment-status.bad{color:#b3261e}
.item-attachment-progress{height:8px;border-radius:99px;background:var(--surface2);overflow:hidden;display:none}
.item-attachment-progress>div{height:100%;width:0;background:var(--accent);transition:width .2s}
.item-attachment-photo-note{display:grid;gap:8px}
.item-attachment-photo-note input{width:100%;min-height:46px}
@media(max-width:340px){.item-attachment-actions{grid-template-columns:minmax(0,1fr)}}
.media-compact .btn{min-height:38px;padding:7px 10px;font-size:13px}
.media-compact .article-image-panel{padding:8px 10px}
.media-compact .article-image-preview{min-height:0}
.media-compact .mut{font-size:11px;line-height:1.8}
.media-compact .f{margin:0}
@media(max-width:600px){.media-actions .btn{flex-basis:44%}.media-compact>summary{padding:9px 2px}}
.article-image-status{margin:0;font-size:12px;font-weight:700}
.article-image-preview{min-height:64px;display:flex;align-items:center;justify-content:flex-start}
.article-image-preview img{background:var(--surface);border:1px solid var(--line);padding:4px}
.article-publish-primary{width:100%;min-height:48px;font-size:15px;font-weight:850;background:#174f72;border-color:#174f72}
.article-publish-primary:disabled{opacity:.58;cursor:not-allowed}
.article-publish-hint{margin:-3px 0 2px;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface2);font-size:12px;line-height:1.9;color:var(--ink)}
@media(max-width:600px){.workflow-progress{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.workflow-progress-step{font-size:10px;min-height:40px}.workflow-progress-wrap{padding:9px}.workflow-primary-action{width:100%}.article-publish-primary{min-height:50px}}
/* سرریز موبایل: نشانی‌های بلند و رشته‌های بدون فاصله نباید عرض صفحه را از نمایشگر بزرگ‌تر کنند */
html,body{max-width:100%;overflow-x:hidden}
#app,main,.workspace,.sidebar,.card,.row,.bar,.meta,.grid,.f{min-width:0;max-width:100%}
.card{overflow-wrap:anywhere}
.row>*,.bar>*,.meta>*{min-width:0;max-width:100%;overflow-wrap:anywhere}
.url-text{direction:ltr;text-align:left;unicode-bidi:plaintext;overflow-wrap:anywhere;word-break:break-word;min-width:0;max-width:100%}
a{overflow-wrap:anywhere}
input,select,textarea{max-width:100%;min-width:0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px;min-width:0}
pre{max-width:100%;overflow-wrap:anywhere}
img,table{max-width:100%}
@media(max-width:600px){.card{overflow-wrap:anywhere}.meta{overflow-wrap:anywhere}}
/* بانک منابع: دسته‌ها در باکس‌های هم‌اندازه شبکه‌ای، نه چیپ‌های نامنظم (گزارش شهرام، ۲۳ آذر ۱۴۰۵) */
.src-cat-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;min-width:0}
.src-cat-box{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-width:0;min-height:54px;padding:10px 12px;text-align:right;line-height:1.6}
.src-cat-name{min-width:0;overflow-wrap:anywhere}
.src-cat-count{flex:0 0 auto;min-width:30px;padding:1px 8px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-size:12px;font-weight:800;text-align:center}
.src-cat-box:not(.ghost) .src-cat-count{background:rgba(255,255,255,.22);color:inherit}
@media(max-width:640px){.src-cat-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.src-cat-box{min-height:52px;padding:9px 10px;font-size:13px}}
/* جستجوی خبر در فهرست خبرها و مطالب منتشرشده (دستور شهرام، ۲۳ آذر ۱۴۰۵) */
/* چیدمان شبکه‌ای مرتب: ورودی تمام‌عرض، وضعیت و دپارتمان دو ستون هم‌اندازه،
   دکمه‌ها ردیف هم‌اندازه؛ برچسب‌ها راست‌چین بالای هر فیلد (گزارش شهرام) */
.article-search{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;width:100%;margin-bottom:8px;min-width:0}
.article-search .f{min-width:0;width:100%}
.article-search .f span{text-align:right}
.article-search .article-search-q{grid-column:1/-1}
.article-search input,.article-search select{width:100%;min-height:46px}
.article-search-actions{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0}
.article-search .btn{width:100%;min-height:46px}
.article-search-count{margin:0 0 12px;font-weight:750;color:var(--mut)}
.article-search-pager{display:flex;flex-wrap:wrap;gap:9px;align-items:center;justify-content:space-between;margin-top:6px}
.article-search-pager .btn{min-height:44px}
@media(max-width:340px){.article-search{grid-template-columns:minmax(0,1fr)}}
@media(min-width:900px){.article-search{grid-template-columns:minmax(220px,2.2fr) minmax(0,1fr) minmax(0,1fr) minmax(0,.65fr) minmax(0,.85fr);align-items:end}.article-search .article-search-q{grid-column:auto}.article-search-actions{display:contents}}
/* چیدمان یکدست همه نوارهای دکمه و پالایه‌ها: باکس‌های هم‌اندازه شبکه‌ای،
   نه دکمه‌های اندازه متن با فضای خالی نامنظم (ممیزی چیدمان موبایل) */
.bar{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:9px;align-items:stretch}
.draft-card-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:9px}.draft-card-actions>.btn{width:100%;min-height:48px;display:inline-flex;align-items:center;justify-content:center;text-align:center}
.bar>*{width:100%;min-width:0;max-width:100%}
.bar>.btn,.bar>button,.bar>select,.bar>a.btn{min-height:46px;display:inline-flex;align-items:center;justify-content:center;text-align:center;line-height:1.7}
.bar>.f{min-width:0}.bar>.f span{text-align:right}.bar>.f select{width:100%;min-height:46px}
.subject-filter{grid-template-columns:minmax(0,.8fr) minmax(0,1fr) minmax(0,1fr);align-items:end}
.radar-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:14px;min-width:0}
.radar-tab-box{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-width:0;min-height:54px;padding:10px 12px;text-align:right;line-height:1.6}
.radar-tab-name{min-width:0;overflow-wrap:anywhere}
.radar-tab-count{flex:0 0 auto;min-width:30px;padding:1px 8px;border-radius:999px;background:var(--accent-soft);color:var(--accent);font-size:12px;font-weight:800;text-align:center}
.radar-tab-box:not(.ghost) .radar-tab-count{background:rgba(255,255,255,.22);color:inherit}
@media(max-width:640px){
 .bar{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .draft-card-actions{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.draft-card-actions>.btn:last-child:nth-child(odd){grid-column:1/-1}
 .bar>*:last-child:nth-child(odd){grid-column:1/-1}
 .bar>.btn,.bar>button,.bar>select,.bar>a.btn{padding:9px 8px;font-size:13px}
 .subject-filter{grid-template-columns:repeat(2,minmax(0,1fr))}
 .subject-filter>.btn{grid-column:1/-1;order:3}
 .radar-tabs{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
 .radar-tab-box{min-height:52px;padding:9px 10px;font-size:13px}
}
@media(max-width:340px){.bar,.radar-tabs{grid-template-columns:minmax(0,1fr)}.bar>*:last-child:nth-child(odd){grid-column:auto}}
/* قاب موبایل: هیچ صفحه‌ای نباید از کادر گوشی بیرون بزند یا لرزان شود (گزارش شهرام، ۲۵ آذر ۱۴۰۵) */
html,body{width:100%;max-width:100%;overflow-x:clip}
body{position:relative}
#app{width:100%}
img,video,iframe,canvas,svg{max-width:100%}
table{display:block;max-width:100%;overflow-x:auto}
pre,code{max-width:100%;overflow-wrap:anywhere;white-space:pre-wrap}
:where(.workspace,.dashboard-metrics,.dashboard-bar-row,.workflow-summary,.workflow-progress,.publication-steps,.journey-steps,.chat-layout,.grid,.src-cat-grid,.radar-tabs,.article-search,.bar,.draft-card-actions)>*{min-width:0;max-width:100%}
:where(.row,.bar,.meta,.content-head,.header-actions,.brand,.drafts-delete-bar)>*{min-width:0}
.tag{white-space:normal;overflow-wrap:anywhere}
.dashboard-metric .mut,.dashboard-metric-def,.dashboard-bar-label{overflow-wrap:anywhere}
@media(max-width:640px){
 input,select,textarea{font-size:16px}
 header h1,.brand-text .mut{white-space:normal;overflow-wrap:anywhere}
 .bar select{min-width:0}
 .dashboard-bar-row{grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) 34px;gap:6px}
 .dashboard-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
 .content-head{flex-wrap:wrap}
 .btn{max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:center}
}

/* User administration: compact cards and touch-friendly disclosure controls */
.user-admin-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}
.user-admin-card{min-width:0;display:flex;flex-direction:column;gap:12px;padding:16px}
.user-card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding-bottom:10px;border-bottom:1px solid var(--line);min-width:0}
.user-identity{min-width:0;overflow-wrap:anywhere}
.user-name{font-weight:850;font-size:15px;line-height:1.6}
.user-email{overflow-wrap:anywhere}
.user-head-meta{flex:0 0 auto}
.user-setting{border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--surface);min-width:0}
.user-setting>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px;padding:10px 13px;background:var(--surface2);color:var(--ink);font-weight:750;cursor:pointer}
.user-setting>summary::-webkit-details-marker{display:none}
.user-setting>summary:after{content:"＋";color:var(--mut);font-size:16px}
.user-setting[open]>summary:after{content:"−"}
.user-setting[open]>summary{border-bottom:1px solid var(--line);color:var(--accent)}
.user-setting-block{padding:12px;min-width:0}
.user-block-title{font-size:12px;color:var(--mut);font-weight:750;margin-bottom:7px}
.user-control-row,.user-access-tools{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center;padding:12px}
.user-control{width:100%;min-width:0;min-height:46px;padding:8px 11px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink)}
.user-access-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding:12px}
.user-access-option{display:flex;align-items:center;gap:9px;min-width:0;padding:9px 10px;border:1px solid var(--line);border-radius:9px;background:var(--surface);cursor:pointer}
.user-access-option span{overflow-wrap:anywhere}
.user-access-option input{width:19px;height:19px;min-width:19px;margin:0;accent-color:var(--accent)}
.user-access-option{display:grid;grid-template-columns:minmax(0,1fr) minmax(110px,.55fr);gap:8px;min-width:0;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}
.user-access-main{display:flex;align-items:center;gap:9px;min-width:0;cursor:pointer}
.user-action-details{grid-column:1/-1;border-top:1px solid var(--line);padding-top:7px;min-width:0}
.user-action-details>summary{cursor:pointer;font-size:12px;color:var(--accent);font-weight:750;padding:4px 0}
.user-action-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding-top:7px}
.user-action-option{display:flex;align-items:center;gap:6px;min-width:0;font-size:12px;padding:6px;border-radius:8px;background:var(--surface2)}
.user-action-option input{width:17px;height:17px;min-width:17px}
.user-access-level{grid-column:2;grid-row:1;min-height:42px}
.user-access-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:0 12px 12px}
.user-status-action{align-self:flex-start}
.user-readonly-access{font-size:12px;color:var(--mut);overflow-wrap:anywhere}
.user-admin-note{margin:8px 0 14px}
.user-create-card{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.user-create-card>strong,.user-create-card>.f:last-of-type,.user-create-card>button{grid-column:1/-1}
@media(max-width:900px){.user-admin-list{grid-template-columns:1fr}}
@media(max-width:560px){
 .user-admin-list{grid-template-columns:minmax(0,1fr);gap:11px}
 .user-admin-card{padding:12px;gap:10px}
 .user-card-head{align-items:flex-start}
 .user-name{font-size:14px}
 .user-control-row,.user-access-tools{grid-template-columns:minmax(0,1fr)}
 .user-control-row .btn,.user-access-tools .btn,.user-access-footer .btn{width:100%;min-height:46px}
 .user-access-grid{grid-template-columns:1fr;padding:9px;gap:6px}
 .user-access-option{min-height:43px;padding:8px 10px}
 .user-access-footer{align-items:stretch}
 .user-create-card{grid-template-columns:1fr}
 .user-create-card>*{grid-column:1/-1}
}

/* جداسازی دو مسیر ثبت دستی خبر */
.paste-split-box{display:flex;flex-direction:column;gap:11px;margin:12px 0 18px;padding:16px;border:1px solid #c9d8e9;border-right:4px solid #b58b45;border-radius:14px;background:#fbfdff}
.manual-section-heading{display:flex;align-items:center;gap:8px;color:#173b5b;font-size:15px;font-weight:800}
.manual-howto{margin:0;padding:0 22px 0 0;color:var(--ink);font-size:12px;line-height:1.9}
.manual-howto li{padding:2px 0}
.manual-fields-heading{margin:18px 0 8px;padding:15px 14px 5px;border-top:2px solid #b58b45}
.manual-fields-heading h3{margin:0 0 5px;color:#173b5b;font-size:15px}
.manual-fields-heading p{margin:0;color:var(--mut);font-size:12px}
@media(max-width:600px){.paste-split-box{padding:12px}.manual-howto{font-size:11px}.manual-fields-heading{padding-inline:10px}}
/* منوهای بالای پنل: سرمه‌ای و طلایی فصل سوم */
header{background:linear-gradient(135deg,#01294e,#013765);border:1px solid #013765;border-bottom:3px solid #daa521;border-radius:0 0 18px 18px;padding:16px 18px;margin:0 0 18px;box-shadow:0 10px 24px rgba(1,41,78,.18)}
header h1{color:#fff}header .brand-text .mut{color:#cfe0ef}header .brand-mark{background:#daa521;color:#013765}
.header-actions{gap:8px}
.header-actions .btn,.header-actions a.btn{text-decoration:none;display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:9px 18px;border-radius:12px;font-weight:750;line-height:1.6}
.header-actions .btn.ghost{background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.35);box-shadow:none}
.header-actions .btn.ghost:hover{background:rgba(255,255,255,.18);filter:none}
.header-actions .btn.top-nav-active{background:#daa521;color:#013765;border-color:#daa521}
.header-actions .user-chip{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.3);color:#eaf2fa}
.header-actions .user-dot{background:#daa521}
.role-view{color:#cfe0ef}
.role-view-select{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:12px;min-height:46px;padding:8px 12px}
.role-view-select option{color:#17263d}
@media(max-width:700px){header{padding:14px 12px;margin:0 0 14px}.header-actions{flex:1 1 100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.header-actions .btn,.header-actions a.btn{width:100%;padding:9px 6px;font-size:13px;white-space:normal;text-align:center}.header-actions .user-chip{display:none}.role-view{order:4;grid-column:1/-1;display:flex;width:100%}.role-view-select{flex:1 1 auto;min-width:0;width:auto}}
/* منوهای بخش تحریریه دقیقاً مانند «پیشخوان من»: سربرگ شماره‌دار تمام‌عرض،
   زیربخش آبی روشن، سربرگ باز خردلی، زیرصفحه فعال آبی پررنگ و هر زیرصفحه جدا. */
.workspace{grid-template-columns:minmax(0,1fr);max-width:1120px;margin:0 auto}
.sidebar{position:static;width:100%;box-sizing:border-box;background:#ffffff14;border:1px solid #ffffff33;border-radius:16px;padding:14px;color:#fff;box-shadow:none;text-align:right}
.sidebar-label{color:#fff;text-align:center;font-size:17px;font-weight:800;margin:0 0 12px;padding:0}
.sidebar nav{display:grid;grid-template-columns:1fr;gap:9px}
.sidebar nav>button,.sidebar .nav-group summary{width:100%;box-sizing:border-box;min-height:50px;background:#fff;color:#013765;border:1px solid #fff;border-radius:12px;padding:10px 12px;font-weight:800;text-align:center;justify-content:center;overflow-wrap:anywhere}
.sidebar nav>button.on,.sidebar .nav-group.active-group summary,.sidebar .nav-group[open] summary{background:#daa521;border-color:#daa521;color:#2c2100}
.sidebar .nav-group{border:0;background:transparent;margin:0;overflow:visible}
.sidebar .nav-group summary{list-style:none;cursor:pointer}
.sidebar .nav-group summary::-webkit-details-marker{display:none}
.sidebar .nav-group summary:after{margin-right:8px;color:inherit}
.sidebar .nav-group-items{display:grid;gap:8px;padding:8px 0 2px}
.sidebar .nav-group-items button{width:100%;box-sizing:border-box;min-height:50px;background:#dbeafe;color:#0b3d66;border:1px solid #93c5fd;border-radius:12px;padding:9px 12px;text-align:center;justify-content:center;font-weight:700;overflow-wrap:anywhere}
.sidebar .nav-group-items button.on{background:#2563eb;border-color:#2563eb;color:#fff}
.sidebar .nav-ico{display:none}
.editorial-subpage-back,.editor-back-button,.back-button{display:inline-flex;align-items:center;justify-content:center;min-height:56px;min-width:180px;padding:14px 30px;margin:14px 0;font-size:16px;font-weight:800;border-radius:14px;background:#fff;color:#013765;border:2px solid #9fc3ee;cursor:pointer;text-align:center}
@media(max-width:650px){.editorial-subpage-back,.editor-back-button,.back-button{width:100%;min-height:58px;font-size:16px}}
.stats-charts{display:grid;grid-template-columns:minmax(260px,.9fr) minmax(0,1.45fr);gap:16px;align-items:stretch}
.stats-card{min-width:0;border:1px solid #e5edf7;border-radius:16px;padding:16px;background:linear-gradient(180deg,#fff,#f8fbff)}
.stats-card h3{margin:0 0 14px;color:#23466f;font-size:14px;text-align:center}
.pie-wrap{display:flex;justify-content:center;margin:4px 0 16px}
.pie-chart{position:relative;width:min(230px,72vw);aspect-ratio:1;border-radius:50%;box-shadow:0 14px 30px rgba(1,55,101,.16)}
.pie-chart:after{content:"";position:absolute;inset:24%;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 1px #e5edf7}
.pie-center{position:absolute;inset:24%;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#013765}
.pie-center strong{font-size:27px;line-height:1.15}.pie-center span{font-size:11px;color:#7789a2}
.pie-legend{display:grid;gap:7px}
.pie-legend-item{display:grid;grid-template-columns:12px minmax(0,1fr) auto auto;gap:8px;align-items:center;font-size:12px;color:#31577f}
.pie-dot{width:12px;height:12px;border-radius:50%}
.pie-legend-item strong{font-variant-numeric:tabular-nums}.pie-percent{color:#7789a2;font-variant-numeric:tabular-nums}
.column-chart{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(58px,1fr);gap:10px;align-items:end;min-height:248px;overflow-x:auto;padding:8px 2px 2px;scrollbar-width:thin}
.column-item{min-width:0;display:grid;grid-template-rows:24px 176px minmax(42px,auto);gap:7px;align-items:end;text-align:center}
.column-value{font-size:13px;font-weight:800;color:#23466f;font-variant-numeric:tabular-nums}
.column-track{height:176px;display:flex;align-items:flex-end;justify-content:center;border-bottom:2px solid #dbeafe;background:linear-gradient(180deg,transparent 24%,#edf3fa 25%,transparent 26%,transparent 49%,#edf3fa 50%,transparent 51%,transparent 74%,#edf3fa 75%,transparent 76%);border-radius:10px 10px 0 0}
.column-bar{width:min(42px,78%);min-height:0;border-radius:10px 10px 3px 3px;box-shadow:0 8px 16px rgba(1,55,101,.14)}
.column-label{font-size:11px;line-height:1.55;color:#31577f;overflow-wrap:anywhere}
@media(max-width:760px){.stats-charts{grid-template-columns:1fr}.pie-chart{width:min(215px,70vw)}.column-chart{grid-auto-columns:60px;min-height:238px}.column-label{font-size:10.5px}}
@media(max-width:850px){.workspace{grid-template-columns:minmax(0,1fr)}.sidebar{position:static}.sidebar nav{display:grid;grid-template-columns:1fr}}
@media(max-width:560px){.sidebar{padding:12px;border-radius:15px}.sidebar nav>button,.sidebar .nav-group summary,.sidebar .nav-group-items button{font-size:13px;min-height:50px}}

/* Mobile dashboard: keep provider-status chips on their own wrapping row.
   The action bar must never shrink the chip labels into vertical letters. */
.ai-alert-icons{display:flex;flex:1 1 100%;width:100%;min-width:0;max-width:100%;flex-wrap:wrap;align-items:center;justify-content:flex-start;gap:8px;margin:0}
.ai-alert-icons .ai-alert-popover{position:relative;flex:0 0 auto}
.ai-alert-icon{flex:0 0 auto;min-width:max-content;max-width:100%;white-space:nowrap;word-break:keep-all;overflow-wrap:normal}
.ai-alert-icon>span{white-space:nowrap;word-break:keep-all;overflow-wrap:normal}
@media(max-width:560px){
 .bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
 .bar>.btn{flex:1 1 calc(50% - 8px);min-width:0}
 .ai-alert-icons{flex-basis:100%;width:100%;margin-inline-start:0}
 .ai-alert-icon{height:32px;padding-inline:8px;font-size:10.5px}
}
${PANEL_HEADER_CSS}
@media(max-width:650px){input,select,textarea{font-size:16px}}
#app{padding:0 0 36px}.workspace,.welcome-wrap{padding-inline:14px}

/* بازآرایی یکپارچه فضای تحریریه: سرمه‌ای و طلایی، با تراکم بصری کمتر */
:root{--bg:#f4f6fa;--surface:#fff;--surface2:#f1f4f8;--ink:#17263d;--mut:#68778c;--line:#dce3ec;--accent:#173a5e;--accent-soft:#f3e4bc;--accent-ink:#fff;--danger:#a83232;--shadow:0 3px 12px rgba(20,42,68,.045);--radius:14px}
:root[data-theme="navy"]{--bg:#f4f6fa;--surface:#fff;--surface2:#f1f4f8;--ink:#17263d;--mut:#68778c;--line:#dce3ec;--accent:#173a5e;--accent-soft:#f3e4bc;--accent-ink:#fff}
:root[data-theme="graphite"]{--bg:#f4f6fa;--surface:#fff;--surface2:#f1f4f8;--ink:#17263d;--mut:#68778c;--line:#dce3ec;--accent:#173a5e;--accent-soft:#f3e4bc;--accent-ink:#fff}
#app{max-width:1480px;padding-inline:clamp(10px,2vw,24px)}
main{max-width:1220px}
header{margin-bottom:16px;padding-block:14px}
.workspace{grid-template-columns:210px minmax(0,1fr);gap:16px}
.sidebar{padding:9px;border-radius:14px;box-shadow:none}
.sidebar .nav-group{border-radius:9px}
.sidebar .nav-group summary{padding:9px 10px}
.sidebar .nav-group-items{padding:2px 5px 5px}
.sidebar .nav-group-items button{padding:7px 9px;min-height:40px}
.card{padding:15px;margin-bottom:10px;gap:8px;box-shadow:0 2px 8px rgba(20,42,68,.035)}
.content-head{margin-bottom:12px}
.content-head h2{font-size:18px}
.workflow-stop-reason{border-radius:9px;padding:8px 10px;font-size:12px;line-height:1.8}
.legal-block-note{margin-top:5px}
.workflow-progress-caption{font-size:11px;color:var(--mut)}
.workflow-progress{gap:5px}
.workflow-progress-step{border-radius:8px;padding:7px 5px;font-size:11px}
.workflow-primary-action{min-height:44px;padding:9px 15px}
.draft-action-feedback{border-radius:9px}
button:focus-visible,a:focus-visible{outline:3px solid #c69b3b;outline-offset:2px}
@media(max-width:850px){.workspace{grid-template-columns:minmax(0,1fr);gap:12px}.sidebar{position:static}.sidebar nav{gap:5px}}
@media(max-width:560px){#app{padding-inline:10px}.card{padding:12px}.sidebar{padding:7px}.sidebar .nav-group summary{font-size:12px}.sidebar .nav-group-items button{font-size:11.5px}.workflow-progress-step{font-size:10px}}

/* Final responsive dashboard overrides: status pills use a real grid and
   wrap at word boundaries; long provider labels can never collapse vertically. */
.ai-alert-icons{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,148px),1fr));align-items:stretch;justify-content:stretch;gap:7px;width:100%;max-width:100%;min-width:0;margin:0}
.ai-alert-icons .ai-alert-popover{grid-column:1/-1;position:relative;display:block;width:100%;height:0;min-width:0;min-height:0}
.ai-alert-detail{inset-inline-end:0;top:0;max-width:calc(100vw - 28px);z-index:60}
.ai-alert-icon{display:flex;flex:0 1 auto;align-items:center;justify-content:center;gap:5px;width:100%;min-width:0;max-width:100%;height:auto;min-height:34px;padding:6px 8px;white-space:normal;word-break:normal;overflow-wrap:normal;line-height:1.45;text-align:center}
.ai-alert-icon>span{display:inline;min-width:0;max-width:100%;white-space:normal;word-break:normal;overflow-wrap:normal;line-height:1.4}
.ai-alert-icon .ai-alert-glyph{flex:0 0 auto}
.ai-alert-icon>span:nth-child(2){unicode-bidi:isolate}
.dashboard-metrics{min-width:0}
.dashboard-metric{min-width:0;max-width:100%;overflow-wrap:anywhere}
.dashboard-metric .mut,.dashboard-metric-def{min-width:0;max-width:100%;overflow-wrap:anywhere;word-break:normal}
@media(max-width:600px){
 .dashboard-metrics{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .ai-alert-icons{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
 .ai-alert-icon{font-size:10.5px;padding:6px 5px}
 .dashboard-metric{min-height:104px;padding:12px 10px 11px 43px}
 .dashboard-metric-value{font-size:22px}
}
@media(max-width:360px){
 .ai-alert-icons{grid-template-columns:minmax(0,1fr)}
 .dashboard-metrics{grid-template-columns:minmax(0,1fr)}
}
</style>
</head>
<body>
<template id="panel-header-template">${panelHeader("بخش تحریریه","سامانه مدیریت و سردبیری رسانه")}</template>${PANEL_HEADER_JS}
<div id="app"></div>
<div id="toast" role="status"></div>
<script>
(function(){function showPanelLoadError(){var a=document.getElementById("app");if(a&&!a.children.length){a.innerHTML='<div style="max-width:420px;margin:64px auto;padding:24px;text-align:center;font-family:Tahoma,sans-serif"><p>خطا در بارگذاری پنل رخ داد.</p><button type="button" onclick="location.reload()" style="padding:12px 28px;font-size:16px;cursor:pointer">بازخوانی صفحه</button></div>'}}window.addEventListener("error",function(){setTimeout(showPanelLoadError,0)});setTimeout(showPanelLoadError,6000)})();
</script>
<script>
(function(){
var root=document.getElementById("app"),tz=document.getElementById("toast"),tzTimer=null;
var ST={"new":"در انتظار تصمیم",reviewing:"در حال بررسی",approved:"پذیرفته‌شده",assigned:"ارجاع‌شده",rejected:"ردشده",published:"منتشرشده",archived:"بایگانی‌شده"};
var US={active:"فعال",suspended:"تعلیق‌شده",invited:"دعوت‌شده"};
var S={token:null,user:null,tab:"dashboard",page:null,auth:"login",desks:[],roles:[],history:[],renderedTab:null,chatTimer:null,workflowTimer:null,managerReviewCount:null,managerCountLoading:false,awaitingPublishCount:null,activeRole:null,assignmentScope:new URLSearchParams(window.location.search).get("scope")||"",accountExplicit:false,openNavGroup:null,closedNavGroup:null,menuHome:true,editorialMenu:null,editorialMenuKey:"",awaitingPublishFromServer:false,authChecking:true};

function mem(k,v){try{if(k==="active-role"){if(v===undefined)return localStorage.getItem("fasl3-active-role")||sessionStorage.getItem(k);if(v===null){localStorage.removeItem("fasl3-active-role");sessionStorage.removeItem(k)}else{localStorage.setItem("fasl3-active-role",v);sessionStorage.setItem(k,v)}return v}if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){return null}}
function broadcastSession(kind){try{localStorage.setItem("fasl3-session-event",JSON.stringify({kind:kind,role:S.activeRole||null,at:Date.now()}))}catch(e){}}
window.addEventListener("storage",function(e){if(e.key==="fasl3-active-role"){var next=e.newValue||null;if(next!==S.activeRole){S.activeRole=next;mem("active-role",next);if(S.user)api("/api/auth/me").then(function(d){if(d.user)S.user=d.user;render()}).catch(function(){render()})}}if(e.key==="fasl3-session-event"&&e.newValue){try{var ev=JSON.parse(e.newValue);if(ev.kind==="logout"&&S.user){S.activeRole=null;mem("active-role",null);S.token=null;S.user=null;mem("t",null);render()}else if(ev.kind==="login"&&!S.user)window.location.reload()}catch(err){}}});
function themePref(v){try{if(v===undefined){var t=localStorage.getItem("fasl3-panel-theme")||mem("theme");return t==="graphite"?"graphite":"navy"}localStorage.setItem("fasl3-panel-theme",v);mem("theme",null)}catch(e){}return v}
function applyTheme(){document.documentElement.setAttribute("data-theme",themePref())}
var PANEL_TABS=["dashboard","publication","essays","editorial-desk","ideas","radar","articles","factcheck","finalapproval","editorialreview","smart","telegram","instagram","assignments","sources","desks","account","users","analytics","ai-usage","organization","chat"];
function pageFromPath(){
 var w=window.location.pathname.match(/^\/panel\/workflow\/(automatic|manual|radar|smart)\/?$/);if(w)return {type:"workflow",mode:w[1],action:"view"};
 var m=window.location.pathname.match(/^\/panel\/(articles|ideas)(?:\/([^/]+))?(?:\/(edit))?\/?$/);
 if(m){var id=m[2]||"";return {type:m[1],action:!id?"list":id==="new"?"new":m[3]?"edit":"detail",id:id&&id!=="new"?id:null,deskId:new URLSearchParams(window.location.search).get("desk_id")||"",status:new URLSearchParams(window.location.search).get("status")||""}}
 var p=window.location.pathname.match(/^\/panel\/(radar|factcheck|finalapproval|editorialreview)\/?$/);return p?{type:p[1],action:"view"}:null;
}
function tabFromPath(){var page=pageFromPath();if(page){if(page.type==="workflow")return page.mode==="smart"?"smart":"publication";return page.type}var m=window.location.pathname.match(/^\/panel\/([^/]+)\/?$/);var t=m?decodeURIComponent(m[1]):"dashboard";return PANEL_TABS.indexOf(t)>=0?t:"dashboard"}
function pageFromPathFromUrl(url){var u=new URL(url,window.location.origin),w=u.pathname.match(/^\/panel\/workflow\/(automatic|manual|radar|smart)\/?$/);if(w)return {type:"workflow",mode:w[1],action:"view"};var m=u.pathname.match(/^\/panel\/(articles|ideas)(?:\/([^/]+))?(?:\/(edit))?\/?$/);if(m){var id=m[2]||"";return {type:m[1],action:!id?"list":id==="new"?"new":m[3]?"edit":"detail",id:id&&id!=="new"?id:null,deskId:u.searchParams.get("desk_id")||"",status:u.searchParams.get("status")||""}}var p=u.pathname.match(/^\/panel\/(radar|factcheck|finalapproval|editorialreview)\/?$/);return p?{type:p[1],action:"view"}:null}
function openWorkflow(mode){S.menuHome=false;var url="/panel/workflow/"+mode;S.page=pageFromPathFromUrl(url);S.tab=mode==="smart"?"smart":"publication";window.history.pushState({panelPage:S.page},"",url);render()}
function openPage(type,action,id){
 S.menuHome=false;
 action=action||"list";
 if(action==="edit"&&S.page&&!(S.page.type===type&&S.page.action==="edit"))mem("editorReturn",JSON.stringify(S.page));var url="/panel/"+type;if(action==="new")url+="/new";else if(action==="detail"||action==="edit")url+="/"+encodeURIComponent(id)+(action==="edit"?"/edit":"");
 if(type==="articles"&&action==="list"&&id)url+="?desk_id="+encodeURIComponent(id);
 if(type==="ideas"&&action==="list"&&id)url+="?status="+encodeURIComponent(id);
 S.page=pageFromPathFromUrl(url);S.tab=type;window.history.pushState({panelPage:S.page},"",url);render();
}
function openArticlesList(status){S.menuHome=false;var url="/panel/articles"+(status?"?status="+encodeURIComponent(status):"");S.page=pageFromPathFromUrl(url);S.tab="articles";window.history.pushState({panelPage:S.page},"",url);render()}
function editorBackButton(){
 return h("button",{class:"btn ghost editor-back-button",type:"button",onclick:function(){
  var target=null;try{target=JSON.parse(mem("editorReturn")||"null")}catch(e){}
  if(target&&target.type==="finalapproval"){openPage("finalapproval","view");return}
  if(target&&target.type==="articles"&&target.action==="detail"&&target.id){openPage("articles","detail",target.id);return}
  if(target&&target.type==="articles"){openPage("articles","list");return}
  if(window.history.length>1){window.history.back();return}
  openPage("articles","list");
 }},["بازگشت"]);
}
/* ورود به پرونده خبر: خبر آماده تدوین مستقیماً به مرحله ویرایش می‌رود؛ خبر نهایی یا بدون متن به صفحه جزئیات */
var ARTICLE_EDIT_STAGE_STATUSES=["editing","seo_review","approved"];
function articleFileTarget(articleStatus){return ARTICLE_EDIT_STAGE_STATUSES.indexOf(String(articleStatus||""))>=0?"edit":"detail"}
function openArticleFile(articleId,articleStatus){if(!articleId)return;mem("returnWorkflowMode",null);openPage("articles",articleFileTarget(articleStatus),articleId)}
function closeAccountView(){S.accountExplicit=false;if(S.tab==="account"){S.tab="dashboard";S.page=null;window.history.replaceState({panelTab:"dashboard"},"","/panel/dashboard")}}
function setTab(tab,replace){S.menuHome=false;var explicitAccount=arguments[2];if(tab==="smart"){S.accountExplicit=false;openWorkflow("smart");return}S.page=null;if(PANEL_TABS.indexOf(tab)<0)tab="publication";S.accountExplicit=tab==="account"&&explicitAccount===true;if(tab==="account")S.openNavGroup="account";S.tab=tab;var url="/panel/"+encodeURIComponent(tab);if(window.location.pathname!==url||window.location.search){if(replace)window.history.replaceState({panelTab:tab},"",url);else window.history.pushState({panelTab:tab},"",url)}render()}
function openAssignments(scope){S.assignmentScope=scope||"";setTab("assignments")}
function syncRouteState(){S.page=pageFromPath();S.tab=tabFromPath();var path=window.location.pathname;S.accountExplicit=path==="/panel/account"||path==="/panel/account/";S.menuHome=!S.page&&(path==="/panel"||path==="/panel/");if(S.menuHome)S.tab="dashboard";S.assignmentScope=new URLSearchParams(window.location.search).get("scope")||""}
window.addEventListener("popstate",function(){syncRouteState();S.renderedTab=S.tab;render()});

function faText(v){return String(v==null?"":v).split(/(https?:\/\/[^\s]+)/g).map(function(part,i){return i%2===1?part:part.replace(/[0-9]/g,function(d){return "۰۱۲۳۴۵۶۷۸۹"[Number(d)]})}).join("")}
 function imgSrc(u){u=String(u||"").trim();if(!u)return "";if(u.charAt(0)==="/"&&u.charAt(1)!=="/")return u;try{var x=new URL(u);if(["faslesevom.ir","www.faslesevom.ir"].indexOf(x.hostname.toLowerCase())>=0)return x.pathname+x.search;if(x.protocol!=="https:"&&x.protocol!=="http:")return "/og-image.jpg";var b=new TextEncoder().encode(x.toString()),bin="";b.forEach(function(c){bin+=String.fromCharCode(c)});return "/img/"+btoa(bin).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}catch(e){return "/og-image.jpg"}}
 function brandMark(){return h("div",{class:"brand-mark"},[h("img",{src:"/advocate-scales.png",alt:"فصل سوم",width:"42",height:"42"})])}
 function h(t,a,k){var e=document.createElement(t);a=a||{};for(var n in a){if(n==="class")e.className=a[n];else if(n.slice(0,2)==="on")e.addEventListener(n.slice(2),a[n]);else if(a[n]===false||a[n]===null||a[n]===undefined)continue;else e.setAttribute(n,a[n]===true?"":a[n])}
 (k||[]).forEach(function(c){if(c===null||c===undefined)return;e.appendChild(typeof c==="string"?document.createTextNode(faText(c)):c)});return e}
 function fa(n){if(Number(n)===0)return "۰";try{return Number(n).toLocaleString("fa-IR",{numberingSystem:"latn"}).replace(/[0-9]/g,function(d){return "۰۱۲۳۴۵۶۷۸۹"[d]})}catch(e){return faText(n)}}
 function fdate(s){try{return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext",{calendar:"persian",numberingSystem:"arabext",timeZone:"Asia/Tehran",dateStyle:"long"}).format(new Date(s))}catch(e){return ""}}
 function fdateTime(s){try{return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext",{calendar:"persian",numberingSystem:"arabext",timeZone:"Asia/Tehran",dateStyle:"long",timeStyle:"short"}).format(new Date(s))}catch(e){return ""}}
 function articleDateMeta(a){var out=[];if(a&&a.created_at)out.push("ثبت: "+fdateTime(a.created_at));if(a&&a.published_at)out.push("انتشار: "+fdateTime(a.published_at));return out}
 function imageVisualMeta(a){
  if(!a||!a.image_url)return[];
  if(a.image_visual_status==="verified")return["عکس بررسی بصری شد"+(a.image_visual_description?": "+a.image_visual_description:"")];
  if(String(a.image_source_url||"").indexOf("workers-ai://")===0||String(a.image_license||"").indexOf("تولیدشده با هوش مصنوعی")>=0)return["تصویر تولیدشده مرتبط؛ نامزد مستندِ بررسی‌بصری‌شده پیدا نشد"];
  if(String(a.image_source_url||"").indexOf("/og-image.jpg")>=0)return["نیازمند عکس؛ تصویر عمومی فصل سوم است و عکس خبر نیست"];
  return["بررسی بصری عکس ثبت نشده است"];
 }
 function publishSuccessCard(title,slug){
  var card=h("div",{class:"card publish-success-card",role:"status","aria-live":"polite"},[
   h("strong",{},["خبر منتشر شد"]),
   title?h("p",{class:"mut"},[title]):null,
   h("div",{class:"bar"},[
    h("a",{class:"btn publish-success-link",href:"https://faslesevom.ir/news/"+slug,target:"_blank",rel:"noopener"},["مشاهده خبر منتشرشده"]),
    h("button",{class:"btn ghost publish-success-dismiss",type:"button",onclick:function(){card.remove()}},["بستن"])
   ])
  ]);
  return card;
 }
 /* شمارنده زنده فعالیت */
 var LIVE_STALE_MS=2*60*1000,LIVE_MAX_MS=15*60*1000,liveBadges=[],liveTimer=null;
 function serverTimeMs(value){var t=String(value||"").trim();if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(t))t=t.replace(" ","T")+"Z";var ms=Date.parse(t);return isFinite(ms)?ms:NaN}
 function liveClock(ms){var s=Math.max(0,Math.floor(ms/1000)),hh=Math.floor(s/3600),mm=Math.floor(s%3600/60),ss=s%60,p=function(n){return n<10?"0"+n:String(n)};return faText((hh?hh+":":"")+p(mm)+":"+p(ss))}
 function liveAgo(ms){var s=Math.max(0,Math.floor(ms/1000));if(s<60)return fa(s)+" ثانیه";var m=Math.floor(s/60);if(m<60)return fa(m)+" دقیقه";return fa(Math.floor(m/60))+" ساعت"}
 function livePaint(b,nowMs){var now=nowMs||Date.now(),idle=Math.max(0,now-b.updated),elapsed=Math.max(0,now-b.started),stale=idle>=LIVE_STALE_MS,over=elapsed>=LIVE_MAX_MS;b.node.className="live-activity"+((stale||over)?" stale":"");b.text.textContent=over?"پردازش از سقف معقول گذشت ("+liveClock(elapsed)+") و دیگر «در حال پردازش» نیست؛ صفحه را بازخوانی کنید تا وضعیت واقعی و قدم بعدی پرونده دیده شود.":stale?"بیش از "+liveAgo(idle)+" است به‌روزرسانی نشده؛ پردازش متوقف شده و بازیابی خودکار آغاز می‌شود؛ برای ادامه فوری همین حالا، دکمه «ادامه پردازش» را بزنید.":"در حال پردازش · زمان سپری‌شده "+liveClock(elapsed)+" · آخرین به‌روزرسانی "+liveAgo(idle)+" پیش"}
 function liveTick(){liveBadges=liveBadges.filter(function(b){return b.node.isConnected});liveBadges.forEach(function(b){livePaint(b)});if(!liveBadges.length&&liveTimer){clearInterval(liveTimer);liveTimer=null}}
 function liveActivityBadge(startedAt,updatedAt){var started=serverTimeMs(startedAt),updated=serverTimeMs(updatedAt);if(!isFinite(started)&&!isFinite(updated))return null;if(!isFinite(started))started=updated;if(!isFinite(updated))updated=started;var text=h("span",{},[]),node=h("div",{class:"live-activity",role:"status","aria-live":"off"},[h("span",{class:"live-dot","aria-hidden":"true"}),text]),b={node:node,text:text,started:started,updated:updated};livePaint(b);liveBadges.push(b);if(!liveTimer)liveTimer=setInterval(liveTick,1000);return node}
 function shamsiToIso(value){var raw=String(value||"").replace(/[۰-۹]/g,function(d){return String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))}).replace(/[٠-٩]/g,function(d){return String("٠١٢٣٤٥٦٧٨٩".indexOf(d))}).trim(),m=raw.match(/^(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})$/);if(!m)return "";var jy=+m[1],jm=+m[2],jd=+m[3];if(jm<1||jm>12||jd<1||jd>31)return "";var fmt=new Intl.DateTimeFormat("en-u-ca-persian-nu-latn",{calendar:"persian",numberingSystem:"latn",timeZone:"UTC",year:"numeric",month:"numeric",day:"numeric"}),base=Date.UTC(jy+621,0,1);for(var n=-3;n<370;n++){var dt=new Date(base+n*86400000),parts=fmt.formatToParts(dt),o={};parts.forEach(function(x){o[x.type]=x.value});if(+o.year===jy&&+o.month===jm&&+o.day===jd)return dt.getUTCFullYear()+"-"+String(dt.getUTCMonth()+1).padStart(2,"0")+"-"+String(dt.getUTCDate()).padStart(2,"0")}return ""}
 /* تقویم شمسی پنل: تبدیل جلالی و تهران بدون وابستگی بیرونی */
var JALALI_MONTHS=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
var JALALI_WEEKDAYS=["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"];
function jalaliPartsFromMs(ms){var fmt=new Intl.DateTimeFormat("en-u-ca-persian-nu-latn",{calendar:"persian",numberingSystem:"latn",timeZone:"Asia/Tehran",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",hourCycle:"h23"}),o={};fmt.formatToParts(new Date(ms)).forEach(function(x){o[x.type]=x.value});return {jy:+o.year,jm:+o.month,jd:+o.day,hh:+o.hour%24,mm:+o.minute}}
function jalaliToGregorianMs(jy,jm,jd){if(jm<1||jm>12||jd<1||jd>31)return null;var fmt=new Intl.DateTimeFormat("en-u-ca-persian-nu-latn",{calendar:"persian",numberingSystem:"latn",timeZone:"UTC",year:"numeric",month:"numeric",day:"numeric"}),base=Date.UTC(jy+621,0,1);for(var n=-3;n<500;n++){var dt=new Date(base+n*86400000),o={};fmt.formatToParts(dt).forEach(function(x){o[x.type]=x.value});if(+o.year===jy&&+o.month===jm&&+o.day===jd)return dt.getTime()}return null}
function jalaliMonthDays(jy,jm){var first=jalaliToGregorianMs(jy,jm,1),next=jm===12?jalaliToGregorianMs(jy+1,1,1):jalaliToGregorianMs(jy,jm+1,1);if(first===null||next===null)return 0;return Math.round((next-first)/86400000)}
function tehranOffsetMs(ms){var fmt=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"}),o={};fmt.formatToParts(new Date(ms)).forEach(function(x){o[x.type]=x.value});return Date.UTC(+o.year,+o.month-1,+o.day,+o.hour%24,+o.minute,+o.second)-Math.floor(ms/1000)*1000}
function jalaliDateTimeToIso(jy,jm,jd,hh,mm){var g=jalaliToGregorianMs(jy,jm,jd);if(g===null||hh<0||hh>23||mm<0||mm>59)return "";var d=new Date(g),guess=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),hh,mm);return new Date(guess-tehranOffsetMs(guess)).toISOString()}
function jalaliDateToIsoDate(jy,jm,jd){var g=jalaliToGregorianMs(jy,jm,jd);if(g===null)return "";var d=new Date(g);return d.getUTCFullYear()+"-"+String(d.getUTCMonth()+1).padStart(2,"0")+"-"+String(d.getUTCDate()).padStart(2,"0")}
function jalaliLabel(jy,jm,jd,hh,mm,withTime){var base=fa(jd)+" "+JALALI_MONTHS[jm-1]+" "+fa(jy);return withTime?base+" ساعت "+faText(String(hh).padStart(2,"0")+":"+String(mm).padStart(2,"0")):base}
function jalaliDateTimePicker(options){
 options=options||{};var withTime=options.withTime!==false,requireFuture=!!options.requireFuture;
 var selected=null,view=null,open=false;
 var today=jalaliPartsFromMs(Date.now());
 var label=h("span",{class:"jdt-ph"},[options.placeholder||"انتخاب تاریخ و ساعت شمسی"]);
 var fieldBtn=h("button",{class:"jdt-field",type:"button","aria-haspopup":"dialog","aria-expanded":"false"},[label,h("span",{"aria-hidden":"true"},["▾"])]);
 var pop=h("div",{class:"jdt-pop",role:"dialog","aria-label":"تقویم شمسی"});pop.hidden=true;
 var node=h("div",{class:"jdt"},[fieldBtn,pop]);
 function paintLabel(){if(selected){label.className="";label.textContent=jalaliLabel(selected.jy,selected.jm,selected.jd,selected.hh,selected.mm,withTime)}else{label.className="jdt-ph";label.textContent=options.placeholder||"انتخاب تاریخ و ساعت شمسی"}}
 function draft(){return view.draft}
 function paint(){
  pop.textContent="";
  var d=draft();
  var prev=h("button",{class:"jdt-nav",type:"button","aria-label":"ماه قبل"},["›"]);
  var next=h("button",{class:"jdt-nav",type:"button","aria-label":"ماه بعد"},["‹"]);
  prev.addEventListener("click",function(){view.jm--;if(view.jm<1){view.jm=12;view.jy--}paint()});
  next.addEventListener("click",function(){view.jm++;if(view.jm>12){view.jm=1;view.jy++}paint()});
  pop.appendChild(h("div",{class:"jdt-head"},[prev,h("span",{class:"jdt-title"},[JALALI_MONTHS[view.jm-1]+" "+fa(view.jy)]),next]));
  var grid=h("div",{class:"jdt-grid"});
  JALALI_WEEKDAYS.forEach(function(w){grid.appendChild(h("span",{class:"jdt-dow"},[w.slice(0,1)]))});
  var firstMs=jalaliToGregorianMs(view.jy,view.jm,1);
  var lead=(new Date(firstMs).getUTCDay()+1)%7;
  for(var i=0;i<lead;i++)grid.appendChild(h("span",{}));
  var days=jalaliMonthDays(view.jy,view.jm);
  for(var day=1;day<=days;day++)(function(day){
   var isToday=view.jy===today.jy&&view.jm===today.jm&&day===today.jd;
   var isSel=d&&d.jy===view.jy&&d.jm===view.jm&&d.jd===day;
   var isPast=view.jy<today.jy||(view.jy===today.jy&&(view.jm<today.jm||(view.jm===today.jm&&day<today.jd)));
   var btn=h("button",{class:"jdt-day"+(isToday?" today":"")+(isSel?" sel":""),type:"button","aria-label":jalaliLabel(view.jy,view.jm,day,0,0,false)},[fa(day)]);
   if(requireFuture&&isPast)btn.disabled=true;
   btn.addEventListener("click",function(){view.draft={jy:view.jy,jm:view.jm,jd:day,hh:d?d.hh:view.hh,mm:d?d.mm:view.mm};paint()});
   grid.appendChild(btn);
  })(day);
  pop.appendChild(grid);
  var err=h("div",{class:"jdt-err",role:"alert"});
  if(withTime){
   var hourSel=h("select",{"aria-label":"ساعت"}),minSel=h("select",{"aria-label":"دقیقه"});
   for(var hh=0;hh<24;hh++)hourSel.appendChild(h("option",{value:String(hh)},[faText(String(hh).padStart(2,"0"))]));
   for(var mm=0;mm<60;mm++)minSel.appendChild(h("option",{value:String(mm)},[faText(String(mm).padStart(2,"0"))]));
   hourSel.value=String(d?d.hh:view.hh);minSel.value=String(d?d.mm:view.mm);
   hourSel.addEventListener("change",function(){view.hh=+hourSel.value;if(view.draft)view.draft.hh=view.hh});
   minSel.addEventListener("change",function(){view.mm=+minSel.value;if(view.draft)view.draft.mm=view.mm});
   pop.appendChild(h("div",{class:"jdt-time"},[h("span",{},["ساعت"]),hourSel,h("span",{},[":"]),minSel,h("span",{},["دقیقه"])]));
  }
  var todayBtn=h("button",{class:"btn ghost",type:"button"},["امروز"]);
  var clearBtn=h("button",{class:"btn ghost",type:"button"},["پاک‌کردن"]);
  var okBtn=h("button",{class:"btn",type:"button"},["تأیید"]);
  todayBtn.addEventListener("click",function(){today=jalaliPartsFromMs(Date.now());view.jy=today.jy;view.jm=today.jm;view.draft={jy:today.jy,jm:today.jm,jd:today.jd,hh:view.hh,mm:view.mm};paint()});
  clearBtn.addEventListener("click",function(){selected=null;view.draft=null;paintLabel();toggle(false)});
  okBtn.addEventListener("click",function(){
   var cur=draft();
   if(!cur){err.textContent="نخست یک روز را از تقویم شمسی انتخاب کنید.";return}
   cur.hh=view.hh;cur.mm=view.mm;
   if(withTime&&requireFuture){
    var iso=jalaliDateTimeToIso(cur.jy,cur.jm,cur.jd,cur.hh,cur.mm);
    if(!iso||Date.parse(iso)<=Date.now()){err.textContent="زمان انتشار باید در آینده باشد.";return}
   }
   selected={jy:cur.jy,jm:cur.jm,jd:cur.jd,hh:cur.hh,mm:cur.mm};paintLabel();toggle(false);
  });
  pop.appendChild(err);
  pop.appendChild(h("div",{class:"jdt-actions"},[todayBtn,clearBtn,okBtn]));
 }
 function toggle(show){
  open=show;pop.hidden=!show;fieldBtn.setAttribute("aria-expanded",show?"true":"false");
  if(show){
   today=jalaliPartsFromMs(Date.now());
   var base=selected||today;
   var nextHour=new Date(Date.now()+3600000);
   var nh=jalaliPartsFromMs(nextHour.getTime());
   view={jy:base.jy,jm:base.jm,hh:selected?selected.hh:nh.hh,mm:selected?selected.mm:0,
         draft:selected?{jy:selected.jy,jm:selected.jm,jd:selected.jd,hh:selected.hh,mm:selected.mm}:null};
   paint();
  }
 }
 fieldBtn.addEventListener("click",function(){toggle(!open)});
 paintLabel();
 return {node:node,
  valueIso:function(){return selected?jalaliDateTimeToIso(selected.jy,selected.jm,selected.jd,selected.hh,selected.mm):""},
  valueDate:function(){return selected?jalaliDateToIsoDate(selected.jy,selected.jm,selected.jd):""},
  setIso:function(iso){var ms=Date.parse(iso||"");if(!isFinite(ms)){selected=null}else{var p=jalaliPartsFromMs(ms);selected={jy:p.jy,jm:p.jm,jd:p.jd,hh:p.hh,mm:p.mm}}paintLabel()},
  clear:function(){selected=null;paintLabel()},
  setDisabled:function(disabled){fieldBtn.disabled=!!disabled;if(disabled&&open)toggle(false)}};
}
function toast(m,bad){var message=String(m||"");var now=Date.now();if(tz.dataset.message===message&&now-Number(tz.dataset.at||0)<900)return;tz.dataset.message=message;tz.dataset.at=String(now);tz.textContent=faText(message);tz.className=bad?"bad":"";tz.style.display="block";clearTimeout(tzTimer);tzTimer=setTimeout(function(){tz.style.display="none"},3500)}
function fail(e){toast(e&&e.message?e.message:"خطای ناشناخته",true)}
function has(r){return !!S.user&&S.user.roles.some(function(x){return r.indexOf(x)>-1})}
var EDITORIAL_MANAGER_ROLES=["admin","development_manager","media_manager","chief_editor","managing_director"];
var EDITORIAL_DEPT_ROLES=["dept_citizenship_editor","dept_society_editor","dept_education_editor","dept_business_editor","dept_multimedia_editor","dept_international_editor","dept_other_editor"];
var EDITORIAL_CONTRIBUTOR_ROLES=["desk_editor","reporter","provincial_reporter","provincial_coordinator","volunteer_writer","scientific_collaborator","researcher","research_evaluation_manager","fact_checker","seo_editor","multimedia_producer"];
function isSeniorManagerUser(){return has(["admin","development_manager"])||!!(S.user&&(S.user.roleOptions||[]).some(function(o){return o.code==="admin"||o.code==="development_manager"}))}
function canFinalPublish(a){if(has(["admin","development_manager","media_manager","chief_editor"]))return true;if(!a)return false;var ids=S.user.departmentDeskIds||[],codes=S.user.departmentDeskCodes||[];return ids.includes(a.desk_id)||codes.includes(a.desk_code)}
function isInformationalArticle(a){if(!a)return false;var text=[a.title,a.kicker,a.lead,a.summary].filter(Boolean).join(" ");return a.slug==="cooperation"||/فراخوان همکاری با پایگاه خبری/.test(text)||/(?:معرفی|رونمایی|انتشار|منتشر شدن|منتشر شد|به بازار آمدن|در دسترس قرار گرفتن)[^.؟!]{0,80}(?:کتاب|جلد|نشریه|مجله|ماهنامه|فصلنامه)|(?:کتاب|جلد|نشریه|مجله)[^.؟!]{0,80}(?:منتشر شد|رونمایی شد|معرفی شد|به بازار آمد)|(?:برگزاری|برگزار می‌شود|برگزار شد)[^.؟!]{0,60}(?:نشست|همایش|وبینار|جشنواره|نمایشگاه|مراسم)|فراخوان[^.؟!]{0,80}(?:همکاری|مقاله|همایش|جشنواره|ثبت‌نام|ثبت نام|جذب)|دعوت به همکاری/.test(text)}
function isMultimediaArticle(a){return !!a&&(a.desk_code==="multimedia"||a.desk_id==="desk-multimedia"||a.desk_title==="چندرسانه‌ای")}
function minimumWords(a){return isMultimediaArticle(a)?0:a&&a.production_format==="analytical_report"?800:isInformationalArticle(a)?0:250}
function articleWordCount(a){if(!a)return 0;if(a.word_count!==undefined&&a.word_count!==null)return Number(a.word_count)||0;return String(a.body||"").replace(/<[^>]*>/g," ").split(/\s+/).filter(Boolean).length}
function isBelowMinimum(a){return !!a&&!a.manual_draft&&!["published","corrected","archived"].includes(a.status)&&articleWordCount(a)<minimumWords(a)}
function belowMinimumText(a){return "متن زیر حداقل است: "+fa(articleWordCount(a))+" واژه از حداقل "+fa(minimumWords(a))+" واژه ("+(minimumWords(a)===800?"گزارش تحلیلی":"خبر")+"). ویرایشگر باز است و تولید مجدد در دسترس است؛ انتشار تا رسیدن متن به حداقل بسته می‌ماند."}
function incompleteReasonText(a,w,q){var reason=(w&&(w.stop_reason||w.regenerate_error))||(q&&q.reason)||a.workflow_stop_reason||a.queue_reason||a.editorial_reason||"";return reason?" علت ثبت‌شده: "+reason:""}
function canRejectFinal(deskId){return has(["admin","media_manager","chief_editor"])||!!(deskId&&(S.user.departmentDeskIds||[]).includes(deskId))}
function canDismissRadar(item){if(has(["admin","development_manager","media_manager","chief_editor","managing_director","desk_editor"]))return true;if(!item)return (S.user.departmentDeskIds||[]).length>0;return canSelectSubject(item)}
function canSelectSubject(item){if(has(["admin","media_manager","chief_editor"]))return true;if(!item)return (S.user.departmentDeskIds||[]).length>0;var aiMap={citizenship:"rights",society:"society",education:"education-public",business:"economy",multimedia:"multimedia",international:"world"};return (S.user.departmentDeskIds||[]).includes(item.source_desk_id)||(S.user.departmentDeskIds||[]).includes(item.desk_id)||(S.user.departmentDeskCodes||[]).includes(aiMap[item.ai_desk_code])||(S.user.departmentDeskCodes||[]).includes(item.source_desk_code)}
function rejectSubjectButton(payload,onDone,showFeedback){
 var btn=h("button",{class:"btn danger reject-subject-action",type:"button"},["رد سوژه"]);
 btn.addEventListener("click",function(){
  if(btn.disabled)return;btn.disabled=true;btn.textContent="در حال رد سوژه…";
  if(showFeedback)showFeedback("در حال رد سوژه…");
  api("/api/final-approval/reject","POST",payload).then(function(){
   toast("سوژه رد شد و از فهرست کنار رفت.");
   if(onDone)onDone();else btn.closest(".card")&&btn.closest(".card").remove();
  }).catch(function(e){btn.disabled=false;btn.textContent="رد سوژه";if(showFeedback)showFeedback("رد سوژه انجام نشد: "+((e&&e.message)||"خطای ناشناخته")+"؛ دوباره تلاش کنید.",true);else fail(e)});
 });
 return btn;
}
// سربرگ‌های تحریریه از editorial_menu سرور ساخته می‌شوند؛ اگر داده سرور
// هنوز در پنل نیست، همین منطق دقیقاً هم‌خوان با editorialMenuFor سمت
// سرور است، با این اصلاح که دسترسی اعطایی فقط همان بخش را اضافه می‌کند
// و نقش بدون تحریریه هرگز منوی کامل نمی‌گیرد.
function canDeleteArticleItem(a){if(!a)return false;return ["published","corrected"].includes(a.status)?has(["admin","development_manager","chief_editor","media_manager"]):(has(EDITORIAL_MANAGER_ROLES.concat(["desk_editor"]))||(S.user.departmentDeskIds||[]).includes(a.desk_id)||(a.author_id===S.user.id&&!has(["auditor"])))}
function canDeleteIdeaItem(item){return !!item&&(has(EDITORIAL_MANAGER_ROLES.concat(["desk_editor"]))||(S.user.departmentDeskIds||[]).includes(item.desk_id)||item.created_by===S.user.id||item.assigned_editor_id===S.user.id)}
// حذف زیر هر خبر/سوژه در هر صفحه (دستور شهرام): برچسب و جای یکدست،
// تأیید دوضربه‌ای، مجوز نهایی در سرور؛ منتشرشده از سایت خارج و برای
// سابقه مالی بایگانی می‌شود و سوژه با پرونده و گردش و صفش بسته می‌شود.
function deleteItemButton(opts){
 var btn=h("button",{class:"btn danger item-delete-action",type:"button"},["حذف"]);
 btn.addEventListener("click",function(){
  if(btn.disabled)return;
  if(btn.dataset.armed!=="1"){btn.dataset.armed="1";btn.textContent="برای حذف قطعی دوباره بزنید";toast("این مورد حذف شود؟ برای تأیید، دکمه حذف را دوباره بزنید.",true);setTimeout(function(){if(btn.dataset.armed==="1"){delete btn.dataset.armed;btn.textContent="حذف"}},8000);return}
  delete btn.dataset.armed;btn.disabled=true;btn.textContent="در حال حذف…";
  var call;
  if(opts.kind==="article")call=api("/api/articles/delete","POST",{ids:[opts.id]}).then(function(r){if(!r.deleted_count)throw new Error(((r.failures||[])[0]||{}).error||"حذف انجام نشد.")});
  else if(opts.kind==="idea")call=api("/api/story-ideas/"+encodeURIComponent(opts.id),"DELETE",{}).then(function(r){if(!r||r.deleted!==true)throw new Error("حذف سوژه در سرور تأیید نشد.")});
  else if(opts.kind==="radar")call=api("/api/radar/items/"+encodeURIComponent(opts.id)+"/dismiss","POST",{}).then(function(r){if(!r||r.status!=="dismissed")throw new Error("حذف سوژه رادار در سرور تأیید نشد.")});
  else if(opts.kind==="source")call=api("/api/sources/"+encodeURIComponent(opts.id),"DELETE",{}).then(function(r){if(!r||r.ok!==true)throw new Error("حذف منبع در سرور تأیید نشد.")});
  else if(opts.kind==="assignment")call=api("/api/assignments/"+encodeURIComponent(opts.id),"DELETE",{}).then(function(r){if(!r||r.ok!==true)throw new Error("حذف مأموریت در سرور تأیید نشد.")});
  else call=api("/api/final-approval/reject","POST",{article_id:opts.article_id||null,queue_id:opts.queue_id||null,workflow_id:opts.workflow_id||null}).then(function(r){if(!r||r.ok!==true)throw new Error("رد مورد در سرور تأیید نشد.")});
  call.then(function(){toast("حذف شد.");if(opts.onDone)opts.onDone();else{var card=btn.closest(".card, .selected-process-item");if(card)card.remove()}}).catch(function(e){btn.disabled=false;btn.textContent="حذف";fail(e)});
 });
 return btn;
}
// پیوست عکس، فایل و ویدیو زیر هر خبر/سوژه (دستور شهرام، ۸ دی ۱۴۰۵:
// «زیر خبر چرا جای پیوست عکس، فایل و ویدیو نداره»). سه دکمه همیشه
// دیده می‌شوند؛ مجوز نهایی در سرور با همان نقش‌های ویرایش همان مورد
// سنجیده می‌شود و این کنترل فقط برای نقش مجاز ساخته می‌شود.
function canAttachToArticle(item){
 if(!item||!S.user)return false;
 var dept=(S.user.departmentDeskIds||[]).includes(item.desk_id);
 if(["published","corrected"].includes(item.status))return has(["admin","development_manager","chief_editor"])||dept;
 if(item.status==="archived")return has(["admin","development_manager","media_manager","chief_editor","managing_director","desk_editor"]);
 return has(["admin","development_manager","media_manager","chief_editor","managing_director","desk_editor"])||dept||item.author_id===S.user.id;
}
function itemAttachmentControls(opts){
 opts=opts||{};
 var articleId=opts.articleId||null;
 var status=h("p",{class:"item-attachment-status",role:"status","aria-live":"polite"},[]);
 var progressBar=h("div",{}),progress=h("div",{class:"item-attachment-progress"},[progressBar]);
 var photoInput=h("input",{type:"file",accept:"image/jpeg,image/png,image/webp,image/gif,image/avif","aria-label":"انتخاب عکس خبر"});
 var fileInput=h("input",{type:"file",accept:".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.odt,.ods,.odp,.rtf,.zip","aria-label":"انتخاب فایل پیوست خبر"});
 var videoInput=h("input",{type:"file",accept:"video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm","aria-label":"انتخاب ویدیوی خبر"});
 [photoInput,fileInput,videoInput].forEach(function(input){input.style.display="none"});
 var provenance=inp("text","منشأ عکس (اختیاری؛ مثلاً عکس اختصاصی فصل سوم یا نام عکاس)");
 provenance.setAttribute("aria-label","منشأ عکس");
 var photoConfirm=h("button",{class:"btn item-attach-photo-confirm",type:"button"}, ["ثبت عکس به‌عنوان جلد خبر"]);
 var photoNote=h("div",{class:"item-attachment-photo-note"},[provenance,photoConfirm]);
 photoNote.style.display="none";
 var photoBtn=h("button",{class:"btn ghost item-attach-photo",type:"button"},["پیوست عکس"]);
 var fileBtn=h("button",{class:"btn ghost item-attach-file",type:"button"},["پیوست فایل"]);
 var videoBtn=h("button",{class:"btn ghost item-attach-video",type:"button"},["پیوست ویدیو"]);
 var buttons=[photoBtn,fileBtn,videoBtn,photoConfirm];
 var busy=false;
 function say(message,bad){
  status.textContent=message||"";
  status.className="item-attachment-status"+(bad?" bad":"");
  if(opts.showFeedback)opts.showFeedback(message,bad);
 }
 function setBusy(on){
  busy=on;
  buttons.forEach(function(btn){btn.disabled=on});
  if(!on){progress.style.display="none";progressBar.style.width="0"}
 }
 function showProgress(pct,label){
  progress.style.display="block";
  progressBar.style.width=Math.max(0,Math.min(100,pct||0))+"%";
  say(label+"… "+fa(pct||0)+"٪");
 }
 function noArticle(){
  say("هنوز پرونده خبر این سوژه ساخته نشده است؛ پس از تأیید سوژه و ساخت پرونده، پیوست عکس، فایل و ویدیو همین‌جا فعال می‌شود.",true);
  toast("هنوز پرونده خبر این سوژه ساخته نشده است.",true);
 }
 function finish(kind,result,fallback){
  setBusy(false);
  var message=(result&&result.message)||fallback;
  say(message);toast(message);
  if(opts.onDone)opts.onDone(kind,result);
 }
 function failed(error,label){
  setBusy(false);
  var message=label+" انجام نشد: "+((error&&error.message)||"خطای ناشناخته");
  say(message,true);toast(message,true);
 }
 photoBtn.addEventListener("click",function(){if(busy)return;if(!articleId){noArticle();return}photoInput.click()});
 fileBtn.addEventListener("click",function(){if(busy)return;if(!articleId){noArticle();return}fileInput.click()});
 videoBtn.addEventListener("click",function(){if(busy)return;if(!articleId){noArticle();return}videoInput.click()});
 photoInput.addEventListener("change",function(){
  var file=photoInput.files&&photoInput.files[0];
  if(!file)return;
  if(!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type||"")&&!/\.(jpe?g|png|webp|gif|avif)$/i.test(file.name||"")){
   say("فقط تصویرهای JPEG، PNG، WebP، GIF و AVIF پذیرفته می‌شوند.",true);return;
  }
  photoNote.style.display="grid";
  say("عکس انتخاب شد: "+file.name+"؛ منشأ آن را اگر می‌دانید بنویسید و «ثبت عکس به‌عنوان جلد خبر» را بزنید. عکس دستی قفل می‌شود و خودکار جایگزین نمی‌شود.");
  provenance.focus();
 });
 photoConfirm.addEventListener("click",function(){
  var file=photoInput.files&&photoInput.files[0];
  if(!file){say("نخست با «پیوست عکس» یک عکس انتخاب کنید.",true);return}
  setBusy(true);showProgress(0,"در حال بارگذاری عکس");
  uploadImage("/api/articles/"+encodeURIComponent(articleId)+"/image",file,{provenance:provenance.value.trim()},function(pct){showProgress(pct,"در حال بارگذاری عکس")})
   .then(function(result){
    photoNote.style.display="none";try{photoInput.value=""}catch(e){}
    finish("photo",result,result&&result.workflow_resumed?"عکس جلد ثبت و قفل شد؛ توقف کنترل تصویر برداشته شد و گردش از راستی‌آزمایی ادامه پیدا می‌کند.":"عکس جلد ثبت و قفل شد؛ نسخه سبک ۶۴۰ پیکسلی آن هم ساخته شد.");
   })
   .catch(function(error){failed(error,"پیوست عکس")});
 });
 fileInput.addEventListener("change",function(){
  var file=fileInput.files&&fileInput.files[0];
  if(!file)return;
  var error=attachmentFileError(file);
  if(error){say(error,true);toast(error,true);return}
  setBusy(true);showProgress(0,"در حال بارگذاری فایل پیوست");
  uploadAttachment(articleId,file,function(pct){showProgress(pct,"در حال بارگذاری فایل پیوست")})
   .then(function(result){try{fileInput.value=""}catch(e){}finish("file",result,"فایل پیوست ثبت شد؛ پس از انتشار در «منابع و مستندات» خبر دیده می‌شود.")})
   .catch(function(error){failed(error,"پیوست فایل")});
 });
 videoInput.addEventListener("change",function(){
  var file=videoInput.files&&videoInput.files[0];
  if(!file)return;
  var error=videoFileError(file);
  if(error){say(error,true);toast(error,true);return}
  setBusy(true);showProgress(0,"در حال بارگذاری ویدیو");
  uploadVideo("/api/articles/"+encodeURIComponent(articleId)+"/video",file,"",function(pct,detail){
    if(pct===null||pct===undefined){if(detail)say(detail);return}
    progress.style.display="block";progressBar.style.width=Math.max(0,Math.min(100,pct))+"%";
    say(detail||("در حال بارگذاری ویدیو… "+fa(pct)+"٪"));
   })
   .then(function(result){try{videoInput.value=""}catch(e){}finish("video",result,"ویدیو ثبت شد و همراه خبر در بخش چندرسانه‌ای پخش می‌شود.")})
   .catch(function(error){failed(error,"پیوست ویدیو")});
 });
 return h("div",{class:"item-attachments"},[
  h("div",{class:"item-attachment-actions"},[photoBtn,fileBtn,videoBtn]),
  photoInput,fileInput,videoInput,photoNote,progress,status
 ]);
}
// ساخت کنترل فقط برای نقشی که ویرایش همان مورد را دارد؛ سوژه بدون
// پرونده خبر هم دکمه‌ها را می‌بیند و علت فعال‌نبودن روی کارت گفته می‌شود.
function attachmentControlsFor(item,onDone,showFeedback){
 item=item||{};
 var articleId=item.article_id||item.id||null;
 var probe={desk_id:item.desk_id||item.article_desk_id||null,author_id:item.author_id||item.article_author_id||item.created_by||null,status:item.article_status||item.status||""};
 if(articleId&&!canAttachToArticle(probe))return null;
 if(!articleId&&!(has(["admin","development_manager","media_manager","chief_editor","managing_director","desk_editor"])||(S.user.departmentDeskIds||[]).includes(probe.desk_id)||probe.author_id===S.user.id||item.assigned_editor_id===S.user.id))return null;
 return itemAttachmentControls({articleId:articleId,onDone:onDone,showFeedback:showFeedback});
}
function assignmentMenuLabel(roles){
 var list=roles||((S.user&&S.user.roles)||[]);
 var hasRole=function(wanted){return wanted.some(function(r){return list.includes(r)})};
 var deptUser=hasRole(EDITORIAL_DEPT_ROLES)&&!hasRole(EDITORIAL_MANAGER_ROLES);
 var globalAssigner=hasRole(EDITORIAL_MANAGER_ROLES)||hasRole(["desk_editor"]);
 return deptUser?"سفارش کار و پیگیری":globalAssigner?"ارجاعات سردبیر":"مأموریت‌های من";
}
function editorialMenuForClient(user){
 var roles=(user&&user.roles)||[],access=(user&&user.panelAccess)||[];
 var hasRole=function(list){return list.some(function(r){return roles.includes(r)})};
 var granted=access.filter(function(c){return c!=="members"});
 var financeOnly=roles.length===1&&hasRole(["finance_manager"]);
 var deptUser=hasRole(EDITORIAL_DEPT_ROLES)&&!hasRole(EDITORIAL_MANAGER_ROLES);
 var globalAssigner=hasRole(EDITORIAL_MANAGER_ROLES)||hasRole(["desk_editor"]);
 var assignmentLabel=assignmentMenuLabel(roles);
 var auditorOnly=hasRole(["auditor"])&&!hasRole(EDITORIAL_MANAGER_ROLES);
 var contributorOnly=hasRole(EDITORIAL_CONTRIBUTOR_ROLES)&&!hasRole(EDITORIAL_MANAGER_ROLES)&&!deptUser;
 var hasEditorialRole=hasRole([].concat(EDITORIAL_MANAGER_ROLES,EDITORIAL_DEPT_ROLES,EDITORIAL_CONTRIBUTOR_ROLES,["auditor"]));
 if(financeOnly&&!granted.length)return [];
 if(!hasEditorialRole&&!granted.length)return [];
 var queue=[["essays","مقالات"],["articles","فهرست خبرها"],["ideas","سوژه‌ها"],["radar","رادار خبری"],["factcheck","راستی‌آزمایی"],["finalapproval","منتظر تأیید انتشار"]];
 if(hasRole(EDITORIAL_MANAGER_ROLES))queue.push(["editorialreview","صف مدیر"]);
 var tabs;
 if(!hasEditorialRole)tabs=[];
 else if(auditorOnly)tabs=[["dashboard","نمای کلی"],["publication","تولید خبر"]].concat(queue,[["account","حساب کاربری"]]);
 else if(deptUser)tabs=[["dashboard","پیشخوان دپارتمان"],["publication","تولید خبر"]].concat(queue,[["assignments",assignmentLabel],["chat","گفت‌وگو"],["account","حساب کاربری"]]);
 else if(contributorOnly)tabs=[["dashboard","نمای کلی"],["publication","تولید خبر"],["essays","مقالات"],["articles","فهرست خبرها"],["ideas","سوژه‌ها"],["radar","رادار خبری"],["assignments",assignmentLabel],["chat","گفت‌وگو"],["account","حساب کاربری"]];
 else tabs=[["dashboard","نمای کلی"],["publication","تولید خبر"]].concat(queue,[["telegram","تلگرام"],["instagram","اینستاگرام"],["assignments",assignmentLabel],["sources","منابع"],["desks","بخش‌های خبری"],["chat","گفت‌وگو"],["account","حساب کاربری"]]);
 if(hasRole(EDITORIAL_MANAGER_ROLES))tabs.push(["smart","تنظیمات انتشار هوشمند"],["analytics","تحلیل سایت و اخبار"],["organization","ساختار سازمانی"]);
 if(hasRole(["admin","media_manager"]))tabs.push(["ai-usage","هوش مصنوعی و هزینه‌ها"]);
 if(hasRole(["admin","media_manager","development_manager"]))tabs.push(["users","کاربران"]);
 var extra={analytics:"تحلیل سایت و اخبار",organization:"ساختار سازمانی",telegram:"تلگرام",instagram:"اینستاگرام",assignments:assignmentLabel,sources:"منابع",desks:"بخش‌های خبری",chat:"گفت‌وگو",radar:"رادار خبری",ideas:"سوژه‌ها",articles:"مدیریت مطالب",factcheck:"راستی‌آزمایی",finalapproval:"منتظر تأیید انتشار",editorialreview:"صف مدیر",publication:"تولید خبر",dashboard:"نمای کلی"};
 if(!auditorOnly)granted.forEach(function(code){if(extra[code]&&!tabs.some(function(t){return t[0]===code}))tabs.push([code,extra[code]])});
 var href=function(id,scope){return id==="smart"?"/panel/workflow/smart":"/panel/"+id+(scope?"?scope="+scope:"")};
 var assignmentItems=!hasEditorialRole?["assignments"]:(deptUser?[{id:"assignments",label:"ارجاع‌های ورودی و سفارش کار و پیگیری",scope:"reporters"}]:globalAssigner?[{id:"assignments",label:"ارجاع به دپارتمان",scope:"department"},{id:"assignments",label:"ارجاع به خبرنگاران حرفه‌ای و افتخاری و پیگیری",scope:"reporters"}]:[{id:"assignments",label:"مأموریت‌های من و پیگیری ارجاع‌ها",scope:"reporters"}]);
 var groups=[
  {label:"نمای کلی",items:["dashboard"]},
  {label:"تولید خبر",items:["publication","essays","desks"]},
  {label:"صف‌های تحریریه",items:["articles","ideas","radar","factcheck","finalapproval","editorialreview"]},
  {label:"منابع و پایش",items:["sources"]},
  {label:assignmentLabel,items:assignmentItems},
  {label:"ارتباطات و کانال‌ها",items:["telegram","instagram","chat"]},
  {label:"مدیریت و تحلیل",items:["analytics","ai-usage","organization","smart"]},
  {label:"حساب و تنظیمات",items:["account","users"]}
 ];
 var out=[];
 groups.forEach(function(g){
  var items=[];
  g.items.forEach(function(item){
   if(typeof item==="string"){var tab=tabs.find(function(t){return t[0]===item});if(tab)items.push({label:tab[1],href:href(tab[0])})}
   else if(tabs.some(function(t){return t[0]===item.id}))items.push({label:item.label,href:href(item.id,item.scope)});
  });
  if((deptUser||contributorOnly)&&g.label==="حساب و تنظیمات")items.unshift({label:"ثبت هزینه ایاب‌وذهاب و مأموریت",href:"/panel/finance#my-expense"});
  if(items.length)out.push({label:g.label,items:items});
 });
 return out;
}
function serverEditorialMenu(){
 var menu=S.editorialMenu||(S.user&&S.user.editorial_menu);
 return Array.isArray(menu)?menu:null;
}

function field(l,i){return h("label",{class:"f"},[h("span",{},[l]),i])}
function mediaSection(children){return h("details",{class:"media-compact attachment-controls"},[h("summary",{},[h("span",{},["پیوست ویدیو و فایل"]),h("span",{class:"media-hint"},["ویدیو تا ۳۰۰ مگابایت • فایل تا ۲۵ مگابایت"]),h("span",{class:"media-chevron","aria-hidden":"true"},["▾"])]),h("div",{class:"media-compact-body"},children)])}
function photoOutside(children){return h("div",{class:"photo-outside"},children)}
function imageAttachField(input,label){input.style.display="none";var btn=h("button",{class:"btn ghost",type:"button"},[label||"انتخاب عکس"]);btn.addEventListener("click",function(){input.click()});var name=h("span",{class:"mut"},[""]);input.addEventListener("change",function(){var f=input.files&&input.files[0];name.textContent=f?f.name:""});return h("div",{class:"media-actions"},[btn,input,name])}
function videoAttachField(input){input.style.display="none";function pick(accept){input.accept=accept;input.click()}var gallery=h("button",{class:"btn",type:"button"},["انتخاب ویدیو از گالری"]);gallery.addEventListener("click",function(){pick("video/*")});var attach=h("button",{class:"btn ghost",type:"button"},["انتخاب فایل پیوست ویدیو"]);attach.addEventListener("click",function(){pick("video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm")});return h("div",{class:"f video-attach"},[h("div",{class:"media-actions"},[gallery,attach]),input,h("span",{class:"mut",style:"display:block;margin-top:4px"},["MP4 و MOV و WebM تا ۳۰۰ مگابایت؛ ویدیوی بزرگ تکه‌تکه و ادامه‌پذیر بارگذاری می‌شود."])])}
function inp(type,ph){return h("input",{type:type,placeholder:ph||""})}
// دکمهٔ «میان‌تیتر»: علامت ## را در ابتدای خط (یا خط‌های انتخاب‌شده) درج یا برمی‌دارد تا سایت آن را بولد و آبی نمایش دهد.
function toggleSubheading(ta){
 var v=ta.value,s=ta.selectionStart,e=ta.selectionEnd;
 var a=v.lastIndexOf("\n",s-1)+1,b=v.indexOf("\n",e);if(b<0)b=v.length;
 var lines=v.slice(a,b).split("\n"),marked=/^\s*#{2,6}\s+/,work=lines.filter(function(l){return l.trim()});
 var allMarked=work.length>0&&work.every(function(l){return marked.test(l)});
 var out=lines.map(function(l){if(!l.trim())return l;return allMarked?l.replace(marked,""):"## "+l.replace(marked,"")}).join("\n");
 ta.value=v.slice(0,a)+out+v.slice(b);
 ta.focus();ta.setSelectionRange(a,a+out.length);
 ta.dispatchEvent(new Event("input",{bubbles:true}));
}
function bodyField(label,ta){
 var btn=h("button",{class:"btn ghost subheading-btn",type:"button",title:"خط یا خط‌های انتخاب‌شده را به میان‌تیتر (بولد و آبی) تبدیل می‌کند؛ با زدن دوباره برمی‌گردد"},["میان‌تیتر"]);
 btn.addEventListener("click",function(){toggleSubheading(ta)});
 return h("div",{class:"f"},[h("span",{},[label]),h("div",{class:"subheading-bar",style:"display:flex;gap:8px;align-items:center;margin:4px 0"},[btn,h("span",{class:"mut",style:"font-size:12px"},["مکان‌نما را روی خط عنوان بگذارید و بزنید"])]),ta]);
}

function productionFormatSelect(current){
 var sel=h("select",{class:"production-format-select","aria-label":"قالب تولید"},[
  h("option",{value:"news"},["خبر"]),
  h("option",{value:"analytical_report"},["گزارش تحلیلی"])
 ]);
 sel.value=current==="analytical_report"?"analytical_report":"news";
 return sel;
}
function productionFormatField(current){
 var sel=productionFormatSelect(current);
 return {node:field("قالب تولید",sel),select:sel,value:function(){return sel.value}};
}
function convertFormatControl(options){
 options=options||{};
 // قالب تولید در همه صفحات داخلی یکسان است: کشویی «خبر / گزارش تحلیلی»
 // با مقدار فعلی مطلب؛ تغییر آن دکمه ذخیره را فعال می‌کند و ذخیره،
 // تبدیل قالب و تولید متن تازه را همان لحظه شروع می‌کند.
 var current=options.productionFormat==="analytical_report"?"analytical_report":"news";
 var submitting=false;
 var formatField=productionFormatField(current);
 var status=h("p",{class:"convert-format-status",role:"status","aria-live":"polite"},[]);
 var btn=h("button",{class:"btn ghost convert-format-action production-format-save",type:"button",disabled:true},["تغییری در قالب تولید نیست"]);
 function targetLabel(){return formatField.value()==="analytical_report"?"تبدیل به گزارش تحلیلی":"تبدیل به خبر"}
 function refresh(){
  var dirty=formatField.value()!==current;
  btn.disabled=submitting||!dirty;
  btn.textContent=submitting?("در حال "+targetLabel()+"…"):(dirty?("ذخیره قالب و "+targetLabel()):"تغییری در قالب تولید نیست");
  btn.classList.toggle("is-dirty",dirty&&!submitting);
 }
 formatField.select.addEventListener("change",refresh);
 formatField.select.addEventListener("input",refresh);
 btn.addEventListener("click",function(){
  if(submitting){options.showFeedback("تبدیل قالب در حال انجام است؛ همین کارت به‌روز می‌شود.");return}
  var target=formatField.value();
  if(target===current)return;
  var isReport=target==="news";
  var label=targetLabel();
  submitting=true;refresh();
  var startedAt=Date.now();
  var stageLabels={queued:"در صف تبدیل",sources:"در حال جست‌وجوی منابع",drafting:"در حال تدوین متن تازه",image:"در حال کنترل عکس",verification:"در حال راستی‌آزمایی",ready:"آماده بازبینی",failed:"ناموفق"};
  function paint(stage){
   var seconds=Math.max(0,Math.round((Date.now()-startedAt)/1000));
   status.textContent=label+" شروع شد؛ معمولاً ۱ تا ۳ دقیقه طول می‌کشد. مرحله: "+(stageLabels[stage]||"در حال انجام")+" ("+fa(seconds)+" ثانیه). تا آماده‌شدن متن تازه، متن فعلی دست‌نخورده می‌ماند؛ متن تازه در «منتظر تأیید انتشار»"+(isReport?"":" و بخش «گزارش روز»")+" می‌نشیند.";
  }
  paint("queued");options.showFeedback(status.textContent);
  var ticker=setInterval(function(){paint(status.dataset.stage||"queued")},1000);
  function finish(ok,message){
   clearInterval(ticker);submitting=false;
   if(ok)current=target;
   refresh();
   status.textContent=message;options.setNotice(message);options.showFeedback(message,!ok);
   if(ok)setTimeout(options.load,1200);
  }
  function poll(attempt){
   api("/api/drafts/run","POST",{action:"regenerate_status",article_id:options.articleId}).then(function(r){
    var regen=(r&&r.regenerate)||{};
    status.dataset.stage=regen.regenerate_stage||"queued";paint(status.dataset.stage);
    if(regen.regenerate_status==="done"){finish(true,isReport?"به خبر تبدیل شد؛ متن تازه برای بازبینی در «منتظر تأیید انتشار» است.":"به گزارش تحلیلی تبدیل شد و به بخش «گزارش روز» رفت؛ متن تازه برای بازبینی در «منتظر تأیید انتشار» است.");return}
    if(regen.regenerate_status==="failed"){finish(false,"تبدیل انجام نشد: "+(regen.regenerate_error||"علت نامشخص")+" متن قبلی دست‌نخورده ماند؛ دوباره بزنید.");return}
    if(attempt>=72){finish(false,"تبدیل هنوز تمام نشده است؛ چند دقیقه دیگر به «منتظر تأیید انتشار» سر بزنید. درخواست در صف مانده و خودکار ادامه پیدا می‌کند.");return}
    setTimeout(function(){poll(attempt+1)},5000);
   }).catch(function(){if(attempt>=72){finish(false,"وضعیت تبدیل خوانده نشد؛ چند دقیقه دیگر به «منتظر تأیید انتشار» سر بزنید.");return}setTimeout(function(){poll(attempt+1)},5000)});
  }
  options.withTimeout(api("/api/drafts/run","POST",{action:"regenerate_article",article_id:options.articleId,production_format:target,convert_format:true})).then(function(r){
   if(r&&r.queued===false&&r.ok){finish(true,isReport?"به خبر تبدیل شد؛ متن تازه برای بازبینی در «منتظر تأیید انتشار» است.":"به گزارش تحلیلی تبدیل شد و به بخش «گزارش روز» رفت؛ متن تازه برای بازبینی در «منتظر تأیید انتشار» است.");return}
   if(r&&r.queued===false&&!r.ok){finish(false,(r&&r.message)||"تبدیل به نتیجه نرسید؛ متن قبلی دست‌نخورده ماند.");return}
   poll(0);
  }).catch(function(e){poll(0)});
 });
 refresh();
 return h("div",{class:"convert-format-control production-format-control"},[formatField.node,btn,status]);
}
function regenerateFeedbackControl(options){
 options=options||{};
 var submitting=false;
 var inputId="regenerate-feedback-"+String(options.articleId||"article").replace(/[^A-Za-z0-9_-]/g,"-");
 var textarea=h("textarea",{class:"regenerate-feedback-input",id:inputId,rows:"3",maxlength:"2000",placeholder:"مثلاً: تحلیل کلی است و قانون حاکم را نام نبرده؛ تیتر هم معنای روشنی ندارد."});
 var status=h("p",{class:"regenerate-feedback-status",role:"status","aria-live":"polite"},[]);
 var submit=h("button",{class:"btn ghost regenerate-article-action regenerate-feedback-submit",type:"submit"},["تولید مجدد خبر"]);
 var toggle=h("button",{class:"btn ghost regenerate-feedback-toggle",type:"button","aria-expanded":"false"},["ذکر ایرادات و تولید مجدد خبر"]);
 var formatField=productionFormatField(options.productionFormat);
 var claudeCheck=h("input",{type:"checkbox",class:"regenerate-claude-manual"});
 var form=h("form",{class:"regenerate-feedback-form"},[
  formatField.node,
  h("label",{class:"regenerate-claude-label"},[claudeCheck," تولید همین مورد با Claude (پولی، فقط انتخاب دستی مدیر)"]),
  h("label",{for:inputId},["ایراد متن فعلی چیست؟",textarea]),
  h("p",{class:"regenerate-feedback-help"},["هرچه دقیق‌تر بنویسید، در تنظیم دوباره همان ایراد تکرار نمی‌شود. مطلب از زاویه دیگری تنظیم می‌شود و متن قبلی تکرار نمی‌شود؛ عکس دستی حفظ و تأییدهای قبلی باطل می‌شود."]),
  status,
  submit
 ]);
 form.hidden=true;
 toggle.addEventListener("click",function(){
  form.hidden=!form.hidden;
  toggle.setAttribute("aria-expanded",form.hidden?"false":"true");
  if(!form.hidden)textarea.focus();
 });
 form.addEventListener("submit",function(event){
  event.preventDefault();
  if(submitting){options.showFeedback("تنظیم دوباره مطلب در حال انجام است؛ همین کارت به‌روز می‌شود.");return}
  submitting=true;
  var feedback=textarea.value.trim();
  var startedAt=Date.now();
  textarea.disabled=true;submit.disabled=true;
  submit.textContent="در حال تنظیم دوباره مطلب…";
  var stageLabels={queued:"در صف تنظیم دوباره",sources:"در حال جست‌وجوی منابع",drafting:"در حال تدوین متن تازه",image:"در حال کنترل عکس",verification:"در حال راستی‌آزمایی",ready:"آماده بازبینی",failed:"ناموفق"};
  function paint(stage){
   var seconds=Math.max(0,Math.round((Date.now()-startedAt)/1000));
   status.textContent="تنظیم دوباره شروع شد؛ معمولاً ۱ تا ۳ دقیقه طول می‌کشد. مرحله: "+(stageLabels[stage]||"در حال انجام")+" ("+fa(seconds)+" ثانیه). همین کارت به‌روز می‌شود و متن تازه در «منتظر تأیید انتشار» و «فهرست خبرها» می‌نشیند؛ صفحه را ترک کردید، چند دقیقه دیگر به همان بخش‌ها سر بزنید.";
  }
  paint("queued");options.showFeedback(status.textContent);
  var ticker=setInterval(function(){paint(status.dataset.stage||"queued")},1000);
  function finish(ok,message){
   clearInterval(ticker);submitting=false;textarea.disabled=false;submit.disabled=false;
   submit.textContent="تولید مجدد خبر";
   status.textContent=message;options.setNotice(message);options.showFeedback(message,!ok);
   if(ok)setTimeout(options.load,1200);
  }
  function poll(attempt){
   api("/api/drafts/run","POST",{action:"regenerate_status",article_id:options.articleId}).then(function(r){
    var regen=(r&&r.regenerate)||{};
    status.dataset.stage=regen.regenerate_stage||"queued";paint(status.dataset.stage);
    if(regen.regenerate_status==="done"){finish(true,"مطلب دوباره تنظیم شد؛ تیتر و متن تازه روی همین کارت آمده و برای بازبینی در «منتظر تأیید انتشار» است.");return}
    if(regen.regenerate_status==="failed"){finish(false,"تنظیم دوباره انجام نشد: "+(regen.regenerate_error||"علت نامشخص")+" ایراد نوشته‌شده حفظ شده است؛ دوباره بزنید.");return}
    if(attempt>=72){finish(false,"تنظیم دوباره هنوز تمام نشده است؛ چند دقیقه دیگر به «منتظر تأیید انتشار» یا «فهرست خبرها» سر بزنید. درخواست در صف مانده و خودکار ادامه پیدا می‌کند.");return}
    setTimeout(function(){poll(attempt+1)},5000);
   }).catch(function(){if(attempt>=72){finish(false,"وضعیت تنظیم دوباره خوانده نشد؛ چند دقیقه دیگر به «منتظر تأیید انتشار» سر بزنید.");return}setTimeout(function(){poll(attempt+1)},5000)});
  }
  options.withTimeout(api("/api/drafts/run","POST",{action:"regenerate_article",article_id:options.articleId,feedback:feedback,production_format:formatField.value(),ai_provider:claudeCheck.checked?"claude":"auto"})).then(function(r){
   if(r&&r.queued===false&&r.ok){finish(true,(r&&r.message)||"مطلب دوباره تنظیم شد؛ متن تازه برای بازبینی آماده است.");return}
   if(r&&r.queued===false&&!r.ok){finish(false,(r&&r.message)||"تنظیم دوباره به نتیجه نرسید؛ دوباره بزنید.");return}
   poll(0);
  }).catch(function(e){
   // پاسخ آغاز ممکن است گم شود ولی درخواست ثبت شده باشد؛ وضعیت واقعی را بپرس.
   poll(0);
  });
 });
 return h("div",{class:"regenerate-feedback-control"},[toggle,form]);
}

function api(path,method,body,hdr,retried){
 var o={method:method||"GET",headers:hdr||{},credentials:"same-origin"};
 try{o.signal=AbortSignal.timeout(45000)}catch(e){}
 if(S.token)o.headers.Authorization="Bearer "+S.token;
 if(S.activeRole)o.headers["x-active-role"]=S.activeRole;
 if(body){o.headers["Content-Type"]="application/json";o.body=JSON.stringify(body)}
 return fetch(path,o).then(function(r){return r.json().catch(function(){return {}}).then(function(d){
  if(!r.ok){
   if(r.status===401&&S.activeRole&&!retried){S.activeRole=null;mem("active-role",null);return api(path,method,body,hdr,true)}
   if(r.status===401&&S.token&&path.indexOf("/api/auth/")!==0){fetch("/api/auth/me",{credentials:"same-origin",headers:S.token?{Authorization:"Bearer "+S.token}:{}}).then(function(mr){return mr.json().catch(function(){return {}})}).then(function(md){if(!md.user)logout()}).catch(function(){})}
   var error=new Error(d.error||("خطا ("+fa(r.status)+")"));
   error.status=r.status;error.endpoint=path;error.response=d;
   throw error;
  }
  return d})}).catch(function(error){
   if(error&&(error.name==="TimeoutError"||error.name==="AbortError"))error=new Error("پاسخ سرور در ۴۵ ثانیه نرسید؛ اتصال را بررسی و دوباره تلاش کنید.");
   if(!error.endpoint)error.endpoint=path;
   console.error("[Fasl3 API request failed]",{endpoint:error.endpoint,status:error.status||0,message:error.message||"unknown",response:error.response||null,stack:error.stack||null});
   throw error;
  })}
function shrinkImageFile(file){
 if(!file||file.size<=900000||!/^image\//.test(file.type||"")||file.type==="image/gif")return Promise.resolve(file);
 return new Promise(function(resolve){
  var url=URL.createObjectURL(file),img=new Image();
  img.onload=function(){var attempts=[[1600,0.85],[1280,0.8],[1024,0.72],[800,0.65]];var step=function(i,best){if(i>=attempts.length){URL.revokeObjectURL(url);resolve(best&&best.size<file.size?best:file);return}try{var scale=Math.min(1,attempts[i][0]/Math.max(img.naturalWidth,img.naturalHeight));var canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);canvas.toBlob(function(blob){var candidate=blob?new File([blob],(file.name||"photo").replace(/\.[^.]+$/,"")+".jpg",{type:"image/jpeg"}):null;if(candidate&&candidate.size<=900000){URL.revokeObjectURL(url);resolve(candidate);return}step(i+1,candidate&&(!best||candidate.size<best.size)?candidate:best)},"image/jpeg",attempts[i][1])}catch(e){step(i+1,best)}};step(0,null)};
  img.onerror=function(){URL.revokeObjectURL(url);resolve(file)};
  img.src=url;
 });
}
function uploadFormWithProgress(path,fd,onProgress,label){
 return new Promise(function(resolve,reject){
  var xhr=new XMLHttpRequest();xhr.open("POST",path,true);xhr.timeout=240000;
  if(S.token)xhr.setRequestHeader("Authorization","Bearer "+S.token);
  if(S.activeRole)xhr.setRequestHeader("x-active-role",S.activeRole);
  if(xhr.upload)xhr.upload.onprogress=function(ev){if(ev.lengthComputable&&onProgress)onProgress(Math.min(100,Math.round(ev.loaded/ev.total*100)))};
  xhr.onload=function(){var d={};try{d=JSON.parse(xhr.responseText||"{}")}catch(e){}
   if(xhr.status>=200&&xhr.status<300)resolve(d);
   else{var err=new Error(d.error||((label||"بارگذاری")+" انجام نشد (خطای "+fa(xhr.status)+")"));err.status=xhr.status;err.response=d;reject(err)}};
  xhr.onerror=function(){reject(new Error("ارتباط هنگام "+(label||"بارگذاری")+" قطع شد؛ اتصال را بررسی و دوباره تلاش کنید."))};
  xhr.ontimeout=function(){reject(new Error((label||"بارگذاری")+" بیش از حد طول کشید؛ دوباره تلاش کنید."))};
  xhr.send(fd);
 });
}
// نسخه سبک ۶۴۰ پیکسلی جلد روی گوشی ساخته و همراه عکس فرستاده می‌شود تا
// کارت‌های سایت عکس چندمگابایتی نگیرند؛ سرور آن را کنار اصل ذخیره می‌کند.
function makeImageThumb640(file){
 if(!file||!/^image\//.test(file.type||""))return Promise.resolve(null);
 return new Promise(function(resolve){
  var url=URL.createObjectURL(file),img=new Image();
  img.onload=function(){try{
   var scale=Math.min(1,640/Math.max(1,img.naturalWidth));
   var canvas=document.createElement("canvas");
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
   canvas.toBlob(function(blob){URL.revokeObjectURL(url);resolve(blob?new File([blob],"cover-640.jpg",{type:"image/jpeg"}):null)},"image/jpeg",0.82);
  }catch(e){URL.revokeObjectURL(url);resolve(null)}};
  img.onerror=function(){URL.revokeObjectURL(url);resolve(null)};
  img.src=url;
 });
}
function uploadImage(path,file,meta,onProgress){
 meta=meta||{};
 return Promise.all([shrinkImageFile(file),makeImageThumb640(file)]).then(function(parts){
 var shrunk=parts[0],thumb=parts[1];
 var fd=new FormData();fd.append("image",shrunk);fd.append("image_alt",meta.alt||"");fd.append("image_credit",meta.credit||"");fd.append("image_license",meta.license||"");fd.append("image_source_url",meta.source||"");fd.append("image_provenance",meta.provenance||"");
 if(thumb)fd.append("image_thumb",thumb);
 return uploadFormWithProgress(path,fd,onProgress,"بارگذاری عکس");
 });
}
var ATTACHMENT_MAX_BYTES=25*1024*1024;
function attachmentFileError(file){
 if(!file)return "نخست یک فایل سند انتخاب کنید.";
 if(file.size<1)return "فایل انتخاب‌شده خالی است؛ فایل دیگری انتخاب کنید.";
 if(file.size>ATTACHMENT_MAX_BYTES)return "حجم فایل "+fa((file.size/1048576).toFixed(1))+" مگابایت است و از سقف ۲۵ مگابایت بیشتر است.";
 if(!/\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|odt|ods|odp|rtf|zip)$/i.test(file.name||""))return "فقط سندهای PDF، Word، Excel، PowerPoint، متن، CSV، OpenDocument و ZIP پذیرفته می‌شوند.";
 return "";
}
function uploadAttachment(articleId,file,onProgress){
 var fd=new FormData();fd.append("file",file);
 return uploadFormWithProgress("/api/articles/"+encodeURIComponent(articleId)+"/attachments",fd,onProgress,"بارگذاری فایل پیوست");
}
function fileAttachmentControls(articleId){
 var input=inp("file",""),status=h("p",{class:"mut","aria-live":"polite"},["در حال دریافت فایل‌های پیوست…"]),list=h("div",{});
 function load(){api("/api/articles/"+encodeURIComponent(articleId)+"/attachments").then(function(d){list.textContent="";var rows=d.attachments||[];status.textContent=rows.length?fa(rows.length)+" فایل پیوست ثبت شده است.":"فایل پیوستی برای این مطلب ثبت نشده است.";rows.forEach(function(att){var row=h("div",{class:"row"},[h("a",{href:att.download_url,target:"_blank",rel:"noopener"},[att.file_name+" ("+fa((att.byte_size/1048576).toFixed(2))+" مگابایت)"])]);var del=h("button",{class:"btn danger item-delete-action",type:"button"},["حذف فایل"]);del.addEventListener("click",function(){del.disabled=true;api("/api/articles/"+encodeURIComponent(articleId)+"/attachments/"+encodeURIComponent(att.id),"DELETE").then(function(){toast("فایل پیوست حذف شد.");load()}).catch(function(e){fail(e);del.disabled=false})});row.appendChild(del);list.appendChild(row)})}).catch(function(){status.textContent="فهرست فایل‌های پیوست دریافت نشد."})}
 var btn=h("button",{class:"btn ghost",type:"button"},["ثبت فایل پیوست"]);
 btn.addEventListener("click",function(){var file=input.files&&input.files[0];if(!file){toast("نخست فایل پیوست را انتخاب کنید.",true);return}btn.disabled=true;status.textContent="در حال بارگذاری فایل پیوست…";uploadAttachment(articleId,file).then(function(){toast("فایل پیوست ثبت شد.");try{input.value=""}catch(e){}load()}).catch(fail).finally(function(){btn.disabled=false})});
 load();
 input.setAttribute("aria-label","انتخاب فایل پیوست تا ۲۵ مگابایت");return h("div",{class:"attachment-controls file-attachment-compact"},[h("div",{class:"media-actions"},[input,btn]),status,list]);
}
var VIDEO_MAX_BYTES=300*1024*1024;
function videoFileError(file){
 if(!file)return "نخست از گوشی یک ویدیو انتخاب کنید.";
 if(file.size>VIDEO_MAX_BYTES)return "حجم ویدیو "+fa((file.size/1048576).toFixed(1))+" مگابایت است و از سقف ۳۰۰ مگابایت بیشتر است.";
 var okType=/^video\/(mp4|quicktime|webm)$/.test(file.type||"")||/\.(mp4|mov|webm)$/i.test(file.name||"");
 if(!okType)return "فقط ویدیوهای MP4، MOV و WebM پذیرفته می‌شوند.";
 return "";
}
function uploadVideo(path,file,caption,onProgress){
 // بارگذاری تکه‌تکه، موازی و ادامه‌پذیر: چهار تکه هم‌زمان فرستاده می‌شود
 // تا گوشی هنگام ذخیره هر تکه در سرور بیکار نماند؛ قطع اینترنت فقط همان
 // تکه را با تلاش دوباره عقب می‌اندازد و اگر صفحه بسته شود، با انتخاب
 // دوباره همان فایل تکه‌های رسیده رد می‌شوند.
 var storeKey="video-upload:"+path+":"+file.name+":"+file.size+":"+(file.lastModified||0);
 function headers(extra){var hd=extra||{};if(S.token)hd.Authorization="Bearer "+S.token;if(S.activeRole)hd["x-active-role"]=S.activeRole;return hd}
 function mb(n){return fa((n/1048576).toFixed(1))}
 function call(url,options){return fetch(url,options).then(function(r){return r.json().catch(function(){return {}}).then(function(d){if(!r.ok){var e=new Error(d.error||("بارگذاری ویدیو انجام نشد (خطای "+fa(r.status)+")"));e.status=r.status;e.data=d;throw e}return d})})}
 function withRetry(fn,label){var attempt=0;function go(){return fn().catch(function(e){attempt++;if(attempt>=7||e.status===400||e.status===403||e.status===404||e.status===413||e.status===415)throw e;
   if(onProgress)onProgress(null,"ارتباط هنگام "+label+" قطع شد؛ تلاش دوباره "+fa(attempt)+" از ۶…");
   return new Promise(function(res){setTimeout(res,Math.min(15000,2000*attempt))}).then(go)})}return go()}
 // ارسال تکه با XMLHttpRequest تا درصد واقعی بایت‌های در راه هم دیده شود.
 function sendChunk(url,blob,onSent){return new Promise(function(resolve,reject){
  var xhr=new XMLHttpRequest();xhr.open("POST",url,true);xhr.timeout=240000;
  xhr.ontimeout=function(){reject(new Error("فرستادن این تکه بیش از حد طول کشید؛ همان تکه دوباره تلاش می‌شود."))};
  var hd=headers({"content-type":"application/octet-stream"});
  Object.keys(hd).forEach(function(k){xhr.setRequestHeader(k,hd[k])});
  if(xhr.upload)xhr.upload.onprogress=function(ev){if(ev.lengthComputable)onSent(ev.loaded)};
  xhr.onload=function(){var d={};try{d=JSON.parse(xhr.responseText||"{}")}catch(e){}
   if(xhr.status>=200&&xhr.status<300)resolve(d);
   else{var e=new Error(d.error||("بارگذاری ویدیو انجام نشد (خطای "+fa(xhr.status)+")"));e.status=xhr.status;e.data=d;reject(e)}};
  xhr.onerror=function(){reject(new Error("ارتباط هنگام فرستادن تکه قطع شد."))};
  xhr.onabort=function(){reject(new Error("فرستادن تکه متوقف شد."))};
  xhr.send(blob)})}
 return file.slice(0,64).arrayBuffer().then(function(headBuf){
  var head=btoa(String.fromCharCode.apply(null,new Uint8Array(headBuf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  var saved=null;try{saved=localStorage.getItem(storeKey)}catch(e){}
  return withRetry(function(){return call(path+"?action=start",{method:"POST",headers:headers({"content-type":"application/json"}),body:JSON.stringify({size:file.size,caption:caption||"",head:head,upload_id:saved||undefined})})},"آغاز بارگذاری")
 }).then(function(start){
  if(start.already_complete){try{localStorage.removeItem(storeKey)}catch(e){}if(onProgress)onProgress(100,start.message||"ویدیو قبلاً کامل رسیده و به این مطلب وصل است؛ نیازی به بارگذاری دوباره نیست.");return start}
  try{localStorage.setItem(storeKey,start.upload_id)}catch(e){}
  var CHUNK=start.chunk_bytes||4*1024*1024,totalChunks=start.total_chunks||Math.ceil(file.size/CHUNK);
  var parallel=Math.max(1,Math.min(6,start.parallel||4));
  var received={};(start.received||[]).forEach(function(i){received[i]=true});
  var queue=[];for(var i=0;i<totalChunks;i++)if(!received[i])queue.push(i);
  var doneBytes=0;Object.keys(received).forEach(function(i){doneBytes+=Math.min(CHUNK,file.size-i*CHUNK)});
  var inFlight={};
  function report(){var sent=doneBytes;Object.keys(inFlight).forEach(function(k){sent+=inFlight[k]});
   sent=Math.min(file.size,sent);var pct=file.size?Math.min(100,Math.round(sent/file.size*100)):100;
   if(onProgress)onProgress(pct,"در حال بارگذاری ویدیو… "+fa(pct)+"٪ ("+mb(sent)+" از "+mb(file.size)+" مگابایت)")}
  report();
  function worker(){
   if(!queue.length)return Promise.resolve();
   var index=queue.shift();
   var blob=file.slice(index*CHUNK,Math.min(file.size,(index+1)*CHUNK));
   inFlight[index]=0;
   return withRetry(function(){inFlight[index]=0;report();
     return sendChunk(path+"?action=chunk&upload_id="+encodeURIComponent(start.upload_id)+"&index="+index,blob,function(loaded){inFlight[index]=loaded;report()})},"فرستادن تکه "+fa(index+1))
    .then(function(){delete inFlight[index];doneBytes+=blob.size;report();return worker()},
          function(e){delete inFlight[index];throw e});
  }
  var workers=[];for(var w=0;w<Math.min(parallel,queue.length);w++)workers.push(worker());
  return Promise.all(workers).then(function(){
   return withRetry(function(){return call(path+"?action=complete",{method:"POST",headers:headers({"content-type":"application/json"}),body:JSON.stringify({upload_id:start.upload_id,caption:caption||""})})},"پایان بارگذاری");
  }).then(function(d){try{localStorage.removeItem(storeKey)}catch(e){}doneBytes=file.size;inFlight={};report();return d});
 }).catch(function(e){
  throw new Error((e.message||"بارگذاری ویدیو انجام نشد.")+" تکه‌های رسیده نگه داشته شده‌اند؛ همان ویدیو را دوباره انتخاب و ذخیره کنید تا بارگذاری از همان‌جا ادامه پیدا کند.");
 });
}
function parseEmbedLink(raw){
 var url;try{url=new URL(String(raw||"").trim())}catch(e){return null}
 if(url.protocol!=="https:"||url.username||url.password)return null;
 var host=url.hostname.toLowerCase(),m,id;
 if(host==="drive.google.com"||host==="docs.google.com"){m=url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]+)/);id=(m&&m[1])||url.searchParams.get("id")||"";if(!/^[A-Za-z0-9_-]{10,128}$/.test(id))return null;return{provider:"drive",embedUrl:"https://drive.google.com/file/d/"+id+"/preview"}}
 if(["youtu.be","youtube.com","www.youtube.com","m.youtube.com","youtube-nocookie.com","www.youtube-nocookie.com"].indexOf(host)>=0){m=url.pathname.match(/^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]+)/);id=m?m[1]:(host==="youtu.be"?url.pathname.replace(/^\//,"").split("/")[0]:(url.searchParams.get("v")||""));if(!/^[A-Za-z0-9_-]{6,20}$/.test(id))return null;return{provider:"youtube",embedUrl:"https://www.youtube-nocookie.com/embed/"+id}}
 if(["vimeo.com","www.vimeo.com","player.vimeo.com"].indexOf(host)>=0){m=url.pathname.match(/\/(?:video\/)?(\d{5,15})(?:\/|$)/);id=m?m[1]:"";if(!/^\d{5,15}$/.test(id))return null;return{provider:"vimeo",embedUrl:"https://player.vimeo.com/video/"+id}}
 return null;
}
function videoImportField(getArticleId,getCaption,onStatus){
 // سه مسیر ویدیو: پخش مستقیم از پیوند درایو/یوتیوب/ویمئو بدون
 // بارگذاری، آوردن فایل در پس‌زمینه سرور، و بارگذاری مستقیم فایل.
 var link=inp("url","پیوند اشتراک ویدیو از Google Drive یا YouTube یا Vimeo یا iCloud");
 link.setAttribute("dir","ltr");link.style.textAlign="left";
 var preview=h("div",{class:"video-embed-preview"});
 var embedBtn=h("button",{class:"btn",type:"button"},["پخش ویدیو از همین پیوند"]);
 var btn=h("button",{class:"btn ghost",type:"button"},["آوردن فایل ویدیو از پیوند در پس‌زمینه"]);
 var note=h("span",{class:"mut",style:"display:block;margin-top:4px"},["پخش از پیوند بدون بارگذاری است و اشتراک فایل باید «هر کس که پیوند را دارد» باشد؛ آوردن در پس‌زمینه فایل را روی سایت می‌نشاند و لازم نیست روی این صفحه بمانید."]);
 function showPreview(){
  preview.textContent="";
  var embed=parseEmbedLink(link.value);
  if(embed){var f=h("iframe",{src:embed.embedUrl,title:"پیش‌نمایش ویدیو",loading:"lazy",allow:"autoplay; encrypted-media; picture-in-picture",allowfullscreen:"",referrerpolicy:"no-referrer",style:"display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:10px;background:#000;margin-top:8px"});preview.appendChild(f);onStatus("پیش‌نمایش پخش‌کننده آماده است؛ اگر ویدیو اینجا دیده نمی‌شود، اشتراک فایل را روی «هر کس که پیوند را دارد» بگذارید.")}
 }
 link.addEventListener("input",showPreview);
 link.addEventListener("change",showPreview);
 function showImport(d){
  var im=d&&d.import;if(!im)return;
  if(im.status==="done"){onStatus("ویدیو از پیوند گرفته و به مطلب وصل شد؛ همراه خبر منتشر و پخش می‌شود.");return}
  if(im.status==="failed"){onStatus("آوردن ویدیو از پیوند انجام نشد: "+(im.error||"پیوند را بررسی و دوباره تلاش کنید."));return}
  var pct=im.percent==null?"":(" "+fa(im.percent)+"٪");
  onStatus("سرور در پس‌زمینه ویدیو را از پیوند می‌گیرد…"+pct+" می‌توانید صفحه را ترک کنید؛ وضعیت در همین پیش‌نویس می‌ماند.");
 }
 function applyEmbed(articleId){
  return api("/api/articles/"+encodeURIComponent(articleId)+"/video?action=embed","POST",{url:(link.value||"").trim(),caption:getCaption?getCaption():""})
   .then(function(d){onStatus(d.message||"ویدیو از پیوند وصل شد و در صفحه خبر پخش می‌شود.");toast("ویدیو از پیوند وصل شد.");return d});
 }
 embedBtn.addEventListener("click",function(){
  var embed=parseEmbedLink(link.value);
  if(!embed){onStatus("این پیوند برای پخش مستقیم شناخته نشد؛ پیوند اشتراک Google Drive یا YouTube یا Vimeo را بگذارید و اشتراک فایل درایو را روی «هر کس که پیوند را دارد» بگذارید.");toast("پیوند پخش ویدیو معتبر نیست.",true);return}
  showPreview();
  var articleId=getArticleId();
  if(!articleId){onStatus("پیش‌نمایش آماده است؛ خبر را با «ذخیره پیش‌نویس» یا انتشار ذخیره کنید تا ویدیو از همین پیوند به آن وصل شود.");toast("با ذخیره خبر، ویدیو از پیوند وصل می‌شود.");return}
  embedBtn.disabled=true;onStatus("در حال وصل‌کردن ویدیو از پیوند…");
  applyEmbed(articleId).catch(function(e){onStatus(e.message||"وصل‌کردن ویدیو از پیوند انجام نشد.");fail(e)}).finally(function(){embedBtn.disabled=false});
 });
 btn.addEventListener("click",function(){
  var articleId=getArticleId();
  if(!articleId){onStatus("نخست خبر را با «ذخیره پیش‌نویس» ذخیره کنید، بعد پیوند ویدیو را بگذارید تا سرور در پس‌زمینه آن را بیاورد.");toast("نخست پیش‌نویس را ذخیره کنید.",true);return}
  var url=(link.value||"").trim();
  if(!/^https:\/\//i.test(url)){onStatus("پیوند اشتراک ویدیو را کامل و با https بگذارید.");toast("پیوند ویدیو معتبر نیست.",true);return}
  btn.disabled=true;onStatus("در حال ثبت پیوند ویدیو…");
  api("/api/articles/"+encodeURIComponent(articleId)+"/video?action=import","POST",{url:url,caption:getCaption?getCaption():""})
   .then(function(d){onStatus(d.message||"آوردن ویدیو از پیوند در پس‌زمینه آغاز شد؛ می‌توانید صفحه را ترک کنید.");toast("آوردن ویدیو در پس‌زمینه آغاز شد.")})
   .catch(function(e){onStatus(e.message||"ثبت پیوند ویدیو انجام نشد.");fail(e)})
   .finally(function(){btn.disabled=false});
 });
 return {node:h("div",{class:"f video-import"},[link,preview,h("div",{class:"media-actions",style:"margin-top:6px"},[embedBtn,btn]),note]),refresh:function(){
  var articleId=getArticleId();if(!articleId)return;
  api("/api/articles/"+encodeURIComponent(articleId)+"/video?action=import-status").then(showImport).catch(function(){});
 },pendingEmbedUrl:function(){return parseEmbedLink(link.value)?(link.value||"").trim():""},applyPendingEmbed:function(articleId){
  if(!parseEmbedLink(link.value))return Promise.resolve(null);
  return applyEmbed(articleId);
 },clearPending:function(){link.value="";preview.textContent=""}};
}
function safePanelReturnPath(pathname,search){var path=String(pathname||"");if(!/^\/panel\/[A-Za-z0-9][A-Za-z0-9_\/-]*$/.test(path))return "/panel/members";if(path.indexOf("/panel/invite/")===0)return "/panel/members";var q=String(search||"");if(q&&!/^\?[A-Za-z0-9_=&%+.-]+$/.test(q))q="";return path+q}
function afterLoginDestination(){return safePanelReturnPath(window.location.pathname,window.location.search)}
function chooseRole(code){S.activeRole=code;mem("active-role",code);broadcastSession("role");window.location.assign(afterLoginDestination())}
function enter(d){S.token=d.token;mem("t",d.token);var options=(d.user&&d.user.roleOptions)||[];broadcastSession("login");if(options.length>1){S.user=d.user;S.activeRole=null;mem("active-role",null);render();return}S.activeRole=options.length?options[0].code:null;mem("active-role",S.activeRole);broadcastSession("role");window.location.assign(afterLoginDestination())}
function roleChoiceView(){var options=(S.user&&S.user.roleOptions)||[];var card=h("div",{class:"card"},[h("strong",{},["با کدام نقش وارد می‌شوید؟"]),h("p",{class:"mut"},["پیشخوان، پنل و همه بخش‌ها بر اساس نقش انتخابی دیده می‌شوند؛ تغییر نقش در سربرگ پیشخوان ممکن است."])]);options.forEach(function(o){card.appendChild(h("button",{class:"btn",type:"button",style:"width:100%;margin-top:8px;min-height:50px",onclick:function(){chooseRole(o.code)}},[o.title]))});root.appendChild(h("div",{class:"auth-shell"},[h("div",{class:"auth-brand"},[brandMark(),h("h1",{},["فصل سوم"]),h("span",{class:"mut"},["انتخاب نقش ورود"])]),card]))}
function logout(){try{fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:"{}"}).catch(function(){})}catch(e){}if(S.workflowTimer){clearTimeout(S.workflowTimer);S.workflowTimer=null}S.managerReviewCount=null;S.awaitingPublishCount=null;S.awaitingPublishFromServer=false;S.editorialMenu=null;S.editorialMenuKey="";S.activeRole=null;mem("active-role",null);broadcastSession("logout");S.token=null;S.user=null;S.tab="dashboard";S.accountExplicit=false;S.openNavGroup=null;S.closedNavGroup=null;S.menuHome=true;S.page=null;S.history=[];S.renderedTab=null;mem("t",null);if(!inviteToken)window.history.replaceState({},"","/panel");render();loadInvite()}
function loadDesks(){return api("/api/desks").then(function(d){S.desks=d.desks||[]}).catch(function(){S.desks=[]})}

function deskSel(allLabel,withInactive,withArticles){
 var s=h("select",{},[h("option",{value:""},[allLabel])]);
 S.desks.forEach(function(d){if(withInactive||d.is_active)s.appendChild(h("option",{value:d.id},[d.title]))});if(withArticles)s.appendChild(h("option",{value:"__articles__"},["مقالات"]));return s}

/* دعوت‌نامه دبیر دپارتمان: پیوند ایمیل /panel/invite/<token> در نخستین
   ورود، تعیین نام کاربری و گذرواژه توسط خود دبیر و ورود به پیشخوان
   دپارتمان. خطای پیوند منقضی/مصرف‌شده/لغوشده صریح و فارسی نمایش داده
   می‌شود و هیچ خطایی خاموش نیست. */
var inviteToken=(window.location.pathname.match(/^\/panel\/invite\/([^/]+)\/?$/)||[])[1]||null;
var inviteState={loading:true,invite:null,error:""};
function inviteView(){
 var shell=h("div",{class:"auth-shell"},[h("div",{class:"auth-brand"},[brandMark(),h("h1",{},["فصل سوم"]),h("span",{class:"mut"},["پنل فصل سوم"])])]);
 root.appendChild(shell);
 if(S.user){
  shell.appendChild(h("div",{class:"card"},[h("strong",{},["دعوت‌نامه دبیر دپارتمان"]),h("p",{},["در این مرورگر هم‌اکنون با حساب «"+S.user.display_name+"» وارد هستید. برای پذیرش این دعوت، نخست از حساب فعلی خارج شوید؛ سپس همین پیوند، صفحه تعیین نام کاربری و گذرواژه دبیر را نشان می‌دهد."]),h("button",{class:"btn",type:"button",onclick:function(){logout();render()}},["خروج و ادامه پذیرش دعوت"])]));
  return;
 }
 if(inviteState.loading){
  shell.appendChild(h("div",{class:"card"},[h("strong",{},["در حال بررسی پیوند دعوت…"])]));
  return;
 }
 if(inviteState.error||!inviteState.invite){
  shell.appendChild(h("div",{class:"card"},[h("strong",{},["پیوند دعوت قابل استفاده نیست"]),h("p",{role:"alert"},[inviteState.error||"این پیوند دعوت معتبر نیست."]),h("button",{class:"btn ghost",type:"button",onclick:function(){inviteToken=null;window.history.replaceState({},"","/panel");render()}},["رفتن به صفحه ورود پنل"])]));
  return;
 }
 var inv=inviteState.invite;
 var un=inp("text","مثلاً: editor.name");un.setAttribute("dir","ltr");un.setAttribute("autocomplete","username");un.setAttribute("autocapitalize","none");
 var pw=inp("password","گذرواژه (حداقل ۱۲ نویسه)");pw.setAttribute("autocomplete","new-password");
 var pw2=inp("password","تکرار گذرواژه");pw2.setAttribute("autocomplete","new-password");
 var err=h("p",{class:"mut",role:"alert","aria-live":"polite"},[]);
 var submit=h("button",{class:"btn",type:"submit"},["تعیین نام کاربری و گذرواژه و ورود به پنل"]);
 var f=h("form",{class:"card"},[
  h("strong",{},["خوش آمدید، "+inv.display_name]),
  h("p",{},["شما به‌عنوان «"+inv.role_title+"» در «"+inv.department_title+"» منصوب شده‌اید. برای نخستین ورود، نام کاربری و گذرواژه اختصاصی خودتان را تعیین کنید؛ ورودهای بعدی با همان نام کاربری (یا ایمیل "+inv.email+") و گذرواژه انجام می‌شود."]),
  field("نام کاربری (حروف انگلیسی کوچک، عدد، نقطه، خط تیره یا زیرخط؛ ۳ تا ۳۲ نویسه)",un),
  field("گذرواژه",pw),field("تکرار گذرواژه",pw2),err,submit
 ]);
 f.addEventListener("submit",function(e){
  e.preventDefault();err.textContent="";
  if(pw.value.length<12){err.textContent="گذرواژه باید دست‌کم ۱۲ نویسه داشته باشد.";toast(err.textContent,true);return}
  if(pw.value!==pw2.value){err.textContent="تکرار گذرواژه با گذرواژه یکسان نیست.";toast(err.textContent,true);return}
  submit.disabled=true;submit.textContent="در حال ساخت حساب دپارتمان…";
  api("/api/invitations/accept","POST",{token:inviteToken,username:un.value,password:pw.value}).then(function(d){
   inviteToken=null;inviteState={loading:false,invite:null,error:""};
   toast("حساب شما ساخته شد؛ خوش آمدید.");
   enter(d);
  }).catch(function(x){
   submit.disabled=false;submit.textContent="تعیین نام کاربری و گذرواژه و ورود به پنل";
   err.textContent=(x&&x.message)||"پذیرش دعوت ناموفق بود؛ دوباره تلاش کنید.";
   fail(x);
  });
 });
 shell.appendChild(f);
}
function loadInvite(){
 if(!inviteToken||S.user)return;
 inviteState={loading:true,invite:null,error:""};
 api("/api/invitations/preview","POST",{token:inviteToken}).then(function(d){
  inviteState={loading:false,invite:d.invite,error:""};render();
 }).catch(function(x){
  inviteState={loading:false,invite:null,error:(x&&x.message)||"این پیوند دعوت معتبر نیست."};render();
 });
}

function authView(){
 var boot=S.auth==="boot",f;
 if(!boot){
  var em=inp("text","ایمیل یا نام کاربری"),pw=inp("password","گذرواژه");em.setAttribute("autocomplete","username");em.setAttribute("autocapitalize","none");
  f=h("form",{class:"card"},[h("strong",{},["ورود به پنل"]),field("ایمیل یا نام کاربری",em),field("گذرواژه",pw),h("button",{class:"btn",type:"submit"},["ورود"])]);
  f.addEventListener("submit",function(e){e.preventDefault();api("/api/auth/login","POST",{email:em.value,password:pw.value}).then(enter).catch(fail)});
 }else{
  var nm=inp("text","نام و نام خانوادگی"),em2=inp("email","ایمیل"),pw2=inp("password","گذرواژه (حداقل ۱۲ نویسه)"),tk=inp("password","توکن راه‌اندازی");
  f=h("form",{class:"card"},[h("strong",{},["ساخت مدیر اولیه"]),h("span",{class:"mut"},["فقط یک‌بار، پیش از وجود هر مدیری، قابل استفاده است."]),field("نام",nm),field("ایمیل",em2),field("گذرواژه",pw2),field("توکن راه‌اندازی",tk),h("button",{class:"btn",type:"submit"},["ساخت مدیر"])]);
  f.addEventListener("submit",function(e){e.preventDefault();api("/api/auth/bootstrap","POST",{display_name:nm.value,email:em2.value,password:pw2.value},{"X-Bootstrap-Token":tk.value}).then(enter).catch(fail)});
 }
 root.appendChild(h("div",{class:"auth-shell"},[h("div",{class:"auth-brand"},[brandMark(),h("h1",{},["فصل سوم"]),h("span",{class:"mut"},["سامانه مدیریت و سردبیری رسانه"])]),f]));
 root.appendChild(h("button",{class:"btn ghost back-button",type:"button",onclick:function(){S.auth=boot?"login":"boot";render()}},[boot?"بازگشت به ورود":"راه‌اندازی مدیر اولیه"]));
}

function ideaForm(done){
 var t=inp("text","عنوان سوژه"),sm=h("textarea",{rows:"3",placeholder:"شرح کوتاه"}),dk=deskSel("دپارتمان را انتخاب کنید",false,true),src=inp("text","پیوند منبع (اختیاری)");
 var pr=h("select",{},[1,2,3,4,5].map(function(n){return h("option",{value:String(n)},[fa(n)])}));pr.value="3";
 var formatField=productionFormatField("news");
 var status=h("p",{class:"mut","aria-live":"polite"},["با ثبت سوژه، جست‌وجوی منابع و تولید خبر بلافاصله شروع می‌شود؛ سوژه دستی لازم نیست در بانک سوژه رادار باشد."]);
 var submit=h("button",{class:"btn",type:"submit"},["ثبت سوژه و شروع تولید خبر"]);
 var f=h("form",{class:"card"},[field("عنوان",t),field("شرح",sm),field("بخش",dk),formatField.node,field("اولویت (۱ تا ۵)",pr),field("منبع",src),status,
  h("div",{class:"row"},[submit,h("button",{class:"btn ghost",type:"button",onclick:function(){done(false)}},["انصراف"])])]);
 f.addEventListener("submit",function(e){e.preventDefault();
  if(!t.value.trim()){status.textContent="عنوان سوژه را بنویسید.";return}
  if(!dk.value){status.textContent="برای شروع تولید، دپارتمان سوژه را انتخاب کنید.";return}
  submit.disabled=true;submit.textContent="در حال جست‌وجوی منابع و شروع تولید…";status.textContent="سوژه ثبت می‌شود و منابع مرتبط در اینترنت جست‌وجو می‌شوند…";
  // مراحل: ۱) ثبت سوژه ۲) پذیرش و ساخت پرونده خبر ۳) شروع تدوین. اگر مرحله‌ای ناموفق بماند،
  // آنچه ثبت شده گم نمی‌شود: کاربر مستقیم به پرونده سوژه می‌رود و در همان‌جا وضعیت را می‌بیند.
  var made=f.__made||(f.__made={id:null,articleId:null});
  var firstStep=made.id?Promise.resolve({story_idea:{id:made.id}}):api("/api/story-ideas","POST",{title:t.value,summary:sm.value,desk_id:dk.value,priority:Number(pr.value),source_url:src.value,production_format:formatField.value()});
  firstStep
   .then(function(d){var id=d.story_idea&&d.story_idea.id;if(!id)throw new Error("سوژه ثبت شد اما شناسه آن دریافت نشد.");made.id=id;
    status.textContent="سوژه ثبت شد؛ پرونده خبر ساخته می‌شود…";
    return api("/api/story-ideas/"+encodeURIComponent(id),"PATCH",{status:"approved",priority:Number(pr.value),desk_id:dk.value,production_format:formatField.value()}).then(function(p){return {id:id,production:p.production}})})
   .then(function(r){
    var articleId=r.production&&r.production.article_id;made.articleId=articleId||null;
    if(!articleId){toast("سوژه ثبت شد و تولید شروع شد. وضعیت آن در پرونده سوژه دیده می‌شود: سوژه‌ها ← همین سوژه.");done(true,r.id);return}
    // سوژه دستی در PATCH سمت سرور با produceManualSubjectArticle وارد صف پس‌زمینه شده است؛
    // فراخوان دوم بدون شناسه رادار برای نقش‌های غیرمدیر ۴۰۳ می‌دهد.
    if(r.production&&r.production.manual){
     status.textContent="سوژه دستی ثبت شد؛ تولید متن در پس‌زمینه همین پرونده آغاز شده است…";
     toast("سوژه ثبت شد و تولید خبر در پس‌زمینه آغاز شده است. پرونده خبر در فهرست خبرها قابل پیگیری است.");
     done(true,r.id,articleId);return;
    }
    status.textContent="منابع در حال بررسی و خبر در حال تدوین است…";
    return api("/api/drafts/run","POST",{article_id:articleId}).then(function(){toast("سوژه ثبت شد و تدوین شروع شد. پیش‌نویس در «خبرها ← پیش‌نویس و در گردش کار» و پرونده سوژه در «سوژه‌ها» (فیلتر «همه وضعیت‌ها») دیده می‌شود.");done(true,r.id,articleId)});
   })
   .catch(function(err){
    var msg=err&&err.message?err.message:String(err);
    if(made.id){
     // سوژه ثبت شده است؛ خطا فقط مربوط به مرحله بعدی است. از فرم بیرون می‌رویم تا کاربر سوژه را گم نکند و ثبت دوباره تکراری نسازد.
     toast("سوژه ثبت شد، اما شروع تدوین کامل نشد: "+msg+" — در پرونده سوژه وضعیت را ببینید و در صورت نیاز دوباره تلاش کنید.",true);
     done(true,made.id);return;
    }
    status.textContent="سوژه ثبت نشد: "+msg+" لطفاً دوباره تلاش کنید.";fail(err)})
   .finally(function(){submit.disabled=false;submit.textContent="ثبت سوژه و شروع تولید خبر"})});
 return f}

function appendFullArticleDetails(container,a){
 var details=h("div",{class:"card",style:"display:none"});
 details.appendChild(h("strong",{},["متن کامل خبر"]));
 if(articleDateMeta(a).length)details.appendChild(h("p",{class:"meta"},articleDateMeta(a)));
 if(imageVisualMeta(a).length)details.appendChild(h("p",{class:"meta image-visual-status"},imageVisualMeta(a)));
 details.appendChild(h("p",{style:"white-space:pre-wrap;line-height:2"},[articleBodyPlainText(a.body)||"متن کامل خبر در دسترس نیست."]));
 if(a.image_url){
  var img=h("img",{src:imgSrc(a.image_url),alt:a.image_alt||a.title,style:"max-width:100%;height:auto;border-radius:10px"});
  details.appendChild(img);
 }
 if(a.image_credit||a.image_license||a.image_source_url){
  details.appendChild(h("p",{class:"meta"},["اعتبار تصویر: "+(a.image_credit||"ثبت نشده")+" | مجوز: "+(a.image_license||"ثبت نشده")]));
  if(a.image_source_url)details.appendChild(h("a",{href:a.image_source_url,target:"_blank",rel:"noopener"},["مشاهده منشأ تصویر"]));
 }
 var toggle=h("button",{class:"btn ghost",type:"button"},["مشاهده متن کامل خبر"]);
 toggle.addEventListener("click",function(){var open=details.style.display!=="none";details.style.display=open?"none":"block";toggle.textContent=open?"مشاهده متن کامل خبر":"بستن متن کامل خبر"});
 container.appendChild(toggle);container.appendChild(details);
}
function ideasView(box){
 var STG={"new":"در انتظار تصمیم — هنوز تصمیمی گرفته نشده",reviewing:"در حال بررسی — منتظر تصمیم",approved:"پذیرفته‌شده — تولید خبر شروع شده است",assigned:"ارجاع‌شده — به دبیر یا خبرنگار سپرده شده",rejected:"ردشده — تولید نمی‌شود",published:"منتشرشده — خبر آن منتشر شده است",archived:"بایگانی‌شده — از فهرست فعال کنار گذاشته شده"};
 var st=h("select",{"aria-label":"پالایه وضعیت پرونده سوژه"},[h("option",{value:"open"},["در انتظار تصمیم (بدون تصمیم و در حال بررسی)"]),h("option",{value:""},["همه وضعیت‌ها (نمایش همه پرونده‌ها)"])].concat(Object.keys(ST).map(function(k){return h("option",{value:k},[STG[k]||ST[k]])}))),dk=deskSel("همه دپارتمان‌ها",true,true),list=h("div",{}),add=h("button",{class:"btn",type:"button",onclick:function(){openPage("ideas","new")}},["+ ثبت سوژه جدید"]);
 if(S.page&&S.page.deskId)dk.value=S.page.deskId;
 st.value=(S.page&&S.page.status)||"open";
 var ideaOffset=0,ideaTotal=0,ideaShown=0;function load(append){if(!append){ideaOffset=0;ideaShown=0}var q="?limit=100&offset="+ideaOffset;if(st.value)q+="&status="+encodeURIComponent(st.value);if(dk.value)q+="&desk_id="+encodeURIComponent(dk.value);if(!append)list.textContent="در حال دریافت سوژه‌ها…";
  api("/api/story-ideas"+q).then(function(d){if(!append)list.textContent="";var rows=d.story_ideas||[];ideaTotal=Number(d.total||rows.length);ideaShown+=rows.length;ideaOffset+=rows.length;var oldHead=list.querySelector(".ideas-count");if(oldHead)oldHead.remove();var head=h("p",{class:"mut ideas-count"},["در مجموع "+fa(ideaTotal)+" پرونده در این فیلتر است؛ "+fa(ideaShown)+" مورد نمایش داده شده است."]);list.insertBefore(head,list.firstChild);if(!rows.length&&!append){list.appendChild(h("p",{class:"mut"},["سوژه‌ای در این فهرست ثبت نشده است."]));return}
   rows.forEach(function(item){var card=h("article",{class:"card"},[h("div",{class:"row"},[h("strong",{},[item.title]),h("span",{class:"tag"},[ST[item.status]||item.status]),Date.now()-Date.parse(item.created_at||"")>48*60*60*1000&&["new","reviewing"].includes(item.status)?h("span",{class:"tag"},[item.created_by?"قدیمی‌تر از ۴۸ ساعت — سوژه دستی، حفظ شده است":"قدیمی‌تر از ۴۸ ساعت — در پاک‌سازی بعدی حذف می‌شود"]):null]),h("p",{class:"mut"},[(item.summary||"شرحی ثبت نشده است.").slice(0,180)]),h("div",{class:"meta"},[item.desk_title||"بدون دپارتمان","اولویت "+fa(item.priority),"ثبت: "+fdateTime(item.created_at)])]);card.appendChild(unifiedEditorialProgress({id:item.article_id||null,article_id:item.article_id,status:item.article_status||"",idea_status:item.status},"","ideas"));var actions=h("div",{class:"bar"},[h("button",{class:"btn ghost",type:"button",onclick:function(){openPage("ideas","detail",item.id)}},["مشاهده سوژه و اقدامات"])]);
    // رد سوژه با یک لمس: وضعیت «ردشده» می‌شود، از فهرست در انتظار تصمیم
    // بیرون می‌رود، اما حذف نمی‌شود و در فیلتر «ردشده» قابل مشاهده است.
    var canReject=(has(["admin","media_manager","chief_editor","desk_editor"])||(S.user.departmentDeskIds||[]).includes(item.desk_id))&&(item.status==="new"||item.status==="reviewing");
    if(canReject){var rejectBtn=h("button",{class:"btn danger",type:"button"},["رد سوژه"]);rejectBtn.addEventListener("click",function(){rejectBtn.disabled=true;rejectBtn.textContent="در حال رد سوژه…";api("/api/story-ideas/"+encodeURIComponent(item.id),"PATCH",{status:"rejected"}).then(function(){toast("سوژه رد شد؛ در فیلتر «ردشده» قابل مشاهده است.");card.remove()}).catch(function(e){fail(e);rejectBtn.disabled=false;rejectBtn.textContent="رد سوژه"})});actions.appendChild(rejectBtn)}
    var ideaFormat=productionFormatField(item.production_format),ideaFormatSave=h("button",{class:"btn ghost production-format-save",type:"button",disabled:true},["تغییری در قالب تولید نیست"]);
    function refreshIdeaFormat(){var dirty=ideaFormat.value()!==(item.production_format==="analytical_report"?"analytical_report":"news");ideaFormatSave.disabled=!dirty;ideaFormatSave.textContent=dirty?"ذخیره قالب و شروع تولید":"تغییری در قالب تولید نیست";ideaFormatSave.classList.toggle("is-dirty",dirty)}
    ideaFormat.select.addEventListener("change",refreshIdeaFormat);ideaFormat.select.addEventListener("input",refreshIdeaFormat);
    ideaFormatSave.addEventListener("click",function(){ideaFormatSave.disabled=true;ideaFormatSave.textContent="در حال ذخیره قالب و شروع تولید…";api("/api/story-ideas/"+encodeURIComponent(item.id),"PATCH",{production_format:ideaFormat.value()}).then(function(d){item.production_format=ideaFormat.value();toast(d&&d.production&&d.production.started?(ideaFormat.value()==="analytical_report"?"تولید گزارش تحلیلی شروع شد؛ متن در «منتظر تأیید انتشار» می‌نشیند.":"تولید خبر شروع شد؛ پیش‌نویس در حال تدوین است."):"قالب تولید سوژه ذخیره شد.");load()}).catch(function(e){fail(e);refreshIdeaFormat()})});
    card.appendChild(h("div",{class:"production-format-control"},[ideaFormat.node,ideaFormatSave]));
    if(canDeleteIdeaItem(item))actions.appendChild(deleteItemButton({kind:"idea",id:item.id,onDone:function(){card.remove();load()}}));
    card.appendChild(actions);var ideaAttach=attachmentControlsFor({article_id:item.article_id||null,desk_id:item.desk_id,author_id:item.article_author_id||item.created_by,assigned_editor_id:item.assigned_editor_id,article_status:item.article_status||""},function(){load()});if(ideaAttach)card.appendChild(ideaAttach);list.appendChild(card)});var oldMore=list.querySelector(".ideas-more");if(oldMore)oldMore.remove();if(ideaShown<ideaTotal){var more=h("button",{class:"btn ghost ideas-more",type:"button"},["بارگذاری ۱۰۰ پرونده بعدی ("+fa(ideaTotal-ideaShown)+" باقی‌مانده)"]);more.addEventListener("click",function(){more.disabled=true;more.textContent="در حال دریافت…";load(true)});list.appendChild(more)}
  }).catch(fail)}
 st.addEventListener("change",function(){load()});dk.addEventListener("change",function(){load()});box.appendChild(h("p",{class:"mut"},["این فهرست پرونده سوژه‌هاست: سوژه‌هایی که دستی ثبت یا از رادار تریاژ شده‌اند و پیش از تأیید تولید، منتظر تصمیم تحریریه‌اند. برای شروع تولید یک سوژه، «مشاهده سوژه و اقدامات» را باز کنید و «تأیید سوژه و شروع تولید خبر» را بزنید؛ ویرایش خبر و انتشار پس از آماده‌شدن پیش‌نویس انجام می‌شود."]));box.appendChild(h("div",{class:"bar subject-filter"},[add,field("وضعیت پرونده",st),field("دپارتمان",dk)]));box.appendChild(list);load();
}
function recentIdeasBox(){
 // آخرین سوژه‌های ثبت‌شده با وضعیت واقعی و دکمه ورود، تا کاربر همیشه بداند سوژه‌اش کجاست.
 var wrap=h("section",{class:"card"},[h("strong",{},["آخرین سوژه‌های ثبت‌شده"])]),body=h("div",{},["در حال دریافت…"]);wrap.appendChild(body);
 api("/api/story-ideas?limit=6").then(function(d){var rows=(d.story_ideas||[]).slice(0,6);body.textContent="";
  if(!rows.length){body.appendChild(h("p",{class:"mut"},["هنوز سوژه‌ای ثبت نشده است."]));return}
  rows.forEach(function(item){var open=h("button",{class:"btn ghost",type:"button"},["ورود به پرونده"]);open.addEventListener("click",function(){openPage("ideas","detail",item.id)});
   var row=h("div",{class:"row"},[h("span",{},[item.title]),h("span",{class:"tag"},[ST[item.status]||item.status]),h("span",{class:"mut"},[fdateTime(item.created_at)]),open]);if(canDeleteIdeaItem(item))row.appendChild(deleteItemButton({kind:"idea",id:item.id,onDone:function(){row.remove()}}));body.appendChild(row)})
 }).catch(function(){body.textContent="دریافت فهرست انجام نشد؛ از منوی «سوژه‌ها» ادامه دهید."});
 return wrap}
function ideaCreateView(box){
 box.appendChild(h("p",{class:"mut"},["ایده را بنویسید و دپارتمان را انتخاب کنید؛ جست‌وجوی منابع و تولید خبر همان لحظه شروع می‌شود."]));
 box.appendChild(h("ol",{class:"mut"},[h("li",{},["پس از ثبت، پرونده سوژه ساخته می‌شود (سوژه‌ها (فیلتر «همه وضعیت‌ها»))."]),h("li",{},["پیش‌نویس خبر یا گزارش در «خبرها ← پیش‌نویس و در گردش کار» می‌نشیند و منتشر نمی‌شود، مگر پس از تأیید نهایی شما."]),h("li",{},["اگر هر مرحله‌ای متوقف شود، همین‌جا پیام روشن می‌بینید و سوژه گم نمی‌شود."])]));
 box.appendChild(ideaForm(function(ok,id,articleId){if(ok&&articleId)openPage("articles","detail",articleId);else if(ok&&id)openPage("ideas","detail",id);else if(ok)openPage("ideas","list")}));
 box.appendChild(recentIdeasBox());
 box.appendChild(h("button",{class:"btn ghost back-button",type:"button",onclick:function(){openPage("ideas","list")}},["بازگشت به فهرست سوژه‌ها"]));
}
function productionStatusText(item){
 // وضعیت یگانه و راستین تولید: هرگز هم‌زمان «متوقف» و «در حال تولید»
 // نشان داده نمی‌شود؛ مبنا فقط وضعیت واقعی گردش است.
 var st=item.workflow_status||"",step=item.workflow_step||"",since=item.workflow_updated_at?fdateTime(item.workflow_updated_at):"";
 if(st==="in_progress"&&item.workflow_updated_at&&Date.now()-Date.parse(item.workflow_updated_at)>=120000)return "پردازش قبلی قطع شده است؛ بازیابی خودکار دقیقه‌ای آن را از سر می‌گیرد و اگر به نتیجه نرسد علت دقیق همین‌جا ثبت می‌شود.";
 if(st==="in_progress"||st==="selected")return "تولید خبر در حال انجام است"+(step?"؛ مرحله کنونی: "+step:"")+(since?"؛ آخرین به‌روزرسانی: "+since:"")+"؛ پیش‌نویس پس از آماده‌شدن در همین پرونده دیده می‌شود.";
 if(st==="blocked"||st==="failed"||st==="image_blocked"){
  var reason=item.workflow_stop_reason||"علت توقف در پرونده ثبت نشده است.";
  var policy=item.workflow_stop_code==="EDITORIAL_POLICY_BLOCKED";
  return "تولید خبر متوقف است؛ علت: "+reason+(since?" از "+since:"")+(policy?"؛ این توقف سیاستی است و خودکار از سر گرفته نمی‌شود.":"؛ در چرخه دقیقه‌ای بازیابی خودکار از سر گرفته می‌شود و با دکمه زیر همین حالا هم ادامه می‌یابد.");
 }
 if(st==="waiting_user")return "تولید خبر کامل شده و برای تأیید نهایی آماده است.";
 if(st==="waiting_manager")return "تولید خبر کامل شده و منتظر تصمیم مدیر یا سردبیر است.";
 if(st==="completed")return "گردش تولید و انتشار این سوژه کامل شده است.";
 if(st==="cancelled")return "گردش تولید این سوژه لغو شده است.";
 return "";
}
function ideaDetailView(box,id){
 box.appendChild(h("p",{class:"mut"},["در حال دریافت پرونده سوژه…"]));
 api("/api/story-ideas/"+encodeURIComponent(id)).then(function(d){var item=d.story_idea;box.textContent="";
  if(!item){box.appendChild(h("p",{class:"mut"},["سوژه پیدا نشد یا در دسترس این حساب نیست."]));return}
  var status=h("select",{},Object.keys(ST).map(function(k){return h("option",{value:k},[ST[k]])}));status.value=item.status;
  var priority=h("select",{},[1,2,3,4,5].map(function(n){return h("option",{value:String(n)},[fa(n)])}));priority.value=String(item.priority||3);
  var desk=deskSel("بدون دپارتمان",true,true);desk.value=item.target_type==="article"?"__articles__":(item.desk_id||"");
  var formatField=productionFormatField(item.production_format);
  var canChange=has(["admin","media_manager","chief_editor","desk_editor"])||(S.user.departmentDeskIds||[]).includes(item.desk_id);
  var endpoint="/api/story-ideas/"+encodeURIComponent(item.id);
  var initialIdea={status:status.value,priority:priority.value,desk_id:desk.value,production_format:formatField.value()};
  var save=h("button",{class:"btn idea-save-changes",type:"button",disabled:true,onclick:function(){save.disabled=true;save.textContent="در حال ذخیره تغییرات…";api(endpoint,"PATCH",{status:status.value,priority:Number(priority.value),desk_id:desk.value,production_format:formatField.value()}).then(function(d){initialIdea={status:status.value,priority:priority.value,desk_id:desk.value,production_format:formatField.value()};toast(d&&d.production&&d.production.started?(formatField.value()==="analytical_report"?"تولید گزارش تحلیلی شروع شد؛ معمولاً چند دقیقه طول می‌کشد و متن در «منتظر تأیید انتشار» می‌نشیند.":"تولید خبر شروع شد؛ پیش‌نویس در حال تدوین است."):"تغییرات پرونده سوژه ذخیره شد.");openPage("ideas","detail",item.id)}).catch(fail).finally(function(){refreshIdeaSave()})}},["تغییری برای ذخیره نیست"]);
  function refreshIdeaSave(){
   var dirty=status.value!==initialIdea.status||priority.value!==initialIdea.priority||desk.value!==initialIdea.desk_id||formatField.value()!==initialIdea.production_format;
   save.disabled=!canChange||!dirty;
   save.textContent=!canChange?"اجازه ویرایش این پرونده را ندارید":(dirty?"ذخیره تغییرات":"تغییری برای ذخیره نیست");
   save.classList.toggle("is-dirty",dirty&&canChange);
  }
  [status,priority,desk,formatField.select].forEach(function(el){el.addEventListener("change",refreshIdeaSave);el.addEventListener("input",refreshIdeaSave)});
  refreshIdeaSave();
  box.appendChild(h("div",{class:"card"},[h("strong",{},[item.title]),h("div",{class:"meta"},[item.desk_title||"بدون دپارتمان","ثبت: "+fdateTime(item.created_at)]),h("p",{style:"white-space:pre-wrap;line-height:2"},[item.summary||"شرحی برای این سوژه ثبت نشده است."]),item.source_url?h("a",{href:item.source_url,target:"_blank",rel:"noopener"},["مشاهده منبع اصلی"]):null,field("وضعیت سوژه",status),field("اولویت",priority),field("دپارتمان",desk),formatField.node,save]));
  var workflow=h("section",{class:"card"});
  workflow.appendChild(h("strong",{},["مسیر سوژه تا انتشار"]));
  workflow.appendChild(unifiedEditorialProgress({id:item.article_id||null,article_id:item.article_id,status:item.article_status||"",idea_status:item.status,editorial_status:item.editorial_status},{status:item.editorial_status==="manager_review"?"waiting_manager":(item.workflow_status||""),stop_reason:item.workflow_stop_reason||""},"idea"));
  if(item.article_id){
   workflow.appendChild(h("div",{class:"row"},[h("strong",{},[item.article_title||"خبر مرتبط با این سوژه"]),h("span",{class:"tag"},[({draft:"پیش‌نویس",fact_check:"راستی‌آزمایی",editing:"در حال تدوین",seo_review:"بررسی سئو",approved:"آماده تأیید",published:"منتشرشده",corrected:"اصلاح‌شده",archived:"بایگانی"})[item.article_status]||item.article_status||"ثبت‌شده"])]));
   workflow.appendChild(h("button",{class:"btn",type:"button",onclick:function(){openArticleFile(item.article_id,item.article_status)}},["ورود به پرونده خبر"]));
  }else if(item.workflow_status){
   workflow.appendChild(h("p",{class:"mut","aria-live":"polite"},[productionStatusText(item)]));
   var resumable=["blocked","failed","image_blocked","in_progress"].includes(item.workflow_status)&&item.workflow_stop_code!=="EDITORIAL_POLICY_BLOCKED"&&item.workflow_id&&item.radar_item_id;
   var checkBtn=h("button",{class:"btn ghost",type:"button"},[resumable?"بررسی وضعیت تولید و ادامه پردازش":"بررسی وضعیت تولید"]);
   checkBtn.addEventListener("click",function(){
    checkBtn.disabled=true;checkBtn.textContent="در حال بررسی وضعیت واقعی تولید…";
    var done=function(msg){toast(msg);openPage("ideas","detail",item.id)};
    if(!resumable){done("وضعیت تازه تولید دریافت شد.");return}
    api("/api/drafts/run","POST",{action:"resume_stalled",radar_item_id:item.radar_item_id,workflow_id:item.workflow_id,retry_of:true})
     .then(function(d){done((d&&d.message)||"ادامه پردازش آغاز شد.")})
     .catch(function(e){fail(e);checkBtn.disabled=false;checkBtn.textContent="بررسی وضعیت تولید و ادامه پردازش"});
   });
   workflow.appendChild(checkBtn);
  }else if(["approved","assigned"].includes(item.status)&&(canChange||has(["reporter","researcher"]))){
   var draft=h("button",{class:"btn",type:"button",onclick:function(){
    if(!confirm("برای این سوژه یک پرونده خبر ایجاد شود؟"))return;
    draft.disabled=true;
    api("/api/articles","POST",{title:item.title,slug:makeArticleSlug(item.title),lead:item.summary||"",body:"",desk_id:item.desk_id||"",story_idea_id:item.id}).then(function(d){
     var aid=d.article&&d.article.id;
     if(!aid)throw new Error("پرونده خبر ایجاد شد اما شناسه آن دریافت نشد.");
     toast("پرونده خبر به این سوژه پیوند خورد.");
     openPage("articles","detail",aid);
    }).catch(function(e){fail(e);draft.disabled=false});
   }},["ایجاد پرونده تدوین خبر"]);
   workflow.appendChild(draft);
  }else{
   workflow.appendChild(h("p",{class:"mut"},["با تأیید سوژه، تولید خبر بلافاصله شروع می‌شود و وضعیت آن همین‌جا دیده می‌شود."]));
  }
  box.appendChild(workflow);
  var actions=h("section",{class:"card"});
  actions.appendChild(h("strong",{},["اقدامات پرونده سوژه"]));
  if(canChange){
   var actionBar=h("div",{class:"bar"});
   function statusButton(label,next,confirmText,style){
    var btn=h("button",{class:"btn"+(style?" "+style:""),type:"button",onclick:function(){
     if(confirmText&&!confirm(confirmText))return;
     btn.disabled=true;
     api(endpoint,"PATCH",{status:next}).then(function(){toast(next==="rejected"?"سوژه رد شد.":"اقدام ثبت شد.");if(next==="rejected")openPage("ideas","list");else openPage("ideas","detail",item.id)}).catch(function(e){fail(e);btn.disabled=false});
    }},[label]);
    actionBar.appendChild(btn);
   }
   if(item.status==="new")statusButton("شروع بررسی سوژه","reviewing");
   if(item.status==="new"||item.status==="reviewing"){
    var approveBtn=h("button",{class:"btn",type:"button",onclick:function(){
     approveBtn.disabled=true;approveBtn.textContent="در حال شروع تولید خبر…";
     api(endpoint,"PATCH",{status:"approved",desk_id:desk.value,production_format:formatField.value()}).then(function(d){
      var articleId=d&&d.production&&d.production.article_id;
      if(articleId){approveBtn.textContent="در حال جست‌وجوی منابع و تدوین خبر…";
       return api("/api/drafts/run","POST",{article_id:articleId}).then(function(){toast("تولید خبر شروع شد؛ پیش‌نویس در حال تدوین است.");openPage("articles","detail",articleId)})}
      if(d&&d.production&&d.production.started)toast("تولید خبر شروع شد؛ پیش‌نویس در قالب فصل سوم در حال تدوین است.");
      else toast("سوژه تأیید شد.");
      openPage("ideas","detail",item.id);
     }).catch(function(e){fail(e);approveBtn.disabled=false;approveBtn.textContent="تأیید سوژه و شروع تولید خبر"});
    }},["تأیید سوژه و شروع تولید خبر"]);
    actionBar.appendChild(approveBtn);
   }
   if(item.status!=="rejected"&&item.status!=="archived"&&item.status!=="published")statusButton("رد سوژه","rejected",null,"ghost");
   if(item.status==="rejected")statusButton("بازگرداندن به بررسی","reviewing");
   if(item.status!=="archived"&&item.status!=="published")statusButton("بایگانی سوژه","archived","سوژه بایگانی شود؟","ghost");
   if(canDeleteIdeaItem(item))actionBar.appendChild(deleteItemButton({kind:"idea",id:item.id,onDone:function(){openPage("ideas","list")}}));
   if(actionBar.childNodes.length)actions.appendChild(actionBar);
  }else{
   actions.appendChild(h("p",{class:"mut"},["برای اقدام روی این سوژه، دسترسی دبیر یا مدیر دپارتمان لازم است."]));
  }
  box.appendChild(actions);
  var ideaFileAttach=attachmentControlsFor({article_id:item.article_id||null,desk_id:item.desk_id,author_id:item.created_by,assigned_editor_id:item.assigned_editor_id,article_status:item.article_status||""},function(){openPage("ideas","detail",item.id)});if(ideaFileAttach)box.appendChild(h("section",{class:"card"},[h("strong",{},["پیوست عکس، فایل و ویدیو"]),ideaFileAttach]));
  var assignmentBox=h("section",{class:"card"},[h("strong",{},["سوابق ارجاع و پیگیری"])]);
  box.appendChild(assignmentBox);
  api("/api/assignments?limit=100").then(function(a){var rows=(a.assignments||[]).filter(function(x){return x.story_idea_id===item.id});
   if(!rows.length){assignmentBox.appendChild(h("p",{class:"mut"},["برای این سوژه هنوز مأموریتی ثبت نشده است."]));return}
   rows.forEach(function(x){assignmentBox.appendChild(h("div",{class:"card"},[h("strong",{},[x.assignee_name||"گیرنده نامشخص"]),h("p",{},[x.brief||"شرح مأموریت ثبت نشده است."]),h("div",{class:"meta"},[x.desk_title||item.desk_title||"بدون دپارتمان","وضعیت: "+({assigned:"ارجاع‌شده",accepted:"پذیرفته‌شده",in_progress:"در حال انجام",submitted:"تحویل‌شده",revision_requested:"نیازمند اصلاح",completed:"تکمیل‌شده",cancelled:"لغوشده"}[x.status]||"وضعیت نامشخص"),x.due_at?fdate(x.due_at):"بدون مهلت"])]))});
  }).catch(function(e){assignmentBox.appendChild(h("p",{class:"mut"},["دریافت سوابق ارجاع ممکن نشد: "+(e.message||"خطای نامشخص")]))});
  box.appendChild(h("button",{class:"btn ghost back-button",type:"button",onclick:function(){openPage("ideas","list")}},["بازگشت به فهرست سوژه‌ها"]));
 }).catch(function(e){box.textContent="";fail(e)})
}

function desksView(box){
 var counts=[],list=h("div",{});
 function draw(){
  list.textContent="";
  S.desks.forEach(function(d){
   var count=counts.find(function(x){return x.id===d.id});
   list.appendChild(h("div",{class:"card"},[
    h("div",{class:"row"},[h("strong",{},[d.title]),h("span",{class:"tag"},[count&&count.published_count!==undefined&&count.published_count!==null?"خبرهای منتشرشده: "+fa(count.published_count):"داده آماری ناقص است"]),h("span",{class:"tag"},["فعال"])]),
    h("div",{class:"meta"},[d.code]),
    h("button",{class:"btn ghost",type:"button",onclick:function(){openPage("articles","list",d.id)}},["مشاهده مطالب این دپارتمان"])
   ]));
  });
 }
 api("/api/dashboard/summary").then(function(d){counts=(d.summary||{}).by_desk||[];draw()}).catch(fail);
 box.appendChild(h("p",{class:"mut"},["ساختار تحریریه فصل سوم ثابت است و فقط هفت دپارتمان مصوب در سامانه فعال‌اند."]));
 box.appendChild(list);
}

function invitationsView(box){
 var departments=[
  ["managing-director","مدیرمسئول","مدیرمسئول"],
  ["research-evaluation","مدیریت پژوهش و ارزیابی","مدیر پژوهش و ارزیابی"],
  ["department-citizenship","دپارتمان حقوق شهروندی","دبیر دپارتمان حقوق شهروندی"],
  ["department-law-society","دپارتمان حقوق و جامعه","دبیر دپارتمان حقوق و جامعه"],
  ["department-public-education","دپارتمان آموزش حقوقی","دبیر دپارتمان آموزش و مشاوره حقوقی عمومی"],
  ["department-business-innovation-economy","دپارتمان حقوق کسب‌وکار و اقتصاد","دبیر دپارتمان حقوق کسب‌وکار، نوآوری و اقتصاد"],
  ["department-multimedia-social","دپارتمان چندرسانه‌ای","دبیر دپارتمان چندرسانه‌ای و شبکه‌های اجتماعی"],
  ["department-international","دپارتمان بین‌الملل","دبیر دپارتمان بین‌الملل"],
  ["department-other","دپارتمان سایر","دبیر دپارتمان سایر"]
 ];
 /* ساختار اعلام‌شده مدیر سایت (۲۳ آذر ۱۴۰۵) برای آماده‌بودن فرم؛ ایمیل‌ها
    هنوز داده نشده‌اند و انتخاب هر نام فقط نام و سمت را پر می‌کند. */
 var presets=[
  ["","انتخاب از ساختار اعلام‌شده (اختیاری)","",""],
  ["hossein-askarirad","حسین عسکری‌راد — مدیرمسئول","حسین عسکری‌راد","managing-director"],
  ["nazari-nejad","دکتر نظری‌نژاد — مدیر پژوهش و ارزیابی","دکتر نظری‌نژاد","research-evaluation"],
  ["ali-khajoei-rad","علی خواجویی‌راد — دبیر حقوق و جامعه","علی خواجویی‌راد","department-law-society"],
  ["sirous-shahriari","سیروس شهریاری — دبیر آموزش حقوقی","سیروس شهریاری","department-public-education"],
  ["mohammad-rahmani","محمد رحمانی — دبیر حقوق کسب‌وکار و اقتصاد","محمد رحمانی","department-business-innovation-economy"]
 ];
 var statusFa={sent:"در انتظار پذیرش",accepted:"پذیرفته‌شده",expired:"منقضی‌شده",revoked:"لغوشده"};
 var emailFa={sent:"ایمیل ارسال شد",not_configured:"ایمیل ارسال نشده است",failed:"ارسال ایمیل ناموفق بود",not_sent:"ایمیل ارسال نشده است",disabled:"ارسال ایمیل غیرفعال است"};
 var list=h("div",{}),resultBox=h("div",{}),warnBox=h("div",{}),emailSendingEnabled=false,emailConfigured=false;
 function showResult(d){
  resultBox.textContent="";
  var link=inp("text","");link.value=d.invite_url||"";link.readOnly=true;link.setAttribute("dir","ltr");link.setAttribute("aria-label","پیوند دعوت");
  var copy=h("button",{class:"btn ghost",type:"button"},["کپی پیوند دعوت"]);
  copy.addEventListener("click",function(){
   function done(){toast("پیوند دعوت کپی شد.")}
   if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(link.value).then(done).catch(function(){link.select();document.execCommand("copy");done()})}
   else{link.select();document.execCommand("copy");done()}
  });
  resultBox.appendChild(h("div",{class:"card"},[
   h("strong",{},[d.email_sent?"دعوت‌نامه ایمیلی ارسال شد":"دعوت آماده است؛ هیچ ایمیلی ارسال نشد"]),
   h("p",{},[d.message||""]),
   h("p",{class:"mut"},["این پیوند یک‌بارمصرف است و فقط همین‌جا نمایش داده می‌شود؛ در پایگاه داده فقط هش آن ذخیره شده است. با «ساخت پیوند تازه» پیوند قبلی بی‌اعتبار می‌شود."]),
   field("پیوند دعوت",link),copy
  ]));
 }
 function draw(invites){
  warnBox.textContent="";
  if(!emailSendingEnabled){
   warnBox.appendChild(h("div",{class:"card"},[h("strong",{},["ارسال ایمیل دعوت تا دستور مدیر سایت غیرفعال است"]),h("p",{},["دعوت و پیوند آن در پنل ساخته می‌شود، اما هیچ ایمیلی — نه خودکار و نه با دکمه — ارسال نمی‌شود تا مدیر سایت دستور دهد. پس از دستور، پرچم فعال‌سازی ارسال روی سرور روشن و دکمه «ارسال ایمیل دعوت» برای هر دعوت فعال می‌شود"+(emailConfigured?".":"؛ سرویس ایمیل (Resend) هم هنوز پیکربندی نشده است.")])]));
  }else if(!emailConfigured){
   warnBox.appendChild(h("div",{class:"card"},[h("strong",{},["سرویس ایمیل هنوز پیکربندی نشده است"]),h("p",{},["ارسال ایمیل مجاز شده، اما برای ارسال واقعی دامنه faslesevom.ir باید در Resend تأیید و دو سرّ RESEND_API_KEY و EMAIL_FROM روی Worker ثبت شود."])]));
  }
  list.textContent="";
  if(!invites.length){list.appendChild(h("p",{class:"mut"},["هنوز دعوت‌نامه‌ای ساخته نشده است."]));return}
  invites.forEach(function(inv){
   var actions=[];
   if(inv.status==="sent"||inv.status==="expired"){
    var sendMail=h("button",{class:"btn",type:"button"},["ارسال ایمیل دعوت"]);
    if(!emailSendingEnabled||!emailConfigured){
     sendMail.disabled=true;
     sendMail.setAttribute("title",!emailSendingEnabled?"تا دستور مدیر سایت غیرفعال است":"سرویس ایمیل پیکربندی نشده است");
    }else{
     sendMail.addEventListener("click",function(){
      if(!confirm("دعوت‌نامه برای «"+inv.display_name+"» ("+inv.email+") ایمیل شود؟ پیوند تازه‌ای ساخته و پیوند قبلی بی‌اعتبار می‌شود."))return;
      sendMail.disabled=true;
      api("/api/invitations/"+encodeURIComponent(inv.id)+"/send-email","POST",{}).then(function(d){showResult(d);toast(d.message||"ایمیل دعوت ارسال شد.");load()}).catch(function(x){sendMail.disabled=false;if(x&&x.response&&x.response.invite_url)showResult(x.response);fail(x);load()});
     });
    }
    var resend=h("button",{class:"btn ghost",type:"button"},["ساخت پیوند تازه"]);
    resend.addEventListener("click",function(){
     resend.disabled=true;
     api("/api/invitations/"+encodeURIComponent(inv.id)+"/resend","POST",{}).then(function(d){showResult(d);toast(d.message||"پیوند تازه ساخته شد.");load()}).catch(function(x){resend.disabled=false;fail(x)});
    });
    var revoke=h("button",{class:"btn danger",type:"button"},["لغو دعوت"]);
    revoke.addEventListener("click",function(){
     if(!confirm("دعوت «"+inv.display_name+"» لغو شود؟ پیوند آن دیگر کار نخواهد کرد."))return;
     revoke.disabled=true;
     api("/api/invitations/"+encodeURIComponent(inv.id)+"/revoke","POST",{}).then(function(d){toast(d.message||"دعوت لغو شد.");load()}).catch(function(x){revoke.disabled=false;fail(x)});
    });
    actions=[sendMail,resend,revoke];
   }
   list.appendChild(h("div",{class:"card"},[
    h("div",{class:"row"},[h("strong",{},[inv.display_name]),h("span",{class:"tag"},[statusFa[inv.status]||inv.status])]),
    h("div",{class:"meta"},[h("span",{class:"url-text",dir:"ltr"},[inv.email]),h("span",{},[inv.department_title]),h("span",{},[inv.role_title])]),
    h("p",{class:"mut"},[(emailFa[inv.email_status]||inv.email_status)+(inv.email_error?" — "+inv.email_error:"")+" | اعتبار پیوند تا "+fdateTime(inv.expires_at)+(inv.accepted_at?" | پذیرش: "+fdateTime(inv.accepted_at):"")]),
    actions.length?h("div",{class:"row"},actions):null
   ]));
  });
 }
 function load(){
  api("/api/invitations").then(function(d){
   emailSendingEnabled=!!d.email_sending_enabled;emailConfigured=!!d.email_configured;
   draw(d.invitations||[]);
  }).catch(function(x){
   list.textContent="";list.appendChild(h("div",{class:"card"},[h("strong",{},["فهرست دعوت‌ها دریافت نشد"]),h("p",{role:"alert"},[(x&&x.message)||"خطای ناشناخته"])]));fail(x);
  });
 }
 var nm=inp("text","نام و نام خانوادگی"),em=inp("email","ایمیل گیرنده دعوت");
 var preset=h("select",{},presets.map(function(p){return h("option",{value:p[0]},[p[1]])}));
 var dept=h("select",{},departments.map(function(d){return h("option",{value:d[0]},[d[1]])}));
 dept.value="department-law-society";
 var roleNote=h("p",{class:"mut"},[]);
 function syncRole(){var d=departments.find(function(x){return x[0]===dept.value});roleNote.textContent=d?"نقش دعوت: «"+d[2]+"»؛ گیرنده در نخستین ورود نام کاربری و گذرواژه خودش را تعیین می‌کند و مستقیم وارد پنل می‌شود. ساخت دعوت هیچ ایمیلی ارسال نمی‌کند.":""}
 dept.addEventListener("change",syncRole);syncRole();
 preset.addEventListener("change",function(){
  var p=presets.find(function(x){return x[0]===preset.value});
  if(p&&p[2]){nm.value=p[2];dept.value=p[3];syncRole();em.focus()}
 });
 var submit=h("button",{class:"btn",type:"submit"},["ساخت دعوت (بدون ارسال ایمیل)"]);
 var f=h("form",{class:"card"},[h("strong",{},["دعوت دبیر دپارتمان یا مدیر"]),field("ساختار اعلام‌شده",preset),field("نام",nm),field("ایمیل",em),field("سمت / دپارتمان",dept),roleNote,submit]);
 f.addEventListener("submit",function(e){
  e.preventDefault();submit.disabled=true;submit.textContent="در حال ساخت دعوت…";
  api("/api/invitations","POST",{display_name:nm.value,email:em.value,department_code:dept.value}).then(function(d){
   submit.disabled=false;submit.textContent="ساخت دعوت (بدون ارسال ایمیل)";
   showResult(d);toast(d.message||"دعوت ساخته شد.");em.value="";load();
  }).catch(function(x){submit.disabled=false;submit.textContent="ساخت دعوت (بدون ارسال ایمیل)";fail(x)});
 });
 box.appendChild(h("h2",{},["دعوت‌نامه دبیران و مدیران"]));
 box.appendChild(warnBox);box.appendChild(f);box.appendChild(resultBox);
 box.appendChild(h("h3",{},["وضعیت دعوت‌ها"]));box.appendChild(list);
 load();
}

function usersView(box){
 var admin=has(["admin"]),list=h("div",{class:"user-admin-list"}),formBox=h("div",{});
 var options=[["dashboard","پیشخوان"],["publication","تولید خبر"],["ideas","سوژه‌ها"],["radar","رادار خبری"],["articles","اخبار و مقالات"],["factcheck","راستی‌آزمایی"],["finalapproval","تأیید انتشار"],["editorialreview","صف مدیر"],["telegram","تلگرام"],["instagram","اینستاگرام"],["assignments",assignmentMenuLabel()],["sources","منابع"],["desks","بخش‌های خبری"],["analytics","تحلیل و آمار"],["organization","ساختار سازمانی"],["chat","گفت‌وگو"],["members","پیشخوان اعضا و خروجی مشخصات"]];
 var presets=[
  {value:"reporter",label:"خبرنگار",sections:["publication","ideas","articles","sources","chat"]},
  {value:"desk_editor",label:"دبیر دپارتمان",sections:["dashboard","publication","ideas","radar","articles","factcheck","editorialreview","assignments","sources","desks","chat"]},
  {value:"media_manager",label:"مدیر رسانه",sections:options.map(function(option){return option[0]})}
 ];
 function drawForm(){formBox.textContent="";if(!admin)return;
  var nm=inp("text","نام نمایشی"),em=inp("email","ایمیل"),pw=inp("password","گذرواژه (حداقل ۱۲ نویسه)");
  var chk=h("div",{class:"role-picker-options"},S.roles.map(function(r){var cb=h("input",{type:"checkbox",value:r.code});return h("label",{},[cb,r.title])}));
  var roleSummary=h("summary",{},["انتخاب نقش‌ها"]),roleMenu=h("details",{class:"role-picker"},[roleSummary,chk]),roleTags=h("div",{class:"role-selected"});
  function syncRolePicker(){var selected=[].slice.call(chk.querySelectorAll("input:checked")).map(function(i){var r=S.roles.find(function(x){return x.code===i.value});return r?r.title:i.value});roleSummary.textContent=selected.length?fa(selected.length)+" نقش انتخاب شد":"انتخاب نقش‌ها";roleTags.textContent="";selected.forEach(function(title){roleTags.appendChild(h("span",{class:"tag"},[title]))})}
  chk.addEventListener("change",syncRolePicker);
  var roleField=h("div",{class:"f"},[h("span",{},["نقش‌ها"]),roleMenu,roleTags,h("small",{class:"role-picker-help"},["می‌توانید بیش از یک نقش انتخاب کنید."])]);
  var f=h("form",{class:"card user-create-card"},[h("strong",{},["افزودن کاربر جدید"]),field("نام",nm),field("ایمیل",em),field("گذرواژه",pw),roleField,h("button",{class:"btn",type:"submit"},["ایجاد کاربر"])]);
  f.addEventListener("submit",function(e){e.preventDefault();var codes=[].slice.call(chk.querySelectorAll("input")).filter(function(i){return i.checked}).map(function(i){return i.value});api("/api/users","POST",{display_name:nm.value,email:em.value,password:pw.value,roles:codes}).then(function(){toast("کاربر ایجاد شد.");load()}).catch(fail)});
  formBox.appendChild(f)
 }
 function draw(us){
  list.textContent="";
  if(!us.length){list.appendChild(h("div",{class:"card"},["عضوی برای نمایش وجود ندارد."]));return}
  us.forEach(function(u){
   var roleTags=h("div",{class:"role-selected user-role-tags"});
   (u.roles||[]).forEach(function(r){roleTags.appendChild(h("span",{class:"tag"},[r.title]))});
   if(!roleTags.childNodes.length)roleTags.textContent="هنوز نقشی منتسب نشده است.";
   var status=h("span",{class:"tag user-status"},[US[u.status]||u.status]);
   var identity=h("div",{class:"user-identity"},[h("div",{class:"user-name"},[u.display_name]),h("div",{class:"meta user-email"},[u.email]),u.username?h("div",{class:"meta"},["نام کاربری: "+u.username]):null]);
   var header=h("div",{class:"user-card-head"},[identity,h("div",{class:"user-head-meta"},[status])]);
   var roleBlock=h("section",{class:"user-setting-block"},[h("div",{class:"user-block-title"},["نقش‌های سازمانی"]),roleTags]);
   var accessSummary=h("summary",{},["دسترسی به بخش‌های پنل"]);
   var accessDetails=h("details",{class:"user-setting user-access-details"},[accessSummary]);
   var roleDetails=h("details",{class:"user-setting user-role-details"},[h("summary",{},["مدیریت نقش‌ها"]),roleBlock]);
   if(admin){
    var roleSelect=h("select",{class:"user-control"});
    roleSelect.appendChild(h("option",{value:""},["انتخاب نقش موجود"]));
    S.roles.filter(function(r){return !(u.roles||[]).some(function(current){return current.code===r.code})}).forEach(function(r){roleSelect.appendChild(h("option",{value:r.code},[r.title]))});
    var addRole=h("button",{class:"btn",type:"button"},["افزودن نقش انتخاب‌شده"]);
    addRole.addEventListener("click",function(){if(!roleSelect.value){toast("ابتدا یک نقش موجود را انتخاب کنید.",true);return}addRole.disabled=true;api("/api/users/"+encodeURIComponent(u.id)+"/roles/assign","POST",{role_code:roleSelect.value}).then(function(d){toast(d.message||"نقش ثبت شد.");load()}).catch(fail).finally(function(){addRole.disabled=false})});
    roleDetails.appendChild(h("div",{class:"user-control-row"},[roleSelect,addRole]));
    var accessOptions=h("div",{class:"user-access-grid"});
    var accessLevels={},actionDetails={};
    options.forEach(function(option){
     var enabled=(u.panel_access||[]).indexOf(option[0])>=0;
     var level=h("select",{class:"user-control user-access-level"});
      [["standard","عادی"],["manager","مدیریتی"]].forEach(function(item){level.appendChild(h("option",{value:item[0]},[item[1]]))});
      level.value=(u.panel_access_levels||{})[option[0]]==="manager"?"manager":"standard";
      level.disabled=!enabled;
      var cb=h("input",{type:"checkbox",value:option[0]});cb.checked=enabled;
      cb.addEventListener("change",function(){level.disabled=!cb.checked;actionDetails[option[0]].querySelectorAll("input").forEach(function(x){x.disabled=!cb.checked})});
      accessLevels[option[0]]=level;
      var actionNames=[["view","مشاهده"],["create","ثبت"],["edit","ویرایش"],["approve","تأیید"],["publish","انتشار"],["delete","حذف"],["manage","مدیریت تنظیمات"]];
      var actionChecks=h("div",{class:"user-action-grid"},actionNames.map(function(action){var saved=((u.panel_access_permissions||{})[option[0]]||{});var ac=h("input",{type:"checkbox",value:action[0]});ac.checked=Object.prototype.hasOwnProperty.call(saved,action[0])?saved[action[0]]===true:(level.value==="manager"||["view","create","edit"].includes(action[0]));ac.disabled=!enabled;return h("label",{class:"user-action-option"},[ac,h("span",{},[action[1]])])}));
      actionDetails[option[0]]=h("details",{class:"user-action-details"},[h("summary",{},["تعیین نوع اقدام"]),actionChecks]);
      level.addEventListener("change",function(){if(level.value==="manager"){actionChecks.querySelectorAll("input").forEach(function(x){x.checked=true})}else{actionChecks.querySelectorAll("input").forEach(function(x){x.checked=["view","create","edit"].includes(x.value)})}});
      accessOptions.appendChild(h("div",{class:"user-access-option"},[h("label",{class:"user-access-main"},[cb,h("span",{},[option[1]])]),level,actionDetails[option[0]]]));
    });
    var presetSelect=h("select",{class:"user-control"});presetSelect.appendChild(h("option",{value:""},["انتخاب الگوی آماده"]));
    presets.forEach(function(preset){presetSelect.appendChild(h("option",{value:preset.value},[preset.label]))});
    var applyPreset=h("button",{class:"btn ghost",type:"button"},["اعمال الگو"]);
    applyPreset.addEventListener("click",function(){var preset=presets.find(function(item){return item.value===presetSelect.value});if(!preset){toast("ابتدا یک الگو انتخاب کنید.",true);return}options.forEach(function(option){var cb=accessOptions.querySelector('.user-access-main input[value="'+option[0]+'"]');cb.checked=preset.sections.indexOf(option[0])>=0;accessLevels[option[0]].disabled=!cb.checked;actionDetails[option[0]].querySelectorAll("input").forEach(function(x){x.disabled=!cb.checked})});toast("الگوی "+preset.label+" انتخاب شد؛ برای ثبت، ذخیره دسترسی‌ها را بزنید.")});
    var saveAccess=h("button",{class:"btn",type:"button"},["ذخیره دسترسی‌ها"]);
    saveAccess.addEventListener("click",function(){var access={};options.forEach(function(option){var cb=accessOptions.querySelector('input[type="checkbox"][value="'+option[0]+'"]');if(!cb||!cb.checked)return;var actions={};actionDetails[option[0]].querySelectorAll('input[type="checkbox"]').forEach(function(input){actions[input.value]=input.checked});access[option[0]]={level:accessLevels[option[0]].value,actions:actions}});saveAccess.disabled=true;api("/api/users/"+encodeURIComponent(u.id)+"/access","PATCH",{access:access}).then(function(){toast("سطح دسترسی‌ها ذخیره شد.");load()}).catch(fail).finally(function(){saveAccess.disabled=false})});
    accessDetails.appendChild(h("div",{class:"user-access-tools"},[presetSelect,applyPreset]));
    accessDetails.appendChild(accessOptions);
    accessDetails.appendChild(h("div",{class:"user-access-footer"},[h("small",{class:"role-picker-help"},["برای هر بخش، سطح عادی یا مدیریتی را انتخاب کنید و سپس مجوز هر اقدام را جداگانه تنظیم کنید."]),saveAccess]));
    roleDetails.open=false;accessDetails.open=false;
    var statusButton=h("button",{class:"btn ghost user-status-action",type:"button"},[u.status==="active"?"تعلیق حساب":(u.status==="invited"?"فعال‌سازی حساب دعوت‌شده":"فعال‌سازی حساب")]);
    statusButton.addEventListener("click",function(){statusButton.disabled=true;api("/api/users/"+encodeURIComponent(u.id)+"/status","PATCH",{status:u.status==="active"?"suspended":"active"}).then(load).catch(fail).finally(function(){statusButton.disabled=false})});
    var card=h("article",{class:"card user-admin-card"},[header,roleDetails,accessDetails,statusButton]);
    list.appendChild(card);
   }else{
    var readOnly=h("article",{class:"card user-admin-card"},[header,roleBlock,h("div",{class:"user-readonly-access"},["دسترسی‌های افزوده: "+((u.panel_access||[]).length?(u.panel_access||[]).map(function(code){var item=options.find(function(x){return x[0]===code});return item?item[1]:code}).join("، "):"ندارد")])]);
    list.appendChild(readOnly)
   }
  })
 }
 function load(){list.textContent="در حال بارگذاری کاربران…";Promise.all([api("/api/users"),api("/api/roles")]).then(function(r){S.roles=r[1].roles||[];drawForm();draw(r[0].users||[])}).catch(fail)}
 if(admin)invitationsView(box);
 box.appendChild(h("h2",{},["کاربران پنل و دسترسی‌ها"]));
 box.appendChild(formBox);
 box.appendChild(h("p",{class:"mut user-admin-note"},["برای هر عضو، نقش سازمانی و سطح دسترسی هر بخش را جداگانه تعیین کنید. دسترسی عادی برای فعالیت‌های معمول و دسترسی مدیریتی برای اختیارهای مدیریتی همان بخش است. انتساب نقش، نقش‌های قبلی را حذف نمی‌کند."]));
 box.appendChild(list);load()
}

function organizationView(box){
 var units=h("div",{}),members=h("div",{}),groups=h("div",{}),unit=h("select",{}),user=h("select",{}),role=h("select",{}),chat=h("select",{}),unitGroup=h("select",{}),purpose=h("select",{},[["coordination","هماهنگی اجرایی"],["editorial","اتاق خبر و تحریریه"],["announcements","اطلاع‌رسانی"],["publication","کانال رسمی انتشار اخبار همه دپارتمان‌ها"],["finance","امور مالی و پشتیبانی"],["research","پژوهش و ارزیابی"],["provincial","شبکه استانی"],["multimedia","چندرسانه‌ای"],["oversight","نظارت و بازرسی"]].map(function(x){return h("option",{value:x[0]},[x[1]])})),note=inp("text","توضیح انتصاب"),can=has(["admin","media_manager","chief_editor"]);
 function opts(s,a,label){s.textContent="";s.appendChild(h("option",{value:""},[label]));a.forEach(function(x){s.appendChild(h("option",{value:x.id},[x.title||x.display_name]))})}
 function load(){Promise.all([api("/api/radar/organization"),api("/api/radar/organization-members"),api("/api/radar/organization-telegram-groups"),api("/api/users"),api("/api/roles"),api("/api/radar/telegram-discover").catch(function(){return {chats:[]}})]).then(function(r){
 var us=r[0].units||[],ms=r[1].members||[],gs=r[2].groups||[];
 units.textContent="";us.forEach(function(x){var duties=[];try{duties=JSON.parse(x.responsibilities_json||"[]")}catch(e){}units.appendChild(h("div",{class:"card"},[h("strong",{},[x.title]),h("p",{class:"mut"},[x.mission]),x.parent_title?h("p",{class:"meta"},["زیرمجموعه: "+x.parent_title]):null,h("ul",{},duties.map(function(z){return h("li",{},[z])})),h("p",{class:"meta"},["اعضا: "+fa(x.member_count)+" | گروه‌های فعال: "+fa(x.telegram_group_count)])]))});
 opts(unit,us,"انتخاب واحد سازمانی");opts(unitGroup,us,"انتخاب واحد سازمانی");opts(user,(r[3].users||[]).filter(function(x){return x.status==="active"}),"انتخاب همکار");role.textContent="";role.appendChild(h("option",{value:""},["انتخاب سمت"]));(r[4].roles||[]).forEach(function(x){role.appendChild(h("option",{value:x.code},[x.title]))});
 chat.textContent="";chat.appendChild(h("option",{value:""},["انتخاب گروه شناسایی‌شده"]));(r[5].chats||[]).forEach(function(x){chat.appendChild(h("option",{value:x.id},[x.title+" — "+x.id]))});
 members.textContent="";ms.forEach(function(x){members.appendChild(h("div",{class:"card"},[h("strong",{},[x.display_name+" — "+x.unit_title]),h("p",{class:"meta"},[x.role_title+" — "+x.email]),can?h("button",{class:"btn ghost",type:"button",onclick:function(){api("/api/radar/organization-members/"+encodeURIComponent(x.id),"DELETE",{}).then(load).catch(fail)}},["حذف انتصاب"]):null]))});
 groups.textContent="";gs.forEach(function(x){groups.appendChild(h("div",{class:"card"},[h("strong",{},[x.unit_title+" — "+(x.chat_title||x.chat_id)]),h("p",{class:"meta"},[x.chat_id+" — "+x.group_purpose]),can?h("button",{class:"btn ghost",type:"button",onclick:function(){api("/api/radar/organization-telegram-groups/"+encodeURIComponent(x.id),"PATCH",{is_active:!x.is_active}).then(load).catch(fail)}},[x.is_active?"توقف":"فعال‌سازی"]):null]))})
 }).catch(fail)}
 if(can){var assign=h("button",{class:"btn",type:"button",onclick:function(){if(!unit.value||!user.value||!role.value){toast("واحد، همکار و سمت را انتخاب کنید.",true);return}api("/api/radar/organization-members","POST",{org_unit_id:unit.value,user_id:user.value,role_code:role.value,note:note.value}).then(function(){toast("انتصاب ثبت شد.");load()}).catch(fail)}},["ثبت انتصاب"]);
 box.appendChild(h("div",{class:"card"},[h("strong",{},["انتصاب سازمانی"]),field("واحد",unit),field("همکار",user),field("سمت",role),field("توضیح",note),assign]));
 var refresh=h("button",{class:"btn ghost",type:"button",onclick:function(){api("/api/radar/telegram-discover").then(load).catch(fail)}},["شناسایی دوباره گروه‌ها"]);
 var connect=h("button",{class:"btn",type:"button",onclick:function(){if(!unitGroup.value||!chat.value){toast("واحد و گروه را انتخاب کنید.",true);return}api("/api/radar/organization-telegram-groups","POST",{org_unit_id:unitGroup.value,chat_id:chat.value,group_purpose:purpose.value}).then(function(){toast("گروه متصل شد.");load()}).catch(fail)}},["اتصال گروه"]);
 box.appendChild(h("div",{class:"card"},[h("strong",{},["اتصال کانال رسمی تلگرام"]),h("p",{class:"mut"},["فقط یک کانال رسمی برای انتشار اخبار کافی است. یک‌بار کانال را شناسایی و با کاربری «کانال رسمی انتشار اخبار همه دپارتمان‌ها» متصل کنید؛ از آن پس خبرهای هر هفت دپارتمان در همین کانال منتشر می‌شود. برای این اتصال، واحد «اتاق خبر آنلاین» را انتخاب کنید. ربات برای دریافت سوژه‌ها و امور تحریریه نیز فعال می‌ماند."]),field("واحد مرجع",unitGroup),field("کانال شناسایی‌شده",chat),field("کاربری",purpose),h("div",{class:"row"},[refresh,connect])]))}
 box.appendChild(h("h2",{},["چارت سازمانی"]));box.appendChild(units);box.appendChild(h("h2",{},["اعضای منصوب‌شده"]));box.appendChild(members);box.appendChild(h("h2",{},["گروه‌های تلگرامی"]));box.appendChild(groups);load()
}

function makeArticleSlug(value){
 var map={"ا":"a","آ":"a","أ":"a","إ":"e","ب":"b","پ":"p","ت":"t","ث":"s","ج":"j","چ":"ch","ح":"h","خ":"kh","د":"d","ذ":"z","ر":"r","ز":"z","ژ":"zh","س":"s","ش":"sh","ص":"s","ض":"z","ط":"t","ظ":"z","ع":"a","غ":"gh","ف":"f","ق":"gh","ک":"k","ك":"k","گ":"g","ل":"l","م":"m","ن":"n","و":"v","ه":"h","ۀ":"e","ة":"h","ی":"y","ي":"y","ئ":"y","ؤ":"v","ء":""," ":"-","۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9"};
 var slug=Array.from(String(value||"").toLowerCase()).map(function(ch){return map[ch]===undefined?ch:map[ch]}).join("").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,150).replace(/-+$/g,"");
 return (slug||"khabar")+"-"+Date.now().toString(36).slice(-5);
}
function editorialCommentsView(articleId,queueId){
 var wrap=h("section",{class:"card"}),heading=h("strong",{},["گفت‌وگوی پیگیری با مدیر"]),messages=h("div",{class:"chat-thread",style:"max-height:260px;min-height:70px"}),input=h("textarea",{rows:"2",placeholder:"پیام یا پاسخ خود را برای مدیر بنویسید…"}),send=h("button",{class:"btn",type:"button"},["ثبت پیام"]),status=h("p",{class:"mut",role:"status","aria-live":"polite"},[]);
 var endpoint=queueId?"/api/editorial-review/"+encodeURIComponent(queueId)+"/comments":"/api/radar/editorial-review/article/"+encodeURIComponent(articleId)+"/comments";
 function load(){messages.textContent="در حال دریافت پیام‌ها…";api(endpoint).then(function(d){messages.textContent="";status.textContent="";(d.comments||[]).forEach(function(x){messages.appendChild(h("div",{class:"chat-msg"},[h("strong",{},[(x.author_name||"عضو تحریریه")+" · "]),h("span",{},[x.body]),h("div",{class:"meta"},[fdate(x.created_at)])]))});if(!(d.comments||[]).length)messages.appendChild(h("p",{class:"mut"},["هنوز پیامی ثبت نشده است."]))}).catch(function(e){messages.textContent="";status.textContent="پیام‌ها دریافت نشد: "+((e&&e.message)||"خطای ناشناخته")+"؛ صفحه را بازخوانی کنید."})}
 send.addEventListener("click",function(){if(!input.value.trim()){status.textContent="متن پیام را بنویسید.";toast("متن پیام را بنویسید.",true);return}send.disabled=true;send.textContent="در حال ثبت پیام…";status.textContent="در حال ثبت پیام…";api(endpoint,"POST",{comment:input.value.trim()}).then(function(){input.value="";status.textContent="پیام ثبت شد.";toast("پیام ثبت شد.");load()}).catch(function(e){status.textContent="پیام ثبت نشد: "+((e&&e.message)||"خطای ناشناخته");fail(e)}).finally(function(){send.disabled=false;send.textContent="ثبت پیام"})});
 wrap.appendChild(heading);wrap.appendChild(messages);wrap.appendChild(input);wrap.appendChild(h("div",{class:"row"},[send]));wrap.appendChild(status);load();return wrap;
}
function dualApprovalNextActions(queue,availability){
 var q=queue||{};
 if(q.chief_decision_by||q.site_manager_decision_by)return [{bad:false,text:"تأیید مدیر رسانه یا سردبیر ثبت شده است؛ انتشار فقط با دستور انسانی انجام می‌شود و خودکار نیست."}];
 var eligible=availability?((availability.chief_editor||[]).concat(availability.site_manager||[])):null;
 if(eligible&&!eligible.length)return [{bad:true,text:"اقدام بعدی: تأیید مدیر رسانه یا سردبیر لازم است، اما کاربری با این دو نقش فعال نیست؛ دبیر دپارتمان نمی‌تواند این تأیید را ثبت کند."}];
 return [{bad:false,text:"اقدام بعدی: فقط مدیر رسانه یا سردبیر می‌تواند تأیید ثبت کند؛ دبیر دپارتمان و نقش‌های دیگر این امکان را ندارند."}];
}
function workflowInputOf(w){try{return JSON.parse((w&&w.input_json)||"{}")}catch(e){return {}}}
function articlePublishBlockers(article,workflow,queue){
 article=article||{};workflow=workflow||{};queue=queue||{};
 var reasons=[];
 [article.publish_ready_reasons,workflow.article_publish_ready_reasons].forEach(function(list){if(Array.isArray(list))list.forEach(function(r){if(r&&!reasons.includes(r))reasons.push(r)})});
 var input=workflowInputOf(workflow),stopCode=workflow.stop_code||input.stop_code||article.workflow_stop_code||"";
 if(stopCode==="LEGAL_ANGLE_MISSING"&&!reasons.some(function(r){return r.indexOf("نگاه حقوقی")>=0}))reasons.push(input.stop_reason||workflow.stop_reason||article.workflow_stop_reason||"نگاه حقوقی متن کامل نیست");
 if(queue.reason&&queue.reason.indexOf("نگاه حقوقی متن کامل نیست")>=0&&!reasons.some(function(r){return r.indexOf("نگاه حقوقی")>=0}))reasons.push("نگاه حقوقی متن کامل نیست؛ حق مشخص، نام کامل قانون حاکم، نهاد مسئول و مسیر عملی شهروند باید در متن یکپارچه بیاید.");
 return reasons;
}
function articleLegalIncomplete(article,workflow,queue){return articlePublishBlockers(article,workflow,queue).some(function(r){return r.indexOf("نگاه حقوقی")>=0})}
function articleIsPublishReady(article,workflow,queue){
 article=article||{};workflow=workflow||{};
 if(articleLegalIncomplete(article,workflow,queue))return false;
 if(article.publish_ready!==undefined&&article.publish_ready!==null)return article.publish_ready===true;
 if(workflow.article_publish_ready!==undefined&&workflow.article_publish_ready!==null)return workflow.article_publish_ready===true;
 return false;
}
function legalContinueButton(articleId,showFeedback,load){
 var btn=h("button",{class:"btn workflow-primary-action legal-continue-action",type:"button"},["ادامه پردازش و تکمیل نگاه حقوقی"]);
 btn.addEventListener("click",function(){
  if(btn.disabled)return;btn.disabled=true;btn.textContent="در حال تکمیل نگاه حقوقی…";
  if(showFeedback)showFeedback("تکمیل خودکار نگاه حقوقی آغاز شد؛ انتشار تا عبور از کنترل بسته می‌ماند.");
  api("/api/drafts/run","POST",{action:"complete_short_draft",article_id:articleId}).then(function(result){btn.textContent="درخواست ثبت شد؛ پردازش در پس‌زمینه ادامه دارد";if(showFeedback)showFeedback((result&&result.message)||"درخواست تکمیل ثبت شد؛ وضعیت پرونده را پس از پردازش بررسی کنید.");toast("درخواست تکمیل نگاه حقوقی ثبت شد.");if(load)load()}).catch(function(e){btn.disabled=false;btn.textContent="ادامه پردازش و تکمیل نگاه حقوقی";if(showFeedback)showFeedback("تکمیل نگاه حقوقی آغاز نشد: "+((e&&e.message)||"خطای ناشناخته"),true);fail(e)});
 });
 return btn;
}
function unifiedEditorialProgress(article,workflow,source){
 article=article||{};workflow=workflow||{};
 var status=article.status||article.article_status||"",flow=workflow.status||"",idea=article.idea_status||article.story_status||"",stage=1,complete=false;
 var blockers=articlePublishBlockers(article,workflow,null),legalBlock=blockers.some(function(r){return r.indexOf("نگاه حقوقی")>=0});
 if(status==="published"||status==="corrected"||idea==="published"){stage=3;complete=true}
 else if(legalBlock){stage=2}
 else if((status==="approved"||flow==="approved"||flow==="ready_to_publish")&&articleIsPublishReady(article,workflow,null)){stage=3}
 else if(article.id||article.article_id||status==="draft"||status==="fact_check"||status==="editing"||status==="seo_review"||["approved","assigned"].includes(idea)){stage=2}
 var labels=["انتخاب سوژه","ویرایش خبر","انتشار"],percent=complete?100:stage===3?67:stage===2?33:0;
 var wrap=h("div",{class:"workflow-progress-wrap","aria-label":"مسیر سه‌مرحله‌ای پرونده؛ فقط نمایش وضعیت و غیرقابل کلیک"},[]);
 wrap.appendChild(h("div",{class:"workflow-progress-caption"},["مسیر پرونده: انتخاب سوژه، سپس ویرایش خبر، سپس انتشار — این سه خانه نشانگر وضعیت‌اند، دکمه نیستند."]));
 wrap.appendChild(h("div",{class:"workflow-progress-linear",role:"progressbar","aria-label":"درصد پیشرفت پرونده","aria-valuenow":percent,"aria-valuemin":"0","aria-valuemax":"100",style:"height:7px;background:var(--surface2);border-radius:8px;overflow:hidden;margin:8px 0"},[h("span",{style:"display:block;height:100%;width:"+percent+"%;background:var(--accent);border-radius:8px"})]));
 var steps=h("div",{class:"workflow-progress","aria-disabled":"true","aria-label":"سه مرحله غیرقابل کلیک"},[]);
 labels.forEach(function(label,index){var n=index+1,done=complete||n<stage,current=!complete&&n===stage;steps.appendChild(h("div",{class:"workflow-progress-step"+(done?" done":current?" current":""),"aria-current":current?"step":"false","data-step-state":done?"completed":current?"current":"pending"},[label]))});
 wrap.appendChild(steps);
 if(flow==="waiting_manager"||article.editorial_status==="manager_review"||article.editorial_status==="manager_review_required")wrap.appendChild(h("p",{class:"mut"},["مرحله انتشار متوقف است؛ تصمیم مدیر یا سردبیر الزامی است."]));
 else if(flow==="blocked"||flow==="failed")wrap.appendChild(h("p",{class:"mut"},[workflow.stop_reason||"گردش کار به دلیل کنترل سیستمی متوقف شده است."]));
 else if(complete)wrap.appendChild(h("p",{class:"mut"},["خبر منتشر شده است."]));
 else if(stage===3)wrap.appendChild(h("p",{class:"mut"},["تدوین و بررسی انجام شده؛ انتشار فقط با دستور صریح کاربر انجام می‌شود."]));
 else if(legalBlock)wrap.appendChild(h("p",{class:"mut"},["تکمیل نگاه حقوقی پیش‌نیاز تأیید نهایی است."]));
 else if(flow==="waiting_user"&&articleIsPublishReady(article,workflow,null))wrap.appendChild(h("p",{class:"mut"},["مراحل سیستمی کامل شده؛ خبر برای ویرایش و تأیید شما آماده است. دکمه «انتشار خبر» در انتهای صفحه ویرایش قرار دارد."]));
 else if(flow==="waiting_user")wrap.appendChild(h("p",{class:"workflow-stop-reason"},["مرحله فعلی: "+(workflow.current_step||"تکمیل کنترل‌ها")+". خبر هنوز آماده تأیید و انتشار نیست"+(blockers.length?": "+blockers.join("؛ "):"")+". گام بعد: ادامه پردازش یا تکمیل در ویرایشگر."]));
 else if(stage===2)wrap.appendChild(h("p",{class:"mut"},["سوژه انتخاب شده؛ سامانه مراحل داخلی را انجام می‌دهد و خبر برای ویرایش آماده خواهد شد."]));
 else wrap.appendChild(h("p",{class:"mut"},[(source==="ideas"||source==="idea")?"سوژه هنوز انتخاب نشده است؛ تولید خبر شروع نشده و ویرایش و انتشار هنوز ممکن نیست. برای شروع، «مشاهده سوژه و اقدامات» را باز کنید و سوژه را تأیید کنید.":"سوژه هنوز انتخاب نشده است."]));
 return wrap;
}
function articleThreeStageProgressView(article,workflow){var wrap=h("div",{});wrap.appendChild(unifiedEditorialProgress(article,workflow,"article"));if(workflow&&workflow.status==="in_progress"){var liveBadge=liveActivityBadge(workflow.created_at,workflow.updated_at);if(liveBadge)wrap.appendChild(liveBadge)}var note=workflowPublicationNote(workflow);if(note)wrap.appendChild(note);return wrap;}

function workflowIsStopped(w){return !!w&&["blocked","image_blocked","failed","cancelled","waiting_manager"].includes(w.status)}
function workflowStopReason(w){
 if(!w)return "گردش متوقف شده است.";
 var input={};try{input=JSON.parse(w.input_json||"{}")}catch{}
 return String(w.stop_reason||input.stop_reason||input.image_error||input.last_publish_error||w.error||(w.status==="waiting_manager"?"در انتظار تصمیم مدیر یا سردبیر":w.current_step)||"علت توقف در پرونده ثبت نشده است.");
}

function essaysView(box){
 box.appendChild(h("p",{class:"mut"},["مقاله جدا از خبر روزانه است: در بخش «مقالات» سایت منتشر می‌شود و در فهرست خبرها، اسلایدر و پربازدیدهای خبری نمی‌آید. ساخت دستی یا خودکار از سوژه، سپس تأیید تحریریه و انتشار."]));
 var list=h("div",{}),status=h("p",{class:"mut","aria-live":"polite"},[]);
 function deskOptions(sel){S.desks.filter(function(d){return d.is_active}).forEach(function(d){sel.appendChild(h("option",{value:d.id},[d.title]))});sel.appendChild(h("option",{value:"__articles__"},["مقالات"]));return sel}
 // ساخت دستی
 var mTitle=inp("text","عنوان مقاله"),mLead=inp("text","لید مقاله"),mAuthor=inp("text","نام نویسنده (اختیاری)"),mAuthorTitle=inp("text","سمت نویسنده (اختیاری)"),mDesk=deskOptions(h("select",{"aria-label":"دپارتمان مقاله"}));
 var mBody=h("textarea",{rows:"10",placeholder:"متن کامل مقاله؛ بندها با خط خالی جدا شوند"}),mRefs=h("textarea",{rows:"5",placeholder:"منابع و مستندات (اختیاری)؛ هر منبع در یک بند، مانند: خبرگزاری ایلنا؛ https://www.ilna.ir/…"});
 var mPhoto=inp("file");mPhoto.accept="image/*";
 var mVideo=inp("file");mVideo.accept="video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm";var mAttachment=inp("file","");
 var mFormat=productionFormatField("news");
 var mVideoImport=videoImportField(function(){return null},function(){return ""},function(msg){status.textContent=msg});
 var mSave=h("button",{class:"btn",type:"button"},["ذخیره مقاله دستی"]);
 var mDraftSave=h("button",{class:"btn ghost",type:"button"},["ذخیره پیش‌نویس"]);
 function saveManualEssay(saveAsDraft){var vf=mVideo.files&&mVideo.files[0];if(vf){var vErr=videoFileError(vf);if(vErr){status.textContent=vErr;toast(vErr,true);return}}mSave.disabled=true;mDraftSave.disabled=true;status.textContent=saveAsDraft?"در حال ذخیره پیش‌نویس مقاله…":"در حال ذخیره مقاله…";
  api("/api/essays","POST",{title:mTitle.value,lead:mLead.value,body:mBody.value,author_name:mAuthor.value,author_title:mAuthorTitle.value,references_text:mRefs.value,desk_id:mDesk.value,production_format:mFormat.value(),save_as_draft:saveAsDraft})
  .then(function(d){var file=mPhoto.files&&mPhoto.files[0];var chain=file?uploadImage("/api/articles/"+encodeURIComponent(d.essay.id)+"/image",file,{}):Promise.resolve();return chain.then(function(){var af=mAttachment.files&&mAttachment.files[0];return af?uploadAttachment(d.essay.id,af):null}).then(function(){var vf=mVideo.files&&mVideo.files[0];if(!vf)return mVideoImport.applyPendingEmbed(d.essay.id).then(function(){return d});mVideoImport.clearPending();status.textContent="در حال بارگذاری ویدیوی مقاله… ۰٪";return uploadVideo("/api/articles/"+encodeURIComponent(d.essay.id)+"/video",vf,"",function(pct,detail){status.textContent=detail||("در حال بارگذاری ویدیوی مقاله… "+fa(pct)+"٪")}).then(function(){return d})})})
  .then(function(d){status.textContent=saveAsDraft?"پیش‌نویس مقاله ذخیره شد؛ در فهرست زیر و «فهرست خبرها ← پیش‌نویس‌های من» پیدایش می‌کنید و بعداً عکس، ویدیو یا فایل به آن اضافه می‌شود.":"مقاله ذخیره شد و در فهرست زیر منتظر تأیید تحریریه است.";toast(saveAsDraft?"پیش‌نویس مقاله ذخیره شد.":"مقاله ذخیره شد.");load()})
  .catch(function(e){status.textContent="ذخیره مقاله انجام نشد: "+(e&&e.message?e.message:e);fail(e)})
  .finally(function(){mSave.disabled=false;mDraftSave.disabled=false})}
 mSave.addEventListener("click",function(){saveManualEssay(false)});
 mDraftSave.addEventListener("click",function(){saveManualEssay(true)});
 box.appendChild(h("div",{class:"card"},[h("strong",{},["ساخت دستی مقاله"]),field("عنوان",mTitle),field("لید",mLead),field("نام نویسنده (اختیاری)",mAuthor),field("سمت نویسنده (اختیاری)",mAuthorTitle),field("دپارتمان",mDesk),mFormat.node,bodyField("متن مقاله",mBody),field("منابع و مستندات (اختیاری)",mRefs),photoOutside([imageAttachField(mPhoto,"انتخاب عکس مقاله")]),mediaSection([videoAttachField(mVideo),mVideoImport.node,h("p",{class:"mut"},["فایل پیوست تا ۲۵ مگابایت"]),field("انتخاب فایل پیوست",mAttachment)]),mDraftSave,mSave]));
 // ساخت خودکار
 var aSubject=inp("text","موضوع مقاله"),aLead=inp("text","لید یا زاویه مقاله (اختیاری)"),aAuthor=inp("text","نام نویسنده (اختیاری)"),aAuthorTitle=inp("text","سمت نویسنده (اختیاری)"),aDesk=deskOptions(h("select",{"aria-label":"دپارتمان مقاله خودکار"}));
 var aFormat=productionFormatField("news");
 var aRefs=h("textarea",{rows:"5",placeholder:"منابع و مستندات (اختیاری)؛ هر منبع در یک بند، مانند: خبرگزاری ایلنا؛ https://www.ilna.ir/…"});var aSave=h("button",{class:"btn",type:"button"},["ساخت خودکار مقاله از سوژه"]);
 aSave.addEventListener("click",function(){aSave.disabled=true;status.textContent="تولید خودکار مقاله شروع شد؛ جست‌وجوی منابع و تدوین معمولاً ۱ تا ۳ دقیقه طول می‌کشد و پیش‌نویس در فهرست زیر می‌نشیند.";
  api("/api/essays","POST",{mode:"auto",subject:aSubject.value,lead:aLead.value,author_name:aAuthor.value,author_title:aAuthorTitle.value,references_text:aRefs.value,desk_id:aDesk.value,production_format:aFormat.value()})
  .then(function(d){status.textContent="پیش‌نویس مقاله ساخته شد و در فهرست زیر منتظر تأیید تحریریه است."+(d.needs_source?" منبع اینترنتی پیدا نشد و متن از لید شما ساخته شد؛ پیش از انتشار بررسی کنید.":"");toast("مقاله ساخته شد.");load()})
  .catch(function(e){status.textContent="تولید خودکار مقاله انجام نشد: "+(e&&e.message?e.message:e);fail(e)})
  .finally(function(){aSave.disabled=false})});
 box.appendChild(h("div",{class:"card"},[h("strong",{},["ساخت خودکار مقاله"]),field("موضوع",aSubject),field("لید یا زاویه",aLead),field("نام نویسنده (اختیاری)",aAuthor),field("سمت نویسنده (اختیاری)",aAuthorTitle),field("دپارتمان",aDesk),aFormat.node,field("منابع و مستندات (اختیاری)",aRefs),aSave]));
 box.appendChild(status);box.appendChild(list);
 function load(){list.textContent="در حال بارگذاری مقالات…";api("/api/essays").then(function(d){
  list.textContent="";
  if(!(d.essays||[]).length){list.appendChild(h("div",{class:"card"},["هنوز مقاله‌ای ثبت نشده است."]));return}
  d.essays.forEach(function(a){
   var card=h("div",{class:"card"});
   card.appendChild(h("div",{class:"row"},[h("strong",{},[a.title]),h("span",{class:"tag"},[a.status==="published"?"منتشرشده":a.manual_draft?"پیش‌نویس من":"منتظر تأیید تحریریه"])]));
   card.appendChild(h("p",{class:"mut"},[(a.author_name?a.author_name+(a.author_title?"، "+a.author_title:"")+" · ":"")+(a.desk_title||"")+" · ثبت: "+fdateTime(a.created_at)]));
   if(a.lead)card.appendChild(h("p",{},[a.lead]));
   var photo=inp("file");photo.accept="image/*";
   var photoBtn=h("button",{class:"btn ghost",type:"button"},["ثبت عکس مقاله"]);
   photoBtn.addEventListener("click",function(){var file=photo.files&&photo.files[0];if(!file){toast("نخست عکس را انتخاب کنید.",true);return}photoBtn.disabled=true;uploadImage("/api/articles/"+encodeURIComponent(a.id)+"/image",file,{}).then(function(){toast("عکس مقاله ثبت شد.");load()}).catch(fail).finally(function(){photoBtn.disabled=false})});
   var bar=h("div",{class:"bar"});
   if(isBelowMinimum(a)){
    card.appendChild(h("p",{class:"workflow-stop-reason"},[belowMinimumText(a)+" علت: متن به حداقل نرسیده است."]));
    var regenEssay=h("button",{class:"btn regenerate-incomplete-action",type:"button"},["تولید مجدد"]);
    regenEssay.addEventListener("click",function(){regenEssay.disabled=true;regenEssay.textContent="در حال تولید مجدد…";api("/api/drafts/run","POST",{action:"complete_short_draft",article_id:a.id}).then(function(){toast("تولید مجدد در گردش کار آغاز شد.");load()}).catch(function(e){fail(e);regenEssay.disabled=false;regenEssay.textContent="تولید مجدد"})});
    bar.appendChild(regenEssay);
   }
   bar.appendChild(h("button",{class:"btn ghost",type:"button",onclick:function(){openPage("articles","edit",a.id)}},[a.manual_draft?"ادامه پیش‌نویس و افزودن عکس، ویدیو یا فایل":"ویرایش مقاله"]));
   if(canDeleteArticleItem(a))bar.appendChild(deleteItemButton({kind:"article",id:a.id,onDone:function(){load()}}));
   if(a.status!=="published"&&!isBelowMinimum(a)&&!canFinalPublish(a))bar.appendChild(h("span",{class:"mut awaiting-senior-status"},["در انتظار تأیید نهایی مدیر ارشد"]));
   else if(a.status!=="published"&&!isBelowMinimum(a)&&a.publish_ready!==false){var pub=h("button",{class:"btn",type:"button"},["تأیید نهایی و انتشار"]);
    pub.addEventListener("click",function(){pub.disabled=true;pub.textContent="در حال انتشار…";api("/api/essays/"+encodeURIComponent(a.id)+"/publish","POST",{}).then(function(r){toast("مقاله منتشر شد.");status.textContent="مقاله منتشر شد: "+r.url;load()}).catch(function(e){status.textContent="انتشار مقاله انجام نشد: "+(e&&e.message?e.message:e)}).finally(function(){pub.disabled=false;pub.textContent="تأیید نهایی و انتشار"})});
    bar.appendChild(pub)}
   else if(a.status==="published")bar.appendChild(h("a",{class:"btn ghost",href:"https://faslesevom.ir/articles/"+encodeURIComponent(a.slug),target:"_blank",rel:"noopener"},["مشاهده مقاله منتشرشده"]));
   card.appendChild(bar);var essayAttach=attachmentControlsFor({article_id:a.id,desk_id:a.desk_id,author_id:a.author_id,status:a.status},function(){load()});if(essayAttach)card.appendChild(essayAttach);
   var essayFormat=productionFormatField(a.production_format),essayFormatSave=h("button",{class:"btn ghost production-format-save",type:"button",disabled:true},["تغییری در قالب تولید نیست"]);
   function refreshEssayFormat(){var dirty=essayFormat.value()!==(a.production_format==="analytical_report"?"analytical_report":"news");essayFormatSave.disabled=!dirty;essayFormatSave.textContent=dirty?"ذخیره قالب تولید":"تغییری در قالب تولید نیست";essayFormatSave.classList.toggle("is-dirty",dirty)}
   essayFormat.select.addEventListener("change",refreshEssayFormat);essayFormat.select.addEventListener("input",refreshEssayFormat);
   essayFormatSave.addEventListener("click",function(){essayFormatSave.disabled=true;essayFormatSave.textContent="در حال ذخیره قالب تولید…";api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{production_format:essayFormat.value()}).then(function(){a.production_format=essayFormat.value();toast("قالب تولید مقاله ذخیره شد؛ تولید و بازتولید بعدی با همین قالب انجام می‌شود.");refreshEssayFormat()}).catch(function(e){fail(e);refreshEssayFormat()})});
   card.appendChild(h("div",{class:"production-format-control"},[essayFormat.node,essayFormatSave]));

   var vFile=inp("file");vFile.accept="video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm";
   var vStatus=h("p",{class:"mut","aria-live":"polite"},[a.video_url?"ویدیوی مقاله ثبت شده است و همراه آن پخش می‌شود.":"ویدیویی برای این مقاله ثبت نشده است."]);
   var vBtn=h("button",{class:"btn ghost",type:"button"},["ثبت ویدیوی مقاله"]);
   vBtn.addEventListener("click",function(){var file=vFile.files&&vFile.files[0];var err=videoFileError(file);if(err){vStatus.textContent=err;toast(err,true);return}vBtn.disabled=true;vStatus.textContent="در حال بارگذاری ویدیو… ۰٪";uploadVideo("/api/articles/"+encodeURIComponent(a.id)+"/video",file,"",function(pct,detail){vStatus.textContent=detail||("در حال بارگذاری ویدیو… "+fa(pct)+"٪")}).then(function(d){vStatus.textContent=d.message||"ویدیوی مقاله ثبت شد.";toast("ویدیوی مقاله ثبت شد.");load()}).catch(function(e){vStatus.textContent=e.message||"بارگذاری ویدیو انجام نشد.";fail(e)}).finally(function(){vBtn.disabled=false})});
   var cardVideoImport=videoImportField(function(){return a.id},function(){return ""},function(msg){vStatus.textContent=msg});card.appendChild(photoOutside([imageAttachField(photo,"انتخاب عکس مقاله"),photoBtn]),mediaSection([videoAttachField(vFile),cardVideoImport.node,vBtn,vStatus,fileAttachmentControls(a.id)]));cardVideoImport.refresh();
   list.appendChild(card);
  });
 }).catch(function(e){list.textContent="";fail(e)})}
 load();
}

function articlesView(box){
 var list=h("div",{}),selected=new Set();
 var notice=h("div",{class:"draft-publish-notice","aria-live":"polite"},[]);
 box.appendChild(h("p",{class:"mut"},["برای انتشار هر خبر، دکمه «تأیید نهایی و انتشار» روی همان کارت است. سه خانه «انتخاب سوژه / ویرایش خبر / انتشار» فقط نشانگر وضعیت‌اند و دکمه نیستند. خبر ناقص دکمه «تولید مجدد» دارد و خبر بایگانی‌شده نخست باید به گردش کار بازگردد."]));
 box.appendChild(notice);
 // جستجوی سروری در تیتر، لید، متن، نشانی و دپارتمان؛ پالایه وضعیت و
 // دپارتمان و صفحه‌بندی با شمار کل نتایج. دامنه دسترسی دبیر دپارتمان
 // همان دامنه پیشین است و سرور آن را اعمال می‌کند.
 var searchInput=inp("search","جستجو در تیتر، متن یا نشانی خبر…");
 searchInput.setAttribute("aria-label","جستجوی خبر");
 var statusFilter=h("select",{"aria-label":"پالایه وضعیت خبر"},[
  h("option",{value:""},["همه خبرها"]),
  h("option",{value:"published_all"},["منتشرشده"]),
  h("option",{value:"my_drafts"},["پیش‌نویس‌های من"]),
  h("option",{value:"draft"},["پیش‌نویس‌ها"]),
  h("option",{value:"in_review"},["مطالب در گردش بررسی"]),
  h("option",{value:"workflow"},["پیش‌نویس و در گردش کار"]),
  h("option",{value:"archived"},["بایگانی‌شده"])
 ]);
 var deskFilter=deskSel("همه دپارتمان‌ها",true,true);
 deskFilter.setAttribute("aria-label","پالایه دپارتمان خبر");
 if(!has(["admin","media_manager","chief_editor","desk_editor","seo_editor","fact_checker","auditor"])&&(S.user.departmentDeskIds||[]).length){
  deskFilter.textContent="";deskFilter.appendChild(h("option",{value:""},["دپارتمان‌های من"]));
  S.desks.filter(function(d){return (S.user.departmentDeskIds||[]).includes(d.id)}).forEach(function(d){deskFilter.appendChild(h("option",{value:d.id},[d.title]))});deskFilter.appendChild(h("option",{value:"__articles__"},["مقالات"]));
 }
 if(S.page&&S.page.status)statusFilter.value=S.page.status;
 if(S.page&&S.page.deskId)deskFilter.value=S.page.deskId;
 var searchBtn=h("button",{class:"btn",type:"submit"},["جستجو"]);
 var clearBtn=h("button",{class:"btn ghost",type:"button"},["پاک‌کردن جستجو"]);
 var searchForm=h("form",{class:"card article-search"},[
  h("label",{class:"f article-search-q"},[h("span",{},["جستجوی خبر"]),searchInput]),
  field("وضعیت",statusFilter),field("دپارتمان",deskFilter),
  h("div",{class:"article-search-actions"},[searchBtn,clearBtn])
 ]);
 var searchCount=h("p",{class:"article-search-count","aria-live":"polite"},[]);
 var pager=h("div",{class:"article-search-pager"},[]);
 var pageOffset=0,pageTotal=0,pageShown=0,searchTimer=null;
 function searchActive(){return !!(searchInput.value.trim()||statusFilter.value||deskFilter.value)}
 function renderPager(){
  pager.textContent="";
  if(pageTotal<=100)return;
  var prev=h("button",{class:"btn ghost",type:"button"},["صفحه پیشین"]),next=h("button",{class:"btn ghost",type:"button"},["صفحه بعدی"]);
  prev.disabled=pageOffset<=0;next.disabled=pageOffset+pageShown>=pageTotal;
  prev.addEventListener("click",function(){pageOffset=Math.max(0,pageOffset-100);load()});
  next.addEventListener("click",function(){pageOffset+=100;load()});
  pager.appendChild(prev);
  pager.appendChild(h("span",{class:"mut"},["نمایش "+fa(pageShown?pageOffset+1:0)+" تا "+fa(pageOffset+pageShown)+" از "+fa(pageTotal)+" خبر"]));
  pager.appendChild(next);
 }
 function resetSearch(){pageOffset=0;load()}
 searchForm.addEventListener("submit",function(e){e.preventDefault();resetSearch()});
 searchInput.addEventListener("input",function(){clearTimeout(searchTimer);searchTimer=setTimeout(resetSearch,450)});
 statusFilter.addEventListener("change",resetSearch);
 deskFilter.addEventListener("change",resetSearch);
 clearBtn.addEventListener("click",function(){searchInput.value="";statusFilter.value="";deskFilter.value="";resetSearch()});
 box.appendChild(searchForm);box.appendChild(searchCount);
 function canDeleteArticle(a){return ["published","corrected"].includes(a.status)?has(["admin","development_manager","chief_editor","media_manager"]):(has(["admin","chief_editor"])||(S.user.departmentDeskIds||[]).includes(a.desk_id))}
 // حذف با تأیید درون‌صفحه‌ای دوضربه‌ای: confirm مرورگر در بعضی
 // مرورگرهای درون‌برنامه‌ای بی‌صدا رد می‌شود و دکمه «کار نمی‌کند».
 // هر لمس پاسخ دیداری دارد: آماده‌باش، پیشرفت، نتیجه یا علت دقیق.
 function deleteArticles(ids,buttons){
  var btns=(buttons||[]).filter(Boolean),mainBtn=btns[0];
  function feedback(message,bad){
   toast(message,bad);
   var bar=list.querySelector(".drafts-delete-feedback");
   if(bar){bar.textContent=message;bar.style.display="block";bar.className="drafts-delete-feedback"+(bad?" bad":"")}
  }
  if(!ids.length){feedback("ابتدا دست‌کم یک پیش‌نویس را انتخاب کنید.",true);return}
  var key=ids.slice().sort().join(",");
  if(!mainBtn||mainBtn.dataset.deleteArmed!==key){
   btns.forEach(function(btn){btn.dataset.deleteArmed=key;btn.dataset.deleteLabel=btn.textContent;btn.textContent="برای حذف قطعی دوباره بزنید"});
   feedback((ids.length===1?"این خبر":fa(ids.length)+" خبر انتخاب‌شده")+" حذف شود؟ خبر منتشرشده از سایت خارج و بایگانی می‌شود. برای تأیید، دکمه حذف را دوباره بزنید.",true);
   setTimeout(function(){btns.forEach(function(btn){if(btn.dataset.deleteArmed===key){delete btn.dataset.deleteArmed;if(btn.dataset.deleteLabel)btn.textContent=btn.dataset.deleteLabel}})},8000);
   return;
  }
  btns.forEach(function(btn){delete btn.dataset.deleteArmed;btn.disabled=true;btn.textContent="در حال حذف…"});
  feedback("در حال حذف پیش‌نویس…",false);
  api("/api/articles/delete","POST",{ids:ids}).then(function(result){
   var deleted=result.deleted_count||0,failed=result.failed_count||0;
   (result.deleted||[]).forEach(function(item){selected.delete(item.id)});
   if(deleted&&!failed)feedback(fa(deleted)+" پیش‌نویس حذف شد.",false);
   else if(deleted&&failed)feedback(fa(deleted)+" پیش‌نویس حذف شد؛ "+fa(failed)+" مورد حذف نشد: "+(result.failures||[]).map(function(x){return x.error}).join("؛ "),true);
   else feedback("هیچ پیش‌نویسی حذف نشد: "+((result.failures||[]).map(function(x){return x.error}).join("؛ ")||"علت از سرور نرسید؛ دوباره تلاش کنید."),true);
   btns.forEach(function(btn){btn.disabled=false;if(btn.dataset.deleteLabel)btn.textContent=btn.dataset.deleteLabel});
   if(deleted)load();
  }).catch(function(e){
   feedback("حذف انجام نشد: "+(e&&e.message?e.message:"خطای ناشناخته"),true);
   btns.forEach(function(btn){btn.disabled=false;if(btn.dataset.deleteLabel)btn.textContent=btn.dataset.deleteLabel});
  });
 }
 function load(){
  list.textContent="در حال دریافت فهرست خبرها…";
  var articlesQuery="/api/articles?limit=100&offset="+pageOffset
   +(searchInput.value.trim()?"&q="+encodeURIComponent(searchInput.value.trim()):"")
   +(statusFilter.value?"&status="+encodeURIComponent(statusFilter.value):"")
   +(deskFilter.value?"&desk_id="+encodeURIComponent(deskFilter.value):"");
  var articlesRequest=statusFilter.value==="in_review"?Promise.all(["fact_check","editing","seo_review","approved"].map(function(st){return api("/api/articles?limit=100&offset=0&status="+st+(searchInput.value.trim()?"&q="+encodeURIComponent(searchInput.value.trim()):"")+(deskFilter.value?"&desk_id="+encodeURIComponent(deskFilter.value):""))})).then(function(parts){var merged=[];parts.forEach(function(part){merged=merged.concat(part.articles||[])});merged.sort(function(x,y){return String(y.updated_at||"").localeCompare(String(x.updated_at||""))});return {articles:merged.slice(0,100),total:parts.reduce(function(sum,part){return sum+Number(part.total||0)},0)}}):api(articlesQuery);
  Promise.all([
   articlesRequest,
   api("/api/publication-workflows").catch(function(){return {workflows:[]}}),
   api("/api/radar/editorial-review?status=manager_review").catch(function(){return {items:[]}}),
   api("/api/radar/editorial-review?status=awaiting_fact_check").catch(function(){return {items:[]}})
  ]).then(function(results){
   list.textContent="";
   var rows=results[0].articles||[],flows=new Map((results[1].workflows||[]).filter(function(w){return w.article_id}).map(function(w){return [w.article_id,w]}));
   pageTotal=Number(results[0].total!=null?results[0].total:rows.length);pageShown=rows.length;
   searchCount.textContent=searchActive()?fa(pageTotal)+" خبر با این جستجو پیدا شد.":"در مجموع "+fa(pageTotal)+" خبر در فهرست است.";
   renderPager();
   var queues=new Map(),dualAvailability=results[2]&&results[2].dual_approval_availability||null;
   ((results[3].items||[]).concat(results[2].items||[])).forEach(function(q){if(q.article_id)queues.set(q.article_id,q)});
   if(!rows.length){list.appendChild(h("p",{class:"mut"},[searchActive()?"خبری با این جستجو پیدا نشد؛ عبارت یا پالایه‌ها را تغییر دهید یا «پاک‌کردن جستجو» را بزنید.":"خبری در این فهرست ثبت نشده است."]));return}
   var deletable=rows.filter(canDeleteArticle);
   selected=new Set(Array.from(selected).filter(function(id){return deletable.some(function(a){return a.id===id})}));
   if(deletable.length){
    var selectAll=h("input",{type:"checkbox","aria-label":"انتخاب همه پیش‌نویس‌های قابل حذف"}),count=h("span",{class:"drafts-delete-count"},["۰ مورد انتخاب شده"]),bulkBtn=h("button",{class:"btn danger",type:"button"},["حذف انتخاب‌شده‌ها"]);
    bulkBtn.disabled=true;
    function syncBar(){
     count.textContent=fa(selected.size)+" مورد انتخاب شده";
     bulkBtn.disabled=!selected.size;
     selectAll.checked=selected.size===deletable.length;
     selectAll.indeterminate=selected.size>0&&selected.size<deletable.length;
    }
    selectAll.addEventListener("change",function(){
     selected=selectAll.checked?new Set(deletable.map(function(a){return a.id})):new Set();
     list.querySelectorAll(".draft-select").forEach(function(cb){cb.checked=selected.has(cb.dataset.articleId)});
     syncBar();
    });
    bulkBtn.addEventListener("click",function(){deleteArticles(Array.from(selected),[bulkBtn])});
    list.appendChild(h("div",{class:"drafts-delete-bar"},[h("label",{},[selectAll,"انتخاب همه"]),count,bulkBtn,h("p",{class:"drafts-delete-feedback",role:"status","aria-live":"polite",style:"display:none;flex:1 1 100%;margin:0;font-weight:750"},[])]));
    list._syncDraftDeleteBar=syncBar;syncBar();
   }
   rows.forEach(function(a){
    var w=flows.get(a.id),q=queues.get(a.id),stopped=workflowIsStopped(w),statusLabels={blocked:"مسدود",image_blocked:"توقف کنترل تصویر",failed:"ناموفق",cancelled:"لغوشده",waiting_manager:"در انتظار تأیید مدیر ارشد، مدیر رسانه یا سردبیر"},label=a.manual_draft?"پیش‌نویس من":articleLegalIncomplete(a,w,q)?"تکمیل نگاه حقوقی":isBelowMinimum(a)?"ناقص — در انتظار تولید مجدد":stopped?statusLabels[w.status]:({published:"منتشرشده",approved:"آماده انتشار",draft:"پیش‌نویس",fact_check:"راستی‌آزمایی",editing:"در حال تدوین",seo_review:"بررسی سئو",corrected:"اصلاح‌شده",archived:"بایگانی"}[a.status]||a.status),canEdit=has(["admin","media_manager","chief_editor","desk_editor"])||(S.user.departmentDeskIds||[]).includes(a.desk_id)||a.author_id===S.user.id,canDelete=canDeleteArticle(a);
    var terminal=["published","corrected","archived"].includes(a.status);
    var sensitive=!!(q&&q.former_banned);
    var legalIncomplete=articleLegalIncomplete(a,w,q),publishReady=articleIsPublishReady(a,w,q);
    var awaiting=!terminal&&publishReady&&!isBelowMinimum(a)&&articleWordCount(a)>=minimumWords(a)&&(a.status==="approved"||a.status==="editing"||sensitive||(w&&["waiting_user","waiting_manager","ready_to_publish"].includes(w.status)));
    var headChildren=[];
    if(canDelete){
     var checkbox=h("input",{class:"draft-select",type:"checkbox","aria-label":"انتخاب پیش‌نویس برای حذف"});
     checkbox.dataset.articleId=a.id;checkbox.checked=selected.has(a.id);
     checkbox.addEventListener("change",function(){if(checkbox.checked)selected.add(a.id);else selected.delete(a.id);if(list._syncDraftDeleteBar)list._syncDraftDeleteBar()});
     headChildren.push(checkbox);
    }
    headChildren.push(h("strong",{},[a.title]),h("span",{class:"tag"},[label||a.status]));
    var card=h("article",{class:"card draft-card"},[h("div",{class:"draft-card-head"},headChildren)]);
    card.appendChild(h("div",{class:"meta"},[a.desk_title||"بدون دپارتمان",a.author_name||""].concat(articleDateMeta(a),imageVisualMeta(a))));
    if(a.lead)card.appendChild(h("p",{class:"mut"},[a.lead.slice(0,190)]));
    // بازخورد ماندگار روی خود کارت، مثل فهرست «منتظر تأیید انتشار»:
    // هر لمس پیشرفت، نتیجه با پیوند عمومی، یا علت دقیق توقف را نشان می‌دهد.
    var feedback=h("p",{class:"draft-action-feedback",role:"status","aria-live":"polite"},[]);
    feedback.style.display="none";
    function showFeedback(message,bad){
     feedback.textContent=message;feedback.style.display="block";
     feedback.className="draft-action-feedback"+(bad?" bad":"");
     toast(message,bad);
    }
    function setNotice(message,slug,title){
     notice.textContent="";
     if(slug)notice.appendChild(publishSuccessCard(title,slug));
     else notice.appendChild(h("p",{class:"mut"},[message]));
    }
    function withTimeout(promise){
     return Promise.race([promise,new Promise(function(_,rejectPromise){
      setTimeout(function(){var e=new Error("پاسخ سرور در مهلت مقرر نرسید؛ ممکن است اقدام ثبت شده باشد. فهرست تازه می‌شود تا وضعیت واقعی خبر دیده شود.");e.code="ACTION_TIMEOUT";rejectPromise(e)},30000);
     })]);
    }
    function actionError(e,button,label){
     var code=e&&e.response&&e.response.code,next=(e&&e.response&&e.response.next_action)||"";
     if(!next&&code==="IMAGE_BLOCKED")next="با «تلاش دوباره برای پیوست تصویر» یا از «ویرایش خبر» تصویر مجاز را بررسی کنید.";
     if(!next&&code==="EDITORIAL_POLICY_BLOCKED")next="این خبر قابل انتشار نیست؛ آن را حذف یا بایگانی کنید.";
     if(!next&&code==="DEPARTMENT_REQUIRED")next="دپارتمان خبر را روی همین کارت انتخاب کنید.";
     showFeedback(((e&&e.message)||"خطای ناشناخته")+(next?" اقدام بعدی: "+next:""),true);
     if(button){button.disabled=false;button.textContent=label}
     if(code==="ACTION_TIMEOUT"||(e&&e.code==="ACTION_TIMEOUT"))setTimeout(load,1200);
    }
    if(isBelowMinimum(a))card.appendChild(h("p",{class:"workflow-stop-reason"},[belowMinimumText(a)+incompleteReasonText(a,w,q)+" با دکمه «تولید مجدد» به گردش برمی‌گردد یا در ویرایشگر دستی تکمیل می‌شود."]));
    else if(stopped&&!(awaiting&&!sensitive&&workflowStopReason(w).indexOf("دو منبع")>=0))card.appendChild(h("p",{class:"workflow-stop-reason"},["علت توقف: "+workflowStopReason(w)]));
    if(legalIncomplete)card.appendChild(h("p",{class:"workflow-stop-reason legal-block-note"},["مرحله فعلی: تکمیل نگاه حقوقی. "+articlePublishBlockers(a,w,q).find(function(r){return r.indexOf("نگاه حقوقی")>=0})+" گام بعد: ادامه پردازش خودکار یا تکمیل در ویرایشگر؛ دکمه انتشار تا عبور از کنترل فعال نمی‌شود."]));
    if(awaiting&&!sensitive)card.appendChild(h("p",{class:"mut editorial-path-note"},["انتشار با تأیید تحریریه است؛ یک منبع معتبر کافی است و شرط دو منبع فقط برای انتشار خودکار است."]));
    if(sensitive&&!terminal){
     card.appendChild(h("p",{class:"mut"},[(q.chief_decision_by||q.site_manager_decision_by)?"خبر حساس — تأیید مدیر رسانه یا سردبیر ثبت شده است.":"خبر حساس — فقط تأیید مدیر رسانه یا سردبیر لازم است؛ دبیر دپارتمان نمی‌تواند تأیید کند."]));
     dualApprovalNextActions(q,dualAvailability).forEach(function(action){card.appendChild(h("p",{class:action.bad?"workflow-stop-reason":"mut"},[action.text]))});
    }
    if(a.status==="archived")card.appendChild(h("p",{class:"mut"},["این خبر بایگانی‌شده است و از این فهرست مستقیم منتشر نمی‌شود. برای انتشار، نخست با «بازگرداندن به گردش کار» آن را برگردانید؛ تأییدهای قبلی باطل و همه کنترل‌ها از نو اجرا می‌شوند."]));
    else if(["published","corrected"].includes(a.status))card.appendChild(h("p",{class:"mut"},["این خبر منتشر شده است."]));
    else if(a.manual_draft){var draftVideoText=a.video_url?"ویدیوی این پیش‌نویس کامل رسیده و به آن وصل است؛ نیازی به بارگذاری دوباره نیست.":(a.video_upload_byte_size?("بارگذاری ویدیوی این پیش‌نویس نیمه‌کاره است: "+fa(Math.min(100,Math.round((Number(a.video_upload_stored_chunks||0)*512*1024)/Number(a.video_upload_byte_size)*100)))+"٪ رسیده است؛ با «ادامه پیش‌نویس» همان ویدیو را دوباره انتخاب کنید تا از همان‌جا ادامه پیدا کند."):"برای این پیش‌نویس ویدیویی ثبت نشده است.");card.appendChild(h("p",{class:"mut"},["پیش‌نویس شماست و منتشر نشده است؛ "+draftVideoText+" با «ادامه پیش‌نویس» دوباره بازش کنید و عکس، ویدیو یا فایل پیوست اضافه کنید، سپس منتشر کنید."]));}
    else if(!isBelowMinimum(a)&&!awaiting&&!legalIncomplete){
     var why=w&&w.status==="in_progress"?"تولید این خبر هنوز در گردش کار ادامه دارد و به مرحله تأیید نهایی نرسیده است.":articleWordCount(a)<minimumWords(a)?belowMinimumText(a):"این خبر هنوز در مرحله «"+(label||a.status)+"» است و به تأیید نهایی نرسیده است.";
     card.appendChild(h("p",{class:"mut"},[why+" پس از تکمیل کنترل‌ها، دکمه «تأیید نهایی و انتشار» روی همین کارت می‌آید."]));
    }
    card.appendChild(articleThreeStageProgressView(a,w));
    var deskSelect=null;
    if(awaiting&&!a.desk_id){
     deskSelect=h("select",{class:"draft-department-select","aria-label":"انتخاب بخش خبری"},[h("option",{value:""},["انتخاب بخش خبری"])].concat((S.desks||[]).filter(function(d){return d.is_active&&["rights","society","education-public","economy","multimedia","world","daily-report"].includes(d.code)}).map(function(d){return h("option",{value:d.id},[d.title])})).concat([h("option",{value:"__articles__"},["مقالات"])]));
     card.appendChild(h("div",{class:"card"},[h("strong",{},["بخش خبری مشخص نیست"]),h("p",{class:"mut"},["برای انتشار، یکی از هفت بخش خبری را انتخاب کنید؛ دپارتمان به‌صورت حدسی تعیین نمی‌شود."]),deskSelect]));
    }
    var actions=h("div",{class:"draft-card-actions"});
    if(awaiting&&!canFinalPublish(a))actions.appendChild(h("span",{class:"mut awaiting-senior-status"},["در انتظار تأیید نهایی مدیر ارشد"]));
    if(awaiting&&canFinalPublish(a)){
     var publish=h("button",{class:"btn draft-publish-action awaiting-publish-action",type:"button"},["تأیید نهایی و انتشار"]);
     publish.addEventListener("click",function(){
      if(publish.disabled){showFeedback("تأیید و انتشار در حال انجام است؛ چند لحظه صبر کنید.");return}
      if(!a.desk_id&&!(deskSelect&&deskSelect.value)){
       showFeedback("بخش خبری مشخص نیست؛ ابتدا یکی از هفت بخش خبری را روی همین کارت انتخاب کنید، سپس دوباره «تأیید نهایی و انتشار» را بزنید.",true);
       if(deskSelect)deskSelect.focus();
       return;
      }
      publish.disabled=true;publish.textContent="در حال تأیید و انتشار…";
      showFeedback("در حال تأیید نهایی و انتشار خبر…");
      function resetPublish(){publish.disabled=false;publish.textContent="تأیید نهایی و انتشار"}
      function doPublish(){
       withTimeout(api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"published",explicit_publish:true})).then(function(result){
        if(result&&result.status==="waiting_manager"){
         setNotice(result.message||result.reason||"پرونده به صف تأیید نهایی مدیر ارشد، مدیر رسانه یا سردبیر منتقل شد.");
         showFeedback(result.message||"پرونده به صف تأیید مدیر یا سردبیر منتقل شد؛ خبر هنوز منتشر نشده است.");
         load();return;
        }
        var slug=(result&&result.article&&result.article.slug)||a.slug;
        setNotice("خبر منتشر شد",slug,a.title);
        showFeedback("خبر با موفقیت منتشر شد.");
        load();
       }).catch(function(e){actionError(e,publish,"تأیید نهایی و انتشار")});
      }
      function approveAndPublish(){
       if(sensitive){
        var slot=has(["media_manager"])?"site_manager":has(["chief_editor"])?"chief_editor":null;
        if(q.chief_decision_by||q.site_manager_decision_by){doPublish();return}
        if(!slot){
         showFeedback("این خبر حساس فقط با تأیید مدیر رسانه یا سردبیر منتشر می‌شود؛ دبیر دپارتمان و نقش‌های دیگر نمی‌توانند آن را تأیید کنند.",true);
         resetPublish();return;
        }
        withTimeout(api("/api/radar/editorial-review/"+encodeURIComponent(q.id)+"/decision","POST",{decision:"approve",slot:slot,note:"تأیید نهایی و انتشار از فهرست خبرها ثبت شد."})).then(function(d){
         if(d&&d.complete===false){
          setNotice(d.message||"تأیید شما ثبت شد؛ خبر هنوز منتشر نشده است.");
          showFeedback(d.message||"تأیید شما ثبت شد؛ در انتظار جایگاه دوم تأیید دوگانه است.");
          load();return;
         }
         doPublish();
        }).catch(function(e){actionError(e,publish,"تأیید نهایی و انتشار")});
       }else{
        withTimeout(api("/api/articles/"+encodeURIComponent(a.id)+"/editorial-approval","POST",{})).then(doPublish).catch(function(approvalError){
         // خطای ثبت تأیید تحریریه انتشار را متوقف می‌کند؛ doPublish صدا زده نمی‌شود.
         showFeedback("تأیید تحریریه ثبت نشد و انتشار انجام نشد؛ علت: "+((approvalError&&approvalError.message)||"خطای ناشناخته")+" برای تلاش مجدد، دوباره «تأیید نهایی و انتشار» را بزنید.",true);
         resetPublish();
        });
       }
      }
      if(!a.desk_id&&deskSelect&&deskSelect.value){
       showFeedback("در حال ثبت دپارتمان انتخاب‌شده…");
       withTimeout(api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{desk_id:deskSelect.value})).then(function(){
        a.desk_id=deskSelect.value;showFeedback("دپارتمان ثبت شد؛ در حال تأیید نهایی و انتشار خبر…");approveAndPublish();
       }).catch(function(e){actionError(e,publish,"تأیید نهایی و انتشار")});
      }else approveAndPublish();
     });
     actions.appendChild(publish);
    }
    if(canEdit&&legalIncomplete&&!terminal)actions.appendChild(legalContinueButton(a.id,showFeedback,load));
    if(canEdit&&isBelowMinimum(a)){
     var regen=h("button",{class:"btn workflow-primary-action regenerate-incomplete-action",type:"button"},["تولید مجدد"]);
     regen.addEventListener("click",function(){
      if(regen.disabled){showFeedback("تولید مجدد در حال انجام است؛ چند لحظه صبر کنید.");return}
      regen.disabled=true;regen.textContent="در حال تولید مجدد…";showFeedback("تولید مجدد آغاز شد؛ پس از تکمیل کنترل‌ها دکمه انتشار روی همین کارت می‌آید.");
      withTimeout(api("/api/drafts/run","POST",{action:"complete_short_draft",article_id:a.id})).then(function(){setNotice("تولید مجدد در گردش کار آغاز شد.");showFeedback("تولید مجدد در گردش کار آغاز شد.");load()}).catch(function(e){actionError(e,regen,"تولید مجدد")});
     });
     actions.appendChild(regen);
    }
    if(canEdit&&!terminal&&!isBelowMinimum(a)&&articleWordCount(a)>=minimumWords(a)){
     actions.appendChild(regenerateFeedbackControl({articleId:a.id,productionFormat:a.production_format,showFeedback:showFeedback,setNotice:setNotice,load:load,withTimeout:withTimeout,actionError:actionError,successMessage:"تنظیم دوباره مطلب آغاز شد."}));
    }
    if(a.status==="archived"&&(has(["admin","media_manager","chief_editor","desk_editor"])||(S.user.departmentDeskIds||[]).includes(a.desk_id))){
     var restore=h("button",{class:"btn workflow-primary-action draft-restore-action",type:"button"},["بازگرداندن به گردش کار"]);
     restore.addEventListener("click",function(){
      if(restore.disabled){showFeedback("بازگرداندن در حال انجام است؛ چند لحظه صبر کنید.");return}
      restore.disabled=true;restore.textContent="در حال بازگرداندن…";showFeedback("در حال بازگرداندن خبر بایگانی‌شده به گردش کار…");
      withTimeout(api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"editing",change_note:"بازگرداندن خبر بایگانی‌شده به گردش کار از فهرست خبرها"})).then(function(){
       setNotice("خبر به گردش کار برگشت؛ تأییدهای قبلی باطل شدند و پس از تکمیل کنترل‌ها دکمه انتشار روی کارت می‌آید.");
       showFeedback("خبر به گردش کار برگشت.");
       load();
      }).catch(function(e){actionError(e,restore,"بازگرداندن به گردش کار")});
     });
     actions.appendChild(restore);
    }
    if(w&&w.status==="in_progress"&&w.radar_item_id&&Date.now()-serverTimeMs(w.updated_at)>=LIVE_STALE_MS){
     var resume=h("button",{class:"btn workflow-primary-action draft-resume-action",type:"button"},["ادامه پردازش"]);
     resume.addEventListener("click",function(){
      if(resume.disabled){showFeedback("ادامه پردازش در حال انجام است؛ چند لحظه صبر کنید.");return}
      resume.disabled=true;resume.textContent="در حال ادامه پردازش…";showFeedback("ادامه پردازش آغاز شد؛ پیشرفت آن در همین کارت دیده می‌شود.");
      withTimeout(api("/api/drafts/run","POST",{action:"resume_stalled",radar_item_id:w.radar_item_id,workflow_id:w.id,retry_of:true})).then(function(){setNotice("ادامه پردازش آغاز شد.");showFeedback("ادامه پردازش آغاز شد.");load()}).catch(function(e){actionError(e,resume,"ادامه پردازش")});
     });
     actions.appendChild(resume);
    }
    if(["published","corrected"].includes(a.status)&&a.slug)actions.appendChild(h("a",{class:"btn ghost draft-published-link",href:"https://faslesevom.ir/news/"+a.slug,target:"_blank",rel:"noopener"},["مشاهده خبر منتشرشده"]));
    if(["published","corrected"].includes(a.status)&&Number(a.telegram_sent_count||0)>0&&has(["admin","chief_editor"])){
     var tgDelete=h("button",{class:"btn danger telegram-delete-action",type:"button"},["حذف از تلگرام"]);
     tgDelete.addEventListener("click",function(){
      if(tgDelete.disabled)return;tgDelete.disabled=true;tgDelete.textContent="در حال حذف از تلگرام…";showFeedback("حذف پست خبر از تلگرام در حال انجام است…");
      withTimeout(api("/api/articles/"+encodeURIComponent(a.id)+"/telegram-delete","POST",{})).then(function(result){
       setNotice(result.message||"پست خبر از تلگرام حذف شد.");showFeedback(result.message||"پست خبر از تلگرام حذف شد.");load();
      }).catch(function(e){actionError(e,tgDelete,"حذف از تلگرام");tgDelete.disabled=false;tgDelete.textContent="حذف از تلگرام"});
     });
     actions.appendChild(tgDelete);
    }
    if(["published","corrected"].includes(a.status)&&Number(a.telegram_deleted_count||0)>0&&Number(a.telegram_sent_count||0)===0)actions.appendChild(h("span",{class:"mut telegram-deleted-note"},["پست تلگرام حذف شده است"]));
    var canEditPublished=["published","corrected"].includes(a.status)&&(has(["admin","chief_editor"])||(S.user.departmentDeskIds||[]).includes(a.desk_id));
    if(canEditPublished){
     actions.appendChild(h("button",{class:"btn ghost published-edit-action",type:"button",onclick:function(){mem("editorFocusImage",null);openPage("articles","edit",a.id)}},["ویرایش خبر"]));
     actions.appendChild(h("button",{class:"btn ghost published-image-action",type:"button",onclick:function(){mem("editorFocusImage","1");openPage("articles","edit",a.id)}},["تغییر عکس"]));
     actions.appendChild(convertFormatControl({articleId:a.id,productionFormat:a.production_format,showFeedback:showFeedback,setNotice:setNotice,load:load,withTimeout:withTimeout}));
    }else if(canEdit&&!terminal)actions.appendChild(h("button",{class:"btn ghost",type:"button",onclick:function(){mem("returnWorkflowMode",w?"automatic":null);openPage("articles","edit",a.id)}},[a.manual_draft?"ادامه پیش‌نویس و افزودن عکس، ویدیو یا فایل":"ویرایش خبر"]));
    if(canEdit&&!canEditPublished&&a.content_type!=="article"&&a.status!=="archived")actions.appendChild(convertFormatControl({articleId:a.id,productionFormat:a.production_format,showFeedback:showFeedback,setNotice:setNotice,load:load,withTimeout:withTimeout}));
    if(canEdit&&w&&w.status==="image_blocked"){
     var imageRetry=h("button",{class:"btn ghost image-retry-action",type:"button"},["تلاش دوباره برای پیوست تصویر"]);
     imageRetry.addEventListener("click",function(){
      if(imageRetry.disabled){showFeedback("پیوست تصویر در حال انجام است؛ چند لحظه صبر کنید.");return}
      imageRetry.disabled=true;imageRetry.textContent="در حال پیوست تصویر…";showFeedback("زنجیره پیوست تصویر آغاز شد؛ حداکثر تا چرخه بعدی وضعیت خبر به‌روز می‌شود.");
      withTimeout(api("/api/drafts/run","POST",{action:"attach_image",article_id:a.id})).then(function(){setNotice("زنجیره پیوست تصویر آغاز شد.");showFeedback("زنجیره پیوست تصویر آغاز شد.");load()}).catch(function(e){actionError(e,imageRetry,"تلاش دوباره برای پیوست تصویر")});
     });
     actions.appendChild(imageRetry);
    }
    if(!terminal&&!a.manual_draft&&canRejectFinal(a.desk_id))actions.appendChild(rejectSubjectButton({article_id:a.id,queue_id:q?q.id:null,workflow_id:w?w.id:null},function(){card.remove();load()},showFeedback));
    if(canDelete)actions.appendChild(h("button",{class:"btn danger draft-delete-action item-delete-action",type:"button",onclick:function(event){deleteArticles([a.id],[event.currentTarget])}},["حذف"]));
    if(actions.children.length)card.appendChild(actions);
    var draftAttach=attachmentControlsFor({article_id:a.id,desk_id:a.desk_id,author_id:a.author_id,status:a.status},function(){load()},showFeedback);if(draftAttach)card.appendChild(draftAttach);
    card.appendChild(feedback);
    list.appendChild(card);
   });
  }).catch(fail)
 }
 box.appendChild(list);box.appendChild(pager);load();
}
function articleEditorView(box,id){
 var kicker=inp("text","روتیتر (اختیاری)"),title=inp("text","عنوان خبر"),lead=h("textarea",{rows:"3",placeholder:"لید خبر"}),body=h("textarea",{rows:"12",placeholder:"متن کامل خبر"}),authorName=inp("text","نام نویسنده (اختیاری)"),authorTitle=inp("text","سمت نویسنده (اختیاری)"),seoTitle=inp("text","عنوان سئو (اختیاری)"),metaDescription=h("textarea",{rows:"2",placeholder:"توضیحات متا"}),referencesText=h("textarea",{rows:"5",placeholder:"منابع و مستندات (اختیاری)؛ هر منبع در یک بند، مانند: خبرگزاری ایلنا؛ https://www.ilna.ir/…"}),desk=deskSel("انتخاب بخش خبری",false,true),image=inp("file",""),video=inp("file",""),videoCaption=inp("text","توضیح ویدیو (اختیاری)");image.setAttribute("accept","image/jpeg,image/png,image/webp,image/gif,image/avif");video.setAttribute("accept","video/*,video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm");
 var formatField=productionFormatField("news");
 var originalText={kicker:"",title:"",lead:"",body:"",author_name:"",author_title:"",references_text:"",seo_title:"",meta_description:"",desk_id:"",production_format:"news"},deptIds=S.user.departmentDeskIds||[],deptOnly=deptIds.length>0&&!has(["admin","media_manager","chief_editor","desk_editor"]);
 if(deptOnly){desk.textContent="";desk.appendChild(h("option",{value:""},["انتخاب دپارتمان"]));S.desks.filter(function(d){return deptIds.includes(d.id)&&d.is_active}).forEach(function(d){desk.appendChild(h("option",{value:d.id},[d.title]))});if(deptIds.length===1)desk.value=deptIds[0]}
 var deptApproveBtn=h("button",{class:"btn ghost",type:"button"},["تأیید تحریریه دبیر دپارتمان"]),deptApprovalNote=h("p",{class:"mut"}),queueLinkBtn=h("button",{class:"btn ghost",type:"button"},["رفتن به صف مربوط"]),submit=h("button",{class:"btn",type:"submit"},[id?"ذخیره ویرایش":"ثبت خبر در گردش کار"]),publishBtn=h("button",{class:"btn article-publish-primary",type:"button"},["انتشار خبر"]),imageStatus=h("p",{class:"article-image-status mut"},["وضعیت تصویر پس از دریافت پرونده نمایش داده می‌شود."]),imagePreviewWrap=h("div",{class:"article-image-preview"},[]),legalStageBox=h("div",{class:"article-legal-stage","aria-live":"polite"},[]),publishHint=h("p",{class:"article-publish-hint","aria-live":"polite"},["ابتدا وضعیت متن، تصویر و مجوزهای انتشار بررسی می‌شود."]),articleDates=h("p",{class:"meta article-dates"},[]),imagePanel=h("section",{class:"article-image-panel","aria-label":"پیش‌نمایش و وضعیت تصویر خبر"},[imageStatus,imagePreviewWrap]),videoStatus=h("p",{"class":"article-image-status mut","aria-live":"polite"},["ویدیویی برای این خبر ثبت نشده است؛ از گوشی ویدیو انتخاب کنید تا همراه خبر منتشر و پخش شود."]),videoPreviewWrap=h("div",{"class":"article-image-preview"},[]),videoRemoveBtn=h("button",{"class":"btn ghost","type":"button"},["حذف ویدیوی خبر"]),videoPanel=h("section",{"class":"article-image-panel","aria-label":"ویدیوی خبر"},[videoStatus,videoPreviewWrap,videoRemoveBtn]),attachment=inp("file",""),attachmentStatus=h("p",{"class":"mut","aria-live":"polite"},["فایل پیوستی برای این مطلب ثبت نشده است."]),attachmentList=h("div",{}),draftSaveBtn=h("button",{"class":"btn ghost draft-save-action",type:"button"},["ذخیره پیش‌نویس"]),deletePublishedBtn=h("button",{"class":"btn danger published-delete-action",type:"button"},["حذف خبر منتشرشده"]),form=h("form",{class:"card article-editor-form"},[h("strong",{},[id?"ویرایش خبر":"ثبت دستی خبر"]),h("p",{class:"mut"},["قالب یکپارچه فصل سوم: تیتر دقیق و روشن؛ لید کوتاه با اصل خبر و منبع؛ شرح رویداد و زمینه در چند بند؛ توضیح اثر خبر بر مردم و ذی‌نفعان؛ تحلیل حقوقی مستند و محتاطانه در دل همان متن یکپارچه و بدون برچسب یا بخش جدا؛ تفکیک واقعیت از ادعا و مسئولیت؛ و پایان‌بندی با پرسش مشخص. متن پیوسته و بندبندی طبیعی باشد؛ از فهرست و میان‌تیترهای متعدد پرهیز کنید. هیچ عدد، نقل‌قول یا استناد قانونی بدون منبع اضافه نشود."]),articleDates,field("روتیتر",kicker),field("عنوان",title),field("لید",lead),field("نام نویسنده (اختیاری)",authorName),field("سمت نویسنده (اختیاری)",authorTitle),bodyField("متن کامل",body),field("منابع و مستندات (اختیاری)",referencesText),field("عنوان سئو",seoTitle),field("توضیحات متا",metaDescription),field("بخش خبری",desk),id?null:formatField.node,photoOutside([imageAttachField(image),imagePanel]),mediaSection([videoAttachField(video),field("توضیح ویدیو",videoCaption),videoPanel,h("p",{"class":"mut"},["فایل پیوست تا ۲۵ مگابایت؛ پس از انتشار در «منابع و مستندات»"]),field("انتخاب فایل پیوست",attachment),attachmentStatus,attachmentList]),draftSaveBtn,submit,deletePublishedBtn,deptApprovalNote,deptApproveBtn,queueLinkBtn,legalStageBox,publishBtn,publishHint]);
 publishBtn.hidden=!id;publishBtn.disabled=true;deletePublishedBtn.hidden=true;deptApproveBtn.hidden=true;deptApprovalNote.hidden=true;queueLinkBtn.hidden=true;
 var saveDraftMode=false;
 draftSaveBtn.addEventListener("click",function(){saveDraftMode=true;draftSaveBtn.disabled=true;draftSaveBtn.textContent="در حال ذخیره پیش‌نویس…";if(form.requestSubmit)form.requestSubmit();else form.dispatchEvent(new Event("submit",{cancelable:true}))});
 function loadAttachments(){if(!id){attachmentStatus.textContent="نخست «ذخیره پیش‌نویس» را بزنید؛ بعد از ذخیره، فایل پیوست همین‌جا اضافه می‌شود.";return}api("/api/articles/"+encodeURIComponent(id)+"/attachments").then(function(d){attachmentList.textContent="";var rows=d.attachments||[];attachmentStatus.textContent=rows.length?fa(rows.length)+" فایل پیوست ثبت شده است.":"فایل پیوستی برای این مطلب ثبت نشده است.";rows.forEach(function(att){var row=h("div",{class:"row"},[h("a",{href:att.download_url,target:"_blank",rel:"noopener"},[att.file_name+" ("+fa((att.byte_size/1048576).toFixed(2))+" مگابایت)"])]);var del=h("button",{class:"btn danger",type:"button"},["حذف فایل"]);del.addEventListener("click",function(){del.disabled=true;del.textContent="در حال حذف…";api("/api/articles/"+encodeURIComponent(id)+"/attachments/"+encodeURIComponent(att.id),"DELETE").then(function(){toast("فایل پیوست حذف شد.");loadAttachments()}).catch(function(e){fail(e);del.disabled=false;del.textContent="حذف فایل"})});row.appendChild(del);attachmentList.appendChild(row)})}).catch(function(){attachmentStatus.textContent="فهرست فایل‌های پیوست دریافت نشد؛ صفحه را بازخوانی کنید."})}
 loadAttachments();
 var readinessReady=false;
 function editorDirty(){return !!(id&&(kicker.value!==originalText.kicker||title.value!==originalText.title||lead.value!==originalText.lead||body.value!==originalText.body||authorName.value!==originalText.author_name||authorTitle.value!==originalText.author_title||referencesText.value!==originalText.references_text||seoTitle.value!==originalText.seo_title||metaDescription.value!==originalText.meta_description||desk.value!==originalText.desk_id||formatField.value()!==originalText.production_format||(image.files&&image.files[0])||(video.files&&video.files[0])))}
 function applyDirtyGate(){if(!id)return;deptApproveBtn.disabled=editorDirty();if(currentArticle&&["published","corrected"].includes(currentArticle.status)){publishBtn.hidden=true;publishHint.textContent=editorDirty()?"تغییرات ذخیره نشده است؛ با «ذخیره ویرایش خبر منتشرشده» همان لحظه روی سایت اعمال می‌شود.":"خبر منتشرشده است و ویرایش آن بدون صف تأیید دوباره روی سایت اعمال می‌شود.";return}if(editorDirty()){publishBtn.disabled=true;publishHint.textContent="متن یا اطلاعات خبر تغییر کرده است؛ انتشار تا ذخیره ویرایش و راستی‌آزمایی دوباره غیرفعال است. ابتدا «ذخیره ویرایش» را بزنید تا کنترل‌ها روی نسخه تازه اجرا شوند."}else if(readinessReady){publishBtn.disabled=false;publishHint.textContent="همه کنترل‌ها موفق است. با کلیک روی «انتشار خبر» منتشر می‌شود."}}
 [kicker,title,lead,body,authorName,authorTitle,referencesText,seoTitle,metaDescription,desk,formatField.select,image,video].forEach(function(el){el.addEventListener("input",applyDirtyGate);el.addEventListener("change",applyDirtyGate)});
 queueLinkBtn.addEventListener("click",function(){var target=queueLinkBtn.dataset.target;if(target)openPage(target,"view")});
 var videoImport=videoImportField(function(){return id},function(){return videoCaption.value},function(msg){videoStatus.textContent=msg});videoPanel.parentNode.insertBefore(videoImport.node,videoPanel.nextSibling);
 videoRemoveBtn.hidden=true;
 function showVideoPreview(src,label){videoPreviewWrap.textContent="";if(src){var embed=parseEmbedLink(src);if(embed&&embed.embedUrl===src){videoPreviewWrap.appendChild(h("iframe",{src:embed.embedUrl,title:"ویدیوی خبر",loading:"lazy",allow:"autoplay; encrypted-media; picture-in-picture",allowfullscreen:"",referrerpolicy:"no-referrer",style:"display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:10px;background:#000"}))}else{var v=h("video",{src:src,controls:"",playsinline:"",preload:"metadata",style:"display:block;max-width:100%;max-height:280px;border-radius:10px;background:#000"});videoPreviewWrap.appendChild(v)}}if(label)videoStatus.textContent=label}
 video.addEventListener("change",function(){var file=video.files&&video.files[0];if(!file){videoStatus.textContent="ویدیویی انتخاب نشده است.";return}var err=videoFileError(file);if(err){videoStatus.textContent=err;toast(err,true);return}showVideoPreview(URL.createObjectURL(file),"ویدیو انتخاب شد: "+file.name+" ("+fa((file.size/1048576).toFixed(1))+" مگابایت). با ذخیره خبر بارگذاری و همراه آن منتشر می‌شود.")});
 videoRemoveBtn.addEventListener("click",function(){if(!id)return;videoRemoveBtn.disabled=true;videoStatus.textContent="در حال حذف ویدیو…";api("/api/articles/"+encodeURIComponent(id)+"/video","DELETE").then(function(d){showVideoPreview("","ویدیوی خبر حذف شد.");videoRemoveBtn.hidden=true;if(currentArticle)currentArticle.video_url=null;toast(d.message||"ویدیوی خبر حذف شد.")}).catch(function(e){videoStatus.textContent=e.message||"حذف ویدیو انجام نشد.";fail(e)}).finally(function(){videoRemoveBtn.disabled=false})});
 deptApproveBtn.addEventListener("click",function(){if(!id||editorDirty())return;deptApproveBtn.disabled=true;api("/api/articles/"+encodeURIComponent(id)+"/editorial-approval","POST",{}).then(function(){toast("تأیید تحریریه دبیر دپارتمان ثبت شد؛ وضعیت انتشار دوباره بررسی می‌شود.");openPage("articles","edit",id)}).catch(function(e){fail(e);deptApproveBtn.disabled=false})});
 if(id){
  submit.disabled=true;
  var generationStatus=h("p",{class:"mut"}),imagePreview=null,currentArticle=null,imageAttachAttempted=false;
  form.insertBefore(generationStatus,form.children[1]||null);
  var convertWrap=h("div",{class:"convert-format-editor"},[]);
  form.insertBefore(convertWrap,form.children[2]||null);
  function fillArticle(a){
   currentArticle=a;
   articleDates.textContent=articleDateMeta(a).join(" · ");
   kicker.value=a.kicker||"";title.value=a.title||"";lead.value=a.lead||"";body.value=articleBodyPlainText(a.body||"");
   authorName.value=(a.stored_author_name!==undefined?a.stored_author_name:a.author_name)||"";authorTitle.value=a.author_title||"";referencesText.value=a.references_text||"";seoTitle.value=a.seo_title||"";metaDescription.value=a.meta_description||"";desk.value=a.content_type==="article"?"__articles__":(a.desk_id||"");formatField.select.value=a.production_format==="analytical_report"?"analytical_report":"news";
   originalText={kicker:kicker.value,title:title.value,lead:lead.value,body:body.value,author_name:authorName.value,author_title:authorTitle.value,references_text:referencesText.value,seo_title:seoTitle.value,meta_description:metaDescription.value,desk_id:desk.value,production_format:formatField.value()};try{image.value=""}catch(e){}readinessReady=false;deptApproveBtn.hidden=true;deptApprovalNote.hidden=true;queueLinkBtn.hidden=true;
   if(imagePreview&&imagePreview.parentNode)imagePreview.parentNode.removeChild(imagePreview);
   imagePreview=null;
   imagePreviewWrap.textContent="";
   var manualImage=!!(a.image_url&&/\/media\//.test(a.image_url));var imageReady=!!a.image_url;
   if(a.image_url){imagePreview=h("img",{src:imgSrc(a.image_url),alt:a.image_alt||"پیش‌نمایش تصویر خبر",loading:"lazy",style:"display:block;max-width:100%;max-height:240px;object-fit:contain;border-radius:10px"});imagePreviewWrap.appendChild(imagePreview)}
   else imagePreviewWrap.appendChild(h("p",{class:"mut"},["پیش‌نمایش در دسترس نیست؛ تصویر معتبر هنوز به پرونده پیوست نشده است."]));
   imageStatus.textContent=manualImage?"عکس پیوست‌شده توسط دبیر پذیرفته شده است و جلد خبر خواهد بود.":imageReady?"تصویر معتبر پیوست شده است؛ نشانی منبع و مجوز آن ثبت شده‌اند.":a.image_url?"تصویر پیوست شده است.":"تصویر پیوست نشده است؛ عکس مناسب را دستی پیوست کنید یا بگذارید سامانه تصویر مرتبط بیابد.";
   try{video.value=""}catch(e){}
   if(a.video_url){showVideoPreview(imgSrc(a.video_url),"ویدیوی خبر ثبت شده است و همراه خبر در صفحه عمومی پخش می‌شود؛ برای جایگزینی، ویدیوی تازه انتخاب و ذخیره کنید.");videoRemoveBtn.hidden=false;if(a.video_caption)videoCaption.value=a.video_caption}
   else{showVideoPreview("","ویدیویی برای این خبر ثبت نشده است؛ از گوشی ویدیو انتخاب کنید تا همراه خبر منتشر و پخش شود.");videoRemoveBtn.hidden=true}
   videoImport.refresh();
   if(a.manual_draft){generationStatus.textContent="پیش‌نویس شما باز شد؛ هنوز منتشر نشده است و می‌توانید بعداً عکس، ویدیو یا فایل پیوست به آن اضافه کنید."}
   else if(articleLegalIncomplete(a,{input_json:JSON.stringify({stop_code:a.workflow_stop_code||"",stop_reason:a.workflow_stop_reason||""})},null)){generationStatus.textContent="این پرونده برای تکمیل نگاه حقوقی متوقف شده است؛ اقدام اصلاحی در بخش کنترل انتشار قرار دارد."}
   else if(isBelowMinimum(a)){generationStatus.textContent=belowMinimumText(a)+incompleteReasonText(a,null,null)+" متن را همین‌جا دستی تکمیل کنید یا تولید مجدد را بزنید؛ پس از تکمیل همه کنترل‌ها دکمه انتشار فعال می‌شود. ";var regenBtn=h("button",{class:"btn ghost regenerate-incomplete-action",type:"button"},["تولید مجدد"]);regenBtn.addEventListener("click",function(){regenBtn.disabled=true;regenBtn.textContent="در حال تولید مجدد…";api("/api/drafts/run","POST",{action:"complete_short_draft",article_id:a.id}).then(function(){toast("تولید مجدد در گردش کار آغاز شد.");pollDraft(0)}).catch(function(e){fail(e);regenBtn.disabled=false;regenBtn.textContent="تولید مجدد"})});generationStatus.appendChild(regenBtn)}
   var isPublished=["published","corrected"].includes(a.status);
   convertWrap.textContent="";
   if(a.content_type!=="article"&&a.status!=="archived"){
    convertWrap.appendChild(convertFormatControl({articleId:a.id,productionFormat:a.production_format,showFeedback:function(m,bad){toast(m,bad)},setNotice:function(m){toast(m)},load:function(){openPage("articles","edit",a.id)},withTimeout:function(promise){return Promise.race([promise,new Promise(function(_,rejectPromise){setTimeout(function(){rejectPromise(new Error("timeout"))},30000)})])}}));
   }else if(a.content_type==="article"){
    convertWrap.appendChild(formatField.node);
   }
   deletePublishedBtn.hidden=!canDeleteArticleItem(a);deletePublishedBtn.textContent=isPublished?"حذف خبر منتشرشده":"حذف";
   deletePublishedBtn.onclick=function(){if(deletePublishedBtn.dataset.armed!=="1"){deletePublishedBtn.dataset.armed="1";deletePublishedBtn.textContent="برای حذف قطعی از سایت دوباره بزنید";publishHint.textContent="خبر از سایت، خانه، نقشه سایت و لینک کوتاه حذف و برای سابقه مالی بایگانی می‌شود. برای تأیید دوباره بزنید.";setTimeout(function(){delete deletePublishedBtn.dataset.armed;deletePublishedBtn.textContent="حذف خبر منتشرشده"},8000);return}deletePublishedBtn.disabled=true;deletePublishedBtn.textContent="در حال حذف…";api("/api/articles/"+encodeURIComponent(a.id),"DELETE",{}).then(function(){toast(isPublished?"خبر منتشرشده از سایت حذف و بایگانی شد.":"حذف شد.");openPage("articles","list")}).catch(function(e){fail(e);deletePublishedBtn.disabled=false;deletePublishedBtn.textContent="حذف خبر منتشرشده"})};
   if(isPublished){
    submit.textContent="ذخیره ویرایش خبر منتشرشده";
    generationStatus.textContent="این خبر منتشر شده است؛ ویرایش متن، دپارتمان، سئو و عکس پس از ذخیره همان لحظه روی سایت اعمال می‌شود و نشانی و تاریخ انتشار نخست ثابت می‌ماند.";
    publishBtn.hidden=true;deptApproveBtn.hidden=true;deptApprovalNote.hidden=true;queueLinkBtn.hidden=true;draftSaveBtn.hidden=true;
    publishHint.textContent="خبر در تمام مدت ویرایش منتشرشده می‌ماند و به صف تأیید دوباره نمی‌رود.";
    if(mem("editorFocusImage")){mem("editorFocusImage",null);setTimeout(function(){var sec=image.closest?image.closest("details.media-compact"):null;if(sec){sec.open=true;sec.scrollIntoView({behavior:"smooth",block:"center"})}else image.scrollIntoView({behavior:"smooth",block:"center"})},300)}
   }
   var publishRole=!isPublished&&canFinalPublish(a),stageReady=["editing","approved"].includes(a.status),managerWait=(a.editorial_classification==="manager_review"||a.editorial_status==="manager_review")&&!a.manager_approved_by,hardBlock=["blocked","image_blocked"].includes(a.workflow_status||a.workflowStatus||a.workflow_status_code);
   var legalIncomplete=!isPublished&&articleLegalIncomplete(a,{input_json:JSON.stringify({stop_code:a.workflow_stop_code||"",stop_reason:a.workflow_stop_reason||""})},null);
   legalStageBox.textContent="";
   if(legalIncomplete){legalStageBox.appendChild(h("p",{class:"workflow-stop-reason"},["مرحله فعلی: تکمیل نگاه حقوقی. انتشار تا افزودن حق مشخص، نام کامل قانون حاکم، نهاد مسئول و مسیر عملی شهروند بسته است. گام بعد: ادامه پردازش و تکمیل نگاه حقوقی."]));legalStageBox.appendChild(legalContinueButton(a.id,function(m,bad){publishHint.textContent=m},function(){pollDraft(0)}))}
   publishBtn.hidden=!id||!publishRole||legalIncomplete||a.publish_ready===false;
   publishBtn.disabled=true;
   publishBtn.textContent="تأیید نهایی و انتشار";
   if(!publishRole)publishHint.textContent="در انتظار تأیید نهایی مدیر ارشد";
   else if(managerWait)publishHint.textContent="توقف: این خبر در انتظار تأیید مدیر یا سردبیر است. راه‌حل: مدیر یا سردبیر باید ابتدا تصمیم خود را در صف بررسی ثبت کند.";
   else if(hardBlock)publishHint.textContent="توقف: "+(a.workflow_stop_reason||a.image_error||a.editorial_reason||"پرونده با مانع تحریریه یا تصویر متوقف شده است.")+" راه‌حل: مانع اعلام‌شده را رفع کنید؛ اگر مربوط به تصویر است، تصویر مرتبط با منبع و مجوز معتبر پیوست کنید.";
   else if(!imageReady&&String(a.body||"").trim())publishHint.textContent="توقف: تصویر معتبر در پرونده وجود ندارد. راه‌حل: اجازه دهید پیوست خودکار کامل شود یا فایل تصویری دارای حق استفاده را انتخاب و با «ذخیره ویرایش» بارگذاری کنید.";
   else if(!stageReady)publishHint.textContent="توقف: پرونده هنوز در مرحله مجاز انتشار نیست. راه‌حل: ابتدا مراحل تحریریه و بازبینی لازم را تکمیل کنید.";
   else publishHint.textContent="در حال بررسی نهایی متن، تصویر، مجوزها و وضعیت تحریریه…";
   if(managerWait){generationStatus.textContent="این خبر نیازمند تأیید مدیر یا سردبیر است و در صف تصمیم مدیریتی قرار می‌گیرد.";queueLinkBtn.hidden=false;queueLinkBtn.dataset.target="editorialreview";queueLinkBtn.textContent="رفتن به صف مدیر"}
   else if(hardBlock)generationStatus.textContent="انتشار متوقف است: "+(a.workflow_stop_reason||a.image_error||a.editorial_reason||"مانع ثبت‌شده در گردش خبر باید رفع شود.");
   if(isPublished)return;
   api("/api/articles/"+encodeURIComponent(a.id)+"/readiness").then(function(result){
    var state=result.readiness||{},reason=state.reason||"کنترل نهایی انتشار هنوز تکمیل نشده است.",next=state.next_action||"مانع اعلام‌شده را رفع کنید و دوباره وضعیت را بررسی کنید.";
    var ea=state.editorial_approval||{};
    if(ea.approved_by){deptApprovalNote.hidden=false;deptApprovalNote.textContent="تأیید تحریریه دبیر دپارتمان ثبت شده است"+(/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(String(ea.approved_by))?"":" توسط "+ea.approved_by)+(ea.approved_at?" · "+fdateTime(ea.approved_at):"");deptApproveBtn.hidden=true}
    else if(ea.eligible&&!state.ready){deptApproveBtn.hidden=false;deptApproveBtn.disabled=editorDirty();deptApprovalNote.hidden=false;deptApprovalNote.textContent="برای خبر عادی دارای منبع معتبر، تأیید تحریریه دبیر دپارتمان می‌تواند جایگزین راستی‌آزمایی ماشینی ناتمام شود؛ ادعاهای متناقض یا ردشده (contradicted) همچنان مانع قطعی انتشارند."}
    if(state.status==="waiting_manager"){queueLinkBtn.hidden=false;queueLinkBtn.dataset.target="editorialreview";queueLinkBtn.textContent="رفتن به صف مدیر"}
    else if(!state.ready&&/ادعا|راستی/.test(reason)){queueLinkBtn.hidden=false;queueLinkBtn.dataset.target="factcheck";queueLinkBtn.textContent="رفتن به صف راستی‌آزمایی"}
    if(state.status==="waiting_manager"){publishBtn.disabled=true;publishHint.textContent="توقف: "+reason+" راه‌حل: "+next+"؛ پس از ثبت تصمیم مدیر یا سردبیر، دوباره بررسی کنید."}
    else if(state.status==="image_blocked"){publishBtn.disabled=true;publishHint.textContent="توقف تصویر: "+reason+" راه‌حل: "+next+"؛ تصویر مرتبط با منبع و مجوز معتبر باید پیوست شود."}
    else if(state.status==="blocked"){publishBtn.disabled=true;publishHint.textContent="توقف تحریریه: "+reason+" راه‌حل: "+next}
    else if(!state.ready){publishBtn.hidden=true;publishBtn.disabled=true;publishHint.textContent="مرحله فعلی: "+(/نگاه حقوقی/.test(reason)?"تکمیل نگاه حقوقی":"تکمیل کنترل‌های انتشار")+". "+reason+" گام بعد: "+next}
    else if(!publishRole){publishBtn.hidden=true;publishBtn.disabled=true;publishHint.textContent="در انتظار تأیید نهایی مدیر ارشد"}
    else if(!String(a.body||"").trim()||!String(a.lead||"").trim()){publishBtn.disabled=true;publishHint.textContent="توقف: عنوان، لید یا متن خبر کامل نیست. راه‌حل: فیلدهای ناقص را تکمیل و ذخیره کنید."}
    else{readinessReady=true;publishBtn.disabled=false;publishHint.textContent="همه کنترل‌ها موفق است. با کلیک روی «انتشار خبر» منتشر می‌شود.";applyDirtyGate()}
   }).catch(function(){
    publishBtn.disabled=true;
    publishHint.textContent="وضعیت انتشار قابل بررسی نیست؛ برای جلوگیری از انتشار بدون کنترل، دکمه غیرفعال ماند. راه‌حل: اتصال را بررسی و صفحه را بازخوانی کنید.";
   });
  }
  function allowManual(message,a){
   if(a)fillArticle(a);
   generationStatus.textContent=message+" می‌توانید متن را دستی وارد کنید یا دوباره تلاش کنید.";
   var hasBody=!!String(a&&a.body||"").trim(),hasImage=!!(a&&a.image_url);
   var canRetryImage=hasBody&&!hasImage,canRetryDraft=!a||a.workflow_status!=="waiting_user"||a.workflow_stop_code==="MANUAL_SUBJECT_PRODUCTION_FAILED";
   if(canRetryImage||canRetryDraft){
    var retry=h("button",{class:"btn ghost",type:"button"},[canRetryImage?"تلاش دوباره برای پیوست تصویر":"تلاش دوباره برای تولید متن"]);
    retry.addEventListener("click",function(){if(canRetryImage){imageAttachAttempted=false;startImageAttach(currentArticle)}else startDraft(currentArticle,true)});
    generationStatus.appendChild(document.createTextNode(" "));
    generationStatus.appendChild(retry);
   }else{generationStatus.appendChild(document.createTextNode(" برای ادامه، متن را دستی تکمیل کنید یا از مدیر تحریریه بخواهید وضعیت پرونده را بررسی کند."));}
   submit.disabled=false;
  }
  function pollDraft(attempt){
   api("/api/articles/"+encodeURIComponent(id)).then(function(latest){
    var a=latest.article||{};
    if(String(a.body||"").trim()&&a.image_url){
     if(body.value.trim()&&body.value.trim()!==articleBodyPlainText(a.body||"")){generationStatus.textContent="متن تولیدشده در پرونده ذخیره شد؛ چون در ویرایشگر متن دستی نوشته‌اید، روی آن بازنویسی نشد. برای دیدن متن تولیدشده صفحه را بازخوانی کنید.";submit.disabled=false;return}
     fillArticle(a);
     generationStatus.textContent="متن کامل خبر تولید و در همین پرونده ذخیره شد؛ اکنون می‌توانید آن را ویرایش کنید.";
     submit.disabled=false;
     toast("متن خبر آماده و در ویرایشگر بارگذاری شد.");
     return;
    }
    if(attempt>=24){
     if(String(a.body||"").trim()&&!a.image_url){
      if(!imageAttachAttempted){startImageAttach(a);return}
      allowManual("متن خبر ذخیره شده، اما تصویر دارای منشأ و مجوز هنوز پیوست نشده است.",a);return;
     }
     api("/api/publication-workflows?mode=automatic").then(function(data){
      var flow=(data.workflows||[]).find(function(w){return w.article_id===id});
      var reason="";
      try{reason=JSON.parse(flow&&flow.input_json||"{}").stop_reason||""}catch(_){}
      allowManual("تولید متن در مهلت انتظار تکمیل نشد."+ (reason?" علت ثبت‌شده: "+reason:""),a);
     }).catch(function(){allowManual("تولید متن در مهلت انتظار تکمیل نشد.",a)});
     return;
    }
    generationStatus.textContent=String(a.body||"").trim()?"متن خبر ذخیره شده؛ تصویر مرتبط و مجوز آن در حال پیوست است ("+fa(attempt+1)+"/۲۴).":"متن خبر در حال تولید است؛ ویرایشگر باز است و می‌توانید هم‌زمان متن را دستی تکمیل کنید ("+fa(attempt+1)+"/۲۴).";
    setTimeout(function(){pollDraft(attempt+1)},5000);
   }).catch(function(error){allowManual("دریافت نتیجه تولید متن ناموفق بود: "+(error.message||"خطای ارتباط"),currentArticle)});
  }
  function startImageAttach(a){
   if(!a||!String(a.body||"").trim()){allowManual("برای پیوست تصویر، ابتدا باید متن خبر ذخیره شده باشد.",a);return}
   imageAttachAttempted=true;
   generationStatus.textContent="متن خبر آماده است؛ سامانه در حال یافتن و پیوست تصویر دارای مجوز است.";
   api("/api/drafts/run","POST",{action:"attach_image",article_id:id}).then(function(result){
    if(result.queued||result.imageAttached){pollDraft(0);return}
    allowManual(result.error||"تصویر مرتبط و دارای مجوز پیدا نشد؛ امکان تلاش دوباره وجود دارد.",a);
   }).catch(function(error){allowManual("پیوست خودکار تصویر ناموفق بود: "+(error.message||"خطای نامشخص"),a)});
  }
  function startDraft(a,retryRequested){
   if(!a||!a.story_idea_id){allowManual("این پرونده به سوژه تحریریه متصل نیست.",a);return}
   if(["published","corrected","archived"].includes(a.status)){allowManual("این پرونده نهایی شده و تولید مجدد متن برای آن مجاز نیست.",a);return}
   // سوژه دستی از لحظه تأیید سمت سرور تولید می‌شود؛ اگر هنوز شناسه رادار
   // در گردش ثبت نشده، فقط وضعیت همان پرونده را پایش می‌کنیم و تولید موازی نمی‌سازیم.
   if(a.workflow_status==="waiting_user"&&a.workflow_stop_code==="MANUAL_SUBJECT_PRODUCTION_FAILED"){
    if(!retryRequested){allowManual(a.workflow_stop_reason||"تولید خودکار کامل نشد؛ می‌توانید دوباره تلاش کنید یا متن را دستی تکمیل کنید.",a);return}
    generationStatus.textContent="تلاش دوباره برای تولید سوژه دستی آغاز شد…";
    api("/api/drafts/run","POST",{action:"complete_short_draft",article_id:id}).then(function(result){
     if(result.queued||result.ok){pollDraft(0);return}
     allowManual(result.message||result.error||"تولید مجدد شروع نشد.",a);
    }).catch(function(error){allowManual("تلاش دوباره ناموفق بود: "+(error.message||"خطای نامشخص"),a)});
    return;
   }
   if(!a.radar_item_id){
    if(a.workflow_status==="waiting_user"){allowManual(a.workflow_stop_reason||"این پرونده در انتظار اقدام تحریریه است.",a);return}
    generationStatus.textContent="تولید سوژه دستی در پس‌زمینه در حال انجام است؛ وضعیت متن و تصویر همین‌جا به‌روزرسانی می‌شود.";
    pollDraft(0);return;
   }
   generationStatus.textContent="متن خبر خالی است؛ موتور تدوین خودکار برای همین پرونده اجرا می‌شود. ویرایشگر باز است و تکمیل دستی هم ممکن است.";
   submit.disabled=false;
   api("/api/drafts/run","POST",{article_id:id,radar_item_id:a.radar_item_id}).then(function(result){
    if(result.queued||Number(result.created||0)>0){pollDraft(0);return}
    var reason=result.daily_limit_reached?"سقف روزانه تولید خبر تکمیل شده است.":result.enabled===false?"موتور تولید خبر یا کلید دسترسی آن فعال نیست.":result.message||"موتور تدوین پیش‌نویس تازه‌ای نساخت.";
    allowManual(reason,a);
   }).catch(function(error){allowManual("شروع تولید خودکار ناموفق بود: "+(error.message||"خطای نامشخص"),a)});
  }
  api("/api/articles/"+encodeURIComponent(id)).then(function(d){
   var a=d.article||{};
   if(!a.id){allowManual("پرونده خبر پیدا نشد.");return}
   fillArticle(a);
   if(editorAttachBox){editorAttachBox.textContent="";var editorAttach=attachmentControlsFor({article_id:id,desk_id:a.desk_id,author_id:a.author_id,status:a.status},function(kind){loadAttachments();if(kind==="photo"||kind==="video")api("/api/articles/"+encodeURIComponent(id)).then(function(latest){if(latest.article)fillArticle(latest.article)}).catch(function(){})});if(editorAttach){editorAttachBox.appendChild(h("strong",{},["پیوست عکس، فایل و ویدیو"]));editorAttachBox.appendChild(h("p",{class:"mut"},["بدون ذخیره فرم هم همین‌جا بارگذاری می‌شود؛ عکس جلد قفل می‌شود و فایل پس از انتشار در «منابع و مستندات» می‌آید."]));editorAttachBox.appendChild(editorAttach)}else editorAttachBox.style.display="none"}
   if(!String(a.body||"").trim()&&a.story_idea_id&&!["published","corrected","archived"].includes(a.status)&&!a.manual_draft){startDraft(a)}
   else if(!String(a.body||"").trim())generationStatus.textContent="این پرونده هنوز متن ندارد و به سوژه قابل تدوین متصل نیست؛ متن را دستی وارد کنید.";
   else if(a.manual_draft){generationStatus.textContent="پیش‌نویس شما باز شد؛ متن و تیتر و بخش را ویرایش کنید و عکس، ویدیو یا فایل پیوست اضافه کنید. با «ذخیره پیش‌نویس» دوباره ذخیره و با انتشار نهایی منتشر می‌شود."}
   else if(!a.image_url){generationStatus.textContent="متن خبر بارگذاری شد؛ تصویر مرتبط به‌صورت خودکار در حال پیوست است.";startImageAttach(a)}
   else generationStatus.textContent="متن و تصویر خبر بارگذاری شدند.";
   submit.disabled=false;
  }).catch(function(error){generationStatus.textContent="دریافت پرونده ناموفق بود: "+(error.message||"خطای ارتباط");submit.disabled=false});
 }
 form.addEventListener("submit",function(e){e.preventDefault();var chosenVideo=video.files&&video.files[0];if(chosenVideo){var vErr=videoFileError(chosenVideo);if(vErr){videoStatus.textContent=vErr;toast(vErr,true);video.scrollIntoView({behavior:"smooth",block:"center"});return}}submit.disabled=true;var textChanged=!!(id&&(kicker.value!==originalText.kicker||title.value!==originalText.title||lead.value!==originalText.lead||body.value!==originalText.body));var draftMode=saveDraftMode;saveDraftMode=false;var payload={kicker:kicker.value,title:title.value,lead:lead.value,body:body.value,author_name:authorName.value,author_title:authorTitle.value,references_text:referencesText.value,seo_title:seoTitle.value,meta_description:metaDescription.value,desk_id:desk.value,save_as_draft:draftMode},request=id?api("/api/articles/"+encodeURIComponent(id),"PATCH",Object.assign(payload,currentArticle&&currentArticle.content_type==="article"?{production_format:formatField.value()}:{},!draftMode&&currentArticle&&currentArticle.manual_draft?{status:"editing"}:{}, {change_note:draftMode?"ذخیره پیش‌نویس دستی":"ویرایش در صفحه اختصاصی پرونده خبر"})):api("/api/articles","POST",Object.assign(payload,{slug:makeArticleSlug(title.value),production_format:formatField.value()}));
  request.then(function(d){var articleId=id||(d.article&&d.article.id);var file=image.files&&image.files[0];var afterImage=file?uploadImage("/api/articles/"+encodeURIComponent(articleId)+"/image",file,{}).then(function(){try{image.value=""}catch(e){}}):Promise.resolve();return afterImage.then(function(){var aFile=attachment.files&&attachment.files[0];if(!aFile)return articleId;attachmentStatus.textContent="در حال بارگذاری فایل پیوست…";return uploadAttachment(articleId,aFile).then(function(){attachmentStatus.textContent="فایل پیوست ثبت شد.";try{attachment.value=""}catch(e){}return articleId})}).then(function(articleId){var vFile=video.files&&video.files[0];if(!vFile)return articleId;videoImport.clearPending();videoStatus.textContent="در حال بارگذاری ویدیو… ۰٪";return uploadVideo("/api/articles/"+encodeURIComponent(articleId)+"/video",vFile,videoCaption.value,function(pct,detail){videoStatus.textContent=detail||("در حال بارگذاری ویدیو… "+fa(pct)+"٪")}).then(function(d){videoStatus.textContent=d.message||"ویدیو ثبت شد.";try{video.value=""}catch(e){}return articleId})}).then(function(articleId){return videoImport.applyPendingEmbed(articleId).then(function(){return articleId})})}).then(function(articleId){if(!id&&pastedUsed&&!(image.files&&image.files[0])){api("/api/drafts/run","POST",{action:"attach_image",article_id:articleId}).catch(function(){})}var wasPublished=!!(currentArticle&&["published","corrected"].includes(currentArticle.status));var autoEditChanged=textChanged&&!wasPublished&&!draftMode;
 if(draftMode){toast("پیش‌نویس ذخیره شد؛ از «فهرست خبرها ← پیش‌نویس‌های من» دوباره بازش کنید.");if(!id){openPage("articles","edit",articleId);return}return api("/api/articles/"+encodeURIComponent(articleId)).then(function(latest){fillArticle(latest.article||{});loadAttachments();generationStatus.textContent="پیش‌نویس ذخیره شد و منتشر نشده است؛ عکس، ویدیو یا فایل پیوست را همین‌جا اضافه کنید و هر وقت آماده بود منتشر کنید."})}var workflowId=!id?mem("manualWorkflowId"):null;if(workflowId){var infoManual=isInformationalArticle({title:title.value,lead:lead.value,kicker:kicker.value});var steps=["ثبت سوژه","تکمیل اطلاعات","بررسی منابع","راستی‌آزمایی","بررسی تصویر","تدوین و بازبینی","تأیید و انتشار"].map(function(label,index){return {key:String(index+1),label,status:infoManual?(index<6?"completed":"waiting_user"):(index<2?"completed":index===2?"in_progress":"pending")}});return api("/api/publication-workflows/"+encodeURIComponent(workflowId),"PATCH",infoManual?{status:"waiting_user",current_step:"آماده بازبینی و انتشار",progress:85,article_id:articleId,steps:steps}:{status:"in_progress",current_step:"بررسی منابع",progress:30,article_id:articleId,steps:steps}).then(function(){mem("manualWorkflowId",null);toast(infoManual?"خبر اطلاع‌رسانی ثبت شد؛ وارد چرخه تولید نمی‌شود و آماده بازبینی و انتشار است.":"خبر ثبت شد؛ گردش دستی در مرحله بررسی منابع قرار گرفت.");openPage("articles","detail",articleId)})}if(autoEditChanged){return api("/api/drafts/run","POST",{action:"reverify_article",article_id:articleId}).then(function(){toast("ویرایش ذخیره شد؛ راستی‌آزمایی دوباره آغاز شد.");return api("/api/articles/"+encodeURIComponent(articleId))}).then(function(latest){fillArticle(latest.article||{});generationStatus.textContent="ویرایش ذخیره شد؛ وضعیت واقعی پرونده به‌روزرسانی شد. "+(latest.article&&latest.article.editorial_classification==="manager_review"?"در انتظار تصمیم مدیر یا سردبیر.":"برای انتشار، کنترل نهایی را بررسی کنید.")})}return api("/api/articles/"+encodeURIComponent(articleId)).then(function(latest){fillArticle(latest.article||{});toast(wasPublished?"ویرایش خبر منتشرشده ذخیره و روی سایت اعمال شد.":id?"ویرایش خبر ذخیره شد.":"خبر ثبت شد.");generationStatus.textContent=wasPublished?"ویرایش ذخیره شد و خبر با همان نشانی و تاریخ انتشار نخست روی سایت به‌روز است.":"اطلاعات ذخیره شد؛ وضعیت پرونده به‌روز است. در صورت نبود مانع، انتشار از همین صفحه انجام می‌شود."})}).catch(fail).finally(function(){submit.disabled=false;draftSaveBtn.disabled=false;draftSaveBtn.textContent="ذخیره پیش‌نویس"})
 });
 publishBtn.addEventListener("click",function(){
  if(publishBtn.disabled){publishHint.textContent="دکمه انتشار فعلاً غیرفعال است؛ علت در همین پیام و وضعیت پرونده آمده است. صفحه را بازخوانی کنید تا کنترل‌ها دوباره اجرا شوند.";toast("انتشار فعلاً غیرفعال است؛ علت زیر دکمه آمده است.",true);return}
  if(!currentArticle){publishHint.textContent="پرونده خبر هنوز بارگذاری نشده است؛ چند لحظه صبر و صفحه را بازخوانی کنید.";toast("پرونده خبر بارگذاری نشده است.",true);return}
  if(editorDirty()){applyDirtyGate();toast("ابتدا ویرایش را ذخیره کنید تا راستی‌آزمایی دوباره انجام شود.",true);return}
  publishBtn.disabled=true;publishBtn.textContent="در حال انتشار…";publishHint.textContent="در حال انتشار خبر…";toast("در حال انتشار خبر…");
  api("/api/articles/"+encodeURIComponent(id),"PATCH",{status:"published",explicit_publish:true}).then(function(result){if(result.status==="waiting_manager"){toast("پرونده به صف تأیید نهایی مدیر ارشد، مدیر رسانه یا سردبیر منتقل شد.");openPage("editorialreview","view");return}toast("خبر با موفقیت منتشر شد.");openPage("articles","detail",id)}).catch(function(error){publishBtn.hidden=true;publishBtn.disabled=true;publishBtn.textContent="تأیید نهایی و انتشار";publishHint.textContent="انتشار انجام نشد: "+((error&&error.message)||"خطای ناشناخته")+" دوباره تلاش کنید یا علت را رفع کنید.";api("/api/articles/"+encodeURIComponent(id)).then(function(latest){fillArticle(latest.article||currentArticle)}).catch(function(){publishBtn.disabled=true;publishHint.textContent="انتشار انجام نشد و وضعیت تازه پرونده دریافت نشد؛ برای جلوگیری از انتشار بدون کنترل، دکمه غیرفعال ماند. راه‌حل: اتصال را بررسی و صفحه را بازخوانی کنید."})});
 });
 if(!id){
  // چسباندن مطلب: تیتر و متن کامل را بچسبانید تا روتیتر، تیتر، لید، متن، عنوان سئو، توضیحات متا،
  // نویسنده و منابع خودکار جدا شوند. چیزی ذخیره یا منتشر نمی‌شود؛ فقط فیلدهای فرم پر می‌شوند.
  var pastedUsed=false;
  var pasteBox=h("textarea",{rows:"8",placeholder:"تیتر و متن کامل مطلب را این‌جا بچسبانید…","aria-label":"متن کامل مطلب برای تفکیک خودکار"});
  var splitBtn=h("button",{class:"btn",type:"button"},["تفکیک خودکار فیلدها"]);
  var splitNote=h("p",{class:"mut","aria-live":"polite"},["پس از تفکیک، فیلدهای پایین را بازبینی کنید. هیچ مطلبی در این مرحله ذخیره یا منتشر نمی‌شود."]);
  splitBtn.addEventListener("click",function(){
   if(!pasteBox.value.trim()){splitNote.textContent="ابتدا مطلب را در کادر بچسبانید.";return}
   splitBtn.disabled=true;splitBtn.textContent="در حال تفکیک فیلدها…";splitNote.textContent="مطلب به فیلدهای سایت تفکیک می‌شود…";
   api("/api/articles/split-fields","POST",{text:pasteBox.value}).then(function(d){
    pastedUsed=true;var f=d.fields||{},set=function(el,v){el.value=v||"";el.dispatchEvent(new Event("input",{bubbles:true}))};
    set(kicker,f.kicker);set(title,f.title);set(lead,f.lead);set(body,f.body);set(seoTitle,f.seo_title);set(metaDescription,f.meta_description);set(authorName,f.author_name);set(authorTitle,f.author_title);set(referencesText,f.references_text);
    var filled=[["روتیتر",f.kicker],["تیتر",f.title],["لید",f.lead],["متن",f.body],["عنوان سئو",f.seo_title],["توضیحات متا",f.meta_description],["نویسنده",f.author_name],["منابع",f.references_text]].filter(function(x){return x[1]}).map(function(x){return x[0]});
    splitNote.textContent="تفکیک انجام شد؛ پر شد: "+filled.join("، ")+". "+(d.note?d.note+" ":"")+"فیلدها را بازبینی کنید، بخش را انتخاب و «ثبت خبر در گردش کار» را بزنید.";
    toast("مطلب تفکیک شد؛ فیلدها را بازبینی کنید.");
    try{title.scrollIntoView({behavior:"smooth",block:"center"})}catch(e){}
   }).catch(function(e){splitNote.textContent="تفکیک انجام نشد: "+(e&&e.message?e.message:e)+" فیلدها را دستی وارد کنید.";fail(e)}).finally(function(){splitBtn.disabled=false;splitBtn.textContent="تفکیک خودکار فیلدها"});
  });
  var pasteSection=h("section",{class:"paste-split-box"},[
   h("div",{class:"manual-section-heading"},[h("strong",{},["۱. چسباندن مطلب و تفکیک خودکار فیلدها"])]),
   h("p",{class:"mut"},["وقتی متن خبر را از قبل آماده دارید، تیتر و متن کامل را یک‌جا در کادر زیر بچسبانید. سامانه فقط آن را به فیلدهای فرم تقسیم می‌کند و متن را بازنویسی نمی‌کند."]),
   h("ol",{class:"manual-howto"},[
    h("li",{},["تیتر و متن کامل مطلب را در کادر بچسبانید."]),
    h("li",{},["«تفکیک خودکار فیلدها» را بزنید تا روتیتر، تیتر، لید، متن، عنوان سئو و توضیحات متا جدا شوند؛ نویسنده و منابع نیز در صورت وجود استخراج می‌شوند."]),
    h("li",{},["فیلدهای پرشده را در بخش دوم بازبینی و اصلاح کنید. عنوان سئو حداکثر ۶۰ و توضیحات متا حداکثر ۱۵۵ نویسه خواهد بود."]),
    h("li",{},["بخش خبری را انتخاب و «ثبت خبر در گردش کار» را بزنید. پس از ثبت، زنجیره موجود پیوست عکس اجرا می‌شود؛ انتشار همچنان تابع کنترل‌ها و تأییدهای تحریریه است."])
   ]),
   pasteBox,splitBtn,splitNote
  ]);
  form.insertBefore(pasteSection,form.children[1]||null);
  form.insertBefore(h("section",{class:"manual-fields-heading"},[
   h("h3",{},["۲. تکمیل و ثبت دستی خبر"]),
   h("p",{class:"mut"},["اگر متن آماده‌ای برای تفکیک ندارید، اطلاعات را مستقیماً در فیلدهای زیر وارد کنید. اگر از بخش اول استفاده کرده‌اید، همین‌جا فیلدهای استخراج‌شده را بازبینی و تکمیل کنید؛ سپس بخش خبری را انتخاب و خبر را در گردش کار ثبت کنید."])
  ]),form.children[2]||null);
 }
 box.appendChild(editorBackButton());box.appendChild(form);
 var editorAttachBox=id?h("section",{class:"card"},[h("strong",{},["پیوست عکس، فایل و ویدیو"]),h("p",{class:"mut"},["در حال دریافت پرونده…"])]):null;
 if(editorAttachBox)box.appendChild(editorAttachBox);
 box.appendChild(editorBackButton());
}
function articleBodyPlainText(value){
 var raw=String(value||"").replace(/<\s*h[23]\b[^>]*>/gi,"\n\n## ").replace(/<\s*\/h[23]\s*>/gi,"\n\n").replace(/<\s*br\s*\/?\s*>/gi,"\n").replace(/<\s*\/p\s*>/gi,"\n\n").replace(/<\s*\/div\s*>/gi,"\n");
 var decoder=document.createElement("textarea");decoder.innerHTML=raw;
 return String(decoder.value||decoder.textContent||"").replace(/<[^>]*>/g,"").replace(/&nbsp;/gi," ").replace(/[ \t]+\n/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
}
function articleDetailView(box,id){
 box.appendChild(h("p",{class:"mut"},["در حال دریافت پرونده خبر…"]));
 api("/api/articles/"+encodeURIComponent(id)).then(function(d){var a=d.article||{};box.textContent="";if(!a.id){box.appendChild(h("p",{class:"mut"},["خبر پیدا نشد."]));return}
  var deptIds=S.user.departmentDeskIds||[],mayEdit=has(["admin","media_manager","chief_editor","desk_editor"])||deptIds.includes(a.desk_id)||a.author_id===S.user.id,statusNames={draft:"پیش‌نویس",fact_check:"راستی‌آزمایی",editing:"در حال تدوین",seo_review:"بررسی سئو",approved:"آماده تأیید",published:"منتشرشده",corrected:"اصلاح‌شده",archived:"بایگانی"};
  box.appendChild(h("button",{class:"btn ghost back-button",type:"button",onclick:function(){openPage("articles","list")}},["بازگشت به فهرست خبرها"]));
  var card=h("article",{class:"card"},[h("div",{class:"row"},[h("strong",{},[a.title]),h("span",{class:"tag"},[statusNames[a.status]||a.status])]),h("div",{class:"meta"},[a.desk_title||"بدون دپارتمان",a.author_name||""].concat(articleDateMeta(a),imageVisualMeta(a))),a.lead?h("p",{style:"font-weight:700;line-height:2"},[a.lead]):null,a.image_url?h("img",{src:imgSrc(a.image_url),alt:a.image_alt||"",loading:"lazy",style:"display:block;max-width:100%;max-height:360px;object-fit:contain;border-radius:12px"}):null,h("div",{style:"white-space:pre-wrap;line-height:2.1;overflow-wrap:anywhere"},[articleBodyPlainText(a.body)||"متن خبر ثبت نشده است."])]);
  api("/api/publication-workflows").then(function(d){var w=(d.workflows||[]).find(function(x){return x.article_id===a.id});var note=workflowPublicationNote(w);if(note)card.appendChild(note);if(w&&w.status==="in_progress"){var detailBadge=liveActivityBadge(w.created_at,w.updated_at);if(detailBadge)card.appendChild(detailBadge)}}).catch(function(){});
  if(!String(a.body||"").trim()&&!["published","corrected","archived"].includes(a.status)){
   var draftNotice=h("div",{class:"card"},[h("strong",{},["این پرونده هنوز متن خبر ندارد."]),h("p",{class:"mut"},[a.story_idea_id?"برای این سوژه، متن خبر را با موتور تدوین خودکار بسازید؛ پرونده فعلی حفظ می‌شود و متن در همین‌جا قرار می‌گیرد.":"این پرونده به سوژه رادار پیوند ندارد؛ تولید خودکار از این مسیر ممکن نیست. ابتدا آن را به یک سوژه تأییدشده پیوند دهید یا از بخش تدوین دستی استفاده کنید."])]);
   if(a.story_idea_id){
    var makeDraft=h("button",{class:"btn",type:"button"},["تولید خودکار خبر از این سوژه"]),draftStartedAt=null,draftBadge=null;
    function setDraftBadge(flow){clearDraftBadge();draftBadge=liveActivityBadge(flow&&flow.created_at||draftStartedAt,flow&&flow.updated_at||draftStartedAt);if(draftBadge)draftNotice.appendChild(draftBadge)}
    function clearDraftBadge(){if(draftBadge&&draftBadge.parentNode)draftBadge.parentNode.removeChild(draftBadge);draftBadge=null}
    makeDraft.addEventListener("click",function(){if(!confirm("تولید خودکار متن برای همین پرونده آغاز شود؟ خروجی فقط پیش‌نویس است و بدون راستی‌آزمایی، تأییدهای لازم و دستور انتشار منتشر نخواهد شد."))return;makeDraft.disabled=true;makeDraft.textContent="در حال آغاز تدوین…";api("/api/drafts/run","POST",{article_id:a.id}).then(function(result){if(result.queued||Number(result.created||0)>0){toast("تدوین خودکار آغاز شد؛ مراحل و نتیجه در همین پرونده پیگیری می‌شود.");draftStartedAt=new Date().toISOString();setDraftBadge(null);waitForDraft(0);return}throw new Error(result.daily_limit_reached?"سقف روزانه تولید خبر تکمیل شده است.":result.error||result.message||"برای این سوژه پیش‌نویس تازه‌ای ساخته نشد.")}).catch(function(e){fail(e);makeDraft.disabled=false;makeDraft.textContent="تلاش دوباره برای تولید خودکار خبر"})});
    function waitForDraft(attempt){Promise.all([api("/api/articles/"+encodeURIComponent(a.id)),api("/api/publication-workflows?mode=automatic").catch(function(){return {workflows:[]}})]).then(function(results){var fresh=results[0].article||{},flow=(results[1].workflows||[]).find(function(w){return w.article_id===a.id}),ready=String(fresh.body||"").trim()&&fresh.image_url&&fresh.image_source_url&&fresh.image_license;if(ready||flow&&["waiting_user","waiting_manager","blocked","failed","completed"].includes(flow.status)){openPage("articles","detail",a.id);return}if(attempt>=24){clearDraftBadge();makeDraft.disabled=false;makeDraft.textContent="تلاش دوباره برای تولید خودکار خبر";toast("پردازش هنوز کامل نشده است؛ وضعیت پرونده و علت توقف را بررسی کنید.",true);return}setDraftBadge(flow);makeDraft.textContent=String(fresh.body||"").trim()?"در حال تکمیل تصویر و کنترل‌ها…":"در حال تولید متن و بررسی منابع…";setTimeout(function(){waitForDraft(attempt+1)},5000)}).catch(function(){if(attempt>=24){makeDraft.disabled=false;makeDraft.textContent="تلاش دوباره برای تولید خودکار خبر";return}setTimeout(function(){waitForDraft(attempt+1)},5000)})}
    draftNotice.appendChild(makeDraft);
   }
   card.appendChild(draftNotice);
  }
  var mayEditPublished=["published","corrected"].includes(a.status)&&(has(["admin","chief_editor"])||deptIds.includes(a.desk_id));
  if(mayEditPublished){card.appendChild(h("button",{class:"btn published-edit-action",type:"button",onclick:function(){mem("editorFocusImage",null);openPage("articles","edit",a.id)}},["ویرایش خبر"]));card.appendChild(h("button",{class:"btn ghost published-image-action",type:"button",onclick:function(){mem("editorFocusImage","1");openPage("articles","edit",a.id)}},["تغییر عکس"]))}
  if(mayEdit&&a.content_type!=="article"&&a.status!=="archived")card.appendChild(convertFormatControl({articleId:a.id,productionFormat:a.production_format,showFeedback:function(m,bad){toast(m,bad)},setNotice:function(m){toast(m)},load:function(){openPage("articles","detail",a.id)},withTimeout:function(promise){return Promise.race([promise,new Promise(function(_,rejectPromise){setTimeout(function(){rejectPromise(new Error("timeout"))},30000)})])}}));
  if(isBelowMinimum(a))card.appendChild(h("p",{class:"workflow-stop-reason"},[belowMinimumText(a)+incompleteReasonText(a,null,null)]));
  if(mayEdit){if(!["published","corrected","archived"].includes(a.status))card.appendChild(h("button",{class:"btn",type:"button",onclick:function(){openPage("articles","edit",a.id)}},["ویرایش خبر"]));if(a.status!=="archived")card.appendChild(h("button",{class:"btn ghost",type:"button",onclick:function(){if(!confirm("این خبر از انتشار خارج و به بایگانی منتقل شود؟"))return;api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"archived",change_note:"بایگانی از صفحه اختصاصی خبر"}).then(function(){toast("خبر بایگانی شد.");openPage("articles","detail",a.id)}).catch(fail)}},["انتقال به بایگانی"]))}
  if(deptIds.includes(a.desk_id)&&(a.editorial_classification!=="manager_review"||a.manager_approved_by)&&["fact_check","editing","seo_review"].includes(a.status))card.appendChild(h("button",{class:"btn",type:"button",onclick:function(){if(!confirm("بازبینی دپارتمان تکمیل و خبر برای صدور دستور انتشار آماده شود؟"))return;api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"approved",change_note:"تأیید بازبینی دپارتمان؛ آماده دستور انتشار"}).then(function(){toast("بازبینی دپارتمان ثبت شد؛ اکنون می‌توانید دستور انتشار بدهید.");openPage("articles","detail",a.id)}).catch(fail)}},["تأیید بازبینی دپارتمان"]));
  if(canDeleteArticleItem(a))card.appendChild(h("button",{class:"btn danger published-delete-action item-delete-action",type:"button",onclick:function(){if(!confirm(["published","corrected"].includes(a.status)?"این خبر منتشرشده از سایت حذف و برای سابقه مالی بایگانی شود؟":"حذف دائمی این خبر انجام شود؟ این عملیات قابل بازگشت نیست."))return;if(!confirm("برای تأیید نهایی حذف، دوباره تأیید کنید."))return;api("/api/articles/"+encodeURIComponent(a.id),"DELETE",{}).then(function(){toast(["published","corrected"].includes(a.status)?"خبر منتشرشده از سایت حذف و بایگانی شد.":"خبر حذف دائمی شد.");openPage("articles","list")}).catch(fail)}},[["published","corrected"].includes(a.status)?"حذف خبر منتشرشده":"حذف دائمی خبر"]));
  var detailAttach=attachmentControlsFor({article_id:a.id,desk_id:a.desk_id,author_id:a.author_id,status:a.status},function(){openPage("articles","detail",a.id)});if(detailAttach)card.appendChild(detailAttach);
  box.appendChild(card);
  var quality=h("button",{class:"btn ghost",type:"button",onclick:function(){quality.disabled=true;quality.textContent="در حال بررسی…";api("/api/articles/"+encodeURIComponent(a.id)+"/quality").then(function(d){var q=d.quality||{},panel=h("div",{class:"card"},[h("strong",{},["ارزیابی کیفیت و سئو: "+fa(q.score)+"/۱۰۰ — "+q.grade]),h("div",{class:"meta"},["واژه‌ها: "+fa(q.words),"عنوان: "+fa(q.title_length),"توضیحات متا: "+fa(q.description_length),"میان‌تیترها: "+fa(q.headings),"تصاویر بدون متن جایگزین: "+fa(q.missing_alt)]),(q.issues||[]).length?h("ul",{},q.issues.map(function(x){return h("li",{},[x.message])})):h("p",{class:"mut"},["مورد قابل اصلاحی در بررسی پایه پیدا نشد."]),h("p",{class:"mut"},[q.note||""])]);box.insertBefore(panel,quality)}).catch(fail).finally(function(){quality.disabled=false;quality.textContent="کنترل کیفیت و سئو"})}},["کنترل کیفیت و سئو"]);
  box.appendChild(quality);
  var readinessButton=h("button",{class:"btn ghost",type:"button"},["بررسی موانع انتشار"]);
  readinessButton.addEventListener("click",function(){readinessButton.disabled=true;readinessButton.textContent="در حال بررسی منابع و شرایط انتشار…";api("/api/articles/"+encodeURIComponent(a.id)+"/readiness").then(function(result){var r=result.readiness||{},panel=h("div",{class:"card"},[h("strong",{},[r.ready?"از نظر کنترل‌های فنی آماده انتشار است.":"هنوز امکان انتشار وجود ندارد."]),h("p",{},[r.reason||""]),h("p",{class:"mut"},["اقدام بعدی: "+(r.next_action||"بررسی گردش تحریریه")])]);box.insertBefore(panel,readinessButton)}).catch(fail).finally(function(){readinessButton.disabled=false;readinessButton.textContent="بررسی دوباره موانع انتشار"})});
  box.appendChild(readinessButton);
  if(has(["admin","chief_editor"]))api("/api/featured").then(function(v){var ids=(v.articles||[]).map(function(x){return x.id}),check=h("input",{type:"checkbox"});check.checked=ids.includes(a.id);var save=h("button",{class:"btn ghost",type:"button",onclick:function(){var next=check.checked?ids.filter(function(x){return x!==a.id}).concat([a.id]):ids.filter(function(x){return x!==a.id});if(next.length>5){toast("حداکثر پنج خبر ویژه مجاز است.",true);return}save.disabled=true;api("/api/featured","PUT",{ids:next}).then(function(){toast("فهرست خبرهای ویژه ذخیره شد.")}).catch(fail).finally(function(){save.disabled=false})}},["ذخیره وضعیت خبر ویژه"]);box.appendChild(h("div",{class:"card"},[h("label",{class:"row"},[check,"نمایش در خبرهای ویژه صفحه اصلی"]),save]))}).catch(function(){});
  if(a.editorial_status==="manager_review"||Number(a.editorial_comment_count)>0)box.appendChild(editorialCommentsView(a.id,null));
  box.appendChild(h("button",{class:"btn ghost back-button",type:"button",onclick:function(){openPage("articles","list")}},["بازگشت به فهرست خبرها"]));
 }).catch(function(e){box.textContent="";fail(e)})
}

function finalApprovalView(box){
 var list=h("div",{}),publishedNotice=h("div",{class:"awaiting-published-notice","aria-live":"polite"},[]),notice=h("p",{class:"mut"},["فقط مطالب آماده انتشار که دستور انتشار گرفته‌اند و منتظر تأیید هستند، شماره‌گذاری‌شده و قدیمی‌ترین اول دیده می‌شوند؛ با «تأیید نهایی و انتشار» همان‌جا منتشر می‌شوند و با «رد سوژه» همان لحظه از فهرست کنار می‌روند. خبر دیگران فقط با تأیید نهایی مدیر ارشد منتشر می‌شود و خبر خود مدیر ارشد مستقیم منتشر می‌شود."]);
 function addDetails(card,a){
  api("/api/articles/"+encodeURIComponent(a.id)+"/sources").then(function(d){
   var refs=d.sources||[],section=h("div",{class:"card"},[h("strong",{},["منابع ثبت‌شده"])]);
   if(!refs.length)section.appendChild(h("p",{class:"mut"},["برای این مطلب منبعی پیوند نشده است."]));
   refs.forEach(function(x){
    var sourceCard=h("div",{class:"card"},[h("strong",{},[x.title]),x.source_type?h("span",{class:"tag"},[x.source_type]):null,x.url?h("a",{href:x.url,target:"_blank",rel:"noopener"},["مشاهده منبع"]):null,x.reliability_note?h("p",{class:"mut"},["ارزیابی اعتبار: "+x.reliability_note]):h("p",{class:"mut"},["ارزیابی اعتبار ثبت نشده است."])]);
    if(has(["admin","media_manager","chief_editor","fact_checker"])){
     var edit=h("button",{class:"btn ghost",type:"button"},["ثبت/اصلاح ارزیابی اعتبار"]);
     edit.addEventListener("click",function(){
      var note=prompt("ارزیابی مستند اعتبار منبع را بنویسید؛ مالک منبع، سابقه انتشار، اصالت و محدودیت‌های آن را ذکر کنید:",x.reliability_note||"");
      if(note===null)return;
      var url=prompt("نشانی HTTPS منبع را بررسی و در صورت نیاز اصلاح کنید:",x.url||"");
      if(url===null)return;
      api("/api/sources/"+encodeURIComponent(x.id),"PATCH",{reliability_note:note,url:url}).then(function(){toast("ارزیابی منبع ثبت شد؛ تأییدهای قبلی ادعاها باطل شدند.");load()}).catch(fail);
     });
     sourceCard.appendChild(edit);
    }
    section.appendChild(sourceCard);
   });
   card.insertBefore(section,card.lastChild);
  }).catch(function(){});
  api("/api/articles/"+encodeURIComponent(a.id)+"/claims").then(function(d){
   var claims=d.claims||[],section=h("div",{class:"card"},[h("strong",{},["ادعاها و راستی‌آزمایی"])]);
   if(!claims.length)section.appendChild(h("p",{class:"mut"},["برای این مطلب ادعای مستقلی در بخش راستی‌آزمایی ثبت نشده است."]));
   var labels={unverified:"بررسی‌نشده",verified:"تأییدشده",false:"نادرست",misleading:"گمراه‌کننده",unverifiable:"غیرقابل‌احراز"};
   if(has(["admin","media_manager","chief_editor","desk_editor","fact_checker"])){
    var claimText=h("textarea",{placeholder:"یک ادعای دقیق و قابل سنجش از خبر را وارد کنید"});
    var claimForm=h("form",{class:"card"},[h("strong",{},["ثبت ادعای قابل بررسی"]),claimText,h("button",{class:"btn",type:"submit"},["ثبت ادعا"])]);
    claimForm.addEventListener("submit",function(ev){ev.preventDefault();if(!claimText.value.trim())return;api("/api/articles/"+encodeURIComponent(a.id)+"/claims","POST",{claim_text:claimText.value}).then(function(){toast("ادعا ثبت شد؛ اکنون مستند آن را اضافه کنید.");load()}).catch(fail)});
    section.appendChild(claimForm);
   }
   claims.forEach(function(c){
    var item=h("div",{class:"card"},[h("strong",{},[c.claim_text]),h("span",{class:"tag"},[labels[c.status]||c.status]),c.assessment?h("p",{},[c.assessment]):null]);
    api("/api/claims/"+encodeURIComponent(c.id)).then(function(detail){
     (detail.evidence||[]).forEach(function(e){
      item.appendChild(h("div",{},[h("strong",{},[e.evidence_title]),h("span",{class:"tag"},[{supports:"مؤید",contradicts:"مخالف",context:"زمینه"}[e.relation]||e.relation]),e.evidence_url?h("a",{href:e.evidence_url,target:"_blank",rel:"noopener"},["مشاهده مستند"]):null,e.excerpt?h("p",{class:"mut"},[e.excerpt]):null]));
     });
     if(has(["admin","media_manager","chief_editor","desk_editor","fact_checker"])){
      var evTitle=inp("text","عنوان مستند"),evUrl=inp("url","پیوند مستند (HTTPS)"),evExcerpt=h("textarea",{placeholder:"بخش مرتبط از سند یا توضیح تطبیق"}),evRelation=h("select",{},[h("option",{value:"supports"},["مؤید ادعا"]),h("option",{value:"contradicts"},["مخالف ادعا"]),h("option",{value:"context"},["زمینه تکمیلی"])]);
      var evForm=h("form",{class:"card"},[h("strong",{},["افزودن مستند برای این ادعا"]),field("عنوان",evTitle),field("نشانی",evUrl),field("نوع ارتباط",evRelation),field("مستند یا توضیح",evExcerpt),h("button",{class:"btn",type:"submit"},["ثبت مستند"])]);
      evForm.addEventListener("submit",function(ev){ev.preventDefault();api("/api/claims/"+encodeURIComponent(c.id)+"/evidence","POST",{evidence_title:evTitle.value,evidence_url:evUrl.value,excerpt:evExcerpt.value,relation:evRelation.value}).then(function(){toast("مستند ثبت شد؛ ادعا برای بررسی مجدد بازنشانی شد.");load()}).catch(fail)});
      item.appendChild(evForm);
      var verify=h("button",{class:"btn",type:"button"},["ثبت نتیجه بررسی ادعا"]);
      verify.addEventListener("click",function(){var assessment=prompt("نتیجه تطبیق ادعا با مستندات را با ذکر دلیل بنویسید:");if(assessment===null||!assessment.trim())return;api("/api/claims/"+encodeURIComponent(c.id),"PATCH",{status:"verified",assessment:assessment}).then(function(){toast("نتیجه راستی‌آزمایی ثبت شد.");load()}).catch(fail)});
      item.appendChild(verify);
     }
    }).catch(function(){});
    section.appendChild(item);
   });
   card.insertBefore(section,card.lastChild);
  }).catch(function(){});
 }
 function load(){
  list.textContent="در حال دریافت مطالب منتظر تأیید انتشار…";
  Promise.all([
   api("/api/articles?status=approved&limit=100"),
   api("/api/publication-workflows").catch(function(){return {workflows:[]}}),
   api("/api/radar/editorial-review?status=manager_review").catch(function(){return {items:[]}}),
   api("/api/radar/editorial-review?status=awaiting_fact_check").catch(function(){return {items:[]}})
  ]).then(function(results){
   list.textContent="";
   var articles=new Map((results[0].articles||[]).map(function(a){return [a.id,a]}));
   var items=new Map();
   function ensure(articleId,queueItem){
    var key=articleId||("queue:"+(queueItem&&queueItem.id));
    if(!items.has(key))items.set(key,{article:articleId?articles.get(articleId)||null:null,workflow:null,queue:null,waitingSince:null});
    return items.get(key);
   }
   (results[0].articles||[]).forEach(function(a){
    if(a.status==="approved"&&!["published","corrected","archived"].includes(a.status)){
     var it=ensure(a.id,null);it.waitingSince=a.updated_at||a.created_at;
    }
   });
   (results[1].workflows||[]).forEach(function(w){
    if(!w.article_id||!["waiting_user","waiting_manager","ready_to_publish"].includes(w.status))return;
    var a=articles.get(w.article_id);
    if(a&&["published","corrected","archived"].includes(a.status))return;
    var it=ensure(w.article_id,null);it.workflow=w;
    if(!it.article)it.article={id:w.article_id,title:w.article_title,slug:w.article_slug,status:w.article_status,desk_id:w.article_desk_id||null,desk_code:w.article_desk_code||null,desk_title:w.article_desk_title||null,lead:w.article_lead||"",author_id:w.article_author_id||null,production_format:w.article_production_format||"news",image_url:w.article_image_url||null,word_count:w.article_word_count,publish_ready:w.article_publish_ready,publish_ready_reasons:w.article_publish_ready_reasons,created_at:w.article_created_at||null,published_at:w.article_published_at||null};
    var input={};try{input=JSON.parse(w.input_json||"{}")}catch(e){}
    it.waitingSince=input.waiting_since||w.updated_at||it.waitingSince;
    it.waitingFor=input.waiting_for||null;
   });
   ((results[2].items||[]).concat(results[3]&&results[3].items||[])).forEach(function(q){
    if(q.status==="awaiting_fact_check"&&q.classification!=="standard")return;
    if(q.article_status&&["published","corrected","archived"].includes(q.article_status))return;
    // مورد صف بدون پرونده خبر هنوز در تولید است و «منتظر تأیید انتشار»
    // نیست؛ دکمه انتشار روی آن هیچ انتشاری انجام نمی‌داد و فقط پیام
    // گذرا می‌داد. فقط خبر حساسِ منتظر تأیید دوگانه پیش از ساخت پرونده
    // در این فهرست می‌ماند.
    if(!q.article_id&&!(q.classification==="manager_review"&&q.status==="manager_review"))return;
    var it=ensure(q.article_id,q);it.queue=q;
    if(!it.article&&q.article_id)it.article={id:q.article_id,title:q.article_title,slug:q.slug,status:q.article_status,desk_id:q.article_desk_id||null,desk_title:q.article_desk_title||null,lead:q.article_lead||"",word_count:q.article_word_count,image_url:q.article_image_url||null,production_format:q.article_production_format||"news",publish_ready:q.article_publish_ready,publish_ready_reasons:q.article_publish_ready_reasons,created_at:q.article_created_at||null,published_at:q.article_published_at||null};
    it.waitingSince=it.waitingSince||q.created_at||q.updated_at;
   });
   var dualAvailability=results[2]&&results[2].dual_approval_availability||null;
   // صف منتظر تأیید انتشار فقط مطلب آماده انتشار است؛ مورد ناقص،
   // صفر واژه، بدون پرونده، بدون عکس یا بدون نگاه حقوقی در پروسه
   // سوژه‌های انتخاب‌شده با علت دقیق می‌ماند و اینجا نمی‌آید.
   var rows=Array.from(items.values()).filter(function(it){
    var a=it.article;
    if(!a||!a.id)return false;
    if(it.queue&&it.queue.reason&&it.queue.reason.indexOf("نیازمند ویرایش تحلیل")>=0)return false;
    if(a.publish_ready!==undefined&&a.publish_ready!==null)return a.publish_ready===true;
    return !isBelowMinimum(a)&&!!a.image_url;
   });
   rows.sort(function(x,y){return String(x.waitingSince||"").localeCompare(String(y.waitingSince||""))});
   if(!S.awaitingPublishFromServer)S.awaitingPublishCount=rows.length;
   if(!rows.length){list.appendChild(h("p",{class:"mut"},["مطلبی منتظر تأیید انتشار نیست."]));return}
   rows.forEach(function(it,index){
    var a=it.article||{},q=it.queue,w=it.workflow;
    var sensitive=!!(q&&q.former_banned);
    var sensitiveApproved=!!(q&&(q.chief_decision_by||q.site_manager_decision_by));
    var waitingFor=sensitive?(sensitiveApproved?"تأیید مدیر رسانه یا سردبیر ثبت شده؛ دستور انتشار انسانی":"تأیید مدیر رسانه یا سردبیر"):(it.waitingFor||"تأیید نهایی ویراستار یا مدیر برای انتشار");
    var analysisDefect=(q&&q.reason&&q.reason.indexOf("نیازمند ویرایش تحلیل")>=0)?q.reason.slice(q.reason.indexOf("نیازمند ویرایش تحلیل")):"";
    var readiness=isBelowMinimum(a)?"ناقص — در انتظار تولید مجدد":sensitive?(sensitiveApproved?"خبر حساس — تأیید ثبت شده":"خبر حساس — در انتظار مدیر رسانه یا سردبیر"):analysisDefect?"نیازمند ویرایش تحلیل":"آماده انتشار با تأیید تحریریه";
    var card=h("article",{class:"card awaiting-publish-card"},[
     h("div",{class:"row"},[h("strong",{},["خبر "+fa(index+1)+" — "+(a.title||(q&&(q.article_title||q.radar_title))||"مطلب بدون عنوان")]),h("span",{class:"tag"},[readiness])]),
     h("div",{class:"meta"},[a.desk_title||(q&&q.desk_title)||"بدون دپارتمان","در انتظار "+waitingFor,"از "+fdateTime(it.waitingSince||a.updated_at||a.created_at)].concat(articleDateMeta(a),imageVisualMeta(a)))
    ]);
    if(a.lead)card.appendChild(h("p",{class:"mut"},[a.lead.slice(0,220)]));
    if(!sensitive&&!isBelowMinimum(a))card.appendChild(h("p",{class:"mut editorial-path-note"},["انتشار با تأیید تحریریه است؛ یک منبع معتبر کافی است و شرط دو منبع فقط برای انتشار خودکار است."]));
    if(sensitive){
     var dualCard=h("div",{class:"card"},[h("strong",{},["تأیید خبر حساس"]),
      h("p",{class:"mut"},[q.chief_decision_by?"تأیید سردبیر: "+(q.chief_decision_name||"ثبت شده"):"تأیید سردبیر: در انتظار"]),
      h("p",{class:"mut"},[q.site_manager_decision_by?"تأیید مدیر رسانه: "+(q.site_manager_decision_name||"ثبت شده"):"تأیید مدیر رسانه: در انتظار"])]);
     dualApprovalNextActions(q,dualAvailability).forEach(function(action){dualCard.appendChild(h("p",{class:action.bad?"workflow-stop-reason":"mut"},[action.text]))});
     card.appendChild(dualCard);
    }
    if(isBelowMinimum(a))card.appendChild(h("p",{class:"workflow-stop-reason"},[belowMinimumText(a)+" علت: متن به حداقل نرسیده و قابل انتشار نیست؛ با تولید مجدد پس از تکمیل کنترل‌ها به این فهرست برمی‌گردد."]));
    if(analysisDefect)card.appendChild(h("p",{class:"workflow-stop-reason"},[analysisDefect+" پیش از تأیید نهایی، تحلیل را در «ویرایش خبر» اصلاح کنید؛ این خبر بی‌صدا آماده انتشار نیست."]));
    // بازخورد ماندگار روی خود کارت: پیام گذرای پایین صفحه به‌تنهایی
    // کافی نیست؛ هر لمس باید همان‌جا پیشرفت، نتیجه یا علت دقیق توقف
    // و اقدام بعدی را نشان دهد و هیچ مسیر بی‌صدایی نماند.
    var feedback=h("p",{class:"awaiting-action-feedback",role:"status","aria-live":"polite"},[]);
    feedback.style.display="none";
    function showFeedback(message,bad){
     feedback.textContent=message;feedback.style.display="block";
     feedback.className="awaiting-action-feedback"+(bad?" workflow-stop-reason":" mut");
     toast(message,bad);
    }
    function setNotice(message,slug,title){
     publishedNotice.textContent="";
     if(slug)publishedNotice.appendChild(publishSuccessCard(title,slug));
     else publishedNotice.appendChild(h("p",{class:"mut"},[message]));
    }
    function withTimeout(promise){
     return Promise.race([promise,new Promise(function(_,rejectPromise){
      setTimeout(function(){var e=new Error("پاسخ سرور در مهلت مقرر نرسید؛ ممکن است اقدام ثبت شده باشد. فهرست تازه می‌شود تا وضعیت واقعی خبر دیده شود.");e.code="ACTION_TIMEOUT";rejectPromise(e)},30000);
     })]);
    }
    function actionError(e,button,label){
     var code=e&&e.response&&e.response.code,next=(e&&e.response&&e.response.next_action)||"";
     if(!next&&code==="IMAGE_BLOCKED")next="از «ویرایش خبر» تصویر مجاز را بررسی کنید یا تلاش دوباره برای پیوست تصویر را بزنید.";
     if(!next&&code==="EDITORIAL_POLICY_BLOCKED")next="این خبر قابل انتشار نیست؛ آن را با «رد سوژه» کنار بگذارید.";
     if(!next&&code==="DEPARTMENT_REQUIRED")next="دپارتمان خبر را روی همین کارت انتخاب کنید.";
     showFeedback(((e&&e.message)||"خطای ناشناخته")+(next?" اقدام بعدی: "+next:""),true);
     if(button){button.disabled=false;button.textContent=label}
     if(code==="ACTION_TIMEOUT"||(e&&e.code==="ACTION_TIMEOUT"))setTimeout(load,1200);
    }
    var deskSelect=null;
    if(a.id&&!a.desk_id){
     deskSelect=h("select",{class:"awaiting-department-select","aria-label":"انتخاب بخش خبری"},[h("option",{value:""},["انتخاب بخش خبری"])].concat((S.desks||[]).filter(function(d){return d.is_active&&["rights","society","education-public","economy","multimedia","world","daily-report"].includes(d.code)}).map(function(d){return h("option",{value:d.id},[d.title])})).concat([h("option",{value:"__articles__"},["مقالات"])]));
     card.appendChild(h("div",{class:"card"},[h("strong",{},["بخش خبری مشخص نیست"]),h("p",{class:"mut"},["برای انتشار، یکی از هفت بخش خبری را انتخاب کنید؛ دپارتمان به‌صورت حدسی تعیین نمی‌شود تا خبر در بخش اشتباه منتشر نشود."]),deskSelect]));
    }
    var bar=h("div",{class:"bar"});
    var canFinalApprove=has(["admin","media_manager","chief_editor","desk_editor"])||(S.user.departmentDeskIds||[]).length>0||a.author_id===S.user.id;
    var mayPublish=canFinalPublish(a);
    if(isBelowMinimum(a)){
     var regen=h("button",{class:"btn regenerate-incomplete-action",type:"button"},["تولید مجدد"]);
     regen.addEventListener("click",function(){
      if(regen.disabled){showFeedback("تولید مجدد در حال انجام است؛ چند لحظه صبر کنید.");return}
      regen.disabled=true;regen.textContent="در حال تولید مجدد…";showFeedback("تولید مجدد آغاز شد؛ پس از تکمیل کنترل‌ها خبر به این فهرست برمی‌گردد.");
      withTimeout(api("/api/drafts/run","POST",{action:"complete_short_draft",article_id:a.id})).then(function(){setNotice("تولید مجدد در گردش کار آغاز شد.");toast("تولید مجدد در گردش کار آغاز شد.");load()}).catch(function(e){actionError(e,regen,"تولید مجدد")});
     });
     if(canFinalApprove)bar.appendChild(regen);else bar.appendChild(h("span",{class:"mut"},["مشاهده بازرس؛ تولید مجدد در اختیار شما نیست."]));
    }else if(!mayPublish){
     bar.appendChild(h("span",{class:"mut awaiting-senior-status"},["در انتظار تأیید نهایی مدیر ارشد"]));
     if(has(["auditor"])&&!has(EDITORIAL_MANAGER_ROLES))bar.appendChild(h("span",{class:"mut"},["مشاهده بازرس؛ تأیید نهایی و انتشار در اختیار شما نیست."]));
    }else{
     var publish=h("button",{class:"btn awaiting-publish-action",type:"button"},["تأیید نهایی و انتشار"]);
     publish.addEventListener("click",function(){
      if(publish.disabled){showFeedback("تأیید و انتشار در حال انجام است؛ چند لحظه صبر کنید.");return}
      if(a.id&&!a.desk_id&&!(deskSelect&&deskSelect.value)){
       showFeedback("بخش خبری مشخص نیست؛ ابتدا یکی از هفت بخش خبری را روی همین کارت انتخاب کنید، سپس دوباره «تأیید نهایی و انتشار» را بزنید.",true);
       if(deskSelect)deskSelect.focus();
       return;
      }
      publish.disabled=true;publish.textContent="در حال تأیید و انتشار…";
      showFeedback("در حال تأیید نهایی و انتشار خبر…");
      function resetPublish(){publish.disabled=false;publish.textContent="تأیید نهایی و انتشار"}
      function doPublish(){
       if(!a.id){
        setNotice("تأیید مدیر رسانه یا سردبیر ثبت شد؛ پرونده خبر هنوز ساخته نشده و تولید آن در گردش کار ادامه می‌یابد. پس از آماده‌شدن، خبر در همین فهرست برای انتشار دیده می‌شود.");
        toast("تأیید ثبت شد؛ تولید خبر در گردش کار ادامه می‌یابد.");load();return;
       }
       withTimeout(api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"published",explicit_publish:true})).then(function(result){
        if(result&&result.status==="waiting_manager"){
         setNotice(result.message||result.reason||"پرونده به صف تأیید نهایی مدیر ارشد، مدیر رسانه یا سردبیر منتقل شد.");
         toast(result.message||"پرونده به صف تأیید نهایی مدیر ارشد، مدیر رسانه یا سردبیر منتقل شد.");load();return;
        }
        var slug=(result&&result.article&&result.article.slug)||a.slug;
        setNotice("خبر منتشر شد",slug,a.title||(q&&(q.article_title||q.radar_title)));
        toast("خبر با موفقیت منتشر شد.");load();
       }).catch(function(e){actionError(e,publish,"تأیید نهایی و انتشار")});
      }
      function approveAndPublish(){
       if(sensitive){
        var slot=has(["media_manager"])?"site_manager":has(["chief_editor"])?"chief_editor":null;
        if(q.chief_decision_by||q.site_manager_decision_by){doPublish();return}
        if(!slot){
         showFeedback("این خبر حساس فقط با تأیید مدیر رسانه یا سردبیر منتشر می‌شود؛ دبیر دپارتمان و نقش‌های دیگر نمی‌توانند آن را تأیید کنند.",true);
         resetPublish();return;
        }
        withTimeout(api("/api/radar/editorial-review/"+encodeURIComponent(q.id)+"/decision","POST",{decision:"approve",slot:slot,note:"تأیید نهایی و انتشار از فهرست منتظر تأیید انتشار ثبت شد."})).then(function(d){
         if(d&&d.complete===false){
          setNotice(d.message||"تأیید شما ثبت شد؛ خبر هنوز منتشر نشده است.");
          toast(d.message||"تأیید شما ثبت شد.");load();return;
         }
         doPublish();
        }).catch(function(e){actionError(e,publish,"تأیید نهایی و انتشار")});
       }else if(a.id){
        // یک لمس: تأیید تحریریه دبیر دپارتمان (جایگزین راستی‌آزمایی
        // ماشینی ناتمام برای خبر عادی منبع‌معتبر) و سپس انتشار از
        // دروازه مشترک. خطای تأیید تحریریه بی‌صدا بلعیده نمی‌شود؛
        // اگر انتشار هم متوقف شود، علت دقیق همان‌جا دیده می‌شود.
        withTimeout(api("/api/articles/"+encodeURIComponent(a.id)+"/editorial-approval","POST",{})).then(doPublish).catch(function(approvalError){
         // خطای ثبت تأیید تحریریه انتشار را متوقف می‌کند؛ doPublish صدا زده نمی‌شود.
         showFeedback("تأیید تحریریه ثبت نشد و انتشار انجام نشد؛ علت: "+((approvalError&&approvalError.message)||"خطای ناشناخته")+" برای تلاش مجدد، دوباره «تأیید نهایی و انتشار» را بزنید.",true);
         resetPublish();
        });
       }else doPublish();
      }
      if(a.id&&!a.desk_id&&deskSelect&&deskSelect.value){
       showFeedback("در حال ثبت دپارتمان انتخاب‌شده…");
       withTimeout(api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{desk_id:deskSelect.value})).then(function(){
        a.desk_id=deskSelect.value;showFeedback("دپارتمان ثبت شد؛ در حال تأیید نهایی و انتشار خبر…");approveAndPublish();
       }).catch(function(e){actionError(e,publish,"تأیید نهایی و انتشار")});
      }else approveAndPublish();
     });
     bar.appendChild(publish);
    }
    var reject=h("button",{class:"btn danger awaiting-reject-action",type:"button"},["رد سوژه"]);
    reject.addEventListener("click",function(){
     if(reject.disabled){showFeedback("رد سوژه در حال انجام است؛ چند لحظه صبر کنید.");return}
     reject.disabled=true;reject.textContent="در حال رد سوژه…";showFeedback("در حال رد سوژه…");
     withTimeout(api("/api/final-approval/reject","POST",{article_id:a.id||null,queue_id:q?q.id:null,workflow_id:w?w.id:null})).then(function(){
      card.remove();S.awaitingPublishCount=Math.max(0,(S.awaitingPublishCount||1)-1);
      setNotice("سوژه رد شد و از فهرست منتظر تأیید انتشار کنار رفت.");
      toast("سوژه رد شد و از فهرست منتظر تأیید انتشار کنار رفت.");load();
     }).catch(function(e){actionError(e,reject,"رد سوژه")});
    });
    if(canFinalApprove&&a.id&&!isBelowMinimum(a)){
     bar.appendChild(regenerateFeedbackControl({articleId:a.id,productionFormat:a.production_format,showFeedback:showFeedback,setNotice:setNotice,load:load,withTimeout:withTimeout,actionError:actionError,successMessage:"تنظیم دوباره مطلب آغاز شد؛ پس از تکمیل، متن تازه در همین فهرست برای بازبینی می‌آید."}));
    }
    if(canFinalApprove&&a.id&&a.content_type!=="article")bar.appendChild(convertFormatControl({articleId:a.id,productionFormat:a.production_format,showFeedback:showFeedback,setNotice:setNotice,load:load,withTimeout:withTimeout}));
    if(canRejectFinal(a.desk_id))bar.appendChild(reject);
    if(a.id&&(canFinalApprove||a.author_id===S.user.id))bar.appendChild(h("button",{class:"btn ghost",type:"button",onclick:function(){openPage("articles","edit",a.id)}},["ویرایش خبر"]));
    if(a.id?canDeleteArticleItem(a):canRejectFinal(a.desk_id))bar.appendChild(deleteItemButton(a.id?{kind:"article",id:a.id,onDone:function(){load()}}:{kind:"queue",queue_id:q?q.id:null,workflow_id:w?w.id:null,onDone:function(){load()}}));
    card.appendChild(bar);
    var awaitingAttach=attachmentControlsFor({article_id:a.id||null,desk_id:a.desk_id,author_id:a.author_id,status:a.status||""},function(){load()},showFeedback);if(awaitingAttach)card.appendChild(awaitingAttach);
    card.appendChild(feedback);
    card.appendChild(unifiedEditorialProgress(a||{},{status:sensitive?"waiting_manager":(w?w.status:"waiting_user")},"final-approval"));
    list.appendChild(card);
    if(a.id&&a.body!==undefined)addDetails(card,a);
   });
  }).catch(fail)
 }
 box.appendChild(notice);box.appendChild(publishedNotice);box.appendChild(list);load();
}

function sourcesView(box){
 var cats=[["official_regulations","رسمی و مقررات"],["judiciary","قوه قضاییه و دادگستری"],["advocacy","وکالت و داوری"],["government_parliament","دولت و مجلس"],["agencies","خبرگزاری‌ها"],["economic","اقتصادی و مالی"],["international","بین‌المللی"],["provincial","استانی"],["other","سایر"]];
 var catLabel={};cats.forEach(function(c){catLabel[c[0]]=c[1]});
 var title=inp("text","نام منبع"),type=h("select",{},[["official","رسمی"],["media","رسانه"],["social","شبکه اجتماعی"],["document","سند"],["other","سایر"]].map(function(x){return h("option",{value:x[0]},[x[1]])}));
 var category=h("select",{},[h("option",{value:""},["تشخیص خودکار دسته"])].concat(cats.map(function(c){return h("option",{value:c[0]},[c[1]])})));
 var url=inp("url","نشانی صفحه اصلی منبع");
 var form=h("form",{class:"card"},[h("strong",{},["ثبت منبع"]),h("p",{class:"mut"},["در بانک منابع فقط نام و نشانی صفحه اصلی منبع ثبت می‌شود و هر منبع یک بار می‌آید؛ پیوند منبع هر خبر زیر همان خبر است. فهرست هر روز خودکار تکمیل و دسته‌بندی می‌شود."]),field("نام منبع",title),field("دسته",category),field("نوع",type),field("نشانی صفحه اصلی",url),h("button",{class:"btn",type:"submit"},["ثبت منبع"])]);
 var summary=h("div",{class:"card"}),search=inp("search","جست‌وجو در بانک منابع"),list=h("div",{});
 var rows=[],counts={},total=0,activeCat="";
 function render(){
  summary.textContent="";
  summary.appendChild(h("strong",{},["دسته‌های منابع — مجموع "+fa(total)+" منبع"]));
  var chips=h("div",{class:"src-cat-grid"});
  function catBox(key,label,count){var on=key?activeCat===key:!activeCat;return h("button",{class:"btn src-cat-box "+(on?"":"ghost"),type:"button","aria-pressed":on?"true":"false",onclick:function(){activeCat=key?(activeCat===key?"":key):"";render()}},[h("span",{class:"src-cat-name"},[label]),h("span",{class:"src-cat-count"},[fa(count)])])}
  chips.appendChild(catBox("","همه",total));
  cats.forEach(function(c){chips.appendChild(catBox(c[0],c[1],counts[c[0]]||0))});
  summary.appendChild(chips);
  var q=search.value.trim();
  var visible=rows.filter(function(x){return (!activeCat||x.category===activeCat)&&(!q||(x.title||"").indexOf(q)>-1||(x.domain||"").indexOf(q.toLowerCase())>-1)});
  list.textContent="";
  if(!visible.length){list.appendChild(h("div",{class:"card"},[h("p",{class:"mut"},["منبعی با این دسته یا جست‌وجو پیدا نشد."])]));return}
  cats.forEach(function(c){
   var inCat=visible.filter(function(x){return x.category===c[0]});
   if(!inCat.length)return;
   list.appendChild(h("div",{class:"card"},[h("strong",{},[c[1]+" — "+fa(counts[c[0]]||0)+" منبع"])]));
   inCat.forEach(function(x){var card=h("div",{class:"card"},[h("div",{class:"row"},[h("strong",{},[x.title]),h("span",{class:"tag"},[catLabel[x.category]||"سایر"])]),h("div",{class:"meta"},[x.url?h("a",{class:"url-text",dir:"ltr",href:x.url,target:"_blank",rel:"noopener"},[x.url]):"بدون نشانی"])]);if(has(EDITORIAL_MANAGER_ROLES))card.appendChild(deleteItemButton({kind:"source",id:x.id,onDone:function(){load()}}));list.appendChild(card)});
  });
 }
 search.addEventListener("input",render);
 function load(){api("/api/sources?limit=500").then(function(d){rows=d.sources||[];counts={};(d.categories||[]).forEach(function(c){counts[c.key]=c.count});if(!d.categories)rows.forEach(function(x){counts[x.category]=(counts[x.category]||0)+1});total=d.total!=null?d.total:rows.length;render()}).catch(fail)}
 form.addEventListener("submit",function(e){e.preventDefault();api("/api/sources","POST",{title:title.value,source_type:type.value,category:category.value,url:url.value}).then(function(){toast("منبع ثبت شد.");title.value="";url.value="";category.value="";load()}).catch(fail)});
 box.appendChild(form);box.appendChild(summary);box.appendChild(h("div",{class:"card"},[field("جست‌وجو",search)]));box.appendChild(list);load()
}
function assignmentsView(box,allowCreate,scope){
 var typeLabels={desk_editor:"دبیر دپارتمان",provincial_liaison:"رابط استانی",reporter:"خبرنگار",professional_reporter:"خبرنگار حرفه‌ای",honorary_reporter:"خبرنگار افتخاری"};
 var priorityLabels={low:"کم",normal:"عادی",high:"بالا",urgent:"فوری"};
 var statusLabels={assigned:"ارجاع‌شده",accepted:"پذیرفته‌شده",in_progress:"در حال انجام",submitted:"تحویل‌شده",revision_requested:"نیازمند اصلاح",completed:"تکمیل‌شده",cancelled:"لغوشده"};
 var provinces=["آذربایجان شرقی","آذربایجان غربی","اردبیل","اصفهان","البرز","ایلام","بوشهر","تهران","چهارمحال و بختیاری","خراسان جنوبی","خراسان رضوی","خراسان شمالی","خوزستان","زنجان","سمنان","سیستان و بلوچستان","فارس","قزوین","قم","کردستان","کرمان","کرمانشاه","کهگیلویه و بویراحمد","گلستان","گیلان","لرستان","مازندران","مرکزی","هرمزگان","همدان","یزد"];
 var canAssign=has(["admin","media_manager","chief_editor","desk_editor"])||has(EDITORIAL_DEPT_ROLES)||(S.user.departmentDeskIds||[]).length>0;
 var deptAssigner=!has(["admin","development_manager","media_manager","chief_editor","managing_director","desk_editor"])&&(has(EDITORIAL_DEPT_ROLES)||(S.user.departmentDeskIds||[]).length>0);
 if(deptAssigner&&scope==="department")scope="reporters";
 var typeOptions=deptAssigner?[["provincial_liaison","رابط استانی"],["professional_reporter","خبرنگار حرفه‌ای"],["honorary_reporter","خبرنگار افتخاری"]]:[["desk_editor","دبیر دپارتمان"],["provincial_liaison","رابط استانی"],["professional_reporter","خبرنگار حرفه‌ای"],["honorary_reporter","خبرنگار افتخاری"]];
 var type=h("select",{},typeOptions.map(function(x){return h("option",{value:x[0]},[x[1]])}));if(deptAssigner||scope==="reporters")type.value="professional_reporter";else if(scope==="department")type.value="desk_editor";
 var user=h("select",{}),assigneeName=inp("text","نام گیرنده (اگر کاربر پنل نیست)"),title=inp("text","عنوان مأموریت"),story=h("select",{}),desk=deskSel("بدون دپارتمان"),province=h("select",{},[h("option",{value:""},["انتخاب استان"])].concat(provinces.map(function(x){return h("option",{value:x},[x])})));
 var priority=h("select",{},[["low","کم"],["normal","عادی"],["high","بالا"],["urgent","فوری"]].map(function(x){return h("option",{value:x[0]},[x[1]])}));priority.value="normal";
 var brief=h("textarea",{rows:"4",placeholder:"شرح مأموریت و خروجی مورد انتظار"}),due=jalaliDateTimePicker({withTime:false,placeholder:"انتخاب مهلت شمسی"});
 var provinceField=field("استان",province);provinceField.hidden=true;
 function matchedAssigneeType(){
  var opt=user.options[user.selectedIndex];
  if(!user.value||!opt)return type.value;
  var roles=String(opt.dataset.roles||"").split(",");
  if(roles.some(function(r){return EDITORIAL_DEPT_ROLES.includes(r)||r==="desk_editor"}))return "desk_editor";
  if(roles.includes("provincial_coordinator")||roles.includes("provincial_reporter"))return "provincial_liaison";
  return opt.dataset.cooperation==="professional"?"professional_reporter":"honorary_reporter";
 }
 function syncAssigneeType(){if(user.value)type.value=matchedAssigneeType();provinceField.hidden=type.value!=="provincial_liaison"}
 type.addEventListener("change",syncAssigneeType);
 user.addEventListener("change",syncAssigneeType);
 var submitBtn=h("button",{class:"btn",type:"submit"},["ثبت و ارجاع مأموریت"]);
 var form=h("form",{class:"card"},[h("strong",{},["ارجاع و اعطای مأموریت"]),h("p",{class:"mut"},[deptAssigner?"دبیر دپارتمان فقط به خبرنگاران و رابطین استانی سفارش کار می‌دهد؛ گیرنده می‌تواند کاربر پنل باشد یا نامش را آزاد بنویسید.":"مأموریت را به دبیر دپارتمان، رابط استانی یا خبرنگار ارجاع دهید؛ گیرنده می‌تواند کاربر پنل باشد یا نامش را آزاد بنویسید."]),field("نوع گیرنده مأموریت",type),field("گیرنده از کاربران پنل",user),field("نام گیرنده",assigneeName),field("عنوان مأموریت",title),field("شرح و دستور کار",brief),field("دپارتمان",desk),provinceField,field("اولویت",priority),field("مهلت (شمسی)",due.node),field("سوژه مرتبط",story),submitBtn]);
 var list=h("div",{});
 // ارجاع ورودی سردبیر به دپارتمان برای دبیر همان دپارتمان در همین
 // بخش دیده و پیگیری می‌شود (دستور شهرام، ۶ دی ۱۴۰۵)؛ سفارش‌های
 // خروجی او به خبرنگاران و رابطین استانی بخش جدا دارد.
 function assignmentCard(a,incoming){
   var mine=a.assigned_by===S.user.id||a.assigned_to===S.user.id;
   var meta=[(typeLabels[a.assignee_type]||"گیرنده")+": "+(a.assignee_name||"گیرنده نامشخص"),a.desk_title||"بدون دپارتمان"];
   if(a.assigned_by_name)meta.push("ارجاع‌دهنده: "+a.assigned_by_name);
   if(a.created_at)meta.push("تاریخ ارجاع: "+fdate(a.created_at));
   if(a.province)meta.push("استان "+a.province);
   meta.push("اولویت: "+(priorityLabels[a.priority]||"اولویت نامشخص"));
   meta.push(a.due_at?"مهلت: "+fdate(a.due_at):"بدون مهلت");
   meta.push("وضعیت: "+(statusLabels[a.status]||"وضعیت نامشخص"));
   var children=[h("strong",{},[a.title||a.story_title||"مأموریت تحریریه"]),h("p",{},[a.brief]),h("div",{class:"meta"},meta)];
   if(mine||incoming){
    var allowed=(has(["admin","media_manager","chief_editor","desk_editor"])||incoming)?Object.keys(statusLabels):["accepted","in_progress","submitted"];
    if(!allowed.includes(a.status))allowed=[a.status].concat(allowed);
    var st=h("select",{},allowed.map(function(k){return h("option",{value:k},[statusLabels[k]||"وضعیت نامشخص"])}));
    st.value=a.status;
    st.addEventListener("change",function(){st.disabled=true;api("/api/assignments/"+encodeURIComponent(a.id),"PATCH",{status:st.value}).then(function(){toast("وضعیت مأموریت به‌روز شد: "+(statusLabels[st.value]||"وضعیت نامشخص"));load()}).catch(function(e){fail(e);st.value=a.status}).then(function(){st.disabled=false})});
    children.push(field("تغییر وضعیت",st));
   }
   if(has(EDITORIAL_MANAGER_ROLES.concat(["desk_editor"]))||a.assigned_by===S.user.id||(S.user.departmentDeskIds||[]).includes(a.desk_id))children.push(deleteItemButton({kind:"assignment",id:a.id,onDone:function(){load()}}));
   if(incoming&&deptAssigner){
    var orderBtn=h("button",{class:"btn ghost",type:"button"},["سفارش کار به خبرنگار یا رابط استانی برای این ارجاع"]);
    orderBtn.addEventListener("click",function(){title.value=a.title||a.story_title||"";brief.value=a.brief||"";if(a.desk_id)desk.value=a.desk_id;if(a.story_idea_id)story.value=a.story_idea_id;form.scrollIntoView({behavior:"smooth",block:"start"});toast("فرم سفارش کار با شرح ارجاع ورودی آماده شد؛ گیرنده را انتخاب و ثبت کنید.")});
    children.push(orderBtn);
   }
   return h("div",{class:"card"},children);
 }
 function load(){api("/api/assignments?limit=100").then(function(d){list.textContent="";var all=d.assignments||[];
  if(deptAssigner){
   var myDesks=S.user.departmentDeskIds||[];
   var incoming=all.filter(function(a){return a.assignee_type==="desk_editor"&&a.assigned_by!==S.user.id&&(myDesks.includes(a.desk_id)||a.assigned_to===S.user.id)});
   var outgoing=all.filter(function(a){return !incoming.includes(a)&&(["reporter","professional_reporter","honorary_reporter","provincial_liaison"].includes(a.assignee_type)||a.assigned_to===S.user.id)});
   list.appendChild(h("h3",{},["ارجاع‌های ورودی سردبیر به دپارتمان شما"]));
   if(!incoming.length)list.appendChild(h("div",{class:"card"},[h("p",{class:"mut"},["ارجاع ورودی تازه‌ای از سردبیر به دپارتمان شما نیست."])]));
   incoming.forEach(function(a){list.appendChild(assignmentCard(a,true))});
   list.appendChild(h("h3",{},["سفارش‌های کار شما به خبرنگاران و رابطین استانی"]));
   if(!outgoing.length)list.appendChild(h("div",{class:"card"},[h("p",{class:"mut"},["هنوز سفارش کاری ثبت نشده است؛ با فرم بالای همین صفحه به خبرنگار یا رابط استانی سفارش کار بدهید."])]));
   outgoing.forEach(function(a){list.appendChild(assignmentCard(a,false))});
   return;
  }
  var rows=all.filter(function(a){return scope==="department"?a.assignee_type==="desk_editor":scope==="reporters"?([ "reporter","professional_reporter","honorary_reporter","provincial_liaison"].includes(a.assignee_type)||a.assigned_to===S.user.id):true});
  if(!rows.length){list.appendChild(h("div",{class:"card"},[h("strong",{},["هنوز مأموریتی ثبت نشده است."]),h("p",{class:"mut"},["با فرم بالای همین صفحه، نخستین مأموریت را به دبیر دپارتمان، رابط استانی یا خبرنگار ارجاع دهید."])]));return}
  rows.forEach(function(a){list.appendChild(assignmentCard(a,false))});
 }).catch(fail)}
 if(canAssign&&allowCreate){
  Promise.all([api("/api/assignments/assignees"),api("/api/story-ideas?limit=100")]).then(function(r){user.appendChild(h("option",{value:""},[deptAssigner?"انتخاب خبرنگار یا رابط استانی":"انتخاب خبرنگار حرفه‌ای یا افتخاری"]));(r[0].assignees||[]).forEach(function(x){var o=h("option",{value:x.id},[x.display_name+" — "+x.cooperation_label+(x.role_titles?" — "+x.role_titles:"")]);o.dataset.cooperation=x.cooperation_type;o.dataset.roles=x.role_codes||"";user.appendChild(o)});story.appendChild(h("option",{value:""},["بدون سوژه مرتبط"]));(r[1].story_ideas||[]).forEach(function(x){story.appendChild(h("option",{value:x.id},[x.title]))});}).catch(fail);
  form.addEventListener("submit",function(e){e.preventDefault();if(!user.value&&!assigneeName.value.trim()){toast("گیرنده مأموریت را از کاربران پنل انتخاب کنید یا نامش را بنویسید.");return}if(!brief.value.trim()){toast("شرح و دستور کار مأموریت الزامی است.");return}syncAssigneeType();if(type.value==="provincial_liaison"&&!province.value){toast("برای رابط استانی، استان را انتخاب کنید.");return}submitBtn.disabled=true;submitBtn.textContent="در حال ثبت مأموریت…";api("/api/assignments","POST",{assignee_type:matchedAssigneeType(),assigned_to:user.value,assignee_name:assigneeName.value.trim(),title:title.value.trim(),story_idea_id:story.value,desk_id:desk.value,province:type.value==="provincial_liaison"?province.value:"",priority:priority.value,brief:brief.value.trim(),due_at:due.valueDate()||null}).then(function(){toast("مأموریت ثبت و ارجاع شد.");title.value="";brief.value="";assigneeName.value="";due.clear();load()}).catch(fail).then(function(){submitBtn.disabled=false;submitBtn.textContent="ثبت و ارجاع مأموریت"})});
  box.appendChild(form);
 }else if(allowCreate){
  box.appendChild(h("div",{class:"card"},[h("p",{class:"mut"},["ارجاع مأموریت تازه با مدیر، سردبیر یا دبیر دپارتمان است؛ مأموریت‌های شما در فهرست زیر دیده می‌شود و وضعیتشان را همان‌جا به‌روز کنید."])]));
 }
 box.appendChild(list);load()
}

function chatView(box){
 if(S.chatTimer){clearInterval(S.chatTimer);S.chatTimer=null}
 var contacts=h("div",{class:"chat-contacts"}),thread=h("div",{class:"chat-thread"}),compose=h("form",{class:"chat-compose"}),entry=h("textarea",{rows:"2",placeholder:"پیام خود را بنویسید…"}),send=h("button",{class:"btn",type:"submit"},["ارسال"]),active="",contactRows=[];
 function queueRead(){try{return JSON.parse(localStorage.getItem("fasl3-message-outbox")||"[]")}catch(e){return []}}
 function queueWrite(q){try{localStorage.setItem("fasl3-message-outbox",JSON.stringify(q))}catch(e){}}
 function drawContacts(){contacts.textContent="";contactRows.forEach(function(p){contacts.appendChild(h("button",{class:"btn "+(active===p.id?"":"ghost"),type:"button",style:"text-align:right",onclick:function(){active=p.id;drawContacts();loadMessages()}},[p.display_name]))})}
 function renderMessages(rows){
  thread.textContent="";
  rows.forEach(function(m){thread.appendChild(h("div",{class:"chat-msg "+(m.sender_id===S.user.id?"mine":"" )},[m.body,h("div",{class:"meta",style:"margin-top:5px"},[fdate(m.created_at)+(m.pending?" — در انتظار اتصال":"")])]))});
  queueRead().filter(function(m){return m.recipient_id===active}).forEach(function(m){thread.appendChild(h("div",{class:"chat-msg mine"},[m.body,h("div",{class:"meta"},["در صف ارسال آفلاین"])]))});
  thread.scrollTop=thread.scrollHeight;
 }
 function loadMessages(){if(!active)return;api("/api/messages?with="+encodeURIComponent(active)).then(function(d){renderMessages(d.messages||[])}).catch(function(){renderMessages([])})}
 async function syncQueue(){
  if(!navigator.onLine)return;var q=queueRead(),left=[];
  for(var m of q){try{await api("/api/messages","POST",{recipient_id:m.recipient_id,body:m.body})}catch(e){left.push(m)}}
  queueWrite(left);if(active)loadMessages();
 }
 if(S.chatOnlineHandler)window.removeEventListener("online",S.chatOnlineHandler);S.chatOnlineHandler=syncQueue;window.addEventListener("online",S.chatOnlineHandler);
 compose.addEventListener("submit",function(e){e.preventDefault();var body=entry.value.trim();if(!active||!body)return;
  if(!navigator.onLine){var q=queueRead();q.push({recipient_id:active,body:body,created_at:new Date().toISOString()});queueWrite(q);entry.value="";loadMessages();toast("پیام ذخیره شد و پس از اتصال ارسال می‌شود.");return}
  send.disabled=true;api("/api/messages","POST",{recipient_id:active,body:body}).then(function(){entry.value="";loadMessages()}).catch(function(err){var q=queueRead();q.push({recipient_id:active,body:body,created_at:new Date().toISOString()});queueWrite(q);entry.value="";toast("ارتباط برقرار نشد؛ پیام در صف ارسال نگهداری شد.");}).finally(function(){send.disabled=false});
 });
 compose.appendChild(entry);compose.appendChild(send);
 box.appendChild(h("p",{class:"mut"},["گفت‌وگوی داخلی با همکاران مجاز. در قطع اینترنت، پیام در دستگاه نگهداری و پس از اتصال همگام می‌شود؛ دریافت پیام‌های تازه نیازمند اتصال است."]));
 box.appendChild(h("div",{class:"chat-layout"},[h("div",{class:"card"},[h("strong",{},["همکاران"]),contacts]),h("div",{class:"card"},[h("div",{class:"row"},[h("strong",{},["گفت‌وگو"]),h("span",{class:"tag"},[navigator.onLine?"آنلاین":"آفلاین"])]),thread,compose])]));
 api("/api/messages/contacts").then(function(d){contactRows=d.contacts||[];drawContacts();if(contactRows.length){active=contactRows[0].id;drawContacts();loadMessages()}else thread.appendChild(h("p",{class:"mut"},["هنوز همکار مجازی برای گفت‌وگو در دسترس نیست."]))}).catch(fail);
 syncQueue();S.chatTimer=setInterval(function(){if(active&&navigator.onLine)loadMessages();syncQueue()},12000);
}

function dashboardView(box){
 var canUse=has(["admin","media_manager","chief_editor","desk_editor","reporter","researcher","auditor"])||(S.user.departmentDeskIds||[]).length>0,wrap=h("div",{}),refresh=h("button",{class:"btn ghost",type:"button"},["به‌روزرسانی آمار"]),alertIcons=h("span",{class:"ai-alert-icons"}),alertDetail=h("div",{class:"ai-alert-popover"});
 function load(){wrap.textContent="در حال دریافت آمار تحریریه…";api("/api/dashboard/summary").then(function(d){wrap.textContent="";var s=d.summary||{};
  alertIcons.textContent="";alertDetail.textContent="";alertDetail.dataset.provider="";alertIcons.appendChild(alertDetail);var aiTaskLabels={writing:"خبرنویسی",analysis:"گزارش تحلیلی",vision:"بررسی بصری تصویر",image:"تولید تصویر",default:"رادار و کار سبک"};var aiStatus=(s.ai_provider_status&&s.ai_provider_status.length)?s.ai_provider_status:(s.ai_alerts||[]).map(function(al){return{provider:al.provider,provider_label:al.provider_label,state:"quota_cooldown",state_label:"سهمیه تمام",last_error_at:al.last_seen_at,last_task:al.last_task,fallback_state:al.fallback_state,last_error:al.last_error}});aiStatus.forEach(function(al){var short=al.provider==="fableai"?"FableAI":al.provider==="gemini"?"Gemini":al.provider==="groq"?"Groq":al.provider==="cloudflare"?"Workers AI":(al.provider_label||al.provider);var available=al.state==="available";var icon=h("button",{class:"ai-alert-icon"+(available?" available":""),type:"button","aria-expanded":"false",title:short+" — "+al.state_label,"aria-label":short+"، "+al.state_label},[h("span",{class:"ai-alert-glyph","aria-hidden":"true"},[available?"✓":"⚠"]),h("span",{},[short]),h("span",{},[al.state_label])]);icon.addEventListener("click",function(){var open=alertDetail.dataset.provider===al.provider;alertDetail.textContent="";alertDetail.dataset.provider=open?"":al.provider;alertIcons.querySelectorAll(".ai-alert-icon").forEach(function(b){b.setAttribute("aria-expanded","false")});if(open)return;icon.setAttribute("aria-expanded","true");var lines=[];if(al.cooldown_until)lines.push("پایان خنک‌سازی: "+fdateTime(al.cooldown_until));if(al.last_success_at)lines.push("آخرین موفقیت: "+fdateTime(al.last_success_at));if(al.last_error_at)lines.push("آخرین خطا: "+fdateTime(al.last_error_at)+(al.last_task?" · "+(aiTaskLabels[al.last_task]||al.last_task):""));alertDetail.appendChild(h("section",{class:"ai-alert-detail",role:"status"},[h("strong",{},[(available?"✓ ":"⚠ ")+short+" — "+al.state_label]),h("p",{},[lines.join(" · ")||"وضعیت جاری ثبت نشده است."]),al.fallback_state?h("p",{class:"mut"},[al.fallback_state]):null,al.last_error?h("details",{},[h("summary",{},["متن خطای ارائه‌دهنده"]),h("p",{class:"ai-alert-raw"},[al.last_error])]):null]))});alertIcons.appendChild(icon)});if(s.manager_review!==undefined)S.managerReviewCount=Number(s.manager_review||0);if(s.awaiting_publish!==undefined){S.awaitingPublishCount=Number(s.awaiting_publish||0);S.awaitingPublishFromServer=true}var scopeNote=s.department_only?"در دپارتمان شما":s.own_only?"مطالب و پرونده‌های شما":"همه تحریریه";var data=[["مطالب منتشرشده",s.published,"articles:published_all","منتشرشده و اصلاح‌شده؛ "+scopeNote],["پیش‌نویس‌ها",s.drafts,"articles:draft","فقط وضعیت پیش‌نویس؛ "+scopeNote],["مطالب در گردش بررسی",s.in_review,"articles:in_review","راستی‌آزمایی، تدوین، سئو و آماده انتشار؛ "+scopeNote],["پرونده سوژه در انتظار تصمیم",s.open_ideas,"ideas","ثبت‌شده یا تریاژشده؛ پیش از تأیید تولید"],["خبرهای تازه رادار",s.radar_new,"radar","تازه‌های ۴۸ ساعت اخیرِ قابل انتخاب"],[s.department_only?"ارجاعات باز دپارتمان":"مأموریت‌های باز من",s.my_assignments,"assignments","مأموریت‌های بازِ ثبت‌شده"]];data.push(["منتظر تأیید انتشار",s.awaiting_publish,"finalapproval","مطلب آماده یا در گردشِ منتظر تأیید نهایی؛ "+scopeNote]);if(has(EDITORIAL_MANAGER_ROLES))data.push(["صف مدیر",s.manager_review,"editorialreview","فقط موارد قابل اقدامِ در انتظار تصمیم مدیر"]);var grid=h("div",{class:"dashboard-metrics"});
  var metricIcons={"مطالب منتشرشده":"articles","پیش‌نویس‌ها":"publication","مطالب در گردش بررسی":"factcheck","پرونده سوژه در انتظار تصمیم":"ideas","خبرهای تازه رادار":"radar","منتظر تأیید انتشار":"finalapproval","صف مدیر":"editorialreview"};data.forEach(function(x){var ico=navIcon(metricIcons[x[0]]||"assignments");ico.classList.add("dashboard-metric-icon");grid.appendChild(h("button",{class:"dashboard-metric",type:"button",onclick:function(){if(x[2]==="ideas")openPage("ideas","list","open");else if(String(x[2]).indexOf("articles:")===0)openArticlesList(String(x[2]).slice(9));else if(x[2]==="radar"||x[2]==="editorialreview"||x[2]==="finalapproval")openPage(x[2],"view");else setTab("assignments")}},[ico,h("span",{class:"mut"},[x[0]]),h("strong",{class:"dashboard-metric-value"},[fa(x[1]||0)]),x[3]?h("span",{class:"dashboard-metric-def"},[x[3]]):null]))});wrap.appendChild(grid);
  var selSec=h("section",{class:"card selected-process"},[h("h3",{},["پروسه سوژه‌های انتخاب‌شده"]),h("p",{class:"mut"},["در حال دریافت پروسه سوژه‌ها…"])]);wrap.appendChild(selSec);
  api("/api/dashboard/selected-process").then(function(d){var items=d.items||[];selSec.textContent="";selSec.appendChild(h("h3",{},["پروسه سوژه‌های انتخاب‌شده ("+fa(d.active_count||0)+" فعال"+(d.truncated?"؛ نمایش "+fa(d.shown_count||items.length)+" مورد نخست":"")+")"]));
   if(!items.length){selSec.appendChild(h("p",{class:"mut"},["سوژه انتخاب‌شده‌ای در پروسه نیست."]));return}
   items.forEach(function(it){var card=h("div",{class:"selected-process-item",style:"border:1px solid #d7e0ec;border-radius:12px;padding:10px;margin:8px 0"});
    card.appendChild(h("strong",{},[it.title]));
    card.appendChild(h("p",{class:"mut"},[it.desk_title+" · مرحله: "+it.stage_label+(it.queue_position?" · جایگاه در صف: "+fa(it.queue_position):"")+" · "+fa(it.minutes_in_stage||0)+" دقیقه در این مرحله"]));
    card.appendChild(h("p",{class:"mut"},["انتخاب: "+(it.selected_by||"نامشخص")+" · "+fdateTime(it.selected_at)]));
    var bar=h("div",{style:"height:8px;background:#e5edf7;border-radius:99px;overflow:hidden"});bar.appendChild(h("div",{style:"height:100%;width:"+Math.max(0,Math.min(100,it.progress||0))+"%;background:#013765"}));card.appendChild(bar);
    if(it.blocker)card.appendChild(h("p",{style:"color:#b3261e"},["علت توقف: "+it.blocker]));
    card.appendChild(h("p",{class:"mut"},["گام بعد: "+it.next_step]));
    var btn=h("button",{class:"btn ghost",type:"button"},["پرونده سوژه"]);btn.onclick=function(){openPage("ideas","detail",it.idea_id)};card.appendChild(btn);
    if(it.article_id){var eb=h("button",{class:"btn ghost",type:"button"},["ویرایشگر خبر"]);eb.onclick=function(){openPage("articles","edit",it.article_id)};card.appendChild(eb)}
    if(it.stage==="legal_fix"&&it.article_id){card.appendChild(legalContinueButton(it.article_id,null,load))}
    if(it.stage==="stopped"&&it.workflow_id&&it.radar_item_id){var rb=h("button",{class:"btn selected-resume-action",type:"button"},["ادامه پردازش"]);rb.onclick=function(){rb.disabled=true;rb.textContent="در حال ادامه پردازش…";api("/api/drafts/run","POST",{action:"resume_stalled",radar_item_id:it.radar_item_id,workflow_id:it.workflow_id,retry_of:true}).then(function(){toast("ادامه پردازش آغاز شد.");load()}).catch(function(e){rb.disabled=false;rb.textContent="ادامه پردازش";fail(e)})};card.appendChild(rb)}
    if(canDeleteIdeaItem(it))card.appendChild(deleteItemButton({kind:"idea",id:it.idea_id,onDone:function(){load()}}));
    var selectedAttach=attachmentControlsFor({article_id:it.article_id||null,desk_id:it.desk_id,author_id:it.article_author_id||null,article_status:it.article_status||""},function(){load()});if(selectedAttach)card.appendChild(selectedAttach);
    selSec.appendChild(card)})}).catch(function(){selSec.appendChild(h("p",{class:"mut"},["دریافت پروسه سوژه‌ها ناموفق بود؛ آمار را به‌روزرسانی کنید."]))});
  var desks=Array.isArray(s.by_desk)?s.by_desk:null;
  var statsIncomplete=!desks||!desks.length||desks.some(function(x){return !x||!x.title||x.published_count===undefined||x.published_count===null||!Number.isFinite(Number(x.published_count))});
  if(statsIncomplete){wrap.appendChild(h("section",{class:"dashboard-chart"},[h("strong",{},["گزارش آماری خبرهای منتشرشده همه بخش‌ها و دپارتمان‌ها"]),h("p",{class:"mut"},["داده آماری ناقص است"])]));return}
  var publishedTotal=desks.reduce(function(sum,x){return sum+Number(x.published_count)},0),max=Math.max(1,...desks.map(function(x){return Number(x.published_count)}));
  var overallPublished=!s.department_only&&s.published!==undefined&&s.published!==null&&Number.isFinite(Number(s.published))?Number(s.published):null;
  var statsMismatch=overallPublished!==null&&overallPublished!==publishedTotal;
  var chart=h("section",{class:"dashboard-chart"});chart.appendChild(h("div",{class:"dashboard-chart-head"},[h("strong",{},["گزارش آماری خبرهای منتشرشده همه بخش‌ها و دپارتمان‌ها"]),h("span",{class:"tag"},["جمع بخش‌ها: "+fa(publishedTotal)+(overallPublished!==null?" از کل "+fa(overallPublished):"")])]));
  if(statsMismatch)chart.appendChild(h("p",{class:"mut"},["داده آماری ناقص است: جمع بخش‌ها "+fa(publishedTotal)+" با کل منتشرشده "+fa(overallPublished)+" تطبیق ندارد؛ اختلاف "+fa(Math.abs(overallPublished-publishedTotal))+" مطلب در بخش‌های آماری دیده نمی‌شود."]));
  var chartColors=["#013765","#daa521","#23966b","#8061ca","#2394a8","#d45a68","#1769d2","#8a6d1b","#60748f"],cursor=0,segments=[];
  desks.forEach(function(x,i){var n=Number(x.published_count),share=publishedTotal?n/publishedTotal*100:0;if(share>0){segments.push(chartColors[i%chartColors.length]+" "+cursor+"% "+(cursor+share)+"%");cursor+=share}});
  var pie=h("div",{class:"pie-chart",role:"img","aria-label":"نمودار دایره‌ای سهم هر بخش از خبرهای منتشرشده",style:"background:"+(segments.length?"conic-gradient("+segments.join(",")+")":"#e5edf7")},[h("div",{class:"pie-center"},[h("strong",{},[fa(publishedTotal)]),h("span",{},["منتشرشده"])])]);
  var legend=h("div",{class:"pie-legend"});
  desks.forEach(function(x,i){var n=Number(x.published_count),share=publishedTotal?n/publishedTotal*100:0,shareText=fa(share.toFixed(share>0&&share<10?1:0)).replace(".","٫")+"٪";legend.appendChild(h("div",{class:"pie-legend-item"},[h("span",{class:"pie-dot",style:"background:"+chartColors[i%chartColors.length]}),h("span",{},[x.title]),h("strong",{},[fa(n)]),h("span",{class:"pie-percent"},[shareText])]))});
  var pieCard=h("section",{class:"stats-card"},[h("h3",{},["نمودار دایره‌ای سهم بخش‌ها"]),h("div",{class:"pie-wrap"},[pie]),legend]);
  var columns=h("div",{class:"column-chart",role:"img","aria-label":"نمودار ستونی شمار خبرهای منتشرشده هر دپارتمان"});
  desks.forEach(function(x,i){var n=Number(x.published_count),pct=n/max*100;columns.appendChild(h("div",{class:"column-item"},[h("strong",{class:"column-value"},[fa(n)]),h("div",{class:"column-track"},[h("span",{class:"column-bar",style:"height:"+pct+"%;background:"+chartColors[i%chartColors.length]})]),h("span",{class:"column-label"},[x.title])]))});
  var columnCard=h("section",{class:"stats-card"},[h("h3",{},["نمودار ستونی شمار منتشرشده‌ها"]),columns]);
  chart.appendChild(h("div",{class:"stats-charts"},[pieCard,columnCard]));wrap.appendChild(chart);
  wrap.appendChild(h("p",{class:"mut"},["آمار خبرهای منتشرشده همه بخش‌ها و دپارتمان‌ها برای هر نقش تحریریه نمایش داده می‌شود؛ سایر شمارنده‌ها متناسب با سطح دسترسی حساب‌اند."]));
 }).catch(fail)}
 refresh.addEventListener("click",load);
 var actions=h("div",{class:"bar"},[]);
 if(canUse)actions.appendChild(h("button",{class:"btn",type:"button",onclick:function(){setTab("publication")}},["تولید خبر"]));
 actions.appendChild(refresh);alertIcons.appendChild(alertDetail);actions.appendChild(alertIcons);
 box.appendChild(actions);box.appendChild(wrap);load();
}

function aiUsageView(box){
 var wrap=h("div",{}),refresh=h("button",{class:"btn ghost",type:"button"},["به‌روزرسانی"]);
 // نمایش مبلغ فقط با دو رقم اعشار؛ دقت محاسبه و مقدار ذخیره‌شده دست‌نخورده می‌ماند.
 function money(value){return "$"+Number(value||0).toFixed(2)}
 function metric(label,value,note){return h("div",{class:"card",style:"margin:0;min-width:150px"},[h("span",{class:"mut"},[label]),h("strong",{style:"display:block;font-size:24px;margin-top:5px"},[value]),note?h("small",{class:"mut"},[note]):null])}
 function load(){
  wrap.textContent="در حال دریافت گزارش مصرف هوش مصنوعی…";
  api("/api/admin/ai-usage").then(function(d){
   wrap.textContent="";
   var t=d.totals||{},c=d.config||{},cards=h("div",{style:"display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px"});
   cards.appendChild(metric("هزینه تخمینی امروز",money(t.today_cost),"بر اساس تعرفه اعلامی FableAI"));
   cards.appendChild(metric("هزینه تخمینی ماه جاری",money(t.month_cost),"از ابتدای ماه شمسی"));
   cards.appendChild(metric("هزینه تخمینی ثبت‌شده",money(t.total_cost),"از "+(t.first_seen?fdate(t.first_seen):"زمان فعال‌سازی")));
   cards.appendChild(metric("مانده از سقف "+fa(c.spend_limit_usd||50)+" دلاری",money(Math.max(0,(Number(c.spend_limit_usd)>0?Number(c.spend_limit_usd):50)-Number(t.total_cost||0))),"از شروع ثبت؛ موجودی واقعی کیف پول نیست · نگهبان ساعتی "+money(c.hourly_guard_usd||3)));
   cards.appendChild(metric("تعداد درخواست‌ها",fa(t.calls||0),"امروز: "+fa(t.today_calls||0)+" · ماه: "+fa(t.month_calls||0)));
   cards.appendChild(metric("درخواست‌های جایگزین",fa(t.fallback_calls||0),"موفق با استفاده از موتور جایگزین"));
   wrap.appendChild(cards);
   var cfg=h("div",{class:"card",style:"margin-top:12px"});
   cfg.appendChild(h("strong",{},["تنظیمات فعال موتور هوش مصنوعی"]));
   cfg.appendChild(h("p",{},["مسیر خودکار: Gemini 3.6 "+(c.gemini_enabled?"روشن":"خاموش")+" ← Groq "+(c.groq_enabled?"روشن":"خاموش")+(c.groq_configured?"":" (کلید Groq هنوز ثبت نشده)")+" ← Workers AI"]));
   cfg.appendChild(h("p",{},["Claude پولی فقط انتخابی دستی برای مورد مهم است ("+(c.claude_enabled?"در دسترس":"خاموش")+ ") و هیچ کار خودکاری آن را صدا نمی‌زند."]));
   cfg.appendChild(h("p",{},["مدل اصلی: "+c.default_model+" · Groq: "+(c.groq_model||"")+" · Claude دستی خبر: "+c.writing_model+" · تحلیل: "+c.analysis_model]));
   var switches=h("div",{class:"bar",style:"display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"});
   var geminiToggle=h("button",{class:"btn "+(c.gemini_enabled?"":"ghost"),type:"button"},["Gemini: "+(c.gemini_enabled?"خاموش‌کردن":"روشن‌کردن")]);
   var groqToggle=h("button",{class:"btn "+(c.groq_enabled?"":"ghost"),type:"button"},["Groq: "+(c.groq_enabled?"خاموش‌کردن":"روشن‌کردن")]);
   var claudeToggle=h("button",{class:"btn "+(c.claude_enabled?"":"ghost"),type:"button"},["Claude دستی: "+(c.claude_enabled?"خاموش‌کردن":"روشن‌کردن")]);
   function saveProviderSettings(next){geminiToggle.disabled=true;groqToggle.disabled=true;claudeToggle.disabled=true;api("/api/admin/ai-provider-settings","POST",next).then(load).catch(function(e){alert(e.message||"ذخیره تنظیمات انجام نشد");load()})}
   geminiToggle.addEventListener("click",function(){saveProviderSettings({gemini_enabled:!c.gemini_enabled,groq_enabled:!!c.groq_enabled,claude_enabled:c.claude_enabled})});
   groqToggle.addEventListener("click",function(){saveProviderSettings({gemini_enabled:c.gemini_enabled,groq_enabled:!c.groq_enabled,claude_enabled:c.claude_enabled})});
   claudeToggle.addEventListener("click",function(){saveProviderSettings({gemini_enabled:c.gemini_enabled,groq_enabled:!!c.groq_enabled,claude_enabled:!c.claude_enabled})});
   switches.appendChild(geminiToggle);switches.appendChild(groqToggle);switches.appendChild(claudeToggle);cfg.appendChild(switches);
   cfg.appendChild(h("p",{class:"mut"},["توکن ورودی: "+fa(t.input_tokens||0)+" · خروجی: "+fa(t.output_tokens||0)+" · درخواست‌های بدون هزینه قابل محاسبه: "+fa(t.unpriced_calls||0)]));
   wrap.appendChild(cfg);
   var table=h("div",{class:"card",style:"margin-top:12px;overflow-x:auto"},[h("strong",{},["تفکیک مصرف بر اساس مدل و نوع کار"])]);
   var rows=d.breakdown||[];
   if(!rows.length)table.appendChild(h("p",{class:"mut"},["هنوز فراخوانی ثبت‌شده‌ای وجود ندارد. آمار از اولین درخواست پس از فعال‌شدن این قابلیت شروع می‌شود."]));
   else{
    var tbl=h("table",{style:"width:100%;border-collapse:collapse;min-width:650px;margin-top:10px"});
    var head=h("tr",{});["موتور و مدل","نوع کار","درخواست","توکن ورودی/خروجی","هزینه تخمینی","Fallback"].forEach(function(label){head.appendChild(h("th",{style:"text-align:right;padding:8px;border-bottom:1px solid var(--line)"},[label]))});tbl.appendChild(head);
    rows.forEach(function(row){
     var tr=h("tr",{});
     [row.provider+" · "+row.model,({default:"رادار و کار سبک",writing:"خبرنویسی",analysis:"تحلیل حقوقی"}[row.task]||row.task),fa(row.calls||0),fa(row.input_tokens||0)+" / "+fa(row.output_tokens||0),row.provider==="fableai"&&row.unpriced_calls===0?money(row.total_cost):"ثبت نشده",fa(row.fallback_calls||0)].forEach(function(value){tr.appendChild(h("td",{style:"padding:8px;border-bottom:1px solid var(--line);vertical-align:top"},[String(value)]))});
     tbl.appendChild(tr);
    });
    table.appendChild(tbl);
   }
   wrap.appendChild(table);
   wrap.appendChild(h("p",{class:"mut",style:"margin-top:10px"},["هزینه‌ها تخمینی‌اند: نرخ هر مدل طبق صفحه رسمی FableAI و بر مبنای مجموع توکن‌های ورودی، خروجی و کش محاسبه شده‌اند؛ هزینه ثابت کوچک هر درخواست در این برآورد نیست. هزینه Workers AI در این جمع لحاظ نشده است. ارقام گذشته از تاریخ شروع ثبت قابل بازیابی نیستند و «مانده» موجودی واقعی کیف پول FableAI نیست. برای عدد قطعی، صفحه Usage حساب FableAI ملاک است."]));
  }).catch(function(e){wrap.textContent="دریافت گزارش مصرف ناموفق بود: "+(e.message||"خطای نامشخص")});
 }
 refresh.addEventListener("click",load);
 box.appendChild(h("div",{class:"bar"},[refresh]));box.appendChild(wrap);load();
}


function technicalRestoreView(box){
 var datePicker=jalaliDateTimePicker({withTime:false,placeholder:"انتخاب تاریخ شمسی"}),refresh=h("button",{class:"btn ghost",type:"button"},["بررسی تاریخ"]),backup=h("button",{class:"btn ghost",type:"button"},["دریافت نسخه پشتیبان تنظیمات"]),preview=h("div",{class:"card",style:"margin-top:12px"}),history=h("div",{class:"card",style:"margin-top:12px"}),status=h("div",{class:"card",style:"margin-top:12px"});
 datePicker.setIso(new Date().toISOString());
 function stateLabel(v){return v?"روشن":"خاموش"}
 function downloadBackup(){
  backup.disabled=true;backup.textContent="در حال آماده‌سازی…";
  api("/api/admin/technical-restore/export").then(function(data){
   var blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),a=h("a",{href:url,download:"fasl3-technical-settings-backup-"+new Date().toISOString().slice(0,10)+".json"});
   document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);toast("نسخه پشتیبان تنظیمات دریافت شد.");
  }).catch(function(e){alert(e.message||"تهیه نسخه پشتیبان انجام نشد.")}).finally(function(){backup.disabled=false;backup.textContent="دریافت نسخه پشتیبان تنظیمات"});
 }
 function load(){
  preview.textContent="در حال بررسی نسخه‌های ثبت‌شده…";history.textContent="";status.textContent="";
  api("/api/admin/technical-restore?date="+encodeURIComponent(datePicker.valueDate())).then(function(d){
   preview.textContent="";
   preview.appendChild(h("strong",{},["وضعیت تنظیمات فنی در تاریخ انتخاب‌شده"]));
   preview.appendChild(h("p",{class:"mut"},[d.selected?"آخرین نسخه ثبت‌شده تا پایان این روز: "+fdate(d.selected.created_at):"برای این تاریخ سابقه‌ای ثبت نشده است."]));
   if(d.current){
    preview.appendChild(h("p",{},["وضعیت فعلی موتورهای هوش مصنوعی"]));
    [["Gemini",d.current.gemini_enabled],["Groq",d.current.groq_enabled],["Claude دستی",d.current.claude_enabled]].forEach(function(x){preview.appendChild(h("p",{class:"mut"},[x[0]+" : "+stateLabel(x[1])]));});
   }
   if(d.selected&&d.selected.config){
    var cfg=d.selected.config;
    preview.appendChild(h("p",{style:"font-weight:700;margin-top:14px"},["نسخه انتخاب‌شده"]));
    [["Gemini",cfg.gemini_enabled],["Groq",cfg.groq_enabled],["Claude دستی",cfg.claude_enabled]].forEach(function(x){preview.appendChild(h("p",{},[x[0]+" : "+stateLabel(x[1])]));});
    var restore=h("button",{class:"btn danger",type:"button"},["بازگردانی این نسخه"]);
    restore.addEventListener("click",function(){
     if(!confirm("فقط وضعیت روشن/خاموش موتورهای هوش مصنوعی با نسخه "+fdate(d.selected.created_at)+" جایگزین شود؟ قبل از اجرا نسخه فعلی ذخیره می‌شود. این عملیات نسخه Worker یا داده‌های خبری را تغییر نمی‌دهد."))return;
     restore.disabled=true;
     api("/api/admin/technical-restore","POST",{snapshot_id:d.selected.id,confirm:"بازگردانی تنظیمات فنی"}).then(function(result){toast(result.message||"تنظیمات بازگردانی شد.");load()}).catch(function(e){restore.disabled=false;alert(e.message||"بازگردانی انجام نشد.")});
    });
    preview.appendChild(restore);
   }
   history.appendChild(h("strong",{},["سوابق نسخه‌های فنی"]));
   if(!d.history||!d.history.length)history.appendChild(h("p",{class:"mut"},["برای این تاریخ نسخه‌ای ثبت نشده است."]));
   else d.history.forEach(function(x){
    var labels={"initial-baseline":"نسخه پایه اولیه","settings-change-before":"پشتیبان پیش از تغییر","settings-change-after":"پس از تغییر تنظیمات","pre-restore-safety":"پشتیبان اضطراری پیش از بازگردانی","daily-snapshot":"نسخه پشتیبان روزانه"};
    history.appendChild(h("div",{style:"padding:8px 0;border-bottom:1px solid var(--line)"},[h("strong",{},[fdate(x.created_at)]),h("p",{class:"mut"},[labels[x.source]||"نسخه تنظیمات"]) ]));
   });
   status.appendChild(h("strong",{},["دامنه بازیابی و وضعیت اجزا"]));
   status.appendChild(h("p",{},["تنظیمات موتورهای هوش مصنوعی: نسخه‌بندی خودکار هنگام تغییر و یک نسخه روزانه؛ بازگردانی از همین صفحه."]));
   status.appendChild(h("p",{},["نسخه کد Worker: تاریخچه نسخه‌ها در Cloudflare و کد منبع در GitHub نگهداری می‌شود؛ انتخاب و استقرار نسخه قبلی هنوز از این پنل خودکار نشده است."]));
   status.appendChild(h("p",{},["پایگاه داده D1: قابلیت Time Travel خود Cloudflare مستقل از این نسخه تنظیمات است؛ بازگردانی کل D1 از این صفحه فعال نشده تا داده‌های جدید یا اخبار منتشرشده ناخواسته حذف نشوند."]));
   status.appendChild(h("p",{class:"mut"},["کلیدهای محرمانه در نسخه پشتیبان قرار نمی‌گیرند و هیچ کلید یا رمز عبوری صادر نمی‌شود."]));
  }).catch(function(e){preview.textContent=e.message||"دریافت سوابق انجام نشد."});
 }
 box.appendChild(h("div",{class:"card"},[
  h("strong",{},["مرکز بازیابی فنی فصل سوم"]),
  h("p",{},["تاریخ را با تقویم شمسی انتخاب کنید تا آخرین نسخه ثبت‌شده تنظیمات فنی تا پایان آن روز نمایش داده شود. بازگردانی فقط با تأیید صریح مدیر سامانه انجام می‌شود."]),
  h("label",{},["تاریخ بازیابی"]),datePicker.node,
  h("div",{class:"bar",style:"margin-top:12px"},[refresh,backup])
 ]));
 box.appendChild(preview);box.appendChild(history);box.appendChild(status);
 refresh.addEventListener("click",load);backup.addEventListener("click",downloadBackup);load();
}
function analyticsView(box){
 var wrap=h("div",{}),range=h("select",{},[h("option",{value:"7"},["۷ روز اخیر"]),h("option",{value:"30"},["۳۰ روز اخیر"]),h("option",{value:"90"},["۹۰ روز اخیر"])]),refresh=h("button",{class:"btn ghost",type:"button"},["به‌روزرسانی آمار"]);
 function table(title,rows,labels){
  var card=h("div",{class:"card"},[h("strong",{},[title])]);
  if(!rows||!rows.length){card.appendChild(h("p",{class:"mut"},["در این بازه داده‌ای ثبت نشده است."]));return card}
  var body=h("div",{style:"display:grid;gap:8px"});
  rows.forEach(function(row,i){var label=labels(row),value=Number(row.views||0);body.appendChild(h("div",{class:"row",style:"border-bottom:1px solid var(--line);padding:6px 0"},[h("span",{},[(i+1)+". "+label]),h("strong",{},[fa(value)])]))});
  card.appendChild(body);return card
 }
 function load(){
  wrap.textContent="در حال گردآوری آمار بازدیدکنندگان و مطالب…";
  api("/api/analytics/summary?days="+encodeURIComponent(range.value)).then(function(d){
   wrap.textContent="";
   var t=d.totals||{},c=d.content||{};
   var metrics=[["بازدید صفحات",t.views],["بازدیدکنندگان یکتا",t.visitors],["نشست‌های تقریبی روزانه",t.sessions],["کشورهای ثبت‌شده",t.countries],["بازدید صفحات خبر",t.article_views],["خبرهای منتشرشده",c.published]];
   var grid=h("div",{style:"display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:10px"});
   metrics.forEach(function(x){grid.appendChild(h("div",{class:"card",style:"margin:0"},[h("span",{class:"mut"},[x[0]]),h("strong",{style:"font-size:25px"},[fa(x[1]||0)])]))});
   wrap.appendChild(grid);
   wrap.appendChild(h("p",{class:"mut"},["آمار از زمان فعال‌شدن سامانه ثبت می‌شود. IP خام ذخیره نمی‌شود؛ شناسه بازدیدکننده با هش یک‌طرفه از IP و مشخصات کلی مرورگر ساخته می‌شود. کشور فقط به‌صورت تجمیعی ثبت می‌شود و داده رویدادها پس از ۹۰ روز پاک می‌شوند. شمار بازدیدکننده یکتا تقریبی است و ممکن است به‌دلیل اینترنت اشتراکی یا تغییر IP دقیق نباشد."]));
   var daily=h("div",{class:"card"},[h("strong",{},["روند روزانه بازدید"])]),max=Math.max(1,...(d.daily||[]).map(x=>Number(x.views||0)));
   (d.daily||[]).forEach(function(x){var pct=Math.max(2,Math.round(Number(x.views||0)/max*100));daily.appendChild(h("div",{style:"display:grid;grid-template-columns:78px 1fr 54px;gap:8px;align-items:center"},[h("span",{class:"mut"},[x.event_date]),h("div",{style:"height:10px;background:var(--surface2);border-radius:8px;overflow:hidden"},[h("div",{style:"height:100%;width:"+pct+"%;background:var(--accent);border-radius:8px"})]),h("strong",{},[fa(x.views)])]))});
   wrap.appendChild(daily);
   var countryNames={IR:"ایران",DE:"آلمان",US:"آمریکا",GB:"بریتانیا",TR:"ترکیه",CA:"کانادا",AE:"امارات",FR:"فرانسه",NL:"هلند",IQ:"عراق",AF:"افغانستان"};
   var two=h("div",{style:"display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px"});
   two.appendChild(table("مخاطبان بر اساس کشور",d.countries||[],function(x){return (countryNames[x.country]||x.country)+" — "+fa(x.visitors||0)+" مخاطب"}));
   two.appendChild(table("منابع ورود",d.sources||[],function(x){return ({direct:"ورود مستقیم",search:"موتور جست‌وجو",social:"شبکه اجتماعی",referral:"ارجاع از سایت دیگر",campaign:"پیوند تبلیغاتی/کمپین",internal:"بازدید از صفحات داخلی سایت"}[x.traffic_source]||x.traffic_source)+" — "+fa(x.visitors||0)+" مخاطب"}));
   two.appendChild(table("سایت‌های ارجاع‌دهنده",d.referrers||[],function(x){return x.host}));
   two.appendChild(table("نوع دستگاه",d.devices||[],function(x){return ({mobile:"موبایل",desktop:"رایانه",tablet:"تبلت",bot:"ربات"}[x.device_type]||x.device_type)}));
   two.appendChild(table("صفحات پربازدید",d.pages||[],function(x){return x.path+" — "+fa(x.visitors||0)+" مخاطب"}));
   two.appendChild(table("خبرهای پربازدید",d.articles||[],function(x){return x.title+" ("+(x.desk_title||"بدون دپارتمان")+") — "+fa(x.visitors||0)+" مخاطب"}));
   two.appendChild(table("عملکرد دپارتمان‌ها",d.desks||[],function(x){return x.title+" — "+fa(x.visitors||0)+" مخاطب"}));
   wrap.appendChild(two);
   wrap.appendChild(h("p",{class:"mut"},["وضعیت محتوا: "+fa(c.total||0)+" مطلب ثبت‌شده؛ "+fa(c.drafts||0)+" پیش‌نویس؛ "+fa(c.fact_check||0)+" در راستی‌آزمایی؛ "+fa(c.approved||0)+" در انتظار تأیید نهایی."]));
  }).catch(function(e){wrap.textContent="دریافت گزارش ناموفق بود: "+(e.message||"خطای نامشخص");fail(e)})
 }
 range.addEventListener("change",load);refresh.addEventListener("click",load);
 box.appendChild(h("div",{class:"bar"},[range,refresh]));box.appendChild(wrap);load();
}

function radarView(box){
 var wrap=h("div",{}),tabs=h("div",{class:"radar-tabs"}),activeDesk="rights",pickedRadar={},batchButtonRef=null,bulkDeleteRef=null,diag=h("button",{class:"btn ghost",type:"button"},["گزارش فنی رادار"]),aiTest=h("button",{class:"btn ghost",type:"button"},["آزمایش اتصال هوش مصنوعی"]),diagBox=h("div",{}),items=h("div",{});
 var departments=[{id:"rights",ai:"citizenship",title:"حقوق شهروندی"},{id:"society",ai:"society",title:"حقوق و جامعه"},{id:"education-public",ai:"education",title:"آموزش حقوقی"},{id:"economy",ai:"business",title:"حقوق کسب‌وکار و اقتصاد"},{id:"multimedia",ai:"multimedia",title:"چندرسانه‌ای"},{id:"world",ai:"international",title:"بین‌الملل"},{id:"daily-report",ai:"daily-report",title:"گزارش روز"}];var assignedIds=S.user.departmentDeskIds||[];if(assignedIds.length&&!has(["admin","media_manager","chief_editor","desk_editor"]))departments=departments.filter(function(d){return S.desks.some(function(x){return x.code===d.id&&assignedIds.includes(x.id)})});if(!departments.length)departments=[{id:"rights",ai:"citizenship",title:"دپارتمان تخصیص‌یافته"}];var sections=departments.concat([{id:"other",ai:"other",title:"سایر سوژه‌ها"}]);
 function headline(item,index){
  var card=h("article",{class:"card",style:"margin-bottom:10px"});if(canSelectSubject(item)&&(item.status==="new"||item.status==="promoted")&&item.editorial_classification!=="blocked"){var pick=h("input",{type:"checkbox"});pick.checked=!!pickedRadar[item.id];pick.addEventListener("change",function(){if(pick.checked)pickedRadar[item.id]=true;else delete pickedRadar[item.id];var n=Object.keys(pickedRadar).filter(function(id){return !!pickedRadar[id]}).length;if(batchButtonRef){batchButtonRef.textContent="تدوین خبرهای انتخاب‌شده ("+fa(n)+") و مشاهده متن";batchButtonRef.disabled=!n}if(bulkDeleteRef){bulkDeleteRef.textContent="حذف گروهی سوژه‌های انتخاب‌شده ("+fa(n)+")";bulkDeleteRef.disabled=!n}});card.appendChild(h("label",{class:"row",style:"justify-content:flex-start;gap:8px;margin-bottom:8px"},[pick,"انتخاب برای تدوین خبر"]));}
  var head=h("button",{type:"button",class:"radar-headline",style:"display:block;width:100%;text-align:right;background:transparent;border:0;color:var(--text);font:inherit;font-weight:800;line-height:1.9;cursor:pointer;padding:0"},[(index+1)+". "+item.title]);
  var detail=h("div",{style:"display:none;margin-top:12px"});
  head.addEventListener("click",function(){var open=detail.style.display!=="none";detail.style.display=open?"none":"block";head.setAttribute("aria-expanded",String(!open))});
  var tags=h("div",{class:"row",style:"flex-wrap:wrap;gap:6px;margin-top:8px"});
  tags.appendChild(h("span",{class:"tag"},[item.geography_label||"جغرافیای نامشخص"]));
  tags.appendChild(h("span",{class:"tag"},[item.trend_label||"بدون داده روند"]));
  var scoreNum=Number(item.ai_score);tags.appendChild(h("span",{class:"tag"},[(item.ai_scored_at===null||item.ai_scored_at===undefined||item.ai_score===null||item.ai_score===undefined||item.ai_score===""||!Number.isFinite(scoreNum)?"در انتظار ارزیابی":"اهمیت "+fa(scoreNum)+"/۱۰۰")]));
  tags.appendChild(h("span",{class:"tag"},[fa(item.trend_sources||1)+" منبع با تیتر مشابه"]));
  card.appendChild(head);card.appendChild(tags);
  var when=item.published_at?("انتشار منبع: "+fdateTime(item.published_at)):(item.discovered_at?("ورود به رادار: "+fdateTime(item.discovered_at)):"");
  if(when)card.appendChild(h("div",{class:"meta",style:"margin-top:8px"},[when]));
  detail.appendChild(h("p",{},[item.ai_summary||item.summary||"برای این سوژه هنوز شرح تکمیلی دریافت نشده است."]));
  if(item.original_title&&item.original_title!==item.title)detail.appendChild(h("p",{class:"mut"},["عنوان اصلی: "+item.original_title]));
  if(item.ai_reason)detail.appendChild(h("p",{class:"mut"},["دلیل اولویت: "+item.ai_reason]));
  detail.appendChild(h("p",{class:"meta"},[(item.source_title||"منبع نامشخص")+" | "+(item.desk_title||"دپارتمان تعیین‌نشده")+" | "+fdateTime(item.published_at||item.discovered_at)]));
  if(item.item_url&&/^https?:\/\//i.test(String(item.item_url)))detail.appendChild(h("a",{href:item.item_url,target:"_blank",rel:"noopener noreferrer"},["مشاهده متن کامل در منبع اصلی"]));
  var workflowLabel=item.article_status==="published"?"خبر منتشر شده":item.article_status==="draft"?"پیش‌نویس ساخته شده؛ در انتظار راستی‌آزمایی":item.article_status==="fact_check"?"در مرحله راستی‌آزمایی":item.article_status==="editing"?"در مرحله ویرایش":item.article_status==="seo_review"?"در بررسی سئو":item.article_status==="approved"?"آماده انتشار":item.editorial_status==="manager_review"?"متوقف برای بررسی مدیر":item.status==="promoted"?"سوژه تأیید شده؛ آماده شروع تدوین":"آماده انتخاب";
  if(item.status==="promoted"||item.article_id){
   detail.appendChild(unifiedEditorialProgress({id:item.article_id||null,article_id:item.article_id,status:item.article_status||"",idea_status:item.status,editorial_status:item.editorial_status},{status:item.editorial_status==="manager_review"?"waiting_manager":""},"radar"));
   detail.appendChild(h("p",{class:"tag"},[workflowLabel]));
   if(item.queue_reason)detail.appendChild(h("p",{class:"mut"},["دلیل: "+item.queue_reason]));
   var wfPlace=item.article_status==="published"?"محل: سایت (منتشر شده)":item.editorial_status==="manager_review"?"محل: پوشه بازبینی مدیر":item.article_id?"محل: مدیریت مطالب":item.status==="promoted"?"محل: آماده تدوین در صف تحریریه":"";
   if(wfPlace)detail.appendChild(h("p",{class:"mut"},[wfPlace]));
   if(item.article_id){
    detail.appendChild(h("p",{class:"mut"},["شناسه مطلب: "+item.article_id]));
    detail.appendChild(h("button",{class:"btn",type:"button",onclick:function(){openArticleFile(item.article_id,item.article_status)}},["ورود به پرونده خبر"]));
   }else if(canSelectSubject(item)&&item.status==="promoted"&&item.article_status!=="published"&&item.article_status!=="archived"&&item.editorial_status!=="manager_review"){
    var resumeFormat=productionFormatField(item.production_format);detail.appendChild(resumeFormat.node);
    var resume=h("button",{class:"btn",type:"button"},["تأیید و شروع تدوین خبر"]);
    resume.addEventListener("click",function(){
     resume.disabled=true;resume.textContent="در حال بررسی گردش…";
     selectSubject(item.id,draftOnlyPublicationInput(resumeFormat.value())).then(function(out){
      if(!out.selection.shouldStartDraft){toast("این سوژه قبلاً انتخاب شده و گردش آن در وضعیت "+out.selection.status+" است.");load();return}
      toast("ادامه گردش درخواست شد.");load();
     }).catch(function(e){fail(e);resume.disabled=false;resume.textContent="تلاش دوباره برای تدوین خبر"});
    });
    detail.appendChild(resume);
   }
  }else{
   if(item.ai_desk_code==="other")detail.appendChild(h("p",{class:"mut"},["دسته‌بندی خودکار: سایر سوژه‌ها؛ تصمیم تبدیل به سوژه با شماست."]));
   if(item.ai_desk_code==="uncertain"||item.ai_score===null||item.ai_score===undefined)detail.appendChild(h("p",{class:"mut"},["در انتظار ارزیابی یا تعیین دپارتمان؛ تصمیم تبدیل به سوژه با شماست."]));
   {
    var approveFormat=productionFormatField(item.production_format);if(canSelectSubject(item))detail.appendChild(approveFormat.node);
    var approve=h("button",{class:"btn",type:"button"},["تأیید سوژه و تدوین خبر در قالب فصل سوم"]);
    approve.addEventListener("click",function(){
     approve.disabled=true;approve.textContent="در حال ثبت انتخاب سوژه…";
     selectSubject(item.id,draftOnlyPublicationInput(approveFormat.value())).then(function(out){
      if(!out.selection.shouldStartDraft){toast("این سوژه قبلاً انتخاب شده است؛ گردش موجود حفظ شد و دوباره ساخته نشد.");load();return}
      var result=out.result;
      if(result&&(result.queued||Number(result.created||0)>0))toast("مرحله اول ثبت شد؛ پردازش تدوین طبق گردش موجود ادامه می‌یابد.");
      else throw new Error(result&&result.daily_limit_reached?"سقف روزانه تولید خبر تکمیل شده است.":(result&&(result.error||result.message))||"درخواست تدوین انجام نشد.");
      approve.textContent="سوژه انتخاب شد";load();
     }).catch(function(e){fail(e);approve.disabled=false;approve.textContent="تلاش دوباره برای انتخاب سوژه"});
    });
    if(canSelectSubject(item))detail.appendChild(approve);
    if(canDismissRadar(item)){
     var reject=h("button",{class:"btn ghost",type:"button",style:"margin-right:8px"},["رد سوژه"]);
     reject.addEventListener("click",function(){
      reject.disabled=true;api("/api/radar/items/"+encodeURIComponent(item.id)+"/dismiss","POST",{}).then(function(){toast("سوژه رد شد.");load()}).catch(function(e){fail(e);reject.disabled=false});
     });
     detail.appendChild(reject);
    }
   }
  }
  if(canDismissRadar(item)&&item.status!=="dismissed"&&!item.article_id){
   var cardReject=deleteItemButton({kind:"radar",id:item.id,onDone:function(){load()}});cardReject.style.marginTop="8px";
   card.appendChild(cardReject);
  }
  card.appendChild(detail);return card;
 }
 function load(){
  wrap.textContent="در حال دریافت سوژه‌های فعال رادار…";items.textContent="";
  api("/api/radar/items?active=1&limit=100&offset=0").then(function(r){
   var recent=r.items||[],radarCounts=r.countsByDesk||{},totalActive=Number(r.total||recent.length),nextOffset=Number(r.nextOffset||recent.length);
   // مرتب‌سازی بر پایه زمان انتشار منبع، تازه‌ترین اول (دستور شهرام)؛
   // اگر زمان انتشار نباشد زمان ورود به رادار مبناست. مسدود آخر فهرست
   // می‌ماند و حساس نشان تأیید دوگانه دارد؛ امتیاز فقط نشان کارت است.
   var classificationRank={standard:0,manager_review:1,blocked:2},itemTime=function(x){return Date.parse(x.published_at||x.discovered_at||"")||0};
   var scoreOf=function(x){var n=Number(x.ai_score);return x.ai_score===null||x.ai_score===undefined||x.ai_score===""||!Number.isFinite(n)?null:n};recent.sort(function(a,b){var sa=scoreOf(a),sb=scoreOf(b);return (classificationRank[a.editorial_classification]||0)-(classificationRank[b.editorial_classification]||0)||((sa===null)-(sb===null))||((sb||0)-(sa||0))||itemTime(b)-itemTime(a)});
   wrap.textContent="";tabs.textContent="";items.textContent="";
   var deskFor=function(x){if(x.ai_desk_code==="other")return "other";if(x.ai_desk_code==="uncertain")return "";var sourceIdMap={"desk-rights":"rights","desk-society":"society","desk-education-public":"education-public","desk-economy":"economy","desk-multimedia":"multimedia","desk-world":"world"},sourceCodeMap={"rights":"rights","citizenship":"rights","department-citizenship":"rights","society":"society","law-society":"society","education-public":"education-public","education":"education-public","public-education":"education-public","economy":"economy","business":"economy","business-economy":"economy","multimedia":"multimedia","multimedia-social":"multimedia","world":"world","international":"world"};var found=departments.find(function(d){return d.ai===x.ai_desk_code});if(found)return found.id;var byId=sourceIdMap[x.source_desk_id];if(byId&&departments.some(function(d){return d.id===byId}))return byId;var byCode=sourceCodeMap[x.source_desk_code];if(byCode&&departments.some(function(d){return d.id===byCode}))return byCode;return ""};
   var draw=function(){tabs.textContent="";items.textContent="";
    sections.forEach(function(d){var n=Number(radarCounts[d.ai]||0);tabs.appendChild(h("button",{class:"btn radar-tab-box "+(activeDesk===d.id?"":"ghost"),type:"button","aria-pressed":activeDesk===d.id?"true":"false",onclick:function(){activeDesk=d.id;draw()}},[h("span",{class:"radar-tab-name"},[d.title]),h("span",{class:"radar-tab-count"},[fa(n)])]))});
    var dept=sections.find(function(d){return d.id===activeDesk})||sections[0],selected=recent.filter(function(x){return deskFor(x)===dept.id}),selectedTotal=Number(radarCounts[dept.ai]||0);
    items.appendChild(h("div",{class:"row"},[h("strong",{},[dept.title]),h("span",{class:"tag"},[fa(selectedTotal)+" خبر رادار؛ "+fa(selected.length)+" مورد بارگذاری‌شده"])]));var eligible=selected.filter(function(x){return canSelectSubject(x)&&(x.status==="new"||x.status==="promoted")&&x.editorial_classification!=="blocked"});var pickedCount=Object.keys(pickedRadar).filter(function(id){return !!pickedRadar[id]}).length;var batchButton=h("button",{class:"btn",type:"button"},["تدوین خبرهای انتخاب‌شده ("+fa(pickedCount)+") و مشاهده متن"]);batchButtonRef=batchButton;var batchFormat=productionFormatField("news");var selectVisible=h("button",{class:"btn ghost",type:"button"},["انتخاب همه سوژه‌های این دپارتمان"]);selectVisible.addEventListener("click",function(){var all=eligible.length&&eligible.every(function(x){return !!pickedRadar[x.id]});eligible.forEach(function(x){if(all)delete pickedRadar[x.id];else pickedRadar[x.id]=true});draw()});batchButton.disabled=!pickedCount;batchButton.addEventListener("click",async function(){
     var ids=Object.keys(pickedRadar).filter(function(id){return pickedRadar[id]});
     if(!ids.length)return;
     batchButton.disabled=true;selectVisible.disabled=true;
     var ok=0,existing=0,bad=[];
     for(var id of ids){
      try{
       var out=await selectSubject(id,draftOnlyPublicationInput(batchFormat.value()));
       if(out.selection.shouldStartDraft){
        var result=out.result;
        if(result&&(result.queued||Number(result.created||0)>0))ok++;else throw new Error((result&&(result.message||result.error))||"تدوین شروع نشد");
       }else existing++;
       delete pickedRadar[id];
      }catch(e){bad.push({id:id,message:e.message||"خطای نامشخص"})}
     }
     toast("ثبت مرحله اول و درخواست تدوین: "+fa(ok)+"، از قبل انتخاب‌شده: "+fa(existing)+"، ناموفق: "+fa(bad.length),bad.length>0);
     S.articleWorkflowFocus=true;openPage("articles","list");
    });var bulkDelete=h("button",{class:"btn danger",type:"button"},["حذف گروهی سوژه‌های انتخاب‌شده ("+fa(pickedCount)+")"]);bulkDeleteRef=bulkDelete;bulkDelete.disabled=!pickedCount;bulkDelete.addEventListener("click",function(){
     var ids=Object.keys(pickedRadar).filter(function(id){return pickedRadar[id]});
     if(!ids.length)return;
     if(!confirm(fa(ids.length)+" سوژه انتخاب‌شده از رادار حذف شود؟ سوژه دارای مقاله، گردش فعال، مأموریت باز، تصمیم تأیید یا پرونده دستی حفظ و گزارش می‌شود."))return;
     bulkDelete.disabled=true;bulkDelete.textContent="در حال حذف گروهی…";
     api("/api/radar/items/bulk-dismiss","POST",{ids:ids}).then(function(out){
      (out.dismissed_ids||[]).forEach(function(id){delete pickedRadar[id]});
      toast("حذف گروهی: "+fa(out.dismissed||0)+" سوژه حذف شد؛ "+fa(out.skipped_count||0)+" مورد حفظ شد.",(out.skipped_count||0)>0);
      load();
     }).catch(function(e){fail(e);bulkDelete.disabled=false;bulkDelete.textContent="حذف گروهی سوژه‌های انتخاب‌شده ("+fa(ids.length)+")"});
    });if(canSelectSubject(null)){items.appendChild(batchFormat.node);items.appendChild(h("div",{class:"bar"},canDismissRadar()?[selectVisible,batchButton,bulkDelete]:[selectVisible,batchButton]))}
    if(!selected.length)items.appendChild(h("p",{class:"mut"},["در حال حاضر سوژه فعالی برای این دپارتمان ثبت نشده است."]));
    selected.forEach(function(x,i){items.appendChild(headline(x,i))});
    var uncategorized=recent.filter(function(x){return !deskFor(x)});if(uncategorized.length){var pending=h("details",{class:"card"},[h("summary",{},["در انتظار ارزیابی و تعیین دپارتمان: کل "+fa(Number(radarCounts.uncertain||0))+" خبر؛ از آن‌ها "+fa(uncategorized.length)+" مورد بارگذاری شده است"])]);uncategorized.forEach(function(x,i){pending.appendChild(headline(x,i))});items.appendChild(pending)}
    if(nextOffset<totalActive){var more=h("button",{class:"btn ghost",type:"button"},["بارگذاری ۱۰۰ سوژه بعدی"]);more.addEventListener("click",function(){more.disabled=true;more.textContent="در حال دریافت…";api("/api/radar/items?active=1&limit=100&offset="+encodeURIComponent(nextOffset)).then(function(page){recent=recent.concat(page.items||[]);nextOffset=Number(page.nextOffset||nextOffset);totalActive=Number(page.total||totalActive);radarCounts=page.countsByDesk||radarCounts;draw()}).catch(function(e){more.disabled=false;more.textContent="تلاش دوباره برای بارگذاری";fail(e)})});items.appendChild(more)}
   };if(!recent.some(function(x){return deskFor(x)==="rights"})){var first=sections.find(function(d){return Number(radarCounts[d.ai]||0)>0});if(first)activeDesk=first.id}draw();wrap.appendChild(h("p",{class:"mut"},["تعداد کل خبرهای تازه رادار: "+fa(totalActive)+"؛ سایر سوژه‌ها: "+fa(radarCounts.other||0)+"؛ نیازمند تعیین دپارتمان: "+fa(radarCounts.uncertain||0)+"."]));
  }).catch(function(e){wrap.textContent="دریافت رادار ناموفق بود: "+(e.message||"خطای نامشخص");fail(e)});
 }
 aiTest.addEventListener("click",function(){
  aiTest.disabled=true;aiTest.textContent="در حال آزمون سرویس…";
  api("/api/radar/ai-diagnostic","POST",{}).then(function(d){
   var lines=["وضعیت موتور هوش مصنوعی مجاز: "+(d.configured?"تنظیم شده":"تنظیم نشده"),"مدل: "+(d.model||"نامشخص"),"وضعیت پاسخ سرویس: "+(d.providerStatus||"بدون پاسخ"),"مدت پاسخ: "+(d.elapsedMs==null?"نامشخص":fa(d.elapsedMs)+" میلی‌ثانیه"),"پاسخ آزمایشی: "+(d.probeText||"ندارد"),"علت یا خطا: "+(d.error||"اتصال برقرار است؛ این آزمون هیچ داده‌ای را تغییر نمی‌دهد.")];
   diagBox.textContent="";
   diagBox.appendChild(h("div",{class:"card"},[h("strong",{},["نتیجه آزمایش اتصال هوش مصنوعی؛ بدون تغییر داده‌ها"]),h("pre",{style:"white-space:pre-wrap;overflow-wrap:anywhere;font:12px/2 system-ui;margin:0"},[lines.join("\n")])]));
  }).catch(function(e){diagBox.textContent="آزمون ناموفق بود: "+(e.message||"خطای نامشخص");fail(e)}).finally(function(){aiTest.disabled=false;aiTest.textContent="آزمایش اتصال هوش مصنوعی"});
 });
 diag.addEventListener("click",function(){
  diag.disabled=true;diag.textContent="در حال تهیه گزارش…";diagBox.textContent="در حال خواندن وضعیت واقعی داده‌ها…";
  api("/api/radar/diagnostics").then(function(d){
   diagBox.textContent="";
   if(!d.ok)throw new Error(d.error||"گزارش فنی دریافت نشد.");
   var t=d.totals||[],parts=[
    "ده اجرای اخیر رادار:",
    (d.recentExecutions||[]).map(function(x){return x.started_at+" | "+x.execution_type+" | منابع: "+fa(x.sources_checked)+"/"+fa(x.source_count)+" | خوراک: "+fa(x.feed_items_seen)+" | درج تازه: "+fa(x.inserted_items)+" | تکراری: "+fa(x.duplicate_items)+" | دسته‌بندی: "+fa(x.ai_scored)+" | خطا: "+fa(x.errors)+" | "+fa(x.duration_ms)+" میلی‌ثانیه"}).join("\n"),
    "",
    "کل سوژه‌ها: "+fa(t.all_items||0),
    "سوژه‌های فعال: "+fa(t.active_items||0),
    "فعال‌های ارزیابی‌شده: "+fa(t.scored_active||0),
    "فعال‌های دارای دپارتمان هوش مصنوعی: "+fa(t.assigned_active||0),
    "فعال‌های فاقد منبع: "+fa(t.missing_source||0),
    "در صف دسته‌بندی: "+fa(d.pending||0),
    "ارزیابی‌شده ولی بدون دپارتمان: "+fa(d.stalledWithoutDesk||0),
    "",
    "تفکیک وضعیت‌ها:",
    (d.status||[]).map(function(x){return x.status+": "+fa(x.count)}).join("\n"),
    "",
    "تفکیک دپارتمان هوش مصنوعی / میز منبع:",
    (d.deskBreakdown||[]).map(function(x){return (x.ai_desk_code||"بدون دسته‌بندی")+" / "+(x.source_desk_code||"نامشخص")+" ("+(x.source_desk_id||"بدون میز")+") : "+fa(x.count)}).join("\n"),
    "",
    "صف بررسی تحریریه:",
    (d.reviewQueue||[]).map(function(x){return x.status+" / "+x.classification+": "+fa(x.count)}).join("\n"),
    "",
    "نمونه سوژه‌های بدون دپارتمان:",
    (d.unassignedSamples||[]).map(function(x){return "• "+x.title+" | وضعیت: "+x.status+" | کد هوش مصنوعی: "+(x.ai_desk_code||"خالی")+" | ارزیابی: "+(x.ai_scored_at||"ندارد")+" | میز منبع: "+(x.source_desk_code||"نامشخص")+" | منبع: "+(x.source_title||"ندارد")}).join("\n")
   ];
   diagBox.appendChild(h("div",{class:"card"},[h("strong",{},["گزارش فنی رادار؛ فقط برای مدیر کل"]),h("pre",{style:"white-space:pre-wrap;overflow-wrap:anywhere;font:12px/2 system-ui;margin:0"},[parts.join("\n")])]));
  }).catch(function(e){diagBox.textContent="تهیه گزارش ناموفق بود: "+(e.message||"خطای نامشخص");fail(e)}).finally(function(){diag.disabled=false;diag.textContent="گزارش فنی رادار"});
 });
 box.appendChild(h("h2",{},["رادار سوژه‌ها بر اساس دپارتمان‌های فصل سوم"]));
 box.appendChild(h("p",{class:"mut"},["خبرهای تازه ۴۸ ساعت اخیر با درجه اهمیت هرکدام نشان داده می‌شوند؛ امتیازگرفته‌ها نخست و به ترتیب اهمیت‌اند و تبدیل هر خبر به سوژه تصمیم شماست. مورد در انتظار ارزیابی پنهان نمی‌شود."]));
 box.appendChild(h("p",{class:"mut"},["رادار به‌صورت خودکار و طبق زمان‌بندی سامانه اجرا می‌شود؛ اجرای دستی و دسته‌بندی دستی برای کاربران غیرفعال است."]));box.appendChild(h("div",{class:"bar"},[diag,aiTest]));box.appendChild(diagBox);box.appendChild(wrap);box.appendChild(tabs);box.appendChild(items);load();
}
function telegramView(box){
 var desk=deskSel("انتخاب بخش خبری"),chat=inp("text","شناسه عددی گروه یا @نام‌کانال"),list=h("div",{}),diagnostics=h("div",{}),diagBtn=h("button",{class:"btn ghost",type:"button"},["بررسی وضعیت واقعی اتصال تلگرام"]),found=h("select",{},[h("option",{value:""} ,["ابتدا گروه‌ها را شناسایی کنید"])]),discover=h("button",{class:"btn ghost",type:"button"},["شناسایی گروه‌های تلگرام"]),setup=h("button",{class:"btn",type:"button"},["راه‌اندازی ربات و منو"]),useFound=h("button",{class:"btn",type:"button"},["اتصال گروه انتخاب‌شده"]);
 var form=h("form",{class:"card"},[h("strong",{},["اتصال گروه تلگرام به بخش خبری"]),field("بخش خبری",desk),field("شناسه گروه یا کانال (ورود دستی)",chat),h("p",{class:"mut"},["ربات باید عضو گروه باشد و اجازه ارسال پیام داشته باشد. توکن ربات فقط در تنظیمات محرمانه Cloudflare نگهداری می‌شود."]),h("button",{class:"btn",type:"submit"},["ذخیره مقصد"])]);
 function saveTarget(id){
  if(!desk.value){toast("ابتدا بخش خبری را انتخاب کنید.",true);return}
  api("/api/radar/telegram-channels","POST",{desk_id:desk.value,chat_id:id}).then(function(){chat.value="";toast("گروه به بخش خبری متصل شد.");load()}).catch(fail)
 }
 diagBtn.addEventListener("click",function(){
  diagBtn.disabled=true;diagBtn.textContent="در حال بررسی تلگرام…";diagnostics.textContent="در حال دریافت گزارش اتصال…";
  api("/api/radar/telegram-diagnostics").then(function(d){
   diagnostics.textContent="";
   diagnostics.appendChild(h("div",{class:"card"},[
    h("strong",{},["گزارش فنی اتصال تلگرام"]),
    h("p",{},["نام ربات: "+(d.bot&&d.bot.username?"@"+d.bot.username:"نامشخص")]),
    h("p",{},["نشانی وب‌هوک: "+(d.webhook&&d.webhook.url?d.webhook.url:"ثبت نشده")]),
    h("p",{},["رویدادهای در انتظار: "+(d.webhook?fa(d.webhook.pending_update_count):"نامشخص")]),
    h("p",{},["رویدادهای دریافت‌شده توسط سرور: "+fa(d.webhook_events||0)]),
    h("p",{},["آخرین رویداد دریافتی: "+(d.last_webhook_event?(d.last_webhook_event.event_type+" — "+d.last_webhook_event.status+" — "+d.last_webhook_event.received_at):"هیچ رویدادی دریافت نشده")]),
    h("p",{},["خطای پردازش آخرین رویداد: "+(d.last_webhook_event&&d.last_webhook_event.error?d.last_webhook_event.error:"ندارد")]),
    h("p",{},["گروه‌های ثبت‌شده در پایگاه داده: "+fa(d.stored_groups)]),
    h("p",{},["آخرین خطای تلگرام: "+(d.webhook&&d.webhook.last_error_message?d.webhook.last_error_message:"گزارشی ثبت نشده")]),
    h("p",{},["خطای ارتباط با API: "+(d.api_error||"ندارد")]),
    h("p",{},["رویدادهای مجاز: "+(d.webhook&&d.webhook.allowed_updates?d.webhook.allowed_updates.join("، "):"نامشخص")])
   ]));
  }).catch(function(e){diagnostics.textContent="گزارش‌گیری ناموفق بود: "+(e.message||"خطای نامشخص")}).finally(function(){diagBtn.disabled=false;diagBtn.textContent="بررسی دوباره وضعیت اتصال تلگرام"})
 });
 setup.addEventListener("click",function(){setup.disabled=true;setup.textContent="در حال راه‌اندازی…";api("/api/radar/telegram/setup","POST",{}).then(function(){toast("منوی فارسی ربات فعال شد؛ سوژه‌ها از منوی «سوژه» در چت خصوصی ربات دیده می‌شوند.")}).catch(fail).finally(function(){setup.disabled=false;setup.textContent="راه‌اندازی دوباره ربات"})});
 discover.addEventListener("click",function(){
  discover.disabled=true;discover.textContent="در حال شناسایی…";
  api("/api/radar/telegram-discover").then(function(d){
   found.textContent="";
   found.appendChild(h("option",{value:""},["انتخاب گروه یا کانال شناسایی‌شده"]));
   (d.chats||[]).forEach(function(c){found.appendChild(h("option",{value:c.id},[c.title+" — "+c.type+" — "+c.id]))});
   if(!(d.chats||[]).length)toast("گروهی پیدا نشد؛ در هر گروه یک پیام یا دستور برای ربات بفرستید.",true);
   else toast(fa(d.chats.length)+" گروه یا کانال شناسایی شد.");
  }).catch(fail).finally(function(){discover.disabled=false;discover.textContent="شناسایی دوباره گروه‌ها"})
 });
 useFound.addEventListener("click",function(){if(!found.value){toast("یک گروه شناسایی‌شده انتخاب کنید.",true);return}saveTarget(found.value)});
 form.addEventListener("submit",function(e){e.preventDefault();saveTarget(chat.value)});
 function load(){
  list.textContent="در حال دریافت مقصدهای تلگرام…";
  api("/api/radar/telegram-channels").then(function(d){
   list.textContent="";
   list.appendChild(h("p",{class:"mut"},[d.configured?"توکن ربات در سرور تنظیم شده است.":"توکن ربات هنوز در تنظیمات Cloudflare ثبت نشده است. ارسال پیام تا زمان ثبت توکن فعال نمی‌شود."]));
   (d.channels||[]).forEach(function(x){
    list.appendChild(h("div",{class:"card"},[h("div",{class:"row"},[h("strong",{},[x.desk_title]),h("span",{class:"tag"},[x.is_active?"فعال":"متوقف"])]),h("div",{class:"meta"},[x.chat_id]),h("div",{class:"row"},[h("button",{class:"btn",type:"button",onclick:function(){var b=this;b.disabled=true;b.textContent="در حال ارسال…";api("/api/radar/telegram-channels/"+encodeURIComponent(x.id)+"/test","POST",{}).then(function(){toast("پیام آزمایشی به تلگرام ارسال شد.")}).catch(fail).finally(function(){b.disabled=false;b.textContent="ارسال پیام آزمایشی"})}},["ارسال پیام آزمایشی"]),h("button",{class:"btn ghost",type:"button",onclick:function(){api("/api/radar/telegram-channels/"+encodeURIComponent(x.id),"PATCH",{is_active:!x.is_active}).then(load).catch(fail)}},[x.is_active?"توقف ارسال":"فعال‌سازی ارسال"])]) ]));
   });
   if(!(d.channels||[]).length)list.appendChild(h("p",{class:"mut"},["هنوز مقصد تلگرامی ثبت نشده است."]));
  }).catch(fail)
 }
 var backfillStats=h("div",{class:"meta"},["در حال دریافت وضعیت ارسال خبرهای قبلی…"]);
 var backfillBtn=h("button",{class:"btn",type:"button"},["ارسال خبرهای منتشرشده قبلی به تلگرام"]);
 function showBackfill(s){
  backfillStats.textContent="خبرهای منتشرشده: "+fa(s.published_total||0)+" | دارای مقصد فعال: "+fa(s.eligible_total||0)+" | باقی‌مانده برای ارسال: "+fa(s.pending_total||0)+" | ارسال ناموفق: "+fa(s.failed_deliveries||0)+" | بدون مقصد فعال: "+fa(s.no_destination||0);
  backfillBtn.disabled=Number(s.pending_total||0)===0;
  backfillBtn.textContent=backfillBtn.disabled?"همه خبرهای دارای مقصد ارسال شده‌اند":"ارسال خبرهای باقی‌مانده به تلگرام";
 }
 function loadBackfill(){api("/api/telegram/published-backfill").then(function(r){showBackfill(r.stats||{})}).catch(function(e){backfillStats.textContent="وضعیت ارسال خبرهای قبلی دریافت نشد: "+(e.message||"خطای نامشخص")})}
 backfillBtn.addEventListener("click",async function(){
  if(!confirm("فقط خبرهای منتشرشده‌ای که هنوز به تلگرام فرستاده نشده‌اند، با نشانی faslesevom.ir به تلگرام فرستاده شوند؟ خبرهایی که قبلاً ارسال شده‌اند دوباره فرستاده نمی‌شوند."))return;
  backfillBtn.disabled=true;var totalSent=0,totalErrors=0,lastPending=null;
  try{
   while(true){
    backfillBtn.textContent="در حال ارسال خبرهای قبلی…";
    var result=await api("/api/telegram/published-backfill","POST",{});
    totalSent+=Number(result.sent||0);totalErrors+=Number(result.errors||0);
    showBackfill(result.stats||{});
    var pending=Number(result.stats&&result.stats.pending_total||0);
    if(!pending||!Number(result.processed||0))break;
    if(lastPending!==null&&pending>=lastPending&&!Number(result.sent||0))break;
    lastPending=pending;
   }
   toast("ارسال خبرهای قبلی پایان یافت؛ ارسال موفق: "+fa(totalSent)+"، ناموفق: "+fa(totalErrors));
  }catch(e){fail(e);loadBackfill()}
  finally{backfillBtn.disabled=false;loadBackfill()}
 });
 var authId=inp("text","مثلاً 123456789"),authName=inp("text","نام کاربر (اختیاری)"),authList=h("div",{});
 function loadAuthUsers(){
  authList.textContent="در حال دریافت کاربران مجاز…";
  api("/api/radar/telegram-authorized-users").then(function(d){
   authList.textContent="";
   (d.users||[]).forEach(function(u){
    var row=h("div",{class:"row"},[h("span",{},[(u.display_name||u.telegram_username||"کاربر تلگرام")+" — "+u.telegram_user_id+(u.is_active?"":" (لغوشده)")])]);
    if(u.is_active)row.appendChild(h("button",{class:"btn danger",type:"button",onclick:function(){api("/api/radar/telegram-authorized-users/"+encodeURIComponent(u.telegram_user_id),"DELETE").then(function(){toast("دسترسی ربات لغو شد.");loadAuthUsers()}).catch(fail)}},["لغو دسترسی"]));
    authList.appendChild(row);
   });
   if(!(d.users||[]).length)authList.appendChild(h("p",{class:"mut"},["هنوز کاربر مجازی ثبت نشده است."]));
  }).catch(fail)
 }
 var authForm=h("form",{class:"card"},[h("strong",{},["کاربران مجاز ربات"]),h("p",{class:"mut"},["ربات خصوصی است؛ فقط شناسه‌های ثبت‌شده اینجا دستور می‌گیرند و بقیه نادیده گرفته می‌شوند. هر کاربر تازه اول به ربات پیام بدهد؛ ربات شناسه عددی خودش را اعلام می‌کند، همان را اینجا ثبت کنید."]),field("شناسه عددی تلگرام",authId),field("نام",authName),h("button",{class:"btn",type:"submit"},["ثبت کاربر مجاز"]),authList]);
 authForm.addEventListener("submit",function(e){e.preventDefault();api("/api/radar/telegram-authorized-users","POST",{telegram_user_id:authId.value,display_name:authName.value}).then(function(){authId.value="";authName.value="";toast("کاربر مجاز ربات ثبت شد.");loadAuthUsers()}).catch(fail)});
 box.appendChild(authForm);loadAuthUsers();
 box.appendChild(h("div",{class:"card"},[h("strong",{},["ارسال خبرهای منتشرشده ارسال‌نشده به تلگرام"]),h("p",{class:"mut"},["فقط خبرهای منتشرشده‌ای که هنوز به تلگرام فرستاده نشده‌اند با نشانی faslesevom.ir به‌ترتیب از قدیمی به جدید ارسال می‌شوند؛ سوابق ارسال بازنشانی نمی‌شود و هیچ خبری دوبار به کانال نمی‌رود. خبرهای تازه منتشرشده نیز خودکار و زمان‌بندی‌شده به تلگرام می‌روند. خبرهای دارای تصویر همراه تصویر و پیوند سایت فرستاده می‌شوند. وضعیت انتشار سایت تغییر نمی‌کند."]),backfillStats,backfillBtn]));
 loadBackfill();
 box.appendChild(h("div",{class:"card"},[h("strong",{},["عیب‌یابی اتصال ربات"]),h("p",{class:"mut"},["این گزارش نشان می‌دهد تلگرام پیام‌ها را به وب‌هوک تحویل می‌دهد یا خیر؛ بدون نمایش توکن محرمانه."]),diagBtn,diagnostics]));
 box.appendChild(h("div",{class:"card"},[h("strong",{},["راه‌اندازی ربات و منوی تلگرام"]),h("p",{class:"mut"},["ابتدا منوی فارسی و وب‌هوک امن ربات را فعال کنید. سپس در هر گروه خبری دستور /start را بفرستید تا گروه در فهرست شناسایی شود."]),setup]));
 box.appendChild(h("div",{class:"card"},[h("strong",{},["شناسایی خودکار گروه‌ها و کانال‌ها"]),h("p",{class:"mut"},["پس از راه‌اندازی ربات و فرستادن /start در گروه‌ها، گروه‌ها را شناسایی کنید؛ سپس بخش خبری را انتخاب و اتصال را ثبت کنید. هر بخش می‌تواند چند گروه داشته باشد."]),discover,field("گروه‌های شناسایی‌شده",found),h("div",{class:"row"},[desk,useFound])]));
 box.appendChild(h("p",{class:"mut"},["مقصدهای زیر فقط برای خبر منتشرشده‌اند. خلاصه تحریریه و سوژه‌ها به کانال عمومی یا هیچ مقصدی فرستاده نمی‌شوند و فقط کاربر مجاز با منوی «سوژه» در چت خصوصی ربات آن‌ها را می‌بیند."]));box.appendChild(form);box.appendChild(h("h2",{},["مقصدهای فعال تلگرام"]));box.appendChild(list);load();

}

function instagramView(box){
 var deskLabels={economy:"حقوق کسب‌وکار و اقتصاد","education-public":"آموزش حقوقی",society:"حقوق و جامعه",world:"بین‌الملل","daily-report":"گزارش روز",rights:"حقوق شهروندی",multimedia:"چندرسانه‌ای"};
 var statusLabels={published:"منتشرشده",pending:"در صف انتشار",failed:"ناموفق"};
 var wrap=h("div",{});
 box.appendChild(wrap);
 wrap.appendChild(h("p",{class:"mut"},["در حال دریافت وضعیت انتشار اینستاگرام…"]));
 function statCard(label,value){
  return h("div",{class:"card"},[h("span",{class:"mut"},[label]),h("strong",{style:"font-size:26px;line-height:1.3"},[fa(value)])]);
 }
 function itemCard(item){
  var meta=[];
  if(item.desk)meta.push(deskLabels[item.desk]||item.desk);
  if(item.status==="published"&&item.published_at)meta.push("انتشار در اینستاگرام: "+fdate(item.published_at));
  if(item.caption_len)meta.push("کپشن: "+fa(item.caption_len)+" نویسه");
  var card=h("div",{class:"card"},[
   h("div",{class:"row"},[h("strong",{},[item.title]),h("span",{class:"tag"},[statusLabels[item.status]||item.status])]),
   h("div",{class:"meta"},meta)
  ]);
  if(item.last_error)card.appendChild(h("p",{class:"mut"},["آخرین خطا: "+item.last_error]));
  if(item.article_url)card.appendChild(h("a",{href:item.article_url,target:"_blank",rel:"noopener"},["مشاهده خبر در سایت"]));
  if(item.article_id&&canDeleteArticleItem({status:item.article_status,desk_id:item.article_desk_id}))card.appendChild(deleteItemButton({kind:"article",id:item.article_id,onDone:function(){card.remove()}}));
  return card;
 }
 api("/api/instagram/state").then(function(d){
  var ig=d.instagram||{},account=ig.account||{},counts=ig.counts||{},items=ig.items||[];
  wrap.textContent="";
  var restricted=account.status==="restricted";
  wrap.appendChild(h("div",{class:"card"},[
   h("div",{class:"row"},[h("strong",{},["حساب اینستاگرام فصل سوم"]),h("span",{class:"tag"},[restricted?"محدودشده":account.status==="active"?"فعال":"نامشخص"])]),
   h("p",{},["نشانی حساب: instagram.com/"+(account.username||"faslsevom")]),
   restricted?h("p",{},["حساب از "+fdate(account.restricted_since)+" با خطای «Instagram Account Action Required» محدود است و انتشار تا رفع محدودیت در اپ اینستاگرام ممکن نیست؛ تلاش مجدد در این مدت فایده ندارد."]):null,
   account.last_attempt_at?h("p",{class:"mut"},["آخرین تلاش انتشار: "+fdate(account.last_attempt_at)+(account.last_attempt_result?" — "+account.last_attempt_result:"")]):null,
   account.note?h("p",{class:"mut"},[account.note]):null,
   h("p",{class:"meta"},["آخرین به‌روزرسانی این داده‌ها: "+(account.updated_at?fdateTime(account.updated_at):"ثبت نشده")+"؛ این صفحه داده زنده اینستاگرام نیست و پس از هر اجرای خط لوله انتشار به‌روز می‌شود."])
  ]));
  var stats=h("div",{style:"display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:13px"});
  stats.appendChild(statCard("خبر منتشرشده در اینستاگرام",counts.published||0));
  stats.appendChild(statCard("خبر باقی‌مانده در صف",counts.pending||0));
  if(counts.failed)stats.appendChild(statCard("انتشار ناموفق",counts.failed));
  stats.appendChild(statCard("کل خبرهای برنامه انتشار",counts.total||0));
  wrap.appendChild(stats);
  var published=items.filter(function(x){return x.status==="published"});
  var queue=items.filter(function(x){return x.status!=="published"});
  wrap.appendChild(h("h2",{},["خبرهای منتشرشده ("+fa(published.length)+")"]));
  if(!published.length)wrap.appendChild(h("p",{class:"mut"},["هنوز خبری در اینستاگرام منتشر نشده است."]));
  published.forEach(function(item){wrap.appendChild(itemCard(item))});
  wrap.appendChild(h("h2",{},["صف انتشار باقی‌مانده ("+fa(queue.length)+")"]));
  if(!queue.length)wrap.appendChild(h("p",{class:"mut"},["صف انتشار خالی است؛ همه خبرهای برنامه منتشر شده‌اند."]));
  queue.forEach(function(item){wrap.appendChild(itemCard(item))});
 }).catch(function(e){
  wrap.textContent="";
  wrap.appendChild(h("div",{class:"card"},[h("strong",{},["وضعیت اینستاگرام دریافت نشد"]),h("p",{class:"mut"},[e.message||"خطای نامشخص"])]));
 });
}

function factCheckView(box){
 var list=h("div",{}),workspace=h("div",{});
 var reviewer=has(["admin","media_manager","chief_editor","desk_editor","fact_checker"]);
 function openArticle(a){
  workspace.textContent="";
  workspace.appendChild(h("h2",{},["راستی‌آزمایی: "+a.title]));
  appendFullArticleDetails(workspace,a);
  var claimText=h("textarea",{rows:"3",placeholder:"ادعای مشخص و قابل بررسی را دقیق بنویسید"});
  var addClaim=h("form",{class:"card"},[h("strong",{},["ثبت ادعای قابل بررسی"]),field("متن ادعا",claimText),h("button",{class:"btn",type:"submit"},["افزودن ادعا"])]);
  addClaim.addEventListener("submit",function(e){e.preventDefault();api("/api/articles/"+encodeURIComponent(a.id)+"/claims","POST",{claim_text:claimText.value}).then(function(){claimText.value="";toast("ادعا ثبت شد.");loadClaims()}).catch(fail)});
  workspace.appendChild(addClaim);
  var claimsBox=h("div",{});
  workspace.appendChild(claimsBox);
  function loadClaims(){
   claimsBox.textContent="در حال بارگذاری ادعاها…";
   api("/api/articles/"+encodeURIComponent(a.id)+"/claims").then(function(d){
    claimsBox.textContent="";
    var claims=d.claims||[];
    if(!claims.length){claimsBox.appendChild(h("p",{class:"mut"},["هنوز ادعایی برای این مطلب ثبت نشده است."]));return}
    claims.forEach(function(claim){
     var status=h("select",{},[["unverified","بررسی‌نشده"],["verified","تأییدشده"],["false","نادرست"],["misleading","گمراه‌کننده"],["unverifiable","غیرقابل احراز"]].map(function(x){return h("option",{value:x[0]},[x[1]])}));
     status.value=claim.status;
     var assessment=h("textarea",{rows:"2",placeholder:"مبنای نتیجه، تعارض‌ها و محدودیت‌های بررسی"});
     assessment.value=claim.assessment||"";
     var resultForm=h("form",{class:"card"},[h("strong",{},[claim.claim_text]),h("div",{class:"meta"},["ثبت‌کننده: "+(claim.creator_name||"نامشخص"),claim.checker_name?"بررسی‌کننده: "+claim.checker_name:"بدون تأیید نهایی"]),field("نتیجه",status),field("شرح و مستند نتیجه",assessment)]);
     if(reviewer){
      resultForm.appendChild(h("button",{class:"btn",type:"submit"},["ثبت نتیجه راستی‌آزمایی"]));
      resultForm.addEventListener("submit",function(e){e.preventDefault();api("/api/claims/"+encodeURIComponent(claim.id),"PATCH",{status:status.value,assessment:assessment.value}).then(function(){toast("نتیجه راستی‌آزمایی ثبت شد.");loadClaims()}).catch(fail)});
     }else{
      status.disabled=true;assessment.disabled=true;
     }
     var evidenceBox=h("div",{});
     var evidenceFormTitle=inp("text","عنوان سند یا منبع"),evidenceUrl=inp("url","نشانی سند (اختیاری)"),excerpt=h("textarea",{rows:"2",placeholder:"بخش مرتبط یا خلاصه مستند"}),relation=h("select",{},[["supports","مؤید ادعا"],["contradicts","مخالف ادعا"],["context","زمینه و توضیح"]].map(function(x){return h("option",{value:x[0]},[x[1]])}));
     var evidenceForm=h("form",{class:"card"},[h("strong",{},["افزودن مستند"]),field("عنوان",evidenceFormTitle),field("نشانی",evidenceUrl),field("ارتباط با ادعا",relation),field("گزیده یا توضیح",excerpt),h("button",{class:"btn ghost",type:"submit"},["ثبت مستند"])]);
     evidenceForm.addEventListener("submit",function(e){e.preventDefault();api("/api/claims/"+encodeURIComponent(claim.id)+"/evidence","POST",{evidence_title:evidenceFormTitle.value,evidence_url:evidenceUrl.value,excerpt:excerpt.value,relation:relation.value}).then(function(){toast("مستند ثبت شد.");loadEvidence()}).catch(fail)});
     function loadEvidence(){
      evidenceBox.textContent="در حال دریافت مستندات…";
      api("/api/claims/"+encodeURIComponent(claim.id)).then(function(d){
       evidenceBox.textContent="";
       var ev=d.evidence||[];
       if(!ev.length)evidenceBox.appendChild(h("p",{class:"mut"},["برای این ادعا هنوز مستندی ثبت نشده است."]));
       ev.forEach(function(x){evidenceBox.appendChild(h("div",{class:"meta"},[h("strong",{},[x.evidence_title]),x.relation==="supports"?"مؤید":x.relation==="contradicts"?"مخالف":"زمینه",x.evidence_url?h("a",{href:x.evidence_url,target:"_blank",rel:"noopener"},["مشاهده سند"]):"",x.excerpt||""]))});
      }).catch(fail)
     }
     resultForm.appendChild(evidenceForm);resultForm.appendChild(evidenceBox);
     claimsBox.appendChild(resultForm);loadEvidence();
    });
   }).catch(fail)
  }
  loadClaims();
 }
 var selected={},visible=[],checks={},selectAll=h("button",{class:"btn ghost",type:"button"},["انتخاب همه مطالب"]),bulkApprove=h("button",{class:"btn",type:"button"},["انتقال انتخاب‌شده‌ها به صف تأیید نهایی"]);
 function syncSelection(){visible.forEach(function(id){if(checks[id])checks[id].checked=!!selected[id]});selectAll.textContent=visible.length&&visible.every(function(id){return !!selected[id]})?"لغو انتخاب همه":"انتخاب همه مطالب";bulkApprove.disabled=!reviewer||!Object.keys(selected).some(function(id){return selected[id]})}
 selectAll.addEventListener("click",function(){var all=visible.length&&visible.every(function(id){return !!selected[id]});visible.forEach(function(id){if(all)delete selected[id];else selected[id]=true});syncSelection()});
 bulkApprove.addEventListener("click",async function(){var ids=Object.keys(selected).filter(function(id){return selected[id]});if(!ids.length){toast("ابتدا مطالب را انتخاب کنید.",true);return}if(!confirm("انتقال "+fa(ids.length)+" مطلب انتخاب‌شده به صف تأیید نهایی انجام شود؟ انتشار نهایی همچنان تابع کنترل کامل استنادها و مستندات خواهد بود."))return;bulkApprove.disabled=true;var ok=0,bad=0;for(var id of ids){try{await api("/api/articles/"+encodeURIComponent(id),"PATCH",{status:"approved",change_note:"انتقال گروهی از صف راستی‌آزمایی به صف تأیید نهایی"});ok++}catch(e){bad++}}toast("انتقال گروهی؛ موفق: "+fa(ok)+"، ناموفق: "+fa(bad),bad>0);selected={};loadArticles()});
 function loadArticles(){
  list.textContent="در حال دریافت مطالب در صف راستی‌آزمایی…";visible=[];checks={};selected={};syncSelection();
  api("/api/articles?limit=100&status=fact_check").then(function(d){
   list.textContent="";
   var articles=d.articles||[];
   if(!articles.length)list.appendChild(h("p",{class:"mut"},["مطلبی در صف راستی‌آزمایی این حساب وجود ندارد."]));
   articles.forEach(function(a){visible.push(String(a.id));var check=h("input",{type:"checkbox"});checks[a.id]=check;check.addEventListener("change",function(){if(check.checked)selected[a.id]=true;else delete selected[a.id];syncSelection()});(function(){var card=h("div",{class:"card"},[h("label",{class:"row",style:"justify-content:flex-start;gap:8px"},[check,"انتخاب خبر"]),h("strong",{},[a.title]),h("div",{class:"meta"},[a.desk_title||"بدون میز",a.author_name||""])]);card.appendChild(unifiedEditorialProgress(a,null,"fact-check"));card.appendChild(h("button",{class:"btn",type:"button",onclick:function(){openArticle(a)}},["بررسی ادعاها و مستندات"]));if(canDeleteArticleItem(a))card.appendChild(deleteItemButton({kind:"article",id:a.id,onDone:function(){loadArticles()}}));var factAttach=attachmentControlsFor({article_id:a.id,desk_id:a.desk_id,author_id:a.author_id,status:a.status},function(){loadArticles()});if(factAttach)card.appendChild(factAttach);list.appendChild(card)})()});syncSelection();
  }).catch(fail)
 }
 box.appendChild(h("p",{class:"mut"},["هر ادعا باید جداگانه ثبت شود؛ مستندات می‌توانند مؤید، مخالف یا صرفاً توضیح‌دهنده زمینه باشند. نتیجه نهایی فقط با نقش راستی‌آزما یا سردبیر ثبت می‌شود."]));
 box.appendChild(h("div",{class:"bar"},[selectAll,bulkApprove]));box.appendChild(list);box.appendChild(workspace);loadArticles();
}

function financeHomeView(box){
 box.appendChild(h("div",{class:"card"},[h("strong",{},["بخش مالی"]),h("p",{class:"mut"},["از سربرگ‌های بالا بخش مالی موردنظرتان را انتخاب کنید. حساب کاربری فقط از سربرگ «حساب و تنظیمات» و زیربخش «حساب کاربری» باز می‌شود."]),h("a",{class:"btn",href:"/panel/finance#summary"},["نمای کلی مالی"])]));
}

function accountView(box){
 box.appendChild(h("div",{class:"card"},[h("strong",{},[S.user.display_name]),h("p",{class:"mut"},["ایمیل: "+S.user.email+(S.user.username?" | نام کاربری: "+S.user.username:"")])]));
 var old=inp("password","گذرواژه فعلی"),next=inp("password","گذرواژه جدید (حداقل ۱۲ نویسه)"),again=inp("password","تکرار گذرواژه جدید");
 var f=h("form",{class:"card"},[h("strong",{},["تغییر گذرواژه"]),field("گذرواژه فعلی",old),field("گذرواژه جدید",next),field("تکرار گذرواژه جدید",again),h("button",{class:"btn",type:"submit"},["ذخیره گذرواژه جدید"])]);
 f.addEventListener("submit",function(e){e.preventDefault();if(next.value!==again.value){toast("تکرار گذرواژه با مقدار جدید یکسان نیست.",true);return}api("/api/auth/change-password","POST",{current_password:old.value,new_password:next.value}).then(function(){toast("گذرواژه تغییر کرد.");old.value="";next.value="";again.value=""}).catch(fail)});
 box.appendChild(f);
 var themeSel=h("select",{"aria-label":"انتخاب پوسته پنل"},[h("option",{value:"navy"},["سرمه‌ای"]),h("option",{value:"graphite"},["مدادی"])]);
 themeSel.value=themePref();
 themeSel.addEventListener("change",function(){themePref(themeSel.value);applyTheme();toast("پوسته پنل تغییر کرد.")});
 box.appendChild(h("div",{class:"card"},[h("strong",{},["پوسته پنل"]),h("p",{class:"mut"},["رنگ‌بندی پنل روی همین دستگاه ذخیره می‌شود."]),field("پوسته",themeSel)]));
}

function editorialReviewView(box){
 var list=h("div",{}),refresh=h("button",{class:"btn ghost",type:"button"},["به‌روزرسانی"]);
 function load(){
  list.textContent="در حال دریافت موارد بازبینی…";
  api("/api/radar/editorial-review?status=manager_review").then(function(data){
   list.textContent="";
   var counts=h("div",{class:"grid"});
   var mgrCount=(data.counts||[]).find(function(x){return x.status==="manager_review"});if(mgrCount)S.managerReviewCount=Number(mgrCount.count||0);
   (data.counts||[]).forEach(function(x){counts.appendChild(h("div",{class:"card"},[h("strong",{},[x.status==="manager_review"?"در انتظار تصمیم مدیر":x.status==="blocked"?"مسدود":x.status==="awaiting_fact_check"?"در انتظار راستی‌آزمایی":x.status==="approved"?"تأیید مدیر":x.status==="rejected"?"ردشده":"منتشرشده"]),h("div",{class:"metric"},[fa(x.count)])]))});
   list.appendChild(counts);
   (data.items||[]).forEach(function(x){
    var status=x.status==="manager_review"?"در انتظار تصمیم مدیر":x.status==="blocked"?"مسدود بر اساس خط‌مشی":x.status==="awaiting_fact_check"?"در انتظار راستی‌آزمایی":x.status==="approved"?"تأییدشده برای ادامه کار":x.status==="rejected"?"ردشده":"منتشرشده";
    var card=h("article",{class:"card"},[
     h("div",{class:"row"},[h("strong",{},[x.article_title||x.radar_title||"مورد بدون عنوان"]),h("span",{class:"tag"},[status]),x.desk_title?h("span",{class:"tag"},[x.desk_title]):null]),
     x.source_title?h("p",{class:"meta"},["منبع: "+x.source_title]):null,
     h("p",{},[x.reason]),
     x.item_url?h("a",{href:x.item_url,target:"_blank",rel:"noopener"},["مشاهده منبع اصلی"]):null,
     x.article_id?h("p",{class:"meta"},["وضعیت مطلب: "+(x.article_status||"ثبت نشده")].concat(articleDateMeta({created_at:x.article_created_at,published_at:x.article_published_at}))):null
    ]);
    card.appendChild(unifiedEditorialProgress({id:x.article_id||null,article_id:x.article_id,status:x.article_status||"",editorial_status:x.status==="manager_review"?"manager_review":""},{status:x.status==="manager_review"?"waiting_manager":x.status},"manager-review"));
    var feedback=h("p",{class:"draft-action-feedback",role:"status","aria-live":"polite"},[]);
    feedback.style.display="none";
    function showFeedback(message,bad){
     feedback.textContent=message;feedback.style.display="block";
     feedback.className="draft-action-feedback"+(bad?" bad":"");
     toast(message,bad);
    }
    var formerBanned=x.former_banned===true||(x.reason||"").indexOf("دسته پیش‌تر ممنوعه")>=0;
    if(x.status==="manager_review"||x.chief_decision_by||x.site_manager_decision_by){
     var dualCard=h("div",{class:"card"},[h("strong",{},[formerBanned?"تأیید مدیر رسانه یا سردبیر":"تأیید خبر حساس"]),
      h("p",{class:"mut"},[x.chief_decision_by?"تأیید سردبیر: "+(x.chief_decision_name||x.chief_decision_by)+(x.chief_decision_at?" · "+fdateTime(x.chief_decision_at):""):"تأیید سردبیر: در انتظار"]),
      h("p",{class:"mut"},[x.site_manager_decision_by?"تأیید مدیر رسانه: "+(x.site_manager_decision_name||x.site_manager_decision_by)+(x.site_manager_decision_at?" · "+fdateTime(x.site_manager_decision_at):""):"تأیید مدیر رسانه: در انتظار"]),
      ...(formerBanned?[]:[h("p",{class:"mut"},[x.dept_editor_approved_by?"تأیید دبیر دپارتمان: "+(x.dept_editor_approved_name||x.dept_editor_approved_by)+(x.dept_editor_approved_at?" · "+fdateTime(x.dept_editor_approved_at):""):"تأیید دبیر دپارتمان: در انتظار"])])]);
     if(x.status==="manager_review"&&formerBanned&&(x.chief_decision_by||x.site_manager_decision_by)){
      dualCard.appendChild(h("p",{class:"mut"},["تأیید مدیر رسانه یا سردبیر ثبت شده است؛ انتشار فقط با دستور انسانی و تأیید نهایی مدیر ارشد برای خبر دیگران انجام می‌شود و خودکار منتشر نمی‌شود."]));
     }else if(x.status==="manager_review"&&formerBanned){
      dualCard.appendChild(h("p",{class:"mut"},["اقدام بعدی: تأیید ثبت‌شده مدیر رسانه یا سردبیر لازم است و کس دیگری این امکان را ندارد؛ بدون آن انتشار بسته است."]));
     }else if(x.status==="manager_review"){
      dualApprovalNextActions(x,data.dual_approval_availability||null).forEach(function(action){
       dualCard.appendChild(h("p",{class:action.bad?"workflow-stop-reason":"mut"},[action.text]));
      });
     }
     card.appendChild(dualCard);
    }
    card.appendChild(editorialCommentsView(x.article_id||null,x.id));
    if(x.article_id){
     var fullArticle=h("div",{});
     var openFull=h("button",{class:"btn ghost",type:"button"},["مشاهده متن کامل خبر"]);
     openFull.addEventListener("click",function(){
      if(fullArticle.childNodes.length){fullArticle.textContent="";openFull.textContent="مشاهده متن کامل خبر";return}
      fullArticle.textContent="در حال دریافت متن کامل خبر…";
      api("/api/articles/"+encodeURIComponent(x.article_id)).then(function(d){fullArticle.textContent="";appendFullArticleDetails(fullArticle,d.article);var body=fullArticle.querySelector("div.card");if(body)body.style.display="block";openFull.textContent="بستن متن کامل خبر"}).catch(fail);
     });
     card.appendChild(openFull);card.appendChild(fullArticle);
    }
    if(x.status==="manager_review"){
     var myId=S.user&&S.user.id,ownDone=!!(myId&&(x.chief_decision_by===myId||x.site_manager_decision_by===myId||(!formerBanned&&x.dept_editor_approved_by===myId)));
     var actorSlot=null;
     if(formerBanned){
      if(has(["media_manager"]))actorSlot="site_manager";
      else if(has(["chief_editor"]))actorSlot="chief_editor";
     }else if(!ownDone&&has(["chief_editor"])&&!x.chief_decision_by)actorSlot="chief_editor";
     else if(!ownDone&&has(["admin","development_manager","media_manager"])&&!x.site_manager_decision_by)actorSlot="site_manager";
     var approveLabel=actorSlot==="chief_editor"?"تأیید سردبیر":actorSlot==="site_manager"?(formerBanned?"تأیید مدیر رسانه":"تأیید مدیر ارشد"):ownDone?"تأیید شما ثبت شده است":"فقط مشاهده (بدون جایگاه تأیید)";
     var approve=h("button",{class:"btn",type:"button",disabled:!actorSlot,onclick:function(){
      if(!actorSlot){showFeedback(ownDone?"تأیید شما ثبت شده است.":"این خبر حساس فقط با تأیید مدیر رسانه یا سردبیر ادامه می‌یابد.",true);return}
      if(approve.disabled){showFeedback("ثبت تأیید در حال انجام است؛ چند لحظه صبر کنید.");return}
      approve.disabled=true;approve.textContent="در حال ثبت تأیید…";
      showFeedback("در حال ثبت تأیید «"+approveLabel+"»…");
      api("/api/radar/editorial-review/"+encodeURIComponent(x.id)+"/decision","POST",{decision:"approve",slot:actorSlot,note:"تأیید ادامه فرایند در جایگاه "+approveLabel+" ثبت شد."})
       .then(function(d){
        if(d&&d.complete===false){showFeedback(d.message||("تأیید شما ثبت شد؛ در انتظار تأیید "+(d.pending_slot==="chief_editor"?"سردبیر":"مدیر رسانه")+" توسط کاربری متفاوت است و خبر هنوز منتشر نشده است."));load();return}
        showFeedback((d&&d.message)||"تأیید ثبت شد؛ مطلب برای راستی‌آزمایی و تکمیل به تحریریه رفت.");load();
       })
       .catch(function(e){approve.disabled=false;approve.textContent=approveLabel;showFeedback("تأیید ثبت نشد: "+((e&&e.message)||"خطای ناشناخته"),true)});
     }},[approveLabel]);
     var bar=h("div",{class:"bar"},[approve]);
     if(has(["admin","development_manager","media_manager","chief_editor"])){
      var reject=h("button",{class:"btn ghost",type:"button",onclick:function(){
       if(reject.disabled){showFeedback("رد مورد در حال انجام است؛ چند لحظه صبر کنید.");return}
       reject.disabled=true;reject.textContent="در حال رد مورد…";showFeedback("در حال رد مورد…");
       api("/api/radar/editorial-review/"+encodeURIComponent(x.id)+"/decision","POST",{decision:"reject",note:"رد توسط مدیر"})
        .then(function(d){showFeedback((d&&d.message)||"رد مورد ثبت شد.");card.remove();load()}).catch(function(e){reject.disabled=false;reject.textContent="رد مورد";showFeedback("رد مورد ثبت نشد: "+((e&&e.message)||"خطای ناشناخته"),true)});
      }},["رد مورد"]);
      bar.appendChild(reject);
      if(x.article_id?canDeleteArticleItem({status:x.article_status,desk_id:x.desk_id}):canRejectFinal(x.desk_id))bar.appendChild(deleteItemButton(x.article_id?{kind:"article",id:x.article_id,onDone:function(){load()}}:{kind:"queue",queue_id:x.id,onDone:function(){load()}}));
     }else bar.appendChild(h("span",{class:"mut"},["تصمیم این مورد فقط با مدیر رسانه یا سردبیر است."]));
     card.appendChild(bar);card.appendChild(feedback);
    }
    if(x.status==="blocked")card.appendChild(h("p",{class:"mut"},["این مورد قابل تأیید برای انتشار نیست و در مسیر مسدود باقی می‌ماند."]));
    var managerAttach=attachmentControlsFor({article_id:x.article_id||null,desk_id:x.article_desk_id||x.source_desk_id||null,author_id:x.article_author_id||null,article_status:x.article_status||""},function(){load()},showFeedback);if(managerAttach)card.appendChild(managerAttach);
    list.appendChild(card);
   });
   if(!(data.items||[]).length)list.appendChild(h("p",{class:"mut"},["در حال حاضر مورد قابل اقدامی در صف مدیر نیست؛ سابقه ردشده و منتشرشده در این صف حساب نمی‌شود."]));
  }).catch(function(e){list.textContent="";fail(e)});
 }
 refresh.addEventListener("click",load);
 box.appendChild(h("div",{class:"bar"},[refresh]));
 box.appendChild(list);load();
}

function editorialDeskView(box){
 var allowedIds=new Set();editorialMenuForClient(S.user).forEach(function(g){(g.items||[]).forEach(function(item){var m=String(item.href||"").match(/^\/panel\/([^/?#]+)/);if(m)allowedIds.add(decodeURIComponent(m[1]))})});
 var options=[];
 [{id:"publication",label:"شروع و تولید خبر",render:publicationWorkspaceView},{id:"radar",label:"رادار خبری",render:radarView},{id:"ideas",label:"سوژه‌ها",render:ideasView},{id:"articles",label:"فهرست خبرها",render:articlesView},{id:"factcheck",label:"راستی‌آزمایی",render:factCheckView},{id:"finalapproval",label:"تأیید انتشار",render:finalApprovalView},{id:"editorialreview",label:"صف مدیر",render:editorialReviewView}].forEach(function(x){if(allowedIds.has(x.id))options.push(x)});
 if(!options.length)return;
 var active=options[0].id,tabs=h("div",{class:"bar editorial-desk-tabs","aria-label":"بخش‌های میز کار تحریریه",style:"display:flex;flex-wrap:nowrap;overflow-x:auto;gap:8px;padding:8px 0;scrollbar-width:thin"}),panel=h("section",{class:"editorial-desk-panel"});
 var hint=h("p",{class:"mut"},["همه کارهای انتشار در یک محل جمع شده‌اند. از راست به چپ مرحله موردنظر را انتخاب کنید؛ برای ادامه کار لازم نیست به منوی اصلی برگردید."]);
 function show(id){
  var option=options.find(function(x){return x.id===id})||options[0];active=option.id;
  Array.from(tabs.children).forEach(function(b){var on=b.dataset.view===active;b.classList.toggle("active",on);b.setAttribute("aria-pressed",on?"true":"false")});
  panel.textContent="";option.render(panel);
 }
 options.forEach(function(option){var b=h("button",{class:"btn "+(option.id==="publication"?"":"ghost"),type:"button",style:"flex:0 0 auto;white-space:nowrap","data-view":option.id,"aria-pressed":option.id==="publication"?"true":"false"},[option.label]);b.addEventListener("click",function(){show(option.id)});tabs.appendChild(b)});
 box.appendChild(h("div",{class:"card editorial-desk-intro"},[h("strong",{},["میز کار تحریریه"]),hint]));
 box.appendChild(tabs);box.appendChild(panel);show(active);
}

function publicationWorkspaceView(box){
 mem("workflowChannel",new URLSearchParams(window.location.search).get("channel")==="telegram"?"telegram":"site");
 box.appendChild(h("div",{class:"card"},[h("strong",{},["تولید خبر"]),h("p",{class:"mut"},["در همین صفحه انتخاب انتشار را تعیین کنید، سپس سوژه‌ای از بانک رادار بردارید یا خبر دستی ثبت کنید. انتخاب سوژه بدون تأیید اضافه، تدوین را در پس‌زمینه آغاز می‌کند؛ کنترل‌های تحریریه و انتشار همچنان سر جای خودند."])]));
 var automation=publicationAutomationControls();
 box.appendChild(automation.node);
 var startManual=h("button",{class:"btn",type:"button"},["ثبت خبر دستی"]);
 startManual.addEventListener("click",function(){var workflowInput;try{workflowInput=automation.payload()}catch(e){fail(e);return}startManual.disabled=true;api("/api/publication-workflows","POST",{mode:"manual",channel:mem("workflowChannel")||"site",input:workflowInput}).then(function(w){mem("manualWorkflowId",w.id);openPage("articles","new")}).catch(function(e){fail(e);startManual.disabled=false})});
 box.appendChild(h("div",{class:"card"},[h("strong",{},["خبر دستی"]),h("p",{class:"mut"},["تیتر، لید، متن، دپارتمان و عکس را خودتان بنویسید و همان‌جا با تأیید تحریریه مستقیم منتشر کنید؛ منبع خارجی و صف تولید لازم نیست."]),startManual]));
 automaticWorkflowView(box,automation);
 if(has(["admin","chief_editor"])){
  box.appendChild(h("div",{class:"card"},[
   h("strong",{},["ارسال خبرهای منتشرشده ارسال‌نشده به تلگرام"]),
   h("p",{class:"mut"},["فقط خبرهای منتشرشده‌ای که هنوز به تلگرام فرستاده نشده‌اند با نشانی faslesevom.ir به کانال رسمی می‌روند؛ خبرهای ارسال‌شده دوباره فرستاده نمی‌شوند."]),
   h("button",{class:"btn",type:"button",onclick:function(){setTab("telegram")}},["ورود به ارسال خبرهای ارسال‌نشده"])
  ]));
 }
}
var NAV_ICONS={
 dashboard:'<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 9.5V20h11V9.5"/><path d="M10 20v-5h4v5"/>',
 publication:'<path d="M5 19.5 6.2 15 16.5 4.7a2.1 2.1 0 0 1 3 3L9.2 18z"/><path d="m14.5 6.7 3 3"/>',
 desks:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
 essays:'<path d="M6 3.5h9L19 7v13.5H6z"/><path d="M14.5 3.5V7.5H19"/><path d="M9 12h6M9 15.5h6"/>',
 articles:'<path d="M5 4h11v16H5z"/><path d="M16 8h3v10a2 2 0 0 1-2 2"/><path d="M8 8h5M8 12h5M8 16h3"/>',
 ideas:'<path d="M9.5 18h5M10.5 21h3"/><path d="M12 3a6 6 0 0 1 3.5 10.9c-.7.5-1 1.2-1 2.1h-5c0-.9-.3-1.6-1-2.1A6 6 0 0 1 12 3z"/>',
 radar:'<circle cx="12" cy="12" r="2"/><path d="M12 12 18.5 5.5"/><path d="M7.5 7.5a6.4 6.4 0 1 0 9 0"/><path d="M4.8 4.8a10.2 10.2 0 1 0 14.4 0"/>',
 factcheck:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/><path d="m8 10.5 1.8 1.8 3.4-3.6"/>',
 finalapproval:'<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.4 2.6 2.6 5-5.4"/>',
 editorialreview:'<path d="M12 3.5 5 6v5c0 4.6 3 7.8 7 9.5 4-1.7 7-4.9 7-9.5V6z"/><path d="m9 11.8 2.2 2.2 4-4.2"/>',
 sources:'<ellipse cx="12" cy="5.5" rx="7" ry="2.8"/><path d="M5 5.5v13c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-13"/><path d="M5 12c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8"/>',
 telegram:'<path d="M21 4 3.5 11.2l6.8 2.5L12.8 20l3-4.3 4.7 3.4z"/><path d="M10.3 13.7 21 4"/>',
 instagram:'<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" stroke="none"/>',
 assignments:'<rect x="5.5" y="4.5" width="13" height="17" rx="2"/><path d="M9.5 4.5a2.5 2.5 0 0 1 5 0"/><path d="m9 13 2 2 4-4.2"/>',
 chat:'<path d="M4.5 5.5h15v10h-9l-4.5 3.8v-3.8H4.5z"/><path d="M8 9.5h8M8 12.5h5"/>',
 analytics:'<path d="M4.5 20V9.5M10 20V4.5M15.5 20v-8M21 20H3.5"/>',
 organization:'<path d="M4.5 20.5v-15h9v15"/><path d="M13.5 9.5h6v11"/><path d="M3 20.5h18"/><path d="M7.5 9h3M7.5 13h3M7.5 17h3"/>',
 smart:'<path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="12" r="2.2"/><circle cx="18" cy="17" r="2.2"/>',
 finance:'<path d="M4 7h16M4 12h16M4 17h10"/><circle cx="18" cy="17" r="3"/>',
 account:'<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5"/>',
 users:'<circle cx="9" cy="8.5" r="3.5"/><path d="M3 20c1.1-3 3.3-4.5 6-4.5s4.9 1.5 6 4.5"/><path d="M16 5.6a3.5 3.5 0 0 1 0 6.3M17.8 15.9c1.7.7 2.8 2 3.4 4.1"/>',
 editorial:'<path d="M5 19.5 6.2 15 16.5 4.7a2.1 2.1 0 0 1 3 3L9.2 18z"/><path d="m14.5 6.7 3 3"/>',
 queues:'<path d="M4 13.5 6.2 5h11.6L20 13.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z"/><path d="M4 13.5h5l1.2 2h3.6l1.2-2h5"/>',
 monitoring:'<path d="M2.8 12S6 5.5 12 5.5 21.2 12 21.2 12 18 18.5 12 18.5 2.8 12 2.8 12z"/><circle cx="12" cy="12" r="3.2"/>',
 communications:'<path d="M4.5 5.5h15v10h-9l-4.5 3.8v-3.8H4.5z"/><path d="M8 9.5h8M8 12.5h5"/>',
 'ai-usage':'<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 2.5v3M14 2.5v3M10 18.5v3M14 18.5v3M2.5 10h3M2.5 14h3M18.5 10h3M18.5 14h3"/>',
 management:'<circle cx="12" cy="12" r="3.2"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'
};
function navIcon(id){var span=h("span",{class:"nav-ico","aria-hidden":"true"},[]);span.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">'+(NAV_ICONS[id]||NAV_ICONS.dashboard)+"</svg>";return span}

function roleViewSwitcher(){
 var options=(S.user&&S.user.roleOptions)||[];
 if(options.length<2)return options.length?h("span",{class:"tag role-view-tag"},[options[0].title]):null;
 var select=h("select",{"aria-label":"تغییر نقش فعال","class":"role-view-select"},options.map(function(o){return h("option",{value:o.code},[o.title])}));
 select.value=S.activeRole||"";
 select.addEventListener("change",function(){
  S.activeRole=select.value;mem("active-role",S.activeRole);broadcastSession("role");closeAccountView();S.openNavGroup=null;S.closedNavGroup=null;S.menuHome=true;S.page=null;S.tab="dashboard";window.history.pushState({panelTab:"dashboard"},"","/panel");
  S.managerReviewCount=null;S.awaitingPublishCount=null;S.awaitingPublishFromServer=false;S.editorialMenu=null;S.editorialMenuKey="";
  api("/api/auth/me").then(function(d){if(d.user)S.user=d.user;render()}).catch(function(){render()});
 });
 return h("label",{class:"role-view"},["تغییر نقش:",select]);
}
function appView(){
 var page=S.page||pageFromPath();S.page=page;
 if(S.tab==="account"&&!S.accountExplicit)closeAccountView();
 var deptUser=has(EDITORIAL_DEPT_ROLES)&&!has(EDITORIAL_MANAGER_ROLES);
 var managerQueueLabel="صف مدیر"+(S.managerReviewCount===null?"":" ("+fa(S.managerReviewCount)+")");var awaitingPublishLabel="منتظر تأیید انتشار"+(S.awaitingPublishCount===null?"":" ("+fa(S.awaitingPublishCount)+")");
 var grantedSections=(S.user.panelAccess||[]).filter(function(c){return c!=="members"});
 var hasEditorialRole=has([].concat(EDITORIAL_MANAGER_ROLES,EDITORIAL_DEPT_ROLES,EDITORIAL_CONTRIBUTOR_ROLES,["auditor"]));
 var financeOnly=(S.user.roles||[]).length===1&&has(["finance_manager"])&&!grantedSections.length;
 var editorialMenu=serverEditorialMenu()||editorialMenuForClient(S.user);
 if(!hasEditorialRole){
  // دسترسی اعطایی فقط همان بخش را اضافه می‌کند؛ حتی اگر منوی سرور
  // برای نقش بدون تحریریه بخش اضافه‌ای فرستاده باشد، در پنل نمی‌آید.
  editorialMenu=editorialMenu.map(function(g){return {label:g.label,items:(g.items||[]).filter(function(item){var m=String(item.href||"").match(/^\/panel\/([^/?#]+)/);return m&&grantedSections.includes(m[1])})}}).filter(function(g){return g.items.length});
 }
 var groupIds={"نمای کلی":"dashboard","تولید خبر":"editorial","صف‌های تحریریه":"queues","منابع و پایش":"monitoring","ارجاعات سردبیر":"assignments","سفارش کار و پیگیری":"assignments","مأموریت‌های من":"assignments","ارتباطات و کانال‌ها":"communications","مدیریت و تحلیل":"management","حساب و تنظیمات":"account"};
 var navGroups=editorialMenu.map(function(g){
  return {id:groupIds[g.label]||"editorial",label:g.label,items:(g.items||[]).map(function(item){
   var href=String(item.href||""),label=item.label||"";
   if(href.indexOf("/panel/finance")===0)return {id:"finance",label:label,href:href};
   if(href.indexOf("/panel/workflow/smart")===0)return {id:"smart",label:label};
   var m=href.match(/^\/panel\/([^/?#]+)(?:\?scope=([^&#]+))?/);
   if(!m)return null;
   var id=decodeURIComponent(m[1]);
   if(id==="finalapproval")label=awaitingPublishLabel;
   if(id==="editorialreview")label=managerQueueLabel;
   return {id:id,label:label,scope:m[2]?decodeURIComponent(m[2]):""};
  }).filter(Boolean)};
 }).filter(function(g){return g.items.length});
 var canViewAiUsage = has(["admin","media_manager"]);
 // جای داشبورد هزینه هوش مصنوعی زیر «مدیریت و تحلیل» است؛ اگر منوی
 // سرور کهنه باشد، همین‌جا در همان گروه درج می‌شود تا گم نشود.
 if(canViewAiUsage){
  var mgmtGroup=navGroups.find(function(g){return g.label==="مدیریت و تحلیل"});
  if(mgmtGroup&&!mgmtGroup.items.some(function(t){return t.id==="ai-usage"})){
   var afterAnalytics=mgmtGroup.items.findIndex(function(t){return t.id==="analytics"});
   mgmtGroup.items.splice(afterAnalytics+1,0,{id:"ai-usage",label:"هوش مصنوعی و هزینه‌ها"});
  }else if(!mgmtGroup){
   navGroups.push({id:"management",label:"مدیریت و تحلیل",items:[{id:"ai-usage",label:"هوش مصنوعی و هزینه‌ها"}]});
  }
 }
 if(has(["admin"])){
  var restoreGroup=navGroups.find(function(g){return g.label==="مدیریت و تحلیل"});
  if(restoreGroup&&!restoreGroup.items.some(function(t){return t.id==="technical-restore"}))restoreGroup.items.push({id:"technical-restore",label:"بازگردانی تنظیمات فنی"});
  else if(!restoreGroup)navGroups.push({id:"management",label:"مدیریت و تحلیل",items:[{id:"technical-restore",label:"بازگردانی تنظیمات فنی"}]});
 }
 // صف‌های پراکنده در یک میز کار جمع می‌شوند؛ دسترسی‌های واقعی نقش حفظ می‌شود.
 var editorialQueueIds=["articles","ideas","radar","factcheck","finalapproval","editorialreview"];
 var deskAllowed=new Set();editorialMenu.forEach(function(g){(g.items||[]).forEach(function(item){var m=String(item.href||"").match(/^\/panel\/([^/?#]+)/);if(m)deskAllowed.add(decodeURIComponent(m[1]))})});
 navGroups.forEach(function(g){
  if(g.label==="تولید خبر")g.items=g.items.filter(function(t){return t.id!=="publication"});
  if(g.label==="صف‌های تحریریه"){
   var visible=g.items.filter(function(t){return editorialQueueIds.includes(t.id)&&deskAllowed.has(t.id)});
   if(visible.length){g.items=g.items.filter(function(t){return !editorialQueueIds.includes(t.id)});g.items.unshift({id:"editorial-desk",label:"میز کار تحریریه"})}
  }
 });
 navGroups=navGroups.filter(function(g){return g.items.length>0});
 if(!navGroups.some(function(g){return g.items.some(function(t){return t.id==="editorial-desk"})})&&editorialQueueIds.some(function(id){return deskAllowed.has(id)})){navGroups.unshift({id:"queues",label:"صف‌های تحریریه",items:[{id:"editorial-desk",label:"میز کار تحریریه"}]})}
 var tabs=[];
 navGroups.forEach(function(g){g.items.forEach(function(t){if(t.id!=="finance"&&!tabs.some(function(x){return x[0]===t.id}))tabs.push([t.id,t.label])})});
 if(financeOnly)tabs=[["finance","بخش مالی"],["account","حساب کاربری"]];
 else if(!tabs.length){tabs=[["account","حساب کاربری"]];navGroups=[{id:"account",label:"حساب و تنظیمات",items:[{id:"account",label:"حساب کاربری"}]}]}
 if(!page&&S.menuHome!==true&&!tabs.some(function(t){return t[0]===S.tab})){S.tab=financeOnly?"finance":tabs[0][0];if(S.tab==="account")S.accountExplicit=true}
 if(!page&&S.menuHome!==true&&S.tab!=="finance"&&window.location.pathname!=="/panel/"+S.tab)window.history.replaceState({panelTab:S.tab},"","/panel/"+S.tab);
 var main=h("main",{}),titleMap={"editorial-desk":"میز کار تحریریه",essays:"مقالات",publication:"تولید خبر",smart:"تنظیمات انتشار هوشمند",analytics:"مدیریت تحلیل سایت و اخبار","ai-usage":"هوش مصنوعی و هزینه‌ها","technical-restore":"بازگردانی تنظیمات فنی",dashboard:deptUser?"پیشخوان دپارتمان":"نمای کلی تحریریه",ideas:"مدیریت سوژه‌ها",radar:"رادار خبری هوشمند",articles:deptUser?"اخبار دپارتمان":"مدیریت مطالب",factcheck:"راستی‌آزمایی",finalapproval:"منتظر تأیید انتشار",editorialreview:"صف مدیر",telegram:"اتصال تلگرام",instagram:"اینستاگرام",assignments:assignmentMenuLabel(),sources:"بانک منابع",desks:"بخش‌های خبری",finance:"بخش مالی",account:"حساب کاربری",users:"مدیریت کاربران",organization:"ساختار سازمانی",chat:"گفت‌وگوی داخلی"};
 var financeNavGroups=[
  {id:"management",label:"مدیریت مالی",items:[["summary","نمای کلی مالی"],["royalties","حق‌التحریر"],["payments","پرداخت‌ها"],["staff","خبرنگاران و کارکنان"],["records","بودجه و اسناد"]]},
  {id:"analytics",label:"تنظیمات و گزارش مالی",items:[["rates","نرخ‌نامه"],["disputes","اعتراض‌ها"],["admin","پروفایل و اسناد مالی"],["reports","گزارش محرمانه مالی"],["permissions","مجوزهای مالی"]]}
 ];
 var nav=h("nav",{"aria-label":"سربرگ‌های بخش تحریریه"});
 var overviewGroup=navGroups.find(function(g){return g.label==="نمای کلی"&&g.items.length===1&&g.items[0].id==="dashboard"});
 var overview=overviewGroup?overviewGroup.items[0]:null;
 var navNo=0;if(overview){navNo++;nav.appendChild(h("button",{type:"button",onclick:function(){S.openNavGroup=null;S.closedNavGroup=null;setTab("dashboard")}},[navIcon("dashboard"),fa(navNo)+". "+overview.label]))}
 if(financeOnly)financeNavGroups.forEach(function(group){
  navNo++;var groupNo=navNo;var details=h("details",{class:"nav-group",open:S.openNavGroup==="finance-"+group.id&&S.closedNavGroup!=="finance-"+group.id});
  var financeSummary=h("summary",{},[navIcon(group.id),fa(groupNo)+". "+group.label]);
  financeSummary.addEventListener("click",function(){if(S.tab==="account"){closeAccountView();S.openNavGroup="finance-"+group.id;S.closedNavGroup=null;render()}else if(details.open){S.openNavGroup=null;S.closedNavGroup="finance-"+group.id}else{S.openNavGroup="finance-"+group.id;S.closedNavGroup=null}});
  details.appendChild(financeSummary);
  var links=h("div",{class:"nav-group-items"});
  group.items.forEach(function(t,idx){links.appendChild(h("button",{type:"button",onclick:function(){window.location.href="/panel/finance#"+t[0]}},[navIcon("management"),fa(groupNo)+"-"+fa(idx+1)+". "+t[1]]))});
  details.appendChild(links);
  details.addEventListener("toggle",function(){if(details.open)nav.querySelectorAll("details.nav-group").forEach(function(other){if(other!==details)other.open=false})});
  nav.appendChild(details);
 });
 navGroups.forEach(function(group){
  if(group===overviewGroup)return;
  var items=group.items;
  if(!items.length)return;
  var active=items.some(function(t){return t.id===S.tab&&(!t.scope||t.scope===S.assignmentScope)});
  navNo++;var groupNo=navNo;var details=h("details",{class:"nav-group"+(active?" active-group":""),open:(active||S.openNavGroup===group.id)&&S.closedNavGroup!==group.id});
  var summary=h("summary",{},[navIcon(group.id),fa(groupNo)+". "+group.label]);
  summary.addEventListener("click",function(){if(S.tab==="account"&&group.id!=="account"){closeAccountView();S.openNavGroup=group.id;S.closedNavGroup=null;render()}else if(S.tab==="account"&&group.id==="account"&&details.open){closeAccountView();S.openNavGroup=null;S.closedNavGroup=group.id;render()}else if(details.open){S.openNavGroup=null;S.closedNavGroup=group.id}else{S.openNavGroup=group.id;S.closedNavGroup=null}});
  details.appendChild(summary);
  var links=h("div",{class:"nav-group-items"});
  items.forEach(function(t,idx){links.appendChild(h("button",{class:S.tab===t.id&&(!t.scope||t.scope===S.assignmentScope)?"on":"",type:"button",onclick:function(){S.openNavGroup=group.id;S.closedNavGroup=null;if(t.href)window.location.href=t.href;else if(t.scope)openAssignments(t.scope);else setTab(t.id,false,t.id==="account")}},[navIcon(t.id),fa(groupNo)+"-"+fa(idx+1)+". "+t.label]))});
  details.appendChild(links);
  details.addEventListener("toggle",function(){if(details.open)nav.querySelectorAll("details.nav-group").forEach(function(other){if(other!==details)other.open=false})});
  nav.appendChild(details);
 });
 navNo++;nav.appendChild(h("button",{class:"logout-nav",type:"button",onclick:logout},[fa(navNo)+". خروج"]));
 var sidebar=h("aside",{class:"sidebar"},[h("div",{class:"sidebar-label"},[financeOnly?"بخش مالی":"بخش تحریریه"]),nav]);
 var masthead=h("div",{},[]);masthead.innerHTML=document.getElementById("panel-header-template").innerHTML;var mastheadActions=masthead.querySelector(".header-actions");var roleSwitcher=roleViewSwitcher();if(roleSwitcher)mastheadActions.appendChild(roleSwitcher);mastheadActions.appendChild(h("div",{class:"user-chip"},[h("span",{class:"user-dot"}),S.user.display_name]));root.appendChild(masthead);if(window.renderPanelAccessNav)window.renderPanelAccessNav();
 var section=h("section",{});
 var menuHome=S.menuHome===true;
 var pageTitle=page?(page.type==="workflow"?({automatic:"تولید خبر",manual:"تولید خبر",radar:"تولید خبر",smart:"تنظیمات انتشار هوشمند"}[page.mode]||"تولید خبر"):page.type==="articles"?(page.action==="new"?"ثبت دستی خبر":page.action==="edit"?"ویرایش خبر":page.action==="detail"?"پرونده خبر":"فهرست خبرها"):page.type==="ideas"?(page.action==="new"?"ثبت سوژه":page.action==="detail"?"پرونده سوژه":"فهرست سوژه‌ها"):({radar:"رادار خبری",factcheck:"راستی‌آزمایی",finalapproval:"منتظر تأیید انتشار",editorialreview:"صف مدیر"}[page.type]||"فضای کاری")):(titleMap[S.tab]||"پنل تحریریه");var mastheadTitle=masthead.querySelector(".panel-masthead-title h1");if(mastheadTitle)mastheadTitle.textContent=menuHome?(financeOnly?"بخش مالی":"بخش تحریریه"):pageTitle;document.title=(menuHome?(financeOnly?"بخش مالی":"بخش تحریریه"):pageTitle)+" | فصل سوم";var welcomeBox=h("div",{class:"card",style:"background:linear-gradient(135deg,#01294e,#013765);color:#fff;border-bottom:3px solid #daa521;display:flex;gap:14px;align-items:center;justify-content:center;flex-direction:column;flex-wrap:wrap;text-align:center"},[h("div",{id:"welcome-photo",style:"width:84px;height:84px;aspect-ratio:1;border-radius:50%;border:3px solid #daa521;background:#ffffff22;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:0 0 auto;font-size:30px;font-weight:800;color:#fff;text-align:center"},[(S.user.display_name||"ف").trim().charAt(0)]),h("div",{style:"flex:1;min-width:200px;width:100%;text-align:center"},[h("strong",{id:"welcome-name",style:"font-size:17px;display:block;text-align:center"},[(function(){var hr=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",hour:"numeric",hourCycle:"h23"}).format(new Date()));return S.user.display_name+"، "+(hr>=5&&hr<12?"صبح بخیر":hr>=12&&hr<19?"عصر بخیر":"شب بخیر")})()]),h("div",{id:"welcome-title",style:"color:#cfe0ef;font-size:13px;text-align:center"},["مشخصات و عکس و شبایتان را در پیشخوان اعضا کامل کنید و مطالب و مبالغ و فیش‌ها را در مدیریت مالی ببینید."]),h("div",{id:"welcome-missing",style:"color:#ffe9a8;font-size:13px;text-align:center"},[])]),h("div",{style:"display:flex;gap:8px;flex-wrap:wrap;justify-content:center"},[h("a",{class:"btn",href:"/panel/members"},["پیشخوان اعضا"]),h("a",{class:"btn ghost",href:"/panel/finance#my-articles"},["مطالب و فیش‌های من"])])]);api("/api/members/me").then(function(d){var m=d.member||{};if(Array.isArray(d.editorial_menu)){var menuKey=(S.user.id||"")+"|"+(S.activeRole||"")+"|"+(S.user.roles||[]).join(",")+"|"+JSON.stringify(d.editorial_menu);if(S.editorialMenuKey!==menuKey){S.editorialMenuKey=menuKey;S.editorialMenu=d.editorial_menu;if(S.menuHome===true){render();return}}}var wn=document.getElementById("welcome-name");if(wn&&m.greeting_name){var hr2=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",hour:"numeric",hourCycle:"h23"}).format(new Date()));wn.textContent=m.greeting_name+"، "+(hr2>=5&&hr2<12?"صبح بخیر":hr2>=12&&hr2<19?"عصر بخیر":"شب بخیر")} var t=document.getElementById("welcome-title");var roleOpt=(S.user.roleOptions||[]).find(function(o){return o.code===S.activeRole});if(t)t.textContent=(roleOpt?roleOpt.title:(m.display_title||""))+" ـ مشخصات و عکس و شبایتان را در پیشخوان اعضا کامل کنید و مطالب و مبالغ و فیش‌ها را در مدیریت مالی ببینید.";var miss=[];if(!m.has_photo)miss.push("عکس");if(!m.iban_masked)miss.push("شبا");if(!m.mobile)miss.push("تلفن همراه");if(!m.national_code_masked)miss.push("شماره ملی");var wm=document.getElementById("welcome-missing");if(wm)wm.textContent=miss.length?("اقلام ناقص شما: "+miss.join("، ")):"مشخصات اصلی شما کامل است.";if(m.photo_path){var photoHeaders={};if(S.token)photoHeaders.Authorization="Bearer "+S.token;if(S.activeRole)photoHeaders["x-active-role"]=S.activeRole;fetch(m.photo_path,{credentials:"same-origin",headers:photoHeaders}).then(function(r){if(!r.ok||!(r.headers.get("content-type")||"").startsWith("image/"))throw new Error("photo");return r.blob()}).then(function(b){var box=document.getElementById("welcome-photo");if(box){var img=document.createElement("img");img.alt="";img.style.cssText="display:block;width:100%;height:100%;object-fit:cover;object-position:center";img.onload=function(){box.innerHTML="";box.appendChild(img)};img.onerror=function(){URL.revokeObjectURL(img.src)};img.src=URL.createObjectURL(b)}}).catch(function(){})}}).catch(function(){});
 if(menuHome){
  welcomeBox.appendChild(sidebar);
  root.appendChild(h("div",{class:"welcome-wrap",style:"max-width:1120px;margin:14px auto 0;padding:0 14px"},[welcomeBox]));
 }else{
  var backToHeadings=h("button",{class:"btn editorial-subpage-back",type:"button",onclick:function(){S.menuHome=true;S.page=null;if(S.tab==="account"){S.accountExplicit=false;S.tab="dashboard"}window.history.pushState({panelTab:"dashboard"},"","/panel");render()}},[financeOnly?"بازگشت به سربرگ‌های مالی":"بازگشت به سربرگ‌های تحریریه"]);
  section.appendChild(backToHeadings);
  section.appendChild(h("div",{class:"content-head"},[h("div",{},[h("h2",{},[pageTitle])])]));section.appendChild(main);
  root.appendChild(h("div",{class:"workspace editorial-subpage"},[section]));
 }
 applyTheme();
 if(S.awaitingPublishCount===null&&!S.managerCountLoading&&tabs.some(function(t){return t[0]==="dashboard"||t[0]==="finalapproval"||t[0]==="editorialreview"})){S.managerCountLoading=true;api("/api/dashboard/summary").then(function(d){var summary=d.summary||{};if(summary.manager_review!==undefined)S.managerReviewCount=Number(summary.manager_review||0);if(summary.awaiting_publish!==undefined){S.awaitingPublishCount=Number(summary.awaiting_publish||0);S.awaitingPublishFromServer=true}}).catch(function(){}).finally(function(){S.managerCountLoading=false;render()})}
 loadDesks().then(function(){if(menuHome)return;var sub=root.querySelector("header .masthead-subtitle");if(sub&&(S.user.departmentDeskIds||[]).length){var d=S.desks.find(function(x){return S.user.departmentDeskIds.includes(x.id)});sub.textContent=d?d.title:"فضای اختصاصی دپارتمان"}if(page){if(page.type==="workflow")workflowModeView(main,page.mode);else if(page.type==="articles"&&page.action==="list")articlesView(main);else if(page.type==="articles"&&page.action==="new")articleEditorView(main,null);else if(page.type==="articles"&&page.action==="edit")articleEditorView(main,page.id);else if(page.type==="articles"&&page.action==="detail")articleDetailView(main,page.id);else if(page.type==="ideas"&&page.action==="list")ideasView(main);else if(page.type==="ideas"&&page.action==="new")ideaCreateView(main);else if(page.type==="ideas"&&page.action==="detail")ideaDetailView(main,page.id);else if(page.type==="radar")radarView(main);else if(page.type==="factcheck")factCheckView(main);else if(page.type==="finalapproval")finalApprovalView(main);else if(page.type==="editorialreview")editorialReviewView(main);else publicationWorkspaceView(main)}else if(S.tab==="publication")publicationWorkspaceView(main);else if(S.tab==="editorial-desk")editorialDeskView(main);else if(S.tab==="analytics")analyticsView(main);else if(S.tab==="ai-usage")aiUsageView(main);else if(S.tab==="technical-restore")technicalRestoreView(main);else if(S.tab==="dashboard")dashboardView(main);else if(S.tab==="ideas")ideasView(main);else if(S.tab==="radar")radarView(main);else if(S.tab==="essays")essaysView(main);else if(S.tab==="articles")articlesView(main);else if(S.tab==="factcheck")factCheckView(main);else if(S.tab==="finalapproval")finalApprovalView(main);else if(S.tab==="editorialreview")editorialReviewView(main);else if(S.tab==="telegram")telegramView(main);else if(S.tab==="instagram")instagramView(main);else if(S.tab==="assignments")assignmentsView(main,true,S.assignmentScope);else if(S.tab==="sources")sourcesView(main);else if(S.tab==="desks")desksView(main);else if(S.tab==="finance")financeHomeView(main);else if(S.tab==="account")accountView(main);else if(S.tab==="organization")organizationView(main);else if(S.tab==="chat")chatView(main);else usersView(main)}).catch(fail)
}

function workflowRunCard(w){
 var card=h("div",{class:"card"}),percent=Math.max(0,Math.min(100,Number(w.progress)||0));
 var statusLabels={in_progress:"در حال انجام",blocked:"مسدود",image_blocked:"توقف کنترل تصویر",failed:"ناموفق",cancelled:"لغوشده",waiting_user:"در انتظار ویرایش",waiting_manager:"در انتظار تأیید مدیر ارشد، مدیر رسانه یا سردبیر",ready_to_publish:"آماده انتشار",completed:"تکمیل‌شده",approved:"تأییدشده"};
 function nextAction(){
  if(articleLegalIncomplete({publish_ready:w.article_publish_ready,publish_ready_reasons:w.article_publish_ready_reasons},w,null)&&w.article_id)return legalContinueButton(w.article_id,null,function(){setTimeout(render,600)});
  if(w.status==="in_progress"&&w.radar_item_id&&Date.now()-serverTimeMs(w.updated_at)>=LIVE_STALE_MS){
   var resumeBtn=h("button",{class:"btn workflow-primary-action",type:"button"},["ادامه پردازش"]);
   resumeBtn.addEventListener("click",function(){
    resumeBtn.disabled=true;resumeBtn.textContent="در حال ادامه پردازش…";
    api("/api/drafts/run","POST",{action:"resume_stalled",radar_item_id:w.radar_item_id,workflow_id:w.id,retry_of:true}).then(function(){
     toast("ادامه پردازش آغاز شد؛ پیشرفت آن در همین کارت دیده می‌شود.");
     setTimeout(render,600);
    }).catch(function(e){fail(e);resumeBtn.disabled=false;resumeBtn.textContent="ادامه پردازش"});
   });
   return resumeBtn;
  }
  if(w.status==="waiting_manager")return h("button",{class:"btn workflow-primary-action",type:"button",onclick:function(){openPage("editorialreview","view")}},["رفتن به صف مدیر"]);
  if(["image_blocked","blocked","failed","cancelled"].includes(w.status)){
   if(w.article_id)return h("button",{class:"btn workflow-primary-action",type:"button",onclick:function(){mem("returnWorkflowMode","automatic");openPage("articles","edit",w.article_id)}},["ویرایش خبر"]);
   if(w.status==="failed"&&w.radar_item_id){
    // گردش ناموفق بدون خبر (مثل خروجی کوتاه): دکمه همان پرونده را
    // بازتولید می‌کند، نه اینکه کاربر را به همین صفحه برگرداند.
    var retryBtn=h("button",{class:"btn workflow-primary-action",type:"button"},["بازتولید خبر"]);
    retryBtn.addEventListener("click",function(){
     retryBtn.disabled=true;retryBtn.textContent="در حال بازتولید خبر…";
     api("/api/drafts/run","POST",{radar_item_id:w.radar_item_id,workflow_id:w.id,retry_of:true}).then(function(){
      toast("بازتولید خبر آغاز شد؛ پیشرفت آن در همین کارت دیده می‌شود.");
      setTimeout(render,600);
     }).catch(function(e){fail(e);retryBtn.disabled=false;retryBtn.textContent="بازتولید خبر"});
    });
    return retryBtn;
   }
   if(w.story_idea_id)return h("button",{class:"btn workflow-primary-action",type:"button",onclick:function(){openPage("ideas","detail",w.story_idea_id)}},["مشاهده پرونده سوژه"]);
   return null;
  }
  if(["waiting_user","ready_to_publish","approved"].includes(w.status)){
   if(!articleIsPublishReady({publish_ready:w.article_publish_ready,publish_ready_reasons:w.article_publish_ready_reasons},w,null)&&w.article_id)return h("button",{class:"btn workflow-primary-action",type:"button",onclick:function(){mem("returnWorkflowMode","automatic");openPage("articles","edit",w.article_id)}},["ویرایش و تکمیل خبر"]);
   if(w.article_id&&canFinalPublish({author_id:w.article_author_id||null}))return h("button",{class:"btn workflow-primary-action",type:"button",onclick:function(){openPage("finalapproval","view")}},["تأیید نهایی و انتشار"]);
   if(w.article_id)return h("span",{class:"mut awaiting-senior-status"},["در انتظار تأیید نهایی مدیر ارشد"]);
   if(w.story_idea_id)return h("button",{class:"btn workflow-primary-action",type:"button",onclick:function(){openPage("ideas","detail",w.story_idea_id)}},["مشاهده پرونده سوژه"]);
   return null;
  }
  return null;
 }
 if(workflowIsStopped(w)){
  var stoppedTitle=w.article_title||w.story_title||statusLabels[w.status]||"متوقف";
  var titleNode=(w.article_id||w.story_idea_id)?h("button",{class:"workflow-card-title",type:"button",onclick:function(){if(w.article_id){mem("returnWorkflowMode","automatic");openPage("articles","edit",w.article_id)}else openPage("ideas","detail",w.story_idea_id)}},[stoppedTitle]):h("strong",{},[stoppedTitle]);
  card.appendChild(h("div",{class:"row"},[titleNode,h("span",{class:"tag"},[statusLabels[w.status]||"متوقف"])]));
  card.appendChild(h("p",{class:"workflow-stop-reason"},["علت توقف: "+workflowStopReason(w)]));
  if(w.status==="waiting_manager"){var wmInput={};try{wmInput=JSON.parse(w.input_json||"{}")}catch(_){}card.appendChild(h("p",{class:"workflow-stop-reason"},["در انتظار "+(wmInput.waiting_for||"تأیید سردبیر یا مدیر")+" از "+fdateTime(wmInput.waiting_since||w.updated_at)]))}
  var stoppedAction=nextAction();if(stoppedAction)card.appendChild(stoppedAction);
  var stoppedAttach=attachmentControlsFor({article_id:w.article_id||null,desk_id:w.article_desk_id,author_id:w.article_author_id||null,article_status:w.article_status||""},function(){setTimeout(render,600)});if(stoppedAttach)card.appendChild(stoppedAttach);
  if(!["completed","cancelled"].includes(w.status)&&canRejectFinal(w.article_desk_id))card.appendChild(deleteItemButton(w.article_id?{kind:"article",id:w.article_id,onDone:function(){card.remove()}}:{kind:"queue",workflow_id:w.id,onDone:function(){card.remove()}}));
  return card;
 }
 card.appendChild(h("div",{class:"row"},[h("strong",{},[w.current_step||"در حال پردازش"]),h("span",{class:"tag"},[fa(percent)+"٪ · "+(statusLabels[w.status]||"نامشخص")])]));
 card.appendChild(unifiedEditorialProgress({id:w.article_id||w.radar_item_id,status:w.article_status||"",idea_status:w.idea_status||"",publish_ready:w.article_publish_ready,publish_ready_reasons:w.article_publish_ready_reasons},w,"workflow"));
 if(w.status==="in_progress"){var runBadge=liveActivityBadge(w.created_at,w.updated_at);if(runBadge)card.appendChild(runBadge)}
 if(["waiting_user","waiting_manager"].includes(w.status)){var wInput={};try{wInput=JSON.parse(w.input_json||"{}")}catch(_){}card.appendChild(h("p",{class:"workflow-stop-reason"},["در انتظار "+(wInput.waiting_for||(w.status==="waiting_manager"?"تأیید سردبیر یا مدیر":"تأیید ویراستار یا مدیر برای انتشار"))+" از "+fdateTime(wInput.waiting_since||w.updated_at)]))}
 var publicationNote=workflowPublicationNote(w);if(publicationNote)card.appendChild(publicationNote);
 var action=nextAction();if(action)card.appendChild(action);
 var workflowAttach=attachmentControlsFor({article_id:w.article_id||null,desk_id:w.article_desk_id,author_id:w.article_author_id||null,article_status:w.article_status||""},function(){setTimeout(render,600)});if(workflowAttach)card.appendChild(workflowAttach);
 if(!["completed","cancelled"].includes(w.status)&&canRejectFinal(w.article_desk_id))card.appendChild(deleteItemButton(w.article_id?{kind:"article",id:w.article_id,onDone:function(){card.remove()}}:{kind:"queue",workflow_id:w.id,onDone:function(){card.remove()}}));
 return card;
}
function draftOnlyPublicationInput(format){return {auto_publish:false,publication_mode:"after_verification",scheduled_publish_at:null,production_format:format==="analytical_report"?"analytical_report":"news"}}
function selectSubject(id,input){
 return api("/api/radar/items/"+encodeURIComponent(id)+"/select","POST",{channel:mem("workflowChannel")||"site",input:input||draftOnlyPublicationInput()})
  .then(function(selection){
   if(!selection.shouldStartDraft)return {selection:selection,result:null};
   return api("/api/drafts/run","POST",{radar_item_id:id,workflow_id:selection.workflowId}).then(function(result){return {selection:selection,result:result}});
  });
}
function publicationAutomationControls(){
 var draft=h("input",{type:"radio",name:"publication-choice",value:"draft",checked:true}),
     automatic=h("input",{type:"radio",name:"publication-choice",value:"automatic"}),
     scheduledChoice=h("input",{type:"radio",name:"publication-choice",value:"scheduled"}),
     scheduled=jalaliDateTimePicker({withTime:true,requireFuture:true,placeholder:"انتخاب تاریخ و ساعت شمسی انتشار"});
 scheduled.setDisabled(true);
 [draft,automatic,scheduledChoice].forEach(function(r){r.addEventListener("change",function(){scheduled.setDisabled(!scheduledChoice.checked)})});
 var formatField=productionFormatField("news");
 var node=h("div",{class:"card"},[h("strong",{},["قالب تولید و انتخاب انتشار"]),formatField.node,h("p",{class:"mut"},["«خبر» قالب روزانه فصل سوم است؛ «گزارش تحلیلی» با روتیتر، میان‌تیترهای موضوعی و حجم بلندتر (۱۰۰۰ تا ۱۵۰۰ واژه) تولید می‌شود."]),h("div",{class:"pub-choices"},[
  h("label",{class:"pub-choice"},[draft,"فقط پیش‌نویس"]),
  h("label",{class:"pub-choice"},[automatic,"انتشار خودکار پس از کنترل‌ها — اجازه انتشار خودکار پس از عبور از کنترل نهایی"]),
  h("label",{class:"pub-choice"},[scheduledChoice,"انتشار در زمان مشخص"]),
  h("div",{class:"pub-schedule"},[h("span",{},["زمان انتشار (شمسی، ساعت تهران)"]),scheduled.node])
 ]),h("p",{class:"mut"},["انتشار خودکار و زمان‌بندی‌شده فقط پس از عبور از همه کنترل‌های نهایی انجام می‌شود؛ خبر حساس با تأیید تکی منتشر می‌شود و دسته پیش‌تر ممنوعه فقط با تأیید ثبت‌شده مدیر رسانه یا سردبیر و انتشار انسانی منتشر می‌شود."])]);
 return {node:node,payload:function(){
  if(scheduledChoice.checked){
   if(!scheduled.valueIso())throw new Error("برای انتشار در زمان مشخص، زمان انتشار الزامی است.");
   var target=new Date(scheduled.valueIso());
   if(!Number.isFinite(target.getTime()))throw new Error("زمان هدف انتشار معتبر نیست.");
   if(target.getTime()<=Date.now())throw new Error("زمان انتشار باید در آینده باشد.");
   return {auto_publish:true,publication_mode:"scheduled",scheduled_publish_at:target.toISOString(),production_format:formatField.value()};
  }
  if(automatic.checked)return {auto_publish:true,publication_mode:"automatic",scheduled_publish_at:null,production_format:formatField.value()};
  return draftOnlyPublicationInput(formatField.value());
 }};
}
function workflowPublicationNote(workflow){
 if(!workflow)return null;
 var input={};try{input=JSON.parse(workflow.input_json||"{}")}catch{}
 if(workflow.status==="image_blocked")return h("p",{class:"mut"},[input.stop_reason||"پیوست تصویر معتبر انجام نشد؛ گردش در مرحله کنترل تصویر متوقف است."]);
 if(input.last_publish_error)return h("p",{class:"mut"},["مانع ثبت‌شده در کنترل انتشار: "+input.last_publish_error]);
 if(input.publication_mode==="after_verification"||input.publish_mode==="immediate"||input.publish_mode==="scheduled")return h("p",{class:"mut"},["مراحل خودکار تکمیل می‌شوند؛ انتشار نهایی فقط با کلیک صریح در انتهای صفحه ویرایش خبر انجام می‌شود."]);
 return null;
}
function automaticWorkflowView(box,sharedControls){
 var intro=h("div",{class:"card"},[h("strong",{},["بانک سوژه رادار"]),h("p",{class:"mut"},["سوژه‌های ۴۸ ساعت اخیر را انتخاب کنید؛ بررسی منابع، تدوین، راستی‌آزمایی و کنترل تصویر خودکار انجام می‌شود. فقط ویرایش خبر و دستور انتشار اقدام انسانی هستند."])]);
 var search=h("input",{type:"search",placeholder:"جست‌وجو در عنوان و خلاصه سوژه‌ها"}),desk=h("select",{}),pickList=h("div",{}),runList=h("div",{}),more=h("button",{class:"btn ghost",type:"button"},["بارگذاری سوژه‌های بیشتر"]);
 var departmentSearch=h("button",{class:"btn",type:"button"},["جستجوی خبر برای همه دپارتمان‌ها"]),departmentSearchStatus=h("p",{class:"mut"},[]);
 var allItems=[],offset=0,total=0,loading=false,departmentDiagnostics=null,automation=sharedControls||publicationAutomationControls(),pollDelay=7000;
 // گزینه‌های دپارتمان ثابت و با کد دسته‌بندی سرورند، نه ساخته‌شده از
 // سوژه‌های بارگذاری‌شده؛ دپارتمان خالی هم قابل انتخاب و جست‌وجوست.
 var bankDepartments=[{value:"citizenship",code:"rights",title:"حقوق شهروندی"},{value:"society",code:"society",title:"حقوق و جامعه"},{value:"education",code:"education-public",title:"آموزش حقوقی"},{value:"business",code:"economy",title:"حقوق کسب‌وکار و اقتصاد"},{value:"multimedia",code:"multimedia",title:"چندرسانه‌ای"},{value:"international",code:"world",title:"بین‌الملل"},{value:"daily-report",code:"daily-report",title:"گزارش روز"},{value:"other",code:"other",title:"سایر سوژه‌ها"}];
 var assignedDeskIds=S.user.departmentDeskIds||[],globalBankView=has(["admin","media_manager","chief_editor","desk_editor"]);
 if(assignedDeskIds.length&&!globalBankView)bankDepartments=bankDepartments.filter(function(d){return S.desks.some(function(x){return x.code===d.code&&assignedDeskIds.includes(x.id)})});
 desk.appendChild(h("option",{value:""},["همه دپارتمان‌ها"]));
 bankDepartments.forEach(function(d){desk.appendChild(h("option",{value:d.value},[d.title]))});
 function selectedDepartment(){return bankDepartments.find(function(d){return d.value===desk.value})||null}
 function updateDepartmentSearchButton(){var d=selectedDepartment();departmentSearch.textContent=d&&d.code!=="other"?"جستجوی خبر برای این دپارتمان":"جستجوی خبر برای همه دپارتمان‌ها"}
 box.appendChild(intro);if(!sharedControls)box.appendChild(automation.node);box.appendChild(h("div",{class:"card"},[h("strong",{},["بانک سوژه‌ها و رادار خبری"]),h("div",{class:"bar"},[search,desk]),h("div",{class:"bar"},[departmentSearch]),departmentSearchStatus]));box.appendChild(pickList);box.appendChild(more);
 box.appendChild(runList);
 function rejectBankButton(item){
  var btn=deleteItemButton({kind:"radar",id:item.id,onDone:function(){allItems=allItems.filter(function(x){return x.id!==item.id});total=Math.max(0,total-1);renderItems()}});return btn;
 }
 function renderItems(){
  pickList.textContent="";var q=String(search.value||"").trim().toLocaleLowerCase(),rows=allItems.filter(function(x){var t=[x.title,x.summary,x.ai_summary,x.ai_reason,x.source_title].join(" ").toLocaleLowerCase();return !q||t.includes(q)});
  if(!rows.length){
   var emptyText;
   if(q)emptyText="در سوژه‌های بارگذاری‌شده این دپارتمان، موردی با این جست‌وجو پیدا نشد.";
   else if(departmentDiagnostics){
    var dg=departmentDiagnostics,reasons=[];
    if(dg.below_score_recent)reasons.push(fa(dg.below_score_recent)+" سوژه زیر امتیاز ۷۵");
    if(dg.unscored_recent)reasons.push(fa(dg.unscored_recent)+" سوژه در انتظار ارزیابی");
    if(dg.untranslated_recent)reasons.push(fa(dg.untranslated_recent)+" سوژه بدون ترجمه آماده");
    if(dg.outside_window_new)reasons.push(fa(dg.outside_window_new)+" سوژه خارج از بازه ۴۸ ساعته");
    if(dg.promoted_in_production)reasons.push(fa(dg.promoted_in_production)+" سوژه قبلاً انتخاب و وارد تولید شده");
    emptyText=(desk.value?"برای دپارتمان «"+dg.title+"»":"در رادار")+" در حال حاضر سوژه واجد شرایط تازه‌ای نیست"+(reasons.length?"؛ "+reasons.join("، ")+".":" و سوژه‌ای با این دسته‌بندی ثبت نشده است.")+(desk.value?" با دکمه «جستجوی خبر برای این دپارتمان» خبر تازه بگیرید.":" با دکمه «جستجوی خبر برای همه دپارتمان‌ها» رادار را تازه کنید.");
   }else emptyText=allItems.length?"با این فیلتر سوژه‌ای پیدا نشد.":"سوژه واجد شرایطی در رادار وجود ندارد؛ با دکمه جستجوی خبر، رادار را تازه کنید.";
   pickList.appendChild(h("p",{class:"mut"},[emptyText]));
  }
  rows.forEach(function(item){
   var card=h("article",{class:"card"});
   card.appendChild(h("strong",{},[item.title]));
   card.appendChild(h("div",{class:"meta"},[(item.desk_title||"بدون دپارتمان"),"اولویت "+fa(item.ai_score||0)+" از ۱۰۰",item.source_title||"منبع نامشخص",item.published_at?"انتشار منبع: "+fdateTime(item.published_at):"",item.discovered_at?"ورود به رادار: "+fdateTime(item.discovered_at):""]));
   if(item.ai_summary||item.summary)card.appendChild(h("p",{class:"mut"},[(item.ai_summary||item.summary||"").slice(0,420)]));
   if(item.ai_reason)card.appendChild(h("p",{class:"mut"},["دلیل اولویت: "+item.ai_reason]));
   if(item.editorial_classification==="blocked"){
    // دسته ممنوعه با علت و محل دیده می‌شود، اما دکمه انتخاب تولید ندارد
    // و با اولویت بالا بالای بانک نمی‌نشیند (مرتب‌سازی سمت سرور).
    card.appendChild(h("span",{class:"tag"},["مسدود — دسته ممنوعه"]));
    card.appendChild(h("p",{class:"mut"},[item.editorial_reason||"این موضوع در دسته ممنوعه بازداشت، دستگیری، حبس، توقیف اشخاص یا امنیت داخلی قرار دارد و قابل تولید و انتشار نیست."]));
    var blockedBar=h("div",{class:"bar"},[h("span",{class:"mut"},["قابل انتخاب نیست — دسته ممنوعه"])]);if(canDismissRadar(item))blockedBar.appendChild(rejectBankButton(item));card.appendChild(blockedBar);
   }else{
    if(item.editorial_classification==="manager_review"){
     card.appendChild(h("span",{class:"tag"},[item.former_banned?"حساس — تأیید مدیر رسانه یا سردبیر":"حساس — تأیید مدیر رسانه یا سردبیر"]));
     card.appendChild(h("p",{class:"mut"},[item.editorial_reason||"انتشار این خبر فقط با تأیید جداگانه سردبیر و مدیر سایت ممکن است."]));
    }
    var bankBar=h("div",{class:"bar"},[]);
    if(canSelectSubject(item)){var select=h("button",{class:"btn",type:"button"},["انتخاب سوژه"]);select.addEventListener("click",function(){startWorkflow(item,select)});bankBar.appendChild(select)}
    if(canDismissRadar(item))bankBar.appendChild(rejectBankButton(item));
    if(bankBar.children.length)card.appendChild(bankBar);
   }
   pickList.appendChild(card);
  })
 }
 function loadMore(reset){if(loading)return;loading=true;more.disabled=true;more.textContent="در حال دریافت بانک سوژه‌ها…";if(reset){offset=0;allItems=[];departmentDiagnostics=null}var url="/api/radar/items?active=1&limit=100&offset="+offset+(desk.value?"&desk="+encodeURIComponent(desk.value):"");api(url).then(function(d){var rows=d.items||[];allItems=allItems.concat(rows);offset=Number(d.nextOffset||offset+rows.length);total=Number(d.total||allItems.length);departmentDiagnostics=d.departmentDiagnostics||departmentDiagnostics;renderItems();more.hidden=offset>=total;more.disabled=offset>=total;more.textContent=offset>=total?"همه خبرهای تازه رادار بارگذاری شدند.":"بارگذاری سوژه‌های بیشتر ("+fa(Math.max(0,total-offset))+" باقی‌مانده)"}).catch(function(e){fail(e);more.disabled=false;more.textContent="تلاش دوباره برای بارگذاری"}).finally(function(){loading=false})}
 function loadRuns(){
  if(S.workflowTimer){clearTimeout(S.workflowTimer);S.workflowTimer=null}
  api("/api/publication-workflows?mode=automatic").then(function(d){
   runList.textContent="";
   var rows=d.workflows||[];
   // صفحه اصلی تولید خبر هرگز خودکار وارد پرونده یک خبر نمی‌شود؛ خبر آماده
   // فقط به‌صورت کارت در همین صفحه دیده می‌شود و ورود به آن با کلیک کاربر است.
   rows.slice(0,40).forEach(function(w){
    var card=h("article",{class:"card"}),title=w.article_title||w.story_title||"گردش خودکار";
    card.appendChild(h("strong",{},[title]));
    card.appendChild(workflowRunCard(w));
    runList.appendChild(card);
   });
   if(!rows.length)runList.appendChild(h("p",{class:"mut"},["هنوز سوژه‌ای انتخاب نشده است."]));
   if(rows.some(function(w){return w.status==="in_progress"})){S.workflowTimer=setTimeout(loadRuns,pollDelay);pollDelay=pollDelay<15000?15000:30000}else pollDelay=7000;
  }).catch(function(e){fail(e);S.workflowTimer=setTimeout(loadRuns,30000)})
 }
 function startWorkflow(item,button){
  var workflowInput;try{workflowInput=automation.payload()}catch(e){fail(e);return}
  button.disabled=true;button.textContent="در حال ثبت انتخاب سوژه…";
  selectSubject(item.id,workflowInput).then(function(out){
   if(!out.selection.shouldStartDraft){toast("این سوژه قبلاً انتخاب شده است؛ گردش موجود با وضعیت "+out.selection.status+" حفظ شد.");renderItems();loadRuns();return}
   var result=out.result;
   if(result&&result.queued)toast("مرحله اول ثبت شد؛ پردازش تدوین در پس‌زمینه ادامه می‌یابد.");
   else if(result&&Number(result.created||0)>0)toast("مرحله اول ثبت شد؛ پیش‌نویس ساخته شد و بررسی‌ها ادامه دارد.");
   else throw new Error(result&&result.daily_limit_reached?"سقف روزانه تولید خبر تکمیل شده است.":(result&&result.message)||"برای این سوژه پیش‌نویسی ساخته نشد.");
   renderItems();loadRuns();
  }).catch(function(e){fail(e);button.disabled=false;button.textContent="تلاش دوباره برای انتخاب سوژه";loadRuns()})
 }
 function searchDepartmentNews(){
  var d=selectedDepartment(),scoped=d&&d.code!=="other"?d:null;
  departmentSearch.disabled=true;
  departmentSearch.textContent=scoped?"در حال جستجوی خبر برای این دپارتمان…":"در حال جستجوی خبر برای همه دپارتمان‌ها…";
  departmentSearchStatus.textContent=scoped?"خوراک موضوعی «"+scoped.title+"» و منابع همان دپارتمان بررسی و سوژه‌های تازه ارزیابی و تریاژ می‌شوند…":"منابع رادار بررسی و سوژه‌های تازه ارزیابی و تریاژ می‌شوند…";
  api("/api/radar/search","POST",{desk:scoped?scoped.value:null}).then(function(out){
   var r=out.result||{},triage=r.triage||{};
   departmentSearchStatus.textContent="جست‌وجو تمام شد: "+fa(r.checked||0)+" منبع بررسی، "+fa(r.added||0)+" سوژه تازه ثبت، "+fa((r.ai||{}).scored||0)+" سوژه ارزیابی و "+fa(triage.checked||0)+" سوژه تریاژ شد.";
   toast("جست‌وجوی خبر تمام شد؛ فهرست بانک سوژه‌ها تازه شد.");
   loadMore(true);
  }).catch(function(e){departmentSearchStatus.textContent="جست‌وجو انجام نشد: "+(e.message||"خطای نامشخص");fail(e)}).finally(function(){departmentSearch.disabled=false;updateDepartmentSearchButton()});
 }
 search.addEventListener("input",renderItems);
 desk.addEventListener("change",function(){updateDepartmentSearchButton();departmentSearchStatus.textContent="";loadMore(true)});
 departmentSearch.addEventListener("click",searchDepartmentNews);
 more.addEventListener("click",function(){loadMore(false)});updateDepartmentSearchButton();loadMore(true);loadRuns();
}
function workflowModeView(box,mode){
 mem("workflowChannel",new URLSearchParams(window.location.search).get("channel")==="telegram"?"telegram":"site");
 if(mode!=="smart"){publicationWorkspaceView(box);return}
 box.appendChild(h("button",{class:"btn ghost back-button",type:"button",onclick:function(){setTab("publication")}},["بازگشت به تولید خبر"]));
 box.appendChild(h("div",{class:"card"},[h("strong",{},["تنظیمات انتشار هوشمند"]),h("p",{class:"mut"},["این بخش تنظیمات مدیر است: خوراک‌های تعیین‌شده رصد و سوژه‌های مرتبط داخلی و بین‌المللی بر اساس سیاست تحریریه شناسایی می‌شوند؛ تولید روزمره خبر از صفحه «تولید خبر» انجام می‌شود."])]));
 if(mode==="smart"){
  if(!has(["admin","media_manager","chief_editor"])){box.appendChild(h("p",{class:"mut"},["مدیریت سیاست‌های انتشار هوشمند فقط در اختیار مدیر یا سردبیر است."]));return}
  var title=inp("text","نام سیاست؛ مانند رصد داوری و میانجی‌گری"),desk=deskSel("انتخاب دپارتمان مقصد"),topics=h("textarea",{rows:"3",placeholder:"حوزه‌ها و موضوعات؛ هر موضوع در یک خط"}),policy=h("textarea",{rows:"5",placeholder:"سیاست مدیر، معیارهای انتخاب، منابع و خط قرمزها"}),examples=h("textarea",{rows:"4",placeholder:"نمونه‌های نگارشی مورد تأیید مدیر؛ هر نمونه در یک خط"}),geo=h("select",{},[h("option",{value:"both"},["داخلی و بین‌المللی"]),h("option",{value:"domestic"},["فقط داخلی"]),h("option",{value:"international"},["فقط بین‌المللی"])]),interval=h("select",{},[h("option",{value:"15"},["هر ۱۵ دقیقه"]),h("option",{value:"30"},["هر ۳۰ دقیقه"]),h("option",{value:"60"},["هر یک ساعت"]),h("option",{value:"180"},["هر سه ساعت"])]),active=h("input",{type:"checkbox",checked:true}),autoPublish=h("input",{type:"checkbox"}),submit=h("button",{class:"btn",type:"submit"},["ثبت سیاست"]);
  var form=h("form",{class:"card"},[h("strong",{},["تعریف سیاست انتشار هوشمند"]),field("عنوان سیاست",title),field("دپارتمان مقصد",desk),field("حوزه‌های موضوعی",topics),field("محدوده جغرافیایی",geo),field("سیاست تحریریه مدیر",policy),field("نمونه‌های نگارشی",examples),field("فاصله رصد",interval),h("label",{class:"row"},[active,"فعال‌سازی سیاست"]),h("label",{class:"row"},[autoPublish,"اجازه انتشار خودکار پس از تأیید همه کنترل‌ها"]),h("p",{class:"mut"},["خبرهای حساس صرف‌نظر از منبع، همچنان به تأیید مدیر یا سردبیر نیاز دارند؛ خبر دسته پیش‌تر ممنوعه فقط با تأیید ثبت‌شده مدیر رسانه یا سردبیر و انتشار انسانی منتشر می‌شود و هرگز خودکار منتشر نمی‌شود."]),submit]);
  form.addEventListener("submit",function(e){e.preventDefault();submit.disabled=true;api("/api/publication-workflows/smart/policies","POST",{title:title.value,desk_id:desk.value,auto_publish:autoPublish.checked,topics:topics.value.split(String.fromCharCode(10)).map(function(x){return x.trim()}).filter(Boolean),geographies:geo.value==="both"?["domestic","international"]:[geo.value],policy_text:policy.value,style_examples:examples.value.split(String.fromCharCode(10)).map(function(x){return x.trim()}).filter(Boolean),scan_interval_minutes:Number(interval.value),is_active:active.checked}).then(function(){toast("سیاست ثبت شد.");loadSmart()}).catch(fail).finally(function(){submit.disabled=false})});
  var policies=h("div",{}),items=h("div",{});
  function loadSmart(){
   policies.textContent="در حال دریافت سیاست‌ها…";items.textContent="";
   api("/api/publication-workflows/smart/policies").then(function(d){policies.textContent="";(d.policies||[]).forEach(function(p){var card=h("div",{class:"card"}),toggle=h("button",{class:"btn ghost",type:"button"},[p.is_active?"توقف سیاست":"فعال‌سازی سیاست"]),srcTitle=inp("text","عنوان منبع"),srcUrl=inp("url","نشانی خوراک RSS/Atom با HTTPS"),srcGeo=h("select",{},[h("option",{value:"domestic"},["داخلی"]),h("option",{value:"international"},["بین‌المللی"]),h("option",{value:"both"},["هر دو"])]),add=h("button",{class:"btn",type:"button"},["افزودن منبع"]);
    var editPolicy=h("button",{class:"btn ghost",type:"button"},["ویرایش حوزه‌ها و سیاست"]);
    toggle.addEventListener("click",function(){api("/api/publication-workflows/smart/policies/"+encodeURIComponent(p.id),"PATCH",{is_active:!p.is_active}).then(loadSmart).catch(fail)});
    editPolicy.addEventListener("click",function(){var nextTitle=prompt("عنوان سیاست",p.title);if(nextTitle===null)return;var nextTopics=prompt("حوزه‌ها؛ هر مورد را با خط جدید جدا کنید",JSON.parse(p.topics_json||"[]").join("\n"));if(nextTopics===null)return;var nextPolicy=prompt("سیاست تحریریه مدیر",p.policy_text||"");if(nextPolicy===null)return;var nextExamples=prompt("نمونه‌های نگارشی؛ هر نمونه در یک خط",JSON.parse(p.style_examples_json||"[]").join("\n"));if(nextExamples===null)return;var autoPublish=confirm("آیا برای این سیاست اجازه انتشار خودکار پس از عبور از تمام کنترل‌های نهایی صادر می‌کنید؟");api("/api/publication-workflows/smart/policies/"+encodeURIComponent(p.id),"PATCH",{title:nextTitle,topics:nextTopics.split("\n").map(function(x){return x.trim()}).filter(Boolean),policy_text:nextPolicy,style_examples:nextExamples.split("\n").map(function(x){return x.trim()}).filter(Boolean),auto_publish:autoPublish}).then(loadSmart).catch(fail)});
    add.addEventListener("click",function(){api("/api/publication-workflows/smart/policies/"+encodeURIComponent(p.id)+"/sources","POST",{title:srcTitle.value,feed_url:srcUrl.value,geography:srcGeo.value}).then(function(){toast("منبع اضافه شد.");loadSmart()}).catch(fail)});
    card.appendChild(h("div",{class:"row"},[h("strong",{},[p.title]),h("span",{class:"tag"},[p.is_active?"فعال":"متوقف"])]));card.appendChild(h("p",{class:"mut"},["حوزه‌ها: "+JSON.parse(p.topics_json||"[]").join("، ")]));card.appendChild(h("p",{class:"mut"},["دپارتمان مقصد: "+(S.desks.find(function(d){return d.id===p.desk_id})||{}).title+" · آخرین رصد: "+(p.last_run_at?fdate(p.last_run_at):"هنوز اجرا نشده")+" · سوژه‌های واجد شرایط: "+fa(p.eligible_count||0)+" · مجوز انتشار خودکار: "+(p.auto_publish?"فعال":"غیرفعال")]));card.appendChild(toggle);card.appendChild(editPolicy);card.appendChild(h("div",{class:"grid"},[field("عنوان منبع",srcTitle),field("نشانی خوراک",srcUrl),field("محدوده",srcGeo),add]));api("/api/publication-workflows/smart/policies/"+encodeURIComponent(p.id)+"/sources").then(function(v){(v.sources||[]).forEach(function(src){var line=h("div",{class:"row"},[h("span",{class:"mut"},[src.title+" — "+(src.is_active?"فعال":"متوقف")+(src.last_error?" — خطا: "+src.last_error:"")]),h("button",{class:"btn ghost",type:"button"},[src.is_active?"توقف":"فعال‌سازی"])]);line.lastChild.addEventListener("click",function(){api("/api/publication-workflows/smart/sources/"+encodeURIComponent(src.id),"PATCH",{is_active:!src.is_active}).then(loadSmart).catch(fail)});card.appendChild(line)})}).catch(fail);policies.appendChild(card)});if(!(d.policies||[]).length)policies.appendChild(h("p",{class:"mut"},["هنوز سیاستی تعریف نشده است."]))}).catch(fail);
   api("/api/publication-workflows/smart/items").then(function(d){items.textContent="";var rows=d.items||[];items.appendChild(h("div",{class:"card"},[h("strong",{},["نتایج رصد هوشمند"]),h("p",{class:"mut"},["سوژه‌های مرتبط در این فهرست ثبت می‌شوند؛ شناسایی خودکار به‌تنهایی مجوز انتشار نیست."])]));rows.slice(0,40).forEach(function(x){var smartStatus={discovered:"شناسایی‌شده",eligible:"واجد شرایط",processing:"در حال پردازش",matched:"تطبیق‌داده‌شده",blocked:"مسدود",rejected:"ردشده",error:"ناموفق",awaiting_verification:"در انتظار راستی‌آزمایی",manager_review:"در انتظار مدیر",awaiting_final_review:"در انتظار بازبینی نهایی",image_blocked:"توقف کنترل تصویر",published:"منتشرشده"}[x.status]||"وضعیت نامشخص";var smartCard=h("div",{class:"card"},[h("div",{class:"row"},[h("strong",{},[x.title]),h("span",{class:"tag"},[smartStatus])]),h("p",{class:"mut"},[x.source_title+" · "+({domestic:"داخلی",international:"بین‌المللی",both:"داخلی و بین‌المللی"}[x.geography]||"جغرافیای نامشخص")+" · امتیاز ارتباط "+fa(x.relevance_score||0)]),h("p",{class:"mut"},[x.decision_reason||""])]);if(x.article_id&&!["published","rejected"].includes(x.status)&&canRejectFinal(x.desk_id))smartCard.appendChild(deleteItemButton({kind:"article",id:x.article_id,onDone:function(){smartCard.remove()}}));items.appendChild(smartCard)});if(!rows.length)items.appendChild(h("p",{class:"mut"},["هنوز سوژه‌ای رصد نشده است."]))}).catch(fail);
  }
  box.appendChild(form);box.appendChild(h("h3",{},["سیاست‌ها و منابع"]));box.appendChild(policies);box.appendChild(items);
  var smartFlows=h("div",{});
  api("/api/publication-workflows?mode=smart").then(function(d){var rows=d.workflows||[];smartFlows.textContent="";rows.slice(0,20).forEach(function(w){smartFlows.appendChild(workflowRunCard(w))});if(!rows.length)smartFlows.appendChild(h("p",{class:"mut"},["هنوز گردش هوشمندی ثبت نشده است."]))}).catch(fail);
  box.appendChild(h("h3",{},["پیشرفت گردش‌های هوشمند"]));box.appendChild(smartFlows);loadSmart();
 }
}
function render(){if(S.workflowTimer){clearTimeout(S.workflowTimer);S.workflowTimer=null}if(S.user&&S.renderedTab!==S.tab){if(S.renderedTab)S.history.push(S.renderedTab);S.renderedTab=S.tab}if(!S.user){S.history=[];S.renderedTab=null;if(S.chatTimer){clearInterval(S.chatTimer);S.chatTimer=null}}else if(S.tab!=="chat"&&S.chatTimer){clearInterval(S.chatTimer);S.chatTimer=null}root.textContent="";if(inviteToken)inviteView();else if(S.user&&(S.user.roleOptions||[]).length>1&&!S.activeRole)roleChoiceView();else if(S.user)appView();else if(S.authChecking)root.appendChild(h("div",{class:"auth-shell"},[h("div",{class:"card",role:"status","aria-live":"polite"},[h("strong",{},["در حال بررسی نشست ورود…"]),h("p",{class:"mut"},["اگر نشست شما معتبر باشد، بدون ورود دوباره به همان صفحه برمی‌گردید."])])]));else authView()}

S.activeRole=mem("active-role")||null;var t0=mem("t");syncRouteState();
S.token=t0||null;render();loadInvite();api("/api/auth/me").then(function(d){S.authChecking=false;if(d.user){S.user=d.user;var opts=d.user.roleOptions||[];if(opts.length===1){S.activeRole=opts[0].code;mem("active-role",S.activeRole)}render()}else{if(t0){mem("t",null);S.token=null}render()}}).catch(function(){S.authChecking=false;if(t0){mem("t",null);S.token=null}render()})
})();
</script>
</body>
</html>`;