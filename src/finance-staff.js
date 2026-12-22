// حقوق و دستمزد کارکنان و خبرنگاران فصل سوم
// پرونده پرسنلی، قرارداد و حکم حقوق، کارکرد ماهانه، محاسبه حقوق و کسورات مصوب،
// وام و مساعده، فیش حقوقی، لیست حقوق، سند حسابداری و مانده، گزارش و اصلاح.
// روی معماری مالی موجود ساخته شده است؛ هیچ پرداخت واقعی و هیچ کسور بدون مصوبه‌ای نیست.
import { notifyFinance, buildXlsx } from "./finance-ops.js";

const uid = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();
const clean = (v, max = 500) => typeof v === "string" ? v.trim().slice(0, max) : "";
const isPeriod = (v) => /^\d{4}-(0[1-9]|1[0-2])$/.test(v || "");
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "");
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toman = (rial) => Math.round(Number(rial || 0) / 10).toLocaleString("fa-IR") + " تومان";

function amountRial(body, rialField, tomanField) {
  if (body[rialField] !== undefined && body[rialField] !== null && body[rialField] !== "") {
    const n = Number(body[rialField]);
    return Number.isSafeInteger(n) && n >= 0 ? n : null;
  }
  if (tomanField && body[tomanField] !== undefined && body[tomanField] !== null && body[tomanField] !== "") {
    const n = Number(body[tomanField]);
    return Number.isSafeInteger(n) && n >= 0 ? n * 10 : null;
  }
  return null;
}
function monthBounds(period) {
  const [y, m] = period.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { start: `${period}-01`, end: `${period}-${String(last).padStart(2, "0")}`, days: last };
}
function overlapDays(from, to, bounds) {
  const start = from && from > bounds.start ? from : bounds.start;
  const end = to && to < bounds.end ? to : bounds.end;
  if (end < start) return 0;
  return Math.round((Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000) + 1;
}
const DEDUCTION_NOTE_NONE = "کسورات بیمه و مالیات: قاعده مصوب فعالی وجود ندارد؛ بدون مصوبه هیچ کسوری اعمال نشده و مبلغ کسورات بابت بیمه و مالیات صفر است.";

async function resolveUser(db, body, json) {
  const userId = clean(body.user_id, 100);
  if (userId) {
    const user = await db.prepare("SELECT id,display_name,email,status FROM users WHERE id=?").bind(userId).first();
    if (!user) return { error: json({ error: "کاربر موجود پیدا نشد؛ ساخت حساب از مسیر مالی انجام نمی‌شود. ابتدا کاربر را در مدیریت کاربران بسازید." }, 404) };
    return { user, created: false };
  }
  const email = clean(body.email, 200).toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))
    return { error: json({ error: "ایمیل کاربر موجود را وارد کنید؛ ساخت حساب و اعطای نقش از مسیر مالی انجام نمی‌شود." }, 400) };
  const existing = await db.prepare("SELECT id,display_name,email,status FROM users WHERE lower(email)=?").bind(email).first();
  if (!existing) return { error: json({ error: "کاربری با این ایمیل پیدا نشد؛ ساخت حساب از مسیر مالی انجام نمی‌شود. ابتدا کاربر را در مدیریت کاربران بسازید." }, 404) };
  return { user: existing, created: false };
}
function parseComponents(raw) {
  if (raw === undefined || raw === null || raw === "") return [];
  let list = raw;
  if (typeof raw === "string") { try { list = JSON.parse(raw); } catch { return null; } }
  if (!Array.isArray(list) || list.length > 30) return null;
  const out = [];
  for (const item of list) {
    const code = clean(item?.code, 60), title = clean(item?.title, 180);
    const amount = amountRial(item || {}, "amount_rial", "amount_toman");
    if (!code || !title || amount === null) return null;
    out.push({ code, title, amount_rial: amount });
  }
  return out;
}

// --- سند حسابداری ---
const ACCOUNTS = {
  salary_expense: ["6101", "هزینه حقوق و دستمزد"],
  salary_payable: ["2101", "حقوق و دستمزد پرداختنی"],
  insurance_payable: ["2102", "بیمه پرداختنی"],
  tax_payable: ["2103", "مالیات پرداختنی"],
  other_deductions_payable: ["2109", "سایر کسورات پرداختنی"],
  employee_loans: ["1201", "وام و مساعده کارکنان"],
  bank: ["1101", "بانک"]
};
function deductionAccount(code) {
  const c = String(code || "").toLowerCase();
  if (c.includes("insurance") || c.includes("bimeh")) return ACCOUNTS.insurance_payable;
  if (c.includes("tax") || c.includes("maliat")) return ACCOUNTS.tax_payable;
  if (c === "loan_installment" || c === "advance_installment") return ACCOUNTS.employee_loans;
  return ACCOUNTS.other_deductions_payable;
}
async function postJournal(db, actor, { period, documentType, documentId, description, lines, reversalOf = null }) {
  const existing = await db.prepare("SELECT id,entry_no FROM fin_journal_entries WHERE document_type=? AND document_id=? AND status='posted'")
    .bind(documentType, documentId).first();
  if (existing && !reversalOf) return existing;
  const cleanLines = lines.filter(l => Number(l.debit_rial || 0) > 0 || Number(l.credit_rial || 0) > 0);
  const debit = cleanLines.reduce((s, l) => s + Number(l.debit_rial || 0), 0);
  const credit = cleanLines.reduce((s, l) => s + Number(l.credit_rial || 0), 0);
  if (!cleanLines.length || debit !== credit || debit <= 0) return null;
  const id = uid(), at = nowIso();
  const entryNo = "JV-" + period.replace("-", "") + "-" + id.slice(0, 8).toUpperCase();
  const statements = [db.prepare(`INSERT INTO fin_journal_entries(id,entry_no,period,document_type,document_id,description,total_debit_rial,total_credit_rial,status,reversal_of,created_by,posted_by,posted_at,created_at)
    VALUES(?,?,?,?,?,?,?,?, 'posted',?,?,?,?,?)`)
    .bind(id, entryNo, period, documentType, documentId, description, debit, credit, reversalOf, actor?.id || null, actor?.id || null, at, at)];
  for (const line of cleanLines) {
    statements.push(db.prepare("INSERT INTO fin_journal_lines(id,entry_id,account_code,account_title,debit_rial,credit_rial,user_id,description) VALUES(?,?,?,?,?,?,?,?)")
      .bind(uid(), id, line.account_code, line.account_title, Number(line.debit_rial || 0), Number(line.credit_rial || 0), line.user_id || null, line.description || description));
  }
  await db.batch(statements);
  return { id, entry_no: entryNo };
}
async function reverseJournalFor(db, actor, documentType, documentId, reason) {
  const entry = await db.prepare("SELECT * FROM fin_journal_entries WHERE document_type=? AND document_id=? AND status='posted'")
    .bind(documentType, documentId).first();
  if (!entry) return null;
  const lines = await db.prepare("SELECT * FROM fin_journal_lines WHERE entry_id=?").bind(entry.id).all();
  const reversal = await postJournal(db, actor, {
    period: entry.period, documentType: documentType + "_reversal", documentId,
    description: "سند برگشتی " + entry.entry_no + " ـ " + reason,
    reversalOf: entry.id,
    lines: (lines.results || []).map(l => ({
      account_code: l.account_code, account_title: l.account_title,
      debit_rial: Number(l.credit_rial), credit_rial: Number(l.debit_rial),
      user_id: l.user_id, description: l.description
    }))
  });
  await db.prepare("UPDATE fin_journal_entries SET status='reversed' WHERE id=? AND status='posted'").bind(entry.id).run();
  return reversal;
}
// ثبت سند پرداخت حقوق هنگام ثبت تراکنش واقعی توسط مقام مجاز؛ پرداخت واقعی از این سامانه انجام نمی‌شود
export async function recordPayrollPaymentJournal(db, actor, payment) {
  if (!payment || payment.source_document_type !== "payroll") return null;
  const item = await db.prepare("SELECT id,user_id,period FROM fin_payroll_items WHERE id=?").bind(payment.source_document_id).first();
  if (!item) return null;
  return postJournal(db, actor, {
    period: item.period, documentType: "payroll_payment", documentId: payment.id,
    description: "پرداخت حقوق دوره " + item.period,
    lines: [
      { account_code: ACCOUNTS.salary_payable[0], account_title: ACCOUNTS.salary_payable[1], debit_rial: Number(payment.amount_rial), user_id: item.user_id },
      { account_code: ACCOUNTS.bank[0], account_title: ACCOUNTS.bank[1], credit_rial: Number(payment.amount_rial), user_id: item.user_id }
    ]
  });
}
async function issuePayrollPayslip(db, actor, item) {
  const lines = await db.prepare("SELECT line_kind,code,title,quantity,unit,amount_rial FROM fin_payroll_lines WHERE payroll_item_id=? ORDER BY line_kind DESC,code")
    .bind(item.id).all();
  const profile = await db.prepare("SELECT personnel_code,job_title FROM fin_contributor_profiles WHERE user_id=?").bind(item.user_id).first();
  const snapshot = {
    kind: "payroll", payroll_item_id: item.id, period: item.period,
    personnel_code: profile?.personnel_code || null, job_title: profile?.job_title || null,
    lines: lines.results || [],
    deductions_note: Number(item.deductions_amount_rial) > 0
      ? "کسورات فقط طبق قواعد و اسناد مصوب ثبت‌شده در ردیف‌های فیش اعمال شده است."
      : DEDUCTION_NOTE_NONE
  };
  const existing = await db.prepare("SELECT id FROM fin_payslips WHERE user_id=? AND period=? AND kind='payroll' AND status<>'cancelled'")
    .bind(item.user_id, item.period).first();
  if (existing) {
    await db.prepare("UPDATE fin_payslips SET item_count=1,gross_amount_rial=?,deductions_amount_rial=?,net_amount_rial=?,snapshot_json=?,status='issued' WHERE id=?")
      .bind(Number(item.gross_amount_rial), Number(item.deductions_amount_rial), Number(item.net_amount_rial), JSON.stringify(snapshot), existing.id).run();
    return existing.id;
  }
  const id = uid();
  await db.prepare(`INSERT INTO fin_payslips(id,user_id,period,batch_id,item_count,gross_amount_rial,deductions_amount_rial,net_amount_rial,paid_amount_rial,snapshot_json,status,kind,created_by,created_at)
    VALUES(?,?,?,NULL,1,?,?,?,0,?,'issued','payroll',?,?)`)
    .bind(id, item.user_id, item.period, Number(item.gross_amount_rial), Number(item.deductions_amount_rial),
      Number(item.net_amount_rial), JSON.stringify(snapshot), actor.id, nowIso()).run();
  return id;
}
async function payrollJournalLines(db, item) {
  const lines = await db.prepare("SELECT * FROM fin_payroll_lines WHERE payroll_item_id=? AND line_kind='deduction'").bind(item.id).all();
  const journal = [{
    account_code: ACCOUNTS.salary_expense[0], account_title: ACCOUNTS.salary_expense[1],
    debit_rial: Number(item.gross_amount_rial), user_id: item.user_id
  }, {
    account_code: ACCOUNTS.salary_payable[0], account_title: ACCOUNTS.salary_payable[1],
    credit_rial: Number(item.net_amount_rial), user_id: item.user_id
  }];
  const byAccount = new Map();
  for (const line of lines.results || []) {
    const [code, title] = deductionAccount(line.code);
    const key = code;
    if (!byAccount.has(key)) byAccount.set(key, { account_code: code, account_title: title, credit_rial: 0, user_id: item.user_id });
    byAccount.get(key).credit_rial += Number(line.amount_rial);
  }
  return [...journal, ...byAccount.values()];
}

// --- هزینه‌های اعضای افتخاری: ایاب‌وذهاب و مأموریت طبق دستورالعمل ---
export const HONORARY_EXPENSE_TYPES = {
  honorary_transport: "ایاب‌وذهاب عضو افتخاری",
  honorary_mission: "مأموریت عضو افتخاری",
  honorary_lodging: "اقامت مأموریت عضو افتخاری",
  honorary_food: "خوراک مأموریت عضو افتخاری",
  honorary_other: "سایر هزینه‌های مأموریت عضو افتخاری"
};
const EXPENSE_ACCOUNTS = {
  honorary_transport: ["6201", "هزینه ایاب‌وذهاب"],
  honorary_mission: ["6202", "هزینه مأموریت"],
  honorary_lodging: ["6203", "هزینه اقامت مأموریت"],
  honorary_food: ["6204", "هزینه خوراک مأموریت"],
  honorary_other: ["6209", "سایر هزینه‌های مأموریت"]
};
export async function recordExpenseJournal(db, actor, expense) {
  if (!expense || !HONORARY_EXPENSE_TYPES[expense.expense_type]) return null;
  const [code, title] = EXPENSE_ACCOUNTS[expense.expense_type];
  return postJournal(db, actor, {
    period: String(expense.incurred_on).slice(0, 7), documentType: "honorary_expense", documentId: expense.id,
    description: HONORARY_EXPENSE_TYPES[expense.expense_type] + " ـ " + expense.description,
    lines: [
      { account_code: code, account_title: title, debit_rial: Number(expense.amount_rial), user_id: expense.requested_by },
      { account_code: "2110", account_title: "هزینه‌های مأموریت پرداختنی", credit_rial: Number(expense.amount_rial), user_id: expense.requested_by }
    ]
  });
}
export async function recordExpensePaymentJournal(db, actor, payment) {
  if (!payment || payment.source_document_type !== "expense") return null;
  const expense = await db.prepare("SELECT * FROM fin_expenses WHERE id=?").bind(payment.source_document_id).first();
  if (!expense || !HONORARY_EXPENSE_TYPES[expense.expense_type]) return null;
  return postJournal(db, actor, {
    period: String(expense.incurred_on).slice(0, 7), documentType: "honorary_expense_payment", documentId: payment.id,
    description: "تسویه " + HONORARY_EXPENSE_TYPES[expense.expense_type],
    lines: [
      { account_code: "2110", account_title: "هزینه‌های مأموریت پرداختنی", debit_rial: Number(payment.amount_rial), user_id: expense.requested_by },
      { account_code: ACCOUNTS.bank[0], account_title: ACCOUNTS.bank[1], credit_rial: Number(payment.amount_rial), user_id: expense.requested_by }
    ]
  });
}
export async function issueExpenseSettlementReceipt(db, actor, expense) {
  if (!expense || !HONORARY_EXPENSE_TYPES[expense.expense_type]) return null;
  const existing = await db.prepare("SELECT id FROM fin_payslips WHERE kind='expense_settlement' AND snapshot_json LIKE ?")
    .bind('%"expense_id":"' + expense.id + '"%').first();
  if (existing) return existing.id;
  const id = uid(), period = String(expense.incurred_on).slice(0, 7);
  const snapshot = {
    kind: "expense_settlement", expense_id: expense.id, period,
    category: expense.expense_type, category_title: HONORARY_EXPENSE_TYPES[expense.expense_type],
    description: expense.description, incurred_on: expense.incurred_on,
    prior_approval_ref: expense.prior_approval_ref || null, receipt_ref: expense.receipt_ref || null,
    note: "رسید تسویه هزینه مأموریت عضو افتخاری طبق دستورالعمل؛ این مبلغ حق‌الزحمه نیست و همکاری افتخاری را تغییر نمی‌دهد."
  };
  await db.prepare(`INSERT INTO fin_payslips(id,user_id,period,batch_id,item_count,gross_amount_rial,deductions_amount_rial,net_amount_rial,paid_amount_rial,snapshot_json,status,kind,created_by,created_at)
    VALUES(?,?,?,NULL,1,?,0,?,0,?,'issued','expense_settlement',?,?)`)
    .bind(id, expense.requested_by, period, Number(expense.amount_rial), Number(expense.amount_rial),
      JSON.stringify(snapshot), actor.id, nowIso()).run();
  return id;
}

export async function financeStaffFetch(req, env, actor, ctx) {
  const { db, json, permissionGranted, requirePermission, audit } = ctx;
  const url = new URL(req.url), path = url.pathname, method = req.method;
  const body = async () => { try { return await req.json(); } catch { return {}; } };

  // ---------- خبرنگاران ----------
  if (path === "/api/finance/reporters" && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const rows = await db.prepare(`SELECT u.id user_id,u.display_name,u.status user_status,
      GROUP_CONCAT(DISTINCT r.title) role_titles,
      p.employment_status,p.employment_basis,p.personnel_code,p.job_title,p.desk_id,
      p.bank_account_verified_at,p.status profile_status,
      (SELECT COUNT(*) FROM fin_royalty_items ri WHERE ri.contributor_user_id=u.id AND ri.status NOT IN ('rejected','cancelled')) royalty_count,
      (SELECT COALESCE(SUM(ri.net_amount_rial),0) FROM fin_royalty_items ri WHERE ri.contributor_user_id=u.id AND ri.status NOT IN ('rejected','cancelled')) royalty_net_rial,
      (SELECT COUNT(*) FROM fin_payslips ps WHERE ps.user_id=u.id AND ps.kind='royalty' AND ps.status<>'cancelled') payslip_count
      FROM users u
      LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id
      LEFT JOIN fin_contributor_profiles p ON p.user_id=u.id
      WHERE EXISTS (SELECT 1 FROM user_roles ur2 JOIN roles r2 ON r2.id=ur2.role_id
                    WHERE ur2.user_id=u.id AND r2.code IN ('reporter','provincial_reporter'))
         OR (p.employment_status='paid' AND COALESCE(p.is_employee,0)=0 AND p.job_title LIKE 'خبرنگار%')
      GROUP BY u.id ORDER BY u.display_name`).all();
    return json({ ok: true, items: rows.results || [], count: (rows.results || []).length,
      registered_in: "پرونده مالی خبرنگار فقط برای کاربر موجود ساخته می‌شود؛ ساخت حساب و اعطای نقش از مسیر مالی انجام نمی‌شود." });
  }
  if (path === "/api/finance/reporters" && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const b = await body();
    const approvalRef = clean(b.approval_ref, 300);
    if (!approvalRef) return json({ error: "ثبت خبرنگار مستند جذب یا مصوبه می‌خواهد." }, 400);
    const roleCode = b.reporter_type === "provincial_reporter" ? "provincial_reporter" : "reporter";
    const resolved = await resolveUser(db, b, json); if (resolved.error) return resolved.error;
    const user = resolved.user, at = nowIso();
    await db.prepare(`INSERT INTO fin_contributor_profiles(user_id,employment_status,employment_basis,employment_approval_ref,personnel_code,job_title,desk_id,hired_on,status,updated_by,updated_at)
      VALUES(?,'paid',?,?,?,?,?,?,'active',?,?)
      ON CONFLICT(user_id) DO UPDATE SET employment_status='paid',employment_basis=excluded.employment_basis,
        employment_approval_ref=excluded.employment_approval_ref,
        personnel_code=COALESCE(excluded.personnel_code,fin_contributor_profiles.personnel_code),
        job_title=COALESCE(excluded.job_title,fin_contributor_profiles.job_title),
        desk_id=COALESCE(excluded.desk_id,fin_contributor_profiles.desk_id),
        hired_on=COALESCE(excluded.hired_on,fin_contributor_profiles.hired_on),
        status='active',updated_by=excluded.updated_by,updated_at=excluded.updated_at`)
      .bind(user.id, "خبرنگار فصل سوم ـ پرداخت بر اساس اثر طبق دستورالعمل جامع", approvalRef,
        clean(b.personnel_code, 60) || null, clean(b.job_title, 180) || (roleCode === "provincial_reporter" ? "خبرنگار استانی" : "خبرنگار"),
        clean(b.desk_id, 100) || null, isDate(b.hired_on) ? b.hired_on : null, actor.id, at).run();
    await audit(db, actor, "reporter_registered", "contributor_profile", user.id,
      { display_name: user.display_name, reporter_type: roleCode, approval_ref: approvalRef, account_created: resolved.created });
    await notifyFinance(db, user.id, "reporter_registered", "پرونده خبرنگاری شما ثبت شد",
      "برای مطالب منتشرشده خود می‌توانید از «مطالب و مبالغ من» درخواست حق‌التحریر ثبت کنید.", "contributor_profile", user.id);
    return json({ ok: true, user_id: user.id, display_name: user.display_name, reporter_type: roleCode,
      employment_status: "paid", account_created: resolved.created,
      note: "پرونده مالی و وضعیت مشمول حق‌الزحمه برای کاربر موجود ثبت شد؛ حساب یا نقش تازه‌ای ساخته نشد." }, 201);
  }

  // ---------- کارکنان و قرارداد و حکم حقوق ----------
  if (path === "/api/finance/employees" && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const rows = await db.prepare(`SELECT u.id user_id,u.display_name,u.status user_status,
      p.personnel_code,p.job_title,p.desk_id,d.title desk_title,p.contract_type,p.hired_on,
      p.monthly_salary_rial,p.employee_status,p.employment_status,p.contract_id,
      c.contract_no,c.status contract_status,c.starts_on contract_starts_on,c.ends_on contract_ends_on,
      (SELECT dc.id FROM fin_salary_decrees dc WHERE dc.user_id=u.id ORDER BY dc.created_at DESC LIMIT 1) decree_id,
      (SELECT dc.status FROM fin_salary_decrees dc WHERE dc.user_id=u.id ORDER BY dc.created_at DESC LIMIT 1) decree_status,
      (SELECT dc.decree_no FROM fin_salary_decrees dc WHERE dc.user_id=u.id ORDER BY dc.created_at DESC LIMIT 1) decree_no,
      (SELECT pi.period FROM fin_payroll_items pi WHERE pi.user_id=u.id AND pi.status<>'cancelled' ORDER BY pi.period DESC LIMIT 1) last_payroll_period,
      (SELECT pi.net_amount_rial FROM fin_payroll_items pi WHERE pi.user_id=u.id AND pi.status<>'cancelled' ORDER BY pi.period DESC LIMIT 1) last_payroll_net_rial
      FROM fin_contributor_profiles p JOIN users u ON u.id=p.user_id
      LEFT JOIN desks d ON d.id=p.desk_id LEFT JOIN fin_contracts c ON c.id=p.contract_id
      WHERE p.is_employee=1 ORDER BY u.display_name`).all();
    return json({ ok: true, items: rows.results || [], count: (rows.results || []).length });
  }
  if (path === "/api/finance/employees" && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const b = await body();
    const salary = amountRial(b, "monthly_salary_rial", "monthly_salary_toman");
    const components = parseComponents(b.components);
    const contractNo = clean(b.contract_no, 80), documentRef = clean(b.document_ref, 500), approvalRef = clean(b.approval_ref, 300);
    const startsOn = clean(b.starts_on || b.hired_on, 10), endsOn = clean(b.ends_on, 10) || null;
    const jobTitle = clean(b.job_title, 180);
    if (salary === null || salary <= 0 || components === null || !contractNo || !documentRef || !approvalRef || !jobTitle ||
        !isDate(startsOn) || (endsOn && (!isDate(endsOn) || endsOn < startsOn)))
      return json({ error: "سمت، حقوق ماهانه، شماره قرارداد، مستند قرارداد، مستند تصویب و تاریخ شروع معتبر لازم است." }, 400);
    const resolved = await resolveUser(db, b, json); if (resolved.error) return resolved.error;
    const user = resolved.user;
    const existing = await db.prepare("SELECT is_employee,employee_status FROM fin_contributor_profiles WHERE user_id=?").bind(user.id).first();
    if (existing?.is_employee && existing.employee_status === "active")
      return json({ error: "این شخص کارمند فعال است؛ برای تغییر حقوق حکم تازه ثبت کنید." }, 409);
    const monthlyTotal = salary + components.reduce((s, c) => s + c.amount_rial, 0);
    const contractId = uid(), decreeId = uid(), at = nowIso();
    const decreeNo = clean(b.decree_no, 80) || ("حکم-" + contractNo);
    try {
      await db.batch([
        db.prepare(`INSERT INTO fin_contracts(id,contract_no,title,counterparty_user_id,counterparty_name,subject,amount_rial,starts_on,ends_on,document_ref,status,created_by,created_at)
          VALUES(?,?,?,?,?,?,?,?,?,?,'draft',?,?)`)
          .bind(contractId, contractNo, "قرارداد کار " + user.display_name, user.id, user.display_name,
            "حقوق ماهانه " + jobTitle + " ـ مبلغ قرارداد، مجموع ماهانه حقوق و مزایای حکم است",
            monthlyTotal, startsOn, endsOn, documentRef, actor.id, at),
        db.prepare(`INSERT INTO fin_salary_decrees(id,user_id,contract_id,decree_no,effective_from,effective_to,base_salary_rial,components_json,approval_ref,status,created_by,created_at)
          VALUES(?,?,?,?,?,?,?,?,?,'draft',?,?)`)
          .bind(decreeId, user.id, contractId, decreeNo, startsOn, endsOn, salary, JSON.stringify(components), approvalRef, actor.id, at)
      ]);
    } catch (e) {
      if (String(e?.message || e).includes("UNIQUE")) return json({ error: "شماره قرارداد یا حکم قبلاً ثبت شده است." }, 409);
      throw e;
    }
    await db.prepare(`INSERT INTO fin_contributor_profiles(user_id,employment_status,employment_basis,employment_approval_ref,is_employee,employee_status,personnel_code,job_title,desk_id,contract_type,hired_on,monthly_salary_rial,contract_id,status,updated_by,updated_at)
      VALUES(?,'paid','کارکنان فصل سوم ـ حقوق ماهانه طبق قرارداد و حکم حقوق',?,1,'active',?,?,?,?,?,?,?, 'active',?,?)
      ON CONFLICT(user_id) DO UPDATE SET employment_status='paid',employment_basis=excluded.employment_basis,
        employment_approval_ref=excluded.employment_approval_ref,is_employee=1,employee_status='active',
        personnel_code=COALESCE(excluded.personnel_code,fin_contributor_profiles.personnel_code),
        job_title=excluded.job_title,desk_id=excluded.desk_id,contract_type=excluded.contract_type,
        hired_on=excluded.hired_on,monthly_salary_rial=excluded.monthly_salary_rial,contract_id=excluded.contract_id,
        status='active',updated_by=excluded.updated_by,updated_at=excluded.updated_at`)
      .bind(user.id, approvalRef, clean(b.personnel_code, 60) || null, jobTitle, clean(b.desk_id, 100) || null,
        clean(b.contract_type, 80) || "قرارداد کار", startsOn, salary, contractId, actor.id, at).run();
    await audit(db, actor, "employee_registered", "contributor_profile", user.id,
      { display_name: user.display_name, job_title: jobTitle, contract_no: contractNo, decree_no: decreeNo,
        monthly_total_rial: monthlyTotal, approval_ref: approvalRef, account_created: resolved.created });
    return json({ ok: true, user_id: user.id, display_name: user.display_name, contract_id: contractId,
      decree_id: decreeId, monthly_total_rial: monthlyTotal, account_created: resolved.created,
      next_steps: "قرارداد و حکم حقوق پیش‌نویس‌اند و باید توسط مقام مستقل از ثبت‌کننده تصویب شوند؛ تا تصویب، محاسبه حقوق انجام نمی‌شود.",
      note: "پرونده مالی کارمند برای کاربر موجود ثبت شد؛ حساب یا نقش تازه‌ای ساخته نشد." }, 201);
  }
  const employeeStatus = path.match(/^\/api\/finance\/employees\/([^/]+)\/status$/);
  if (employeeStatus && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const b = await body(), status = clean(b.employee_status, 20), approvalRef = clean(b.approval_ref, 300);
    if (!["active", "suspended", "terminated"].includes(status) || !approvalRef)
      return json({ error: "وضعیت معتبر و مستند تصویب لازم است." }, 400);
    const userId = decodeURIComponent(employeeStatus[1]);
    const result = await db.prepare("UPDATE fin_contributor_profiles SET employee_status=?,updated_by=?,updated_at=? WHERE user_id=? AND is_employee=1")
      .bind(status, actor.id, nowIso(), userId).run();
    if (!Number(result.meta?.changes || 0)) return json({ error: "کارمند پیدا نشد." }, 404);
    await audit(db, actor, "employee_status_changed", "contributor_profile", userId, { employee_status: status, approval_ref: approvalRef });
    return json({ ok: true, user_id: userId, employee_status: status });
  }
  const decreeCreate = path.match(/^\/api\/finance\/employees\/([^/]+)\/decrees$/);
  if (decreeCreate && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const b = await body(), userId = decodeURIComponent(decreeCreate[1]);
    const salary = amountRial(b, "base_salary_rial", "base_salary_toman");
    const components = parseComponents(b.components);
    const decreeNo = clean(b.decree_no, 80), approvalRef = clean(b.approval_ref, 300), from = clean(b.effective_from, 10);
    const to = clean(b.effective_to, 10) || null;
    if (salary === null || salary <= 0 || components === null || !decreeNo || !approvalRef || !isDate(from) || (to && to <= from))
      return json({ error: "شماره حکم، حقوق پایه، تاریخ اجرا و مستند تصویب لازم است." }, 400);
    const profile = await db.prepare("SELECT contract_id FROM fin_contributor_profiles WHERE user_id=? AND is_employee=1").bind(userId).first();
    if (!profile) return json({ error: "کارمند پیدا نشد." }, 404);
    const id = uid();
    try {
      await db.prepare(`INSERT INTO fin_salary_decrees(id,user_id,contract_id,decree_no,effective_from,effective_to,base_salary_rial,components_json,approval_ref,status,created_by,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,'draft',?,?)`)
        .bind(id, userId, clean(b.contract_id, 100) || profile.contract_id, decreeNo, from, to, salary,
          JSON.stringify(components), approvalRef, actor.id, nowIso()).run();
    } catch (e) {
      if (String(e?.message || e).includes("UNIQUE")) return json({ error: "شماره حکم برای این کارمند تکراری است." }, 409);
      throw e;
    }
    await audit(db, actor, "salary_decree_created", "salary_decree", id, { user_id: userId, decree_no: decreeNo, base_salary_rial: salary });
    return json({ ok: true, id, status: "draft", note: "حکم تازه تا تصویب مقام مستقل اجرا نمی‌شود." }, 201);
  }
  const decreeApprove = path.match(/^\/api\/finance\/decrees\/([^/]+)\/approve$/);
  if (decreeApprove && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.commitment.approve"); if (denied) return denied;
    const id = decodeURIComponent(decreeApprove[1]);
    const decree = await db.prepare("SELECT * FROM fin_salary_decrees WHERE id=?").bind(id).first();
    if (!decree) return json({ error: "حکم حقوق پیدا نشد." }, 404);
    if (decree.status !== "draft") return json({ error: "فقط حکم پیش‌نویس قابل تصویب است." }, 409);
    if (decree.created_by === actor.id) return json({ error: "ثبت‌کننده حکم نمی‌تواند همان حکم را تصویب کند." }, 403);
    const at = nowIso(), components = parseComponents(decree.components_json) || [];
    const monthlyTotal = Number(decree.base_salary_rial) + components.reduce((s, c) => s + c.amount_rial, 0);
    await db.batch([
      db.prepare("UPDATE fin_salary_decrees SET status='superseded' WHERE user_id=? AND status='approved' AND effective_from<=? AND id<>?")
        .bind(decree.user_id, decree.effective_from, id),
      db.prepare("UPDATE fin_salary_decrees SET status='approved',approved_by=?,approved_at=? WHERE id=? AND status='draft'")
        .bind(actor.id, at, id),
      db.prepare("UPDATE fin_contributor_profiles SET monthly_salary_rial=?,updated_by=?,updated_at=? WHERE user_id=?")
        .bind(Number(decree.base_salary_rial), actor.id, at, decree.user_id)
    ]);
    await audit(db, actor, "salary_decree_approved", "salary_decree", id,
      { user_id: decree.user_id, decree_no: decree.decree_no, monthly_total_rial: monthlyTotal });
    await notifyFinance(db, decree.user_id, "salary_decree_approved", "حکم حقوق شما تصویب شد", "حکم " + decree.decree_no, "salary_decree", id);
    return json({ ok: true, status: "approved", monthly_total_rial: monthlyTotal });
  }
  if (path === "/api/finance/decrees" && method === "GET") {
    const userId = clean(url.searchParams.get("user_id"), 100);
    const manager = await permissionGranted(db, actor, "fin.payroll.manage");
    if (!manager && userId && userId !== actor.id) return json({ error: "مجوز مشاهده حکم دیگران را ندارید." }, 403);
    const rows = await db.prepare(`SELECT dc.*,u.display_name FROM fin_salary_decrees dc JOIN users u ON u.id=dc.user_id
      WHERE (?='' OR dc.user_id=?) ORDER BY dc.effective_from DESC,dc.created_at DESC LIMIT 200`)
      .bind(manager ? userId : actor.id, manager ? userId : actor.id).all();
    return json({ ok: true, items: rows.results || [] });
  }

  // ---------- کارکرد ماهانه ----------
  const INPUT_TYPES = { overtime: "اضافه‌کاری", mission: "مأموریت", leave: "مرخصی بدون حقوق", absence: "غیبت", other_earning: "سایر مزایا", other_deduction: "سایر کسورات" };
  if (path === "/api/finance/payroll/inputs" && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const b = await body(), userId = clean(b.user_id, 100), period = clean(b.period, 7), type = clean(b.input_type, 40);
    const amount = amountRial(b, "amount_rial", "amount_toman");
    const quantity = Number(b.quantity ?? 0), approvalRef = clean(b.approval_ref, 300), reason = clean(b.reason, 800);
    if (!userId || !isPeriod(period) || !INPUT_TYPES[type] || amount === null || !Number.isFinite(quantity) || quantity < 0 || !reason)
      return json({ error: "کارمند، دوره، نوع کارکرد، مبلغ و شرح لازم است." }, 400);
    if (amount > 0 && !approvalRef)
      return json({ error: "مبلغ اضافه‌کاری، مأموریت یا کسور کارکرد فقط با مستند تصویب ثبت می‌شود؛ نرخ بدون مصوبه ساخته نمی‌شود." }, 400);
    const profile = await db.prepare("SELECT user_id FROM fin_contributor_profiles WHERE user_id=? AND is_employee=1").bind(userId).first();
    if (!profile) return json({ error: "کارمند پیدا نشد." }, 404);
    const id = uid();
    await db.prepare(`INSERT INTO fin_payroll_inputs(id,user_id,period,input_type,quantity,unit,amount_rial,reason,approval_ref,status,created_by,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,'draft',?,?)`)
      .bind(id, userId, period, type, quantity, clean(b.unit, 40), amount, reason, approvalRef || null, actor.id, nowIso()).run();
    await audit(db, actor, "payroll_input_created", "payroll_input", id, { user_id: userId, period, input_type: type, amount_rial: amount });
    return json({ ok: true, id, status: "draft", note: "کارکرد تا تأیید مستقل وارد محاسبه حقوق نمی‌شود." }, 201);
  }
  if (path === "/api/finance/payroll/inputs" && method === "GET") {
    const manager = await permissionGranted(db, actor, "fin.payroll.manage");
    const period = clean(url.searchParams.get("period"), 7), userId = clean(url.searchParams.get("user_id"), 100);
    if (!manager && userId && userId !== actor.id) return json({ error: "مجوز مشاهده کارکرد دیگران را ندارید." }, 403);
    const rows = await db.prepare(`SELECT i.*,u.display_name FROM fin_payroll_inputs i JOIN users u ON u.id=i.user_id
      WHERE (?=1 OR i.user_id=?) AND (?='' OR i.period=?) AND (?='' OR i.user_id=?)
      ORDER BY i.period DESC,i.created_at DESC LIMIT 300`)
      .bind(manager ? 1 : 0, actor.id, period, period, manager ? userId : "", manager ? userId : "").all();
    return json({ ok: true, items: (rows.results || []).map(r => ({ ...r, input_title: INPUT_TYPES[r.input_type] || r.input_type })) });
  }
  const inputAction = path.match(/^\/api\/finance\/payroll\/inputs\/([^/]+)\/(approve|reject)$/);
  if (inputAction && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.doc.review"); if (denied) return denied;
    const id = decodeURIComponent(inputAction[1]);
    const input = await db.prepare("SELECT * FROM fin_payroll_inputs WHERE id=?").bind(id).first();
    if (!input) return json({ error: "قلم کارکرد پیدا نشد." }, 404);
    if (input.status !== "draft") return json({ error: "این قلم کارکرد تعیین تکلیف شده است." }, 409);
    if (input.created_by === actor.id) return json({ error: "ثبت‌کننده کارکرد نمی‌تواند همان را تأیید کند." }, 403);
    const status = inputAction[2] === "approve" ? "approved" : "rejected";
    await db.prepare("UPDATE fin_payroll_inputs SET status=?,approved_by=?,approved_at=? WHERE id=? AND status='draft'")
      .bind(status, actor.id, nowIso(), id).run();
    await audit(db, actor, "payroll_input_" + status, "payroll_input", id, { user_id: input.user_id, period: input.period });
    return json({ ok: true, status });
  }

  // ---------- وام و مساعده ----------
  if (path === "/api/finance/payroll/loans" && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const b = await body(), userId = clean(b.user_id, 100);
    const principal = amountRial(b, "principal_rial", "principal_toman");
    const installment = amountRial(b, "installment_rial", "installment_toman");
    const starts = clean(b.starts_period, 7), approvalRef = clean(b.approval_ref, 300);
    const loanType = b.loan_type === "advance" ? "advance" : "loan";
    if (!userId || !principal || principal <= 0 || !installment || installment <= 0 || installment > principal ||
        !isPeriod(starts) || !approvalRef)
      return json({ error: "کارمند، اصل وام یا مساعده، قسط ماهانه، دوره شروع و مستند تصویب لازم است." }, 400);
    const profile = await db.prepare("SELECT user_id FROM fin_contributor_profiles WHERE user_id=? AND is_employee=1").bind(userId).first();
    if (!profile) return json({ error: "کارمند پیدا نشد." }, 404);
    const id = uid();
    await db.prepare(`INSERT INTO fin_payroll_loans(id,user_id,loan_type,principal_rial,installment_rial,remaining_rial,starts_period,approval_ref,status,created_by,created_at)
      VALUES(?,?,?,?,?,?,?,?, 'draft',?,?)`)
      .bind(id, userId, loanType, principal, installment, principal, starts, approvalRef, actor.id, nowIso()).run();
    await audit(db, actor, "payroll_loan_created", "payroll_loan", id, { user_id: userId, loan_type: loanType, principal_rial: principal });
    return json({ ok: true, id, status: "draft", note: "وام یا مساعده تا تصویب مستقل فعال و از حقوق کسر نمی‌شود." }, 201);
  }
  if (path === "/api/finance/payroll/loans" && method === "GET") {
    const manager = await permissionGranted(db, actor, "fin.payroll.manage");
    const rows = await db.prepare(`SELECT l.*,u.display_name FROM fin_payroll_loans l JOIN users u ON u.id=l.user_id
      WHERE (?=1 OR l.user_id=?) ORDER BY l.created_at DESC LIMIT 300`).bind(manager ? 1 : 0, actor.id).all();
    return json({ ok: true, items: rows.results || [] });
  }
  const loanApprove = path.match(/^\/api\/finance\/payroll\/loans\/([^/]+)\/approve$/);
  if (loanApprove && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.commitment.approve"); if (denied) return denied;
    const id = decodeURIComponent(loanApprove[1]);
    const loan = await db.prepare("SELECT * FROM fin_payroll_loans WHERE id=?").bind(id).first();
    if (!loan) return json({ error: "وام یا مساعده پیدا نشد." }, 404);
    if (loan.status !== "draft") return json({ error: "فقط سند پیش‌نویس قابل تصویب است." }, 409);
    if (loan.created_by === actor.id) return json({ error: "ثبت‌کننده وام نمی‌تواند همان را تصویب کند." }, 403);
    await db.prepare("UPDATE fin_payroll_loans SET status='active',approved_by=?,approved_at=? WHERE id=? AND status='draft'")
      .bind(actor.id, nowIso(), id).run();
    await audit(db, actor, "payroll_loan_approved", "payroll_loan", id, { user_id: loan.user_id });
    await notifyFinance(db, loan.user_id, "payroll_loan_approved", "وام یا مساعده شما تصویب شد",
      "قسط ماهانه از دوره " + loan.starts_period + " در فیش حقوقی درج می‌شود.", "payroll_loan", id);
    return json({ ok: true, status: "active" });
  }

  // ---------- محاسبه حقوق ماهانه ----------
  if (path === "/api/finance/payroll/calculate" && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const b = await body(), period = clean(b.period, 7), budgetId = clean(b.budget_id, 100) || null;
    const onlyUser = clean(b.user_id, 100);
    if (!isPeriod(period)) return json({ error: "دوره حقوق معتبر لازم است." }, 400);
    const bounds = monthBounds(period);
    let budget = null;
    if (budgetId) {
      budget = await db.prepare("SELECT id,status,approved_amount_rial FROM fin_budgets WHERE id=?").bind(budgetId).first();
      if (!budget || budget.status !== "approved") return json({ error: "تعهد حقوق فقط در چارچوب بودجه مصوب ثبت می‌شود." }, 409);
    }
    const employees = await db.prepare(`SELECT p.user_id,u.display_name,p.job_title,p.personnel_code,p.contract_id,
      c.contract_no,c.status contract_status,c.starts_on,c.ends_on
      FROM fin_contributor_profiles p JOIN users u ON u.id=p.user_id
      LEFT JOIN fin_contracts c ON c.id=p.contract_id
      WHERE p.is_employee=1 AND p.employee_status='active' AND (?='' OR p.user_id=?)
      ORDER BY u.display_name`).bind(onlyUser, onlyUser).all();
    const rules = await db.prepare(`SELECT id,code,title,rule_type,value_integer,legal_basis,applies_to
      FROM fin_deduction_rules WHERE status='approved' AND applies_to IN ('all','payroll')
      AND effective_from<=? AND (effective_to IS NULL OR effective_to>?) ORDER BY code`)
      .bind(bounds.end, bounds.start).all();
    const created = [], skipped = [];
    for (const emp of employees.results || []) {
      const skip = (reason) => skipped.push({ user_id: emp.user_id, display_name: emp.display_name, reason });
      const existing = await db.prepare("SELECT id,status FROM fin_payroll_items WHERE user_id=? AND period=? AND status<>'cancelled'")
        .bind(emp.user_id, period).first();
      if (existing) { skip("حقوق این دوره قبلاً محاسبه شده است (" + existing.status + ")."); continue; }
      if (!emp.contract_id || !["approved", "active"].includes(emp.contract_status)) {
        skip("قرارداد مصوب یا فعال ندارد؛ ابتدا قرارداد توسط مقام مستقل تصویب شود."); continue;
      }
      const decree = await db.prepare(`SELECT * FROM fin_salary_decrees WHERE user_id=? AND status='approved'
        AND effective_from<=? AND (effective_to IS NULL OR effective_to>?)
        ORDER BY effective_from DESC,created_at DESC LIMIT 1`).bind(emp.user_id, bounds.end, bounds.start).first();
      if (!decree) { skip("حکم حقوق مصوب مؤثر در این دوره ندارد."); continue; }
      const contractDays = overlapDays(emp.starts_on, emp.ends_on, bounds);
      const decreeDays = overlapDays(decree.effective_from, decree.effective_to, bounds);
      const days = Math.min(contractDays, decreeDays);
      if (days <= 0) { skip("قرارداد یا حکم در این دوره پوشش ندارد."); continue; }
      const prorate = (amount) => days >= bounds.days ? Number(amount) : Math.round(Number(amount) * days / bounds.days);
      const lines = [];
      lines.push({ line_kind: "earning", code: "base_salary", title: "حقوق پایه", quantity: days, unit: "روز",
        amount_rial: prorate(decree.base_salary_rial), source_type: "salary_decree", source_id: decree.id,
        snapshot: { decree_no: decree.decree_no, monthly_base_rial: Number(decree.base_salary_rial), days, month_days: bounds.days } });
      for (const comp of parseComponents(decree.components_json) || []) {
        lines.push({ line_kind: "earning", code: comp.code, title: comp.title, quantity: days, unit: "روز",
          amount_rial: prorate(comp.amount_rial), source_type: "salary_decree", source_id: decree.id,
          snapshot: { decree_no: decree.decree_no, monthly_amount_rial: comp.amount_rial, days, month_days: bounds.days } });
      }
      const inputs = await db.prepare("SELECT * FROM fin_payroll_inputs WHERE user_id=? AND period=? AND status='approved' ORDER BY created_at")
        .bind(emp.user_id, period).all();
      for (const input of inputs.results || []) {
        const earning = ["overtime", "mission", "other_earning"].includes(input.input_type);
        lines.push({ line_kind: earning ? "earning" : "deduction", code: input.input_type,
          title: INPUT_TYPES[input.input_type] || input.input_type, quantity: Number(input.quantity), unit: input.unit || "",
          amount_rial: Number(input.amount_rial), source_type: "payroll_input", source_id: input.id,
          snapshot: { reason: input.reason, approval_ref: input.approval_ref } });
      }
      const gross = lines.filter(l => l.line_kind === "earning").reduce((s, l) => s + l.amount_rial, 0);
      const inputDeductions = lines.filter(l => l.line_kind === "deduction").reduce((s, l) => s + l.amount_rial, 0);
      const deductionSnapshot = [];
      for (const rule of rules.results || []) {
        const amount = rule.rule_type === "fixed_rial" ? Number(rule.value_integer)
          : Math.round(gross * Number(rule.value_integer) / 10000);
        deductionSnapshot.push({ rule_id: rule.id, code: rule.code, title: rule.title, rule_type: rule.rule_type,
          value_integer: Number(rule.value_integer), amount_rial: amount, legal_basis: rule.legal_basis, applies_to: rule.applies_to });
        lines.push({ line_kind: "deduction", code: rule.code, title: rule.title, quantity: null, unit: "",
          amount_rial: amount, source_type: "deduction_rule", source_id: rule.id,
          snapshot: { legal_basis: rule.legal_basis, basis: "درصد از ناخالص حقوق دوره" } });
      }
      const loans = await db.prepare(`SELECT * FROM fin_payroll_loans WHERE user_id=? AND status='active'
        AND starts_period<=? AND remaining_rial>0 ORDER BY starts_period,created_at`).bind(emp.user_id, period).all();
      let deductionsSoFar = inputDeductions + deductionSnapshot.reduce((s, d) => s + d.amount_rial, 0);
      for (const loan of loans.results || []) {
        const amount = Math.min(Number(loan.installment_rial), Number(loan.remaining_rial), Math.max(0, gross - deductionsSoFar));
        if (amount <= 0) continue;
        deductionsSoFar += amount;
        lines.push({ line_kind: "deduction", code: loan.loan_type === "advance" ? "advance_installment" : "loan_installment",
          title: loan.loan_type === "advance" ? "قسط مساعده" : "قسط وام", quantity: null, unit: "",
          amount_rial: amount, source_type: "payroll_loan", source_id: loan.id,
          snapshot: { principal_rial: Number(loan.principal_rial), remaining_before_rial: Number(loan.remaining_rial), approval_ref: loan.approval_ref } });
      }
      const deductions = lines.filter(l => l.line_kind === "deduction").reduce((s, l) => s + l.amount_rial, 0);
      if (deductions > gross) { skip("مجموع کسورات از ناخالص حقوق بیشتر است؛ اقلام کارکرد و قواعد مصوب بازبینی شوند."); continue; }
      const net = gross - deductions, itemId = uid(), at = nowIso();
      const snapshot = {
        period, employee_name: emp.display_name, job_title: emp.job_title, personnel_code: emp.personnel_code,
        contract_no: emp.contract_no, decree_no: decree.decree_no, days, month_days: bounds.days,
        approved_deduction_rules: deductionSnapshot,
        deductions_note: deductionSnapshot.length
          ? "کسورات بیمه و مالیات فقط طبق قواعد مصوب درج‌شده اعمال شده است."
          : DEDUCTION_NOTE_NONE,
        loan_installments_applied_on_approval: true, real_payment_made: false, calculated_at: at
      };
      const statements = [db.prepare(`INSERT INTO fin_payroll_items(id,user_id,contract_id,decree_id,budget_id,period,gross_amount_rial,deductions_amount_rial,net_amount_rial,deduction_snapshot_json,calculation_snapshot_json,status,created_by,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,'calculated',?,?)`)
        .bind(itemId, emp.user_id, emp.contract_id, decree.id, budgetId, period, gross, deductions, net,
          JSON.stringify(deductionSnapshot), JSON.stringify(snapshot), actor.id, at)];
      for (const line of lines) {
        statements.push(db.prepare(`INSERT INTO fin_payroll_lines(id,payroll_item_id,line_kind,code,title,quantity,unit,amount_rial,source_type,source_id,snapshot_json,created_at)
          VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`)
          .bind(uid(), itemId, line.line_kind, line.code, line.title, line.quantity, line.unit,
            line.amount_rial, line.source_type, line.source_id, JSON.stringify(line.snapshot || {}), at));
      }
      for (const input of inputs.results || []) {
        statements.push(db.prepare("UPDATE fin_payroll_inputs SET status='used',payroll_item_id=? WHERE id=? AND status='approved'")
          .bind(itemId, input.id));
      }
      let commitmentId = null;
      if (budgetId) {
        commitmentId = uid();
        statements.push(db.prepare(`INSERT INTO fin_commitments(id,budget_id,contract_id,document_type,document_id,amount_rial,status,requested_by,reason,created_at)
          VALUES(?,?,?,'payroll',?,?, 'requested',?,?,?)`)
          .bind(commitmentId, budgetId, emp.contract_id, itemId, net, actor.id, "تعهد حقوق دوره " + period + " ـ " + emp.display_name, at));
        statements.push(db.prepare("UPDATE fin_payroll_items SET commitment_id=? WHERE id=?").bind(commitmentId, itemId));
      }
      await db.batch(statements);
      await audit(db, actor, "payroll_calculated", "payroll", itemId,
        { user_id: emp.user_id, period, gross_amount_rial: gross, deductions_amount_rial: deductions, net_amount_rial: net, commitment_id: commitmentId });
      created.push({ id: itemId, user_id: emp.user_id, display_name: emp.display_name, period,
        gross_amount_rial: gross, deductions_amount_rial: deductions, net_amount_rial: net, commitment_id: commitmentId });
    }
    return json({ ok: true, period, created, skipped,
      deductions_note: (rules.results || []).length ? "قواعد کسور مصوب فعال اعمال شد." : DEDUCTION_NOTE_NONE,
      real_payment_made: false }, created.length ? 201 : 200);
  }
  if (path === "/api/finance/payroll" && method === "GET") {
    const manager = await permissionGranted(db, actor, "fin.payroll.manage");
    const period = clean(url.searchParams.get("period"), 7), userId = clean(url.searchParams.get("user_id"), 100);
    if (!manager && userId && userId !== actor.id) return json({ error: "مجوز مشاهده حقوق دیگران را ندارید." }, 403);
    const rows = await db.prepare(`SELECT pi.*,u.display_name,p.personnel_code,p.job_title
      FROM fin_payroll_items pi JOIN users u ON u.id=pi.user_id
      LEFT JOIN fin_contributor_profiles p ON p.user_id=pi.user_id
      WHERE (?=1 OR pi.user_id=?) AND (?='' OR pi.period=?) AND (?='' OR pi.user_id=?)
      ORDER BY pi.period DESC,u.display_name LIMIT 500`)
      .bind(manager ? 1 : 0, actor.id, period, period, manager ? userId : "", manager ? userId : "").all();
    const items = [];
    for (const row of rows.results || []) {
      const lines = await db.prepare("SELECT line_kind,code,title,quantity,unit,amount_rial,source_type FROM fin_payroll_lines WHERE payroll_item_id=? ORDER BY line_kind DESC,code")
        .bind(row.id).all();
      items.push({ ...row, lines: lines.results || [] });
    }
    return json({ ok: true, items });
  }

  async function cancelPayrollItem(item, reason, { releaseInputs = true } = {}) {
    const wasApproved = ["approved", "in_batch"].includes(item.status);
    const snapshot = (() => { try { return JSON.parse(item.calculation_snapshot_json || "{}"); } catch { return {}; } })();
    if (wasApproved && !snapshot.loan_already_applied) {
      const loanLines = await db.prepare("SELECT source_id,amount_rial FROM fin_payroll_lines WHERE payroll_item_id=? AND source_type='payroll_loan'")
        .bind(item.id).all();
      for (const line of loanLines.results || []) {
        await db.prepare("UPDATE fin_payroll_loans SET remaining_rial=remaining_rial+?,status='active' WHERE id=?")
          .bind(Number(line.amount_rial), line.source_id).run();
      }
    }
    if (releaseInputs) {
      await db.prepare("UPDATE fin_payroll_inputs SET status='approved',payroll_item_id=NULL WHERE payroll_item_id=? AND status='used'")
        .bind(item.id).run();
    }
    if (item.commitment_id) {
      await db.prepare("UPDATE fin_commitments SET status=CASE WHEN status='requested' THEN 'rejected' WHEN status='approved' THEN 'released' ELSE status END WHERE id=?")
        .bind(item.commitment_id).run();
    }
    await db.prepare("UPDATE fin_payslips SET status='cancelled' WHERE user_id=? AND period=? AND kind='payroll' AND status<>'cancelled'")
      .bind(item.user_id, item.period).run();
    await reverseJournalFor(db, actor, "payroll", item.id, reason);
    await db.prepare("UPDATE fin_payroll_items SET status='cancelled' WHERE id=?").bind(item.id).run();
  }
  const payrollAction = path.match(/^\/api\/finance\/payroll\/([^/]+)\/(review|approve|cancel|correct)$/);
  if (payrollAction && method === "POST") {
    const id = decodeURIComponent(payrollAction[1]), action = payrollAction[2], b = await body();
    const item = await db.prepare("SELECT * FROM fin_payroll_items WHERE id=?").bind(id).first();
    if (!item) return json({ error: "محاسبه حقوق پیدا نشد." }, 404);
    if (action === "review") {
      const denied = await requirePermission(db, actor, "fin.doc.review"); if (denied) return denied;
      if (item.status !== "calculated") return json({ error: "این محاسبه در وضعیت قابل بررسی نیست." }, 409);
      if (item.created_by === actor.id) return json({ error: "محاسبه‌کننده نمی‌تواند همان حقوق را بررسی کند." }, 403);
      await db.prepare("UPDATE fin_payroll_items SET status='reviewed',reviewed_by=?,reviewed_at=? WHERE id=? AND status='calculated'")
        .bind(actor.id, nowIso(), id).run();
      await audit(db, actor, "payroll_reviewed", "payroll", id, { user_id: item.user_id, period: item.period });
      return json({ ok: true, status: "reviewed" });
    }
    if (action === "approve") {
      const denied = await requirePermission(db, actor, "fin.commitment.approve", null, Number(item.net_amount_rial)); if (denied) return denied;
      if (item.status !== "reviewed") return json({ error: "ابتدا محاسبه باید توسط بررسی‌کننده مستقل بررسی شود." }, 409);
      if (item.created_by === actor.id || item.reviewed_by === actor.id)
        return json({ error: "محاسبه‌کننده یا بررسی‌کننده نمی‌تواند همان حقوق را تصویب کند." }, 403);
      const at = nowIso();
      await db.prepare("UPDATE fin_payroll_items SET status='approved',approved_by=?,approved_at=? WHERE id=? AND status='reviewed'")
        .bind(actor.id, at, id).run();
      const approvedItem = { ...item, status: "approved" };
      const snapshot = (() => { try { return JSON.parse(item.calculation_snapshot_json || "{}"); } catch { return {}; } })();
      if (!snapshot.loan_already_applied) {
        const loanLines = await db.prepare("SELECT source_id,amount_rial FROM fin_payroll_lines WHERE payroll_item_id=? AND source_type='payroll_loan'")
          .bind(id).all();
        for (const line of loanLines.results || []) {
          await db.prepare(`UPDATE fin_payroll_loans SET remaining_rial=MAX(0,remaining_rial-?),
            status=CASE WHEN remaining_rial-?<=0 THEN 'settled' ELSE 'active' END WHERE id=?`)
            .bind(Number(line.amount_rial), Number(line.amount_rial), line.source_id).run();
        }
      }
      const payslipId = await issuePayrollPayslip(db, actor, approvedItem);
      const journal = await postJournal(db, actor, {
        period: item.period, documentType: "payroll", documentId: id,
        description: "سند حسابداری حقوق دوره " + item.period,
        lines: await payrollJournalLines(db, approvedItem)
      });
      await audit(db, actor, "payroll_approved", "payroll", id,
        { user_id: item.user_id, period: item.period, net_amount_rial: Number(item.net_amount_rial), payslip_id: payslipId, journal_entry_no: journal?.entry_no || null });
      await notifyFinance(db, item.user_id, "payroll_payslip_issued", "فیش حقوقی شما صادر شد",
        "دوره " + item.period + " ـ خالص " + toman(item.net_amount_rial), "payslip", payslipId);
      return json({ ok: true, status: "approved", payslip_id: payslipId, journal_entry_no: journal?.entry_no || null,
        note: "فیش حقوقی صادر و سند حسابداری ثبت شد؛ پرداخت واقعی انجام نشده است." });
    }
    if (action === "cancel") {
      const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
      const reason = clean(b.reason, 800);
      if (reason.length < 8) return json({ error: "دلیل لغو محاسبه حقوق لازم است." }, 400);
      if (!["calculated", "reviewed", "approved"].includes(item.status))
        return json({ error: "حقوق واردشده به دسته پرداخت یا پرداخت‌شده لغو نمی‌شود؛ از سند اصلاحی و اعتراض استفاده کنید." }, 409);
      await cancelPayrollItem(item, reason);
      await audit(db, actor, "payroll_cancelled", "payroll", id, { user_id: item.user_id, period: item.period, reason });
      return json({ ok: true, status: "cancelled" });
    }
    // اصلاح با سند اصلاحی: نسخه قبلی برگشت می‌خورد و محاسبه تازه برای بررسی و تصویب ساخته می‌شود
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const reason = clean(b.reason, 800), approvalRef = clean(b.approval_ref, 300);
    const correctedGross = amountRial(b, "corrected_gross_rial", "corrected_gross_toman");
    const correctedDeductions = amountRial(b, "corrected_deductions_rial", "corrected_deductions_toman");
    if (reason.length < 8 || !approvalRef || (correctedGross === null && correctedDeductions === null))
      return json({ error: "دلیل اصلاح، مستند تصویب و مبلغ اصلاح‌شده ناخالص یا کسورات لازم است." }, 400);
    if (["in_batch", "paid"].includes(item.status))
      return json({ error: "حقوق پرداخت‌شده یا واردشده به دسته پرداخت مستقیم اصلاح نمی‌شود؛ اعتراض ثبت و سند اصلاحی دوره بعد صادر شود." }, 409);
    const gross = correctedGross ?? Number(item.gross_amount_rial);
    const deductions = correctedDeductions ?? Number(item.deductions_amount_rial);
    if (deductions > gross) return json({ error: "کسورات اصلاح‌شده از ناخالص بیشتر است." }, 400);
    const oldLines = await db.prepare("SELECT * FROM fin_payroll_lines WHERE payroll_item_id=?").bind(id).all();
    const wasApproved = item.status === "approved";
    const newId = uid(), at = nowIso();
    const snapshot = (() => { try { return JSON.parse(item.calculation_snapshot_json || "{}"); } catch { return {}; } })();
    snapshot.correction = { correction_of: id, reason, approval_ref: approvalRef, corrected_at: at };
    if (wasApproved) snapshot.loan_already_applied = true;
    await db.prepare(`INSERT INTO fin_document_revisions(id,document_type,document_id,revision_no,previous_snapshot_json,revised_snapshot_json,reason,revised_by,created_at)
      VALUES(?,'payroll',?,COALESCE((SELECT MAX(revision_no) FROM fin_document_revisions WHERE document_type='payroll' AND document_id=?),0)+1,?,?,?,?,?)`)
      .bind(uid(), id, id, JSON.stringify({ gross_amount_rial: Number(item.gross_amount_rial), deductions_amount_rial: Number(item.deductions_amount_rial), net_amount_rial: Number(item.net_amount_rial), status: item.status }),
        JSON.stringify({ gross_amount_rial: gross, deductions_amount_rial: deductions, net_amount_rial: gross - deductions, approval_ref: approvalRef }),
        reason, actor.id, at).run();
    await cancelPayrollItem(item, "اصلاح حقوق: " + reason, { releaseInputs: false });
    await db.prepare(`INSERT INTO fin_payroll_items(id,user_id,contract_id,decree_id,budget_id,period,gross_amount_rial,deductions_amount_rial,net_amount_rial,deduction_snapshot_json,calculation_snapshot_json,status,correction_of,created_by,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,'calculated',?,?,?)`)
      .bind(newId, item.user_id, item.contract_id, item.decree_id, item.budget_id, item.period, gross, deductions,
        gross - deductions, item.deduction_snapshot_json, JSON.stringify(snapshot), id, actor.id, at).run();
    for (const line of oldLines.results || []) {
      await db.prepare(`INSERT INTO fin_payroll_lines(id,payroll_item_id,line_kind,code,title,quantity,unit,amount_rial,source_type,source_id,snapshot_json,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`)
        .bind(uid(), newId, line.line_kind, line.code, line.title, line.quantity, line.unit,
          Number(line.amount_rial), line.source_type, line.source_id, line.snapshot_json, at).run();
    }
    const grossDiff = gross - Number(item.gross_amount_rial);
    if (grossDiff !== 0) {
      await db.prepare(`INSERT INTO fin_payroll_lines(id,payroll_item_id,line_kind,code,title,amount_rial,source_type,snapshot_json,created_at)
        VALUES(?,?,?,?,?,?, 'correction',?,?)`)
        .bind(uid(), newId, grossDiff > 0 ? "earning" : "deduction", "correction_gross",
          grossDiff > 0 ? "اصلاح افزایشی ناخالص" : "اصلاح کاهشی ناخالص", Math.abs(grossDiff),
          JSON.stringify({ reason, approval_ref: approvalRef }), at).run();
    }
    const dedDiff = deductions - Number(item.deductions_amount_rial);
    if (dedDiff !== 0) {
      await db.prepare(`INSERT INTO fin_payroll_lines(id,payroll_item_id,line_kind,code,title,amount_rial,source_type,snapshot_json,created_at)
        VALUES(?,?,?,?,?,?, 'correction',?,?)`)
        .bind(uid(), newId, dedDiff > 0 ? "deduction" : "earning", "correction_deductions",
          dedDiff > 0 ? "اصلاح افزایشی کسورات" : "اصلاح کاهشی کسورات", Math.abs(dedDiff),
          JSON.stringify({ reason, approval_ref: approvalRef }), at).run();
    }
    await db.prepare("UPDATE fin_payroll_inputs SET payroll_item_id=? WHERE payroll_item_id=?").bind(newId, id).run();
    if (item.budget_id) {
      const commitmentId = uid();
      await db.prepare(`INSERT INTO fin_commitments(id,budget_id,contract_id,document_type,document_id,amount_rial,status,requested_by,reason,created_at)
        VALUES(?,?,?,'payroll',?,?, 'requested',?,?,?)`)
        .bind(commitmentId, item.budget_id, item.contract_id, newId, gross - deductions, actor.id,
          "تعهد اصلاحی حقوق دوره " + item.period, at).run();
      await db.prepare("UPDATE fin_payroll_items SET commitment_id=? WHERE id=?").bind(commitmentId, newId).run();
    }
    await audit(db, actor, "payroll_corrected", "payroll", newId,
      { correction_of: id, user_id: item.user_id, period: item.period, reason, approval_ref: approvalRef });
    await notifyFinance(db, item.user_id, "payroll_corrected", "فیش حقوقی شما اصلاح شد",
      "محاسبه اصلاحی دوره " + item.period + " برای بررسی و تصویب ثبت شد.", "payroll", newId);
    return json({ ok: true, id: newId, status: "calculated", correction_of: id,
      note: "سند اصلاحی ثبت و نسخه قبلی برگشت خورد؛ محاسبه تازه نیازمند بررسی و تصویب مستقل است." }, 201);
  }

  // ---------- دسته پرداخت حقوق ----------
  if (path === "/api/finance/payroll/batch" && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payment.request"); if (denied) return denied;
    const b = await body(), period = clean(b.period, 7);
    if (!isPeriod(period)) return json({ error: "دوره حقوق معتبر لازم است." }, 400);
    const key = clean(req.headers.get("Idempotency-Key"), 120);
    if (key.length < 12) return json({ error: "برای ساخت دسته پرداخت حقوق، کلید یکتای درخواست لازم است." }, 400);
    const existingKey = await db.prepare("SELECT response_body_json,status FROM fin_idempotency_keys WHERE actor_id=? AND operation_type='payroll_batch.create' AND idempotency_key=?")
      .bind(actor.id, key).first();
    if (existingKey?.status === "completed" && existingKey.response_body_json) {
      try { return json(JSON.parse(existingKey.response_body_json)); } catch {}
    }
    const items = await db.prepare("SELECT * FROM fin_payroll_items WHERE period=? AND status='approved' AND net_amount_rial>0 ORDER BY created_at LIMIT 101")
      .bind(period).all();
    const rows = items.results || [];
    if (!rows.length) return json({ error: "در این دوره حقوق تصویب‌شده‌ای برای دسته پرداخت وجود ندارد." }, 409);
    if (rows.length > 100) return json({ error: "هر دسته پرداخت حقوق حداکثر ۱۰۰ نفر دارد." }, 409);
    const bounds = monthBounds(period), batchId = uid(), at = nowIso();
    const batchNo = "SAL-" + period.replace("-", "") + "-" + batchId.slice(0, 8).toUpperCase();
    const total = rows.reduce((s, r) => s + Number(r.net_amount_rial), 0);
    const response = { ok: true, id: batchId, batch_no: batchNo, period, item_count: rows.length, total_amount_rial: total, status: "under_review", real_payment_made: false };
    const statements = [
      db.prepare("INSERT INTO fin_payment_batches(id,batch_no,period_start,period_end,total_amount_rial,item_count,status,created_by,created_at) VALUES(?,?,?,?,?,?,'under_review',?,?)")
        .bind(batchId, batchNo, bounds.start, bounds.end, total, rows.length, actor.id, at),
      db.prepare(`INSERT INTO fin_idempotency_keys(actor_id,operation_type,idempotency_key,request_hash,status,response_status,response_body_json,created_at,updated_at)
        VALUES(?,'payroll_batch.create',?,?,'completed',201,?,?,?)
        ON CONFLICT(actor_id,operation_type,idempotency_key) DO UPDATE SET status='completed',response_body_json=excluded.response_body_json,updated_at=excluded.updated_at`)
        .bind(actor.id, key, period, JSON.stringify(response), at, at)
    ];
    for (const item of rows) {
      const paymentId = uid();
      statements.push(db.prepare("INSERT INTO fin_payments(id,batch_id,payee_user_id,source_document_type,source_document_id,amount_rial,status,requested_by,currency_input,created_at) VALUES(?,?,?,'payroll',?,?,'requested',?,'IRR',?)")
        .bind(paymentId, batchId, item.user_id, item.id, Number(item.net_amount_rial), actor.id, at));
      statements.push(db.prepare("INSERT INTO fin_payment_batch_items(batch_id,payment_id,amount_rial) VALUES(?,?,?)")
        .bind(batchId, paymentId, Number(item.net_amount_rial)));
      statements.push(db.prepare("UPDATE fin_payroll_items SET status='in_batch' WHERE id=? AND status='approved'").bind(item.id));
      statements.push(db.prepare("UPDATE fin_payslips SET batch_id=? WHERE user_id=? AND period=? AND kind='payroll' AND status<>'cancelled'")
        .bind(batchId, item.user_id, period));
    }
    await db.batch(statements);
    await audit(db, actor, "payroll_batch_created", "payment_batch", batchId, { batch_no: batchNo, period, item_count: rows.length, total_amount_rial: total });
    return json(response, 201);
  }

  // ---------- گزارش حقوق ماهانه، دوره‌ای و سالانه ----------
  if (path === "/api/finance/reports/payroll" && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const period = clean(url.searchParams.get("period"), 7), year = clean(url.searchParams.get("year"), 4);
    const from = clean(url.searchParams.get("from"), 7), to = clean(url.searchParams.get("to"), 7);
    let fromPeriod = "", toPeriod = "";
    if (isPeriod(period)) { fromPeriod = period; toPeriod = period; }
    else if (/^\d{4}$/.test(year)) { fromPeriod = year + "-01"; toPeriod = year + "-12"; }
    else if (isPeriod(from) && isPeriod(to) && to >= from) { fromPeriod = from; toPeriod = to; }
    else return json({ error: "دوره (period)، سال (year) یا بازه دوره‌ای (from و to) لازم است." }, 400);
    const rows = await db.prepare(`SELECT pi.period,pi.user_id,u.display_name,p.personnel_code,p.job_title,
      pi.gross_amount_rial,pi.deductions_amount_rial,pi.net_amount_rial,pi.status,
      (SELECT pay.status FROM fin_payments pay WHERE pay.source_document_type='payroll' AND pay.source_document_id=pi.id LIMIT 1) payment_status
      FROM fin_payroll_items pi JOIN users u ON u.id=pi.user_id
      LEFT JOIN fin_contributor_profiles p ON p.user_id=pi.user_id
      WHERE pi.period BETWEEN ? AND ? AND pi.status<>'cancelled' ORDER BY pi.period,u.display_name`)
      .bind(fromPeriod, toPeriod).all();
    const items = rows.results || [];
    const totals = items.reduce((t, r) => ({
      gross: t.gross + Number(r.gross_amount_rial), deductions: t.deductions + Number(r.deductions_amount_rial),
      net: t.net + Number(r.net_amount_rial),
      paid: t.paid + (r.payment_status === "paid" ? Number(r.net_amount_rial) : 0)
    }), { gross: 0, deductions: 0, net: 0, paid: 0 });
    const byPeriod = {};
    for (const r of items) {
      byPeriod[r.period] = byPeriod[r.period] || { period: r.period, count: 0, gross: 0, deductions: 0, net: 0, paid: 0 };
      const g = byPeriod[r.period]; g.count++;
      g.gross += Number(r.gross_amount_rial); g.deductions += Number(r.deductions_amount_rial);
      g.net += Number(r.net_amount_rial); g.paid += r.payment_status === "paid" ? Number(r.net_amount_rial) : 0;
    }
    const loans = await db.prepare("SELECT COUNT(*) count,COALESCE(SUM(remaining_rial),0) remaining FROM fin_payroll_loans WHERE status='active'").first();
    const rules = await db.prepare("SELECT COUNT(*) count FROM fin_deduction_rules WHERE status='approved' AND applies_to IN ('all','payroll')").first();
    const payable = await db.prepare(`SELECT COALESCE(SUM(l.credit_rial-l.debit_rial),0) balance
      FROM fin_journal_lines l JOIN fin_journal_entries e ON e.id=l.entry_id
      WHERE l.account_code='2101' AND e.status='posted'`).first();
    return json({ ok: true, from_period: fromPeriod, to_period: toPeriod, items,
      totals_rial: { ...totals, remaining: totals.net - totals.paid },
      by_period: Object.values(byPeriod),
      outstanding_loans: { count: Number(loans?.count || 0), remaining_rial: Number(loans?.remaining || 0) },
      salary_payable_balance_rial: Number(payable?.balance || 0),
      deductions_note: Number(rules?.count || 0) > 0 ? "قواعد کسور مصوب فعال است." : DEDUCTION_NOTE_NONE });
  }
  if (path === "/api/finance/reports/payroll.xlsx" && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.reports.confidential"); if (denied) return denied;
    const period = clean(url.searchParams.get("period"), 7);
    if (!isPeriod(period)) return json({ error: "دوره لیست حقوق معتبر لازم است." }, 400);
    const rows = await db.prepare(`SELECT u.display_name,p.personnel_code,p.job_title,pi.gross_amount_rial,pi.deductions_amount_rial,pi.net_amount_rial,pi.status
      FROM fin_payroll_items pi JOIN users u ON u.id=pi.user_id LEFT JOIN fin_contributor_profiles p ON p.user_id=pi.user_id
      WHERE pi.period=? AND pi.status<>'cancelled' ORDER BY u.display_name`).bind(period).all();
    const statusFa = { calculated: "محاسبه‌شده", reviewed: "بررسی‌شده", approved: "تصویب‌شده", in_batch: "در دسته پرداخت", paid: "پرداخت‌شده", cancelled: "لغوشده" };
    const periodFa = (() => { try { return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { calendar: "persian", timeZone: "Asia/Tehran", month: "long", year: "numeric" }).format(new Date(period + "-15T12:00:00Z")); } catch { return ""; } })();
    const sheet = [["نام کارمند", "کد پرسنلی", "سمت", "دوره", "ناخالص (تومان)", "کسورات (تومان)", "خالص (تومان)", "وضعیت"],
      ...(rows.results || []).map(r => [r.display_name, r.personnel_code || "", r.job_title || "", periodFa,
        Math.round(Number(r.gross_amount_rial) / 10), Math.round(Number(r.deductions_amount_rial) / 10),
        Math.round(Number(r.net_amount_rial) / 10), statusFa[r.status] || "نامشخص"])];
    await audit(db, actor, "payroll_report_exported_xlsx", "finance", "payroll", { period, rows: sheet.length - 1 });
    return new Response(buildXlsx(sheet), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": 'attachment; filename="fasl3-payroll-' + period + '.xlsx"', "cache-control": "no-store" } });
  }
  const historyMatch = path.match(/^\/api\/finance\/employees\/([^/]+)\/history$/);
  if (historyMatch && method === "GET") {
    const userId = decodeURIComponent(historyMatch[1]);
    const manager = await permissionGranted(db, actor, "fin.payroll.manage");
    if (!manager && userId !== actor.id) return json({ error: "مجوز مشاهده سابقه دیگران را ندارید." }, 403);
    const [profile, contracts, decrees, payroll, payslips, loans, inputs, disputes] = await Promise.all([
      db.prepare(`SELECT u.display_name,u.status user_status,p.personnel_code,p.job_title,p.contract_type,p.hired_on,
        p.employee_status,p.employment_status,p.monthly_salary_rial FROM users u
        LEFT JOIN fin_contributor_profiles p ON p.user_id=u.id WHERE u.id=?`).bind(userId).first(),
      db.prepare("SELECT id,contract_no,title,amount_rial,starts_on,ends_on,status FROM fin_contracts WHERE counterparty_user_id=? ORDER BY created_at DESC").bind(userId).all(),
      db.prepare("SELECT id,decree_no,effective_from,effective_to,base_salary_rial,components_json,status FROM fin_salary_decrees WHERE user_id=? ORDER BY effective_from DESC").bind(userId).all(),
      db.prepare("SELECT id,period,gross_amount_rial,deductions_amount_rial,net_amount_rial,status FROM fin_payroll_items WHERE user_id=? ORDER BY period DESC").bind(userId).all(),
      db.prepare("SELECT id,period,kind,item_count,gross_amount_rial,deductions_amount_rial,net_amount_rial,paid_amount_rial,status FROM fin_payslips WHERE user_id=? ORDER BY period DESC,created_at DESC").bind(userId).all(),
      db.prepare("SELECT id,loan_type,principal_rial,installment_rial,remaining_rial,starts_period,status FROM fin_payroll_loans WHERE user_id=? ORDER BY created_at DESC").bind(userId).all(),
      db.prepare("SELECT id,period,input_type,quantity,unit,amount_rial,status FROM fin_payroll_inputs WHERE user_id=? ORDER BY period DESC,created_at DESC LIMIT 100").bind(userId).all(),
      db.prepare("SELECT id,document_type,document_id,subject,status,created_at FROM fin_disputes WHERE opened_by=? ORDER BY created_at DESC").bind(userId).all()
    ]);
    if (!profile) return json({ error: "کارمند پیدا نشد." }, 404);
    return json({ ok: true, profile, contracts: contracts.results || [], decrees: decrees.results || [],
      payroll: payroll.results || [], payslips: payslips.results || [], loans: loans.results || [],
      inputs: inputs.results || [], disputes: disputes.results || [] });
  }

  // ---------- سند حسابداری و مانده ----------
  if (path === "/api/finance/journal" && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const period = clean(url.searchParams.get("period"), 7);
    const entries = await db.prepare(`SELECT * FROM fin_journal_entries WHERE (?='' OR period=?)
      ORDER BY created_at DESC LIMIT 200`).bind(period, period).all();
    const items = [];
    for (const entry of entries.results || []) {
      const lines = await db.prepare("SELECT account_code,account_title,debit_rial,credit_rial,user_id,description FROM fin_journal_lines WHERE entry_id=?")
        .bind(entry.id).all();
      items.push({ ...entry, lines: lines.results || [] });
    }
    return json({ ok: true, items });
  }
  if (path === "/api/finance/journal/balances" && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.payroll.manage"); if (denied) return denied;
    const rows = await db.prepare(`SELECT l.account_code,l.account_title,
      SUM(l.debit_rial) debit_rial,SUM(l.credit_rial) credit_rial,SUM(l.debit_rial-l.credit_rial) balance_rial
      FROM fin_journal_lines l JOIN fin_journal_entries e ON e.id=l.entry_id
      WHERE e.status='posted' GROUP BY l.account_code,l.account_title ORDER BY l.account_code`).all();
    return json({ ok: true, items: rows.results || [],
      note: "مانده مثبت یعنی مانده بدهکار و مانده منفی یعنی مانده بستانکار؛ سند برگشتی مانده سند اصلی را خنثی می‌کند." });
  }

  // ---------- هزینه‌های اعضای افتخاری ----------
  if (path === "/api/finance/my/expense-options" && method === "GET") {
    if (!await permissionGranted(db, actor, "fin.expense.self.request") && !await permissionGranted(db, actor, "fin.expense.create") &&
        !await permissionGranted(db, actor, "fin.view.summary"))
      return json({ error: "برای مشاهده گزینه‌های ثبت هزینه مجوز لازم است." }, 403);
    const budgets = await db.prepare("SELECT id,title FROM fin_budgets WHERE status='approved' ORDER BY created_at DESC LIMIT 50").all();
    return json({ ok: true, categories: HONORARY_EXPENSE_TYPES, budgets: budgets.results || [],
      note: "هزینه ایاب‌وذهاب و مأموریت عضو افتخاری طبق دستورالعمل با تأیید قبلی و مستندات تسویه می‌شود و حق‌الزحمه نیست." });
  }
  if (path === "/api/finance/my/expenses" && method === "POST") {
    const allowed = await permissionGranted(db, actor, "fin.expense.self.request") ||
      await permissionGranted(db, actor, "fin.view.summary");
    if (!allowed) return json({ error: "برای ثبت هزینه مأموریت خود مجوز لازم است." }, 403);
    const b = await body();
    const priorApproval = clean(b.prior_approval_ref, 300);
    if (!priorApproval) return json({ error: "تأیید قبلی مأموریت یا هزینه طبق دستورالعمل لازم است." }, 400);
    const budgetId = clean(b.budget_id, 100) || null;
    if (budgetId) {
      const budget = await db.prepare("SELECT id,status FROM fin_budgets WHERE id=?").bind(budgetId).first();
      if (!budget || budget.status !== "approved") return json({ error: "بودجه انتخاب‌شده مصوب نیست." }, 409);
    }
    const rawItems = Array.isArray(b.items) && b.items.length ? b.items : [b];
    if (rawItems.length > 30) return json({ error: "در هر درخواست حداکثر ۳۰ قلم هزینه ثبت می‌شود." }, 400);
    const groupId = uid(), at = nowIso(), created = [];
    for (const raw of rawItems) {
      const category = clean(raw.category || raw.expense_type, 60);
      const amount = amountRial(raw || {}, "amount_rial", "amount_toman");
      const incurredOn = clean(raw.incurred_on, 10), description = clean(raw.description, 1200);
      const documentId = clean(raw.archive_document_id || raw.document_id, 100) || null;
      const noDocExplanation = clean(raw.no_document_explanation, 1200);
      if (!HONORARY_EXPENSE_TYPES[category] || !amount || amount <= 0 || !isDate(incurredOn) || description.length < 5)
        return json({ error: "برای هر قلم هزینه، نوع هزینه، مبلغ، تاریخ و شرح لازم است." }, 400);
      if (!documentId && noDocExplanation.length < 10)
        return json({ error: "قلم هزینه بدون سند فقط با توضیح روشن در فیلد «توضیح هزینه بدون سند» ثبت می‌شود.", category }, 400);
      let document = null;
      if (documentId) {
        document = await db.prepare("SELECT id,title,doc_type,file_name,uploaded_by FROM fin_documents_archive WHERE id=?")
          .bind(documentId).first();
        if (!document) return json({ error: "سند بارگذاری‌شده پیدا نشد." }, 404);
        const manager = await permissionGranted(db, actor, "fin.documents.archive");
        if (document.uploaded_by !== actor.id && !manager)
          return json({ error: "سند هزینه باید متعلق به درخواست‌کننده باشد." }, 403);
      }
      const id = uid();
      await db.prepare(`INSERT INTO fin_expenses(id,budget_id,desk_id,expense_type,description,amount_rial,incurred_on,receipt_ref,status,requested_by,created_at,prior_approval_ref,archive_document_id,expense_group_id,document_type,document_amount_rial,document_date,no_document_explanation)
        VALUES(?,?,?,?,?,?,?,?, 'requested',?,?,?,?,?,?,?,?,?)`)
        .bind(id, budgetId, clean(b.desk_id, 100) || null, category, description, amount, incurredOn,
          document ? "archive:" + document.id : clean(raw.receipt_ref, 500) || null, actor.id, at, priorApproval,
          documentId, groupId, clean(raw.document_type, 80) || (document ? document.doc_type : null),
          amountRial(raw || {}, "document_amount_rial", "document_amount_toman"),
          isDate(raw.document_date) ? raw.document_date : null,
          documentId ? null : noDocExplanation).run();
      created.push({ id, category, amount_rial: amount, has_document: Boolean(documentId),
        no_document_explanation: documentId ? null : noDocExplanation });
    }
    await audit(db, actor, "honorary_expense_requested", "expense_group", groupId,
      { items: created.length, total_rial: created.reduce((s, x) => s + x.amount_rial, 0), prior_approval_ref: priorApproval });
    return json({ ok: true, group_id: groupId, items: created, status: "requested",
      note: "درخواست هزینه ثبت شد و در انتظار بررسی و تأیید مدیر مالی است؛ پرداخت واقعی انجام نشده و این مبلغ حق‌الزحمه نیست." }, 201);
  }
  if ((path === "/api/finance/my/expenses" || path === "/api/finance/honorary-expenses") && method === "GET") {
    const managerView = path === "/api/finance/honorary-expenses";
    if (managerView) {
      const denied = await requirePermission(db, actor, "fin.doc.review"); if (denied) return denied;
    }
    const rows = await db.prepare(`SELECT e.id,e.expense_group_id,e.expense_type,e.description,e.amount_rial,e.incurred_on,
      e.receipt_ref,e.status,e.requested_by,u.display_name requester_name,e.prior_approval_ref,
      e.archive_document_id,e.document_type,e.document_amount_rial,e.document_date,e.no_document_explanation,
      doc.title document_title,doc.file_name document_file_name,
      (SELECT pay.status FROM fin_payments pay WHERE pay.source_document_type='expense' AND pay.source_document_id=e.id LIMIT 1) payment_status,
      p.employment_status
      FROM fin_expenses e JOIN users u ON u.id=e.requested_by
      LEFT JOIN fin_documents_archive doc ON doc.id=e.archive_document_id
      LEFT JOIN fin_contributor_profiles p ON p.user_id=e.requested_by
      WHERE e.expense_type IN ('honorary_transport','honorary_mission','honorary_lodging','honorary_food','honorary_other')
      AND (?=1 OR e.requested_by=?) ORDER BY e.created_at DESC LIMIT 300`)
      .bind(managerView ? 1 : 0, actor.id).all();
    const items = (rows.results || []).map(r => ({ ...r,
      category_title: HONORARY_EXPENSE_TYPES[r.expense_type] || r.expense_type,
      has_document: Boolean(r.archive_document_id),
      document_download_path: r.archive_document_id ? "/api/finance/documents/" + r.archive_document_id + "/download" : null,
      is_honorary_fee: false }));
    return json({ ok: true, items,
      total_rial: items.reduce((s, x) => s + Number(x.amount_rial), 0),
      note: "هزینه‌های ایاب‌وذهاب و مأموریت اعضای افتخاری جدا از حق‌التحریر و حقوق است." });
  }

  // ---------- مشاهده شخصی و فیش چاپی ----------
  if (path === "/api/finance/my/payroll" && method === "GET") {
    const allowed = await permissionGranted(db, actor, "fin.self.view") || await permissionGranted(db, actor, "fin.view.summary");
    if (!allowed) return json({ error: "برای مشاهده فیش حقوقی خود مجوز لازم است." }, 403);
    const [profile, payroll, decrees, loans, inputs] = await Promise.all([
      db.prepare(`SELECT personnel_code,job_title,contract_type,hired_on,employee_status,employment_status,monthly_salary_rial
        FROM fin_contributor_profiles WHERE user_id=?`).bind(actor.id).first(),
      db.prepare("SELECT id,period,gross_amount_rial,deductions_amount_rial,net_amount_rial,status FROM fin_payroll_items WHERE user_id=? AND status<>'cancelled' ORDER BY period DESC LIMIT 36").bind(actor.id).all(),
      db.prepare("SELECT id,decree_no,effective_from,effective_to,base_salary_rial,components_json,status FROM fin_salary_decrees WHERE user_id=? ORDER BY effective_from DESC").bind(actor.id).all(),
      db.prepare("SELECT id,loan_type,principal_rial,installment_rial,remaining_rial,starts_period,status FROM fin_payroll_loans WHERE user_id=? ORDER BY created_at DESC").bind(actor.id).all(),
      db.prepare("SELECT id,period,input_type,quantity,unit,amount_rial,status FROM fin_payroll_inputs WHERE user_id=? ORDER BY period DESC LIMIT 100").bind(actor.id).all()
    ]);
    const items = [];
    for (const row of payroll.results || []) {
      const lines = await db.prepare("SELECT line_kind,code,title,quantity,unit,amount_rial FROM fin_payroll_lines WHERE payroll_item_id=? ORDER BY line_kind DESC,code")
        .bind(row.id).all();
      items.push({ ...row, lines: lines.results || [] });
    }
    return json({ ok: true, profile: profile || null, payroll: items, decrees: decrees.results || [],
      loans: loans.results || [], inputs: inputs.results || [] });
  }
  const printMatch = path.match(/^\/api\/finance\/payslips\/([^/]+)\/print$/);
  if ((path === "/api/finance/my/payslip/print" || printMatch) && method === "GET") {
    const manager = await permissionGranted(db, actor, "fin.payroll.manage");
    let slip = null;
    if (printMatch) {
      slip = await db.prepare("SELECT ps.*,u.display_name FROM fin_payslips ps JOIN users u ON u.id=ps.user_id WHERE ps.id=?")
        .bind(decodeURIComponent(printMatch[1])).first();
      if (!slip || (!manager && slip.user_id !== actor.id)) return json({ error: "فیش پیدا نشد." }, 404);
    } else {
      const period = clean(url.searchParams.get("period"), 7), kind = clean(url.searchParams.get("kind"), 40) || "payroll";
      const userId = manager && clean(url.searchParams.get("user_id"), 100) ? clean(url.searchParams.get("user_id"), 100) : actor.id;
      if (!isPeriod(period)) return json({ error: "دوره فیش معتبر لازم است." }, 400);
      slip = await db.prepare(`SELECT ps.*,u.display_name FROM fin_payslips ps JOIN users u ON u.id=ps.user_id
        WHERE ps.user_id=? AND ps.period=? AND ps.kind=? AND ps.status<>'cancelled' ORDER BY ps.created_at DESC LIMIT 1`)
        .bind(userId, period, kind).first();
      if (!slip) return json({ error: "فیش این دوره صادر نشده است." }, 404);
    }
    const snapshot = (() => { try { return JSON.parse(slip.snapshot_json || "{}"); } catch { return {}; } })();
    const kindTitle = slip.kind === "payroll" ? "فیش حقوقی کارمند"
      : slip.kind === "expense_settlement" ? "رسید تسویه هزینه مأموریت عضو افتخاری" : "فیش تسویه حق‌التحریر خبرنگار";
    const faDigits = (v) => String(v ?? "").replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
    const faPeriod = (v) => { try { return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { calendar: "persian", timeZone: "Asia/Tehran", month: "long", year: "numeric" }).format(new Date(String(v) + "-15T12:00:00Z")); } catch { return faDigits(v); } };
    const faDate = (v) => { try { return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { calendar: "persian", timeZone: "Asia/Tehran", dateStyle: "medium" }).format(new Date(v)); } catch { return ""; } };
    const statusFa = { issued: "صادرشده", paid: "پرداخت‌شده", approved: "تصویب‌شده", calculated: "محاسبه‌شده",
      reviewed: "بررسی‌شده", cancelled: "لغوشده", pending: "در انتظار" }[slip.status] || slip.status;
    const lines = Array.isArray(snapshot.lines) ? snapshot.lines : [];
    const lineRows = lines.map(l => `<tr><td>${esc(l.title)}</td><td>${l.line_kind === "deduction" ? "کسورات" : "مزایا و حقوق"}</td><td>${esc(toman(l.amount_rial))}</td></tr>`).join("");
    const items = Array.isArray(snapshot.items) ? snapshot.items : [];
    const itemRows = items.map(x => `<tr><td>${esc(x.title || "مطلب منتشرشده")}</td><td>${esc(faDate(x.published_at))}</td><td>${esc(toman(x.gross_amount_rial))}</td><td>${esc(toman(x.deductions_amount_rial))}</td><td>${esc(toman(x.net_amount_rial))}</td></tr>`).join("");
    const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<title>${esc(kindTitle)} ـ ${esc(faPeriod(slip.period))}</title>
<style>@font-face{font-family:"Vazirmatn";src:url("/fonts/Vazirmatn.ttf") format("truetype");font-weight:100 900}
body{font-family:Vazirmatn,Tahoma,sans-serif;margin:28px;color:#16283f}
header{background:linear-gradient(135deg,#01294e,#013765);color:#fff;border-bottom:3px solid #daa521;border-radius:14px;padding:16px 20px;margin-bottom:18px}
header h1{margin:0;font-size:19px}header p{margin:4px 0 0;color:#cfe0ef;font-size:12px}
.actions{margin-bottom:14px;display:flex;gap:10px}
button{border:1px solid #dbe4ef;border-radius:11px;padding:9px 18px;background:#daa521;color:#2c2100;font:inherit;font-weight:700;cursor:pointer}
button.ghost{background:#fff;color:#013765}
table{width:100%;border-collapse:collapse;margin:14px 0}th,td{border:1px solid #dbe4ef;padding:9px;text-align:right}
thead th{background:#013765;color:#fff}.total{font-weight:bold;background:#f2f6fb}.muted{color:#64748c;font-size:12px}
.meta{display:flex;gap:18px;flex-wrap:wrap}.meta div{background:#f2f6fb;border:1px solid #dbe4ef;border-radius:11px;padding:8px 14px}
@page{size:A4;margin:14mm}@media print{.actions{display:none}body{margin:0}}</style></head><body>
<header><h1>پایگاه خبری فصل سوم</h1><p>مدیریت مالی ـ ${esc(kindTitle)}</p></header>
<div class="actions"><button onclick="window.print()">چاپ فیش</button><button class="ghost" onclick="window.print()">ذخیره PDF</button></div>
<div class="meta"><div>نام: <strong>${esc(slip.display_name)}</strong></div><div>دوره: ${esc(faPeriod(slip.period))}</div>
<div>وضعیت: ${esc(statusFa)}</div><div>تعداد قلم: ${esc(faDigits(slip.item_count))}</div>
${snapshot.personnel_code ? `<div>کد پرسنلی: ${esc(faDigits(snapshot.personnel_code))}</div>` : ""}
${snapshot.job_title ? `<div>سمت: ${esc(snapshot.job_title)}</div>` : ""}
${snapshot.batch_no ? `<div>شماره دسته تسویه: ${esc(faDigits(snapshot.batch_no))}</div>` : ""}</div>
${snapshot.category_title ? `<p>${esc(snapshot.category_title)} ـ ${esc(snapshot.description || "")}</p>` : ""}
${lineRows ? `<table><thead><tr><th>قلم</th><th>نوع</th><th>مبلغ</th></tr></thead><tbody>${lineRows}</tbody></table>` : ""}
${itemRows ? `<table><thead><tr><th>مطلب منتشرشده</th><th>تاریخ انتشار</th><th>ناخالص</th><th>کسورات</th><th>خالص</th></tr></thead><tbody>${itemRows}</tbody></table>` : ""}
<table><tbody>
<tr><td>ناخالص</td><td>${esc(toman(slip.gross_amount_rial))}</td></tr>
<tr><td>کسورات</td><td>${esc(toman(slip.deductions_amount_rial))}</td></tr>
<tr class="total"><td>خالص قابل پرداخت</td><td>${esc(toman(slip.net_amount_rial))}</td></tr>
<tr><td>پرداخت‌شده ثبت‌شده</td><td>${esc(toman(slip.paid_amount_rial))}</td></tr>
</tbody></table>
<p class="muted">${esc(snapshot.deductions_note || snapshot.note || "")}</p>
<p class="muted">این فیش در سامانه مدیریت مالی فصل سوم صادر شده است؛ پرداخت واقعی فقط با تراکنش بانکی و شماره پیگیری ثبت می‌شود.</p>
</body></html>`;
    return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
  }
  return null;
}
