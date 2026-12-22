import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createHmac } from "node:crypto";
import { financeFetch, financeWebhookFetch, recordFinancePublishEvent } from "../src/finance.js";
import { ticketsFetch, TICKETS_PANEL_HTML } from "../src/tickets.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const ADMIN_ID = "49041eae-6a2f-4a83-96e4-97320c1a9e4a";
const SENIOR_ONLY = [
  "fin.permissions.manage", "fin.payment.override_sod",
  "fin.backup.manage", "fin.reports.confidential"
];

function d1(db) {
  const wrap = (sql, binds = []) => ({
    bind: (...args) => wrap(sql, args),
    async first() { return db.prepare(sql).get(...binds) ?? null; },
    async all() { return { results: db.prepare(sql).all(...binds) }; },
    async run() {
      const r = db.prepare(sql).run(...binds);
      return { meta: { changes: Number(r.changes) } };
    }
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
  db.exec(read("../migrations/0172_finance_rate_card_1405_draft.sql")
    .split("\n").filter((l) => !l.startsWith("ALTER TABLE")).join("\n"));
  const now = new Date().toISOString();
  db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES(?,'مدیر ارشد نمونه','u-admin@example.ir','active',?,?)")
    .run(ADMIN_ID, now, now);
  db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE code='admin'").run(ADMIN_ID);
  db.exec(read("../migrations/0173_finance_rate_card_1405_approved.sql"));
  db.exec(read("../migrations/0174_finance_full_access_managers.sql"));
  db.exec(read("../migrations/0175_finance_full_access_development_manager.sql"));
  db.exec(read("../migrations/0176_finance_operational_completion.sql"));

  const users = [
    ["u-finance", "مدیر مالی نمونه", "finance_manager"],
    ["u-finance-2", "مدیر مالی دوم", "finance_manager"],
    ["u-finance-3", "مدیر مالی سوم", "finance_manager"],
    ["u-reporter", "خبرنگار نمونه", "reporter"],
    ["u-other", "همکار افتخاری نمونه", "reporter"],
    ["u-summary", "بیننده خلاصه", "desk_editor"],
    ["u-existing", "کاربر موجود", "reporter"]
  ];
  for (const [id, name, role] of users) {
    db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES(?,?,?,'active',?,?)")
      .run(id, name, id + "@example.ir", now, now);
    db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE code=?").run(id, role);
  }
  db.exec(read("../migrations/0177_finance_honorary_collaboration.sql"));
  db.exec(read("../migrations/0179_finance_staff_payroll.sql"));
  // حتی اگر برای نقش مدیر مالی هر چهار مجوز حساس در جدول اعطا شده باشد، نباید باز شوند.
  db.exec(`INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_key)
    SELECT r.id,p.code,'global','*' FROM roles r CROSS JOIN fin_permissions p
    WHERE r.code IN ('finance_manager','desk_editor') AND p.code='fin.view.summary'`);
  db.exec(`INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_key)
    SELECT r.id,p.code,'global','*' FROM roles r CROSS JOIN fin_permissions p
    WHERE r.code='finance_manager'`);

  const published = new Date(Date.now() - 3600e3).toISOString();
  db.prepare(`INSERT INTO articles(id,desk_id,author_id,title,slug,lead,body,status,published_at,created_at,updated_at)
    VALUES('art-1','desk-rights','u-reporter','خبر نمونه','sample','لید','متن','published',?,?,?)`)
    .run(published, now, now);
  db.prepare(`INSERT INTO articles(id,desk_id,author_id,title,slug,lead,body,status,published_at,created_at,updated_at)
    VALUES('art-honorary','desk-rights','u-other','خبر افتخاری','honorary','لید','متن','published',?,?,?)`)
    .run(published, now, now);
  db.prepare(`INSERT INTO fin_contributor_profiles(user_id,employment_status,employment_basis,status,updated_by,updated_at)
    VALUES('u-reporter','paid','خبرنگار مشمول حق‌الزحمه','active',?,?) ON CONFLICT(user_id) DO UPDATE SET employment_status='paid',employment_basis=excluded.employment_basis,status='active'`).run(ADMIN_ID, now);

  const env = {
    DB: d1(db),
    FINANCE_VAULT_KEY: "test-vault-key-at-least-32-characters-long",
    FINANCE_WEBHOOK_SECRET_BANK1: "webhook-secret-at-least-32-characters-long"
  };
  const actor = (id, roles) => ({ id, roles });
  const call = async (path, method, body, who, headers = {}) => {
    const req = new Request("https://faslesevom.ir" + path, {
      method,
      headers: { "content-type": "application/json", ...headers },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const res = await financeFetch(req, env, who);
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, text, headers: res.headers };
  };
  const ticketCall = async (path, method, body, who) => {
    const req = new Request("https://faslesevom.ir" + path, {
      method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const res = await ticketsFetch(req, env, who);
    const text = await res.text();
    let data = null;
    try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, text };
  };
  return { db, env, actor, call, ticketCall, published, now };
}

test("مدیر مالی همه بخش‌های مالی را دارد ولی چهار مجوز فقط مدیر ارشد را ندارد", async () => {
  const { actor, call } = setup();
  const finance = actor("u-finance", ["finance_manager"]);
  let r = await call("/api/finance/me", "GET", undefined, finance);
  assert.equal(r.status, 200, r.text);
  for (const code of SENIOR_ONLY) assert.equal(r.data.permissions[code], false, code);
  for (const code of ["fin.view.summary", "fin.payroll.manage", "fin.budget.manage", "fin.payment.approve"])
    assert.equal(r.data.permissions[code], true, code);

  const roleId = "role-reporter";
  r = await call("/api/finance/permissions/grants", "POST",
    { role_id: roleId, permission_code: "fin.view.summary", scope_type: "global" }, finance);
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/permissions/grants", "DELETE",
    { role_id: roleId, permission_code: "fin.view.summary", scope_type: "global" }, finance);
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/permissions/delegations", "POST", {
    grantee_id: "u-reporter", permission_code: "fin.view.summary", max_amount_toman: 1000,
    expires_at: new Date(Date.now() + 86400e3).toISOString()
  }, finance);
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/permissions/delegations/delegation-1", "DELETE", {}, finance);
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/webhook-secrets", "POST", {
    provider: "bank", key_id: "key-1", secret_reference: "FINANCE_WEBHOOK_SECRET_BANK1"
  }, finance);
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/webhook-secrets/key-1", "DELETE", {}, finance);
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/backup", "POST", {}, finance);
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/reports/period?from=2026-01-01&to=2026-01-31", "GET", undefined, finance);
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/reports/export.xlsx", "GET", undefined, finance);
  assert.equal(r.status, 403, r.text);
});

test("ساخت حساب و نقش از مسیر مالی حذف شده و فقط کاربر موجود پرونده می‌گیرد", async () => {
  const { db, actor, call } = setup();
  const finance = actor("u-finance", ["finance_manager"]);
  const beforeUsers = db.prepare("SELECT COUNT(*) n FROM users").get().n;
  const beforeRoles = db.prepare("SELECT COUNT(*) n FROM user_roles").get().n;

  let r = await call("/api/finance/reporters", "POST", {
    display_name: "شخص تازه", email: "new-reporter@example.ir", approval_ref: "مصوبه نمونه"
  }, finance);
  assert.equal(r.status, 404, r.text);
  assert.match(r.data.error, /ساخت حساب.*مسیر مالی|مدیریت کاربران/);
  r = await call("/api/finance/employees", "POST", {
    display_name: "کارمند تازه", email: "new-employee@example.ir", job_title: "کارشناس",
    monthly_salary_toman: 10000000, contract_no: "EMP-NEW", starts_on: "2026-01-01",
    document_ref: "قرارداد نمونه", approval_ref: "مصوبه نمونه"
  }, finance);
  assert.equal(r.status, 404, r.text);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM users").get().n, beforeUsers);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_roles").get().n, beforeRoles);

  r = await call("/api/finance/reporters", "POST", {
    email: "u-existing@example.ir", approval_ref: "مصوبه نمونه"
  }, finance);
  assert.equal(r.status, 201, r.text);
  assert.equal(r.data.account_created, false);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM users").get().n, beforeUsers);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_roles").get().n, beforeRoles);
  assert.ok(db.prepare("SELECT user_id FROM fin_contributor_profiles WHERE user_id='u-existing'").get());
});

test("فایل بانکی فقط دسته و پرداخت تأییدشده با شبای تأییدشده را می‌آورد", async () => {
  const { db, actor, call, now } = setup();
  const finance = actor("u-finance", ["finance_manager"]);
  const reporter = actor("u-reporter", ["reporter"]);
  const other = actor("u-other", ["reporter"]);

  for (const who of [reporter, other]) {
    const r = await call("/api/finance/my/bank-iban", "POST",
      { iban: "IR062960000000100324200001" }, who);
    assert.equal(r.status, 200, r.text);
  }
  // فقط شبای خبرنگار تأیید می‌شود؛ شبای همکار دیگر تأییدنشده می‌ماند.
  let r = await call("/api/finance/contributors/u-reporter/verify-iban", "POST", {}, finance);
  assert.equal(r.status, 200, r.text);

  db.prepare(`INSERT INTO fin_payment_batches(id,batch_no,period_start,period_end,total_amount_rial,item_count,status,created_by,approved_by,approved_at,created_at)
    VALUES('batch-requested','B-REQ','2026-01-01','2026-01-31',1000000,1,'draft','u-finance',NULL,NULL,?)`).run(now);
  db.prepare(`INSERT INTO fin_payment_batches(id,batch_no,period_start,period_end,total_amount_rial,item_count,status,created_by,approved_by,approved_at,created_at)
    VALUES('batch-approved','B-APP','2026-01-01','2026-01-31',5000000,5,'approved','u-finance','u-finance-2',?,?)`).run(now, now);

  const payments = [
    ["pay-ok", "batch-approved", "u-reporter", "approved", "u-finance", "u-finance-2"],
    ["pay-requested", "batch-approved", "u-reporter", "requested", "u-finance", null],
    ["pay-cancelled", "batch-approved", "u-reporter", "cancelled", "u-finance", null],
    ["pay-unverified", "batch-approved", "u-other", "approved", "u-finance", "u-finance-2"],
    ["pay-batch-draft", "batch-requested", "u-reporter", "approved", "u-finance", "u-finance-2"]
  ];
  for (const [id, batch, payee, status, requestedBy, approvedBy] of payments) {
    db.prepare(`INSERT INTO fin_expenses(id,expense_type,description,amount_rial,incurred_on,status,requested_by,reviewed_by,approved_by,approved_at,created_at)
      VALUES(?,'honorary_mission','هزینه مأموریت نمونه',1000000,'2026-01-10','approved',?,'u-finance-3','u-finance-2',?,?)`)
      .run("src-" + id, payee, now, now);
    db.prepare(`INSERT INTO fin_payments(id,batch_id,payee_user_id,source_document_type,source_document_id,amount_rial,status,requested_by,approved_by,approved_at,created_at)
      VALUES(?,?,?,'expense',?,1000000,?,?,?,?,?)`)
      .run(id, batch, payee, "src-" + id, status, requestedBy, approvedBy, approvedBy ? now : null, now);
  }

  r = await call("/api/finance/payment-batches/batch-requested/bank-file.csv", "GET", undefined, finance);
  assert.equal(r.status, 409, r.text);
  r = await call("/api/finance/payment-batches/batch-approved/bank-file.csv", "GET", undefined, finance);
  assert.equal(r.status, 200, r.text);
  const lines = r.text.trim().split(/\r?\n/);
  assert.equal(lines.length, 2, r.text);
  assert.match(r.text, /خبرنگار نمونه/);
  assert.doesNotMatch(r.text, /همکار افتخاری نمونه/);
  assert.equal(db.prepare("SELECT status FROM fin_payments WHERE id='pay-ok'").get().status, "approved");
});

test("اعلام بانکی خودکار پرداخت را پرداخت‌شده نمی‌کند و ثبت تراکنش با درخواست یا تأییدکننده ممنوع است", async () => {
  const { db, env, actor, call, now } = setup();
  db.prepare(`INSERT INTO fin_webhook_secrets(key_id,provider,secret_reference,active_from,created_by,created_at)
    VALUES('key-1','bank','FINANCE_WEBHOOK_SECRET_BANK1',?,?,?)`).run(now, ADMIN_ID, now);
  db.prepare(`INSERT INTO fin_expenses(id,expense_type,description,amount_rial,incurred_on,status,requested_by,reviewed_by,approved_by,approved_at,created_at)
    VALUES('src-webhook','honorary_mission','هزینه مأموریت نمونه',1000000,'2026-01-10','approved','u-reporter','u-finance-3','u-finance-2',?,?)`).run(now, now);
  db.prepare(`INSERT INTO fin_payments(id,payee_user_id,source_document_type,source_document_id,amount_rial,status,requested_by,approved_by,approved_at,created_at)
    VALUES('pay-webhook','u-reporter','expense','src-webhook',1000000,'approved','u-finance','u-finance-2',?,?)`).run(now, now);

  const rawBody = JSON.stringify({
    event_type: "payment.succeeded", payment_id: "pay-webhook", transaction_reference: "TX-1"
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", env.FINANCE_WEBHOOK_SECRET_BANK1)
    .update(rawBody + "\n" + timestamp + "\nkey-1").digest("hex");
  const res = await financeWebhookFetch(new Request("https://faslesevom.ir/api/finance/webhooks/bank", {
    method: "POST",
    headers: {
      "content-type": "application/json", "X-Key-Id": "key-1", "X-Event-Id": "evt-1",
      "X-Timestamp": timestamp, "X-Signature": signature
    },
    body: rawBody
  }), env);
  const data = await res.json();
  assert.equal(res.status, 200, JSON.stringify(data));
  assert.equal(data.status, "needs_review");
  assert.equal(db.prepare("SELECT status FROM fin_payments WHERE id='pay-webhook'").get().status, "approved");
  assert.equal(db.prepare("SELECT processing_status FROM fin_webhook_events WHERE event_id='evt-1'").get().processing_status, "received");

  for (const who of [actor("u-finance", ["finance_manager"]), actor("u-finance-2", ["finance_manager"])]) {
    const r = await call("/api/finance/payments/pay-webhook/record", "POST",
      { transaction_reference: "TX-2", override_reason: "دلیل استثنای تفکیک وظایف نمونه" }, who);
    assert.equal(r.status, 403, r.text);
  }
  assert.equal(db.prepare("SELECT status FROM fin_payments WHERE id='pay-webhook'").get().status, "approved");
});

test("بودجه مجوز جدا می‌خواهد و گزینه هزینه بدون مجوز و بدون مبلغ بودجه است", async () => {
  const { db, actor, call, now } = setup();
  const reporter = actor("u-reporter", ["reporter"]);
  let r = await call("/api/finance/budgets", "POST", {
    code: "BUD-1", title: "بودجه نمونه", fiscal_year: 1405,
    period_start: "2026-03-21", period_end: "2027-03-20", approved_amount_toman: 1000000
  }, reporter);
  assert.equal(r.status, 403, r.text);

  db.prepare(`INSERT INTO fin_budgets(id,code,title,fiscal_year,period_start,period_end,approved_amount_rial,status,approved_by,approved_at,created_by,created_at)
    VALUES('budget-1','BUD-OK','بودجه مصوب',1405,'2026-03-21','2027-03-20',10000000,'approved','u-finance-2',?,'u-finance',?)`).run(now, now);
  r = await call("/api/finance/my/expense-options", "GET", undefined, actor("u-nobody", []));
  assert.equal(r.status, 403, r.text);
  r = await call("/api/finance/my/expense-options", "GET", undefined, reporter);
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(Object.keys(r.data.budgets[0]).sort(), ["id", "title"]);
  assert.doesNotMatch(r.text, /approved_amount|10000000/);
});

test("خلاصه فقط حقوق و پرسنل را به دارنده مجوز حقوق می‌دهد", async () => {
  const { actor, call } = setup();
  const summaryOnly = actor("u-summary", ["desk_editor"]);
  let r = await call("/api/finance/summary", "GET", undefined, summaryOnly);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.summary.payroll, null);
  assert.equal(r.data.summary.staff, null);
  for (const path of [
    "/api/finance/reporters", "/api/finance/employees",
    "/api/finance/reports/payroll?period=2026-01",
    "/api/finance/employees/u-reporter/history",
    "/api/finance/contributors"
  ]) {
    r = await call(path, "GET", undefined, summaryOnly);
    assert.equal(r.status, 403, path + " " + r.text);
  }
});

test("خودخدمتی مطلب و مشخصات خودش و فقط نرخ مصوب را می‌بیند", async () => {
  const { db, env, actor, call } = setup();
  const reporter = actor("u-reporter", ["reporter"]);
  const event = await recordFinancePublishEvent(env.DB, "art-1");
  assert.ok(event?.id);
  let r = await call("/api/finance/royalties/from-article", "POST", {
    article_id: "art-1", publish_event_id: event.id, content_code: "SHORT_NEWS"
  }, reporter);
  assert.equal(r.status, 201, r.text);

  r = await call("/api/finance/my/identity", "POST",
    { national_code: "0499370899", insurance_no: "12345678" }, reporter);
  assert.equal(r.status, 200, r.text);

  const draft = db.prepare(`SELECT v.id FROM fin_rate_card_versions v
    JOIN fin_rate_cards c ON c.id=v.rate_card_id WHERE v.status<>'approved' OR c.status<>'approved' LIMIT 1`).get();
  r = await call("/api/finance/rates", "GET", undefined, reporter);
  assert.equal(r.status, 200, r.text);
  assert.ok(r.data.items.length > 0);
  assert.ok(r.data.items.every((x) => x.version_status === "approved" && x.status === "approved"));
  if (draft) assert.ok(!r.data.items.some((x) => x.version_id === draft.id));
});

test("کاربر بی‌مجوز رویداد افتخاری را نمی‌بندد و تفکیک وظایف حق‌التحریر برقرار است", async () => {
  const { db, env, actor, call } = setup();
  const honoraryEvent = await recordFinancePublishEvent(env.DB, "art-honorary");
  let r = await call("/api/finance/royalties/from-article", "POST", {
    article_id: "art-honorary", publish_event_id: honoraryEvent.id, content_code: "SHORT_NEWS"
  }, actor("u-nobody", []));
  assert.equal(r.status, 403, r.text);
  assert.equal(db.prepare("SELECT processing_status FROM fin_publish_events WHERE id=?")
    .get(honoraryEvent.id).processing_status, "needs_review");

  const event = await recordFinancePublishEvent(env.DB, "art-1");
  const creator = actor("u-finance", ["finance_manager"]);
  r = await call("/api/finance/royalties/from-article", "POST", {
    article_id: "art-1", publish_event_id: event.id, content_code: "SHORT_NEWS"
  }, creator);
  assert.equal(r.status, 201, r.text);
  const royaltyId = r.data.id;

  r = await call(`/api/finance/royalties/${royaltyId}/review`, "POST", {}, creator);
  assert.equal(r.status, 403, r.text);
  r = await call(`/api/finance/royalties/${royaltyId}/review`, "POST", {},
    actor("u-reporter", ["reporter", "finance_manager"]));
  assert.equal(r.status, 403, r.text);
  const reviewer = actor("u-finance-2", ["finance_manager"]);
  r = await call(`/api/finance/royalties/${royaltyId}/review`, "POST", {}, reviewer);
  assert.equal(r.status, 200, r.text);
  for (const who of [creator, reviewer, actor("u-reporter", ["reporter", "finance_manager"])]) {
    r = await call(`/api/finance/royalties/${royaltyId}/approve`, "POST", {}, who);
    assert.equal(r.status, 403, r.text);
  }
  r = await call(`/api/finance/royalties/${royaltyId}/approve`, "POST", {},
    actor("u-finance-3", ["finance_manager"]));
  assert.equal(r.status, 200, r.text);
});

test("تیکتینگ زیرصفحه جدا دارد و پاسخ و وضعیت و اعلان مدیریتی درست ذخیره می‌شود", async () => {
  const { db, actor, ticketCall, now } = setup();
  for (const label of ["ثبت تیکت", "تیکت‌های من", "اعلان‌ها", "مدیریت تیکت‌ها"])
    assert.match(TICKETS_PANEL_HTML, new RegExp(label));
  assert.match(TICKETS_PANEL_HTML, /data-ticket-page/);
  assert.match(TICKETS_PANEL_HTML, /state\.is_senior/);

  const user = actor("u-reporter", ["reporter"]);
  const admin = actor(ADMIN_ID, ["admin"]);
  let r = await ticketCall("/api/tickets", "POST", {
    subject: "مشکل ورود", category: "اشکال فنی سایت", priority: "normal",
    description: "هنگام ورود به پنل خطا می‌بینم."
  }, user);
  assert.equal(r.status, 201, r.text);
  const ticketId = r.data.id;

  r = await ticketCall("/api/tickets/me", "GET", undefined, user);
  assert.equal(r.status, 200, r.text);
  assert.ok(!r.data.notifications.some((n) => n.title.startsWith("تیکت تازه:")));
  assert.deepEqual(r.data.admin_notifications, []);
  r = await ticketCall("/api/tickets/me", "GET", undefined, admin);
  assert.ok(r.data.admin_notifications.some((n) => n.title.startsWith("تیکت تازه:")));
  assert.ok(!r.data.notifications.some((n) => n.title.startsWith("تیکت تازه:")));

  r = await ticketCall(`/api/tickets/admin/${ticketId}/reply`, "POST",
    { body: "در حال بررسی است.", status: "in_review" }, admin);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.status, "in_review");
  assert.equal(db.prepare("SELECT status FROM support_tickets WHERE id=?").get(ticketId).status, "in_review");
  assert.equal(db.prepare("SELECT body FROM support_ticket_messages WHERE ticket_id=? ORDER BY created_at DESC LIMIT 1")
    .get(ticketId).body, "در حال بررسی است.");

  r = await ticketCall(`/api/tickets/admin/${ticketId}/reply`, "POST",
    { body: "مشکل برطرف شد.", status: "closed" }, admin);
  assert.equal(r.status, 200, r.text);
  const closed = db.prepare("SELECT status,closed_at FROM support_tickets WHERE id=?").get(ticketId);
  assert.equal(closed.status, "closed");
  assert.ok(closed.closed_at);
  assert.ok(now <= closed.closed_at);
});

test("پنل مالی تب مجاز، بارگذاری جزئی، دانلود امن و ورودی تومان دارد", () => {
  const ui = read("../src/finance-panel.js");
  assert.match(ui, /function tabAllowed\(tab\)/);
  assert.match(ui, /applyTabPermissions\(\)/);
  assert.match(ui, /cache\.loadErrors/);
  assert.match(ui, /function safe\(label,promise,fallback\)/);
  assert.match(ui, /openCard=firstCardFor\(b\.dataset\.tab\)/);
  assert.match(ui, /function downloadFile\(/);
  assert.match(ui, /if\(!r\.ok\)/);
  assert.match(ui, /refreshAfter\(/);
  for (const field of [
    "approved_amount_toman", "amount_toman", "allocated_amount_toman", "max_amount_toman"
  ]) assert.match(ui, new RegExp(field));
  assert.doesNotMatch(ui, /مبلغ ریال|سقف ریال|\(ریال\)/);
  assert.match(ui, /سازنده یا ذی‌نفع نمی‌تواند بررسی کند/);
  assert.match(ui, /سازنده، بررسی‌کننده یا ذی‌نفع نمی‌تواند تأیید کند/);
});
