import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { financeFetch, recordFinancePublishEvent } from "../src/finance.js";
import { validIban, validNationalCode, buildXlsx } from "../src/finance-ops.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

// شیم D1 روی SQLite حافظه‌ای برای آزمون گردش واقعی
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
  // ستون‌های نرخ‌نامه در فایل هسته فعلی مخزن هست؛ در Production با همین مهاجرت افزوده شده‌اند
  db.exec(read("../migrations/0172_finance_rate_card_1405_draft.sql").split("\n").filter(l => !l.startsWith("ALTER TABLE")).join("\n"));
  const seedNow = new Date().toISOString();
  db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES('49041eae-6a2f-4a83-96e4-97320c1a9e4a','مدیر ارشد نمونه','u-admin@example.ir','active',?,?)").run(seedNow, seedNow);
  db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT '49041eae-6a2f-4a83-96e4-97320c1a9e4a',id FROM roles WHERE code='admin'").run();
  db.exec(read("../migrations/0173_finance_rate_card_1405_approved.sql"));
  db.exec(read("../migrations/0174_finance_full_access_managers.sql"));
  db.exec(read("../migrations/0175_finance_full_access_development_manager.sql"));
  db.exec(read("../migrations/0176_finance_operational_completion.sql"));
  const now = new Date().toISOString();
  const users = [
    ["u-reporter", "خبرنگار نمونه", "reporter"], ["u-editor", "دبیر نمونه", "desk_editor"],
    ["u-manager", "مدیر مالی نمونه", "finance_support_manager"],
    ["u-other", "خبرنگار دیگر", "reporter"]
  ];
  for (const [id, name, role] of users) {
    db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES(?,?,?,'active',?,?)")
      .run(id, name, id + "@example.ir", now, now);
    db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE code=?").run(id, role);
  }
  db.exec(read("../migrations/0177_finance_honorary_collaboration.sql"));
  db.exec(read("../migrations/0179_finance_staff_payroll.sql"));
  // مدیر مالی نمونه همه مجوزهای مدیریتی را دارد (مثل نقش‌های مدیر در Production)
  db.exec(`INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_key)
    SELECT r.id,p.code,'global','*' FROM roles r CROSS JOIN fin_permissions p WHERE r.code='finance_support_manager'`);
  const published = new Date(Date.now() - 3600e3).toISOString();
  db.prepare(`INSERT INTO articles(id,desk_id,author_id,title,slug,lead,body,status,published_at,created_at,updated_at)
    VALUES('art-1','desk-rights','u-reporter','خبر نمونه','sample','لید','متن','published',?,?,?)`).run(published, now, now);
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
  return { db, env, actor, call, published };
}

test("iban and national code validation", () => {
  assert.equal(validIban("IR062960000000100324200001"), "IR062960000000100324200001");
  assert.equal(validIban("IR062960000000100324200002"), null);
  assert.equal(validIban("123"), null);
  assert.equal(validNationalCode("0499370899"), "0499370899");
  assert.equal(validNationalCode("0499370898"), null);
  assert.equal(validNationalCode("1111111111"), null);
});

test("xlsx export is a real zip workbook", () => {
  const bytes = buildXlsx([["عنوان", "مبلغ"], ["خبر", 300000]]);
  assert.equal(bytes[0], 0x50); assert.equal(bytes[1], 0x4b);
  assert.ok(new TextDecoder().decode(bytes).includes("sheet1.xml"));
});

test("full flow: reporter request to payslip, archive and backup", async () => {
  const { db, env, actor, call, published } = setup();
  const reporter = actor("u-reporter", ["reporter"]);
  const other = actor("u-other", ["reporter"]);
  const manager = actor("u-manager", ["finance_support_manager"]);
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);

  const event = await recordFinancePublishEvent(env.DB, "art-1");
  assert.ok(event?.id);

  // خبرنگار دیگر نمی‌تواند برای مطلب همکار درخواست بدهد
  let r = await call("/api/finance/royalties/from-article", "POST",
    { article_id: "art-1", publish_event_id: event.id, content_code: "SHORT_NEWS" }, other);
  assert.equal(r.status, 403);

  // خبرنگار خودش درخواست می‌دهد؛ مبلغ پیشنهادی بالاتر از پایه با علت
  r = await call("/api/finance/royalties/from-article", "POST",
    { article_id: "art-1", publish_event_id: event.id, content_code: "SHORT_NEWS",
      proposed_amount_toman: 360000, increase_reason: "پوشش فوری و تخصصی" }, reporter);
  assert.equal(r.status, 201, r.text);
  const royaltyId = r.data.id;
  assert.equal(r.data.net_amount_rial, 3000000); // نرخ پایه تا تأیید مقام مجاز

  // پنل شخصی: مطلب، پرونده و اعلان خودش را می‌بیند؛ خبرنگار دیگر نه
  r = await call("/api/finance/my/overview", "GET", undefined, reporter);
  assert.equal(r.status, 200);
  assert.equal(r.data.royalties.length, 1);
  assert.ok(r.data.notifications.length >= 1);
  assert.equal(r.data.deductions_active, false);
  r = await call("/api/finance/my/overview", "GET", undefined, other);
  assert.equal(r.data.royalties.length, 0);
  // خبرنگار به گزارش و تأیید دسترسی ندارد
  r = await call("/api/finance/summary", "GET", undefined, reporter);
  assert.equal(r.status, 403);
  r = await call(`/api/finance/royalties/${royaltyId}/approve`, "POST", {}, reporter);
  assert.equal(r.status, 403);

  // بررسی و تأیید با تفکیک وظایف
  r = await call(`/api/finance/royalties/${royaltyId}/review`, "POST", {}, manager);
  assert.equal(r.status, 200, r.text);
  r = await call(`/api/finance/royalties/${royaltyId}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);

  // شبا در خزانه رمزنگاری و ماسک‌شده؛ تأیید مستقل
  r = await call("/api/finance/my/bank-iban", "POST", { iban: "IR062960000000100324200001" }, reporter);
  assert.equal(r.status, 200, r.text);
  assert.ok(!r.text.includes("2960000000100324200001"));
  const vaultRow = db.prepare("SELECT iban_ciphertext,iban_masked FROM fin_bank_vault WHERE user_id='u-reporter'").get();
  assert.ok(!vaultRow.iban_ciphertext.includes("IR06"));
  r = await call("/api/finance/contributors/u-reporter/verify-iban", "POST", {}, manager);
  assert.equal(r.status, 200);

  // کد ملی و بیمه؛ کسورات بدون مصوبه فعال نیست
  r = await call("/api/finance/my/identity", "POST", { national_code: "0499370899", insurance_no: "12345678" }, reporter);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.deductions_active, false);

  // دسته پرداخت، فیش و فایل بانکی بدون اجرای پرداخت
  const day = published.slice(0, 10);
  r = await call("/api/finance/payment-batches", "POST", { period_start: day, period_end: day }, manager,
    { "Idempotency-Key": "test-batch-key-123" });
  assert.equal(r.status, 201, r.text);
  const batchId = r.data.id;
  r = await call("/api/finance/payslips/generate", "POST", { batch_id: batchId }, manager);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.created, 1);
  r = await call("/api/finance/my/overview", "GET", undefined, reporter);
  assert.equal(r.data.payslips.length, 1);
  assert.equal(r.data.payslips[0].net_amount_rial, 3000000);
  r = await call(`/api/finance/my/payslip?period=${day.slice(0, 7)}`, "GET", undefined, reporter);
  assert.equal(r.data.totals_rial.net, 3000000);
  // فایل بانکی فقط برای دسته و پرداخت تأییدشده است؛ پیش از تأیید پرداخت ساخته نمی‌شود
  r = await call(`/api/finance/payment-batches/${batchId}/bank-file.csv`, "GET", undefined, manager);
  assert.equal(r.status, 409, r.text);
  const batchPayment = db.prepare("SELECT id,status FROM fin_payments WHERE batch_id=?").get(batchId);
  assert.equal(batchPayment.status, "requested");
  r = await call(`/api/finance/payments/${batchPayment.id}/approve`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);
  assert.equal(db.prepare("SELECT status FROM fin_payment_batches WHERE id=?").get(batchId).status, "approved");
  r = await call(`/api/finance/payment-batches/${batchId}/bank-file.csv`, "GET", undefined, manager);
  assert.equal(r.status, 200);
  assert.ok(r.text.includes("IR062960000000100324200001"));
  assert.equal(db.prepare("SELECT status FROM fin_payments WHERE batch_id=?").get(batchId).status, "approved");

  // خروجی محرمانه اکسل فقط مدیر ارشد است؛ مدیر مالی ابرکاربر نیست
  r = await call("/api/finance/reports/export.xlsx", "GET", undefined, reporter);
  assert.equal(r.status, 403);
  r = await call("/api/finance/reports/export.xlsx", "GET", undefined, manager);
  assert.equal(r.status, 403);
  r = await call("/api/finance/reports/export.xlsx", "GET", undefined, admin);
  assert.equal(r.status, 200);
  assert.match(r.headers.get("content-type"), /spreadsheetml/);

  // اعتراض خبرنگار به سند خودش
  r = await call("/api/finance/disputes", "POST",
    { document_type: "royalty", document_id: royaltyId, subject: "بررسی مبلغ", description: "درخواست بررسی مبلغ پیشنهادی را دارم." }, reporter);
  assert.equal(r.status, 201, r.text);

  // بایگانی سند و دانلود فقط برای صاحب سند یا مدیر بایگانی
  const content = Buffer.from("رسید نمونه").toString("base64");
  r = await call("/api/finance/documents", "POST",
    { title: "رسید", file_name: "receipt.txt", mime_type: "text/plain", content_base64: content, retention_years: 10 }, reporter);
  assert.equal(r.status, 201, r.text);
  const docId = r.data.id;
  r = await call(`/api/finance/documents/${docId}/download`, "GET", undefined, other);
  assert.equal(r.status, 404);
  r = await call(`/api/finance/documents/${docId}/download`, "GET", undefined, reporter);
  assert.equal(r.status, 200);
  assert.equal(r.text, "رسید نمونه");

  // پشتیبان و آزمون بازیابی فقط مدیر ارشد است؛ مدیر مالی هم رد می‌شود
  r = await call("/api/finance/backup", "POST", {}, reporter);
  assert.equal(r.status, 403);
  r = await call("/api/finance/backup", "POST", {}, manager);
  assert.equal(r.status, 403);
  r = await call("/api/finance/backup", "POST", {}, admin);
  assert.equal(r.status, 200, r.text);
  const backupId = r.data.backup.id;
  assert.equal(r.data.backup.counts.fin_royalty_items, 1);
  r = await call(`/api/finance/backup/${backupId}/restore-test`, "POST", {}, manager);
  assert.equal(r.status, 403);
  r = await call(`/api/finance/backup/${backupId}/restore-test`, "POST", {}, admin);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.status, "passed");
});

test("honorary collaborators get zero and no royalty case; reporters are paid", async () => {
  const { db, env, actor, call, published } = setup();
  const editor = actor("u-editor", ["desk_editor"]);
  const manager = actor("u-manager", ["finance_support_manager"]);
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO articles(id,desk_id,author_id,title,slug,lead,body,status,published_at,created_at,updated_at)
    VALUES('art-2','desk-rights','u-editor','یادداشت دبیر','editor-note','لید','متن','published',?,?,?)`).run(published, now, now);
  const event = await recordFinancePublishEvent(env.DB, "art-2");
  assert.ok(event?.id);
  // دبیر افتخاری: پرونده ساخته نمی‌شود و مبلغ صفر ثبت می‌شود
  let r = await call("/api/finance/royalties/from-article", "POST",
    { article_id: "art-2", publish_event_id: event.id, content_code: "SHORT_NEWS" }, manager);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.honorary, true);
  assert.equal(r.data.amount_toman, 0);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM fin_royalty_items WHERE article_id='art-2'").get().c, 0);
  assert.equal(db.prepare("SELECT processing_status FROM fin_publish_events WHERE id=?").get(event.id).processing_status, "processed");
  // صفحه شخصی دبیر وضعیت افتخاری را نشان می‌دهد
  r = await call("/api/finance/my/overview", "GET", undefined, editor);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.employment.status, "honorary");
  assert.equal(r.data.employment.eligible, false);
  // خبرنگار مشمول پرداخت است
  r = await call("/api/finance/my/overview", "GET", undefined, actor("u-reporter", ["reporter"]));
  assert.equal(r.data.employment.status, "paid");
  assert.equal(r.data.employment.eligible, true);
  // تغییر وضعیت بدون مصوبه رد می‌شود؛ با مصوبه ثبت و ممیزی می‌شود
  r = await call("/api/finance/contributors/u-editor/employment", "POST", { employment_status: "paid" }, manager);
  assert.equal(r.status, 400);
  r = await call("/api/finance/contributors/u-editor/employment", "POST",
    { employment_status: "paid", approval_ref: "مصوبه نمونه ۱۴۰۵", basis: "کارکنان فصل سوم" }, manager);
  assert.equal(r.status, 200, r.text);
  assert.equal(db.prepare("SELECT employment_status FROM fin_contributor_profiles WHERE user_id='u-editor'").get().employment_status, "paid");
});
