// Independent panel pages: keep submenu URLs bookmarkable and refresh-safe.
// Panel runtime refresh: radar department coverage and pending-score labels.
export const PANEL_HTML = String.raw`<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>پنل تحریریه فصل سوم</title>
<style>
:root{color-scheme:light;--bg:#eef2f8;--surface:#fff;--surface2:#f6f8fc;--ink:#17263d;--mut:#6d7d94;--line:#e0e6ef;--accent:#244c7a;--accent-soft:#eaf0f8;--accent-ink:#fff;--danger:#b42318;--shadow:0 8px 28px rgba(22,39,51,.055);--radius:16px}
:root[data-theme="navy"]{--bg:#eef2f8;--surface:#fff;--surface2:#f6f8fc;--ink:#17263d;--mut:#6d7d94;--line:#e0e6ef;--accent:#244c7a;--accent-soft:#eaf0f8;--accent-ink:#fff}
:root[data-theme="graphite"]{--bg:#eff0f1;--surface:#fff;--surface2:#f7f7f8;--ink:#252a30;--mut:#737980;--line:#e2e4e7;--accent:#454d57;--accent-soft:#eceef0;--accent-ink:#fff}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.85 system-ui,"Segoe UI",Tahoma,sans-serif}button,input,select,textarea{font:inherit}
#app{min-height:100vh;max-width:1600px;margin:0 auto;padding:0 26px 36px}
header{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:20px 0;margin-bottom:22px;border-bottom:1px solid var(--line)}
header h1{font-size:20px;line-height:1.4;margin:0;font-weight:800}.mut,.meta{color:var(--mut);font-size:12px}.meta{display:flex;flex-wrap:wrap;gap:8px 14px}
.brand{display:flex;align-items:center;gap:12px}.brand-mark{width:42px;height:42px;border-radius:14px;background:var(--accent);color:var(--accent-ink);display:grid;place-items:center;font-size:19px;font-weight:900}.header-actions{display:flex;align-items:center;gap:10px}.user-chip{display:flex;align-items:center;gap:8px;background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:6px 12px;color:var(--mut)}.user-dot{width:8px;height:8px;border-radius:50%;background:#244c7a}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:17px;margin-bottom:13px;display:flex;flex-direction:column;gap:10px;box-shadow:var(--shadow)}.card p{margin:0}.row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.bar{display:flex;gap:9px;flex-wrap:wrap;margin-bottom:16px;align-items:center}
.btn{background:var(--accent);color:var(--accent-ink);border:1px solid var(--accent);border-radius:10px;padding:9px 16px;font-weight:650;cursor:pointer}.btn:hover{filter:brightness(.96)}.btn:disabled{opacity:.55;cursor:wait}.btn.ghost{background:var(--surface);color:var(--accent);border:1px solid var(--line)}
input,select,textarea{font:inherit;color:var(--ink);background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;width:100%;outline:none;min-height:42px}input[type="checkbox"]{appearance:auto;-webkit-appearance:checkbox;width:20px;min-width:20px;height:20px;min-height:20px;padding:0;margin:0;flex:0 0 20px;accent-color:var(--accent);cursor:pointer}label.row{justify-content:flex-start;align-items:center;gap:9px;cursor:pointer}input:focus,select:focus,textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}textarea{resize:vertical}.bar select{width:auto;flex:1;min-width:145px}.f{display:flex;flex-direction:column;gap:5px}.f span{font-size:12px;color:var(--mut);font-weight:650}.role-picker{position:relative}.role-picker>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:44px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface2);cursor:pointer;color:var(--ink)}.role-picker>summary::-webkit-details-marker{display:none}.role-picker>summary:after{content:"⌄";color:var(--mut);font-size:16px}.role-picker[open]>summary{border-color:var(--accent);border-radius:10px 10px 0 0}.role-picker-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;padding:9px;border:1px solid var(--line);border-top:0;border-radius:0 0 10px 10px;background:var(--surface);max-height:230px;overflow:auto}.role-picker-options label{display:flex;align-items:center;gap:8px;min-width:0;padding:7px 8px;border-radius:8px;cursor:pointer}.role-picker-options label:hover{background:var(--surface2)}.role-picker-options input{width:18px;min-width:18px;min-height:18px;height:18px;padding:0;accent-color:var(--accent)}.role-selected{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.role-selected:empty{display:none}.role-selected .tag{background:var(--accent-soft);color:var(--accent);border-color:transparent}.role-picker-help{font-size:11px;color:var(--mut);margin-top:5px}@media(max-width:560px){.role-picker-options{grid-template-columns:1fr}}
.tag{font-size:11px;border:1px solid var(--line);background:var(--surface2);border-radius:999px;padding:3px 10px;color:var(--mut);white-space:nowrap}
main{min-width:0;max-width:1160px;margin:0 auto}.workspace{display:grid;grid-template-columns:224px minmax(0,1fr);gap:22px;align-items:start}.sidebar{position:sticky;top:18px;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:12px;box-shadow:var(--shadow)}.sidebar-label{font-size:11px;color:var(--mut);font-weight:800;padding:9px 12px 7px}.sidebar nav{display:flex;flex-direction:column;gap:4px}.sidebar nav button{width:100%;display:flex;align-items:center;gap:10px;text-align:right;padding:10px 12px;border:0;border-radius:10px;background:transparent;color:var(--mut);font:inherit;cursor:pointer}.sidebar nav button:before{content:"";width:7px;height:7px;border-radius:50%;background:var(--line);flex:0 0 7px}.sidebar nav button.on{background:var(--accent-soft);color:var(--accent);font-weight:800}.sidebar nav button.on:before{background:var(--accent)}
.content-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 16px}.journey{background:var(--surface);border:1px solid var(--line);border-radius:14px;padding:12px;margin:0 0 14px;box-shadow:var(--shadow)}.journey-path{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11px;color:var(--mut);margin-bottom:10px}.journey-steps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.journey-step{border:1px solid var(--line);background:var(--surface2);color:var(--mut);border-radius:9px;padding:7px 5px;text-align:center;font-size:11px;line-height:1.6}.journey-step.done{border-color:var(--accent);color:var(--accent)}.journey-step.current{background:var(--accent);color:#fff;border-color:var(--accent);font-weight:800}.journey-step:disabled{opacity:.55}.chat-layout{display:grid;grid-template-columns:230px minmax(0,1fr);gap:12px}.chat-contacts{display:flex;flex-direction:column;gap:6px}.chat-thread{min-height:320px;max-height:55vh;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:12px;background:var(--surface2);border:1px solid var(--line);border-radius:12px}.chat-msg{max-width:85%;padding:9px 12px;border-radius:12px;background:var(--surface);border:1px solid var(--line);white-space:pre-wrap;overflow-wrap:anywhere}.chat-msg.mine{align-self:flex-start;background:var(--accent-soft);border-color:var(--accent-soft)}.chat-compose{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}.chat-compose textarea{min-height:48px}@media(max-width:650px){.journey-steps{grid-template-columns:repeat(3,minmax(0,1fr))}.chat-layout{grid-template-columns:1fr}.chat-contacts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}.content-head h2{font-size:19px;margin:0;font-weight:800}.content-head p{margin:3px 0 0;color:var(--mut);font-size:12px}
#toast{position:fixed;top:14px;right:50%;transform:translateX(50%);background:var(--ink);color:#fff;padding:9px 17px;border-radius:11px;display:none;z-index:99;max-width:90%}#toast.bad{background:var(--danger);color:#fff}.auth-shell{max-width:460px;margin:9vh auto 0}.auth-brand{text-align:center;margin-bottom:22px}.auth-brand .brand-mark{margin:0 auto 12px;width:54px;height:54px;font-size:23px}.auth-brand h1{font-size:23px}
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
.sidebar .department-nav-item{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:5px;padding:7px 5px;border-bottom:1px solid var(--line)}
.sidebar .department-nav-item:last-child{border-bottom:0}
.sidebar .department-nav-item strong{font-size:11px;line-height:1.6;color:var(--ink);padding:0 4px}
.sidebar .department-nav-item button{width:auto;min-width:0;justify-content:center;padding:6px 8px;font-size:10px;white-space:nowrap;background:var(--surface2)}
.sidebar .department-nav-item button:before{display:none}
.sidebar .department-nav-item button.on{background:var(--accent-soft);color:var(--accent)}
@media(max-width:850px){.sidebar nav{display:flex;flex-direction:column;gap:6px}.sidebar nav>button,.sidebar .nav-group-items button{justify-content:flex-start}.sidebar .nav-group-items{display:flex}}
@media(max-width:560px){.sidebar nav{display:flex;flex-direction:column;gap:6px}.sidebar nav>button,.sidebar .nav-group-items button{font-size:12px;padding:9px 10px}}

/* پیشخوان فشرده و نمودارهای آماری */
.dashboard-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 0 14px}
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
.workflow-summary-item{padding:10px;border:1px solid var(--line);border-radius:11px;background:var(--surface);min-width:0}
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
.brand-mark{background:linear-gradient(145deg,#2684ee,#1455b5);border-radius:14px;box-shadow:0 7px 16px rgba(23,105,210,.22)}
header h1{font-size:19px;color:#18365f}
.user-chip{background:#f7faff;border-color:#e4edf8;color:#49617f}
.user-dot{background:#27966b}
.workspace{grid-template-columns:246px minmax(0,1fr);gap:24px}
.sidebar{top:16px;padding:14px;border:1px solid #e4edf8;border-radius:19px;box-shadow:0 10px 28px rgba(28,74,130,.065)}
.sidebar-label{color:#8a9ab0;letter-spacing:.1px;padding:12px 12px 8px}
.sidebar nav{gap:6px}
.sidebar nav>button,.sidebar .nav-group-items button{min-height:43px;padding:9px 12px;border-radius:12px;color:#60748f;transition:background .16s ease,color .16s ease,transform .16s ease}
.sidebar nav>button:hover,.sidebar .nav-group-items button:hover{background:#f1f6fd;color:#1b65bd}
.sidebar nav>button:before,.sidebar .nav-group-items button:before{content:"";width:28px;height:28px;flex:0 0 28px;border-radius:9px;background:#f0f5fc;display:inline-grid;place-items:center;color:#5480b6;font-size:15px}
.sidebar nav>button:nth-of-type(1):before{content:"⌂"}
.sidebar .nav-group:nth-of-type(1) summary:before{content:"▦"}
.sidebar .nav-group:nth-of-type(2) summary:before{content:"✎"}
.sidebar .nav-group:nth-of-type(3) summary:before{content:"◉"}
.sidebar .nav-group:nth-of-type(4) summary:before{content:"▤"}
.sidebar .nav-group summary{justify-content:flex-start;min-height:44px;padding:8px 10px;border-radius:12px;color:#415a7a}
.sidebar .nav-group summary:before{width:28px;height:28px;display:grid;place-items:center;border-radius:9px;background:#f0f5fc;color:#5480b6;font-size:15px}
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
.dashboard-metric:before{content:"";position:absolute;left:16px;top:18px;width:37px;height:37px;border-radius:12px;background:#eaf3ff;color:#1769d2;display:grid;place-items:center;font-size:18px;font-weight:700}
.dashboard-metric:nth-child(1):before{content:"▣";background:#eaf3ff;color:#1769d2}
.dashboard-metric:nth-child(2):before{content:"✎";background:#edf8f3;color:#23966b}
.dashboard-metric:nth-child(3):before{content:"◷";background:#fff5e8;color:#d58b24}
.dashboard-metric:nth-child(4):before{content:"◇";background:#f3efff;color:#8061ca}
.dashboard-metric:nth-child(5):before{content:"⌕";background:#eaf8fb;color:#2394a8}
.dashboard-metric:nth-child(6):before{content:"↗";background:#fff0f1;color:#d45a68}
.dashboard-metric .mut{font-size:12px;min-height:0;color:#7789a2}
.dashboard-metric-value{font-size:27px;color:#183b67;line-height:1.15}
.dashboard-metric-track{height:6px;background:#edf3fa}
.dashboard-metric-track>span,.dashboard-bar-track>span{background:linear-gradient(90deg,#4b9af0,#1769d2)}
.dashboard-chart,.publication-stepper{padding:18px 19px;margin-bottom:17px;border:1px solid #e5edf7;border-radius:17px;background:#fff;box-shadow:0 7px 22px rgba(31,77,133,.04)}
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
 .sidebar nav>button:before,.sidebar .nav-group-items button:before,.sidebar .nav-group summary:before{width:25px;height:25px;flex-basis:25px}
 .dashboard-metrics{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .dashboard-metric{min-height:105px;padding:13px 12px 12px 48px}
 .dashboard-metric:before{left:10px;top:13px;width:30px;height:30px;border-radius:9px}
 .dashboard-metric-value{font-size:23px}
 .dashboard-chart,.publication-stepper{padding:13px;border-radius:14px}
 .content-head h2{font-size:18px}
}

</style>
</head>
<body>
<div id="app"></div>
<div id="toast" role="status"></div>
<script>
(function(){
var root=document.getElementById("app"),tz=document.getElementById("toast"),tzTimer=null;
var ST={"new":"تازه",reviewing:"در حال بررسی",approved:"پذیرفته‌شده",assigned:"ارجاع‌شده",rejected:"ردشده",published:"منتشرشده",archived:"بایگانی‌شده"};
var US={active:"فعال",suspended:"تعلیق‌شده",invited:"دعوت‌شده"};
var S={token:null,user:null,tab:"dashboard",auth:"login",desks:[],roles:[],history:[],renderedTab:null,chatTimer:null,activeDeskId:null};

function mem(k,v){try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v)}catch(e){return null}}
var PANEL_TABS=["dashboard","publication","ideas","radar","articles","factcheck","finalapproval","editorialreview","telegram","assignments","sources","desks","account","users","analytics","organization","chat"];
function tabFromPath(){var m=window.location.pathname.match(/^\/panel\/([^/]+)\/?$/);var t=m?decodeURIComponent(m[1]):"publication";if(["articles","factcheck","finalapproval","editorialreview"].indexOf(t)>=0)t="publication";return PANEL_TABS.indexOf(t)>=0?t:"publication"}
function setTab(tab,replace){if(["articles","factcheck","finalapproval","editorialreview"].indexOf(tab)>=0)tab="publication";if(PANEL_TABS.indexOf(tab)<0)tab="publication";S.tab=tab;var url="/panel/"+encodeURIComponent(tab);if(window.location.pathname!==url){if(replace)window.history.replaceState({panelTab:tab},"",url);else window.history.pushState({panelTab:tab},"",url)}render()}
window.addEventListener("popstate",function(){S.tab=tabFromPath();S.renderedTab=S.tab;render()});
function faText(v){return String(v==null?"":v).replace(/[0-9]/g,function(d){return "۰۱۲۳۴۵۶۷۸۹"[Number(d)]})}
 function h(t,a,k){var e=document.createElement(t);a=a||{};for(var n in a){if(n==="class")e.className=a[n];else if(n.slice(0,2)==="on")e.addEventListener(n.slice(2),a[n]);else if(a[n]!==null&&a[n]!==undefined)e.setAttribute(n,a[n])}
 (k||[]).forEach(function(c){if(c===null||c===undefined)return;e.appendChild(typeof c==="string"?document.createTextNode(faText(c)):c)});return e}
 function fa(n){try{return Number(n).toLocaleString("fa-IR-u-nu-arabext",{numberingSystem:"arabext"})}catch(e){return faText(n)}}
 function fdate(s){try{return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext",{calendar:"persian",numberingSystem:"arabext",timeZone:"Asia/Tehran",dateStyle:"long"}).format(new Date(s))}catch(e){return ""}}
 function shamsiToIso(value){var raw=String(value||"").replace(/[۰-۹]/g,function(d){return String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))}).replace(/[٠-٩]/g,function(d){return String("٠١٢٣٤٥٦٧٨٩".indexOf(d))}).trim(),m=raw.match(/^(\d{4})[\/.-](\d{1,2})[\/.-](\d{1,2})$/);if(!m)return "";var jy=+m[1],jm=+m[2],jd=+m[3];if(jm<1||jm>12||jd<1||jd>31)return "";var fmt=new Intl.DateTimeFormat("en-u-ca-persian-nu-latn",{calendar:"persian",numberingSystem:"latn",timeZone:"UTC",year:"numeric",month:"numeric",day:"numeric"}),base=Date.UTC(jy+621,0,1);for(var n=-3;n<370;n++){var dt=new Date(base+n*86400000),parts=fmt.formatToParts(dt),o={};parts.forEach(function(x){o[x.type]=x.value});if(+o.year===jy&&+o.month===jm&&+o.day===jd)return dt.getUTCFullYear()+"-"+String(dt.getUTCMonth()+1).padStart(2,"0")+"-"+String(dt.getUTCDate()).padStart(2,"0")}return ""}
 function toast(m,bad){tz.textContent=faText(m);tz.className=bad?"bad":"";tz.style.display="block";clearTimeout(tzTimer);tzTimer=setTimeout(function(){tz.style.display="none"},3500)}
function fail(e){toast(e&&e.message?e.message:"خطای ناشناخته",true)}
function has(r){return !!S.user&&S.user.roles.some(function(x){return r.indexOf(x)>-1})}
function field(l,i){return h("label",{class:"f"},[h("span",{},[l]),i])}
function inp(type,ph){return h("input",{type:type,placeholder:ph||""})}

function api(path,method,body,hdr){
 if(S.activeDeskId&&path.indexOf("/api/articles?")===0&&path.indexOf("desk_id=")<0)path+="&desk_id="+encodeURIComponent(S.activeDeskId);
 var o={method:method||"GET",headers:hdr||{}};
 if(S.token)o.headers.Authorization="Bearer "+S.token;
 if(body){o.headers["Content-Type"]="application/json";o.body=JSON.stringify(body)}
 return fetch(path,o).then(function(r){return r.json().catch(function(){return {}}).then(function(d){
  if(!r.ok){if(r.status===401&&S.token&&path.indexOf("/api/auth/")!==0)logout();throw new Error(d.error||("خطا ("+fa(r.status)+")"))}
  return d})})}
function uploadImage(path,file,meta){
 var fd=new FormData();fd.append("image",file);fd.append("image_alt",meta.alt||"");fd.append("image_credit",meta.credit||"");fd.append("image_license",meta.license||"");fd.append("image_source_url",meta.source||"");
 var headers={};if(S.token)headers.Authorization="Bearer "+S.token;
 return fetch(path,{method:"POST",headers:headers,body:fd}).then(function(r){return r.json().catch(function(){return {}}).then(function(d){if(!r.ok)throw new Error(d.error||("خطا ("+fa(r.status)+")"));return d})})
}
function enter(d){S.token=d.token;mem("t",d.token);S.tab="publication";S.history=[];S.renderedTab=null;window.history.replaceState({panelTab:"publication"},"","/panel/publication");api("/api/auth/me").then(function(x){S.user=x.user;render()}).catch(function(){S.user=d.user;render()})}
function logout(){S.token=null;S.user=null;S.tab="dashboard";S.history=[];S.renderedTab=null;S.activeDeskId=null;mem("t",null);window.history.replaceState({},"","/panel");render()}
function loadDesks(){return api("/api/desks").then(function(d){S.desks=d.desks||[]})}

function deskSel(allLabel,withInactive){
 var s=h("select",{},[h("option",{value:""},[allLabel])]);
 S.desks.forEach(function(d){if(withInactive||d.is_active)s.appendChild(h("option",{value:d.id},[d.title]))});return s}

function authView(){
 var boot=S.auth==="boot",f;
 if(!boot){
  var em=inp("email","ایمیل"),pw=inp("password","گذرواژه");
  f=h("form",{class:"card"},[h("strong",{},["ورود به پنل"]),field("ایمیل",em),field("گذرواژه",pw),h("button",{class:"btn",type:"submit"},["ورود"])]);
  f.addEventListener("submit",function(e){e.preventDefault();api("/api/auth/login","POST",{email:em.value,password:pw.value}).then(enter).catch(fail)});
 }else{
  var nm=inp("text","نام و نام خانوادگی"),em2=inp("email","ایمیل"),pw2=inp("password","گذرواژه (حداقل ۱۲ نویسه)"),tk=inp("password","توکن راه‌اندازی");
  f=h("form",{class:"card"},[h("strong",{},["ساخت مدیر اولیه"]),h("span",{class:"mut"},["فقط یک‌بار، پیش از وجود هر مدیری، قابل استفاده است."]),field("نام",nm),field("ایمیل",em2),field("گذرواژه",pw2),field("توکن راه‌اندازی",tk),h("button",{class:"btn",type:"submit"},["ساخت مدیر"])]);
  f.addEventListener("submit",function(e){e.preventDefault();api("/api/auth/bootstrap","POST",{display_name:nm.value,email:em2.value,password:pw2.value},{"X-Bootstrap-Token":tk.value}).then(enter).catch(fail)});
 }
 root.appendChild(h("div",{class:"auth-shell"},[h("div",{class:"auth-brand"},[h("div",{class:"brand-mark"},["ف"]),h("h1",{},["فصل سوم"]),h("span",{class:"mut"},["سامانه مدیریت و سردبیری رسانه"])]),f]));
 root.appendChild(h("button",{class:"btn ghost",type:"button",onclick:function(){S.auth=boot?"login":"boot";render()}},[boot?"بازگشت به ورود":"راه‌اندازی مدیر اولیه"]));
}

function ideaForm(done){
 var t=inp("text","عنوان سوژه"),sm=h("textarea",{rows:"3",placeholder:"شرح کوتاه"}),dk=deskSel("بدون میز"),src=inp("text","پیوند منبع (اختیاری)");
 var pr=h("select",{},[1,2,3,4,5].map(function(n){return h("option",{value:String(n)},[fa(n)])}));pr.value="3";
 var f=h("form",{class:"card"},[field("عنوان",t),field("شرح",sm),field("میز",dk),field("اولویت (۱ تا ۵)",pr),field("منبع",src),
  h("div",{class:"row"},[h("button",{class:"btn",type:"submit"},["ثبت سوژه"]),h("button",{class:"btn ghost",type:"button",onclick:function(){done(false)}},["انصراف"])])]);
 f.addEventListener("submit",function(e){e.preventDefault();
  api("/api/story-ideas","POST",{title:t.value,summary:sm.value,desk_id:dk.value,priority:Number(pr.value),source_url:src.value}).then(function(){toast("سوژه ثبت شد.");done(true)}).catch(fail)});
 return f}

function appendFullArticleDetails(container,a){
 var details=h("div",{class:"card",style:"display:none"});
 details.appendChild(h("strong",{},["متن کامل خبر"]));
 details.appendChild(h("p",{style:"white-space:pre-wrap;line-height:2"},[a.body||"متن کامل خبر در دسترس نیست."]));
 if(a.image_url){
  var img=h("img",{src:a.image_url,alt:a.image_alt||a.title,style:"max-width:100%;height:auto;border-radius:10px"});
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
function ideaCard(s,reload){
 var can=has(["admin","media_manager","chief_editor","desk_editor"]);
 var sel=h("select",{},Object.keys(ST).map(function(k){return h("option",{value:k},[ST[k]])}));sel.value=s.status;
 sel.addEventListener("change",function(){api("/api/story-ideas/"+encodeURIComponent(s.id),"PATCH",{status:sel.value}).then(function(){toast("وضعیت به‌روز شد.");reload()}).catch(function(e){fail(e);reload()})});
 var card=h("div",{class:"card"},[
  h("div",{class:"row"},[h("strong",{},[s.title]),h("span",{class:"tag"},["اولویت "+fa(s.priority)])]),
  s.summary?h("p",{style:"white-space:pre-wrap;line-height:2"},[s.summary]):null,
  h("div",{class:"meta"},[h("span",{},[s.desk_title||"بدون میز"]),h("span",{},[fdate(s.created_at)]),s.source_url?h("a",{href:s.source_url,target:"_blank",rel:"noopener"},["مشاهده منبع سوژه"]):null]),
  can?sel:h("span",{class:"tag"},[ST[s.status]||s.status])]);
 var details=h("div",{class:"card",style:"display:none"});
 details.appendChild(h("strong",{},["شرح کامل سوژه"]));
 details.appendChild(h("p",{style:"white-space:pre-wrap;line-height:2"},[s.summary||"شرحی برای این سوژه ثبت نشده است."]));
 if(s.source_url)details.appendChild(h("a",{href:s.source_url,target:"_blank",rel:"noopener"},["باز کردن منبع اصلی"]));
 var toggle=h("button",{class:"btn ghost",type:"button"},["مشاهده جزئیات سوژه"]);
 toggle.addEventListener("click",function(){var open=details.style.display!=="none";details.style.display=open?"none":"block";toggle.textContent=open?"مشاهده جزئیات سوژه":"بستن جزئیات"});
 card.appendChild(toggle);card.appendChild(details);return card}

function ideasView(box){
 var st=h("select",{},[h("option",{value:""},["همه وضعیت‌ها"])].concat(Object.keys(ST).map(function(k){return h("option",{value:k},[ST[k]])})));
 var dk=deskSel("همه میزها",true),list=h("div",{}),form=h("div",{}),selected={},visible=[],checks={},bulkStatus=h("select",{},Object.keys(ST).map(function(k){return h("option",{value:k},[ST[k]])}));
 var selectAll=h("button",{class:"btn ghost",type:"button"},["انتخاب همه سوژه‌ها"]),bulkApply=h("button",{class:"btn",type:"button"},["اعمال وضعیت به سوژه‌های انتخاب‌شده"]);
 if(S.activeDeskId)dk.value=S.activeDeskId;
 function sync(){visible.forEach(function(id){if(checks[id])checks[id].checked=!!selected[id]});selectAll.textContent=visible.length&&visible.every(function(id){return !!selected[id]})?"لغو انتخاب همه":"انتخاب همه سوژه‌ها";bulkApply.disabled=!Object.keys(selected).some(function(id){return selected[id]})}
 selectAll.addEventListener("click",function(){var all=visible.length&&visible.every(function(id){return !!selected[id]});visible.forEach(function(id){if(all)delete selected[id];else selected[id]=true});sync()});
 bulkApply.addEventListener("click",async function(){var ids=Object.keys(selected).filter(function(id){return selected[id]});if(!ids.length){toast("ابتدا سوژه‌ها را انتخاب کنید.",true);return}if(!confirm("وضعیت "+fa(ids.length)+" سوژه انتخاب‌شده به «"+(ST[bulkStatus.value]||bulkStatus.value)+"» تغییر کند؟"))return;bulkApply.disabled=true;var ok=0,bad=0;for(var id of ids){try{await api("/api/story-ideas/"+encodeURIComponent(id),"PATCH",{status:bulkStatus.value});ok++}catch(e){bad++}}toast("اقدام گروهی سوژه‌ها؛ موفق: "+fa(ok)+"، ناموفق: "+fa(bad),bad>0);selected={};load()});
 function load(){
  var q="?limit=100";if(st.value)q+="&status="+encodeURIComponent(st.value);if(dk.value)q+="&desk_id="+encodeURIComponent(dk.value);
  list.textContent="در حال بارگذاری…";visible=[];checks={};selected={};sync();
  api("/api/story-ideas"+q).then(function(d){list.textContent="";var a=d.story_ideas||[];
   if(!a.length)list.appendChild(h("p",{class:"mut"},["سوژه‌ای ثبت نشده است."]));
   a.forEach(function(item){visible.push(String(item.id));var card=ideaCard(item,load),check=h("input",{type:"checkbox"});checks[item.id]=check;check.addEventListener("change",function(){if(check.checked)selected[item.id]=true;else delete selected[item.id];sync()});card.insertBefore(h("label",{class:"row",style:"justify-content:flex-start;gap:8px"},[check,"انتخاب سوژه"]),card.firstChild);list.appendChild(card)});sync()}).catch(fail)}
 st.addEventListener("change",load);dk.addEventListener("change",load);
 var add=h("button",{class:"btn",type:"button",onclick:function(){form.textContent="";form.appendChild(ideaForm(function(ok){form.textContent="";if(ok)load()}))}},["+ سوژه جدید"]);
 box.appendChild(h("div",{class:"bar"},[st,dk,add]));box.appendChild(h("div",{class:"bar"},[selectAll,bulkStatus,bulkApply]));box.appendChild(form);box.appendChild(list);load()}

function desksView(box){
 var counts=[],list=h("div",{});
 function draw(){
  list.textContent="";
  S.desks.forEach(function(d){
   var count=counts.find(function(x){return x.id===d.id});
   list.appendChild(h("div",{class:"card"},[
    h("div",{class:"row"},[h("strong",{},[d.title]),h("span",{class:"tag"},["تعداد مطالب: "+fa(count?count.article_count:0)]),h("span",{class:"tag"},["فعال"])]),
    h("div",{class:"meta"},[d.code])
   ]));
  });
 }
 api("/api/dashboard/summary").then(function(d){counts=(d.summary||{}).by_desk||[];draw()}).catch(fail);
 box.appendChild(h("p",{class:"mut"},["ساختار تحریریه فصل سوم ثابت است و فقط شش دپارتمان مصوب در سامانه فعال‌اند."]));
 box.appendChild(list);
}

function usersView(box){
 var admin=has(["admin"]),list=h("div",{}),formBox=h("div",{});
 function drawForm(){formBox.textContent="";if(!admin)return;
  var nm=inp("text","نام نمایشی"),em=inp("email","ایمیل"),pw=inp("password","گذرواژه (حداقل ۱۲ نویسه)");
  var chk=h("div",{class:"role-picker-options"},S.roles.map(function(r){var cb=h("input",{type:"checkbox",value:r.code});return h("label",{},[cb,r.title])}));
  var roleSummary=h("summary",{},["انتخاب نقش‌ها"]),roleMenu=h("details",{class:"role-picker"},[roleSummary,chk]),roleTags=h("div",{class:"role-selected"});
  function syncRolePicker(){var selected=[].slice.call(chk.querySelectorAll("input:checked")).map(function(i){var r=S.roles.find(function(x){return x.code===i.value});return r?r.title:i.value});roleSummary.textContent=selected.length?fa(selected.length)+" نقش انتخاب شد":"انتخاب نقش‌ها";roleTags.textContent="";selected.forEach(function(title){roleTags.appendChild(h("span",{class:"tag"},[title]))})}
  chk.addEventListener("change",syncRolePicker);
  var roleField=h("div",{class:"f"},[h("span",{},["نقش‌ها"]),roleMenu,roleTags,h("small",{class:"role-picker-help"},["می‌توانید بیش از یک نقش انتخاب کنید."])]);
  var f=h("form",{class:"card"},[h("strong",{},["کاربر جدید"]),field("نام",nm),field("ایمیل",em),field("گذرواژه",pw),roleField,h("button",{class:"btn",type:"submit"},["ایجاد کاربر"])]);
  f.addEventListener("submit",function(e){e.preventDefault();
   var codes=[].slice.call(chk.querySelectorAll("input")).filter(function(i){return i.checked}).map(function(i){return i.value});
   api("/api/users","POST",{display_name:nm.value,email:em.value,password:pw.value,roles:codes}).then(function(){toast("کاربر ایجاد شد.");load()}).catch(fail)});
  formBox.appendChild(f)}
 function draw(us){list.textContent="";us.forEach(function(u){
  var b=admin&&u.id!==S.user.id?h("button",{class:"btn ghost",type:"button",onclick:function(){api("/api/users/"+encodeURIComponent(u.id)+"/status","PATCH",{status:u.status==="active"?"suspended":"active"}).then(function(){load()}).catch(fail)}},[u.status==="active"?"تعلیق حساب":"فعال‌سازی"]):null;
  list.appendChild(h("div",{class:"card"},[h("div",{class:"row"},[h("strong",{},[u.display_name]),h("span",{class:"tag"},[US[u.status]||u.status])]),h("div",{class:"meta"},[h("span",{},[u.email]),h("span",{},[u.roles.map(function(r){return r.title}).join("، ")||"بدون نقش"])]),b]))})}
 function load(){list.textContent="در حال بارگذاری…";
  Promise.all([api("/api/users"),api("/api/roles")]).then(function(r){S.roles=r[1].roles||[];drawForm();draw(r[0].users||[])}).catch(fail)}
 box.appendChild(formBox);box.appendChild(list);load()}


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
 box.appendChild(h("div",{class:"card"},[h("strong",{},["اتصال کانال رسمی تلگرام"]),h("p",{class:"mut"},["فقط یک کانال رسمی برای انتشار اخبار کافی است. یک‌بار کانال را شناسایی و با کاربری «کانال رسمی انتشار اخبار همه دپارتمان‌ها» متصل کنید؛ از آن پس خبرهای هر شش دپارتمان در همین کانال منتشر می‌شود. برای این اتصال، واحد «اتاق خبر آنلاین» را انتخاب کنید. ربات برای دریافت سوژه‌ها و امور تحریریه نیز فعال می‌ماند."]),field("واحد مرجع",unitGroup),field("کانال شناسایی‌شده",chat),field("کاربری",purpose),h("div",{class:"row"},[refresh,connect])]))}
 box.appendChild(h("h2",{},["چارت سازمانی"]));box.appendChild(units);box.appendChild(h("h2",{},["اعضای منصوب‌شده"]));box.appendChild(members);box.appendChild(h("h2",{},["گروه‌های تلگرامی"]));box.appendChild(groups);load()
}

function makeArticleSlug(value){
 var map={"ا":"a","آ":"a","أ":"a","إ":"e","ب":"b","پ":"p","ت":"t","ث":"s","ج":"j","چ":"ch","ح":"h","خ":"kh","د":"d","ذ":"z","ر":"r","ز":"z","ژ":"zh","س":"s","ش":"sh","ص":"s","ض":"z","ط":"t","ظ":"z","ع":"a","غ":"gh","ف":"f","ق":"gh","ک":"k","ك":"k","گ":"g","ل":"l","م":"m","ن":"n","و":"v","ه":"h","ۀ":"e","ة":"h","ی":"y","ي":"y","ئ":"y","ؤ":"v","ء":""," ":"-","۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9"};
 var slug=Array.from(String(value||"").toLowerCase()).map(function(ch){return map[ch]===undefined?ch:map[ch]}).join("").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,150).replace(/-+$/g,"");
 return (slug||"khabar")+"-"+Date.now().toString(36).slice(-5);
}
function editorialCommentsView(articleId,queueId){
 var wrap=h("section",{class:"card"}),heading=h("strong",{},["گفت‌وگوی پیگیری با مدیر"]),messages=h("div",{class:"chat-thread",style:"max-height:260px;min-height:70px"}),input=h("textarea",{rows:"2",placeholder:"پیام یا پاسخ خود را برای مدیر بنویسید…"}),send=h("button",{class:"btn",type:"button"},["ثبت پیام"]);
 var endpoint=queueId?"/api/editorial-review/"+encodeURIComponent(queueId)+"/comments":"/api/radar/editorial-review/article/"+encodeURIComponent(articleId)+"/comments";
 function load(){messages.textContent="در حال دریافت پیام‌ها…";api(endpoint).then(function(d){messages.textContent="";(d.comments||[]).forEach(function(x){messages.appendChild(h("div",{class:"chat-msg"},[h("strong",{},[(x.author_name||"عضو تحریریه")+" · "]),h("span",{},[x.body]),h("div",{class:"meta"},[fdate(x.created_at)])]))});if(!(d.comments||[]).length)messages.appendChild(h("p",{class:"mut"},["هنوز پیامی ثبت نشده است."]))}).catch(function(e){messages.textContent="";fail(e)})}
 send.addEventListener("click",function(){if(!input.value.trim()){toast("متن پیام را بنویسید.",true);return}send.disabled=true;api(endpoint,"POST",{comment:input.value.trim()}).then(function(){input.value="";toast("پیام ثبت شد.");load()}).catch(fail).finally(function(){send.disabled=false})});
 wrap.appendChild(heading);wrap.appendChild(messages);wrap.appendChild(input);wrap.appendChild(h("div",{class:"row"},[send]));load();return wrap;
}
function workflowStage(article){
 var status=article.status||"draft",editorial=article.editorial_status||"";
 if(status==="published"||status==="corrected")return 7;
 if(status==="approved")return 6;
 if(editorial==="manager_review")return 5;
 if(status==="seo_review")return 4;
 if(status==="fact_check"||editorial==="awaiting_fact_check")return 3;
 if(status==="editing")return 2;
 return 1;
}
function workflowProgressView(article){
 var labels=["ثبت خبر","تدوین","راستی‌آزمایی","کنترل تحریریه","تصمیم مدیر","آماده انتشار","منتشرشده"],stage=workflowStage(article),wrap=h("div",{class:"workflow-progress","aria-label":"پیشرفت هفت‌مرحله‌ای خبر"},[]);
 labels.forEach(function(label,index){var n=index+1,cls="workflow-progress-step"+(n<stage?" done":n===stage?" current":"");wrap.appendChild(h("div",{class:cls,title:label},[label]))});
 return wrap;
}
function articlesView(box){
 var deptIds=S.user.departmentDeskIds||[],deptOnly=deptIds.length>0&&!has(["admin","media_manager","chief_editor","desk_editor"]);
 var title=inp("text","عنوان مطلب"),lead=h("textarea",{rows:"2",placeholder:"لید مطلب"}),body=h("textarea",{rows:"6",placeholder:"متن کامل مطلب"}),seoTitle=inp("text","عنوان سئو (اختیاری)"),metaDescription=h("textarea",{rows:"2",placeholder:"توضیحات متا؛ حدود ۱۲۰ تا ۱۶۰ نویسه"}),desk=deskSel("انتخاب دپارتمان خبری"),newImage=inp("file","");newImage.setAttribute("accept","image/jpeg,image/png,image/webp,image/gif,image/avif");
 if(deptOnly){desk.textContent="";desk.appendChild(h("option",{value:""},["انتخاب دپارتمان"]));S.desks.filter(function(d){return deptIds.includes(d.id)&&d.is_active}).forEach(function(d){desk.appendChild(h("option",{value:d.id},[d.title]))});if(deptIds.length===1)desk.value=deptIds[0]}
 var form=h("form",{class:"card"},[h("strong",{},["ثبت و انتشار خبر دپارتمان"]),deptOnly?h("p",{class:"mut"},["مطالب این حساب فقط در دپارتمان منصوب‌شده ثبت و منتشر می‌شوند."]):null,field("عنوان",title),field("لید",lead),field("متن",body),field("عنوان سئو",seoTitle),field("توضیحات متا",metaDescription),field("دپارتمان خبری",desk),h("h3",{},["تصویر خبر"]),field("انتخاب عکس",newImage),h("button",{class:"btn",type:"submit"},["ثبت خبر در گردش کار"])]);
 var list=h("div",{}),selected={},visibleIds=[],pickButtons={},bulkBar=h("div",{class:"bar"}),selectAll,archiveOffset=0,statusFilter=h("select",{},[["all","همه خبرها"],["workflow","مطالب در گردش"],["published","منتشرشده"],["approved","تأییدشده"],["draft","پیش‌نویس"],["fact_check","راستی‌آزمایی"],["editing","در حال ویرایش"],["seo_review","بررسی سئو"],["corrected","اصلاح‌شده"],["archived","بایگانی‌شده"]].map(function(x){return h("option",{value:x[0]},[x[1]])}));statusFilter.value=S.articleWorkflowFocus?"workflow":"all";if(S.articleWorkflowFocus)S.articleWorkflowFocus=false;
 function syncSelection(){visibleIds.forEach(function(id){if(pickButtons[id])pickButtons[id].textContent=selected[id]?"لغو انتخاب":"انتخاب خبر"});var all=visibleIds.length>0&&visibleIds.every(function(id){return !!selected[id]});selectAll.textContent=all?"لغو انتخاب همه":"انتخاب همه مطالب"}
 selectAll=h("button",{class:"btn ghost",type:"button",onclick:function(){var all=visibleIds.length>0&&visibleIds.every(function(id){return !!selected[id]});visibleIds.forEach(function(id){if(all)delete selected[id];else selected[id]=true});syncSelection()}},["انتخاب همه مطالب"]);
 bulkBar.appendChild(selectAll);
 var bulkApprove=h("button",{class:"btn",type:"button",onclick:async function(){var ids=Object.keys(selected).filter(function(id){return selected[id]});if(!ids.length){toast("ابتدا دست‌کم یک مطلب را انتخاب کنید.",true);return}if(!confirm(fa(ids.length)+" مطلب انتخاب‌شده به مرحله تأیید نهایی منتقل شود؟"))return;bulkApprove.disabled=true;var ok=0,bad=0;for(var id of ids){try{await api("/api/articles/"+encodeURIComponent(id),"PATCH",{status:"approved",change_note:"انتقال گروهی به صف تأیید نهایی از پنل"});ok++}catch(e){bad++}}toast("انتقال گروهی انجام شد؛ موفق: "+fa(ok)+"، ناموفق: "+fa(bad),bad>0);Object.keys(selected).forEach(function(id){delete selected[id]});bulkApprove.disabled=false;load()}},["ارسال گروهی برای تأیید نهایی"]);
 bulkBar.appendChild(bulkApprove);
 function load(more){if(!more){archiveOffset=0;list.textContent="در حال بارگذاری…"}visibleIds=[];selected={};pickButtons={};syncSelection();api("/api/articles?"+(statusFilter.value==="all"?"":"status="+encodeURIComponent(statusFilter.value)+"&")+"limit=100&offset="+archiveOffset).then(function(d){if(!more)list.textContent="";(d.articles||[]).forEach(function(a){
  var states=deptOnly?{draft:"پیش‌نویس",fact_check:"راستی‌آزمایی",editing:"ویرایش",approved:"تأییدشده",published:"منتشرشده",corrected:"اصلاح‌شده",archived:"بایگانی"}:{draft:"پیش‌نویس",fact_check:"راستی‌آزمایی",editing:"ویرایش",seo_review:"بررسی سئو",approved:"تأییدشده",published:"منتشرشده",corrected:"اصلاح‌شده",archived:"بایگانی"};
  var canPublish=has(["admin","chief_editor"]);
  var st=h("select",{},Object.keys(states).map(function(k){return h("option",{value:k,disabled:k==="published"&&!canPublish},[states[k]])}));
  st.value=a.status;st.addEventListener("change",function(){api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:st.value,change_note:"تغییر وضعیت از پنل"}).then(function(){toast("وضعیت مطلب به‌روز شد.");load()}).catch(function(e){fail(e);st.value=a.status})});
  var card=h("article",{class:"card"},[h("strong",{},[a.title]),h("div",{class:"meta"},[a.desk_title||"بدون میز",a.author_name||"",a.editorial_status==="manager_review"?"در انتظار تصمیم مدیر":a.editorial_status==="blocked"?"مسدود بر اساس خط‌مشی":a.editorial_status==="awaiting_fact_check"?"در انتظار راستی‌آزمایی":a.editorial_status==="approved"?"تأیید مدیر":a.editorial_status==="published"?"منتشرشده":"در گردش تحریریه"]),a.editorial_reason?h("p",{class:"mut"},["وضعیت پرونده: "+a.editorial_reason]):null,h("p",{},[(a.lead||"").slice(0,240)]),st,h("a",{href:"/news/"+encodeURIComponent(a.slug),target:"_self",rel:"noopener"},["مشاهده صفحه مطلب"])]);
  card.id="workflow-article-"+a.id;card.appendChild(workflowProgressView(a));appendFullArticleDetails(card,a);if(a.editorial_status==="manager_review"||Number(a.editorial_comment_count)>0)card.appendChild(editorialCommentsView(a.id,null));if(statusFilter.value==="workflow"){var fullTextButton=card.querySelector("button.btn.ghost");if(fullTextButton)fullTextButton.click();}if(a.status==="approved"&&has(["admin","chief_editor"])){var publishNow=h("button",{class:"btn",type:"button",onclick:function(){if(!confirm("این خبر پس از عبور از کنترل‌های انتشار منتشر شود؟"))return;publishNow.disabled=true;api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"published",change_note:"انتشار از میز بررسی خبرهای انتخاب‌شده"}).then(function(){toast("خبر منتشر شد.");load()}).catch(function(e){fail(e);publishNow.disabled=false})}},["انتشار خبر"]);card.appendChild(publishNow);}
  if(has(["admin","chief_editor"])&&a.status==="published"&&a.image_url){
   var featureLabel=h("label",{class:"row",style:"display:flex;align-items:center;gap:9px;padding-top:8px;border-top:1px solid var(--line)"},[]);
   var featureCheck=h("input",{type:"checkbox",value:a.id});featureCheck.checked=featuredSelected.includes(a.id);
   featureCheck.addEventListener("change",function(){if(featureCheck.checked&&!featuredSelected.includes(a.id)){if(featuredSelected.length>=5){featureCheck.checked=false;toast("حداکثر پنج خبر ویژه می‌توانید انتخاب کنید.",true);return}featuredSelected.push(a.id)}else if(!featureCheck.checked){featuredSelected=featuredSelected.filter(function(x){return x!==a.id})}});
   featureLabel.appendChild(featureCheck);featureLabel.appendChild(h("span",{},["انتخاب برای نمایش در خبرهای ویژه صفحه اصلی"]));card.appendChild(featureLabel);
  }if(a.status==="published"&&has(["admin","chief_editor"])){
   var telegramSend=h("button",{class:"btn ghost",type:"button",onclick:function(){if(!confirm("خبر «"+a.title+"» به کانال تلگرام دپارتمان ارسال شود؟ اگر قبلاً با موفقیت ارسال شده باشد، ارسال تکراری انجام نمی‌شود."))return;telegramSend.disabled=true;telegramSend.textContent="در حال ارسال…";api("/api/articles/"+encodeURIComponent(a.id)+"/telegram","POST",{}).then(function(d){var t=d.telegram||{};toast(t.sent?"خبر به "+fa(t.sent)+" کانال تلگرام ارسال شد.":t.errors?"ارسال با خطا روبه‌رو شد؛ امکان تلاش دوباره وجود دارد.":t.reason||"ارسال جدیدی انجام نشد.",!!t.errors);load()}).catch(function(e){fail(e);telegramSend.disabled=false;telegramSend.textContent="ارسال خبر به تلگرام"})}},["ارسال خبر به تلگرام"]);
   card.appendChild(telegramSend);
  }if(a.status==="published"||a.status==="corrected"){var shortToken=btoa(String(a.id)).split("+").join("-").split("/").join("_").replace(/=+$/g,""),shortUrl="https://dlf.ir/s/"+shortToken,shareRow=h("div",{class:"row"},[h("a",{href:shortUrl,target:"_blank",rel:"noopener"},[shortUrl]),h("button",{class:"btn ghost",type:"button",onclick:function(){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(shortUrl).then(function(){toast("پیوند کوتاه کپی شد.")}).catch(function(){prompt("پیوند کوتاه خبر:",shortUrl)})}else prompt("پیوند کوتاه خبر:",shortUrl)}},["کپی پیوند کوتاه"]),h("button",{class:"btn ghost",type:"button",onclick:function(){if(navigator.share){navigator.share({title:a.title,url:shortUrl}).catch(function(){})}else if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(shortUrl).then(function(){toast("پیوند برای اشتراک‌گذاری کپی شد.")})}else prompt("پیوند خبر:",shortUrl)}},["اشتراک‌گذاری"])]);card.appendChild(shareRow)}
  var mayEdit=has(["admin","media_manager","chief_editor","desk_editor"])||(deptIds||[]).includes(a.desk_id)||a.author_id===S.user.id;
  if(mayEdit){
   if(a.status!=="archived"){
    var archiveButton=h("button",{class:"btn ghost",type:"button",onclick:function(){
     if(!confirm("این مطلب از انتشار خارج و به آرشیو منتقل شود؟ نسخه‌ها و اطلاعات آن حفظ می‌شوند."))return;
     archiveButton.disabled=true;api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"archived",change_note:"خروج از انتشار و بایگانی پس از بازبینی تحریریه"}).then(function(){toast("مطلب از انتشار خارج و بایگانی شد.");load()}).catch(function(e){fail(e);archiveButton.disabled=false});
    }},["خروج از انتشار و بایگانی"]);
   }
   var editBox=h("div",{});
   var editButton=h("button",{class:"btn ghost",type:"button",onclick:function(){
    if(editBox.childNodes.length){editBox.textContent="";editButton.textContent="ویرایش مطلب";return}
    var et=inp("text","عنوان مطلب"),el=h("textarea",{rows:"3"}),eb=h("textarea",{rows:"12"}),est=inp("text","عنوان سئو"),emd=h("textarea",{rows:"3"}),ed=deskSel("بدون دپارتمان",true),imageFile=inp("file","");imageFile.setAttribute("accept","image/jpeg,image/png,image/webp,image/gif,image/avif");
    et.value=a.title||"";el.value=a.lead||"";eb.value=a.body||"";est.value=a.seo_title||"";emd.value=a.meta_description||"";ed.value=a.desk_id||"";
    if(deptOnly){ed.textContent="";S.desks.filter(function(d){return deptIds.includes(d.id)}).forEach(function(d){ed.appendChild(h("option",{value:d.id},[d.title]))});ed.value=a.desk_id||""}
    var save=h("button",{class:"btn",type:"submit"},["ذخیره اصلاحات"]),cancel=h("button",{class:"btn ghost",type:"button",onclick:function(){editBox.textContent="";editButton.textContent="ویرایش مطلب"}},["انصراف"]);
    var ef=h("form",{class:"card"},[h("strong",{},["ویرایش متن خبر"]),field("عنوان",et),field("چکیده / لید",el),field("متن کامل خبر",eb),field("عنوان سئو",est),field("توضیحات متا",emd),field("دپارتمان خبری",ed),h("h3",{},["تصویر خبر"]),a.image_url?h("img",{src:a.image_url,alt:a.image_alt||"",loading:"lazy",style:"display:block;max-width:100%;max-height:220px;object-fit:contain;border-radius:10px"}):null,field("انتخاب عکس",imageFile),h("div",{class:"row"},[save,cancel])]);
    ef.addEventListener("submit",function(ev){ev.preventDefault();save.disabled=true;var patch={title:et.value,slug:a.slug,lead:el.value,body:eb.value,seo_title:est.value,meta_description:emd.value,desk_id:ed.value,change_note:"ویرایش متن از پنل مدیریت"};api("/api/articles/"+encodeURIComponent(a.id),"PATCH",patch).then(function(){var file=imageFile.files&&imageFile.files[0];if(!file)return null;return uploadImage("/api/articles/"+encodeURIComponent(a.id)+"/image",file,{})}).then(function(){toast("اصلاحات خبر و تصویر ذخیره شد؛ نسخه قبلی در تاریخچه باقی ماند.");load()}).catch(function(e){fail(e);save.disabled=false})});
    editBox.appendChild(ef);editButton.textContent="بستن ویرایش";
   }},["ویرایش مطلب"]);
   card.appendChild(editButton);card.appendChild(editBox);if(archiveButton)card.appendChild(archiveButton);if(has(["admin"])){var deleteButton=h("button",{class:"btn danger",type:"button",onclick:function(){if(!confirm("حذف دائمی این خبر انجام شود؟ عنوان: «"+a.title+"». این عملیات قابل بازگشت نیست و نسخه‌ها، منابع پیوندخورده و ادعاهای آن نیز حذف می‌شوند."))return;if(!confirm("برای تأیید نهایی حذف دائمی، دوباره تأیید کنید."))return;deleteButton.disabled=true;api("/api/articles/"+encodeURIComponent(a.id),"DELETE",{}).then(function(){toast("خبر به‌طور دائمی حذف شد.");load()}).catch(function(e){fail(e);deleteButton.disabled=false})}},["حذف دائمی خبر"]);card.appendChild(deleteButton)}
  }
  if(a.status!=="approved"&&a.status!=="published"&&a.status!=="corrected"&&a.status!=="archived"){visibleIds.push(a.id);var pickArticle=h("button",{class:"btn ghost",type:"button",onclick:function(){if(selected[a.id])delete selected[a.id];else selected[a.id]=true;syncSelection()}},["انتخاب خبر"]);pickButtons[a.id]=pickArticle;card.insertBefore(h("div",{class:"row"},[pickArticle]),card.firstChild)}
  var qa=h("button",{class:"btn ghost",type:"button",onclick:function(){qa.disabled=true;qa.textContent="در حال بررسی…";api("/api/articles/"+encodeURIComponent(a.id)+"/quality").then(function(d){var q=d.quality||{},panel=h("div",{class:"card"},[h("strong",{},["امتیاز کیفیت و سئو: "+fa(q.score)+"/۱۰۰ — "+q.grade]),h("div",{class:"meta"},["واژه‌ها: "+fa(q.words),"عنوان: "+fa(q.title_length),"توضیحات متا: "+fa(q.description_length),"میان‌تیترها: "+fa(q.headings),"تصاویر بدون متن جایگزین: "+fa(q.missing_alt)]),(q.issues||[]).length?h("ul",{},q.issues.map(function(i){return h("li",{},[i.message])})):h("p",{},["مورد قابل اصلاحی در بررسی پایه پیدا نشد."]),h("p",{class:"mut"},[q.note||""])]);card.appendChild(panel)}).catch(fail).finally(function(){qa.disabled=false;qa.textContent="کنترل کیفیت و سئو"})}},["کنترل کیفیت و سئو"]);
  card.appendChild(qa);list.appendChild(card)
 });archiveOffset+=(d.articles||[]).length;if((d.articles||[]).length===100){var moreButton=h("button",{class:"btn ghost",type:"button",onclick:function(){moreButton.disabled=true;moreButton.textContent="در حال بارگذاری…";load(true)}},["بارگذاری ۱۰۰ مطلب بعدی"]);list.appendChild(moreButton)}else if(archiveOffset>0){list.appendChild(h("p",{class:"mut"},["پایان آرشیو؛ تعداد مطالب بررسی‌شده در این فهرست: "+fa(archiveOffset)]))}}).catch(fail)}
 form.addEventListener("submit",function(e){e.preventDefault();var submit=form.querySelector("button[type=submit]");submit.disabled=true;api("/api/articles","POST",{title:title.value,slug:makeArticleSlug(title.value),lead:lead.value,body:body.value,seo_title:seoTitle.value,meta_description:metaDescription.value,desk_id:desk.value}).then(function(d){var file=newImage.files&&newImage.files[0];if(!file)return d;return uploadImage("/api/articles/"+encodeURIComponent(d.article.id)+"/image",file,{}).then(function(){return d})}).then(function(){toast("پیش‌نویس خبر ذخیره شد"+(newImage.files&&newImage.files[0]?" و تصویر آن بارگذاری شد.":"."));title.value="";lead.value="";body.value="";seoTitle.value="";metaDescription.value="";newImage.value="";load()}).catch(fail).finally(function(){submit.disabled=false})});
 var featuredSelected=[];
 if(has(["admin","chief_editor"])){
  var featuredSave=h("button",{class:"btn ghost",type:"button",onclick:function(){featuredSave.disabled=true;api("/api/featured","PUT",{ids:featuredSelected}).then(function(){toast("انتخاب خبرهای ویژه ذخیره شد.")}).catch(fail).finally(function(){featuredSave.disabled=false})}},["ذخیره خبرهای ویژه"]);
  bulkBar.appendChild(featuredSave);
 }
 statusFilter.addEventListener("change",function(){load()});box.appendChild(form);box.appendChild(h("div",{class:"bar"},[field("نمایش خبرها",statusFilter)]));box.appendChild(bulkBar);box.appendChild(list);
 if(has(["admin","chief_editor"]))api("/api/featured").then(function(d){featuredSelected=(d.articles||[]).map(function(a){return a.id});load()}).catch(function(e){fail(e);load()});else load()
}

function finalApprovalView(box){
 var list=h("div",{}),selected={},visibleIds=[],pickButtons={},bulkBar=h("div",{class:"bar"}),selectAll,notice=h("p",{class:"mut"},["مطالبی که بررسی دپارتمان را گذرانده‌اند در این بخش برای تصمیم نهایی نمایش داده می‌شوند."]);
 function syncSelection(){visibleIds.forEach(function(id){if(pickButtons[id])pickButtons[id].textContent=selected[id]?"لغو انتخاب":"انتخاب خبر"});var all=visibleIds.length>0&&visibleIds.every(function(id){return !!selected[id]});selectAll.textContent=all?"لغو انتخاب همه":"انتخاب همه خبرهای آماده تأیید"}
 selectAll=h("button",{class:"btn ghost",type:"button",onclick:function(){var all=visibleIds.length>0&&visibleIds.every(function(id){return !!selected[id]});visibleIds.forEach(function(id){if(all)delete selected[id];else selected[id]=true});syncSelection()}},["انتخاب همه خبرهای آماده تأیید"]);
 bulkBar.appendChild(selectAll);
 var resultsBox=h("div",{});var bulkPublish=h("button",{class:"btn",type:"button",onclick:async function(){var ids=Object.keys(selected).filter(function(id){return selected[id]});if(!ids.length){toast("ابتدا دست‌کم یک مطلب را انتخاب کنید.",true);return}if(!confirm("انتشار گروهی "+fa(ids.length)+" مطلب انجام شود؟ موارد عادی منتشر می‌شوند و موارد حساس به پوشه بازبینی مدیر می‌روند؛ موارد ممنوع مسدود می‌مانند."))return;bulkPublish.disabled=true;resultsBox.textContent="";try{var d=await api("/api/articles/bulk-publish","POST",{ids:ids});var summary=d.summary||{};toast("نتیجه انتشار گروهی؛ منتشرشده: "+fa(summary.published||0)+"، بازبینی مدیر: "+fa(summary.manager_review||0)+"، مسدود: "+fa(summary.blocked||0)+"، سایر موارد: "+fa(summary.failed||0),!!(summary.failed||summary.blocked||summary.manager_review));(d.results||[]).filter(function(x){return x.status!=="published"&&x.status!=="already_published"}).forEach(function(x){resultsBox.appendChild(h("div",{class:"card"},[h("strong",{},[x.title||("شناسه: "+x.id)]),h("p",{},[x.reason||x.status])]))})}catch(e){toast(e.message||"خطا در انتشار گروهی",true)}bulkPublish.disabled=false;Object.keys(selected).forEach(function(id){delete selected[id]});load()}},["تأیید نهایی و انتشار گروهی"]);
 bulkBar.appendChild(bulkPublish);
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
  list.textContent="در حال دریافت مطالب آماده تأیید…";visibleIds=[];selected={};pickButtons={};syncSelection();
  api("/api/articles?limit=100&status=approved").then(function(d){
   list.textContent="";
   var articles=d.articles||[];
   if(!articles.length){list.appendChild(h("p",{class:"mut"},["مطلبی در انتظار تأیید نهایی نیست."]));return}
   articles.forEach(function(a){
    var card=h("article",{class:"card"},[
     h("div",{class:"row"},[h("strong",{},[a.title]),h("span",{class:"tag"},["آماده تأیید نهایی"])]),
     h("div",{class:"meta"},[a.desk_title||"بدون دپارتمان",a.author_name||"نامشخص","ثبت: "+fdate(a.updated_at||a.created_at)]),
     h("strong",{},["لید خبر"]),h("p",{},[a.lead||"لید ثبت نشده است."]),
     h("strong",{},["متن کامل"]),
     h("div",{style:"white-space:pre-wrap;max-height:360px;overflow:auto;border:1px solid var(--line);border-radius:10px;padding:12px;background:var(--surface2)"},[a.body||"متن مطلب خالی است."]),
     h("div",{class:"row"},[
      h("button",{class:"btn",type:"button",onclick:function(){
       if(!confirm("این مطلب منتشر و در سایت و کانال‌های متصل توزیع شود؟"))return;
       var btn=this;btn.disabled=true;
       api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"published",change_note:"تأیید نهایی و انتشار توسط سردبیر کل"}).then(function(){toast("مطلب با موفقیت منتشر شد.");load()}).catch(fail).finally(function(){btn.disabled=false});
      }},["تأیید نهایی و انتشار"]),
      h("button",{class:"btn ghost",type:"button",onclick:function(){
       var note=prompt("دلیل بازگرداندن برای اصلاح را بنویسید:");
       if(note===null)return;
       api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"editing",change_note:note||"بازگشت برای اصلاح توسط سردبیر کل"}).then(function(){toast("مطلب برای اصلاح بازگردانده شد.");load()}).catch(fail);
      }},["درخواست اصلاح"]),
      h("button",{class:"btn ghost",type:"button",onclick:function(){
       var note=prompt("دلیل رد و بایگانی مطلب را بنویسید:");
       if(note===null)return;
       api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"archived",change_note:note||"رد مطلب توسط سردبیر کل"}).then(function(){toast("مطلب رد و بایگانی شد.");load()}).catch(fail);
      }},["رد مطلب"])
     ])
    ]);
    visibleIds.push(a.id);var pick=h("button",{class:"btn ghost",type:"button",onclick:function(){if(selected[a.id])delete selected[a.id];else selected[a.id]=true;syncSelection()}},["انتخاب خبر"]);pickButtons[a.id]=pick;card.insertBefore(h("div",{class:"row"},[pick]),card.firstChild);
    var imageMatches=Array.from(String(a.body||"").matchAll(/<img\b[^>]*>/gi));
    var imageSection=h("div",{class:"card"},[h("strong",{},["تصاویر درج‌شده در متن"])]);
    if(!imageMatches.length)imageSection.appendChild(h("p",{class:"mut"},["تصویری در متن مطلب شناسایی نشد."]));
    imageMatches.forEach(function(match){
     var tag=match[0],src=(tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)||[])[1],alt=(tag.match(/\balt\s*=\s*["']([^"']*)["']/i)||[])[1]||"بدون متن جایگزین";
     if(src&&/^https:\/\//i.test(src))imageSection.appendChild(h("div",{class:"card"},[h("img",{src:src,alt:alt,loading:"lazy",style:"display:block;max-width:100%;max-height:240px;object-fit:contain;border-radius:10px"}),h("span",{class:"mut"},[alt])]));
     else imageSection.appendChild(h("p",{class:"mut"},["نشانی تصویر معتبر یا قابل نمایش نیست."]));
    });
    card.appendChild(imageSection);
    list.appendChild(card);
    addDetails(card,a);
   });
  }).catch(fail)
 }
 box.appendChild(notice);box.appendChild(bulkBar);box.appendChild(resultsBox);box.appendChild(list);load();
}

function sourcesView(box){
 var title=inp("text","عنوان منبع"),type=h("select",{},[["official","رسمی"],["media","رسانه"],["social","شبکه اجتماعی"],["document","سند"],["other","سایر"]].map(function(x){return h("option",{value:x[0]},[x[1]])})),url=inp("url","نشانی اینترنتی منبع"),note=inp("text","یادداشت اعتبارسنجی");
 var form=h("form",{class:"card"},[h("strong",{},["ثبت منبع"]),field("عنوان",title),field("نوع",type),field("نشانی",url),field("یادداشت",note),h("button",{class:"btn",type:"submit"},["ثبت منبع"])]);
 var list=h("div",{});
 function load(){api("/api/sources?limit=100").then(function(d){list.textContent="";(d.sources||[]).forEach(function(x){list.appendChild(h("div",{class:"card"},[h("strong",{},[x.title]),h("div",{class:"meta"},[x.source_type,x.url||"بدون نشانی"]),x.reliability_note?h("p",{},[x.reliability_note]):null]))})}).catch(fail)}
 form.addEventListener("submit",function(e){e.preventDefault();api("/api/sources","POST",{title:title.value,source_type:type.value,url:url.value,reliability_note:note.value}).then(function(){toast("منبع ثبت شد.");title.value="";url.value="";note.value="";load()}).catch(fail)});
 box.appendChild(form);box.appendChild(list);load()
}
function assignmentsView(box){
 var user=h("select",{}),story=h("select",{}),desk=deskSel("بدون میز"),brief=h("textarea",{rows:"4",placeholder:"شرح مأموریت و خروجی مورد انتظار"}),due=inp("text","نمونه: ۱۴۰۵/۰۹/۱۶");
 var canAssign=has(["admin","media_manager","chief_editor","desk_editor"]);
 var form=h("form",{class:"card"},[h("strong",{},["ارجاع مأموریت"]),field("خبرنگار",user),field("سوژه مرتبط",story),field("میز",desk),field("شرح مأموریت",brief),field("مهلت",due),h("button",{class:"btn",type:"submit"},["ثبت مأموریت"])]);
 var list=h("div",{});
 function load(){api("/api/assignments?limit=100").then(function(d){list.textContent="";(d.assignments||[]).forEach(function(a){var st=h("select",{},[["assigned","ارجاع‌شده"],["accepted","پذیرفته‌شده"],["in_progress","در حال انجام"],["submitted","تحویل‌شده"],["revision_requested","نیازمند اصلاح"],["completed","تکمیل‌شده"],["cancelled","لغوشده"]].map(function(x){return h("option",{value:x[0]},[x[1]])}));st.value=a.status;st.addEventListener("change",function(){api("/api/assignments/"+encodeURIComponent(a.id),"PATCH",{status:st.value}).then(function(){toast("وضعیت مأموریت به‌روز شد.")}).catch(fail)});list.appendChild(h("div",{class:"card"},[h("strong",{},[a.story_title||"مأموریت تحریریه"]),h("p",{},[a.brief]),h("div",{class:"meta"},[a.assignee_name||a.assigned_to,a.desk_title||"بدون میز",(a.due_at?fdate(a.due_at):"بدون مهلت")]),st]))})}).catch(fail)}
 if(canAssign){
  Promise.all([api("/api/users?limit=100"),api("/api/story-ideas?limit=100")]).then(function(r){user.appendChild(h("option",{value:""},["انتخاب خبرنگار"]));(r[0].users||[]).forEach(function(x){user.appendChild(h("option",{value:x.id},[x.display_name+" — "+x.email]))});story.appendChild(h("option",{value:""},["بدون سوژه مرتبط"]));(r[1].story_ideas||[]).forEach(function(x){story.appendChild(h("option",{value:x.id},[x.title]))});}).catch(fail);
  form.addEventListener("submit",function(e){e.preventDefault();if(due.value&&!shamsiToIso(due.value)){toast("تاریخ را به شکل سال/ماه/روز شمسی وارد کنید.",true);return}api("/api/assignments","POST",{assigned_to:user.value,story_idea_id:story.value,desk_id:desk.value,brief:brief.value,due_at:due.value?shamsiToIso(due.value):null}).then(function(){toast("مأموریت ثبت شد.");brief.value="";load()}).catch(fail)});
  box.appendChild(form);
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
 var canUsePublicationWorkflow=has(["admin","media_manager","chief_editor","desk_editor","reporter","researcher"])||(S.user.departmentDeskIds||[]).length>0;
 var wrap=h("div",{}),refresh=h("button",{class:"btn ghost",type:"button"},["به‌روزرسانی آمار"]);
 function load(){
  wrap.textContent="در حال دریافت آمار تحریریه…";
  api("/api/dashboard/summary").then(function(d){
   wrap.textContent="";var s=d.summary||{};
   var data=[
    ["مطالب منتشرشده",s.published,"articles"],
    ["پیش‌نویس‌ها",s.drafts,"articles"],
    ["مطالب در گردش بررسی",s.in_review,"articles"],
    ["سوژه‌های در انتظار بررسی",s.open_ideas,"ideas"],
    ["سوژه‌های تازه رادار",s.radar_new,"radar"],
    [s.department_only?"ارجاعات باز دپارتمان":"مأموریت‌های باز من",s.my_assignments,"assignments"]
   ];
   var grid=h("div",{class:"dashboard-metrics"},data.map(function(x){
    var value=Number(x[1]||0);
    return h("button",{class:"dashboard-metric",type:"button",onclick:function(){S.tab=x[2];render()}},[
     h("span",{class:"mut"},[x[0]]),
     h("strong",{class:"dashboard-metric-value"},[fa(value)])
    ]);
   }));
   wrap.appendChild(grid);
   var desks=s.by_desk||[],deskMax=Math.max(1,...desks.map(function(d){return Number(d.article_count||0)}));
   var deskCounts=h("section",{class:"dashboard-chart"});
   deskCounts.appendChild(h("div",{class:"dashboard-chart-head"},[h("strong",{},["مطالب ثبت‌شده به تفکیک دپارتمان"]),h("span",{class:"mut"},["مجموع: "+fa(desks.reduce(function(n,d){return n+Number(d.article_count||0)},0))])]));
   desks.forEach(function(d){
    var count=Number(d.article_count||0),pct=Math.max(count?2:0,Math.round(count/deskMax*100));
    deskCounts.appendChild(h("div",{class:"dashboard-bar-row"},[
     h("span",{class:"dashboard-bar-label"},[d.title]),
     h("span",{class:"dashboard-bar-track"},[h("span",{style:"width:"+pct+"%"})]),
     h("strong",{class:"dashboard-bar-value"},[fa(count)])
    ]));
   });
   wrap.appendChild(deskCounts);
   api("/api/assignments?limit=30").then(function(v){
    var referrals=h("section",{class:"card"});referrals.appendChild(h("div",{class:"row"},[h("strong",{},["ارجاعات سردبیر به دپارتمان"]),h("span",{class:"tag"},[fa((v.assignments||[]).length)+" ارجاع"])]));
    (v.assignments||[]).forEach(function(a){referrals.appendChild(h("div",{class:"card",style:"box-shadow:none;margin:0"},[h("strong",{},[a.story_title||"مأموریت تحریریه"]),h("p",{},[a.brief||""]),h("div",{class:"meta"},[a.assignee_name||"",a.desk_title||"",a.due_at?fdate(a.due_at):"بدون مهلت",({assigned:"ارجاع‌شده",accepted:"پذیرفته‌شده",in_progress:"در حال انجام",submitted:"تحویل‌شده",revision_requested:"نیازمند اصلاح",completed:"تکمیل‌شده"}[a.status]||a.status)])]))});
    if(!(v.assignments||[]).length)referrals.appendChild(h("p",{class:"mut"},["ارجاع فعالی برای این دپارتمان ثبت نشده است."]));
    var open=h("button",{class:"btn ghost",type:"button",onclick:function(){S.tab="assignments";render()}},["مشاهده همه ارجاعات"]);referrals.appendChild(open);wrap.appendChild(referrals);
   }).catch(fail);
   wrap.appendChild(h("p",{class:"mut"},["آمار به‌صورت زنده و متناسب با سطح دسترسی حساب نمایش داده می‌شود."]));
  }).catch(fail)
 }
 var workflow=h("section",{class:"publication-stepper"},[
  h("div",{class:"publication-stepper-head"},[h("strong",{},["مسیر انتشار خبر"]),h("span",{class:"tag"},["۶ مرحله تا انتشار"])]),
  (function(){
   var grid=h("div",{class:"publication-steps"});
   var steps=[
    ["۱","انتخاب سوژه","ws-radar"],
    ["۲","ارزیابی و دسته‌بندی","ws-radar"],
    ["۳","تدوین خبر","ws-articles"],
    ["۴","راستی‌آزمایی","ws-factcheck"],
    ["۵","بازبینی و تأیید","ws-finalapproval"],
    ["۶","انتشار","ws-articles"]
   ];
   steps.forEach(function(s){
    var btn=h("button",{type:"button",class:"publication-step",onclick:function(){
     if(s[2]==="ws-finalapproval"&&!has(["admin","chief_editor"])){toast("مرحله تأیید نهایی در اختیار سردبیر کل و مدیر سامانه است.",true);return}
     if(S.tab==="publication"){
      var target=document.getElementById(s[2]);
      if(target)target.scrollIntoView({behavior:"smooth",block:"start"});
     }else{
      S.pendingSectionScroll=s[2];
      setTab("publication");
     }
    }},[
     h("span",{class:"publication-step-number"},[s[0]]),
     h("strong",{},[s[1]])
    ]);
    grid.appendChild(btn);
   });
   return grid;
  })(),
  h("p",{class:"publication-stepper-note"},["انتشار پس از راستی‌آزمایی، کنترل مجوز تصویر و تأییدهای لازم انجام می‌شود؛ موارد نیازمند بررسی مدیر متوقف می‌مانند."])
 ]);
 refresh.addEventListener("click",load);if(canUsePublicationWorkflow)box.appendChild(workflow);box.appendChild(h("div",{class:"bar"},[refresh]));box.appendChild(wrap);load();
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
 var wrap=h("div",{}),tabs=h("div",{class:"bar"}),activeDesk=(S.desks.find(function(d){return d.id===S.activeDeskId})||{}).code||"rights",pickedRadar={},run=h("button",{class:"btn",type:"button"},["به‌روزرسانی رادار"]),runProgress=h("p",{class:"mut"}),diag=h("button",{class:"btn ghost",type:"button"},["گزارش فنی رادار"]),aiTest=h("button",{class:"btn ghost",type:"button"},["آزمایش اتصال هوش مصنوعی"]),diagBox=h("div",{}),sources=h("details",{class:"card"},[h("summary",{},["مدیریت منابع رصد خبری"]),h("p",{class:"mut"},["منابع خوراک خبری در این بخش مدیریت می‌شوند؛ نمای اصلی سوژه‌های تازه و در حال پیگیری را نشان می‌دهد."])]),sourceList=h("div",{}),items=h("div",{});
 var departments=[{id:"rights",ai:"citizenship",title:"حقوق شهروندی"},{id:"society",ai:"society",title:"حقوق و جامعه"},{id:"education-public",ai:"education",title:"آموزش حقوقی"},{id:"economy",ai:"business",title:"حقوق کسب‌وکار و اقتصاد"},{id:"multimedia",ai:"multimedia",title:"چندرسانه‌ای"},{id:"world",ai:"international",title:"بین‌الملل"}];var assignedIds=S.user.departmentDeskIds||[];if(assignedIds.length&&!has(["admin","media_manager","chief_editor","desk_editor"]))departments=departments.filter(function(d){return S.desks.some(function(x){return x.code===d.id&&assignedIds.includes(x.id)})});if(!departments.length)departments=[{id:"rights",ai:"citizenship",title:"دپارتمان تخصیص‌یافته"}];var sections=departments.concat([{id:"other",ai:"other",title:"سایر سوژه‌ها"}]);if(assignedIds.length&&!has(["admin","media_manager","chief_editor","desk_editor"]))sources.hidden=true;
 var sourceTitle=inp("text","نام منبع خبری"),sourceUrl=inp("url","نشانی مستقیم خوراک RSS یا Atom با HTTPS"),sourceDesk=deskSel("بدون دپارتمان مشخص");
 var addSource=h("form",{class:"card"},[h("strong",{},["افزودن منبع خبری"]),field("نام منبع",sourceTitle),field("نشانی خوراک",sourceUrl),field("دپارتمان مقصد",sourceDesk),h("button",{class:"btn",type:"submit"},["ثبت منبع"])]);
 addSource.addEventListener("submit",function(e){e.preventDefault();api("/api/radar/sources","POST",{title:sourceTitle.value,feed_url:sourceUrl.value,desk_id:sourceDesk.value}).then(function(){sourceTitle.value="";sourceUrl.value="";toast("منبع خبری ثبت شد.");load()}).catch(fail)});
 sources.appendChild(addSource);
 function headline(item,index){
  var card=h("article",{class:"card",style:"margin-bottom:10px"});if(item.status==="new"&&item.ai_desk_code!=="other"&&Number(item.ai_score)>=65){var pick=h("input",{type:"checkbox"});pick.checked=!!pickedRadar[item.id];pick.addEventListener("change",function(){if(pick.checked)pickedRadar[item.id]=true;else delete pickedRadar[item.id]});card.appendChild(h("label",{class:"row",style:"justify-content:flex-start;gap:8px;margin-bottom:8px"},[pick,"انتخاب برای تدوین خبر"]));}
  var head=h("button",{type:"button",class:"radar-headline",style:"display:block;width:100%;text-align:right;background:transparent;border:0;color:var(--text);font:inherit;font-weight:800;line-height:1.9;cursor:pointer;padding:0"},[(index+1)+". "+item.title]);
  var detail=h("div",{style:"display:none;margin-top:12px"});
  head.addEventListener("click",function(){var open=detail.style.display!=="none";detail.style.display=open?"none":"block";head.setAttribute("aria-expanded",String(!open))});
  var tags=h("div",{class:"row",style:"flex-wrap:wrap;gap:6px;margin-top:8px"});
  tags.appendChild(h("span",{class:"tag"},[item.geography_label||"جغرافیای نامشخص"]));
  tags.appendChild(h("span",{class:"tag"},[item.trend_label||"بدون داده روند"]));
  tags.appendChild(h("span",{class:"tag"},[(item.ai_score===null||item.ai_score===undefined?"در انتظار ارزیابی":"اهمیت "+fa(item.ai_score)+"/۱۰۰")]));
  tags.appendChild(h("span",{class:"tag"},[fa(item.trend_sources||1)+" منبع با تیتر مشابه"]));
  card.appendChild(head);card.appendChild(tags);
  detail.appendChild(h("p",{},[item.ai_summary||item.summary||"برای این سوژه هنوز شرح تکمیلی دریافت نشده است."]));
  if(item.original_title&&item.original_title!==item.title)detail.appendChild(h("p",{class:"mut"},["عنوان اصلی: "+item.original_title]));
  if(item.ai_reason)detail.appendChild(h("p",{class:"mut"},["دلیل اولویت: "+item.ai_reason]));
  detail.appendChild(h("p",{class:"meta"},[(item.source_title||"منبع نامشخص")+" | "+(item.desk_title||"دپارتمان تعیین‌نشده")+" | "+fdate(item.published_at||item.discovered_at)]));
  if(item.item_url&&/^https?:\/\//i.test(String(item.item_url)))detail.appendChild(h("a",{href:item.item_url,target:"_blank",rel:"noopener noreferrer"},["مشاهده متن کامل در منبع اصلی"]));
  var workflowLabel=item.article_status==="published"?"خبر منتشر شده":item.article_status==="draft"?"پیش‌نویس ساخته شده؛ در انتظار راستی‌آزمایی":item.article_status==="fact_check"?"در مرحله راستی‌آزمایی":item.article_status==="editing"?"در مرحله ویرایش":item.article_status==="seo_review"?"در بررسی سئو":item.article_status==="approved"?"آماده انتشار":item.editorial_status==="manager_review"?"متوقف برای بررسی مدیر":item.status==="promoted"?"ارجاع شده؛ در صف تدوین خودکار":"آماده انتخاب";
  if(item.status==="promoted"||item.article_id){detail.appendChild(h("p",{class:"tag"},[workflowLabel]));if(item.queue_reason)detail.appendChild(h("p",{class:"mut"},["دلیل: "+item.queue_reason]));var wfPlace=item.article_status==="published"?"محل: سایت (منتشر شده)":item.editorial_status==="manager_review"?"محل: پوشه بازبینی مدیر":item.article_id?"محل: مدیریت مطالب":item.status==="promoted"?"محل: صف تدوین خودکار":"";if(wfPlace)detail.appendChild(h("p",{class:"mut"},[wfPlace]));if(item.article_id)detail.appendChild(h("p",{class:"mut"},["شناسه مطلب: "+item.article_id]));}else{var approve=h("button",{class:"btn",type:"button"},["تأیید سوژه و تدوین خبر در قالب فصل سوم"]);
  approve.addEventListener("click",function(){
   if(!confirm("این سوژه برای تدوین خبر فصل سوم تأیید شود؟ متن به‌صورت پیش‌نویس تولید می‌شود و انتشار فقط پس از تکمیل راستی‌آزمایی و مجوز تصویر انجام خواهد شد."))return;
   approve.disabled=true;approve.textContent="در حال تدوین خبر…";
   api("/api/radar/items/"+encodeURIComponent(item.id)+"/promote","POST",{})
    .then(function(){return api("/api/radar/drafts/run","POST",{radar_item_id:item.id})})
    .then(function(result){
      var made=Number(result.created||0);
      toast(made?"پیش‌نویس در قالب فصل سوم ساخته شد؛ تصویر دارای مجوز: "+fa(result.imagesAttached||0)+" مورد، بدون تصویر مناسب: "+fa(result.imagesMissing||0)+" مورد. خبر تا تکمیل راستی‌آزمایی منتشر نمی‌شود.":"سوژه تأیید شد؛ تدوین خودکار در صف پردازش قرار گرفت.");
      approve.textContent="سوژه تأیید شد";load();
    }).catch(function(e){fail(e);approve.disabled=false;approve.textContent="تأیید سوژه و تدوین خبر در قالب فصل سوم"});
  });
  if(item.ai_desk_code==="other")detail.appendChild(h("p",{class:"mut"},["این سوژه خارج از حوزه شش دپارتمان فصل سوم است و برای تولید خبر پیشنهاد نمی‌شود."]));else if(item.status!=="promoted"&&!item.article_id)detail.appendChild(approve);}card.appendChild(detail);return card;
 }
 function load(){
  wrap.textContent="در حال دریافت سوژه‌های ۷۲ ساعت اخیر…";items.textContent="";sourceList.textContent="";
  Promise.all([api("/api/radar/sources"),api("/api/radar/items?limit=100")]).then(function(r){
   var cutoff=Date.now()-72*60*60*1000;
   var recent=(r[1].items||[]).filter(function(x){var t=Date.parse(x.discovered_at||x.published_at||"");var fresh=(x.status==="new"||x.status==="promoted")&&Number.isFinite(t)&&t>=cutoff&&Number(x.ai_score)>=65&&x.ai_desk_code!=="other"&&(x.ai_geography==="domestic"||x.ai_geography==="international");var inProgress=x.status==="promoted"&&x.editorial_status&&x.editorial_status!=="published";return fresh||inProgress;});
   recent.sort(function(a,b){return Number(b.radar_priority||0)-Number(a.radar_priority||0)||String(b.discovered_at||"").localeCompare(String(a.discovered_at||""))});
   wrap.textContent="";tabs.textContent="";items.textContent="";
   var deskFor=function(x){if(x.ai_desk_code==="other")return "other";var sourceIdMap={"desk-rights":"rights","desk-society":"society","desk-education-public":"education-public","desk-economy":"economy","desk-multimedia":"multimedia","desk-world":"world"},sourceCodeMap={"rights":"rights","citizenship":"rights","department-citizenship":"rights","society":"society","law-society":"society","education-public":"education-public","education":"education-public","public-education":"education-public","economy":"economy","business":"economy","business-economy":"economy","multimedia":"multimedia","multimedia-social":"multimedia","world":"world","international":"world"};var found=departments.find(function(d){return d.ai===x.ai_desk_code});if(found)return found.id;var byId=sourceIdMap[x.source_desk_id];if(byId&&departments.some(function(d){return d.id===byId}))return byId;var byCode=sourceCodeMap[x.source_desk_code];if(byCode&&departments.some(function(d){return d.id===byCode}))return byCode;return ""};
   var draw=function(){tabs.textContent="";items.textContent="";
    sections.forEach(function(d){var n=recent.filter(function(x){return deskFor(x)===d.id}).length;tabs.appendChild(h("button",{class:"btn "+(activeDesk===d.id?"":"ghost"),type:"button",onclick:function(){activeDesk=d.id;draw()}},[d.title+" ("+fa(n)+")"]))});
    var dept=sections.find(function(d){return d.id===activeDesk})||sections[0],selected=recent.filter(function(x){return deskFor(x)===dept.id});
    items.appendChild(h("div",{class:"row"},[h("strong",{},[dept.title]),h("span",{class:"tag"},[fa(selected.length)+" سوژه تازه"])]));var eligible=selected.filter(function(x){return x.status==="new"&&x.ai_desk_code!=="other"&&Number(x.ai_score)>=65});var pickedCount=Object.keys(pickedRadar).filter(function(id){return !!pickedRadar[id]}).length;var batchButton=h("button",{class:"btn",type:"button"},["تدوین خبرهای انتخاب‌شده ("+fa(pickedCount)+") و مشاهده متن"]);var selectVisible=h("button",{class:"btn ghost",type:"button"},["انتخاب همه سوژه‌های این دپارتمان"]);selectVisible.addEventListener("click",function(){var all=eligible.length&&eligible.every(function(x){return !!pickedRadar[x.id]});eligible.forEach(function(x){if(all)delete pickedRadar[x.id];else pickedRadar[x.id]=true});draw()});batchButton.disabled=!pickedCount;batchButton.addEventListener("click",async function(){var ids=Object.keys(pickedRadar).filter(function(id){return pickedRadar[id]});if(!ids.length)return;if(!confirm("تدوین "+fa(ids.length)+" سوژه انتخاب‌شده آغاز شود؟ پس از پایان، متن خبرها در میز بررسی نمایش داده می‌شود و انتشار فقط پس از تکمیل کنترل‌ها ممکن است."))return;batchButton.disabled=true;selectVisible.disabled=true;var ok=0,bad=[];for(var id of ids){try{await api("/api/radar/items/"+encodeURIComponent(id)+"/promote","POST",{});await api("/api/radar/drafts/run","POST",{radar_item_id:id});ok++;delete pickedRadar[id]}catch(e){bad.push({id:id,message:e.message||"خطای نامشخص"});delete pickedRadar[id]}}toast("تدوین گروهی پایان یافت؛ موفق: "+fa(ok)+"، ناموفق: "+fa(bad.length),bad.length>0);S.articleWorkflowFocus=true;setTab("articles")});items.appendChild(h("div",{class:"bar"},[selectVisible,batchButton]));
    if(!selected.length)items.appendChild(h("p",{class:"mut"},["در ۷۲ ساعت گذشته سوژه تازه‌ای برای این دپارتمان ثبت نشده است."]));
    selected.forEach(function(x,i){items.appendChild(headline(x,i))});
    var uncategorized=recent.filter(function(x){return !deskFor(x)});if(uncategorized.length){var pending=h("details",{class:"card"},[h("summary",{},["سوژه‌های نیازمند تعیین دپارتمان ("+fa(uncategorized.length)+")"])]);uncategorized.forEach(function(x,i){pending.appendChild(headline(x,i))});items.appendChild(pending)}
   };if(!recent.some(function(x){return deskFor(x)==="rights"})){var first=sections.find(function(d){return recent.some(function(x){return deskFor(x)===d.id})});if(first)activeDesk=first.id}draw();wrap.appendChild(h("p",{class:"mut"},["تعداد سوژه‌های تازه در ۷۲ ساعت اخیر: "+fa(recent.length)+"؛ سایر سوژه‌ها: "+fa(recent.filter(function(x){return deskFor(x)==="other"}).length)+"؛ نیازمند تعیین دپارتمان یا بررسی: "+fa(recent.filter(function(x){return !deskFor(x)}).length)+"."]));
   (r[0].sources||[]).forEach(function(s){
    var toggle=h("button",{class:"btn ghost",type:"button",onclick:function(){api("/api/radar/sources/"+encodeURIComponent(s.id),"PATCH",{is_active:!s.is_active}).then(load).catch(fail)}},[s.is_active?"توقف رصد":"فعال‌سازی"]);
    sourceList.appendChild(h("div",{class:"row",style:"justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"},[h("div",{},[h("strong",{},[s.title]),h("div",{class:"meta"},[s.feed_url]),h("span",{class:"mut"},["موارد کشف‌شده: "+fa(s.item_count||0)])]),toggle]));
   });
   if(!(r[0].sources||[]).length)sourceList.appendChild(h("p",{class:"mut"},["هنوز منبعی ثبت نشده است."]));
   sources.appendChild(sourceList);
  }).catch(function(e){wrap.textContent="دریافت رادار ناموفق بود: "+(e.message||"خطای نامشخص");fail(e)});
 }
 function classifyRemaining(total,round){if(round>=200||!total.ai||!total.ai.enabled||Number(total.ai.scored||0)<=0)return Promise.resolve(total);runProgress.textContent="پردازش مرحله‌ای رادار: "+fa(round+1)+" دسته تکمیل‌شده؛ "+fa(total.ai.scored||0)+" سوژه دسته‌بندی‌شده.";return api("/api/radar/classify","POST",{}).then(function(next){var batch=Number(next.ai&&next.ai.scored||0);total.ai.scored=Number(total.ai.scored||0)+batch;total.remaining=Number(next.remaining||0);total.triage=next.triage||total.triage;runProgress.textContent="پردازش مرحله‌ای رادار: "+fa(round+1)+" دسته؛ "+fa(total.ai.scored)+" سوژه تکمیل‌شده؛ "+fa(total.remaining)+" سوژه باقی‌مانده.";if(batch>0&&total.remaining>0)return classifyRemaining(total,round+1);return total})}
 aiTest.addEventListener("click",function(){
  aiTest.disabled=true;aiTest.textContent="در حال آزمون سرویس…";
  api("/api/radar/ai-diagnostic","POST",{}).then(function(d){
   var lines=["وضعیت کلید Gemini: "+(d.configured?"تنظیم شده":"تنظیم نشده"),"مدل: "+(d.model||"نامشخص"),"وضعیت پاسخ سرویس: "+(d.providerStatus||"بدون پاسخ"),"مدت پاسخ: "+(d.elapsedMs==null?"نامشخص":fa(d.elapsedMs)+" میلی‌ثانیه"),"پاسخ آزمایشی: "+(d.probeText||"ندارد"),"علت یا خطا: "+(d.error||"اتصال برقرار است؛ این آزمون هیچ داده‌ای را تغییر نمی‌دهد.")];
   diagBox.textContent="";
   diagBox.appendChild(h("div",{class:"card"},[h("strong",{},["نتیجه آزمایش اتصال هوش مصنوعی؛ بدون تغییر داده‌ها"]),h("pre",{style:"white-space:pre-wrap;overflow-wrap:anywhere;font:12px/2 system-ui;margin:0"},[lines.join("\\n")])]));
  }).catch(function(e){diagBox.textContent="آزمون ناموفق بود: "+(e.message||"خطای نامشخص");fail(e)}).finally(function(){aiTest.disabled=false;aiTest.textContent="آزمایش اتصال هوش مصنوعی"});
 });
 diag.addEventListener("click",function(){
  diag.disabled=true;diag.textContent="در حال تهیه گزارش…";diagBox.textContent="در حال خواندن وضعیت واقعی داده‌ها…";
  api("/api/radar/diagnostics").then(function(d){
   diagBox.textContent="";
   if(!d.ok)throw new Error(d.error||"گزارش فنی دریافت نشد.");
   var t=d.totals||[],parts=[
    "کل سوژه‌ها: "+fa(t.all_items||0),
    "سوژه‌های فعال: "+fa(t.active_items||0),
    "فعال‌های ارزیابی‌شده: "+fa(t.scored_active||0),
    "فعال‌های دارای دپارتمان هوش مصنوعی: "+fa(t.assigned_active||0),
    "فعال‌های فاقد منبع: "+fa(t.missing_source||0),
    "در صف دسته‌بندی: "+fa(d.pending||0),
    "ارزیابی‌شده ولی بدون دپارتمان: "+fa(d.stalledWithoutDesk||0),
    "",
    "تفکیک وضعیت‌ها:",
    (d.status||[]).map(function(x){return x.status+": "+fa(x.count)}).join("\\n"),
    "",
    "تفکیک دپارتمان هوش مصنوعی / میز منبع:",
    (d.deskBreakdown||[]).map(function(x){return (x.ai_desk_code||"بدون دسته‌بندی")+" / "+(x.source_desk_code||"نامشخص")+" ("+(x.source_desk_id||"بدون میز")+") : "+fa(x.count)}).join("\\n"),
    "",
    "صف بررسی تحریریه:",
    (d.reviewQueue||[]).map(function(x){return x.status+" / "+x.classification+": "+fa(x.count)}).join("\\n"),
    "",
    "نمونه سوژه‌های بدون دپارتمان:",
    (d.unassignedSamples||[]).map(function(x){return "• "+x.title+" | وضعیت: "+x.status+" | کد هوش مصنوعی: "+(x.ai_desk_code||"خالی")+" | ارزیابی: "+(x.ai_scored_at||"ندارد")+" | میز منبع: "+(x.source_desk_code||"نامشخص")+" | منبع: "+(x.source_title||"ندارد")}).join("\\n")
   ];
   diagBox.appendChild(h("div",{class:"card"},[h("strong",{},["گزارش فنی رادار؛ فقط برای مدیر کل"]),h("pre",{style:"white-space:pre-wrap;overflow-wrap:anywhere;font:12px/2 system-ui;margin:0"},[parts.join("\\n")])]));
  }).catch(function(e){diagBox.textContent="تهیه گزارش ناموفق بود: "+(e.message||"خطای نامشخص");fail(e)}).finally(function(){diag.disabled=false;diag.textContent="گزارش فنی رادار"});
 });
 run.addEventListener("click",function(){run.disabled=true;runProgress.textContent="در حال بررسی منابع خبری…";run.textContent="در حال پردازش مرحله‌ای…";api("/api/radar/run","POST",{}).then(function(d){if(d.ai&&d.ai.error)throw new Error("دسته‌بندی هوشمند ناموفق بود: "+d.ai.error);return classifyRemaining(d,0)}).then(function(d){var msg="بررسی منابع پایان یافت؛ "+fa(d.added||0)+" سوژه تازه شناسایی شد؛ "+fa(d.ai&&d.ai.scored||0)+" سوژه دسته‌بندی شد.";if(d.ai&&!d.ai.enabled)msg+=" سرویس دسته‌بندی هوشمند فعال نیست.";if(d.remaining)msg+=" "+fa(d.remaining)+" سوژه هنوز در صف دسته‌بندی است.";runProgress.textContent=msg;toast(msg);load()}).catch(function(e){runProgress.textContent="پردازش متوقف شد: "+(e.message||"خطای نامشخص")+"؛ با اجرای دوباره، سوژه‌های تکمیل‌شده دوباره دسته‌بندی نمی‌شوند.";fail(e)}).finally(function(){run.disabled=false;run.textContent="به‌روزرسانی رادار"})});
 box.appendChild(h("h2",{},["رادار سوژه‌ها بر اساس دپارتمان‌های فصل سوم"]));
 box.appendChild(h("p",{class:"mut"},["فقط سوژه‌های مهم با اثر روشن بر حقوق مردم در شش دپارتمان نمایش داده می‌شوند؛ خبرهای عادی و کم‌اهمیت وارد رادار فعال نمی‌شوند. حداقل امتیاز اهمیت ۶۵ از ۱۰۰ است."]));
 box.appendChild(h("div",{class:"bar"},[run,diag,aiTest]));box.appendChild(runProgress);box.appendChild(diagBox);box.appendChild(wrap);box.appendChild(tabs);box.appendChild(items);box.appendChild(sources);load();
}
function telegramView(box){
 var desk=deskSel("انتخاب میز خبری"),chat=inp("text","شناسه عددی گروه یا @نام‌کانال"),list=h("div",{}),diagnostics=h("div",{}),diagBtn=h("button",{class:"btn ghost",type:"button"},["بررسی وضعیت واقعی اتصال تلگرام"]),found=h("select",{},[h("option",{value:""} ,["ابتدا گروه‌ها را شناسایی کنید"])]),discover=h("button",{class:"btn ghost",type:"button"},["شناسایی گروه‌های تلگرام"]),setup=h("button",{class:"btn",type:"button"},["راه‌اندازی ربات و منو"]),useFound=h("button",{class:"btn",type:"button"},["اتصال گروه انتخاب‌شده"]);
 var form=h("form",{class:"card"},[h("strong",{},["اتصال گروه تلگرام به میز خبری"]),field("میز خبری",desk),field("شناسه گروه یا کانال (ورود دستی)",chat),h("p",{class:"mut"},["ربات باید عضو گروه باشد و اجازه ارسال پیام داشته باشد. توکن ربات فقط در تنظیمات محرمانه Cloudflare نگهداری می‌شود."]),h("button",{class:"btn",type:"submit"},["ذخیره مقصد"])]);
 function saveTarget(id){
  if(!desk.value){toast("ابتدا میز خبری را انتخاب کنید.",true);return}
  api("/api/radar/telegram-channels","POST",{desk_id:desk.value,chat_id:id}).then(function(){chat.value="";toast("گروه به میز خبری متصل شد.");load()}).catch(fail)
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
 setup.addEventListener("click",function(){setup.disabled=true;setup.textContent="در حال راه‌اندازی…";api("/api/radar/telegram/setup","POST",{}).then(function(){toast("منوی فارسی ربات فعال شد؛ اکنون در گروه‌ها دستور /start را بفرستید.")}).catch(fail).finally(function(){setup.disabled=false;setup.textContent="راه‌اندازی دوباره ربات"})});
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
 box.appendChild(h("div",{class:"card"},[h("strong",{},["عیب‌یابی اتصال ربات"]),h("p",{class:"mut"},["این گزارش نشان می‌دهد تلگرام پیام‌ها را به وب‌هوک تحویل می‌دهد یا خیر؛ بدون نمایش توکن محرمانه."]),diagBtn,diagnostics]));
 box.appendChild(h("div",{class:"card"},[h("strong",{},["راه‌اندازی ربات و منوی تلگرام"]),h("p",{class:"mut"},["ابتدا منوی فارسی و وب‌هوک امن ربات را فعال کنید. سپس در هر گروه خبری دستور /start را بفرستید تا گروه در فهرست شناسایی شود."]),setup]));
 box.appendChild(h("div",{class:"card"},[h("strong",{},["شناسایی خودکار گروه‌ها و کانال‌ها"]),h("p",{class:"mut"},["پس از راه‌اندازی ربات و فرستادن /start در گروه‌ها، گروه‌ها را شناسایی کنید؛ سپس میز خبری را انتخاب و اتصال را ثبت کنید. هر میز می‌تواند چند گروه داشته باشد."]),discover,field("گروه‌های شناسایی‌شده",found),h("div",{class:"row"},[desk,useFound])]));
 box.appendChild(form);box.appendChild(h("h2",{},["مقصدهای فعال تلگرام"]));box.appendChild(list);load();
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
   articles.forEach(function(a){visible.push(String(a.id));var check=h("input",{type:"checkbox"});checks[a.id]=check;check.addEventListener("change",function(){if(check.checked)selected[a.id]=true;else delete selected[a.id];syncSelection()});list.appendChild(h("div",{class:"card"},[h("label",{class:"row",style:"justify-content:flex-start;gap:8px"},[check,"انتخاب خبر"]),h("strong",{},[a.title]),h("div",{class:"meta"},[a.desk_title||"بدون میز",a.author_name||""]),h("button",{class:"btn",type:"button",onclick:function(){openArticle(a)}},["بررسی ادعاها و مستندات"])]))});syncSelection();
  }).catch(fail)
 }
 box.appendChild(h("p",{class:"mut"},["هر ادعا باید جداگانه ثبت شود؛ مستندات می‌توانند مؤید، مخالف یا صرفاً توضیح‌دهنده زمینه باشند. نتیجه نهایی فقط با نقش راستی‌آزما یا سردبیر ثبت می‌شود."]));
 box.appendChild(h("div",{class:"bar"},[selectAll,bulkApprove]));box.appendChild(list);box.appendChild(workspace);loadArticles();
}

function accountView(box){
 var old=inp("password","گذرواژه فعلی"),next=inp("password","گذرواژه جدید (حداقل ۱۲ نویسه)"),again=inp("password","تکرار گذرواژه جدید");
 var f=h("form",{class:"card"},[h("strong",{},["تغییر گذرواژه"]),field("گذرواژه فعلی",old),field("گذرواژه جدید",next),field("تکرار گذرواژه جدید",again),h("button",{class:"btn",type:"submit"},["ذخیره گذرواژه جدید"])]);
 f.addEventListener("submit",function(e){e.preventDefault();if(next.value!==again.value){toast("تکرار گذرواژه با مقدار جدید یکسان نیست.",true);return}api("/api/auth/change-password","POST",{current_password:old.value,new_password:next.value}).then(function(){toast("گذرواژه تغییر کرد.");old.value="";next.value="";again.value=""}).catch(fail)});
 box.appendChild(f);
}

function editorialReviewView(box){
 var list=h("div",{}),refresh=h("button",{class:"btn ghost",type:"button"},["به‌روزرسانی"]);
 function load(){
  list.textContent="در حال دریافت موارد بازبینی…";
  api("/api/radar/editorial-review?status=manager_review").then(function(data){
   list.textContent="";
   var counts=h("div",{class:"grid"});
   (data.counts||[]).forEach(function(x){counts.appendChild(h("div",{class:"card"},[h("strong",{},[x.status==="manager_review"?"در انتظار مدیر":x.status==="blocked"?"مسدود":x.status==="awaiting_fact_check"?"در انتظار راستی‌آزمایی":x.status==="approved"?"تأیید مدیر":x.status==="rejected"?"ردشده":"منتشرشده"]),h("div",{class:"metric"},[fa(x.count)])]))});
   list.appendChild(counts);
   (data.items||[]).forEach(function(x){
    var status=x.status==="manager_review"?"در انتظار تصمیم مدیر":x.status==="blocked"?"مسدود بر اساس خط‌مشی":x.status==="awaiting_fact_check"?"در انتظار راستی‌آزمایی":x.status==="approved"?"تأییدشده برای ادامه کار":x.status==="rejected"?"ردشده":"منتشرشده";
    var card=h("article",{class:"card"},[
     h("div",{class:"row"},[h("strong",{},[x.article_title||x.radar_title||"مورد بدون عنوان"]),h("span",{class:"tag"},[status]),x.desk_title?h("span",{class:"tag"},[x.desk_title]):null]),
     x.source_title?h("p",{class:"meta"},["منبع: "+x.source_title]):null,
     h("p",{},[x.reason]),
     x.item_url?h("a",{href:x.item_url,target:"_blank",rel:"noopener"},["مشاهده منبع اصلی"]):null,
     x.article_id?h("p",{class:"meta"},["وضعیت مطلب: "+(x.article_status||"ثبت نشده")]):null
    ]);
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
     var approve=h("button",{class:"btn",type:"button",onclick:function(){
      if(!confirm("این مورد از بازبینی حساس عبور کند و برای تولید پیش‌نویس به تحریریه برود؟ این اقدام به‌معنای انتشار نیست."))return;
      approve.disabled=true;
      api("/api/radar/editorial-review/"+encodeURIComponent(x.id)+"/decision","POST",{decision:"approve",note:"مدیر اجازه ادامه فرایند تحریریه را صادر کرد."})
       .then(function(){return api("/api/radar/drafts/run","POST",{}).catch(function(){return null})})
       .then(function(){toast("تصمیم ثبت شد؛ مطلب برای راستی‌آزمایی و تکمیل به تحریریه رفت.");load()})
       .catch(function(e){approve.disabled=false;fail(e)});
     }},["اجازه ادامه بررسی"]);
     var reject=h("button",{class:"btn ghost",type:"button",onclick:function(){
      if(!confirm("این مورد رد و از مسیر تولید مطلب خارج شود؟"))return;
      reject.disabled=true;
      api("/api/radar/editorial-review/"+encodeURIComponent(x.id)+"/decision","POST",{decision:"reject",note:"رد توسط مدیر"})
       .then(function(){toast("رد مورد ثبت شد.");load()}).catch(function(e){reject.disabled=false;fail(e)});
     }},["رد مورد"]);
     card.appendChild(h("div",{class:"bar"},[approve,reject]));
    }
    if(x.status==="blocked")card.appendChild(h("p",{class:"mut"},["این مورد قابل تأیید برای انتشار نیست و در مسیر مسدود باقی می‌ماند."]));
    list.appendChild(card);
   });
   if(!(data.items||[]).length)list.appendChild(h("p",{class:"mut"},["در حال حاضر موردی در صف بازبینی ثبت نشده است."]));
  }).catch(function(e){list.textContent="";fail(e)});
 }
 refresh.addEventListener("click",load);
 box.appendChild(h("div",{class:"bar"},[refresh]));
 box.appendChild(list);load();
}

function publicationWorkspaceView(box){
 var intro=h("div",{class:"card"},[h("strong",{},[S.activeDeskId?(S.desks.find(function(d){return d.id===S.activeDeskId})||{}).title||"تحریریه دپارتمان":"میز واحد تولید و انتشار خبر"]),h("p",{class:"mut"},[S.activeDeskId?"فهرست خبرها در این صفحه به دپارتمان انتخاب‌شده محدود شده است؛ مدیران و سردبیر مطابق نقش خود به سایر دپارتمان‌ها دسترسی دارند.":"سوژه‌های رادار، خبرهای ثبت‌شده، راستی‌آزمایی و تصمیم مدیر در همین صفحه پیگیری می‌شوند. وضعیت هر خبر مستقل است؛ موارد ناقص در صف می‌مانند و خبرهای آماده پس از عبور از کنترل‌های الزامی منتشر می‌شوند."])]);
 if(S.activeDeskId&&has(["admin","media_manager","chief_editor","desk_editor"]))intro.appendChild(h("button",{class:"btn ghost",type:"button",onclick:function(){S.activeDeskId=null;setTab("publication")}},["نمایش همه دپارتمان‌ها"]));
 box.appendChild(intro);
 var workflowSummary=h("div",{class:"card"},[h("strong",{},["خلاصه وضعیت خبرها"]),h("p",{class:"mut"},["وضعیت‌ها بر اساس آخرین وضعیت ثبت‌شده هر خبر محاسبه می‌شود."])]),summaryGrid=h("div",{class:"workflow-summary"},[]),actionList=h("div",{class:"workflow-action-list"},[]);
 workflowSummary.appendChild(summaryGrid);workflowSummary.appendChild(h("strong",{},["نیازمند اقدام شما"]));workflowSummary.appendChild(actionList);box.appendChild(workflowSummary);
 api("/api/articles?limit=100&offset=0").then(function(data){
  var articles=data.articles||[],counts=[0,0,0,0,0,0,0],actions=[];
  articles.forEach(function(a){var stage=workflowStage(a);counts[stage-1]++;if(a.editorial_status==="manager_review"||a.status==="approved"&&has(["admin","chief_editor"])||a.editorial_status==="rejected")actions.push(a)});
  var labels=["ثبت‌شده","در تدوین","در راستی‌آزمایی","کنترل تحریریه","در انتظار مدیر","آماده انتشار","منتشرشده"];
  labels.forEach(function(label,i){summaryGrid.appendChild(h("div",{class:"workflow-summary-item"},[h("strong",{},[fa(counts[i])]),h("span",{},[label])]))});
  if(!actions.length)actionList.appendChild(h("p",{class:"mut"},["در حال حاضر خبری که نیازمند اقدام فوری شما باشد وجود ندارد."]));
  actions.slice(0,12).forEach(function(a){var item=h("div",{class:"workflow-action-item"},[h("strong",{},[a.title]),h("button",{class:"btn ghost",type:"button",onclick:function(){var target=document.getElementById("workflow-article-"+a.id);if(target)target.scrollIntoView({behavior:"smooth",block:"center"});else{S.articleWorkflowFocus=true;setTab("publication")}}},["رفتن به خبر"])]);actionList.appendChild(item)});
 }).catch(function(e){summaryGrid.appendChild(h("p",{class:"mut"},["بارگذاری خلاصه وضعیت ممکن نشد: "+(e.message||"خطا")]))});
 function section(id,title,description,renderFn,visible){if(!visible)return;var panel=h("section",{id:id});panel.appendChild(h("div",{class:"content-head"},[h("div",{},[h("h2",{},[title]),h("p",{},[description])])]));var target=h("div",{});panel.appendChild(target);box.appendChild(panel);renderFn(target)}
 section("ws-radar","۱. انتخاب سوژه از رادار","سوژه‌های واجد شرایط را انتخاب کنید؛ تولید خبر بدون خروج از این میز آغاز می‌شود.",radarView,true);
 section("ws-articles","۲. ثبت دستی یا مشاهده خبرهای در گردش","خبر دستی یا پیش‌نویس خودکار را همین‌جا ثبت، مشاهده و اصلاح کنید.",articlesView,true);
 section("ws-factcheck","۳. راستی‌آزمایی","وضعیت ادعاها و مستندات هر خبر را پیگیری کنید.",factCheckView,true);
 if(has(["admin","chief_editor"]))section("ws-finalapproval","۴. خبرهای آماده تصمیم نهایی","خبرهای تکمیل‌شده برای تأیید نهایی در همین میز نمایش داده می‌شوند.",finalApprovalView,true);
 if(has(["admin","media_manager","chief_editor"]))section("ws-editorialreview","۵. کارتابل مدیر و گفت‌وگوی پیگیری","موضوعات ارجاع‌شده، علت ارجاع، متن خبر و پیام‌های تحریریه در این بخش قرار دارند.",editorialReviewView,true);
 if(S.pendingSectionScroll){
  var pendingSection=S.pendingSectionScroll;S.pendingSectionScroll=null;
  var pendingTarget=document.getElementById(pendingSection);
  if(pendingTarget)pendingTarget.scrollIntoView({behavior:"smooth",block:"start"});
 }
}
function appView(){
 var deptUser=(S.user.departmentDeskIds||[]).length>0&&!has(["admin","media_manager","chief_editor","desk_editor"]);
 var tabs=deptUser?[["dashboard","پیشخوان دپارتمان"],["radar","رادار هوشمند"],["ideas","انتخاب سوژه"],["publication","میز تولید و انتشار خبر"],["assignments","ارجاعات سردبیر"],["chat","گفت‌وگو"],["account","حساب کاربری"]]:[["dashboard","نمای کلی"],["radar","رادار هوشمند"],["ideas","انتخاب سوژه"],["publication","میز تولید و انتشار خبر"],["telegram","تلگرام"],["assignments","مأموریت‌ها"],["sources","منابع"],["desks","میزهای خبری"],["account","حساب کاربری"]];
  if(!deptUser&&has(["admin","media_manager"]))tabs.push(["users","کاربران"]);
 if(!deptUser&&has(["admin","media_manager","chief_editor","auditor"]))tabs.push(["analytics","تحلیل سایت و اخبار"]);
 if(!deptUser&&has(["admin","media_manager","chief_editor","auditor"]))tabs.push(["organization","ساختار سازمانی"]);
 if((deptUser||has(["admin","media_manager","chief_editor"]))&&!tabs.some(function(t){return t[0]==="chat"}))tabs.push(["chat","گفت‌وگو"]);
 if(!tabs.some(function(t){return t[0]===S.tab}))S.tab="dashboard";if(window.location.pathname!=="/panel/"+S.tab)window.history.replaceState({panelTab:S.tab},"","/panel/"+S.tab);
 var main=h("main",{}),titleMap={publication:"میز واحد تولید و انتشار خبر",analytics:"مدیریت تحلیل سایت و اخبار",dashboard:deptUser?"پیشخوان دپارتمان":"نمای کلی تحریریه",ideas:"مدیریت سوژه‌ها",radar:"رادار خبری هوشمند",articles:deptUser?"اخبار دپارتمان":"مدیریت مطالب",factcheck:"راستی‌آزمایی",finalapproval:"میز تأیید نهایی",editorialreview:"پوشه بازبینی مدیر",telegram:"اتصال تلگرام",assignments:deptUser?"ارجاعات سردبیر":"مأموریت‌های تحریریه",sources:"بانک منابع",desks:"میزهای خبری",account:"حساب کاربری",users:"مدیریت کاربران",organization:"ساختار سازمانی",chat:"گفت‌وگوی داخلی"};
 var navGroups=[
  {id:"editorial",label:"تولید و انتشار خبر",items:["radar","ideas","publication","desks"]},
  {id:"monitoring",label:"منابع و پایش",items:["sources"]},
  {id:"communications",label:"ارتباطات و کانال‌ها",items:["telegram","assignments","chat"]},
  {id:"management",label:"مدیریت و تحلیل",items:["analytics","organization"]},
  {id:"account",label:"حساب و تنظیمات",items:["account","users"]}
 ];
 var nav=h("nav",{"aria-label":"منوی اصلی"});
 function workflowShortcut(label,sectionId,roles){
  if(!has(roles))return;
  nav.appendChild(h("button",{type:"button",class:"",onclick:function(){
   S.pendingSectionScroll=sectionId;
   if(S.tab==="publication"){var target=document.getElementById(sectionId);if(target){target.scrollIntoView({behavior:"smooth",block:"start"});S.pendingSectionScroll=null}else setTab("publication")}
   else setTab("publication");
  }},[label]));
 }
 workflowShortcut("نظارت مدیران","ws-editorialreview",["admin","media_manager"]);
 workflowShortcut("تأیید نهایی سردبیر","ws-finalapproval",["admin","chief_editor"]);
 var overview=tabs.find(function(t){return t[0]==="dashboard"});
 if(overview)nav.appendChild(h("button",{class:S.tab==="dashboard"?"on":"",type:"button",onclick:function(){setTab("dashboard")}},[overview[1]]));
 navGroups.forEach(function(group){
  var items=group.items.map(function(id){return tabs.find(function(t){return t[0]===id})}).filter(Boolean);
  if(!items.length)return;
  var active=items.some(function(t){return t[0]===S.tab});
  var details=h("details",{class:"nav-group",open:active});
  var summary=h("summary",{},[group.label]);
  details.appendChild(summary);
  var links=h("div",{class:"nav-group-items"});
  items.forEach(function(t){links.appendChild(h("button",{class:S.tab===t[0]?"on":"",type:"button",onclick:function(){setTab(t[0])}},[t[1]]))});
  details.appendChild(links);
  details.addEventListener("toggle",function(){if(details.open)nav.querySelectorAll("details.nav-group").forEach(function(other){if(other!==details)other.open=false})});
  nav.appendChild(details);
 });
 var sidebar=h("aside",{class:"sidebar"},[h("div",{class:"sidebar-label"},["فضای کاری"]),nav,h("div",{class:"sidebar-label"},["پوسته پنل"]),h("select",{"aria-label":"انتخاب پوسته",onchange:function(e){document.documentElement.setAttribute("data-theme",e.target.value);mem("theme",e.target.value)}},[h("option",{value:"navy"},["سرمه‌ای"]),h("option",{value:"graphite"},["مدادی"])])]);
 root.appendChild(h("header",{},[h("div",{class:"brand"},[h("div",{class:"brand-mark"},["ف"]),h("div",{},[h("h1",{},["فصل سوم"]),h("span",{class:"mut"},[deptUser?(S.desks.find(function(d){return (S.user.departmentDeskIds||[]).includes(d.id)} )||{}).title||"فضای اختصاصی دپارتمان":"سامانه مدیریت و سردبیری رسانه"])])]),h("div",{class:"header-actions"},[h("div",{class:"user-chip"},[h("span",{class:"user-dot"}),S.user.display_name]),h("button",{class:"btn ghost",type:"button",onclick:logout},["خروج"])])]));
 var section=h("section",{});
 section.appendChild(h("div",{class:"content-head"},[h("div",{},[h("h2",{},[titleMap[S.tab]||"پنل تحریریه"])])]));section.appendChild(main);
 root.appendChild(h("div",{class:"workspace"},[sidebar,section]));
 var theme=mem("theme");if(theme!=="navy"&&theme!=="graphite")theme="navy";document.documentElement.setAttribute("data-theme",theme);var themeSelect=sidebar.querySelector("select");if(themeSelect)themeSelect.value=theme;
 loadDesks().then(function(){
  var oldDepartmentGroup=nav.querySelector(".department-nav-group");if(oldDepartmentGroup)oldDepartmentGroup.remove();
  var departmentGroup=h("details",{class:"nav-group department-nav-group",open:!!S.activeDeskId});
  departmentGroup.appendChild(h("summary",{},["دپارتمان‌های خبری"]));
  var departmentLinks=h("div",{class:"nav-group-items"});
  S.desks.filter(function(d){return d.is_active&&(has(["admin","media_manager","chief_editor","desk_editor"])||(S.user.departmentDeskIds||[]).includes(d.id))}).forEach(function(d){
   var deskRow=h("div",{class:"department-nav-item"});
   deskRow.appendChild(h("strong",{},[d.title]));
   deskRow.appendChild(h("button",{type:"button",class:S.activeDeskId===d.id&&S.tab==="radar"?"on":"",onclick:function(){S.activeDeskId=d.id;setTab("radar")}},["رادار"]));
   deskRow.appendChild(h("button",{type:"button",class:S.activeDeskId===d.id&&S.tab==="ideas"?"on":"",onclick:function(){S.activeDeskId=d.id;setTab("ideas")}},["انتخاب سوژه"]));
   departmentLinks.appendChild(deskRow);
  });
  departmentGroup.appendChild(departmentLinks);
  nav.insertBefore(departmentGroup,nav.firstChild);
  var sub=root.querySelector("header .brand span");if(sub&&(S.user.departmentDeskIds||[]).length){var d=S.desks.find(function(x){return S.user.departmentDeskIds.includes(x.id)});sub.textContent=d?d.title:"فضای اختصاصی دپارتمان"}if(S.tab==="publication")publicationWorkspaceView(main);else if(S.tab==="analytics")analyticsView(main);else if(S.tab==="dashboard")dashboardView(main);else if(S.tab==="ideas")ideasView(main);else if(S.tab==="radar")radarView(main);else if(S.tab==="articles")articlesView(main);else if(S.tab==="factcheck")factCheckView(main);else if(S.tab==="finalapproval")finalApprovalView(main);else if(S.tab==="editorialreview")editorialReviewView(main);else if(S.tab==="telegram")telegramView(main);else if(S.tab==="assignments")assignmentsView(main);else if(S.tab==="sources")sourcesView(main);else if(S.tab==="desks")desksView(main);else if(S.tab==="account")accountView(main);else if(S.tab==="organization")organizationView(main);else if(S.tab==="chat")chatView(main);else usersView(main)}).catch(fail)
}

function render(){if(S.user&&S.renderedTab!==S.tab){if(S.renderedTab)S.history.push(S.renderedTab);S.renderedTab=S.tab}if(!S.user){S.history=[];S.renderedTab=null;if(S.chatTimer){clearInterval(S.chatTimer);S.chatTimer=null}}else if(S.tab!=="chat"&&S.chatTimer){clearInterval(S.chatTimer);S.chatTimer=null}root.textContent="";if(S.user)appView();else authView()}

var t0=mem("t");S.tab=tabFromPath();
if(t0){S.token=t0;api("/api/auth/me").then(function(d){S.user=d.user;render()}).catch(function(){logout()})}else render();
})();
</script>
</body>
</html>`;