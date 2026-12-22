import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { financeFetch } from "../src/finance.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

function d1(db) {
  const wrap = (sql, binds = []) => ({
    bind: (...args) => wrap(sql, args),
    async first() { return db.prepare(sql).get(...binds) ?? null; },
    async all() { return { results: db.prepare(sql).all(...binds) }; },
    async run() { const r = db.prepare(sql).run(...binds); return { meta: { changes: Number(r.changes) } }; },
    _sql: sql, _binds: binds
  });
  return {
    prepare: (sql) => wrap(sql),
    async batch(statements) {
      const out = [];
      db.exec("BEGIN");
      try {
        for (const st of statements) out.push(await st.run());
        db.exec("COMMIT");
      } catch (e) { db.exec("ROLLBACK"); throw e; }
      return out;
    }
  };
}

function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../migrations/0001_editorial_core.sql"));
  db.exec(read("../migrations/0011_organization_structure.sql"));
  db.exec(read("../finance/migrations/0001_finance_core.sql"));
  db.exec(read("../migrations/0172_finance_rate_card_1405_draft.sql").split("\n").filter(l => !l.startsWith("ALTER TABLE")).join("\n"));
  const now = new Date().toISOString();
  db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES('49041eae-6a2f-4a83-96e4-97320c1a9e4a','مدیر ارشد نمونه','u-admin@example.ir','active',?,?)").run(now, now);
  db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT '49041eae-6a2f-4a83-96e4-97320c1a9e4a',id FROM roles WHERE code='admin'").run();
  db.exec(read("../migrations/0173_finance_rate_card_1405_approved.sql"));
  db.exec(read("../migrations/0174_finance_full_access_managers.sql"));
  db.exec(read("../migrations/0175_finance_full_access_development_manager.sql"));
  db.exec(read("../migrations/0176_finance_operational_completion.sql"));
  for (const [id, name, role] of [
    ["u-manager", "مدیر مالی نمونه", "finance_support_manager"],
    ["u-manager2", "مدیر مالی دوم", "finance_manager"],
    ["u-editor", "دبیر افتخاری نمونه", "desk_editor"]
  ]) {
    db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES(?,?,?,'active',?,?)")
      .run(id, name, id + "@example.ir", now, now);
    db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE code=?").run(id, role);
  }
  db.exec(read("../migrations/0177_finance_honorary_collaboration.sql"));
  db.exec(read("../migrations/0179_finance_staff_payroll.sql"));
  db.exec(`INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_key)
    SELECT r.id,p.code,'global','*' FROM roles r CROSS JOIN fin_permissions p
    WHERE r.code IN ('finance_support_manager','finance_manager','admin')`);
  const env = { DB: d1(db), FINANCE_VAULT_KEY: "test-vault-key-at-least-32-characters-long" };
  const actor = (id, roles) => ({ id, roles });
  const call = async (path, method, body, who, headers = {}) => {
    const req = new Request("https://faslesevom.ir" + path, {
      method, headers: { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const res = await financeFetch(req, env, who);
    const text = await res.text();
    let data = null; try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, text, headers: res.headers };
  };
  return { db, env, actor, call };
}

test("reporter registry: names, role and paid profile; no reporter before registration", async () => {
  const { db, actor, call } = setup();
  const manager = actor("u-manager", ["finance_support_manager"]);
  const editor = actor("u-editor", ["desk_editor"]);
  let r = await call("/api/finance/reporters", "GET", undefined, manager);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.count, 0);
  r = await call("/api/finance/reporters", "GET", undefined, editor);
  assert.equal(r.status, 403);
  r = await call("/api/finance/reporters", "POST",
    { display_name: "خبرنگار نمونه", email: "reporter@example.ir", reporter_type: "provincial_reporter" }, manager);
  assert.equal(r.status, 400); // بدون مستند جذب
  // ساخت حساب و نقش از مسیر مالی حذف شده است: کاربر ناموجود پرونده نمی‌گیرد
  r = await call("/api/finance/reporters", "POST",
    { display_name: "خبرنگار نمونه", email: "reporter@example.ir", reporter_type: "provincial_reporter",
      personnel_code: "R-001", approval_ref: "مصوبه جذب نمونه" }, manager);
  assert.equal(r.status, 404, r.text);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM users WHERE email='reporter@example.ir'").get().c, 0);
  // کاربر اول در مدیریت کاربران ساخته می‌شود (بدون نقش خبرنگاری)، بعد پرونده مالی می‌گیرد
  const now = new Date().toISOString();
  db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES('u-reporter-new','خبرنگار نمونه','reporter@example.ir','active',?,?)")
    .run(now, now);
  r = await call("/api/finance/reporters", "POST",
    { display_name: "خبرنگار نمونه", email: "reporter@example.ir", reporter_type: "provincial_reporter",
      personnel_code: "R-001", approval_ref: "مصوبه جذب نمونه" }, manager);
  assert.equal(r.status, 201, r.text);
  assert.equal(r.data.account_created, false);
  const reporterId = r.data.user_id;
  assert.equal(reporterId, "u-reporter-new");
  // مسیر مالی نقش هم اعطا نمی‌کند
  assert.equal(db.prepare("SELECT COUNT(*) c FROM user_roles WHERE user_id='u-reporter-new'").get().c, 0);
  r = await call("/api/finance/reporters", "GET", undefined, manager);
  assert.equal(r.data.count, 1);
  assert.equal(r.data.items[0].display_name, "خبرنگار نمونه");
  assert.equal(r.data.items[0].employment_status, "paid");
  r = await call("/api/finance/my/overview", "GET", undefined, actor(reporterId, ["provincial_reporter"]));
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.employment.eligible, true);
});

test("full payroll flow: employee, contract, decree, inputs, loan, journal, payslip, batch, report, correction", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);
  const manager = actor("u-manager", ["finance_support_manager"]);
  const manager2 = actor("u-manager2", ["finance_manager"]);

  // بودجه مصوب برای تعهد حقوق
  let r = await call("/api/finance/budgets", "POST",
    { code: "SAL-1405", title: "بودجه حقوق", fiscal_year: 1405, period_start: "2026-01-01",
      period_end: "2027-12-31", approved_amount_rial: 100000000000 }, manager);
  assert.equal(r.status, 201, r.text);
  const budgetId = r.data.id;
  r = await call(`/api/finance/budgets/${budgetId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);

  // ثبت کارمند و قرارداد و حکم؛ حساب کارمند اول در مدیریت کاربران ساخته شده است
  const userNow = new Date().toISOString();
  db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES('u-employee-new','کارمند نمونه','employee@example.ir','active',?,?)")
    .run(userNow, userNow);
  r = await call("/api/finance/employees", "POST",
    { display_name: "کارمند نمونه", email: "employee@example.ir", job_title: "کارشناس تحریریه",
      personnel_code: "E-001", monthly_salary_toman: 50000000,
      components: [{ code: "fixed_allowance", title: "مزایای ثابت", amount_toman: 5000000 }],
      contract_no: "EMP-001", contract_type: "قرارداد کار", starts_on: "2026-01-01",
      document_ref: "سند قرارداد نمونه", approval_ref: "مصوبه حقوق نمونه" }, manager);
  assert.equal(r.status, 201, r.text);
  assert.equal(r.data.account_created, false);
  const employeeId = r.data.user_id, contractId = r.data.contract_id, decreeId = r.data.decree_id;
  assert.equal(employeeId, "u-employee-new");
  assert.equal(db.prepare("SELECT COUNT(*) c FROM user_roles WHERE user_id='u-employee-new'").get().c, 0);
  const employee = actor(employeeId, ["employee"]);

  // محاسبه پیش از تصویب قرارداد و حکم انجام نمی‌شود
  r = await call("/api/finance/payroll/calculate", "POST", { period: "2026-12", budget_id: budgetId }, manager);
  assert.equal(r.data.created.length, 0);
  assert.equal(r.data.skipped.length, 1);

  // تصویب مستقل قرارداد و حکم؛ ثبت‌کننده نمی‌تواند تصویب کند
  r = await call(`/api/finance/contracts/${contractId}/approve`, "POST", {}, manager);
  assert.equal(r.status, 409);
  r = await call(`/api/finance/contracts/${contractId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);
  r = await call(`/api/finance/decrees/${decreeId}/approve`, "POST", {}, manager);
  assert.equal(r.status, 403);
  r = await call(`/api/finance/decrees/${decreeId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);

  // کارکرد ماهانه: اضافه‌کاری و غیبت، فقط با مستند و تأیید مستقل
  r = await call("/api/finance/payroll/inputs", "POST",
    { user_id: employeeId, period: "2026-12", input_type: "overtime", quantity: 10, unit: "ساعت",
      amount_toman: 2000000, reason: "اضافه‌کاری پوشش خبر" }, manager);
  assert.equal(r.status, 400); // بدون مستند تصویب مبلغ
  for (const input of [
    { input_type: "overtime", quantity: 10, unit: "ساعت", amount_toman: 2000000, reason: "اضافه‌کاری پوشش خبر" },
    { input_type: "absence", quantity: 1, unit: "روز", amount_toman: 1000000, reason: "غیبت بدون حقوق" }
  ]) {
    r = await call("/api/finance/payroll/inputs", "POST",
      { user_id: employeeId, period: "2026-12", approval_ref: "تأیید کارکرد نمونه", ...input }, manager);
    assert.equal(r.status, 201, r.text);
    const inputId = r.data.id;
    r = await call(`/api/finance/payroll/inputs/${inputId}/approve`, "POST", {}, manager);
    assert.equal(r.status, 403);
    r = await call(`/api/finance/payroll/inputs/${inputId}/approve`, "POST", {}, admin);
    assert.equal(r.status, 200, r.text);
  }

  // وام با قسط ماهانه
  r = await call("/api/finance/payroll/loans", "POST",
    { user_id: employeeId, loan_type: "loan", principal_toman: 12000000, installment_toman: 3000000,
      starts_period: "2026-12", approval_ref: "مصوبه وام نمونه" }, manager);
  assert.equal(r.status, 201, r.text);
  const loanId = r.data.id;
  r = await call(`/api/finance/payroll/loans/${loanId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);

  // محاسبه: ناخالص ۵۷ میلیون تومان، کسورات ۴ میلیون (غیبت + قسط)، بیمه و مالیات صفر بدون مصوبه
  r = await call("/api/finance/payroll/calculate", "POST", { period: "2026-12", budget_id: budgetId }, manager);
  assert.equal(r.status, 201, r.text);
  assert.equal(r.data.created.length, 1);
  assert.equal(r.data.created[0].gross_amount_rial, 570000000);
  assert.equal(r.data.created[0].deductions_amount_rial, 40000000);
  assert.equal(r.data.created[0].net_amount_rial, 530000000);
  assert.match(r.data.deductions_note, /صفر/);
  const payrollId = r.data.created[0].id;
  const commitmentId = r.data.created[0].commitment_id;
  assert.ok(commitmentId);
  // محاسبه تکراری ساخته نمی‌شود
  r = await call("/api/finance/payroll/calculate", "POST", { period: "2026-12", budget_id: budgetId }, manager);
  assert.equal(r.data.created.length, 0);

  // بررسی و تصویب با تفکیک وظایف، صدور فیش و سند حسابداری
  r = await call(`/api/finance/payroll/${payrollId}/approve`, "POST", {}, manager2);
  assert.equal(r.status, 409);
  r = await call(`/api/finance/payroll/${payrollId}/review`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);
  r = await call(`/api/finance/payroll/${payrollId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 403);
  r = await call(`/api/finance/payroll/${payrollId}/approve`, "POST", {}, manager2);
  assert.equal(r.status, 200, r.text);
  assert.ok(r.data.payslip_id);
  assert.ok(r.data.journal_entry_no);
  assert.equal(db.prepare("SELECT remaining_rial FROM fin_payroll_loans WHERE id=?").get(loanId).remaining_rial, 90000000);

  // تعهد حقوق تصویب مستقل می‌شود
  r = await call(`/api/finance/commitments/${commitmentId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);

  // فیش شخصی کارمند و چاپ
  r = await call("/api/finance/my/overview", "GET", undefined, employee);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.payslips.length, 1);
  assert.equal(r.data.payslips[0].kind, "payroll");
  assert.equal(r.data.payroll[0].net_amount_rial, 530000000);
  r = await call("/api/finance/my/payslip?period=2026-12", "GET", undefined, employee);
  assert.equal(r.data.payroll.net_amount_rial, 530000000);
  assert.ok(r.data.payroll_lines.length >= 5);
  r = await call("/api/finance/my/payslip/print?period=2026-12&kind=payroll", "GET", undefined, employee);
  assert.equal(r.status, 200);
  assert.match(r.text, /فیش حقوقی کارمند/);
  assert.match(r.text, /کارمند نمونه/);
  // کارمند گزارش دیگران و لیست کارکنان را نمی‌بیند
  r = await call("/api/finance/employees", "GET", undefined, employee);
  assert.equal(r.status, 403);
  r = await call("/api/finance/reports/payroll?period=2026-12", "GET", undefined, employee);
  assert.equal(r.status, 403);

  // سند حسابداری متوازن و مانده حقوق پرداختنی
  r = await call("/api/finance/journal?period=2026-12", "GET", undefined, manager);
  assert.equal(r.status, 200, r.text);
  const entry = r.data.items.find(e => e.document_type === "payroll");
  assert.equal(entry.total_debit_rial, entry.total_credit_rial);
  assert.equal(entry.total_debit_rial, 570000000);
  r = await call("/api/finance/journal/balances", "GET", undefined, manager);
  const payable = r.data.items.find(x => x.account_code === "2101");
  assert.equal(payable.balance_rial, -530000000);

  // دسته پرداخت حقوق، تأیید و ثبت تراکنش با تفکیک وظایف
  r = await call("/api/finance/payroll/batch", "POST", { period: "2026-12" }, manager,
    { "Idempotency-Key": "payroll-batch-test-1" });
  assert.equal(r.status, 201, r.text);
  const batchId = r.data.id;
  assert.equal(r.data.real_payment_made, false);
  const payment = db.prepare("SELECT id,status FROM fin_payments WHERE batch_id=?").get(batchId);
  assert.equal(payment.status, "requested");
  r = await call(`/api/finance/payments/${payment.id}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);
  r = await call(`/api/finance/payments/${payment.id}/record`, "POST",
    { transaction_reference: "TX-PAYROLL-1" }, manager2);
  assert.equal(r.status, 200, r.text);
  assert.equal(db.prepare("SELECT status FROM fin_payroll_items WHERE id=?").get(payrollId).status, "paid");
  assert.equal(db.prepare("SELECT status FROM fin_payslips WHERE user_id=? AND kind='payroll'").get(employeeId).status, "paid");
  r = await call("/api/finance/journal/balances", "GET", undefined, manager);
  assert.equal(r.data.items.find(x => x.account_code === "2101").balance_rial, 0);
  assert.equal(r.data.items.find(x => x.account_code === "1101").balance_rial, -530000000);

  // گزارش ماهانه و سالانه و اکسل
  r = await call("/api/finance/reports/payroll?period=2026-12", "GET", undefined, manager);
  assert.equal(r.data.totals_rial.net, 530000000);
  assert.equal(r.data.totals_rial.paid, 530000000);
  assert.equal(r.data.totals_rial.remaining, 0);
  r = await call("/api/finance/reports/payroll?year=2026", "GET", undefined, manager);
  assert.equal(r.data.by_period.length, 1);
  // خروجی اکسل گزارش محرمانه است و فقط مدیر ارشد می‌گیرد؛ مدیر مالی رد می‌شود
  r = await call("/api/finance/reports/payroll.xlsx?period=2026-12", "GET", undefined, manager);
  assert.equal(r.status, 403);
  r = await call("/api/finance/reports/payroll.xlsx?period=2026-12", "GET", undefined, admin);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-type"), /spreadsheetml/);

  // سابقه کارمند
  r = await call(`/api/finance/employees/${employeeId}/history`, "GET", undefined, manager);
  assert.equal(r.data.contracts.length, 1);
  assert.equal(r.data.decrees.length, 1);
  assert.equal(r.data.payroll.length, 1);

  // اصلاح حقوق دوره بعد با سند اصلاحی
  r = await call("/api/finance/payroll/calculate", "POST", { period: "2027-01", budget_id: budgetId }, manager);
  assert.equal(r.data.created.length, 1, r.text);
  const janId = r.data.created[0].id;
  await call(`/api/finance/payroll/${janId}/review`, "POST", {}, admin);
  r = await call(`/api/finance/payroll/${janId}/approve`, "POST", {}, manager2);
  assert.equal(r.status, 200, r.text);
  const janGross = db.prepare("SELECT gross_amount_rial FROM fin_payroll_items WHERE id=?").get(janId).gross_amount_rial;
  r = await call(`/api/finance/payroll/${janId}/correct`, "POST",
    { reason: "اصلاح مزایای ثابت ماه", approval_ref: "مصوبه اصلاح نمونه",
      corrected_gross_toman: Math.round(janGross / 10) + 1000000 }, manager);
  assert.equal(r.status, 201, r.text);
  const correctedId = r.data.id;
  assert.equal(db.prepare("SELECT status FROM fin_payroll_items WHERE id=?").get(janId).status, "cancelled");
  assert.equal(db.prepare("SELECT COUNT(*) c FROM fin_document_revisions WHERE document_type='payroll' AND document_id=?").get(janId).c, 1);
  await call(`/api/finance/payroll/${correctedId}/review`, "POST", {}, admin);
  r = await call(`/api/finance/payroll/${correctedId}/approve`, "POST", {}, manager2);
  assert.equal(r.status, 200, r.text);
  // اعتراض کارمند به فیش خودش
  r = await call("/api/finance/disputes", "POST",
    { document_type: "payroll", document_id: correctedId, subject: "بررسی فیش", description: "درخواست بررسی ردیف مزایای فیش را دارم." }, employee);
  assert.equal(r.status, 201, r.text);
});

test("approved deduction rule applies to payroll only when approved", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);
  const manager = actor("u-manager", ["finance_support_manager"]);
  const manager2 = actor("u-manager2", ["finance_manager"]);
  const userNow = new Date().toISOString();
  db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES('u-employee-2','کارمند دوم','employee2@example.ir','active',?,?)")
    .run(userNow, userNow);
  let r = await call("/api/finance/employees", "POST",
    { display_name: "کارمند دوم", email: "employee2@example.ir", job_title: "کارشناس",
      monthly_salary_toman: 10000000, contract_no: "EMP-002", starts_on: "2026-01-01",
      document_ref: "قرارداد", approval_ref: "مصوبه" }, manager);
  assert.equal(r.status, 201, r.text);
  assert.equal(r.data.account_created, false);
  const employeeId = r.data.user_id;
  await call(`/api/finance/contracts/${r.data.contract_id}/approve`, "POST", {}, admin);
  await call(`/api/finance/decrees/${r.data.decree_id}/approve`, "POST", {}, admin);
  // قاعده بیمه پیش‌نویس اعمال نمی‌شود
  r = await call("/api/finance/deductions", "POST",
    { code: "insurance_employee", title: "بیمه سهم کارمند", rule_type: "percentage", value_integer: 700,
      effective_from: "2026-01-01", legal_basis: "مبنای قانونی نمونه", applies_to: "payroll" }, manager);
  assert.equal(r.status, 201, r.text);
  const ruleId = r.data.id;
  r = await call("/api/finance/payroll/calculate", "POST", { period: "2026-12" }, manager);
  assert.equal(r.data.created[0].deductions_amount_rial, 0);
  // پس از تصویب مستقل با مستند، در دوره بعد اعمال می‌شود
  r = await call(`/api/finance/deductions/${ruleId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 400);
  r = await call(`/api/finance/deductions/${ruleId}/approve`, "POST", { legal_approval_ref: "مصوبه بیمه نمونه" }, admin);
  assert.equal(r.status, 200, r.text);
  r = await call("/api/finance/payroll/calculate", "POST", { period: "2027-01" }, manager);
  assert.equal(r.data.created[0].gross_amount_rial, 100000000);
  assert.equal(r.data.created[0].deductions_amount_rial, 7000000);
  assert.ok(employeeId && manager2);
});

test("honorary member expenses: document upload, no-document explanation, review, receipt, journal", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);
  const manager = actor("u-manager", ["finance_support_manager"]);
  const manager2 = actor("u-manager2", ["finance_manager"]);
  const editor = actor("u-editor", ["desk_editor"]);

  // بارگذاری سند بلیت هواپیما در بایگانی امن
  const content = Buffer.from("بلیت هواپیما نمونه").toString("base64");
  let r = await call("/api/finance/documents", "POST",
    { title: "بلیت هواپیما مأموریت", doc_type: "بلیت هواپیما", related_type: "honorary_expense",
      file_name: "ticket.txt", mime_type: "text/plain", content_base64: content, retention_years: 10 }, editor);
  assert.equal(r.status, 201, r.text);
  const documentId = r.data.id;

  // هزینه بدون سند و بدون توضیح ثبت نمی‌شود
  r = await call("/api/finance/my/expenses", "POST",
    { prior_approval_ref: "تأیید مأموریت نمونه", items: [
      { category: "honorary_food", amount_toman: 500000, incurred_on: "2026-12-10", description: "خوراک مأموریت" }
    ] }, editor);
  assert.equal(r.status, 400);
  assert.match(r.data.error, /بدون سند/);

  // بدون تأیید قبلی هم ثبت نمی‌شود
  r = await call("/api/finance/my/expenses", "POST",
    { items: [{ category: "honorary_transport", amount_toman: 1000000, incurred_on: "2026-12-10",
      description: "ایاب‌وذهاب", archive_document_id: documentId }] }, editor);
  assert.equal(r.status, 400);

  // دو قلم: بلیت با سند و خوراک بدون سند با توضیح روشن
  r = await call("/api/finance/my/expenses", "POST",
    { prior_approval_ref: "تأیید مأموریت نمونه", items: [
      { category: "honorary_transport", amount_toman: 4000000, incurred_on: "2026-12-10",
        description: "بلیت هواپیما رفت‌وبرگشت مأموریت", archive_document_id: documentId,
        document_type: "بلیت هواپیما", document_amount_toman: 4000000, document_date: "2026-12-09" },
      { category: "honorary_food", amount_toman: 500000, incurred_on: "2026-12-10",
        description: "خوراک روز مأموریت",
        no_document_explanation: "رسید کاغذی در محل مأموریت صادر نشد و مبلغ طبق تأیید قبلی مأموریت است." }
    ] }, editor);
  assert.equal(r.status, 201, r.text);
  assert.equal(r.data.items.length, 2);
  assert.equal(r.data.items[0].has_document, true);
  assert.equal(r.data.items[1].has_document, false);
  const [ticketExpense, foodExpense] = r.data.items;

  // مدیر مالی سند و توضیح بدون سند را روشن می‌بیند؛ عضو دیگر سند را نمی‌بیند
  r = await call("/api/finance/honorary-expenses", "GET", undefined, manager);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.items.length, 2);
  const food = r.data.items.find(x => x.id === foodExpense.id);
  assert.equal(food.has_document, false);
  assert.match(food.no_document_explanation, /رسید کاغذی/);
  const ticket = r.data.items.find(x => x.id === ticketExpense.id);
  assert.equal(ticket.document_type, "بلیت هواپیما");
  assert.ok(ticket.document_download_path);
  r = await call(`/api/finance/documents/${documentId}/download`, "GET", undefined, manager);
  assert.equal(r.status, 200);
  assert.equal(r.text, "بلیت هواپیما نمونه");
  r = await call(`/api/finance/documents/${documentId}/download`, "GET", undefined, actor("u-manager2", ["finance_manager"]));
  assert.equal(r.status, 200); // مدیر مالی دوم هم مجوز بایگانی دارد

  // بررسی و تأیید مدیر مالی با تفکیک وظایف، رسید تسویه و سند حسابداری
  for (const expenseId of [ticketExpense.id, foodExpense.id]) {
    r = await call(`/api/finance/expenses/${expenseId}/review`, "POST", {}, editor);
    assert.equal(r.status, 403);
    r = await call(`/api/finance/expenses/${expenseId}/review`, "POST", {}, manager);
    assert.equal(r.status, 200, r.text);
    r = await call(`/api/finance/expenses/${expenseId}/approve`, "POST", {}, manager);
    assert.equal(r.status, 403);
    r = await call(`/api/finance/expenses/${expenseId}/approve`, "POST", {}, admin);
    assert.equal(r.status, 200, r.text);
  }
  r = await call("/api/finance/my/overview", "GET", undefined, editor);
  assert.equal(r.data.employment.status, "honorary"); // به حق‌الزحمه تبدیل نشده است
  assert.equal(r.data.honorary_expenses.length, 2);
  const receipts = r.data.payslips.filter(x => x.kind === "expense_settlement");
  assert.equal(receipts.length, 2);
  r = await call("/api/finance/journal/balances", "GET", undefined, manager);
  assert.equal(r.data.items.find(x => x.account_code === "6201").balance_rial, 40000000);
  assert.equal(r.data.items.find(x => x.account_code === "2110").balance_rial, -45000000);

  // درخواست پرداخت و ثبت تراکنش با تفکیک وظایف؛ مانده پرداختنی تسویه می‌شود
  r = await call("/api/finance/payments/request", "POST",
    { source_document_type: "expense", source_document_id: ticketExpense.id }, manager);
  assert.equal(r.status, 201, r.text);
  const paymentId = r.data.id;
  r = await call(`/api/finance/payments/${paymentId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);
  r = await call(`/api/finance/payments/${paymentId}/record`, "POST",
    { transaction_reference: "TX-EXPENSE-1" }, manager2);
  assert.equal(r.status, 200, r.text);
  assert.equal(db.prepare("SELECT status FROM fin_expenses WHERE id=?").get(ticketExpense.id).status, "paid");
  r = await call("/api/finance/journal/balances", "GET", undefined, manager);
  assert.equal(r.data.items.find(x => x.account_code === "2110").balance_rial, -5000000);
});

test("every role can open personal finance and submit own travel expense", async () => {
  const { db, actor, call } = setup();
  const roles = ["admin","auditor","chief_editor","dept_business_editor","dept_citizenship_editor","dept_education_editor","dept_international_editor","dept_multimedia_editor","dept_other_editor","dept_society_editor","desk_editor","development_manager","fact_checker","managing_director","media_manager","multimedia_producer","provincial_coordinator","provincial_reporter","reporter","research_evaluation_manager","researcher","scientific_collaborator","seo_editor","volunteer_writer","finance_manager","employee","finance_officer","finance_support_manager","technical_support"];
  const now = new Date().toISOString();
  for (const role of roles) {
    const id = "expense-" + role;
    db.prepare("INSERT OR IGNORE INTO roles(id,code,title) VALUES(?,?,?)").run("role-" + role, role, role);
    db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES(?,?,?,'active',?,?)")
      .run(id, role, id + "@example.ir", now, now);
    assert.ok(db.prepare("SELECT id FROM users WHERE id=?").get(id), role + " user");
    const who = actor(id, [role]);
    let r = await call("/api/finance/me", "GET", undefined, who);
    assert.equal(r.status, 200, role + " me: " + r.text);
    assert.equal(r.data.permissions["fin.self.view"], true, role);
    assert.equal(r.data.permissions["fin.expense.self.request"], true, role);
    r = await call("/api/finance/my/overview", "GET", undefined, who);
    assert.equal(r.status, 200, role + " overview: " + r.text);
    r = await call("/api/finance/documents", "GET", undefined, who);
    assert.equal(r.status, 200, role + " documents: " + r.text);
    r = await call("/api/finance/my/expenses", "POST", {
      prior_approval_ref: "تأیید مأموریت نمونه",
      items: [{ category: "honorary_transport", amount_toman: 100000, incurred_on: "2026-12-22",
        description: "ایاب‌وذهاب مأموریت نمونه",
        no_document_explanation: "رسید کاغذی صادر نشد و هزینه طبق تأیید قبلی مأموریت است." }]
    }, who);
    assert.equal(r.status, 201, role + " expense: " + r.text);
  }
  const migration = read("../migrations/0201_honorary_expense_all_roles.sql");
  assert.match(migration, /FROM roles r/);
  assert.match(migration, /fin\.expense\.self\.request/);
});
