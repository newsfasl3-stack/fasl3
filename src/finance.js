import { RATE_CARD_1405_DRAFT, calculateContentFee } from "./finance-rates.js";
import { financeOpsFetch, notifyFinance } from "./finance-ops.js";
import { financeStaffFetch, recordPayrollPaymentJournal, recordExpenseJournal, recordExpensePaymentJournal, issueExpenseSettlementReceipt } from "./finance-staff.js";
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
const nowIso = () => new Date().toISOString();
const uid = () => crypto.randomUUID();
const clean = (value, max = 500) => typeof value === "string" ? value.trim().slice(0, max) : "";
const isSafeAmount = (value) => Number.isSafeInteger(value) && value >= 0;
const FINANCE_PATH = "/api/finance";

const PERMISSION_CATALOG = [
  ["fin.view.summary","مشاهده خلاصه مالی","مشاهده داشبورد و گزارش‌های مجاز",0],
  ["fin.revenue.create","ثبت درآمد","ثبت منابع درآمدی و اسناد دریافت",0],
  ["fin.expense.create","ثبت هزینه","ثبت درخواست هزینه و اسناد",0],
  ["fin.payment.request","درخواست پرداخت","ایجاد درخواست پرداخت بدون امکان تأیید خودکار",1],
  ["fin.doc.review","بررسی سند مالی","بررسی و اعلام نظر درباره اسناد",0],
  ["fin.commitment.approve","تأیید تعهد","تأیید تعهد در سقف و دامنه مجاز",1],
  ["fin.payment.approve","تأیید پرداخت","تأیید درخواست پرداخت با رعایت تفکیک وظایف",1],
  ["fin.payment.record_tx","ثبت تراکنش پرداخت","ثبت نتیجه واقعی تراکنش بانکی",1],
  ["fin.doc.revise","اصلاح سند","ثبت سند اصلاحی بدون بازنویسی سند قطعی",1],
  ["fin.rates.manage","مدیریت نرخ‌نامه","ایجاد و تصویب نسخه نرخ‌نامه",1],
  ["fin.budget.manage","مدیریت بودجه","ثبت و تصویب بودجه و کنترل اعتبار",1],
  ["fin.contracts.manage","مدیریت قرارداد","مدیریت قرارداد و تعهدات قراردادی",1],
  ["fin.reports.confidential","گزارش محرمانه","دسترسی به گزارش‌های محرمانه مالی",1],
  ["fin.permissions.manage","مدیریت مجوزهای مالی","اعطای مجوز و تفویض اختیار مالی",1],
  ["fin.payment.override_sod","استثنای تفکیک وظایف","استثنای محدود و مستدل از کنترل تفکیک وظایف",1],
  ["fin.royalty.create","ایجاد پرونده حق‌التحریر","ایجاد مورد قابل بررسی برای اثر منتشرشده",0],
  ["fin.dispute.manage","رسیدگی به اعتراض","ارجاع، تمدید و تعیین تکلیف اعتراض مالی",1],
  ["fin.commitment.request","درخواست تعهد","ثبت درخواست تعهد در چارچوب بودجه مصوب",0],
  ["fin.petty_cash.manage","مدیریت تنخواه","تخصیص، بررسی و تسویه تنخواه‌گردان",1],
  ["fin.calendar.manage","مدیریت تقویم مالی","ثبت تعطیلات و روزهای کاری برای محاسبه مهلت اعتراض",1],
  ["fin.self.request","ثبت درخواست حق‌التحریر خود","ثبت درخواست برای مطلب منتشرشده خود و اعتراض به سند خود",0],
  ["fin.self.view","مشاهده مطالب و مبالغ خود","مشاهده پرونده‌ها، پرداخت‌ها، فیش و اعلان‌های خود",0],
  ["fin.documents.archive","بایگانی مستندات مالی","بارگذاری و مشاهده مستندات بایگانی مالی",1],
  ["fin.backup.manage","پشتیبان و بازیابی مالی","ساخت پشتیبان و آزمون بازیابی",1],
  ["fin.payroll.manage","مدیریت حقوق و دستمزد","ثبت کارمند و خبرنگار، قرارداد و حکم حقوق، کارکرد ماهانه، محاسبه حقوق، وام و مساعده و سند حسابداری حقوق",1],
  ["fin.expense.self.request","ثبت هزینه مأموریت و ایاب‌وذهاب خود","درخواست تسویه هزینه‌های ایاب‌وذهاب، مأموریت، اقامت و خوراک با تأیید قبلی و مستندات؛ جدا از حق‌الزحمه",0]
];

function amountFromBody(body, rialField, tomanField) {
  if (body?.[tomanField] !== undefined && body?.[tomanField] !== null && body?.[tomanField] !== "") return Number(body[tomanField]) * 10;
  return Number(body?.[rialField]);
}
function amount(value, field) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < 0) throw new Error(`مقدار ${field} باید عدد صحیح و غیرمنفی باشد.`);
  return n;
}

async function schemaReady(db) {
  try {
    await db.prepare("SELECT code FROM fin_permissions LIMIT 1").first();
    await db.prepare("SELECT id FROM fin_audit_logs LIMIT 1").first();
    return true;
  } catch {
    return false;
  }
}

async function hmacHex(secret,message){
  const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const signature=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(message));
  return Array.from(new Uint8Array(signature)).map(x=>x.toString(16).padStart(2,"0")).join("");
}
function constantTimeEqual(a,b){
  if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;
  let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;
}
async function sha256Hex(value){
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
}

export async function financeWebhookFetch(req,env){
  const url=new URL(req.url),match=url.pathname.match(/^\/api\/finance\/webhooks\/([a-z0-9-]{1,40})$/);
  if(!match)return null;
  const db=env?.DB;
  if(!db||!await schemaReady(db))return json({error:"ساختار ماژول مالی در این محیط نصب نشده است."},503);
  if(req.method!=="POST")return json({error:"روش درخواست پشتیبانی نمی‌شود."},405);
  const provider=match[1],keyId=clean(req.headers.get("X-Key-Id"),80),eventId=clean(req.headers.get("X-Event-Id"),120);
  const timestamp=clean(req.headers.get("X-Timestamp"),20),signature=(req.headers.get("X-Signature")||"").replace(/^sha256=/i,"").toLowerCase();
  if(!keyId||!eventId||!/^\d{10}$/.test(timestamp)||!/^[a-f0-9]{64}$/.test(signature))return json({error:"سرآیندهای امضای اعلام بانکی خودکار ناقص یا نامعتبر است."},400);
  const seconds=Number(timestamp),now=Math.floor(Date.now()/1000);
  if(!Number.isSafeInteger(seconds)||Math.abs(now-seconds)>300)return json({error:"درخواست اعلام بانکی خودکار خارج از پنجره زمانی مجاز است."},401);
  const secretRow=await db.prepare("SELECT key_id,secret_reference FROM fin_webhook_secrets WHERE key_id=? AND provider=? AND retired_at IS NULL AND active_from<=?")
    .bind(keyId,provider,nowIso()).first();
  if(!secretRow)return json({error:"کلید امضای اعلام بانکی خودکار فعال نیست."},401);
  if(!/^FINANCE_WEBHOOK_SECRET_[A-Z0-9_]{1,60}$/.test(secretRow.secret_reference))return json({error:"ارجاع کلید امن برای این کلید معتبر نیست."},503);
  const secret=env[secretRow.secret_reference];
  if(typeof secret!=="string"||secret.length<32)return json({error:"کلید امن امضای اعلام بانکی خودکار در تنظیمات سامانه ثبت نشده است."},503);
  const rawBody=await req.text();
  if(rawBody.length>1024*1024)return json({error:"حجم اعلام بانکی خودکار از حد مجاز بیشتر است."},413);
  const expected=await hmacHex(secret,rawBody+"\n"+timestamp+"\n"+keyId);
  if(!constantTimeEqual(expected,signature))return json({error:"امضای اعلام بانکی خودکار معتبر نیست."},401);
  let payload;try{payload=JSON.parse(rawBody)}catch{return json({error:"بدنه اعلام بانکی خودکار معتبر نیست."},400)}
  const payloadHash=await sha256Hex(rawBody),eventType=clean(payload.event_type||payload.type,100),at=nowIso(),eventRowId=uid();
  const paymentId=clean(payload.payment_id,100),transactionReference=clean(payload.transaction_reference,120);
  const statements=[
    db.prepare("INSERT INTO fin_webhook_events(id,provider,event_id,key_id,timestamp,payload_hash,signature_valid,processing_status,created_at) VALUES(?,?,?,?,?,?,1,'received',?)")
      .bind(eventRowId,provider,eventId,keyId,new Date(seconds*1000).toISOString(),payloadHash,at)
  ];
  // اعلام بانکی خودکار هرگز پرداخت را خودکار «پرداخت‌شده» نمی‌کند؛
  // رویداد فقط برای بررسی و ثبت دستی مقام مجاز با تفکیک وظایف نگه داشته می‌شود.
  // وضعیت مجاز پایگاه داده برای رویداد بررسی‌نشده «received» است؛ پاسخ API آن را نیازمند بررسی دستی اعلام می‌کند.
  statements.push(db.prepare("UPDATE fin_webhook_events SET processing_status='received',processed_at=NULL WHERE id=?")
    .bind(eventRowId));
  try{await db.batch(statements)}catch(error){
    if(String(error?.message||error).includes("UNIQUE constraint failed"))return json({error:"این شناسه رویداد قبلاً دریافت شده است."},409);
    if(String(error?.message||error).includes("FIN_PAYMENT_SOD_RECORD"))return json({error:"تأییدکننده و عامل ثبت تراکنش یکی هستند؛ رویداد برای بررسی دستی نگه داشته شد."},409);
    throw error;
  }
  return json({ok:true,event_id:eventId,status:"needs_review",message:"رویداد برای بررسی دستی ثبت شد؛ پرداخت خودکار انجام نشد."});
}

async function registerWebhookSecret(req,db,actor,env){
  const body=await req.json(),keyId=clean(body.key_id,80),provider=clean(body.provider,40),secretRef=clean(body.secret_reference,80),activeFrom=clean(body.active_from,40)||nowIso();
  if(!keyId||!/^[a-z0-9-]{1,40}$/.test(provider)||!/^FINANCE_WEBHOOK_SECRET_[A-Z0-9_]{1,60}$/.test(secretRef)||!Number.isFinite(Date.parse(activeFrom)))return json({error:"مشخصات کلید اعلام بانکی خودکار معتبر نیست."},400);
  if(!(actor.roles||[]).includes("admin"))return json({error:"مدیریت کلید اعلام بانکی خودکار فقط برای مدیر سامانه است."},403);
  const denied=await requirePermission(db,actor,"fin.permissions.manage");if(denied)return denied;
  if(typeof env?.[secretRef]!=="string"||env[secretRef].length<32)return json({error:"کلید امن متناظر در تنظیمات سامانه وجود ندارد یا کوتاه است."},400);
  await db.prepare("INSERT INTO fin_webhook_secrets(key_id,provider,secret_reference,active_from,created_by,created_at) VALUES(?,?,?,?,?,?)")
    .bind(keyId,provider,secretRef,activeFrom,actor.id,nowIso()).run();
  await audit(db,actor,"webhook_secret_registered","webhook_secret",keyId,{provider,secret_reference:secretRef});
  return json({ok:true,key_id:keyId,provider,secret_reference:secretRef,secret_value_stored_in_d1:false},201);
}

export async function recordFinancePublishEvent(db,articleId,eventType=null,occurredAt=null){
  if(!db||!articleId)return null;
  try{
    const article=await db.prepare("SELECT id,title,lead,body,author_id,desk_id,published_at,status FROM articles WHERE id=?").bind(articleId).first();
    if(!article||!article.published_at||!["published","corrected"].includes(article.status))return null;
    const type=eventType==="corrected"||article.status==="corrected"?"corrected":"published";
    const at=occurredAt||article.published_at;
    const payloadHash=await sha256Hex(JSON.stringify({id:article.id,title:article.title,lead:article.lead,body:article.body,author_id:article.author_id,desk_id:article.desk_id,published_at:article.published_at,status:article.status}));
    const eventKey=article.id+":"+type+":"+payloadHash;
    const eventId=uid();
    await db.prepare("INSERT OR IGNORE INTO fin_publish_events(id,article_id,event_type,event_key,occurred_at,payload_hash,processing_status,created_at) VALUES(?,?,?,?,?,?,'needs_review',?)")
      .bind(eventId,article.id,type,eventKey,at,payloadHash,nowIso()).run();
    const saved=await db.prepare("SELECT id,event_key,payload_hash,processing_status FROM fin_publish_events WHERE event_key=?").bind(eventKey).first();
    return saved||null;
  }catch{return null}
}

const SENIOR_ONLY_PERMISSIONS = new Set([
  "fin.permissions.manage", "fin.payment.override_sod", "fin.backup.manage", "fin.reports.confidential"
]);
async function permissionGranted(db, actor, permissionCode, scopeDeskId = null, amountRial = null) {
  const roles = Array.isArray(actor?.roles) ? actor.roles.filter(Boolean) : [];
  // مجوزهای حساس زیر فقط مدیر ارشد است؛ مدیر مالی، اعطای نقشی و تفویض هم آن‌ها را باز نمی‌کند.
  if (SENIOR_ONLY_PERMISSIONS.has(permissionCode)) return roles.includes("admin") || roles.includes("development_manager");
  // مشاهده و درخواست سند خود و ثبت هزینه ایاب‌وذهاب و مأموریت خود برای هر نقش فعال باز است؛
  // این دسترسی فقط داده و درخواست خود شخص را پوشش می‌دهد و تأیید یا پرداخت نمی‌سازد.
  if (actor?.id && roles.length && ["fin.self.view", "fin.self.request", "fin.expense.self.request"].includes(permissionCode)) return true;
  // مدیر مالی به‌صورت پیش‌فرض همه بخش‌های مالی را دارد، اما ابرکاربر نیست و
  // مدیریت مجوز، استثنای تفکیک وظایف، پشتیبان و گزارش محرمانه برای او باز نمی‌شود.
  if (roles.includes("admin") || roles.includes("development_manager") || roles.includes("finance_manager")) return true;
  const now = nowIso();
  if (roles.length) {
    const placeholders = roles.map(() => "?").join(",");
    const scopeSql = scopeDeskId
      ? "(rp.scope_type='global' OR (rp.scope_type='desk' AND rp.scope_id=?))"
      : "rp.scope_type='global'";
    const binds = [permissionCode, ...roles, now, now];
    if (scopeDeskId) binds.push(scopeDeskId);
    const rows = await db.prepare(
      `SELECT rp.max_amount_rial FROM fin_role_permissions rp
       JOIN roles r ON r.id=rp.role_id
       WHERE rp.permission_code=? AND r.code IN (${placeholders})
       AND (rp.starts_at IS NULL OR rp.starts_at<=?)
       AND (rp.expires_at IS NULL OR rp.expires_at>?)
       AND ${scopeSql}`
    ).bind(...binds).all();
    for (const row of rows.results || []) {
      if (amountRial === null || row.max_amount_rial === null || Number(row.max_amount_rial) >= amountRial) return true;
    }
  }
  const delegated = await db.prepare(
    `SELECT max_amount_rial FROM fin_permission_delegations
     WHERE grantee_id=? AND permission_code=? AND revoked_at IS NULL
       AND starts_at<=? AND expires_at>?
       AND (scope_desk_id IS NULL OR scope_desk_id=?)`
  ).bind(actor.id, permissionCode, now, now, scopeDeskId || "").all();
  return (delegated.results || []).some(row =>
    amountRial === null || row.max_amount_rial === null || Number(row.max_amount_rial) >= amountRial
  );
}

async function requirePermission(db, actor, code, scopeDeskId = null, amountRial = null) {
  if (!await permissionGranted(db, actor, code, scopeDeskId, amountRial)) {
    return json({ error: "برای انجام این عملیات مجوز مالی صریح و معتبر ندارید.", permission: code }, 403);
  }
  return null;
}

async function audit(db, actor, action, entityType, entityId, details = {}) {
  const at = nowIso();
  const id = uid();
  const payload = JSON.stringify(details);
  await db.batch([
    db.prepare("INSERT INTO fin_audit_logs(id,actor_user_id,action,entity_type,entity_id,after_json,created_at) VALUES(?,?,?,?,?,?,?)")
      .bind(id, actor?.id || null, action, entityType, entityId || null, payload, at),
    db.prepare("INSERT INTO audit_logs(id,actor_user_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?)")
      .bind(uid(), actor?.id || null, `finance:${action}`, entityType, entityId || null, payload),
    db.prepare("INSERT INTO fin_workflow_events(id,document_type,document_id,to_status,actor_user_id,metadata_json,created_at) VALUES(?,?,?,?,?,?,?)")
      .bind(uid(),entityType,entityId||"finance",action,actor?.id||null,payload,at)
  ]);
}

async function summary(db, includePayroll = false) {
  const [royalties, expenses, payments, budgets, disputes] = await Promise.all([
    db.prepare("SELECT status,COUNT(*) count,COALESCE(SUM(net_amount_rial),0) amount_rial FROM fin_royalty_items GROUP BY status").all(),
    db.prepare("SELECT status,COUNT(*) count,COALESCE(SUM(amount_rial),0) amount_rial FROM fin_expenses GROUP BY status").all(),
    db.prepare("SELECT status,COUNT(*) count,COALESCE(SUM(amount_rial),0) amount_rial FROM fin_payments GROUP BY status").all(),
    db.prepare("SELECT status,COUNT(*) count,COALESCE(SUM(approved_amount_rial),0) amount_rial FROM fin_budgets GROUP BY status").all(),
    db.prepare("SELECT status,COUNT(*) count FROM fin_disputes GROUP BY status").all()
  ]);
  let payroll = null, staff = null;
  if (!includePayroll) return { royalties: royalties.results || [], expenses: expenses.results || [], payments: payments.results || [], budgets: budgets.results || [], disputes: disputes.results || [], payroll, staff };
  payroll = []; staff = { reporters: 0, employees: 0, honorary_expenses: 0 };
  try {
    const pr = await db.prepare("SELECT status,COUNT(*) count,COALESCE(SUM(net_amount_rial),0) amount_rial FROM fin_payroll_items WHERE status<>'cancelled' GROUP BY status").all();
    payroll = pr.results || [];
    const st = await db.prepare(`SELECT
      (SELECT COUNT(DISTINCT ur.user_id) FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE r.code IN ('reporter','provincial_reporter')) reporters,
      (SELECT COUNT(*) FROM fin_contributor_profiles WHERE is_employee=1 AND employee_status='active') employees,
      (SELECT COUNT(*) FROM fin_expenses WHERE expense_type LIKE 'honorary_%') honorary_expenses`).first();
    if (st) staff = { reporters: Number(st.reporters || 0), employees: Number(st.employees || 0), honorary_expenses: Number(st.honorary_expenses || 0) };
  } catch {}
  return { royalties: royalties.results || [], expenses: expenses.results || [], payments: payments.results || [], budgets: budgets.results || [], disputes: disputes.results || [], payroll, staff };
}

async function listRows(db, table, columns, status, limit) {
  const safeLimit = Math.min(100, Math.max(1, Number.isInteger(limit) ? limit : 50));
  if (status) return db.prepare(`SELECT ${columns} FROM ${table} WHERE status=? ORDER BY created_at DESC LIMIT ?`).bind(status, safeLimit).all();
  return db.prepare(`SELECT ${columns} FROM ${table} ORDER BY created_at DESC LIMIT ?`).bind(safeLimit).all();
}

export async function contributorEmployment(db, userId) {
  try {
    const profile = await db.prepare("SELECT employment_status,employment_basis FROM fin_contributor_profiles WHERE user_id=?").bind(userId).first();
    const status = profile?.employment_status === "paid" ? "paid" : "honorary";
    return { status, eligible: status === "paid", basis: profile?.employment_basis || null,
      label: status === "paid" ? "خبرنگار/کارکنان مشمول حق‌الزحمه" : "همکار افتخاری" };
  } catch {
    return { status: "honorary", eligible: false, basis: null, label: "همکار افتخاری" };
  }
}

async function createRoyaltyFromArticle(req, db, actor) {
  const body = await req.json();
  let articleId = clean(body.article_id, 100);
  const rateItemId = clean(body.rate_card_item_id, 100);
  const units = Number(body.units ?? 1);
  const publishEventId=clean(body.publish_event_id,100);
  if(!publishEventId)return json({error:"رویداد انتشار برای محاسبه حق‌التحریر لازم است."},400);
  if(!articleId){
    const event=await db.prepare("SELECT article_id FROM fin_publish_events WHERE id=? AND processing_status='needs_review'").bind(publishEventId).first();
    articleId=event?.article_id||"";
  }
  if (!articleId || (!rateItemId && !clean(body.content_code,60)) || !Number.isSafeInteger(units) || units < 1) {
    return json({ error: "رویداد انتشار، ردیف نرخ و تعداد معتبر لازم است." }, 400);
  }
  const article = await db.prepare("SELECT id,desk_id,author_id,status,published_at,title FROM articles WHERE id=?").bind(articleId).first();
  if (!article) return json({ error: "خبر پیدا نشد." }, 404);
  if(!publishEventId)return json({error:"ابتدا رویداد انتشار خبر را در صف بررسی مالی ثبت یا انتخاب کنید."},409);
  if(publishEventId){
    const event=await db.prepare("SELECT id,article_id,processing_status FROM fin_publish_events WHERE id=?").bind(publishEventId).first();
    if(!event||event.article_id!==article.id||event.processing_status!=="needs_review")return json({error:"رویداد انتشار برای این خبر وجود ندارد یا قبلاً تعیین تکلیف شده است."},409);
  }
  if (!["published","corrected"].includes(article.status) || !article.published_at || !article.author_id) {
    return json({ error: "فقط خبر منتشرشده با نویسنده متصل به حساب کاربری وارد بررسی حق‌التحریر می‌شود." }, 409);
  }
  const selfRequestEarly = article.author_id===actor.id && await permissionGranted(db,actor,"fin.self.request");
  if (!selfRequestEarly) {
    const deniedEarly = await requirePermission(db, actor, "fin.royalty.create", article.desk_id);
    if (deniedEarly) return deniedEarly;
  }
  const employment = await contributorEmployment(db, article.author_id);
  if (!employment.eligible) {
    if (publishEventId) await db.prepare("UPDATE fin_publish_events SET processing_status='processed',processed_at=? WHERE id=? AND processing_status='needs_review'").bind(nowIso(), publishEventId).run();
    await audit(db, actor, "royalty_honorary_zero", "article", article.id, { contributor_user_id: article.author_id, employment_status: employment.status, amount_toman: 0 });
    return json({ ok: true, honorary: true, amount_toman: 0, employment_status: employment.status,
      message: "همکاری این شخص افتخاری است؛ پرونده حق‌التحریر و درخواست مبلغ ساخته نمی‌شود و مبلغ صفر ثبت شد." }, 200);
  }
  const contentCode=clean(body.content_code,60);
  const rate = await db.prepare(
    `SELECT i.id,i.rate_card_version_id,i.content_type,i.billing_unit,i.selection_basis,i.amount_rial,i.min_units,i.max_units,i.multiplier_ppm,i.item_code,i.title_fa,i.max_cap_rial,
            v.effective_from,v.effective_to,v.status version_status
     FROM fin_rate_card_items i JOIN fin_rate_card_versions v ON v.id=i.rate_card_version_id
     JOIN fin_rate_cards c ON c.id=v.rate_card_id
     WHERE (i.id=? OR (?<>'' AND i.item_code=?)) AND i.is_enabled=1 AND v.status='approved' AND c.status='approved'
       AND (c.scope_type='global' OR c.scope_desk_id=?)
       AND v.effective_from<=? AND (v.effective_to IS NULL OR v.effective_to>?)`
  ).bind(rateItemId, contentCode, contentCode, article.desk_id || "", article.published_at, article.published_at).first();
  if (!rate) return json({ error: "برای این خبر، نرخ‌نامه مصوب و معتبر پیدا نشد؛ نرخ ساختگی یا پیش‌فرض اعمال نمی‌شود." }, 409);
  if(units<Number(rate.min_units||1)||(rate.max_units!==null&&rate.max_units!==undefined&&units>Number(rate.max_units)))return json({error:"تعداد واحد خارج از دامنه مصوب ردیف نرخ است."},400);
  const specialty=Number(body.specialty_multiplier??1), urgency=Number(body.urgency_multiplier??1);
  if(!(specialty>=1&&specialty<=1.2)||!(urgency>=1&&urgency<=1.2))return json({error:"ضریب تخصصی دشوار و فوریت هرکدام حداکثر ۲۰٪ است."},400);
  const baseToman=Math.round(Number(rate.amount_rial)/10), capToman=rate.max_cap_rial?Math.round(Number(rate.max_cap_rial)/10):null;
  const proposedToman=body.proposed_amount_toman==null?null:Number(body.proposed_amount_toman);
  const approvedToman=body.approved_amount_toman==null?null:Number(body.approved_amount_toman);
  for(const v of [proposedToman,approvedToman]) if(v!==null&&(!Number.isSafeInteger(v)||v<baseToman||(capToman&&v>capToman)))return json({error:"مبلغ پیشنهادی و مصوب باید در محدوده نرخ پایه تا سقف قطعی باشد."},400);
  const increaseReason=clean(body.increase_reason,800), increaseApprovedBy=clean(body.increase_approved_by,200);
  const selfRequest = article.author_id===actor.id && await permissionGranted(db,actor,"fin.self.request");
  if([proposedToman,approvedToman].some(v=>v!==null&&v>baseToman)&&!increaseReason)return json({error:"مبلغ بیشتر از نرخ پایه ثبت دلیل می‌خواهد."},400);
  if(approvedToman!==null&&approvedToman>baseToman&&!increaseApprovedBy)return json({error:"مبلغ مصوب بیشتر از نرخ پایه تأیید مقام مجاز می‌خواهد."},400);
  if(selfRequest&&approvedToman!==null)return json({error:"مبلغ مصوب را مقام مجاز تعیین می‌کند؛ شما مبلغ پیشنهادی و علت افزایش را ثبت کنید."},403);
  const approvedMultiplier=Math.round(specialty*urgency*1000000);
  const computedToman=Math.min(Math.round(baseToman*specialty*urgency),capToman||Infinity);
  const gross = (approvedToman??computedToman)*10*units;
  if(capToman&&gross>capToman*10*units)return json({error:"سقف قطعی نرخ‌نامه قابل عبور نیست."},400);
  if (!Number.isSafeInteger(gross) || gross <= 0) return json({ error: "مبلغ محاسبه‌شده خارج از محدوده امن است." }, 400);
  const ruleRows = await db.prepare("SELECT id,code,title,rule_type,value_integer,legal_basis FROM fin_deduction_rules WHERE status='approved' AND applies_to IN ('all','royalty') AND effective_from<=? AND (effective_to IS NULL OR effective_to>?) ORDER BY code")
    .bind(article.published_at,article.published_at).all();
  const deductionSnapshot = (ruleRows.results || []).map(rule => {
    const raw = rule.rule_type === "fixed_rial" ? Number(rule.value_integer) : Math.round(gross * Number(rule.value_integer) / 10000);
    return { rule_id:rule.id,code:rule.code,title:rule.title,rule_type:rule.rule_type,value_integer:Number(rule.value_integer),amount_rial:raw,legal_basis:rule.legal_basis };
  });
  const deductionsAmount = deductionSnapshot.reduce((sum,item)=>sum+item.amount_rial,0);
  if (!Number.isSafeInteger(deductionsAmount) || deductionsAmount > gross) return json({ error: "مجموع کسورات مصوب از مبلغ ناخالص بیشتر است؛ نرخ‌ها باید بازبینی شوند." }, 409);
  const netAmount = gross - deductionsAmount;
  if (!selfRequest) {
    const denied = await requirePermission(db, actor, "fin.royalty.create", article.desk_id, netAmount);
    if (denied) return denied;
  }
  const existing = await db.prepare("SELECT id,status FROM fin_royalty_items WHERE article_id=? AND contributor_user_id=? AND rate_card_item_id=?").bind(article.id, article.author_id, rate.id).first();
  if (existing) {
    if(publishEventId)await db.prepare("UPDATE fin_publish_events SET processing_status='processed',processed_at=? WHERE id=? AND processing_status='needs_review'").bind(nowIso(),publishEventId).run();
    return json({ ok: true, duplicate: true, item: existing }, 200);
  }
  const id = uid(), at = nowIso();
  const snapshot = {
    article_id: article.id, article_title: article.title, published_at: article.published_at,
    rate_card_item_id: rate.id, rate_card_version_id: Number(rate.rate_card_version_id),
    unit_rate_rial: Number(rate.amount_rial), units, multiplier_ppm: approvedMultiplier,
    gross_amount_rial: gross, base_rate_toman:baseToman, max_cap_toman:capToman, proposed_amount_toman:proposedToman, approved_amount_toman:approvedToman, increase_reason:increaseReason||null, increase_approved_by:increaseApprovedBy||null, specialty_multiplier:specialty, urgency_multiplier:urgency, extra_expenses_separate:true, deductions: deductionSnapshot, deductions_amount_rial:deductionsAmount,
    net_amount_rial:netAmount, calculated_at: at
  };
  await db.prepare(
    `INSERT INTO fin_royalty_items(
      id,article_id,contributor_user_id,desk_id,content_type,billing_unit,units,selection_basis,
      rate_card_version_id,rate_card_item_id,unit_rate_rial,multiplier_ppm,gross_amount_rial,
      deduction_snapshot_json,deductions_amount_rial,net_amount_rial,currency_input,calculation_snapshot_json,
      editorial_approved_at,published_at,status,created_by,created_at
    ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    id, article.id, article.author_id, article.desk_id, rate.content_type, rate.billing_unit, units, rate.selection_basis,
    Number(rate.rate_card_version_id), rate.id, Number(rate.amount_rial), approvedMultiplier, gross,
    JSON.stringify(deductionSnapshot), deductionsAmount, netAmount, "IRR", JSON.stringify(snapshot), article.published_at, article.published_at,
    "pending_review", actor.id, at
  ).run();
  if(publishEventId)await db.prepare("UPDATE fin_publish_events SET processing_status='processed',processed_at=? WHERE id=? AND processing_status='needs_review'").bind(at,publishEventId).run();
  await notifyFinance(db, article.author_id, "royalty_requested", "درخواست حق‌التحریر ثبت شد", article.title || "", "royalty", id);
  await audit(db, actor, "royalty_item_created", "royalty", id, { article_id: article.id, gross_amount_rial: gross, deductions_amount_rial: deductionsAmount, net_amount_rial: netAmount, rate_card_version_id: Number(rate.rate_card_version_id), base_rate_toman:baseToman, proposed_amount_toman:proposedToman, approved_amount_toman:approvedToman, increase_reason:increaseReason||null, increase_approved_by:increaseApprovedBy||null });
  return json({ ok: true, id, status: "pending_review", gross_amount_rial: gross, deductions_amount_rial: deductionsAmount, net_amount_rial: netAmount }, 201);
}

async function transitionRoyalty(db, actor, id, action) {
  const item = await db.prepare("SELECT id,status,desk_id,net_amount_rial,created_by,reviewed_by,contributor_user_id FROM fin_royalty_items WHERE id=?").bind(id).first();
  if (!item) return json({ error: "پرونده حق‌التحریر پیدا نشد." }, 404);
  const at = nowIso();
  if (action === "review") {
    const denied = await requirePermission(db, actor, "fin.doc.review", item.desk_id);
    if (denied) return denied;
    if (item.created_by === actor.id || item.contributor_user_id === actor.id) return json({ error: "سازنده پرونده یا ذی‌نفع حق‌التحریر نمی‌تواند همان پرونده را بررسی کند." }, 403);
    if (item.status !== "pending_review") return json({ error: "این پرونده در وضعیت قابل بررسی نیست." }, 409);
    const result = await db.prepare("UPDATE fin_royalty_items SET status='reviewed',reviewed_by=?,reviewed_at=? WHERE id=? AND status='pending_review'").bind(actor.id, at, id).run();
    if (!Number(result.meta?.changes || 0)) return json({ error: "وضعیت پرونده تغییر کرده است؛ فهرست را تازه کنید." }, 409);
    await notifyFinance(db, item.contributor_user_id, "royalty_reviewed", "پرونده حق‌التحریر بررسی شد", "", "royalty", id);
    await audit(db, actor, "royalty_reviewed", "royalty", id);
    return json({ ok: true, status: "reviewed" });
  }
  const denied = await requirePermission(db, actor, "fin.commitment.approve", item.desk_id, Number(item.net_amount_rial));
  if (denied) return denied;
  if (item.status !== "reviewed") return json({ error: "ابتدا پرونده باید توسط بررسی‌کننده مستقل بررسی شود." }, 409);
  if (item.created_by === actor.id || item.reviewed_by === actor.id || item.contributor_user_id === actor.id) return json({ error: "ایجادکننده، بررسی‌کننده یا ذی‌نفع پرونده نمی‌تواند همان پرونده را تأیید کند." }, 403);
  const result = await db.prepare("UPDATE fin_royalty_items SET status='approved',approved_by=?,approved_at=? WHERE id=? AND status='reviewed'").bind(actor.id, at, id).run();
  if (!Number(result.meta?.changes || 0)) return json({ error: "وضعیت پرونده تغییر کرده است؛ فهرست را تازه کنید." }, 409);
  await notifyFinance(db, item.contributor_user_id, "royalty_approved", "حق‌التحریر تأیید شد", "", "royalty", id);
  await audit(db, actor, "royalty_approved", "royalty", id, { amount_rial: Number(item.net_amount_rial) });
  return json({ ok: true, status: "approved" });
}

async function requestPayment(req, db, actor) {
  const body = await req.json();
  const sourceType = clean(body.source_document_type, 40);
  const sourceId = clean(body.source_document_id, 100);
  if (!sourceType || !sourceId) return json({ error: "نوع و شناسه سند مبدأ لازم است." }, 400);
  let source;
  if (sourceType === "royalty") source = await db.prepare("SELECT id,contributor_user_id AS payee_user_id,net_amount_rial AS amount_rial,status,desk_id FROM fin_royalty_items WHERE id=?").bind(sourceId).first();
  else if (sourceType === "expense") source = await db.prepare("SELECT id,requested_by AS payee_user_id,amount_rial,status,desk_id FROM fin_expenses WHERE id=?").bind(sourceId).first();
  else if (sourceType === "payroll") source = await db.prepare("SELECT id,user_id AS payee_user_id,net_amount_rial AS amount_rial,status,NULL AS desk_id FROM fin_payroll_items WHERE id=?").bind(sourceId).first();
  else return json({ error: "نوع سند مبدأ پشتیبانی نمی‌شود." }, 400);
  if (!source) return json({ error: "سند مبدأ پیدا نشد." }, 404);
  if (source.status !== "approved") return json({ error: "فقط سند تأییدشده می‌تواند وارد درخواست پرداخت شود." }, 409);
  const denied = await requirePermission(db, actor, "fin.payment.request", source.desk_id, Number(source.amount_rial));
  if (denied) return denied;
  const duplicate = await db.prepare("SELECT id,status FROM fin_payments WHERE source_document_type=? AND source_document_id=?").bind(sourceType, sourceId).first();
  if (duplicate) return json({ ok: true, duplicate: true, payment: duplicate });
  const id = uid(), at = nowIso();
  await db.prepare(
    "INSERT INTO fin_payments(id,payee_user_id,source_document_type,source_document_id,amount_rial,status,requested_by,currency_input,created_at) VALUES(?,?,?,?,?,'requested',?,'IRR',?)"
  ).bind(id, source.payee_user_id, sourceType, sourceId, Number(source.amount_rial), actor.id, at).run();
  await audit(db, actor, "payment_requested", "payment", id, { source_document_type: sourceType, source_document_id: sourceId, amount_rial: Number(source.amount_rial) });
  return json({ ok: true, id, status: "requested" }, 201);
}

async function paymentDesk(db, payment) {
  if (payment.source_document_type === "royalty") {
    const row = await db.prepare("SELECT desk_id FROM fin_royalty_items WHERE id=?").bind(payment.source_document_id).first();
    return row?.desk_id || null;
  }
  if (payment.source_document_type === "expense") {
    const row = await db.prepare("SELECT desk_id FROM fin_expenses WHERE id=?").bind(payment.source_document_id).first();
    return row?.desk_id || null;
  }
  return null;
}

async function hashPayload(value) {
  const bytes=new TextEncoder().encode(JSON.stringify(value));
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
}

async function createPaymentBatch(req,db,actor){
  const body=await req.json(),start=clean(body.period_start,10),end=clean(body.period_end,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||end<start)return json({error:"بازه تسویه معتبر لازم است."},400);
  const key=clean(req.headers.get("Idempotency-Key"),120);
  if(key.length<12)return json({error:"برای ساخت دسته پرداخت، کلید یکتای درخواست با حداقل ۱۲ نویسه لازم است."},400);
  const requestHash=await hashPayload({period_start:start,period_end:end});
  const now=nowIso(),lockedUntil=new Date(Date.now()+30000).toISOString();
  const existing=await db.prepare("SELECT id,request_hash,status,locked_until,response_body_json FROM fin_idempotency_keys WHERE actor_id=? AND operation_type='payment_batch.create' AND idempotency_key=?")
    .bind(actor.id,key).first();
  if(existing){
    if(existing.request_hash!==requestHash)return json({error:"این کلید یکتا قبلاً برای درخواست دیگری استفاده شده است."},409);
    if(existing.status==="completed"&&existing.response_body_json){try{return json(JSON.parse(existing.response_body_json))}catch{}}
    if(existing.status==="processing"&&existing.locked_until&&existing.locked_until>now)return json({error:"درخواست هم‌اکنون در حال پردازش است."},409);
    const lock=await db.prepare("UPDATE fin_idempotency_keys SET status='processing',locked_until=?,updated_at=? WHERE id=? AND (status<>'processing' OR locked_until IS NULL OR locked_until<=?)")
      .bind(lockedUntil,now,existing.id,now).run();
    if(!Number(lock.meta?.changes||0))return json({error:"درخواست هم‌اکنون توسط پردازش دیگری قفل شده است."},409);
  }else{
    await db.prepare("INSERT INTO fin_idempotency_keys(actor_id,operation_type,idempotency_key,request_hash,status,locked_until,created_at,updated_at) VALUES(?,'payment_batch.create',?,?,'processing',?,?,?)")
      .bind(actor.id,key,requestHash,lockedUntil,now,now).run();
  }
  const idem=await db.prepare("SELECT id FROM fin_idempotency_keys WHERE actor_id=? AND operation_type='payment_batch.create' AND idempotency_key=?").bind(actor.id,key).first();
  const royalties=await db.prepare(
    "SELECT id,contributor_user_id,desk_id,net_amount_rial FROM fin_royalty_items WHERE status='approved' AND published_at>=? AND published_at<=? ORDER BY published_at,id LIMIT 21"
  ).bind(start,end+"T23:59:59.999Z").all();
  const items=royalties.results||[];
  if(!items.length)return json({error:"در بازه انتخاب‌شده پرونده حق‌التحریر تأییدشده‌ای برای تسویه وجود ندارد."},409);
  if(items.length>20)return json({error:"هر دسته پرداخت حداکثر ۲۰ پرونده دارد؛ بازه را محدودتر کنید."},409);
  let total=0;
  for(const item of items){
    const value=Number(item.net_amount_rial);
    if(!Number.isSafeInteger(value)||value<=0)return json({error:"مبلغ خالص یکی از پرونده‌ها برای پرداخت معتبر نیست."},409);
    const denied=await requirePermission(db,actor,"fin.payment.request",item.desk_id,value);
    if(denied)return denied;
    total+=value;
    if(!Number.isSafeInteger(total))return json({error:"مجموع دسته پرداخت از محدوده امن مبلغ عبور می‌کند."},409);
  }
  const batchId=uid(),at=nowIso(),batchNo="PB-"+at.slice(0,10).replace(/-/g,"")+"-"+batchId.slice(0,8).toUpperCase();
  const response={ok:true,id:batchId,batch_no:batchNo,item_count:items.length,total_amount_rial:total,status:"under_review"};
  const statements=[
    db.prepare("INSERT INTO fin_payment_batches(id,batch_no,period_start,period_end,total_amount_rial,item_count,status,created_by,created_at) VALUES(?,?,?,?,?,?,'under_review',?,?)")
      .bind(batchId,batchNo,start,end,total,items.length,actor.id,at)
  ];
  for(const item of items){
    const paymentId=uid(),amountRial=Number(item.net_amount_rial);
    statements.push(db.prepare("INSERT INTO fin_payments(id,batch_id,payee_user_id,source_document_type,source_document_id,amount_rial,status,requested_by,currency_input,created_at) VALUES(?,?,?,'royalty',?,?,'requested',?,'IRR',?)")
      .bind(paymentId,batchId,item.contributor_user_id,item.id,amountRial,actor.id,at));
    statements.push(db.prepare("INSERT INTO fin_payment_batch_items(batch_id,payment_id,amount_rial) VALUES(?,?,?)").bind(batchId,paymentId,amountRial));
    statements.push(db.prepare("UPDATE fin_royalty_items SET status='in_batch' WHERE id=? AND status='approved'").bind(item.id));
  }
  statements.push(db.prepare("UPDATE fin_idempotency_keys SET status='completed',locked_until=NULL,response_status=201,response_body_json=?,updated_at=? WHERE id=?")
    .bind(JSON.stringify(response),at,idem.id));
  await db.batch(statements);
  await audit(db,actor,"payment_batch_created","payment_batch",batchId,{batch_no:batchNo,item_count:items.length,total_amount_rial:total,period_start:start,period_end:end});
  return json(response,201);
}

async function syncPaymentBatch(db,batchId){
  if(!batchId)return;
  const counts=await db.prepare("SELECT COUNT(*) total,SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) paid,SUM(CASE WHEN status IN ('approved','processing','paid') THEN 1 ELSE 0 END) approved FROM fin_payments WHERE batch_id=?").bind(batchId).first();
  if(!counts||!Number(counts.total))return;
  if(Number(counts.paid)===Number(counts.total))await db.prepare("UPDATE fin_payment_batches SET status='paid' WHERE id=?").bind(batchId).run();
  else if(Number(counts.paid)>0)await db.prepare("UPDATE fin_payment_batches SET status='partially_paid' WHERE id=?").bind(batchId).run();
  else if(Number(counts.approved)===Number(counts.total))await db.prepare("UPDATE fin_payment_batches SET status='approved' WHERE id=?").bind(batchId).run();
  try {
    await db.prepare(`UPDATE fin_payslips SET
      paid_amount_rial=COALESCE((SELECT SUM(p.amount_rial) FROM fin_payments p WHERE p.batch_id=fin_payslips.batch_id AND p.payee_user_id=fin_payslips.user_id AND p.status='paid'),0),
      status=CASE WHEN COALESCE((SELECT SUM(p.amount_rial) FROM fin_payments p WHERE p.batch_id=fin_payslips.batch_id AND p.payee_user_id=fin_payslips.user_id AND p.status='paid'),0)>=net_amount_rial AND net_amount_rial>0 THEN 'paid' ELSE 'issued' END
      WHERE batch_id=? AND status<>'cancelled'`).bind(batchId).run();
  } catch {}
}

async function approvePayment(db, actor, id, body) {
  const payment = await db.prepare("SELECT * FROM fin_payments WHERE id=?").bind(id).first();
  if (!payment) return json({ error: "درخواست پرداخت پیدا نشد." }, 404);
  const deskId = await paymentDesk(db, payment);
  const denied = await requirePermission(db, actor, "fin.payment.approve", deskId, Number(payment.amount_rial));
  if (denied) return denied;
  if (payment.status !== "requested") return json({ error: "درخواست در وضعیت قابل تأیید نیست." }, 409);
  let overrideBy = null, overrideReason = null;
  if (payment.requested_by === actor.id) {
    const override = await permissionGranted(db, actor, "fin.payment.override_sod", null, Number(payment.amount_rial));
    if (!override) return json({ error: "درخواست‌کننده نمی‌تواند پرداخت خود را تأیید کند." }, 403);
    overrideReason = clean(body.override_reason, 500);
    if (overrideReason.length < 12) return json({ error: "برای استثنای تفکیک وظایف، دلیل مستند حداقل ۱۲ نویسه‌ای لازم است." }, 400);
    overrideBy = actor.id;
  }
  const at = nowIso();
  const result = await db.prepare(
    "UPDATE fin_payments SET status='approved',approved_by=?,approved_at=?,sod_override_by=?,sod_override_reason=? WHERE id=? AND status='requested'"
  ).bind(actor.id, at, overrideBy, overrideReason, id).run();
  if (!Number(result.meta?.changes || 0)) return json({ error: "درخواست هم‌زمان تغییر کرده است." }, 409);
  await notifyFinance(db, payment.payee_user_id, "payment_approved", "پرداخت حق‌التحریر تأیید شد", "", "payment", id);
  await audit(db, actor, "payment_approved", "payment", id, { amount_rial: Number(payment.amount_rial), sod_override: Boolean(overrideBy), reason: overrideReason });
  await syncPaymentBatch(db,payment.batch_id);
  return json({ ok: true, status: "approved" });
}

async function recordPayment(db, actor, id, body) {
  const payment = await db.prepare("SELECT * FROM fin_payments WHERE id=?").bind(id).first();
  if (!payment) return json({ error: "درخواست پرداخت پیدا نشد." }, 404);
  const deskId = await paymentDesk(db, payment);
  const denied = await requirePermission(db, actor, "fin.payment.record_tx", deskId, Number(payment.amount_rial));
  if (denied) return denied;
  if (payment.status !== "approved") return json({ error: "فقط پرداخت تأییدشده قابل ثبت تراکنش است." }, 409);
  if (payment.requested_by === actor.id || payment.approved_by === actor.id) {
    return json({ error: "درخواست‌کننده یا تأییدکننده پرداخت نمی‌تواند تراکنش همان پرداخت را ثبت کند؛ ثبت باید توسط مقام مستقل انجام شود." }, 403);
  }
  const overrideBy = payment.sod_override_by || null;
  const overrideReason = payment.sod_override_reason || null;
  const reference = clean(body.transaction_reference, 120);
  if (!reference) return json({ error: "شماره پیگیری تراکنش لازم است." }, 400);
  const at = nowIso();
  const result = await db.prepare(
    "UPDATE fin_payments SET status='paid',recorded_by=?,recorded_at=?,transaction_reference=?,bank_reference_masked=?,sod_override_by=?,sod_override_reason=? WHERE id=? AND status='approved'"
  ).bind(actor.id, at, reference, clean(body.bank_reference_masked, 80) || null, overrideBy, overrideReason, id).run();
  if (!Number(result.meta?.changes || 0)) return json({ error: "وضعیت پرداخت هم‌زمان تغییر کرده است." }, 409);
  const paidPayment = { ...payment, status: "paid" };
  try { await recordPayrollPaymentJournal(db, actor, paidPayment); } catch {}
  try { await recordExpensePaymentJournal(db, actor, paidPayment); } catch {}
  if (payment.source_document_type === "expense") {
    await db.prepare("UPDATE fin_expenses SET status='paid' WHERE id=? AND status='approved'").bind(payment.source_document_id).run();
    try {
      await db.prepare(`UPDATE fin_payslips SET paid_amount_rial=net_amount_rial,status='paid'
        WHERE kind='expense_settlement' AND user_id=? AND snapshot_json LIKE ?`)
        .bind(payment.payee_user_id, '%"expense_id":"' + payment.source_document_id + '"%').run();
    } catch {}
  }
  await notifyFinance(db, payment.payee_user_id, "payment_paid", "تسویه مالی انجام شد", "شماره پیگیری: " + reference, "payment", id);
  await audit(db, actor, "payment_recorded", "payment", id, { amount_rial: Number(payment.amount_rial), transaction_reference: reference, sod_override: Boolean(overrideBy) });
  await syncPaymentBatch(db,payment.batch_id);
  return json({ ok: true, status: "paid" });
}

async function openDispute(req, db, actor) {
  const body = await req.json();
  const documentType = clean(body.document_type, 40);
  const documentId = clean(body.document_id, 100);
  const subject = clean(body.subject, 180);
  const description = clean(body.description, 3000);
  if (!documentType || !documentId || subject.length < 3 || description.length < 10) return json({ error: "نوع سند، شناسه، موضوع و شرح کافی لازم است." }, 400);
  let owned = null;
  if (documentType === "royalty") owned = await db.prepare("SELECT id FROM fin_royalty_items WHERE id=? AND contributor_user_id=?").bind(documentId, actor.id).first();
  if (documentType === "payment") owned = await db.prepare("SELECT id FROM fin_payments WHERE id=? AND payee_user_id=?").bind(documentId, actor.id).first();
  if (documentType === "payroll") owned = await db.prepare("SELECT id FROM fin_payroll_items WHERE id=? AND user_id=?").bind(documentId, actor.id).first();
  if (documentType === "payslip") owned = await db.prepare("SELECT id FROM fin_payslips WHERE id=? AND user_id=?").bind(documentId, actor.id).first();
  if (documentType === "expense") owned = await db.prepare("SELECT id FROM fin_expenses WHERE id=? AND requested_by=?").bind(documentId, actor.id).first();
  if (!owned) return json({ error: "فقط ذی‌نفع سند می‌تواند برای آن اعتراض ثبت کند." }, 403);
  const id = uid(), at = nowIso(), dueAt = await businessDueDate(db, tehranBusinessDate(), 5);
  if (!dueAt) return json({ error: "تقویم کاری برای تعیین مهلت اعتراض کامل نیست." }, 409);
  await db.prepare(
    "INSERT INTO fin_disputes(id,dispute_type,document_type,document_id,opened_by,subject,description,status,due_at,created_at) VALUES(?,?,?,?,?,?,?,'open',?,?)"
  ).bind(id, ["royalty","expense","payment"].includes(documentType) ? documentType : "other", documentType, documentId, actor.id, subject, description, dueAt, at).run();
  await audit(db, actor, "dispute_opened", "dispute", id, { document_type: documentType, document_id: documentId });
  return json({ ok: true, id, status: "open" }, 201);
}

async function budgetRemaining(db, budgetId) {
  const budget = await db.prepare("SELECT id,approved_amount_rial,status FROM fin_budgets WHERE id=?").bind(budgetId).first();
  if (!budget || budget.status !== "approved") return { ok:false, remaining:0, budget };
  const used = await db.prepare(
    "SELECT COALESCE((SELECT SUM(amount_rial) FROM fin_commitments WHERE budget_id=? AND status IN ('approved','settled')),0) commitments_rial, COALESCE((SELECT SUM(amount_rial) FROM fin_expenses WHERE budget_id=? AND status IN ('approved','paid')),0) expenses_rial, COALESCE((SELECT SUM(allocated_amount_rial) FROM fin_petty_cash WHERE budget_id=? AND status IN ('active','reconciliation')),0) petty_cash_rial, COALESCE((SELECT SUM(e.amount_rial) FROM fin_petty_cash_expenses e JOIN fin_petty_cash p ON p.id=e.petty_cash_id WHERE p.budget_id=? AND p.status='closed' AND e.status='accepted'),0) petty_cash_spent_rial"
  ).bind(budgetId,budgetId,budgetId,budgetId).first();
  const remaining = Number(budget.approved_amount_rial)-Number(used?.commitments_rial||0)-Number(used?.expenses_rial||0)-Number(used?.petty_cash_rial||0)-Number(used?.petty_cash_spent_rial||0);
  return { ok:remaining>=0, remaining, budget };
}

async function createBudget(req, db, actor) {
  const body=await req.json(), title=clean(body.title,180), code=clean(body.code,60);
  const fiscalYear=Number(body.fiscal_year), start=clean(body.period_start,10), end=clean(body.period_end,10);
  const approvedAmount=amountFromBody(body,"approved_amount_rial","approved_amount_toman");
  if(!title||!code||!Number.isInteger(fiscalYear)||!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||end<start||!isSafeAmount(approvedAmount)||approvedAmount<=0)
    return json({error:"عنوان، کد، سال مالی، بازه معتبر و مبلغ مصوب بر حسب تومان لازم است."},400);
  const deniedBudget=await requirePermission(db,actor,"fin.budget.manage",clean(body.desk_id,100)||null,approvedAmount);
  if(deniedBudget)return deniedBudget;
  const deskId=clean(body.desk_id,100)||null, id=uid(), at=nowIso();
  await db.prepare("INSERT INTO fin_budgets(id,code,title,fiscal_year,period_start,period_end,desk_id,approved_amount_rial,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,'draft',?,?)")
    .bind(id,code,title,fiscalYear,start,end,deskId,approvedAmount,actor.id,at).run();
  await audit(db,actor,"budget_created","budget",id,{code,approved_amount_rial:approvedAmount});
  return json({ok:true,id,status:"draft",message:"بودجه در وضعیت پیش‌نویس ثبت شد و تا تصویب مستقل قابل مصرف نیست."},201);
}

async function approveBudget(db, actor, id) {
  const budget=await db.prepare("SELECT id,code,status,created_by,approved_amount_rial FROM fin_budgets WHERE id=?").bind(id).first();
  if(!budget)return json({error:"بودجه پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.budget.manage",null,Number(budget.approved_amount_rial));
  if(denied)return denied;
  if(budget.status!=="draft")return json({error:"فقط بودجه پیش‌نویس قابل تصویب است."},409);
  if(budget.created_by===actor.id)return json({error:"ثبت‌کننده بودجه نمی‌تواند همان بودجه را تصویب کند."},403);
  const at=nowIso();
  const result=await db.prepare("UPDATE fin_budgets SET status='approved',approved_by=?,approved_at=? WHERE id=? AND status='draft'").bind(actor.id,at,id).run();
  if(!Number(result.meta?.changes||0))return json({error:"وضعیت بودجه تغییر کرده است."},409);
  await audit(db,actor,"budget_approved","budget",id,{amount_rial:Number(budget.approved_amount_rial)});
  return json({ok:true,status:"approved"});
}

async function createExpense(req, db, actor) {
  const body=await req.json(), budgetId=clean(body.budget_id,100), deskId=clean(body.desk_id,100)||null;
  const expenseType=clean(body.expense_type,80), description=clean(body.description,1200);
  const amountRial=amountFromBody(body,"amount_rial","amount_toman"), incurredOn=clean(body.incurred_on,10), receiptRef=clean(body.receipt_ref,500);
  if(!budgetId||!expenseType||description.length<5||!isSafeAmount(amountRial)||amountRial<=0||!/^\d{4}-\d{2}-\d{2}$/.test(incurredOn)||!receiptRef)
    return json({error:"بودجه مصوب، نوع و شرح هزینه، مبلغ بر حسب تومان، تاریخ و سند هزینه لازم است."},400);
  const budget=await budgetRemaining(db,budgetId);
  if(!budget.budget||budget.budget.status!=="approved")return json({error:"هزینه فقط در چارچوب بودجه مصوب قابل ثبت است."},409);
  if(amountRial>budget.remaining)return json({error:"مبلغ هزینه از اعتبار باقی‌مانده بودجه بیشتر است."},409);
  const denied=await requirePermission(db,actor,"fin.expense.create",deskId,amountRial);
  if(denied)return denied;
  const id=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_expenses(id,budget_id,desk_id,expense_type,description,amount_rial,incurred_on,receipt_ref,status,requested_by,created_at) VALUES(?,?,?,?,?,?,?,?, 'requested',?,?)")
    .bind(id,budgetId,deskId,expenseType,description,amountRial,incurredOn,receiptRef,actor.id,at).run();
  await audit(db,actor,"expense_requested","expense",id,{budget_id:budgetId,amount_rial:amountRial});
  return json({ok:true,id,status:"requested"},201);
}

async function transitionExpense(db, actor, id, action) {
  const expense=await db.prepare("SELECT * FROM fin_expenses WHERE id=?").bind(id).first();
  if(!expense)return json({error:"درخواست هزینه پیدا نشد."},404);
  const amountRial=Number(expense.amount_rial), at=nowIso();
  if(action==="review"){
    const denied=await requirePermission(db,actor,"fin.doc.review",expense.desk_id,amountRial);
    if(denied)return denied;
    if(expense.status!=="requested")return json({error:"هزینه در وضعیت قابل بررسی نیست."},409);
    if(expense.requested_by===actor.id)return json({error:"درخواست‌کننده نمی‌تواند بررسی‌کننده همان هزینه باشد."},403);
    const result=await db.prepare("UPDATE fin_expenses SET status='reviewed',reviewed_by=? WHERE id=? AND status='requested'").bind(actor.id,id).run();
    if(!Number(result.meta?.changes||0))return json({error:"وضعیت هزینه تغییر کرده است."},409);
    await audit(db,actor,"expense_reviewed","expense",id);
    return json({ok:true,status:"reviewed"});
  }
  const denied=await requirePermission(db,actor,"fin.commitment.approve",expense.desk_id,amountRial);
  if(denied)return denied;
  if(expense.status!=="reviewed")return json({error:"ابتدا هزینه باید توسط بررسی‌کننده مستقل بررسی شود."},409);
  if(expense.requested_by===actor.id||expense.reviewed_by===actor.id)return json({error:"درخواست‌کننده یا بررسی‌کننده نمی‌تواند همان هزینه را تصویب کند."},403);
  if(expense.budget_id){
    const remaining=await budgetRemaining(db,expense.budget_id);
    if(!remaining.budget||!remaining.ok||amountRial>remaining.remaining)return json({error:"اعتبار بودجه برای تصویب این هزینه کافی نیست."},409);
  }
  const result=await db.prepare("UPDATE fin_expenses SET status='approved',approved_by=?,approved_at=? WHERE id=? AND status='reviewed'").bind(actor.id,at,id).run();
  if(!Number(result.meta?.changes||0))return json({error:"وضعیت هزینه تغییر کرده است."},409);
  let journalEntryNo=null,receiptId=null;
  try { journalEntryNo=(await recordExpenseJournal(db,actor,{...expense,status:"approved"}))?.entry_no||null; } catch {}
  try { receiptId=await issueExpenseSettlementReceipt(db,actor,{...expense,status:"approved"}); } catch {}
  await notifyFinance(db,expense.requested_by,"expense_approved","هزینه مأموریت شما تأیید شد","رسید تسویه صادر شد؛ پرداخت واقعی هنوز انجام نشده است.","expense",id);
  await audit(db,actor,"expense_approved","expense",id,{amount_rial:amountRial,journal_entry_no:journalEntryNo,receipt_id:receiptId});
  return json({ok:true,status:"approved"});
}

async function createRevenue(req, db, actor) {
  const body=await req.json(), revenueType=clean(body.revenue_type,80), description=clean(body.description,1200);
  const amountRial=amountFromBody(body,"amount_rial","amount_toman"), payer=clean(body.payer_name,180)||null;
  if(!revenueType||description.length<5||!isSafeAmount(amountRial)||amountRial<=0)return json({error:"نوع، شرح و مبلغ مثبت درآمد بر حسب تومان لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.revenue.create",null,amountRial);if(denied)return denied;
  const id=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_revenues(id,revenue_type,payer_name,description,amount_rial,received_at,document_ref,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?)")
    .bind(id,revenueType,payer,description,amountRial,clean(body.received_at,40)||at,clean(body.document_ref,500)||null,"recorded",actor.id,at).run();
  await audit(db,actor,"revenue_recorded","revenue",id,{amount_rial:amountRial});
  return json({ok:true,id,status:"recorded"},201);
}

async function verifyRevenue(db, actor, id) {
  const revenue=await db.prepare("SELECT id,status,created_by,amount_rial FROM fin_revenues WHERE id=?").bind(id).first();
  if(!revenue)return json({error:"سند درآمد پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.doc.review",null,Number(revenue.amount_rial));if(denied)return denied;
  if(revenue.status!=="recorded"||revenue.created_by===actor.id)return json({error:"درآمد باید توسط فردی مستقل از ثبت‌کننده بررسی شود."},409);
  const result=await db.prepare("UPDATE fin_revenues SET status='verified',verified_by=? WHERE id=? AND status='recorded'").bind(actor.id,id).run();
  if(!Number(result.meta?.changes||0))return json({error:"وضعیت درآمد تغییر کرده است."},409);
  await audit(db,actor,"revenue_verified","revenue",id);
  return json({ok:true,status:"verified"});
}

async function createPettyCash(req,db,actor){
  const body=await req.json(),custodian=clean(body.custodian_user_id,100),budgetId=clean(body.budget_id,100),allocated=amountFromBody(body,"allocated_amount_rial","allocated_amount_toman");
  if(!custodian||!budgetId||!isSafeAmount(allocated)||allocated<=0)return json({error:"متصدی تنخواه، بودجه و مبلغ مثبت لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.petty_cash.manage",null,allocated);if(denied)return denied;
  if(custodian===actor.id)return json({error:"تخصیص‌دهنده نمی‌تواند متصدی و تأییدکننده تنخواه خود باشد."},403);
  const user=await db.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(custodian).first();
  if(!user)return json({error:"متصدی فعال پیدا نشد."},404);
  const budget=await budgetRemaining(db,budgetId);
  if(!budget.budget||budget.budget.status!=="approved"||allocated>budget.remaining)return json({error:"بودجه مصوب یا اعتبار کافی برای تخصیص تنخواه وجود ندارد."},409);
  const id=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_petty_cash(id,custodian_user_id,budget_id,allocated_amount_rial,balance_amount_rial,status,approved_by,approved_at,created_at) VALUES(?,?,?,?,?,'active',?,?,?)")
    .bind(id,custodian,budgetId,allocated,allocated,actor.id,at,at).run();
  await audit(db,actor,"petty_cash_allocated","petty_cash",id,{custodian_user_id:custodian,budget_id:budgetId,amount_rial:allocated});
  return json({ok:true,id,status:"active",balance_amount_rial:allocated},201);
}

async function submitPettyCashExpense(req,db,actor){
  const body=await req.json(),cashId=clean(body.petty_cash_id,100),description=clean(body.description,1200),amountRial=amountFromBody(body,"amount_rial","amount_toman");
  const spentOn=clean(body.spent_on,10),receipt=clean(body.receipt_ref,500);
  if(!cashId||description.length<5||!isSafeAmount(amountRial)||amountRial<=0||!/^\d{4}-\d{2}-\d{2}$/.test(spentOn)||!receipt)return json({error:"تنخواه، شرح، مبلغ، تاریخ و رسید معتبر لازم است."},400);
  const cash=await db.prepare("SELECT id,custodian_user_id,balance_amount_rial,status FROM fin_petty_cash WHERE id=?").bind(cashId).first();
  if(!cash)return json({error:"پرونده تنخواه پیدا نشد."},404);
  if(cash.custodian_user_id!==actor.id)return json({error:"فقط متصدی تنخواه می‌تواند هزینه آن را ثبت کند."},403);
  if(cash.status!=="active"||amountRial>Number(cash.balance_amount_rial))return json({error:"تنخواه فعال یا موجودی کافی نیست."},409);
  const id=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_petty_cash_expenses(id,petty_cash_id,description,amount_rial,spent_on,receipt_ref,status,submitted_by,created_at) VALUES(?,?,?,?,?,?,'submitted',?,?)")
    .bind(id,cashId,description,amountRial,spentOn,receipt,actor.id,at).run();
  await audit(db,actor,"petty_cash_expense_submitted","petty_cash_expense",id,{petty_cash_id:cashId,amount_rial:amountRial});
  return json({ok:true,id,status:"submitted"},201);
}

async function reviewPettyCashExpense(db,actor,id,body){
  const item=await db.prepare("SELECT e.*,p.custodian_user_id,p.status cash_status FROM fin_petty_cash_expenses e JOIN fin_petty_cash p ON p.id=e.petty_cash_id WHERE e.id=?").bind(id).first();
  if(!item)return json({error:"هزینه تنخواه پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.petty_cash.manage",null,Number(item.amount_rial));if(denied)return denied;
  if(item.status!=="submitted"||item.submitted_by===actor.id)return json({error:"هزینه باید توسط فردی مستقل از ثبت‌کننده بررسی شود."},409);
  const decision=body.decision==="accepted"?"accepted":"rejected";
  if(decision==="accepted"&&item.cash_status!=="active")return json({error:"تنخواه فعال نیست."},409);
  const result=await db.prepare("UPDATE fin_petty_cash_expenses SET status=?,reviewed_by=? WHERE id=? AND status='submitted'").bind(decision,actor.id,id).run();
  if(!Number(result.meta?.changes||0))return json({error:"وضعیت هزینه تنخواه تغییر کرده است."},409);
  await audit(db,actor,"petty_cash_expense_"+decision,"petty_cash_expense",id,{amount_rial:Number(item.amount_rial)});
  return json({ok:true,status:decision});
}

async function recordPettyCashReturn(req,db,actor,id){
  const body=await req.json(),amountRial=amountFromBody(body,"amount_rial","amount_toman"),receipt=clean(body.receipt_ref,500);
  if(!isSafeAmount(amountRial)||amountRial<=0||!receipt)return json({error:"مبلغ برگشت وجه و رسید معتبر لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.petty_cash.manage",null,amountRial);if(denied)return denied;
  const cash=await db.prepare("SELECT id,status,balance_amount_rial FROM fin_petty_cash WHERE id=?").bind(id).first();
  if(!cash)return json({error:"تنخواه پیدا نشد."},404);
  if(cash.status!=="reconciliation"||amountRial>Number(cash.balance_amount_rial))return json({error:"تنخواه در مرحله تسویه نیست یا مبلغ از مانده بیشتر است."},409);
  const returnId=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_petty_cash_returns(id,petty_cash_id,amount_rial,receipt_ref,returned_at,recorded_by,created_at) VALUES(?,?,?,?,?,?,?)")
    .bind(returnId,id,amountRial,receipt,at,actor.id,at).run();
  await audit(db,actor,"petty_cash_return_recorded","petty_cash_return",returnId,{petty_cash_id:id,amount_rial:amountRial});
  return json({ok:true,id:returnId,amount_rial:amountRial});
}

async function reconcilePettyCash(db,actor,id,action){
  const cash=await db.prepare("SELECT id,status,balance_amount_rial,custodian_user_id FROM fin_petty_cash WHERE id=?").bind(id).first();
  if(!cash)return json({error:"تنخواه پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.petty_cash.manage");if(denied)return denied;
  if(action==="reconcile"){
    if(cash.status!=="active")return json({error:"فقط تنخواه فعال وارد مرحله تسویه می‌شود."},409);
    const pending=await db.prepare("SELECT COUNT(*) count FROM fin_petty_cash_expenses WHERE petty_cash_id=? AND status='submitted'").bind(id).first();
    if(Number(pending?.count||0)>0)return json({error:"ابتدا همه هزینه‌های در انتظار بررسی را تعیین تکلیف کنید."},409);
    await db.prepare("UPDATE fin_petty_cash SET status='reconciliation' WHERE id=? AND status='active'").bind(id).run();
    await audit(db,actor,"petty_cash_reconciliation_started","petty_cash",id);
    return json({ok:true,status:"reconciliation"});
  }
  if(cash.status!=="reconciliation"||Number(cash.balance_amount_rial)!==0)return json({error:"بستن تنخواه مستلزم ورود به تسویه و صفر شدن مانده است."},409);
  await db.prepare("UPDATE fin_petty_cash SET status='closed' WHERE id=? AND status='reconciliation' AND balance_amount_rial=0").bind(id).run();
  await audit(db,actor,"petty_cash_closed","petty_cash",id);
  return json({ok:true,status:"closed"});
}

async function createContract(req, db, actor) {
  const body=await req.json(), contractNo=clean(body.contract_no,80), title=clean(body.title,180);
  const counterparty=clean(body.counterparty_name,180), subject=clean(body.subject,1200), documentRef=clean(body.document_ref,500);
  const amountRial=amountFromBody(body,"amount_rial","amount_toman"), startsOn=clean(body.starts_on,10), endsOn=clean(body.ends_on,10)||null;
  if(!contractNo||!title||!counterparty||!subject||!documentRef||!isSafeAmount(amountRial)||amountRial<=0||!/^\d{4}-\d{2}-\d{2}$/.test(startsOn)||(endsOn&&endsOn<startsOn))
    return json({error:"شماره و عنوان قرارداد، طرف قرارداد، موضوع، مبلغ بر حسب تومان، تاریخ و مستند قرارداد لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.contracts.manage",null,amountRial);if(denied)return denied;
  const id=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_contracts(id,contract_no,title,counterparty_user_id,counterparty_name,subject,amount_rial,starts_on,ends_on,document_ref,status,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,'draft',?,?)")
    .bind(id,contractNo,title,clean(body.counterparty_user_id,100)||null,counterparty,subject,amountRial,startsOn,endsOn,documentRef,actor.id,at).run();
  await audit(db,actor,"contract_created","contract",id,{amount_rial:amountRial});
  return json({ok:true,id,status:"draft"},201);
}

async function approveContract(db, actor, id) {
  const contract=await db.prepare("SELECT id,status,created_by,amount_rial FROM fin_contracts WHERE id=?").bind(id).first();
  if(!contract)return json({error:"قرارداد پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.contracts.manage",null,Number(contract.amount_rial));if(denied)return denied;
  if(contract.status!=="draft"||contract.created_by===actor.id)return json({error:"قرارداد باید توسط مقام مستقل از ثبت‌کننده تصویب شود."},409);
  const at=nowIso();
  const result=await db.prepare("UPDATE fin_contracts SET status='approved',approved_by=?,approved_at=? WHERE id=? AND status='draft'").bind(actor.id,at,id).run();
  if(!Number(result.meta?.changes||0))return json({error:"وضعیت قرارداد تغییر کرده است."},409);
  await audit(db,actor,"contract_approved","contract",id);
  return json({ok:true,status:"approved"});
}

async function createCommitment(req, db, actor) {
  const body=await req.json(), budgetId=clean(body.budget_id,100), docType=clean(body.document_type,60), docId=clean(body.document_id,100);
  const amountRial=amountFromBody(body,"amount_rial","amount_toman"), reason=clean(body.reason,1200), deskId=clean(body.desk_id,100)||null;
  if(!budgetId||!docType||!docId||!reason||!isSafeAmount(amountRial)||amountRial<=0)return json({error:"بودجه، نوع و شناسه سند، مبلغ بر حسب تومان و دلیل تعهد لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.commitment.request",deskId,amountRial);if(denied)return denied;
  const contractId=clean(body.contract_id,100)||null;
  if(contractId){
    const contract=await db.prepare("SELECT id,status FROM fin_contracts WHERE id=?").bind(contractId).first();
    if(!contract||!["approved","active"].includes(contract.status))return json({error:"تعهد فقط به قرارداد مصوب یا فعال متصل می‌شود."},409);
  }
  const budget=await budgetRemaining(db,budgetId);
  if(!budget.budget||budget.budget.status!=="approved"||amountRial>budget.remaining)return json({error:"بودجه مصوب یا اعتبار کافی برای این تعهد وجود ندارد."},409);
  const id=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_commitments(id,budget_id,contract_id,desk_id,document_type,document_id,amount_rial,status,requested_by,reason,created_at) VALUES(?,?,?,?,?,?,?,'requested',?,?,?)")
    .bind(id,budgetId,contractId,deskId,docType,docId,amountRial,actor.id,reason,at).run();
  await audit(db,actor,"commitment_requested","commitment",id,{budget_id:budgetId,amount_rial:amountRial});
  return json({ok:true,id,status:"requested"},201);
}

async function releaseCommitment(req,db,actor,id){
  const item=await db.prepare("SELECT * FROM fin_commitments WHERE id=?").bind(id).first();
  if(!item)return json({error:"تعهد پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.commitment.approve",item.desk_id,Number(item.amount_rial));if(denied)return denied;
  if(item.status!=="approved")return json({error:"فقط تعهد مصوب و تسویه‌نشده قابل آزادسازی است."},409);
  if(item.requested_by===actor.id)return json({error:"درخواست‌کننده تعهد نمی‌تواند آن را آزاد کند."},403);
  const body=await req.json(),reason=clean(body.reason,1200);
  if(reason.length<8)return json({error:"دلیل مستند آزادسازی تعهد لازم است."},400);
  const result=await db.prepare("UPDATE fin_commitments SET status='released' WHERE id=? AND status='approved'").bind(id).run();
  if(!Number(result.meta?.changes||0))return json({error:"وضعیت تعهد تغییر کرده است."},409);
  await audit(db,actor,"commitment_released","commitment",id,{amount_rial:Number(item.amount_rial),reason});
  return json({ok:true,status:"released"});
}

async function approveCommitment(db, actor, id) {
  const item=await db.prepare("SELECT * FROM fin_commitments WHERE id=?").bind(id).first();
  if(!item)return json({error:"تعهد پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.commitment.approve",item.desk_id,Number(item.amount_rial));if(denied)return denied;
  if(item.status!=="requested"||item.requested_by===actor.id)return json({error:"درخواست تعهد باید توسط مقام مستقل تصویب شود."},409);
  const remaining=await budgetRemaining(db,item.budget_id);
  if(!remaining.budget||!remaining.ok||Number(item.amount_rial)>remaining.remaining)return json({error:"اعتبار بودجه برای تصویب این تعهد کافی نیست."},409);
  const at=nowIso();
  const result=await db.prepare("UPDATE fin_commitments SET status='approved',approved_by=?,approved_at=? WHERE id=? AND status='requested'").bind(actor.id,at,id).run();
  if(!Number(result.meta?.changes||0))return json({error:"وضعیت تعهد تغییر کرده است."},409);
  await audit(db,actor,"commitment_approved","commitment",id,{amount_rial:Number(item.amount_rial)});
  return json({ok:true,status:"approved"});
}

function tehranBusinessDate(){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
  const get=type=>parts.find(p=>p.type===type)?.value||"";
  return get("year")+"-"+get("month")+"-"+get("day");
}

async function businessDueDate(db, startDate, businessDays) {
  const setting=await db.prepare("SELECT setting_value FROM fin_system_settings WHERE setting_key='non_working_weekdays'").first();
  let weekdays=[5];
  if(setting?.setting_value){try{const parsed=JSON.parse(setting.setting_value);if(Array.isArray(parsed)&&parsed.every(x=>Number.isInteger(x)&&x>=0&&x<=6))weekdays=parsed}catch{}}
  const holidays=await db.prepare("SELECT holiday_date FROM fin_holiday_calendar WHERE is_working_day=0 AND holiday_date>=?").bind(startDate).all();
  const holidaySet=new Set((holidays.results||[]).map(x=>x.holiday_date));
  const workingOverrides=await db.prepare("SELECT holiday_date FROM fin_holiday_calendar WHERE is_working_day=1 AND holiday_date>=?").bind(startDate).all();
  const overrideSet=new Set((workingOverrides.results||[]).map(x=>x.holiday_date));
  const d=new Date(startDate+"T12:00:00Z");let added=0,guard=0;
  while(added<businessDays&&guard<60){d.setUTCDate(d.getUTCDate()+1);guard++;const day=d.toISOString().slice(0,10);const weekday=d.getUTCDay();if(overrideSet.has(day)||( !weekdays.includes(weekday)&&!holidaySet.has(day)))added++}
  return added===businessDays?d.toISOString().slice(0,10):null;
}

async function extendDispute(db, actor, id, body) {
  const dispute=await db.prepare("SELECT id,status,due_at,extended_due_at FROM fin_disputes WHERE id=?").bind(id).first();
  if(!dispute)return json({error:"اعتراض پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.dispute.manage");if(denied)return denied;
  if(!["open","assigned","investigating"].includes(dispute.status)||dispute.extended_due_at)return json({error:"این اعتراض در وضعیت قابل تمدید نیست یا قبلاً تمدید شده است."},409);
  const reason=clean(body.extension_reason,800),days=Number(body.business_days||5);
  if(reason.length<8||!Number.isInteger(days)||days<1||days>20)return json({error:"دلیل تمدید و تعداد روز کاری بین ۱ تا ۲۰ لازم است."},400);
  const newDue=await businessDueDate(db,dispute.due_at||tehranBusinessDate(),days);
  if(!newDue)return json({error:"تقویم کاری برای محاسبه مهلت کامل نیست."},409);
  await db.prepare("UPDATE fin_disputes SET status='extended',extended_due_at=?,extension_reason=? WHERE id=?").bind(newDue,reason,id).run();
  await audit(db,actor,"dispute_extended","dispute",id,{extended_due_at:newDue,business_days:days,reason});
  return json({ok:true,status:"extended",extended_due_at:newDue});
}

async function resolveDispute(db, actor, id, body) {
  const denied=await requirePermission(db,actor,"fin.dispute.manage");if(denied)return denied;
  const note=clean(body.resolution_note,3000);
  if(note.length<8)return json({error:"شرح مستند تعیین تکلیف اعتراض لازم است."},400);
  const at=nowIso();
  const result=await db.prepare("UPDATE fin_disputes SET status='resolved',resolution_note=?,resolved_by=?,resolved_at=? WHERE id=? AND status IN ('open','assigned','investigating','extended')").bind(note,actor.id,at,id).run();
  if(!Number(result.meta?.changes||0))return json({error:"اعتراض پیدا نشد یا قبلاً تعیین تکلیف شده است."},409);
  const disputeRow=await db.prepare("SELECT opened_by FROM fin_disputes WHERE id=?").bind(id).first();
  await notifyFinance(db,disputeRow?.opened_by,"dispute_resolved","اعتراض مالی تعیین تکلیف شد",note,"dispute",id);
  await audit(db,actor,"dispute_resolved","dispute",id,{resolution_note:note});
  return json({ok:true,status:"resolved"});
}

async function saveHoliday(req, db, actor) {
  const body=await req.json(), date=clean(body.holiday_date,10), title=clean(body.title,180);
  const isWorking=body.is_working_day===true||body.is_working_day===1?1:0;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!title)return json({error:"تاریخ و عنوان معتبر لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.calendar.manage");if(denied)return denied;
  await db.prepare("INSERT INTO fin_holiday_calendar(holiday_date,title,is_working_day,source_ref,updated_by,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(holiday_date) DO UPDATE SET title=excluded.title,is_working_day=excluded.is_working_day,source_ref=excluded.source_ref,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
    .bind(date,title,isWorking,clean(body.source_ref,500)||null,actor.id,nowIso()).run();
  await audit(db,actor,"calendar_holiday_saved","calendar",date,{title,is_working_day:isWorking});
  return json({ok:true,holiday_date:date,is_working_day:isWorking});
}

async function saveWorkweek(req, db, actor) {
  const body=await req.json(), days=body.non_working_weekdays;
  if(!Array.isArray(days)||!days.length||days.length>6||!days.every(x=>Number.isInteger(x)&&x>=0&&x<=6)||new Set(days).size!==days.length)
    return json({error:"روزهای تعطیل هفتگی باید آرایه‌ای یکتا از اعداد ۰ تا ۶ باشد."},400);
  const denied=await requirePermission(db,actor,"fin.calendar.manage");if(denied)return denied;
  await db.prepare("INSERT INTO fin_system_settings(setting_key,setting_value,description,updated_by,updated_at) VALUES('non_working_weekdays',?,'روزهای تعطیل هفتگی بر اساس شماره روز UTC',?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
    .bind(JSON.stringify(days),actor.id,nowIso()).run();
  await audit(db,actor,"calendar_workweek_saved","calendar","non_working_weekdays",{days});
  return json({ok:true,non_working_weekdays:days});
}

async function assignDispute(db, actor, id, body) {
  const assignedTo=clean(body.assigned_to,100);
  if(!assignedTo)return json({error:"شناسه مسئول رسیدگی لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.dispute.manage");if(denied)return denied;
  const user=await db.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(assignedTo).first();
  if(!user)return json({error:"کاربر فعال برای ارجاع پیدا نشد."},404);
  const result=await db.prepare("UPDATE fin_disputes SET assigned_to=?,status='assigned' WHERE id=? AND status IN ('open','assigned')").bind(assignedTo,id).run();
  if(!Number(result.meta?.changes||0))return json({error:"اعتراض پیدا نشد یا در وضعیت قابل ارجاع نیست."},409);
  await audit(db,actor,"dispute_assigned","dispute",id,{assigned_to:assignedTo});
  return json({ok:true,status:"assigned",assigned_to:assignedTo});
}

async function saveContributorProfile(req,db,actor){
  const body=await req.json(),bankName=clean(body.bank_name,100),last4=clean(body.bank_account_last4,4);
  if(last4&&!/^\d{4}$/.test(last4))return json({error:"فقط چهار رقم پایانی حساب بانکی قابل ثبت است."},400);
  const at=nowIso();
  await db.prepare("INSERT INTO fin_contributor_profiles(user_id,bank_name,bank_account_last4,status,updated_by,updated_at) VALUES(?,?,?,'active',?,?) ON CONFLICT(user_id) DO UPDATE SET bank_name=excluded.bank_name,bank_account_last4=excluded.bank_account_last4,updated_by=excluded.updated_by,updated_at=excluded.updated_at,bank_account_secret_ref=NULL,bank_account_verified_at=NULL,bank_account_verified_by=NULL")
    .bind(actor.id,bankName||null,last4||null,actor.id,at).run();
  await audit(db,actor,"contributor_bank_profile_submitted","contributor_profile",actor.id,{bank_name:bankName||null,bank_account_last4:last4||null});
  return json({ok:true,bank_details_masked:true,verification_required:true});
}

async function verifyContributorBank(db,actor,userId,body){
  const profile=await db.prepare("SELECT user_id,bank_name,bank_account_last4 FROM fin_contributor_profiles WHERE user_id=?").bind(userId).first();
  if(!profile||!profile.bank_name||!profile.bank_account_last4)return json({error:"اطلاعات بانکی ناقص است."},404);
  const denied=await requirePermission(db,actor,"fin.doc.review");if(denied)return denied;
  if(actor.id===userId)return json({error:"تأیید اطلاعات بانکی توسط خود صاحب حساب مجاز نیست."},403);
  const secretRef=clean(body.bank_account_secret_ref,160);
  if(!/^vault:[A-Za-z0-9._:/-]{8,140}$/.test(secretRef))return json({error:"ارجاع امن حساب باید شناسه خزانه امن باشد؛ شماره حساب خام را وارد نکنید."},400);
  const at=nowIso();
  await db.prepare("UPDATE fin_contributor_profiles SET bank_account_secret_ref=?,bank_account_verified_at=?,bank_account_verified_by=?,updated_by=?,updated_at=? WHERE user_id=?")
    .bind(secretRef,at,actor.id,actor.id,at,userId).run();
  await audit(db,actor,"contributor_bank_profile_verified","contributor_profile",userId,{bank_account_last4:profile.bank_account_last4,secret_reference_stored:true});
  return json({ok:true,verified:true,bank_account_last4:profile.bank_account_last4});
}

async function createDocumentRevision(req,db,actor){
  const body=await req.json(),type=clean(body.document_type,60),documentId=clean(body.document_id,100),reason=clean(body.reason,1200);
  const previous=body.previous_snapshot_json,revised=body.revised_snapshot_json;
  if(!type||!documentId||reason.length<8||!previous||!revised)return json({error:"نوع و شناسه سند، دلیل و هر دو نسخه سند لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.doc.revise");if(denied)return denied;
  let previousJson,revisedJson;
  try{previousJson=typeof previous==="string"?previous:JSON.stringify(previous);revisedJson=typeof revised==="string"?revised:JSON.stringify(revised);JSON.parse(previousJson);JSON.parse(revisedJson)}catch{return json({error:"نسخه‌های سند باید قالب داده معتبر داشته باشند."},400)}
  if(previousJson.length>100000||revisedJson.length>100000)return json({error:"حجم نسخه سند از حد مجاز بیشتر است."},413);
  const max=await db.prepare("SELECT COALESCE(MAX(revision_no),0) revision_no FROM fin_document_revisions WHERE document_type=? AND document_id=?").bind(type,documentId).first();
  const revisionNo=Number(max?.revision_no||0)+1,id=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_document_revisions(id,document_type,document_id,revision_no,previous_snapshot_json,revised_snapshot_json,reason,revised_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
    .bind(id,type,documentId,revisionNo,previousJson,revisedJson,reason,actor.id,at).run();
  await audit(db,actor,"document_revision_created",type,id,{document_id:documentId,revision_no:revisionNo,reason});
  return json({ok:true,id,revision_no:revisionNo,original_document_unchanged:true},201);
}

async function createRateCard(req,db,actor){
  const body=await req.json(),code=clean(body.code,60),title=clean(body.title,180);
  const scopeType=body.scope_type==="desk"?"desk":"global",scopeDesk=scopeType==="desk"?clean(body.scope_desk_id,100):null;
  if(!code||!title||(scopeType==="desk"&&!scopeDesk))return json({error:"کد، عنوان و دامنه معتبر نرخ‌نامه لازم است."},400);
  const denied=await requirePermission(db,actor,"fin.rates.manage",scopeDesk);if(denied)return denied;
  const id=uid(),at=nowIso();
  await db.prepare("INSERT INTO fin_rate_cards(id,code,title,scope_type,scope_desk_id,status,created_by,created_at) VALUES(?,?,?,?,?,'draft',?,?)")
    .bind(id,code,title,scopeType,scopeDesk,actor.id,at).run();
  await audit(db,actor,"rate_card_created","rate_card",id,{code,scope_type:scopeType,scope_desk_id:scopeDesk});
  return json({ok:true,id,status:"draft"},201);
}

async function createRateVersion(req,db,actor,cardId){
  const body=await req.json(),effectiveFrom=clean(body.effective_from,10),effectiveTo=clean(body.effective_to,10)||null;
  const card=await db.prepare("SELECT id,scope_desk_id,status FROM fin_rate_cards WHERE id=?").bind(cardId).first();
  if(!card)return json({error:"نرخ‌نامه پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.rates.manage",card.scope_desk_id);if(denied)return denied;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)||(effectiveTo&&effectiveTo<=effectiveFrom))return json({error:"بازه اعتبار نسخه نرخ‌نامه معتبر نیست."},400);
  const max=await db.prepare("SELECT COALESCE(MAX(version_no),0) version_no FROM fin_rate_card_versions WHERE rate_card_id=?").bind(cardId).first();
  const versionNo=Number(max?.version_no||0)+1,at=nowIso();
  await db.prepare("INSERT INTO fin_rate_card_versions(rate_card_id,version_no,effective_from,effective_to,status,notes,created_by,created_at) VALUES(?,?,?,?,'draft',?,?,?)")
    .bind(cardId,versionNo,effectiveFrom,effectiveTo,clean(body.notes,1200),actor.id,at).run();
  const created=await db.prepare("SELECT id FROM fin_rate_card_versions WHERE rate_card_id=? AND version_no=?").bind(cardId,versionNo).first();
  const id=Number(created?.id);
  if(!Number.isSafeInteger(id)||id<=0)return json({error:"شناسه نسخه نرخ‌نامه ایجاد نشد."},500);
  await audit(db,actor,"rate_version_created","rate_version",String(id),{rate_card_id:cardId,version_no:versionNo});
  return json({ok:true,id,version_no:versionNo,status:"draft"},201);
}

async function createRateItem(req,db,actor,versionId){
  const body=await req.json(),contentType=clean(body.content_type,80),unit=clean(body.billing_unit,60),basis=clean(body.selection_basis,80);
  const amountRial=amountFromBody(body,"amount_rial","amount_toman"),multiplierPpm=Number(body.multiplier_ppm||1000000),minUnits=Number(body.min_units||1),maxUnits=body.max_units===""||body.max_units==null?null:Number(body.max_units);
  const version=await db.prepare("SELECT v.id,v.status,c.scope_desk_id FROM fin_rate_card_versions v JOIN fin_rate_cards c ON c.id=v.rate_card_id WHERE v.id=?").bind(versionId).first();
  if(!version)return json({error:"نسخه نرخ‌نامه پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.rates.manage",version.scope_desk_id,amountRial);if(denied)return denied;
  if(version.status!=="draft")return json({error:"فقط نسخه پیش‌نویس قابل ویرایش است."},409);
  if(contentType!=="news"||!unit||!basis||!isSafeAmount(amountRial)||amountRial<=0||!Number.isSafeInteger(multiplierPpm)||multiplierPpm<=0||!Number.isInteger(minUnits)||minUnits<1||(maxUnits!==null&&(!Number.isInteger(maxUnits)||maxUnits<minUnits)))return json({error:"نوع محتوا، واحد، مبنا و نرخ مثبت معتبر لازم است."},400);
  const id=uid();
  await db.prepare("INSERT INTO fin_rate_card_items(id,rate_card_version_id,content_type,billing_unit,selection_basis,amount_rial,multiplier_ppm,min_units,max_units,multiplier_basis,is_enabled) VALUES(?,?,?,?,?,?,?,?,?,?,0)")
    .bind(id,Number(versionId),contentType,unit,basis,amountRial,multiplierPpm,minUnits,maxUnits,clean(body.multiplier_basis,80)||"none").run();
  await audit(db,actor,"rate_item_created","rate_item",id,{rate_card_version_id:Number(versionId),amount_rial:amountRial});
  return json({ok:true,id,is_enabled:false},201);
}

async function approveRateVersion(db,actor,versionId,body){
  const version=await db.prepare("SELECT v.*,c.scope_desk_id,c.id card_id FROM fin_rate_card_versions v JOIN fin_rate_cards c ON c.id=v.rate_card_id WHERE v.id=?").bind(versionId).first();
  if(!version)return json({error:"نسخه نرخ‌نامه پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.rates.manage",version.scope_desk_id);if(denied)return denied;
  if(version.status!=="draft")return json({error:"فقط نسخه پیش‌نویس قابل تصویب است."},409);
  if(version.created_by===actor.id)return json({error:"ایجادکننده نسخه نرخ‌نامه نمی‌تواند همان نسخه را تصویب کند."},403);
  const documentRef=clean(body.approved_document_ref,500);
  if(!documentRef)return json({error:"شماره یا نشانی سند تصویب نرخ‌نامه لازم است."},400);
  const items=await db.prepare("SELECT COUNT(*) count FROM fin_rate_card_items WHERE rate_card_version_id=? AND amount_rial>0").bind(Number(versionId)).first();
  if(Number(items?.count||0)===0)return json({error:"نسخه نرخ‌نامه بدون ردیف نرخ قابل تصویب نیست."},409);
  const overlap=await db.prepare("SELECT COUNT(*) count FROM fin_rate_card_versions WHERE rate_card_id=? AND id<>? AND status='approved' AND (? IS NULL OR effective_from<?) AND (effective_to IS NULL OR effective_to>?)")
    .bind(version.rate_card_id,Number(versionId),version.effective_to,version.effective_to,version.effective_from).first();
  if(Number(overlap?.count||0)>0)return json({error:"بازه اعتبار با نسخه مصوب دیگری هم‌پوشانی دارد."},409);
  const at=nowIso();
  await db.batch([
    db.prepare("UPDATE fin_rate_card_items SET is_enabled=1 WHERE rate_card_version_id=?").bind(Number(versionId)),
    db.prepare("UPDATE fin_rate_card_versions SET status='approved',approved_by=?,approved_at=?,approved_document_ref=? WHERE id=? AND status='draft'").bind(actor.id,at,documentRef,Number(versionId)),
    db.prepare("UPDATE fin_rate_cards SET status='approved',approved_by=?,approved_at=? WHERE id=?").bind(actor.id,at,version.rate_card_id)
  ]);
  await audit(db,actor,"rate_version_approved","rate_version",String(versionId),{rate_card_id:version.rate_card_id,approved_document_ref:documentRef});
  return json({ok:true,status:"approved",version_id:Number(versionId)});
}

async function createDeductionRule(req,db,actor){
  const body=await req.json(),code=clean(body.code,80),title=clean(body.title,180),type=clean(body.rule_type,30);
  const value=Number(body.value_integer),from=clean(body.effective_from,10),to=clean(body.effective_to,10)||null,legal=clean(body.legal_basis,800);
  if(!code||!title||!["fixed_rial","percentage"].includes(type)||!Number.isSafeInteger(value)||value<0||(type==="percentage"&&value>10000)||!/^\d{4}-\d{2}-\d{2}$/.test(from)||(to&&to<=from)||legal.length<5)
    return json({error:"مشخصات قاعده کسور معتبر نیست؛ درصد بر مبنای واحد پایه ۱۰۰۰۰ ثبت می‌شود."},400);
  const denied=await requirePermission(db,actor,"fin.rates.manage");if(denied)return denied;
  const id=uid(),at=nowIso();
  const appliesTo=["all","royalty","payroll"].includes(body.applies_to)?body.applies_to:"all";
  await db.prepare("INSERT INTO fin_deduction_rules(id,code,title,rule_type,value_integer,effective_from,effective_to,legal_basis,status,created_by,created_at,applies_to) VALUES(?,?,?,?,?,?,?,?,'draft',?,?,?)")
    .bind(id,code,title,type,value,from,to,legal,actor.id,at,appliesTo).run();
  await audit(db,actor,"deduction_rule_created","deduction_rule",id,{code,rule_type:type,value_integer:value});
  return json({ok:true,id,status:"draft"},201);
}

async function approveDeductionRule(db,actor,id,body){
  const rule=await db.prepare("SELECT id,status,created_by,code FROM fin_deduction_rules WHERE id=?").bind(id).first();
  if(!rule)return json({error:"قاعده کسور پیدا نشد."},404);
  const denied=await requirePermission(db,actor,"fin.rates.manage");if(denied)return denied;
  if(rule.status!=="draft"||rule.created_by===actor.id)return json({error:"قاعده کسور باید توسط فرد مستقل از ثبت‌کننده تصویب شود."},409);
  if(!clean(body.legal_approval_ref,500))return json({error:"مستند تصویب قاعده کسور لازم است."},400);
  const at=nowIso();
  const result=await db.prepare("UPDATE fin_deduction_rules SET status='approved',approved_by=?,approved_at=?,legal_basis=legal_basis||char(10)||? WHERE id=? AND status='draft'")
    .bind(actor.id,at,"مستند تصویب: "+clean(body.legal_approval_ref,500),id).run();
  if(!Number(result.meta?.changes||0))return json({error:"وضعیت قاعده تغییر کرده است."},409);
  await audit(db,actor,"deduction_rule_approved","deduction_rule",id,{legal_approval_ref:clean(body.legal_approval_ref,500)});
  return json({ok:true,status:"approved"});
}

async function grantRolePermission(req, db, actor) {
  const body = await req.json();
  const roleId = clean(body.role_id, 100);
  const permissionCode = clean(body.permission_code, 100);
  const scopeType = body.scope_type === "desk" ? "desk" : "global";
  const scopeId = scopeType === "desk" ? clean(body.scope_id, 100) : null;
  const maxAmount = body.max_amount_toman !== null && body.max_amount_toman !== undefined && body.max_amount_toman !== "" ? Number(body.max_amount_toman)*10 : (body.max_amount_rial === null || body.max_amount_rial === undefined || body.max_amount_rial === "" ? null : Number(body.max_amount_rial));
  const startsAt = clean(body.starts_at, 40) || nowIso();
  const expiresAt = clean(body.expires_at, 40) || null;
  if (!roleId || !permissionCode || (scopeType === "desk" && !scopeId)) return json({ error: "نقش، مجوز و دامنه معتبر لازم است." }, 400);
  if (maxAmount !== null && (!Number.isSafeInteger(maxAmount) || maxAmount < 0)) return json({ error: "سقف اختیار باید عدد صحیح و غیرمنفی بر حسب تومان باشد." }, 400);
  if (!Number.isFinite(Date.parse(startsAt)) || (expiresAt && (!Number.isFinite(Date.parse(expiresAt)) || Date.parse(expiresAt) <= Date.parse(startsAt)))) return json({ error: "بازه زمانی واگذاری معتبر نیست." }, 400);
  const role = await db.prepare("SELECT id,code FROM roles WHERE id=?").bind(roleId).first();
  if (!role) return json({ error: "نقش پیدا نشد." }, 404);
  if ((actor.roles || []).includes(role.code)) return json({ error: "مدیر مجوزها نمی‌تواند مجوز نقش فعال خودش را تغییر دهد." }, 403);
  if (["fin.permissions.manage","fin.payment.override_sod"].includes(permissionCode) &&
      !await permissionGranted(db, actor, permissionCode, scopeId, maxAmount)) {
    return json({ error: "واگذاری این مجوز ممتاز، نیازمند داشتن همان اختیار است." }, 403);
  }
  const exists = await db.prepare("SELECT code FROM fin_permissions WHERE code=?").bind(permissionCode).first();
  if (!exists) return json({ error: "کد مجوز در فهرست مجاز وجود ندارد." }, 404);
  const scopeKey = scopeType === "desk" ? scopeId : "*";
  await db.prepare(
    `INSERT INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,max_amount_rial,starts_at,expires_at,created_by)
     VALUES(?,?,?,?,?,?,?,?,?)
     ON CONFLICT(role_id,permission_code,scope_type,scope_key) DO UPDATE SET
       scope_id=excluded.scope_id,max_amount_rial=excluded.max_amount_rial,starts_at=excluded.starts_at,
       expires_at=excluded.expires_at,created_by=excluded.created_by,created_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')`
  ).bind(roleId, permissionCode, scopeType, scopeId, scopeKey, maxAmount, startsAt, expiresAt, actor.id).run();
  await audit(db, actor, "permission_granted", "role_permission", `${roleId}:${permissionCode}`, { scope_type: scopeType, scope_id: scopeId, max_amount_rial: maxAmount, expires_at: expiresAt });
  return json({ ok: true, role_id: roleId, permission_code: permissionCode, scope_type: scopeType, scope_id: scopeId, max_amount_rial: maxAmount });
}

async function revokeRolePermission(req, db, actor) {
  const body = await req.json();
  const roleId = clean(body.role_id,100), permissionCode = clean(body.permission_code,100);
  const scopeType = body.scope_type === "desk" ? "desk" : "global";
  const scopeId = scopeType === "desk" ? clean(body.scope_id,100) : null;
  if (!roleId || !permissionCode || (scopeType === "desk" && !scopeId)) return json({ error: "نقش، مجوز و دامنه معتبر لازم است." }, 400);
  const role = await db.prepare("SELECT id,code FROM roles WHERE id=?").bind(roleId).first();
  if (!role) return json({ error: "نقش پیدا نشد." }, 404);
  if ((actor.roles || []).includes(role.code)) return json({ error: "مدیر مجوزها نمی‌تواند مجوز نقش فعال خودش را حذف کند." }, 403);
  const scopeKey = scopeType === "desk" ? scopeId : "*";
  const result = await db.prepare("DELETE FROM fin_role_permissions WHERE role_id=? AND permission_code=? AND scope_type=? AND scope_key=?")
    .bind(roleId,permissionCode,scopeType,scopeKey).run();
  if (!Number(result.meta?.changes || 0)) return json({ error: "واگذاری مجوز پیدا نشد." }, 404);
  await audit(db, actor, "permission_revoked", "role_permission", `${roleId}:${permissionCode}`, { scope_type: scopeType, scope_id: scopeId });
  return json({ ok: true, revoked: true });
}

async function createDelegation(req,db,actor){
  const body=await req.json(),granteeId=clean(body.grantee_id,100),permissionCode=clean(body.permission_code,100);
  const scopeDesk=clean(body.scope_desk_id,100)||null;
  const maxAmount=amountFromBody(body,"max_amount_rial","max_amount_toman"),startsAt=clean(body.starts_at,40)||nowIso(),expiresAt=clean(body.expires_at,40);
  if(!granteeId||!permissionCode||!expiresAt||!Number.isSafeInteger(maxAmount)||maxAmount<=0||!Number.isFinite(Date.parse(startsAt))||!Number.isFinite(Date.parse(expiresAt))||Date.parse(expiresAt)<=Date.parse(startsAt))
    return json({error:"کاربر مقصد، مجوز، سقف مثبت و بازه زمانی معتبر لازم است."},400);
  if(granteeId===actor.id)return json({error:"تفویض اختیار به خود مجاز نیست."},400);
  const user=await db.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(granteeId).first();
  if(!user)return json({error:"کاربر فعال مقصد پیدا نشد."},404);
  if(!(actor.roles||[]).includes("admin"))return json({error:"اعطا و تفویض مجوز مالی فقط برای مدیر سامانه است."},403);
  const permitted=await permissionGranted(db,actor,permissionCode,scopeDesk,maxAmount);
  if(!permitted)return json({error:"نمی‌توانید اختیاری بیش از مجوز مؤثر خود تفویض کنید."},403);
  const id=uid();
  await db.prepare("INSERT INTO fin_permission_delegations(id,grantor_id,grantee_id,permission_code,scope_desk_id,max_amount_rial,starts_at,expires_at,grantor_can_delegate,created_at) VALUES(?,?,?,?,?,?,?,?,0,?)")
    .bind(id,actor.id,granteeId,permissionCode,scopeDesk,maxAmount,startsAt,expiresAt,nowIso()).run();
  await audit(db,actor,"permission_delegated","permission_delegation",id,{grantee_id:granteeId,permission_code:permissionCode,max_amount_rial:maxAmount,expires_at:expiresAt});
  return json({ok:true,id,grantee_id:granteeId,permission_code:permissionCode,max_amount_rial:maxAmount,expires_at:expiresAt},201);
}

async function revokeDelegation(db,actor,id){
  if(!(actor.roles||[]).includes("admin"))return json({error:"لغو تفویض مجوز مالی فقط برای مدیر سامانه است."},403);
  const row=await db.prepare("SELECT id,grantor_id,grantee_id,permission_code FROM fin_permission_delegations WHERE id=?").bind(id).first();
  if(!row)return json({error:"تفویض پیدا نشد."},404);
  const at=nowIso();
  await db.prepare("UPDATE fin_permission_delegations SET revoked_at=? WHERE id=? AND revoked_at IS NULL").bind(at,id).run();
  await audit(db,actor,"permission_delegation_revoked","permission_delegation",id,{grantee_id:row.grantee_id,permission_code:row.permission_code});
  return json({ok:true,revoked:true});
}

async function bootstrapPermissions(req, db, actor, env) {
  if (!(actor.roles || []).some(r=>["admin","media_manager"].includes(r))) return json({ error: "فقط مدیر سامانه یا مدیر رسانه می‌تواند راه‌اندازی اولیه مجوزهای مالی را آغاز کند." }, 403);
  const expected = typeof env.FINANCE_BOOTSTRAP_TOKEN === "string" && env.FINANCE_BOOTSTRAP_TOKEN.length >= 32 ? env.FINANCE_BOOTSTRAP_TOKEN : "";
  const supplied = req.headers.get("X-Finance-Bootstrap-Token") || "";
  if (expected.length < 32 || supplied.length !== expected.length) return json({ error: "کلید راه‌اندازی اولیه مالی در Worker تنظیم نشده یا معتبر نیست." }, 503);
  let diff = 0;
  for (let i=0;i<expected.length;i++) diff |= expected.charCodeAt(i) ^ supplied.charCodeAt(i);
  if (diff !== 0) return json({ error: "کلید راه‌اندازی اولیه مالی معتبر نیست." }, 401);
  const existing = await db.prepare("SELECT COUNT(*) count FROM fin_role_permissions").first();
  if (Number(existing?.count || 0) > 0) return json({ error: "مجوزهای مالی قبلاً راه‌اندازی شده‌اند؛ از مسیر مدیریت مجوزها استفاده کنید." }, 409);
  const body = await req.json();
  const initialGrants = Array.isArray(body.initial_grants) ? body.initial_grants : [];
  if (!initialGrants.length || initialGrants.length > 100) return json({ error: "برای راه‌اندازی، دست‌کم یک و حداکثر ۱۰۰ واگذاری اولیه مجوز لازم است." }, 400);
  const catalogCodes = new Set(PERMISSION_CATALOG.map(item => item[0]));
  const statements = PERMISSION_CATALOG.map(([code,title,description,sensitive]) =>
    db.prepare("INSERT OR IGNORE INTO fin_permissions(code,title,description,is_sensitive) VALUES(?,?,?,?)").bind(code,title,description,sensitive)
  );
  const seen = new Set();
  for (const grant of initialGrants) {
    const roleId = clean(grant.role_id,100);
    const permissionCode = clean(grant.permission_code,100);
    const scopeType = grant.scope_type === "desk" ? "desk" : "global";
    const scopeId = scopeType === "desk" ? clean(grant.scope_id,100) : null;
    const maxAmount = grant.max_amount_toman !== null && grant.max_amount_toman !== undefined && grant.max_amount_toman !== "" ? Number(grant.max_amount_toman)*10 : (grant.max_amount_rial === null || grant.max_amount_rial === undefined || grant.max_amount_rial === "" ? null : Number(grant.max_amount_rial));
    if (!roleId || !catalogCodes.has(permissionCode) || (scopeType === "desk" && !scopeId) ||
        (maxAmount !== null && (!Number.isSafeInteger(maxAmount) || maxAmount < 0))) {
      return json({ error: "یکی از واگذاری‌های اولیه مجوز معتبر نیست." }, 400);
    }
    const role = await db.prepare("SELECT id,code FROM roles WHERE id=?").bind(roleId).first();
    // دستور مالک سایت: مدیر ارشد، مدیر رسانه، مدیر مالی و مدیرمسئول دسترسی کامل مدیریت مالی دارند؛
    // پس راه‌اندازی با کلید مستقل می‌تواند به همین نقش‌های مدیر، از جمله نقش خود مدیر ارشد، واگذار کند.
    const FULL_ACCESS_ROLES = ["admin", "development_manager", "media_manager", "finance_manager", "managing_director"];
    if (!role || ((actor.roles || []).includes(role.code) && !FULL_ACCESS_ROLES.includes(role.code))) return json({ error: "نقش مقصد باید موجود باشد و واگذاری به نقش فعال مدیر ارشد فقط برای نقش‌های مدیر مجاز است." }, 400);
    const key = [roleId,permissionCode,scopeType,scopeId || "*"].join("|");
    if (seen.has(key)) return json({ error: "واگذاری تکراری در فهرست اولیه وجود دارد." }, 400);
    seen.add(key);
    statements.push(db.prepare(
      "INSERT INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,max_amount_rial,starts_at,created_by) VALUES(?,?,?,?,?,?,?,?)"
    ).bind(roleId,permissionCode,scopeType,scopeId,scopeId || "*",maxAmount,nowIso(),actor.id));
  }
  await db.batch(statements);
  await audit(db, actor, "permission_catalog_bootstrapped", "finance", "permission-catalog", { count: PERMISSION_CATALOG.length, initial_grants: initialGrants.length });
  return json({ ok: true, permissions_created: PERMISSION_CATALOG.length, initial_grants: initialGrants.length, message: "فهرست مجوزها و واگذاری‌های اولیه ثبت شد؛ هیچ نقشی بیرون از واگذاری صریح، از جمله نقش مدیر ارشد به‌طور خودکار، مجوز مالی نگرفت." });
}

export async function financeFetch(req, env, actor) {
  const url = new URL(req.url);
  const path = url.pathname;
  if (!path.startsWith(FINANCE_PATH)) return null;
  const db = env?.DB;
  if (!db || !await schemaReady(db)) return json({ error: "ساختار ماژول مالی هنوز در این محیط نصب نشده است." }, 503);
  const method = req.method;
  try {
    if (path === "/api/finance/me" && method === "GET") {
      const grants = await Promise.all(PERMISSION_CATALOG.map(async ([code]) => [code, await permissionGranted(db, actor, code)]));
      const count = await db.prepare("SELECT COUNT(*) count FROM fin_role_permissions").first();
      return json({ ok: true, user_id: actor.id, roles: actor.roles || [], is_admin: (actor.roles || []).includes("admin"),
        bootstrap_required: Number(count?.count || 0) === 0, permissions: Object.fromEntries(grants),
        catalog: PERMISSION_CATALOG.map(([code,title]) => ({ code,title })) });
    }
    if (path === "/api/finance/bootstrap/options" && method === "GET") {
      if (!(actor.roles || []).some(r=>["admin","media_manager"].includes(r))) return json({ error: "فقط مدیر سامانه یا مدیر رسانه به تنظیم اولیه دسترسی دارد." }, 403);
      const roles = await db.prepare("SELECT id,code,title FROM roles ORDER BY title").all();
      return json({ ok: true, roles: roles.results || [], catalog: PERMISSION_CATALOG.map(([code,title]) => ({ code,title })) });
    }
    if (path === "/api/finance/permissions/options" && method === "GET") {
      const denied = await requirePermission(db, actor, "fin.permissions.manage");
      if (denied) return denied;
      const [roles,desks,catalog,users] = await Promise.all([
        db.prepare("SELECT id,code,title FROM roles ORDER BY title").all(),
        db.prepare("SELECT id,code,title FROM desks WHERE is_active=1 ORDER BY title").all(),
        db.prepare("SELECT code,title,description,is_sensitive FROM fin_permissions ORDER BY code").all(),
        db.prepare("SELECT id,display_name,email FROM users WHERE status='active' ORDER BY display_name LIMIT 500").all()
      ]);
      return json({ ok: true, roles: roles.results || [], desks: desks.results || [], catalog: catalog.results || [], users: users.results || [] });
    }
    if(path==="/api/finance/permissions/delegations"&&method==="POST")return createDelegation(req,db,actor);
    if(path==="/api/finance/permissions/delegations"&&method==="GET"){
      const rows=await db.prepare("SELECT d.id,d.grantor_id,d.grantee_id,u.display_name grantee_name,p.title permission_title,d.permission_code,d.scope_desk_id,dk.title scope_desk_title,d.max_amount_rial,d.starts_at,d.expires_at,d.revoked_at FROM fin_permission_delegations d LEFT JOIN users u ON u.id=d.grantee_id LEFT JOIN fin_permissions p ON p.code=d.permission_code LEFT JOIN desks dk ON dk.id=d.scope_desk_id WHERE d.grantor_id=? OR d.grantee_id=? ORDER BY d.created_at DESC LIMIT 200").bind(actor.id,actor.id).all();
      return json({ok:true,items:rows.results||[]});
    }
    const revokeDelegationMatch=path.match(/^\/api\/finance\/permissions\/delegations\/([^/]+)$/);
    if(revokeDelegationMatch&&method==="DELETE")return revokeDelegation(db,actor,decodeURIComponent(revokeDelegationMatch[1]));
    if (path === "/api/finance/permissions/grants" && method === "GET") {
      const denied = await requirePermission(db, actor, "fin.permissions.manage");
      if (denied) return denied;
      const rows = await db.prepare(
        "SELECT rp.role_id,r.code role_code,r.title role_title,rp.permission_code,p.title permission_title,rp.scope_type,rp.scope_id,dk.title scope_title,rp.max_amount_rial,rp.starts_at,rp.expires_at FROM fin_role_permissions rp JOIN roles r ON r.id=rp.role_id JOIN fin_permissions p ON p.code=rp.permission_code LEFT JOIN desks dk ON dk.id=rp.scope_id ORDER BY r.title,p.title,rp.scope_type,rp.scope_id LIMIT 500"
      ).all();
      return json({ ok: true, grants: rows.results || [] });
    }
    if (path === "/api/finance/permissions/grants" && method === "DELETE") {
      const denied = await requirePermission(db, actor, "fin.permissions.manage");
      return denied || await revokeRolePermission(req, db, actor);
    }
    if(path==="/api/finance/webhook-secrets"&&method==="POST")return registerWebhookSecret(req,db,actor,env);
    if(path==="/api/finance/webhook-secrets"&&method==="GET"){
      const denied=await requirePermission(db,actor,"fin.permissions.manage");if(denied)return denied;
      const rows=await db.prepare("SELECT key_id,provider,secret_reference,active_from,retired_at,created_at FROM fin_webhook_secrets ORDER BY created_at DESC LIMIT 100").all();
      return json({ok:true,items:rows.results||[]});
    }
    const retireWebhook=path.match(/^\/api\/finance\/webhook-secrets\/([^/]+)$/);
    if(retireWebhook&&method==="DELETE"){
      const denied=await requirePermission(db,actor,"fin.permissions.manage");if(denied)return denied;
      const keyId=decodeURIComponent(retireWebhook[1]);
      const result=await db.prepare("UPDATE fin_webhook_secrets SET retired_at=? WHERE key_id=? AND retired_at IS NULL").bind(nowIso(),keyId).run();
      if(!Number(result.meta?.changes||0))return json({error:"کلید فعال اعلام بانکی خودکار پیدا نشد."},404);
      await audit(db,actor,"webhook_secret_retired","webhook_secret",keyId);
      return json({ok:true,retired:true});
    }
    if (path === "/api/finance/permissions/catalog" && method === "GET") {
      const denied = await requirePermission(db, actor, "fin.permissions.manage");
      if (denied) return denied;
      const rows = await db.prepare("SELECT code,title,description,is_sensitive FROM fin_permissions ORDER BY code").all();
      return json({ ok: true, permissions: rows.results || [] });
    }
    if (path === "/api/finance/bootstrap" && method === "POST") return bootstrapPermissions(req, db, actor, env);
    if (path === "/api/finance/permissions/grants" && method === "POST") {
      const denied = await requirePermission(db, actor, "fin.permissions.manage");
      return denied || await grantRolePermission(req, db, actor);
    }
    if(path==="/api/finance/publish-events/refresh"&&method==="POST"){
      const denied=await requirePermission(db,actor,"fin.royalty.create");if(denied)return denied;
      const body=await req.json(),articleId=clean(body.article_id,100);
      if(!articleId)return json({error:"شناسه خبر لازم است."},400);
      const event=await recordFinancePublishEvent(db,articleId);
      if(!event)return json({error:"خبر منتشرشده یا رویداد قابل ثبت پیدا نشد."},409);
      if(event.processing_status!=="needs_review")return json({error:"رویداد انتشار قبلاً تعیین تکلیف شده است."},409);
      return json({ok:true,event},201);
    }
    if(path==="/api/finance/publish-events"&&method==="GET"){
      const denied=await requirePermission(db,actor,"fin.view.summary");if(denied)return denied;
      const rows=await db.prepare("SELECT e.id,e.article_id,e.event_type,e.event_key,e.occurred_at,e.processing_status,e.created_at,a.title,a.content_type,a.author_id,u.display_name author_name,d.title desk_title FROM fin_publish_events e JOIN articles a ON a.id=e.article_id LEFT JOIN users u ON u.id=a.author_id LEFT JOIN desks d ON d.id=a.desk_id ORDER BY e.occurred_at DESC LIMIT 200").all();
      return json({ok:true,items:rows.results||[]});
    }
    if(path==="/api/finance/contributor-profile"&&method==="GET"){
      const profile=await db.prepare("SELECT user_id,contributor_type,employment_status,employment_basis,bank_name,bank_account_last4,bank_account_verified_at,status,updated_at FROM fin_contributor_profiles WHERE user_id=?").bind(actor.id).first();
      return json({ok:true,profile:profile||null});
    }
    if(path==="/api/finance/contributor-profile"&&method==="GET"){
      const profile=await db.prepare("SELECT user_id,employment_status,employment_basis,bank_name,bank_account_last4,bank_account_verified_at,status,updated_at FROM fin_contributor_profiles WHERE user_id=?").bind(actor.id).first();
      return json({ok:true,profile:profile||null});
    }
    if(path==="/api/finance/contributor-profile"&&method==="POST")return saveContributorProfile(req,db,actor);
    if(path==="/api/finance/contributors"&&method==="GET"){
      const denied=await requirePermission(db,actor,"fin.payroll.manage");if(denied)return denied;
      const rows=await db.prepare(`SELECT p.user_id,u.display_name,u.status user_status,p.contributor_type,p.employment_status,p.employment_basis,
        p.is_employee,p.employee_status,p.personnel_code,p.job_title,m.position_title,p.bank_name,p.bank_account_last4,p.bank_account_verified_at,p.bank_account_verified_by,p.status,p.updated_at,
        (SELECT GROUP_CONCAT(r.title) FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=p.user_id) role_titles
        FROM fin_contributor_profiles p JOIN users u ON u.id=p.user_id LEFT JOIN member_profiles m ON m.user_id=p.user_id ORDER BY p.updated_at DESC LIMIT 200`).all();
      return json({ok:true,items:(rows.results||[]).map(r=>{const pos=String(r.position_title||r.job_title||"").split(/[،,]/)[0].trim().replace(/\s*ـ\s*خبرنگار\s*$/,"");return {...r,display_title:pos?"خبرنگار و "+pos:"خبرنگار"}})});
    }
    const employmentRoute=path.match(/^\/api\/finance\/contributors\/([^/]+)\/employment$/);
    if(employmentRoute&&method==="POST"){
      const denied=await requirePermission(db,actor,"fin.payroll.manage"); if(denied)return denied;
      const body=await req.json().catch(()=>({}));
      const status=clean(body.employment_status,20), approvalRef=clean(body.approval_ref,300), basis=clean(body.basis,500);
      if(!["paid","honorary"].includes(status))return json({error:"وضعیت همکاری باید «مشمول حق‌الزحمه» یا «افتخاری» باشد."},400);
      if(!approvalRef)return json({error:"تغییر وضعیت همکاری مصوبه یا مستند تصویب می‌خواهد."},400);
      const userId=decodeURIComponent(employmentRoute[1]);
      const user=await db.prepare("SELECT id FROM users WHERE id=?").bind(userId).first();
      if(!user)return json({error:"کاربر پیدا نشد."},404);
      await db.prepare(`INSERT INTO fin_contributor_profiles(user_id,employment_status,employment_basis,employment_approval_ref,updated_by,updated_at)
        VALUES(?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET employment_status=excluded.employment_status,
        employment_basis=excluded.employment_basis,employment_approval_ref=excluded.employment_approval_ref,
        updated_by=excluded.updated_by,updated_at=excluded.updated_at`)
        .bind(userId,status,basis||null,approvalRef,actor.id,nowIso()).run();
      await audit(db,actor,"contributor_employment_changed","contributor_profile",userId,{employment_status:status,approval_ref:approvalRef,basis:basis||null});
      return json({ok:true,user_id:userId,employment_status:status});
    }
    const bankVerify=path.match(/^\/api\/finance\/contributors\/([^/]+)\/verify-bank$/);
    if(bankVerify&&method==="POST")return verifyContributorBank(db,actor,decodeURIComponent(bankVerify[1]),await req.json());
    if(path==="/api/finance/document-revisions"&&method==="POST")return createDocumentRevision(req,db,actor);
    if(path==="/api/finance/document-revisions"&&method==="GET"){
      const denied=await requirePermission(db,actor,"fin.doc.revise");if(denied)return denied;
      const safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const rows=await db.prepare(`SELECT r.id,r.document_type,r.document_id,r.revision_no,r.reason,r.revised_by,u.display_name revised_by_name,r.created_at
        FROM fin_document_revisions r LEFT JOIN users u ON u.id=r.revised_by ORDER BY r.created_at DESC LIMIT ?`).bind(safeLimit).all();
      return json({ok:true,items:rows.results||[]});
    }
    if(path==="/api/finance/reports/period"&&method==="GET"){
      const denied=await requirePermission(db,actor,"fin.reports.confidential");if(denied)return denied;
      const from=clean(url.searchParams.get("from"),10),to=clean(url.searchParams.get("to"),10);
      if(!/^\\d{4}-\\d{2}-\\d{2}$/.test(from)||!/^\\d{4}-\\d{2}-\\d{2}$/.test(to)||to<from)return json({error:"بازه گزارش باید تاریخ شروع و پایان معتبر داشته باشد."},400);
      const span=(Date.parse(to+"T00:00:00Z")-Date.parse(from+"T00:00:00Z"))/86400000;
      if(!Number.isFinite(span)||span>366)return json({error:"حداکثر بازه گزارش ۳۶۶ روز است."},400);
      const [revenues,expenses,payments,royalties,commitments,pettyCash,byDesk]=await Promise.all([
        db.prepare("SELECT COUNT(*) count,COALESCE(SUM(amount_rial),0) amount_rial FROM fin_revenues WHERE status='verified' AND substr(COALESCE(received_at,created_at),1,10) BETWEEN ? AND ?").bind(from,to).first(),
        db.prepare("SELECT COUNT(*) count,COALESCE(SUM(amount_rial),0) amount_rial FROM fin_expenses WHERE status IN ('approved','paid') AND incurred_on BETWEEN ? AND ?").bind(from,to).first(),
        db.prepare("SELECT COUNT(*) count,COALESCE(SUM(amount_rial),0) amount_rial FROM fin_payments WHERE status='paid' AND substr(recorded_at,1,10) BETWEEN ? AND ?").bind(from,to).first(),
        db.prepare("SELECT status,COUNT(*) count,COALESCE(SUM(net_amount_rial),0) amount_rial FROM fin_royalty_items WHERE substr(published_at,1,10) BETWEEN ? AND ? GROUP BY status ORDER BY status").bind(from,to).all(),
        db.prepare("SELECT COUNT(*) count,COALESCE(SUM(amount_rial),0) amount_rial FROM fin_commitments WHERE status='approved' AND substr(created_at,1,10) BETWEEN ? AND ?").bind(from,to).first(),
        db.prepare("SELECT COUNT(*) count,COALESCE(SUM(balance_amount_rial),0) balance_amount_rial FROM fin_petty_cash WHERE status IN ('active','reconciliation')").first(),
        db.prepare("SELECT desk_id,desk_title,kind,SUM(amount_rial) amount_rial,COUNT(*) count FROM (SELECT e.desk_id,d.title desk_title,'expense' kind,e.amount_rial FROM fin_expenses e LEFT JOIN desks d ON d.id=e.desk_id WHERE e.status IN ('approved','paid') AND e.incurred_on BETWEEN ? AND ? UNION ALL SELECT r.desk_id,d.title desk_title,'royalty' kind,r.net_amount_rial FROM fin_royalty_items r LEFT JOIN desks d ON d.id=r.desk_id WHERE r.status IN ('approved','in_batch','paid') AND substr(r.published_at,1,10) BETWEEN ? AND ?) GROUP BY desk_id,desk_title,kind ORDER BY desk_title,kind").bind(from,to,from,to).all()
      ]);
      return json({ok:true,period:{from,to},totals:{verified_revenue_count:Number(revenues?.count||0),verified_revenue_rial:Number(revenues?.amount_rial||0),approved_expense_count:Number(expenses?.count||0),approved_expense_rial:Number(expenses?.amount_rial||0),paid_payment_count:Number(payments?.count||0),paid_payment_rial:Number(payments?.amount_rial||0),approved_commitment_count:Number(commitments?.count||0),approved_commitment_rial:Number(commitments?.amount_rial||0),open_petty_cash_count:Number(pettyCash?.count||0),open_petty_cash_balance_rial:Number(pettyCash?.balance_amount_rial||0)},royalties:royalties.results||[],by_desk:byDesk.results||[]});
    }
    if (path === "/api/finance/summary" && method === "GET") {
      const denied = await requirePermission(db, actor, "fin.view.summary");
      return denied || json({ ok: true, summary: await summary(db, await permissionGranted(db, actor, "fin.payroll.manage")) });
    }
    if (path === "/api/finance/royalties" && method === "GET") {
      const denied = await requirePermission(db, actor, "fin.view.summary");
      if (denied) return denied;
      const statusFilter=url.searchParams.get("status"), safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const result = await db.prepare(`SELECT r.id,r.article_id,a.title article_title,r.contributor_user_id,u.display_name contributor_name,
        r.desk_id,d.title desk_title,r.content_type,r.units,r.gross_amount_rial,r.deductions_amount_rial,r.net_amount_rial,r.status,
        r.created_by,r.reviewed_by,r.approved_by,r.created_at
        FROM fin_royalty_items r LEFT JOIN articles a ON a.id=r.article_id LEFT JOIN users u ON u.id=r.contributor_user_id
        LEFT JOIN desks d ON d.id=r.desk_id WHERE (? IS NULL OR ?='' OR r.status=?) ORDER BY r.created_at DESC LIMIT ?`)
        .bind(statusFilter,statusFilter,statusFilter,safeLimit).all();
      return json({ ok: true, items: result.results || [] });
    }
    if (path === "/api/finance/royalties/from-article" && method === "POST") return createRoyaltyFromArticle(req, db, actor);
    const royaltyAction = path.match(/^\/api\/finance\/royalties\/([^/]+)\/(review|approve)$/);
    if (royaltyAction && method === "POST") return transitionRoyalty(db, actor, decodeURIComponent(royaltyAction[1]), royaltyAction[2]);
    if(path==="/api/finance/payment-batches"&&method==="GET"){
      const denied=await requirePermission(db,actor,"fin.view.summary");if(denied)return denied;
      const rows=await listRows(db,"fin_payment_batches","id,batch_no,period_start,period_end,total_amount_rial,item_count,status,created_by,approved_by,created_at",url.searchParams.get("status"),Number(url.searchParams.get("limit")||50));
      return json({ok:true,items:rows.results||[]});
    }
    if(path==="/api/finance/payment-batches"&&method==="POST")return createPaymentBatch(req,db,actor);
    if (path === "/api/finance/payments/request" && method === "POST") return requestPayment(req, db, actor);
    if (path === "/api/finance/payments" && method === "GET") {
      const denied = await requirePermission(db, actor, "fin.view.summary");
      if (denied) return denied;
      const statusFilter=url.searchParams.get("status"), safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const result = await db.prepare(`SELECT p.id,p.batch_id,b.batch_no,p.payee_user_id,u.display_name payee_name,p.source_document_type,p.source_document_id,
        COALESCE(a.title,e.description,pi.period) source_title,p.amount_rial,p.status,p.requested_by,ru.display_name requested_by_name,
        p.approved_by,au.display_name approved_by_name,p.recorded_by,p.transaction_reference,p.created_at
        FROM fin_payments p LEFT JOIN users u ON u.id=p.payee_user_id LEFT JOIN users ru ON ru.id=p.requested_by
        LEFT JOIN users au ON au.id=p.approved_by LEFT JOIN fin_payment_batches b ON b.id=p.batch_id
        LEFT JOIN fin_royalty_items r ON p.source_document_type='royalty' AND r.id=p.source_document_id
        LEFT JOIN articles a ON a.id=r.article_id
        LEFT JOIN fin_expenses e ON p.source_document_type='expense' AND e.id=p.source_document_id
        LEFT JOIN fin_payroll_items pi ON p.source_document_type='payroll' AND pi.id=p.source_document_id
        WHERE (? IS NULL OR ?='' OR p.status=?) ORDER BY p.created_at DESC LIMIT ?`)
        .bind(statusFilter,statusFilter,statusFilter,safeLimit).all();
      return json({ ok: true, items: result.results || [] });
    }
    const paymentAction = path.match(/^\/api\/finance\/payments\/([^/]+)\/(approve|record)$/);
    if (paymentAction && method === "POST") {
      const body = await req.json();
      return paymentAction[2] === "approve"
        ? approvePayment(db, actor, decodeURIComponent(paymentAction[1]), body)
        : recordPayment(db, actor, decodeURIComponent(paymentAction[1]), body);
    }
    if (path === "/api/finance/budgets" && method === "GET") {
      if(!await permissionGranted(db,actor,"fin.view.summary")&&!await permissionGranted(db,actor,"fin.budget.manage")&&!await permissionGranted(db,actor,"fin.payroll.manage"))
        return json({error:"برای مشاهده بودجه‌ها مجوز مالی لازم است."},403);
      const statusFilter=url.searchParams.get("status"), safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const result=await db.prepare(`SELECT b.id,b.code,b.title,b.fiscal_year,b.period_start,b.period_end,b.desk_id,d.title desk_title,
        b.approved_amount_rial,b.status,b.created_by,b.approved_by,b.created_at FROM fin_budgets b LEFT JOIN desks d ON d.id=b.desk_id
        WHERE (? IS NULL OR ?='' OR b.status=?) ORDER BY b.created_at DESC LIMIT ?`).bind(statusFilter,statusFilter,statusFilter,safeLimit).all();
      return json({ok:true,items:result.results||[]});
    }
    if (path === "/api/finance/budgets" && method === "POST") return createBudget(req,db,actor);
    const budgetApprove=path.match(/^\/api\/finance\/budgets\/([^/]+)\/approve$/);
    if(budgetApprove&&method==="POST")return approveBudget(db,actor,decodeURIComponent(budgetApprove[1]));

    if (path === "/api/finance/expenses" && method === "GET") {
      const denied=await requirePermission(db,actor,"fin.view.summary");if(denied)return denied;
      const statusFilter=url.searchParams.get("status"), safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const result=await db.prepare(`SELECT e.id,e.budget_id,b.title budget_title,e.desk_id,d.title desk_title,e.expense_type,e.description,e.amount_rial,
        e.incurred_on,e.receipt_ref,e.status,e.requested_by,u.display_name requested_by_name,e.reviewed_by,e.approved_by,e.created_at
        FROM fin_expenses e LEFT JOIN fin_budgets b ON b.id=e.budget_id LEFT JOIN desks d ON d.id=e.desk_id LEFT JOIN users u ON u.id=e.requested_by
        WHERE (? IS NULL OR ?='' OR e.status=?) ORDER BY e.created_at DESC LIMIT ?`).bind(statusFilter,statusFilter,statusFilter,safeLimit).all();
      return json({ok:true,items:result.results||[]});
    }
    if (path === "/api/finance/expenses" && method === "POST") return createExpense(req,db,actor);
    const expenseAction=path.match(/^\/api\/finance\/expenses\/([^/]+)\/(review|approve)$/);
    if(expenseAction&&method==="POST")return transitionExpense(db,actor,decodeURIComponent(expenseAction[1]),expenseAction[2]);

    if (path === "/api/finance/revenues" && method === "GET") {
      const denied=await requirePermission(db,actor,"fin.view.summary");if(denied)return denied;
      const statusFilter=url.searchParams.get("status"), safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const result=await db.prepare(`SELECT r.id,r.revenue_type,r.payer_name,r.description,r.amount_rial,r.received_at,r.document_ref,r.status,
        r.created_by,u.display_name created_by_name,r.verified_by,r.created_at FROM fin_revenues r LEFT JOIN users u ON u.id=r.created_by
        WHERE (? IS NULL OR ?='' OR r.status=?) ORDER BY r.created_at DESC LIMIT ?`).bind(statusFilter,statusFilter,statusFilter,safeLimit).all();
      return json({ok:true,items:result.results||[]});
    }
    if (path === "/api/finance/revenues" && method === "POST") return createRevenue(req,db,actor);
    const revenueVerify=path.match(/^\/api\/finance\/revenues\/([^/]+)\/verify$/);
    if(revenueVerify&&method==="POST")return verifyRevenue(db,actor,decodeURIComponent(revenueVerify[1]));

    if (path === "/api/finance/contracts" && method === "GET") {
      const denied=await requirePermission(db,actor,"fin.view.summary");if(denied)return denied;
      const statusFilter=url.searchParams.get("status"), safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const result=await db.prepare(`SELECT c.id,c.contract_no,c.title,c.counterparty_name,c.subject,c.amount_rial,c.starts_on,c.ends_on,c.status,
        c.created_by,u.display_name created_by_name,c.approved_by,c.created_at FROM fin_contracts c LEFT JOIN users u ON u.id=c.created_by
        WHERE (? IS NULL OR ?='' OR c.status=?) ORDER BY c.created_at DESC LIMIT ?`).bind(statusFilter,statusFilter,statusFilter,safeLimit).all();
      return json({ok:true,items:result.results||[]});
    }
    if (path === "/api/finance/contracts" && method === "POST") return createContract(req,db,actor);
    const contractApprove=path.match(/^\/api\/finance\/contracts\/([^/]+)\/approve$/);
    if(contractApprove&&method==="POST")return approveContract(db,actor,decodeURIComponent(contractApprove[1]));

    if(path==="/api/finance/petty-cash"&&method==="GET"){
      const manager=await permissionGranted(db,actor,"fin.petty_cash.manage");
      const rows=await db.prepare("SELECT p.id,p.custodian_user_id,u.display_name custodian_name,p.budget_id,b.title budget_title,p.allocated_amount_rial,p.balance_amount_rial,p.status,p.approved_by,p.created_at FROM fin_petty_cash p LEFT JOIN users u ON u.id=p.custodian_user_id LEFT JOIN fin_budgets b ON b.id=p.budget_id WHERE (?=1 OR p.custodian_user_id=?) ORDER BY p.created_at DESC LIMIT 100").bind(manager?1:0,actor.id).all();
      return json({ok:true,items:rows.results||[]});
    }
    if(path==="/api/finance/petty-cash"&&method==="POST")return createPettyCash(req,db,actor);
    if(path==="/api/finance/petty-cash/expenses"&&method==="POST")return submitPettyCashExpense(req,db,actor);
    const pettyReturn=path.match(/^\/api\/finance\/petty-cash\/([^/]+)\/returns$/);
    if(pettyReturn&&method==="POST")return recordPettyCashReturn(req,db,actor,decodeURIComponent(pettyReturn[1]));
    if(path==="/api/finance/petty-cash/expenses"&&method==="GET"){
      const rows=await db.prepare("SELECT e.id,e.petty_cash_id,u.display_name custodian_name,e.description,e.amount_rial,e.spent_on,e.receipt_ref,e.status,e.submitted_by,su.display_name submitted_by_name,e.reviewed_by,e.created_at FROM fin_petty_cash_expenses e JOIN fin_petty_cash p ON p.id=e.petty_cash_id LEFT JOIN users u ON u.id=p.custodian_user_id LEFT JOIN users su ON su.id=e.submitted_by WHERE p.custodian_user_id=? OR ?=1 ORDER BY e.created_at DESC LIMIT 100")
        .bind(actor.id,await permissionGranted(db,actor,"fin.petty_cash.manage")?1:0).all();
      return json({ok:true,items:rows.results||[]});
    }
    const pettyExpenseReview=path.match(/^\/api\/finance\/petty-cash\/expenses\/([^/]+)\/review$/);
    if(pettyExpenseReview&&method==="POST")return reviewPettyCashExpense(db,actor,decodeURIComponent(pettyExpenseReview[1]),await req.json());
    const pettyCashAction=path.match(/^\/api\/finance\/petty-cash\/([^/]+)\/(reconcile|close)$/);
    if(pettyCashAction&&method==="POST")return reconcilePettyCash(db,actor,decodeURIComponent(pettyCashAction[1]),pettyCashAction[2]);

    if (path === "/api/finance/commitments" && method === "GET") {
      const denied=await requirePermission(db,actor,"fin.view.summary");if(denied)return denied;
      const statusFilter=url.searchParams.get("status"), safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const result=await db.prepare(`SELECT c.id,c.budget_id,b.title budget_title,c.contract_id,ct.title contract_title,c.desk_id,d.title desk_title,
        c.document_type,c.document_id,c.amount_rial,c.status,c.requested_by,u.display_name requested_by_name,c.approved_by,c.created_at
        FROM fin_commitments c LEFT JOIN fin_budgets b ON b.id=c.budget_id LEFT JOIN fin_contracts ct ON ct.id=c.contract_id
        LEFT JOIN desks d ON d.id=c.desk_id LEFT JOIN users u ON u.id=c.requested_by
        WHERE (? IS NULL OR ?='' OR c.status=?) ORDER BY c.created_at DESC LIMIT ?`).bind(statusFilter,statusFilter,statusFilter,safeLimit).all();
      return json({ok:true,items:result.results||[]});
    }
    if (path === "/api/finance/commitments" && method === "POST") return createCommitment(req,db,actor);
    const releaseCommitmentMatch=path.match(/^\/api\/finance\/commitments\/([^/]+)\/release$/);
    if(releaseCommitmentMatch&&method==="POST")return releaseCommitment(req,db,actor,decodeURIComponent(releaseCommitmentMatch[1]));
    const commitmentApprove=path.match(/^\/api\/finance\/commitments\/([^/]+)\/approve$/);
    if(commitmentApprove&&method==="POST")return approveCommitment(db,actor,decodeURIComponent(commitmentApprove[1]));

    if (path === "/api/finance/calendar/holidays" && method === "POST") return saveHoliday(req,db,actor);
    if (path === "/api/finance/calendar/workweek" && method === "PUT") return saveWorkweek(req,db,actor);
    if (path === "/api/finance/calendar" && method === "GET") {
      const denied=await requirePermission(db,actor,"fin.calendar.manage");if(denied)return denied;
      const [holidays,workweek]=await Promise.all([
        db.prepare("SELECT holiday_date,title,is_working_day,source_ref FROM fin_holiday_calendar ORDER BY holiday_date DESC LIMIT 200").all(),
        db.prepare("SELECT setting_value FROM fin_system_settings WHERE setting_key='non_working_weekdays'").first()
      ]);
      let weekdays=[5];if(workweek?.setting_value){try{weekdays=JSON.parse(workweek.setting_value)}catch{}}
      return json({ok:true,holidays:holidays.results||[],non_working_weekdays:weekdays});
    }

    if (path === "/api/finance/disputes" && method === "POST") return openDispute(req, db, actor);
    const disputeAction=path.match(/^\/api\/finance\/disputes\/([^/]+)\/(assign|extend|resolve)$/);
    if(disputeAction&&method==="POST"){
      const id=decodeURIComponent(disputeAction[1]),body=await req.json();
      if(disputeAction[2]==="assign")return assignDispute(db,actor,id,body);
      if(disputeAction[2]==="extend")return extendDispute(db,actor,id,body);
      return resolveDispute(db,actor,id,body);
    }
    if (path === "/api/finance/disputes" && method === "GET") {
      const denied = await requirePermission(db, actor, "fin.dispute.manage");
      if (denied) return denied;
      const statusFilter=url.searchParams.get("status"), safeLimit=Math.min(100,Math.max(1,Number(url.searchParams.get("limit")||50)||50));
      const result = await db.prepare(`SELECT d.id,d.dispute_type,d.document_type,d.document_id,d.opened_by,u.display_name opened_by_name,
        d.assigned_to,au.display_name assigned_to_name,d.subject,d.status,d.due_at,d.extended_due_at,d.created_at
        FROM fin_disputes d LEFT JOIN users u ON u.id=d.opened_by LEFT JOIN users au ON au.id=d.assigned_to
        WHERE (? IS NULL OR ?='' OR d.status=?) ORDER BY d.created_at DESC LIMIT ?`).bind(statusFilter,statusFilter,statusFilter,safeLimit).all();
      const users=await db.prepare("SELECT id,display_name FROM users WHERE status='active' ORDER BY display_name LIMIT 500").all();
      return json({ ok: true, items: result.results || [], assignable_users: users.results || [] });
    }
    if (path === "/api/finance/reports/royalty-summary" && method === "GET") {
      const denied=await requirePermission(db,actor,"fin.view.summary");if(denied)return denied;
      const r=await db.prepare(`SELECT COUNT(*) item_count,COALESCE(SUM(net_amount_rial),0) obligations_rial,COALESCE(SUM(CASE WHEN status='paid' THEN net_amount_rial ELSE 0 END),0) paid_rial,COALESCE(SUM(CASE WHEN status IN ('approved','in_batch','pending_review','reviewed') THEN net_amount_rial ELSE 0 END),0) remaining_rial FROM fin_royalty_items WHERE status NOT IN ('rejected','cancelled')`).first();
      const auditRows=await db.prepare("SELECT action,entity_id,actor_user_id,created_at FROM fin_audit_logs WHERE entity_type IN ('rate_card','rate_version','royalty') ORDER BY created_at DESC LIMIT 50").all();
      return json({ok:true,summary:r,audit:auditRows.results||[]});
    }
    if (path === "/api/finance/rates/draft-1405" && method === "GET") {
      if (!await permissionGranted(db,actor,"fin.view.summary") && !await permissionGranted(db,actor,"fin.rates.manage") && !await permissionGranted(db,actor,"fin.royalty.create")) return json({error:"برای مشاهده نرخ‌نامه‌ها مجوز مالی لازم است."},403);
      return json({ok:true,rate_card:RATE_CARD_1405_DRAFT,activation:"فقط با مصوبه واقعی شهرام فعال می‌شود."});
    }
    if (path === "/api/finance/rates/preview" && method === "POST") {
      if (!await permissionGranted(db,actor,"fin.view.summary") && !await permissionGranted(db,actor,"fin.rates.manage") && !await permissionGranted(db,actor,"fin.royalty.create")) return json({error:"برای پیش‌نمایش محاسبه حق‌التحریر مجوز مالی لازم است."},403);
      const result=calculateContentFee(await req.json());
      return json({ok:result.ok,preview:result,payment_created:false},result.ok?200:400);
    }
    if (path === "/api/finance/rates" && method === "POST") return createRateCard(req,db,actor);
    const rateVersionCreate=path.match(/^\/api\/finance\/rates\/([^/]+)\/versions$/);
    if(rateVersionCreate&&method==="POST")return createRateVersion(req,db,actor,decodeURIComponent(rateVersionCreate[1]));
    const rateItemCreate=path.match(/^\/api\/finance\/rates\/versions\/([^/]+)\/items$/);
    if(rateItemCreate&&method==="POST")return createRateItem(req,db,actor,Number(decodeURIComponent(rateItemCreate[1])));
    const rateVersionApprove=path.match(/^\/api\/finance\/rates\/versions\/([^/]+)\/approve$/);
    if(rateVersionApprove&&method==="POST")return approveRateVersion(db,actor,Number(decodeURIComponent(rateVersionApprove[1])),await req.json());
    if(path==="/api/finance/deductions"&&method==="GET"){
      const denied=await requirePermission(db,actor,"fin.view.summary");if(denied)return denied;
      const rows=await db.prepare("SELECT id,code,title,rule_type,value_integer,effective_from,effective_to,legal_basis,status,approved_by,created_by,created_at,applies_to FROM fin_deduction_rules ORDER BY effective_from DESC LIMIT 200").all();
      return json({ok:true,items:rows.results||[]});
    }
    if(path==="/api/finance/deductions"&&method==="POST")return createDeductionRule(req,db,actor);
    const deductionApprove=path.match(/^\/api\/finance\/deductions\/([^/]+)\/approve$/);
    if(deductionApprove&&method==="POST")return approveDeductionRule(db,actor,decodeURIComponent(deductionApprove[1]),await req.json());
    if (path === "/api/finance/rates" && method === "GET") {
      const canManageRates=await permissionGranted(db,actor,"fin.view.summary")||await permissionGranted(db,actor,"fin.rates.manage")||await permissionGranted(db,actor,"fin.royalty.create");
      const canSelfRates=await permissionGranted(db,actor,"fin.self.request")||await permissionGranted(db,actor,"fin.self.view");
      if (!canManageRates && !canSelfRates) return json({error:"برای مشاهده نرخ‌نامه مصوب مجوز لازم است."},403);
      const result = await db.prepare(
        `SELECT c.id,c.code,c.title,c.scope_type,c.scope_desk_id,c.status,v.id version_id,v.version_no,v.effective_from,v.effective_to,v.status version_status,
                i.id item_id,i.content_type,i.billing_unit,i.selection_basis,i.amount_rial,i.multiplier_ppm,i.is_enabled,i.item_code,i.title_fa,i.max_cap_rial,i.specialty_min_ppm,i.specialty_max_ppm,i.urgency_min_ppm,i.urgency_max_ppm,i.notes
         FROM fin_rate_cards c LEFT JOIN fin_rate_card_versions v ON v.rate_card_id=c.id
         LEFT JOIN fin_rate_card_items i ON i.rate_card_version_id=v.id
         WHERE (?=1 OR (c.status='approved' AND v.status='approved' AND i.is_enabled=1))
         ORDER BY c.created_at DESC,v.version_no DESC,i.content_type LIMIT 200`
      ).bind(canManageRates?1:0).all();
      return json({ ok: true, items: result.results || [] });
    }
    const staff = await financeStaffFetch(req, env, actor, { db, json, permissionGranted, requirePermission, audit });
    if (staff) return staff;
    const ops = await financeOpsFetch(req, env, actor, { db, json, permissionGranted, requirePermission, audit });
    if (ops) return ops;
    return json({ error: "مسیر مالی پیدا نشد." }, 404);
  } catch (error) {
    const message = String(error?.message || error);
    console.error("Finance API failure", message.slice(0, 300));
    if (message.includes("FIN_PAYMENT_SOD_APPROVAL")) return json({ error: "درخواست‌کننده نمی‌تواند پرداخت را تأیید کند." }, 409);
    if (message.includes("FIN_PAYMENT_SOD_RECORD")) return json({ error: "تأییدکننده نمی‌تواند تراکنش را ثبت کند." }, 409);
    if (message.includes("FIN_PAID_PAYMENT_IMMUTABLE")) return json({ error: "پرداخت قطعی قابل بازنویسی یا حذف نیست؛ سند اصلاحی ثبت کنید." }, 409);
    if (message.includes("FIN_BUDGET_LIMIT_EXCEEDED")) return json({ error: "اعتبار بودجه برای این عملیات کافی نیست." }, 409);
    if (message.includes("FIN_PETTY_CASH_INSUFFICIENT_BALANCE")) return json({ error: "مانده تنخواه برای پذیرش این هزینه کافی نیست." }, 409);
    if (message.includes("FIN_PAYMENT_SOURCE_NOT_APPROVED")) return json({ error: "سند مبدأ پرداخت تأییدشده نیست یا مبلغ با سند تطبیق ندارد." }, 409);
    if (message.includes("FIN_RATE_VERSION_OVERLAP")) return json({ error: "بازه اعتبار نسخه نرخ‌نامه هم‌پوشانی دارد." }, 409);
    if (message.includes("FIN_RATE_VERSION_REQUIRES_ITEMS")) return json({ error: "نسخه نرخ‌نامه بدون ردیف نرخ قابل تصویب نیست." }, 409);
    if (message.includes("FIN_RATE_APPROVAL_SOD") || message.includes("FIN_BUDGET_APPROVAL_SOD") || message.includes("FIN_CONTRACT_APPROVAL_SOD") || message.includes("FIN_DEDUCTION_APPROVAL_SOD") || message.includes("FIN_PETTY_CASH_APPROVAL_SOD")) return json({ error: "تفکیک وظایف رعایت نشده است؛ ثبت‌کننده یا متصدی نمی‌تواند همان سند را تصویب کند." }, 403);
    if (message.includes("FIN_ROYALTY_APPROVAL_SOD") || message.includes("FIN_EXPENSE_APPROVAL_SOD") || message.includes("FIN_REVENUE_VERIFICATION_SOD") || message.includes("FIN_CONTRIBUTOR_BANK_VERIFICATION_SOD")) return json({ error: "تفکیک وظایف رعایت نشده است؛ تأیید باید توسط فردی مستقل انجام شود." }, 403);
    if (message.includes("FIN_DEDUCTION_RULE_OVERLAP")) return json({ error: "قاعده کسور با بازه قاعده مصوب دیگری هم‌پوشانی دارد." }, 409);
    if (message.includes("FIN_RATE_VERSION_NOT_DRAFT")) return json({ error: "فقط ردیف‌های نسخه پیش‌نویس قابل تغییر هستند." }, 409);
    if (message.includes("UNIQUE constraint failed")) return json({ error: "این عملیات قبلاً ثبت شده است." }, 409);
    if (message.includes("FOREIGN KEY constraint failed")) return json({ error: "ارتباط سند مالی با اطلاعات پایه معتبر نیست." }, 400);
    return json({ error: "خطای داخلی در ماژول مالی رخ داد." }, 500);
  }
}
