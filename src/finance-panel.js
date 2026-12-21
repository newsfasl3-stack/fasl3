export const FINANCE_PANEL_HTML = String.raw`<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>مدیریت مالی | فصل سوم</title>
<style>
:root{color-scheme:light;--bg:#f4f7fb;--card:#fff;--ink:#17263d;--muted:#66758b;--line:#dce4ef;--blue:#174e73;--gold:#b78a3b;--red:#a93232}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.9 Vazirmatn,system-ui,-apple-system,sans-serif}
header{background:var(--blue);color:#fff;padding:18px max(16px,calc((100vw - 1120px)/2));display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
h1{font-size:20px;margin:0}header p{margin:2px 0 0;color:#d9e7f2;font-size:12px}
a{color:inherit}.header-actions{display:flex;gap:8px;flex-wrap:wrap}
button,.btn{border:1px solid var(--line);border-radius:10px;padding:9px 14px;background:#fff;color:var(--blue);font:inherit;font-weight:700;cursor:pointer;text-decoration:none}
button.primary{background:var(--gold);border-color:var(--gold);color:#fff}button:disabled{opacity:.5;cursor:not-allowed}
main{max-width:1120px;margin:20px auto;padding:0 14px 40px}
.notice{padding:12px 14px;border:1px solid #e8d8b7;background:#fffaf0;border-radius:12px;margin-bottom:14px;color:#614a22}
.tabs{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}.tabs button[aria-current="page"]{background:var(--blue);border-color:var(--blue);color:#fff}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;min-width:0;box-shadow:0 4px 16px #173a5610}
.card h2{font-size:16px;margin:0 0 10px}.muted{color:var(--muted);font-size:12px}.stat{font-size:24px;font-weight:800;color:var(--blue);font-variant-numeric:tabular-nums}
.table-wrap{overflow:auto}table{width:100%;border-collapse:collapse;min-width:640px}th,td{text-align:right;padding:9px;border-bottom:1px solid var(--line);vertical-align:middle}th{font-size:12px;color:var(--muted);white-space:nowrap}
.actions{display:flex;gap:6px;flex-wrap:wrap}.actions button{padding:5px 9px;font-size:12px}
.badge{display:inline-block;border-radius:999px;background:#eef3f8;color:#31506b;padding:2px 9px;font-size:11px;white-space:nowrap}.badge.gold{background:#fbf2df;color:#76551c}.badge.red{background:#fceaea;color:#922c2c}
form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--muted)}input,select,textarea{width:100%;border:1px solid var(--line);border-radius:9px;padding:10px;background:#fff;color:var(--ink);font:inherit;min-width:0}textarea{min-height:84px;resize:vertical}.span2{grid-column:1/-1}
.empty{padding:24px;text-align:center;color:var(--muted)}.error{color:var(--red);font-size:12px;white-space:pre-wrap}.success{color:#246644;font-size:12px}.section-title{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:12px 0}
footer{color:var(--muted);font-size:11px;text-align:center;margin:24px 0}
@media(max-width:700px){.grid{grid-template-columns:1fr}form{grid-template-columns:1fr}.span2{grid-column:auto}header{padding:14px}h1{font-size:18px}.stat{font-size:21px}}
</style></head>
<body>
<header><div><h1>مدیریت مالی فصل سوم</h1><p>حق‌التحریر، هزینه‌ها، بودجه و پرداخت‌ها</p></div><div class="header-actions"><a class="btn" href="/panel">بازگشت به پنل</a><button id="refresh" class="primary">به‌روزرسانی</button></div></header>
<main>
<div id="notice" class="notice">در حال بررسی دسترسی مالی…</div>
<nav id="tabs" class="tabs" hidden>
<button data-tab="summary" aria-current="page">نمای کلی</button><button data-tab="royalties">حق‌التحریر</button><button data-tab="records">بودجه و اسناد</button><button data-tab="payments">پرداخت‌ها</button><button data-tab="rates">نرخ‌نامه</button><button data-tab="disputes">اعتراض‌ها</button><button data-tab="permissions" hidden>مجوزها</button>
</nav>
<section id="content"><div class="card empty">در حال بارگذاری…</div></section>
<footer>فصل سوم ـ مدیریت مالی | مبالغ بر حسب ریال ثبت می‌شوند؛ تبدیل تومان فقط برای نمایش است.</footer>
</main>
<script>
(function(){
"use strict";
var root=document.getElementById("content"),notice=document.getElementById("notice"),tabs=document.getElementById("tabs");
var token=null,active="summary",me=null,cache={};
try{token=sessionStorage.getItem("t")}catch(e){}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fa(v){return String(v==null?"":v).replace(/[0-9]/g,function(d){return "۰۱۲۳۴۵۶۷۸۹"[Number(d)]})}
function money(v){var n=Number(v||0);return fa(new Intl.NumberFormat("fa-IR").format(n))+" ریال"}
function api(path,method,body,extra){var headers=Object.assign({},extra||{});if(token)headers.Authorization="Bearer "+token;headers["Content-Type"]="application/json";return fetch(path,{method:method||"GET",headers:headers,body:body?JSON.stringify(body):undefined}).then(function(r){return r.json().catch(function(){return {}}).then(function(d){if(!r.ok){var e=new Error(d.error||"خطا در دریافت اطلاعات");e.status=r.status;throw e}return d})})}
function showError(e){notice.textContent=e.message||"خطای نامشخص";notice.className="notice error"}
function card(title,body){return '<div class="card"><h2>'+esc(title)+'</h2>'+body+'</div>'}
function table(headers,rows){if(!rows.length)return '<div class="empty">موردی برای نمایش وجود ندارد.</div>';return '<div class="table-wrap"><table><thead><tr>'+headers.map(function(x){return "<th>"+esc(x)+"</th>"}).join("")+'</tr></thead><tbody>'+rows.join("")+'</tbody></table></div>'}
function row(cells){return "<tr>"+cells.map(function(x){return "<td>"+x+"</td>"}).join("")+"</tr>"}
function status(s){var gold=["approved","paid","reviewed","verified","active","resolved"].indexOf(s)>=0;var red=["rejected","failed","cancelled","disputed","closed"].indexOf(s)>=0;return '<span class="badge '+(gold?"gold":red?"red":"")+'">'+esc(s)+'</span>'}
function requirePermission(code){return !!(me&&me.permissions&&me.permissions[code])}
function renderBootstrap(){
var opts=cache.bootstrapOptions||{},roles=(opts.roles||[]).filter(function(r){return (me.roles||[]).indexOf(r.code)<0}),catalog=opts.catalog||[];
var roleOptions=roles.map(function(r){return '<option value="'+esc(r.id)+'">'+esc(r.title)+' · '+esc(r.code)+'</option>'}).join("");
var checks=catalog.map(function(p){return '<label class="card" style="display:flex;flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="permission_code" value="'+esc(p.code)+'" style="width:auto">'+esc(p.title)+'<span class="muted">'+esc(p.code)+'</span></label>'}).join("");
root.innerHTML=card("راه‌اندازی اولیه مجوزهای مالی",'<p class="muted">این مرحله فقط یک بار انجام می‌شود. نقش مدیر سامانه به‌طور خودکار مجوز مالی نمی‌گیرد. یک نقش مالی جداگانه انتخاب کنید و مجوزهای لازم را صریحاً به آن بدهید.</p><form id="bootstrap-form"><label>نقش مقصد<select name="role_id" required>'+roleOptions+'</select></label><label>سقف مبلغ برای مجوزهای انتخاب‌شده (ریال)<input name="max_amount_rial" type="number" min="0" placeholder="خالی = بدون سقف"></label><label class="span2">کلید راه‌اندازی مستقل یا کلید اولیه Worker<input name="bootstrap_token" type="password" minlength="32" autocomplete="off" required></label><div class="span2"><strong>مجوزهای نقش انتخاب‌شده</strong><div class="grid">'+checks+'</div></div><button class="primary span2" type="submit">ثبت فهرست مجوزها و واگذاری اولیه</button></form>');
}
function renderSummary(){
var s=cache.summary||{},groups=[["حق‌التحریر",s.royalties||[]],["هزینه‌ها",s.expenses||[]],["پرداخت‌ها",s.payments||[]],["بودجه‌ها",s.budgets||[]],["اعتراض‌ها",s.disputes||[]]];
root.innerHTML='<div class="grid">'+groups.map(function(g){var count=g[1].reduce(function(a,x){return a+Number(x.count||0)},0);var total=g[1].reduce(function(a,x){return a+Number(x.amount_rial||0)},0);return card(g[0],'<div class="stat">'+fa(count)+'</div><div class="muted">مجموع مبالغ: '+money(total)+'</div>'+g[1].map(function(x){return '<p class="muted">'+esc(x.status)+' · '+fa(x.count)+' مورد · '+money(x.amount_rial)+'</p>'}).join(""))}).join("")+'</div>';
}
function renderRoyalties(){
var rows=cache.royalties||[],canReview=requirePermission("fin.doc.review"),canApprove=requirePermission("fin.commitment.approve");
root.innerHTML=card("پرونده‌های حق‌التحریر",table(["شناسه خبر","همکار","مبلغ خالص","وضعیت","عملیات"],rows.map(function(x){var acts=[];if(x.status==="pending_review"&&canReview)acts.push('<button data-action="review-royalty" data-id="'+esc(x.id)+'">بررسی</button>');if(x.status==="reviewed"&&canApprove)acts.push('<button data-action="approve-royalty" data-id="'+esc(x.id)+'">تأیید</button>');return row([esc(x.article_id),esc(x.contributor_user_id),money(x.net_amount_rial),status(x.status),'<div class="actions">'+acts.join("")+'</div>'])})))+
(requirePermission("fin.royalty.create")?card("ایجاد مورد قابل بررسی از خبر منتشرشده",'<form id="royalty-form"><label>شناسه خبر منتشرشده<input name="article_id" required></label><label>شناسه ردیف نرخ مصوب<input name="rate_card_item_id" required></label><label>تعداد واحد<input name="units" type="number" min="1" value="1" required></label><button class="primary span2" type="submit">ایجاد پرونده حق‌التحریر</button></form>'):"");
}
function renderPayments(){
var rows=cache.payments||[],batches=cache.paymentBatches||[],canApprove=requirePermission("fin.payment.approve"),canRecord=requirePermission("fin.payment.record_tx");
root.innerHTML=card("دسته‌های تسویه ماهانه",table(["شماره دسته","بازه","تعداد پرونده","مجموع","وضعیت"],batches.map(function(x){return row([esc(x.batch_no),esc(x.period_start)+" تا "+esc(x.period_end),fa(x.item_count),money(x.total_amount_rial),status(x.status)])})))+
card("درخواست‌های پرداخت",table(["ذی‌نفع","نوع سند","شناسه سند","مبلغ","وضعیت","عملیات"],rows.map(function(x){var acts=[];if(x.status==="requested"&&canApprove)acts.push('<button data-action="approve-payment" data-id="'+esc(x.id)+'">تأیید</button>');if(x.status==="approved"&&canRecord)acts.push('<button data-action="record-payment" data-id="'+esc(x.id)+'">ثبت تراکنش</button>');return row([esc(x.payee_user_id),esc(x.source_document_type),esc(x.source_document_id),money(x.amount_rial),status(x.status),'<div class="actions">'+acts.join("")+'</div>'])})))+
(requirePermission("fin.payment.request")?card("ساخت دسته تسویه حق‌التحریر",'<form id="payment-batch-form"><label>از تاریخ انتشار<input name="period_start" type="date" required></label><label>تا تاریخ انتشار<input name="period_end" type="date" required></label><button class="primary span2" type="submit">ساخت دسته پرداخت (حداکثر ۲۰ پرونده)</button></form>')+
card("درخواست پرداخت تکی",'<form id="payment-form"><label>نوع سند<select name="source_document_type"><option value="royalty">حق‌التحریر</option><option value="expense">هزینه</option></select></label><label>شناسه سند<input name="source_document_id" required></label><button class="primary span2" type="submit">ثبت درخواست پرداخت</button></form>'):"");
}
function renderRecords(){
var budgets=cache.budgets||[],expenses=cache.expenses||[],revenues=cache.revenues||[],contracts=cache.contracts||[],commitments=cache.commitments||[];
var publishEvents=cache.publishEvents||[];
var budgetOptions=budgets.filter(function(b){return b.status==="approved"}).map(function(b){return '<option value="'+esc(b.id)+'">'+esc(b.title)+' · '+money(b.approved_amount_rial)+'</option>'}).join("");
var contractOptions=contracts.filter(function(c){return c.status==="approved"||c.status==="active"}).map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.contract_no)+' · '+esc(c.title)+'</option>'}).join("");
var html=card("بودجه‌ها",table(["کد","عنوان","سال مالی","اعتبار مصوب","وضعیت","عملیات"],budgets.map(function(b){return row([esc(b.code),esc(b.title),fa(b.fiscal_year),money(b.approved_amount_rial),status(b.status),b.status==="draft"&&requirePermission("fin.budget.manage")?'<button data-action="approve-budget" data-id="'+esc(b.id)+'">تصویب بودجه</button>':""])})));
if(requirePermission("fin.budget.manage"))html+=card("ثبت بودجه",'<form id="budget-form"><label>کد بودجه<input name="code" required></label><label>عنوان<input name="title" required></label><label>سال مالی<input name="fiscal_year" type="number" min="1400" required></label><label>اعتبار مصوب (ریال)<input name="approved_amount_rial" type="number" min="1" required></label><label>شروع دوره<input name="period_start" type="date" required></label><label>پایان دوره<input name="period_end" type="date" required></label><button class="primary span2" type="submit">ثبت پیش‌نویس بودجه</button></form>');
html+=card("هزینه‌ها",table(["نوع","شرح","مبلغ","بودجه","وضعیت","عملیات"],expenses.map(function(x){var actions=[];if(x.status==="requested"&&requirePermission("fin.doc.review"))actions.push('<button data-action="review-expense" data-id="'+esc(x.id)+'">بررسی</button>');if(x.status==="reviewed"&&requirePermission("fin.commitment.approve"))actions.push('<button data-action="approve-expense" data-id="'+esc(x.id)+'">تصویب</button>');return row([esc(x.expense_type),esc(x.description),money(x.amount_rial),esc(x.budget_id),status(x.status),'<div class="actions">'+actions.join("")+'</div>'])})));
if(requirePermission("fin.expense.create"))html+=card("ثبت درخواست هزینه",'<form id="expense-form"><label>بودجه مصوب<select name="budget_id" required>'+budgetOptions+'</select></label><label>نوع هزینه<input name="expense_type" required></label><label class="span2">شرح هزینه<input name="description" required></label><label>مبلغ (ریال)<input name="amount_rial" type="number" min="1" required></label><label>تاریخ هزینه<input name="incurred_on" type="date" required></label><label class="span2">شماره یا نشانی رسید<input name="receipt_ref" required></label><button class="primary span2" type="submit">ثبت درخواست هزینه</button></form>');
html+=card("درآمدها",table(["نوع","پرداخت‌کننده","شرح","مبلغ","وضعیت","عملیات"],revenues.map(function(x){return row([esc(x.revenue_type),esc(x.payer_name||"—"),esc(x.description),money(x.amount_rial),status(x.status),x.status==="recorded"&&requirePermission("fin.doc.review")?'<button data-action="verify-revenue" data-id="'+esc(x.id)+'">تأیید سند</button>':""])})));
if(requirePermission("fin.revenue.create"))html+=card("ثبت درآمد",'<form id="revenue-form"><label>نوع درآمد<input name="revenue_type" required></label><label>پرداخت‌کننده<input name="payer_name"></label><label class="span2">شرح<input name="description" required></label><label>مبلغ (ریال)<input name="amount_rial" type="number" min="1" required></label><label>مستند دریافت<input name="document_ref"></label><button class="primary span2" type="submit">ثبت درآمد</button></form>');
html+=card("قراردادها",table(["شماره","عنوان","طرف قرارداد","مبلغ","وضعیت","عملیات"],contracts.map(function(x){return row([esc(x.contract_no),esc(x.title),esc(x.counterparty_name),money(x.amount_rial),status(x.status),x.status==="draft"&&requirePermission("fin.contracts.manage")?'<button data-action="approve-contract" data-id="'+esc(x.id)+'">تصویب</button>':""])})));
if(requirePermission("fin.contracts.manage"))html+=card("ثبت قرارداد",'<form id="contract-form"><label>شماره قرارداد<input name="contract_no" required></label><label>عنوان<input name="title" required></label><label>طرف قرارداد<input name="counterparty_name" required></label><label>مبلغ (ریال)<input name="amount_rial" type="number" min="1" required></label><label class="span2">موضوع<input name="subject" required></label><label>شروع قرارداد<input name="starts_on" type="date" required></label><label>پایان قرارداد<input name="ends_on" type="date"></label><label class="span2">مستند قرارداد<input name="document_ref" required></label><button class="primary span2" type="submit">ثبت پیش‌نویس قرارداد</button></form>');
html+=card("تعهدات",table(["نوع سند","شناسه سند","مبلغ","بودجه","وضعیت","عملیات"],commitments.map(function(x){return row([esc(x.document_type),esc(x.document_id),money(x.amount_rial),esc(x.budget_id),status(x.status),x.status==="requested"&&requirePermission("fin.commitment.approve")?'<button data-action="approve-commitment" data-id="'+esc(x.id)+'">تأیید تعهد</button>':""])})));
if(requirePermission("fin.commitment.request"))html+=card("درخواست تعهد",'<form id="commitment-form"><label>بودجه مصوب<select name="budget_id" required>'+budgetOptions+'</select></label><label>قرارداد مرتبط<select name="contract_id"><option value="">بدون قرارداد</option>'+contractOptions+'</select></label><label>نوع سند<input name="document_type" required></label><label>شناسه سند<input name="document_id" required></label><label>مبلغ (ریال)<input name="amount_rial" type="number" min="1" required></label><label class="span2">دلیل تعهد<input name="reason" required></label><button class="primary span2" type="submit">ثبت درخواست تعهد</button></form>');
var cash=cache.pettyCash||[],cashExpenses=cache.pettyCashExpenses||[];
var activeCash=cash.filter(function(c){return c.status==="active"&&c.custodian_user_id===me.user_id});
var cashOptions=activeCash.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.id)+' · مانده '+money(c.balance_amount_rial)+'</option>'}).join("");
html+=card("رویدادهای انتشار خبر ـ فقط مورد قابل بررسی مالی",table(["شناسه خبر","نوع رویداد","تاریخ انتشار","وضعیت بررسی"],publishEvents.map(function(e){return row([esc(e.article_id),esc(e.event_type),esc(e.occurred_at),status(e.processing_status)])})));
html+=card("تنخواه‌گردان",table(["متصدی","بودجه","تخصیص","مانده","وضعیت","عملیات"],cash.map(function(c){var acts=[];if(c.status==="active"&&requirePermission("fin.petty_cash.manage"))acts.push('<button data-action="reconcile-petty-cash" data-id="'+esc(c.id)+'">شروع تسویه</button>');if(c.status==="reconciliation"&&Number(c.balance_amount_rial)>0&&requirePermission("fin.petty_cash.manage"))acts.push('<button data-action="return-petty-cash" data-id="'+esc(c.id)+'">ثبت برگشت وجه</button>');if(c.status==="reconciliation"&&Number(c.balance_amount_rial)===0&&requirePermission("fin.petty_cash.manage"))acts.push('<button data-action="close-petty-cash" data-id="'+esc(c.id)+'">بستن تنخواه</button>');return row([esc(c.custodian_user_id),esc(c.budget_id),money(c.allocated_amount_rial),money(c.balance_amount_rial),status(c.status),'<div class="actions">'+acts.join("")+'</div>'])})));
if(requirePermission("fin.petty_cash.manage"))html+=card("تخصیص تنخواه",'<form id="petty-cash-form"><label>شناسه متصدی<input name="custodian_user_id" required></label><label>بودجه مصوب<select name="budget_id" required>'+budgetOptions+'</select></label><label>مبلغ تخصیص (ریال)<input name="allocated_amount_rial" type="number" min="1" required></label><button class="primary span2" type="submit">تخصیص تنخواه</button></form>');
html+=card("هزینه‌های تنخواه",table(["شناسه تنخواه","شرح","مبلغ","تاریخ","وضعیت","عملیات"],cashExpenses.map(function(e){var acts=[];if(e.status==="submitted"&&requirePermission("fin.petty_cash.manage")){acts.push('<button data-action="accept-petty-cash-expense" data-id="'+esc(e.id)+'">پذیرش</button>');acts.push('<button data-action="reject-petty-cash-expense" data-id="'+esc(e.id)+'">رد</button>')}return row([esc(e.petty_cash_id),esc(e.description),money(e.amount_rial),esc(e.spent_on),status(e.status),'<div class="actions">'+acts.join("")+'</div>'])})));
if(activeCash.length)html+=card("ثبت هزینه از تنخواه",'<form id="petty-cash-expense-form"><label>تنخواه<select name="petty_cash_id" required>'+cashOptions+'</select></label><label>تاریخ هزینه<input name="spent_on" type="date" required></label><label class="span2">شرح هزینه<input name="description" required></label><label>مبلغ (ریال)<input name="amount_rial" type="number" min="1" required></label><label>شماره یا نشانی رسید<input name="receipt_ref" required></label><button class="primary span2" type="submit">ثبت هزینه تنخواه</button></form>');
root.innerHTML=html;
}
function renderRates(){
var rows=cache.rates||[],canManage=requirePermission("fin.rates.manage"),cards=[],versions=[];
rows.forEach(function(x){if(x.id&&!cards.some(function(c){return c.id===x.id}))cards.push(x);if(x.version_id&&!versions.some(function(v){return v.id===x.version_id}))versions.push({id:x.version_id,version_no:x.version_no,status:x.version_status,card_id:x.id})});
var cardOptions=cards.map(function(c){return '<option value="'+esc(c.id)+'">'+esc(c.title)+' · '+esc(c.code)+'</option>'}).join("");
var versionOptions=versions.filter(function(v){return v.status==="draft"}).map(function(v){return '<option value="'+esc(v.id)+'">نسخه '+fa(v.version_no)+' · '+esc(v.id)+'</option>'}).join("");
var rowsHtml=rows.map(function(x){var actions=x.version_status==="draft"&&canManage?'<button data-action="approve-rate-version" data-id="'+esc(x.version_id)+'">تصویب نسخه</button>':"";return row([esc(x.title),fa(x.version_no),esc(x.effective_from),esc(x.effective_to||"بدون پایان"),esc(x.content_type),esc(x.billing_unit),money(x.amount_rial),status(x.version_status||x.status),'<div class="actions">'+actions+'</div>'])});
root.innerHTML=card("نرخ‌نامه‌ها و نسخه‌های مصوب",table(["نرخ‌نامه","نسخه","اعتبار از","اعتبار تا","نوع محتوا","واحد","مبلغ ریال","وضعیت","عملیات"],rowsHtml))+
(canManage?card("ایجاد نرخ‌نامه",'<form id="rate-card-form"><label>کد یکتا<input name="code" required></label><label>عنوان<input name="title" required></label><button class="primary span2" type="submit">ایجاد نرخ‌نامه</button></form>')+
card("ایجاد نسخه جدید",'<form id="rate-version-form"><label>نرخ‌نامه<select name="rate_card_id" required>'+cardOptions+'</select></label><label>اعتبار از<input name="effective_from" type="date" required></label><label>اعتبار تا<input name="effective_to" type="date"></label><label>توضیحات<input name="notes"></label><button class="primary span2" type="submit">ایجاد نسخه پیش‌نویس</button></form>')+
card("افزودن ردیف نرخ",'<form id="rate-item-form"><label>نسخه پیش‌نویس<select name="version_id" required>'+versionOptions+'</select></label><label>نوع محتوا<input name="content_type" required></label><label>واحد محاسبه<input name="billing_unit" required></label><label>مبنای انتخاب<input name="selection_basis" required></label><label>نرخ پایه (ریال)<input name="amount_rial" type="number" min="1" required></label><label>ضریب مصوب (یک میلیون = ۱۰۰٪)<input name="multiplier_ppm" type="number" min="1" value="1000000" required></label><label>حداقل واحد<input name="min_units" type="number" min="1" value="1"></label><button class="primary span2" type="submit">ثبت ردیف نرخ</button></form>'):"")+
'<p class="muted">نسخه تا زمان ثبت مستند تصویب و تأیید مستقل فعال نمی‌شود. مبلغ نرخ‌ها ریال است و نرخ پیش‌فرضی وجود ندارد.</p>';
}
function renderPermissions(){
var grants=cache.grants||[],delegations=cache.delegations||[],opts=cache.permissionOptions||{},roles=(opts.roles||[]).filter(function(r){return (me.roles||[]).indexOf(r.code)<0}),catalog=opts.catalog||[],desks=opts.desks||[];
root.innerHTML=card("مجوزهای مالی واگذارشده",table(["نقش","مجوز","دامنه","سقف ریال","اعتبار تا","عملیات"],grants.map(function(g){return row([esc(g.role_title)+" · "+esc(g.role_code),esc(g.permission_title)+" · "+esc(g.permission_code),g.scope_type==="desk"?esc(g.scope_id):"سراسری",g.max_amount_rial==null?"بدون سقف":money(g.max_amount_rial),esc(g.expires_at||"بدون انقضا"),'<div class="actions"><button data-action="revoke-grant" data-role="'+esc(g.role_id)+'" data-code="'+esc(g.permission_code)+'" data-scope="'+esc(g.scope_type)+'" data-scope-id="'+esc(g.scope_id||"")+'">لغو</button></div>'])})))+
card("واگذاری مجوز جدید",'<form id="grant-form"><label>نقش مقصد<select name="role_id" required>'+roles.map(function(r){return '<option value="'+esc(r.id)+'">'+esc(r.title)+' · '+esc(r.code)+'</option>'}).join("")+'</select></label><label>مجوز<select name="permission_code" required>'+catalog.map(function(p){return '<option value="'+esc(p.code)+'">'+esc(p.title)+' · '+esc(p.code)+'</option>'}).join("")+'</select></label><label>دامنه<select name="scope_type"><option value="global">سراسری</option><option value="desk">دپارتمان مشخص</option></select></label><label>دپارتمان<select name="scope_id"><option value="">انتخاب دپارتمان</option>'+desks.map(function(d){return '<option value="'+esc(d.id)+'">'+esc(d.title)+'</option>'}).join("")+'</select></label><label>سقف مبلغ (ریال)<input name="max_amount_rial" type="number" min="0" placeholder="خالی = بدون سقف"></label><label>تاریخ پایان اختیار<input name="expires_at" type="datetime-local"></label><button class="primary span2" type="submit">ثبت واگذاری</button></form><p class="muted">مدیر مجوزها نمی‌تواند مجوز نقش فعال خودش را تغییر دهد.</p>')+
card("تفویض‌های مدت‌دار",table(["گیرنده","مجوز","سقف ریال","شروع","پایان","وضعیت","عملیات"],delegations.map(function(d){return row([esc(d.grantee_id),esc(d.permission_code),money(d.max_amount_rial),esc(d.starts_at),esc(d.expires_at),d.revoked_at?status("cancelled"):status("active"),d.revoked_at?"":'<button data-action="revoke-delegation" data-id="'+esc(d.id)+'">لغو تفویض</button>'])})))+
card("ایجاد تفویض مدت‌دار",'<form id="delegation-form"><label>شناسه کاربر مقصد<input name="grantee_id" required></label><label>مجوز<select name="permission_code" required>'+catalog.map(function(p){return '<option value="'+esc(p.code)+'">'+esc(p.title)+'</option>'}).join("")+'</select></label><label>دپارتمان (اختیاری)<select name="scope_desk_id"><option value="">سراسری</option>'+desks.map(function(d){return '<option value="'+esc(d.id)+'">'+esc(d.title)+'</option>'}).join("")+'</select></label><label>سقف مبلغ (ریال)<input name="max_amount_rial" type="number" min="1" required></label><label>شروع اختیار<input name="starts_at" type="datetime-local"></label><label>پایان اختیار<input name="expires_at" type="datetime-local" required></label><button class="primary span2" type="submit">ثبت تفویض</button></form><p class="muted">تفویض به خود ممنوع است و اختیار تفویض مجدد به گیرنده داده نمی‌شود.</p>');
}
function renderDisputes(){
var rows=cache.disputes||[],calendar=cache.calendar||{};
var disputeRows=rows.map(function(x){var actions=[];if(requirePermission("fin.dispute.manage")){if(["open","assigned"].indexOf(x.status)>=0)actions.push('<button data-action="assign-dispute" data-id="'+esc(x.id)+'">ارجاع</button>');if(["open","assigned","investigating"].indexOf(x.status)>=0&&!x.extended_due_at)actions.push('<button data-action="extend-dispute" data-id="'+esc(x.id)+'">تمدید مهلت</button>');if(["open","assigned","investigating","extended"].indexOf(x.status)>=0)actions.push('<button data-action="resolve-dispute" data-id="'+esc(x.id)+'">تعیین تکلیف</button>')}return row([esc(x.subject),esc(x.document_id),status(x.status),esc(x.due_at||"—"),esc(x.extended_due_at||"—"),'<div class="actions">'+actions.join("")+'</div>'])});
var html=card("ثبت اعتراض مالی",'<form id="dispute-form"><label>نوع سند<select name="document_type"><option value="royalty">حق‌التحریر</option><option value="payment">پرداخت</option></select></label><label>شناسه سند<input name="document_id" required></label><label class="span2">موضوع<input name="subject" required></label><label class="span2">شرح اعتراض<textarea name="description" minlength="10" required></textarea></label><button class="primary span2" type="submit">ثبت اعتراض</button></form>');
if(requirePermission("fin.dispute.manage"))html+=card("فهرست اعتراض‌ها",table(["موضوع","سند","وضعیت","مهلت اولیه","مهلت تمدیدشده","عملیات"],disputeRows));
if(requirePermission("fin.calendar.manage")){
var weekdays=[["0","یکشنبه"],["1","دوشنبه"],["2","سه‌شنبه"],["3","چهارشنبه"],["4","پنجشنبه"],["5","جمعه"],["6","شنبه"]];
var selected=Array.isArray(calendar.non_working_weekdays)?calendar.non_working_weekdays:[5];
html+=card("تنظیم تقویم کاری",'<form id="workweek-form"><div class="span2"><strong>روزهای تعطیل هفتگی</strong><div class="grid">'+weekdays.map(function(d){return '<label class="card" style="display:flex;flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="non_working_weekdays" value="'+d[0]+'" '+(selected.indexOf(Number(d[0]))>=0?"checked":"")+' style="width:auto">'+d[1]+'</label>'}).join("")+'</div></div><button class="primary span2" type="submit">ذخیره روزهای کاری</button></form>');
html+=card("ثبت تعطیلی یا روز کاری استثنایی",'<form id="holiday-form"><label>تاریخ<input name="holiday_date" type="date" required></label><label>عنوان<input name="title" required></label><label>نوع روز<select name="is_working_day"><option value="0">تعطیل</option><option value="1">روز کاری استثنایی</option></select></label><label>مستند<input name="source_ref"></label><button class="primary span2" type="submit">ذخیره تقویم</button></form>');
}
root.innerHTML=html;
}
function render(){if(!me){root.innerHTML='<div class="card empty">برای مشاهده این بخش، ابتدا در پنل فصل سوم وارد شوید. <a href="/panel">ورود به پنل</a></div>';return}if(me.bootstrap_required&&me.is_admin){tabs.hidden=true;renderBootstrap();return}
tabs.hidden=false;var permissionsTab=tabs.querySelector('button[data-tab="permissions"]');if(permissionsTab)permissionsTab.hidden=!requirePermission("fin.permissions.manage");if(active==="permissions"&&!requirePermission("fin.permissions.manage"))active="summary";Array.prototype.forEach.call(tabs.querySelectorAll("button"),function(b){b.setAttribute("aria-current",b.dataset.tab===active?"page":"false")});
if(active==="summary")renderSummary();else if(active==="royalties")renderRoyalties();else if(active==="records")renderRecords();else if(active==="payments")renderPayments();else if(active==="rates")renderRates();else if(active==="permissions")renderPermissions();else renderDisputes();
}
function load(){
if(!token){me=null;render();notice.textContent="نشست ورود در این مرورگر پیدا نشد؛ از پنل اصلی وارد شوید.";return}
api("/api/finance/me").then(function(d){me=d;notice.textContent=d.bootstrap_required&&d.is_admin?"راه‌اندازی اولیه مجوزهای مالی لازم است.":"دسترسی مالی بر اساس مجوزهای صریح حساب شما کنترل می‌شود.";notice.className="notice";if(d.bootstrap_required&&d.is_admin)return api("/api/finance/bootstrap/options").then(function(options){cache.bootstrapOptions=options;render()});return loadTab(active)}).catch(showError)
}
function loadTab(tab){
active=tab;var p=[];
if(tab==="summary")p.push(api("/api/finance/summary").then(function(d){cache.summary=d.summary}));
if(tab==="records")p.push(Promise.all([api("/api/finance/budgets"),api("/api/finance/expenses"),api("/api/finance/revenues"),api("/api/finance/contracts"),api("/api/finance/commitments"),api("/api/finance/petty-cash"),api("/api/finance/petty-cash/expenses"),api("/api/finance/publish-events")]).then(function(d){cache.budgets=d[0].items||[];cache.expenses=d[1].items||[];cache.revenues=d[2].items||[];cache.contracts=d[3].items||[];cache.commitments=d[4].items||[];cache.pettyCash=d[5].items||[];cache.pettyCashExpenses=d[6].items||[];cache.publishEvents=d[7].items||[]}));
if(tab==="royalties")p.push(api("/api/finance/royalties").then(function(d){cache.royalties=d.items||[]}));
if(tab==="payments")p.push(Promise.all([api("/api/finance/payments"),api("/api/finance/payment-batches")]).then(function(d){cache.payments=d[0].items||[];cache.paymentBatches=d[1].items||[]}));
if(tab==="rates")p.push(api("/api/finance/rates").then(function(d){cache.rates=d.items||[]}));
if(tab==="permissions"&&requirePermission("fin.permissions.manage"))p.push(Promise.all([api("/api/finance/permissions/options"),api("/api/finance/permissions/grants"),api("/api/finance/permissions/delegations")]).then(function(d){cache.permissionOptions=d[0];cache.grants=d[1].grants||[];cache.delegations=d[2].items||[]}));
if(tab==="disputes"&&requirePermission("fin.dispute.manage"))p.push(api("/api/finance/disputes").then(function(d){cache.disputes=d.items||[]}));
if(tab==="disputes"&&requirePermission("fin.calendar.manage"))p.push(api("/api/finance/calendar").then(function(d){cache.calendar=d}));
return Promise.all(p).then(render).catch(function(e){showError(e);root.innerHTML='<div class="card error">'+esc(e.message)+'</div>'})
}
tabs.addEventListener("click",function(e){var b=e.target.closest("button[data-tab]");if(b)loadTab(b.dataset.tab)});
document.getElementById("refresh").addEventListener("click",function(){loadTab(active)});
root.addEventListener("click",function(e){
var b=e.target.closest("button[data-action]");if(!b)return;
var id=b.dataset.id,action=b.dataset.action,body={};
if(action==="assign-dispute"){var assignee=prompt("شناسه کاربر مسئول رسیدگی را وارد کنید:");if(!assignee)return;body={assigned_to:assignee};api("/api/finance/disputes/"+encodeURIComponent(id)+"/assign","POST",body).then(function(){notice.textContent="اعتراض ارجاع شد.";return loadTab(active)}).catch(showError);return}
if(action==="extend-dispute"){var reasonExtend=prompt("دلیل تمدید مهلت را وارد کنید:");if(!reasonExtend)return;var daysExtend=Number(prompt("چند روز کاری تمدید شود؟","5")||5);body={extension_reason:reasonExtend,business_days:daysExtend};api("/api/finance/disputes/"+encodeURIComponent(id)+"/extend","POST",body).then(function(){notice.textContent="مهلت اعتراض تمدید شد.";return loadTab(active)}).catch(showError);return}
if(action==="resolve-dispute"){var resolution=prompt("شرح مستند تعیین تکلیف اعتراض را وارد کنید:");if(!resolution)return;body={resolution_note:resolution};api("/api/finance/disputes/"+encodeURIComponent(id)+"/resolve","POST",body).then(function(){notice.textContent="اعتراض تعیین تکلیف شد.";return loadTab(active)}).catch(showError);return}
if(action==="reconcile-petty-cash"||action==="close-petty-cash"){var cashAction=action==="reconcile-petty-cash"?"reconcile":"close";api("/api/finance/petty-cash/"+encodeURIComponent(id)+"/"+cashAction,"POST",{}).then(function(){notice.textContent="وضعیت تنخواه به‌روزرسانی شد.";return loadTab(active)}).catch(showError);return}
if(action==="return-petty-cash"){var returnAmount=Number(prompt("مبلغ برگشت وجه (ریال) را وارد کنید:","0")||0),returnReceipt=prompt("شماره یا نشانی رسید برگشت وجه را وارد کنید:");if(!returnAmount||!returnReceipt)return;api("/api/finance/petty-cash/"+encodeURIComponent(id)+"/returns","POST",{amount_rial:returnAmount,receipt_ref:returnReceipt}).then(function(){notice.textContent="برگشت وجه ثبت شد.";return loadTab(active)}).catch(showError);return}
if(action==="accept-petty-cash-expense"||action==="reject-petty-cash-expense"){var decision=action==="accept-petty-cash-expense"?"accepted":"rejected";api("/api/finance/petty-cash/expenses/"+encodeURIComponent(id)+"/review","POST",{decision:decision}).then(function(){notice.textContent="هزینه تنخواه تعیین تکلیف شد.";return loadTab(active)}).catch(showError);return}
if(action==="approve-rate-version"){var doc=prompt("شماره یا نشانی سند تصویب نرخ‌نامه را وارد کنید:");if(!doc)return;body={approved_document_ref:doc};b.disabled=true;api("/api/finance/rates/versions/"+encodeURIComponent(id)+"/approve","POST",body).then(function(){notice.textContent="نسخه نرخ‌نامه تصویب شد.";return loadTab(active)}).catch(function(err){showError(err);b.disabled=false});return}
if(action==="revoke-delegation"){b.disabled=true;api("/api/finance/permissions/delegations/"+encodeURIComponent(id),"DELETE",{}).then(function(){notice.textContent="تفویض لغو شد.";return loadTab(active)}).catch(function(err){showError(err);b.disabled=false});return}
if(action==="revoke-grant"){body={role_id:b.dataset.role,permission_code:b.dataset.code,scope_type:b.dataset.scope,scope_id:b.dataset.scopeId||null};b.disabled=true;api("/api/finance/permissions/grants","DELETE",body).then(function(){notice.textContent="مجوز لغو شد.";return loadTab(active)}).catch(function(err){showError(err);b.disabled=false});return}
if(action==="record-payment"){var ref=prompt("شماره پیگیری تراکنش بانکی را وارد کنید:");if(!ref)return;body.transaction_reference=ref}
if(action==="approve-payment"&&requirePermission("fin.payment.override_sod")){var reason=prompt("در صورت اعمال استثنای تفکیک وظایف، دلیل را وارد کنید (در غیر این صورت خالی بگذارید):");if(reason)body.override_reason=reason}
if(action==="record-payment"&&requirePermission("fin.payment.override_sod")){var reason2=prompt("در صورت اعمال استثنای تفکیک وظایف، دلیل را وارد کنید (در غیر این صورت خالی بگذارید):");if(reason2)body.override_reason=reason2}
var route=action==="review-royalty"?"/api/finance/royalties/"+encodeURIComponent(id)+"/review":action==="approve-royalty"?"/api/finance/royalties/"+encodeURIComponent(id)+"/approve":action==="approve-payment"?"/api/finance/payments/"+encodeURIComponent(id)+"/approve":action==="approve-budget"?"/api/finance/budgets/"+encodeURIComponent(id)+"/approve":action==="review-expense"?"/api/finance/expenses/"+encodeURIComponent(id)+"/review":action==="approve-expense"?"/api/finance/expenses/"+encodeURIComponent(id)+"/approve":action==="verify-revenue"?"/api/finance/revenues/"+encodeURIComponent(id)+"/verify":action==="approve-contract"?"/api/finance/contracts/"+encodeURIComponent(id)+"/approve":action==="approve-commitment"?"/api/finance/commitments/"+encodeURIComponent(id)+"/approve":"/api/finance/payments/"+encodeURIComponent(id)+"/record";
b.disabled=true;api(route,"POST",body).then(function(){notice.textContent="عملیات ثبت شد.";return loadTab(active)}).catch(function(err){showError(err);b.disabled=false})
});
root.addEventListener("submit",function(e){
e.preventDefault();var f=e.target,fd=new FormData(f),body=Object.fromEntries(fd.entries()),route="";
if(f.id==="bootstrap-form"){
var bootstrapToken=String(fd.get("bootstrap_token")||""),roleId=String(fd.get("role_id")||""),selected=fd.getAll("permission_code"),maxText=String(fd.get("max_amount_rial")||"");
if(!selected.length){showError(new Error("حداقل یک مجوز انتخاب کنید."));return}
body={initial_grants:selected.map(function(code){return {role_id:roleId,permission_code:code,scope_type:"global",max_amount_rial:maxText===""?null:Number(maxText)}})};
api("/api/finance/bootstrap","POST",body,{"X-Finance-Bootstrap-Token":bootstrapToken}).then(function(){notice.textContent="مجوزهای اولیه ثبت شد.";return load()}).catch(showError);return
}
if(f.id==="workweek-form"){var days=fd.getAll("non_working_weekdays").map(Number);api("/api/finance/calendar/workweek","PUT",{non_working_weekdays:days}).then(function(){notice.textContent="تقویم هفتگی ذخیره شد.";return loadTab(active)}).catch(showError);return}
if(f.id==="holiday-form"){body.is_working_day=Number(body.is_working_day)===1;api("/api/finance/calendar/holidays","POST",body).then(function(){notice.textContent="تقویم ذخیره شد.";f.reset();return loadTab(active)}).catch(showError);return}
if(f.id==="petty-cash-form"){body.allocated_amount_rial=Number(body.allocated_amount_rial);route="/api/finance/petty-cash"}
else if(f.id==="petty-cash-expense-form"){body.amount_rial=Number(body.amount_rial);route="/api/finance/petty-cash/expenses"}
if(f.id==="budget-form"){body.fiscal_year=Number(body.fiscal_year);body.approved_amount_rial=Number(body.approved_amount_rial);route="/api/finance/budgets"}
else if(f.id==="expense-form"){body.amount_rial=Number(body.amount_rial);route="/api/finance/expenses"}
else if(f.id==="revenue-form"){body.amount_rial=Number(body.amount_rial);route="/api/finance/revenues"}
else if(f.id==="contract-form"){body.amount_rial=Number(body.amount_rial);route="/api/finance/contracts"}
else if(f.id==="commitment-form"){body.amount_rial=Number(body.amount_rial);route="/api/finance/commitments"}
if(f.id==="rate-card-form"){route="/api/finance/rates"}
else if(f.id==="rate-version-form"){var cardId=body.rate_card_id;delete body.rate_card_id;route="/api/finance/rates/"+encodeURIComponent(cardId)+"/versions"}
else if(f.id==="rate-item-form"){var versionId=Number(body.version_id);delete body.version_id;body.amount_rial=Number(body.amount_rial);body.multiplier_ppm=Number(body.multiplier_ppm);body.min_units=Number(body.min_units);route="/api/finance/rates/versions/"+encodeURIComponent(versionId)+"/items"}
if(route){api(route,"POST",body).then(function(){notice.textContent="اطلاعات نرخ‌نامه ثبت شد.";f.reset();return loadTab(active)}).catch(showError);return}
if(f.id==="delegation-form"){body.max_amount_rial=Number(body.max_amount_rial);body.scope_desk_id=body.scope_desk_id||null;body.starts_at=body.starts_at?new Date(body.starts_at).toISOString():new Date().toISOString();body.expires_at=body.expires_at?new Date(body.expires_at).toISOString():null;api("/api/finance/permissions/delegations","POST",body).then(function(){notice.textContent="تفویض ثبت شد.";f.reset();return loadTab(active)}).catch(showError);return}
if(f.id==="grant-form"){
body.max_amount_rial=body.max_amount_rial===""?null:Number(body.max_amount_rial);
body.scope_id=body.scope_type==="desk"?body.scope_id:null;
body.expires_at=body.expires_at?new Date(body.expires_at).toISOString():null;
api("/api/finance/permissions/grants","POST",body).then(function(){notice.textContent="مجوز واگذار شد.";f.reset();return loadTab(active)}).catch(showError);return
}
if(f.id==="royalty-form"){body.units=Number(body.units);route="/api/finance/royalties/from-article"}
else if(f.id==="payment-batch-form"){var idem=crypto.randomUUID();api("/api/finance/payment-batches","POST",body,{"Idempotency-Key":idem}).then(function(){notice.textContent="دسته پرداخت ساخته شد.";f.reset();return loadTab(active)}).catch(showError);return}
else if(f.id==="payment-form")route="/api/finance/payments/request";
else if(f.id==="dispute-form")route="/api/finance/disputes";
else return;
api(route,"POST",body).then(function(){notice.textContent="درخواست ثبت شد.";f.reset();return loadTab(active)}).catch(showError)
});
load();
})();
</script></body></html>`;
