import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { memberFetch, MEMBER_PANEL_HTML } from "../src/member-panel.js";
import { financeFetch } from "../src/finance.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
function d1(db) {
  const wrap = (sql, binds = []) => ({
    bind: (...args) => wrap(sql, args),
    async first() { return db.prepare(sql).get(...binds) ?? null; },
    async all() { return { results: db.prepare(sql).all(...binds) }; },
    async run() { const r = db.prepare(sql).run(...binds); return { meta: { changes: Number(r.changes) } }; }
  });
  return { prepare: (sql) => wrap(sql),
    async batch(statements) { const out = []; db.exec("BEGIN");
      try { for (const st of statements) out.push(await st.run()); db.exec("COMMIT"); }
      catch (e) { db.exec("ROLLBACK"); throw e; } return out; } };
}
function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../migrations/0001_editorial_core.sql"));
  db.exec(read("../migrations/0011_organization_structure.sql"));
  db.exec(read("../migrations/0066_department_editor_invitations.sql"));
  db.exec(read("../finance/migrations/0001_finance_core.sql"));
  db.exec(read("../migrations/0172_finance_rate_card_1405_draft.sql").split("\n").filter(l => !l.startsWith("ALTER TABLE")).join("\n"));
  const now = new Date().toISOString();
  db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES('49041eae-6a2f-4a83-96e4-97320c1a9e4a','مدیر ارشد نمونه','admin@example.ir','active',?,?)").run(now, now);
  db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT '49041eae-6a2f-4a83-96e4-97320c1a9e4a',id FROM roles WHERE code='admin'").run();
  db.exec(read("../migrations/0173_finance_rate_card_1405_approved.sql"));
  db.exec(read("../migrations/0174_finance_full_access_managers.sql"));
  db.exec(read("../migrations/0176_finance_operational_completion.sql"));
  for (const [id, name, role] of [
    ["u-member", "عضو نمونه", "desk_editor"],
    ["u-other", "عضو دیگر", "reporter"],
    ["u-finmgr", "مدیر مالی نمونه", "finance_manager"]
  ]) {
    db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES(?,?,?,'active',?,?)")
      .run(id, name, id + "@example.ir", now, now);
    db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE code=?").run(id, role);
  }
  db.exec(read("../migrations/0177_finance_honorary_collaboration.sql"));
  db.exec(read("../migrations/0179_finance_staff_payroll.sql"));
  db.exec(read("../migrations/0180_member_dashboard.sql"));
  db.exec(read("../migrations/0181_member_english_name.sql"));
  db.exec(read("../migrations/0182_member_gender.sql"));
  const env = { DB: d1(db), FINANCE_VAULT_KEY: "test-vault-key-at-least-32-characters-long" };
  const actor = (id, roles) => ({ id, roles });
  const call = async (path, method, body, who) => {
    const req = new Request("https://faslesevom.ir" + path, { method,
      headers: { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const res = path.startsWith("/api/members") ? await memberFetch(req, env, who) : await financeFetch(req, env, who);
    const buf = Buffer.from(await res.arrayBuffer());
    const text = buf.toString("utf8");
    let data = null; try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, text, buf, headers: res.headers };
  };
  return { db, env, actor, call };
}

test("members export: xlsx and pdf with column selection, masked only, managers only", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);
  const member = actor("u-member", ["desk_editor"]);
  const finmgr = actor("u-finmgr", ["finance_manager"]);

  // مشخصات و شبا و شماره ملی عضو نمونه
  let r = await call("/api/members/me", "PUT",
    { display_name: "عضو نمونه", father_name: "پدر نمونه", national_code: "0499370899", mobile: "09123456789", birth_date_jalali: "۱۳۷۰/۰۱/۰۱" }, member);
  assert.equal(r.status, 200, r.text);
  r = await call("/api/members/u-member/approve-changes", "POST", { decision: "approve" }, admin);
  assert.equal(r.status, 200, r.text);
  r = await call("/api/finance/my/bank-iban", "POST", { iban: "IR062960000000100324200001" }, member);
  assert.equal(r.status, 200, r.text);

  assert.match(MEMBER_PANEL_HTML, /خروجی اکسل/);
  assert.match(MEMBER_PANEL_HTML, /خروجی PDF و چاپ/);
  assert.match(MEMBER_PANEL_HTML, /ستون‌های خروجی را انتخاب کنید/);

  // عضو عادی خروجی نمی‌گیرد
  r = await call("/api/members/export.xlsx", "GET", undefined, member);
  assert.equal(r.status, 403);
  r = await call("/api/members/export.pdf", "GET", undefined, member);
  assert.equal(r.status, 403);

  // مدیر مالی به‌تنهایی خروجی اعضا نمی‌گیرد؛ با دسترسی اعطایی مدیر ارشد می‌گیرد.
  r = await call("/api/members/export.xlsx", "GET", undefined, finmgr);
  assert.equal(r.status, 403);
  r = await call("/api/members/export.xlsx?columns=display_name,national_code_masked,iban_masked,bogus", "GET", undefined, { ...finmgr, panelAccess: ["members"] });
  assert.equal(r.status, 200, r.text);
  assert.match(r.headers.get("content-type"), /spreadsheetml/);
  assert.equal(r.buf.subarray(0, 2).toString(), "PK");
  assert.ok(!r.text.includes("0499370899"), "شماره ملی کامل در خروجی نیست");
  assert.ok(!r.text.includes("2960000000100324200001"), "شبای کامل در خروجی نیست");

  // PDF چاپی مدیر ارشد با سربرگ و دکمه چاپ و ذخیره و فقط ماسک‌شده
  r = await call("/api/members/export.pdf?columns=display_name,birth_date,national_code_masked,iban_masked", "GET", undefined, admin);
  assert.equal(r.status, 200, r.text);
  assert.match(r.text, /پایگاه خبری فصل سوم/);
  assert.match(r.text, /ذخیره PDF/);
  assert.match(r.text, /۰۴۹\*\*\*\*۸۹۹/);
  assert.match(r.text, /۱۳۷۰\/۰۱\/۰۱/);
  assert.ok(!r.text.includes("0499370899"));
  assert.ok(!r.text.includes("2960000000100324200001"));
  assert.ok(!r.text.includes("تلفن همراه"), "ستون انتخاب‌نشده در خروجی نیست");

  // ممیزی خروجی ثبت شد
  const audits = db.prepare("SELECT COUNT(*) count FROM audit_logs WHERE action='member:members_exported'").get();
  assert.equal(audits.count, 2);
});

test("payslip print: branded payroll and royalty slips with print and save-pdf buttons", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);
  const member = actor("u-member", ["desk_editor"]);
  const other = actor("u-other", ["reporter"]);
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO fin_payslips(id,user_id,period,item_count,gross_amount_rial,deductions_amount_rial,
    net_amount_rial,paid_amount_rial,snapshot_json,status,kind,created_at)
    VALUES('slip-payroll','u-member','2026-12',2,100000000,0,100000000,0,?,'issued','payroll',?)`)
    .run(JSON.stringify({ personnel_code: "P-1", job_title: "کارمند نمونه",
      lines: [{ title: "حقوق پایه", line_kind: "earning", amount_rial: 100000000 }] }), now);
  db.prepare(`INSERT INTO fin_payslips(id,user_id,period,item_count,gross_amount_rial,deductions_amount_rial,
    net_amount_rial,paid_amount_rial,snapshot_json,status,kind,created_at)
    VALUES('slip-royalty','u-member','2026-12',1,3000000,0,3000000,0,?,'issued','royalty',?)`)
    .run(JSON.stringify({ batch_no: "B-1", items: [{ title: "خبر نمونه", published_at: "2026-12-01",
      gross_amount_rial: 3000000, deductions_amount_rial: 0, net_amount_rial: 3000000 }] }), now);

  let r = await call("/api/finance/payslips/slip-payroll/print", "GET", undefined, member);
  assert.equal(r.status, 200, r.text);
  assert.match(r.text, /پایگاه خبری فصل سوم/);
  assert.match(r.text, /فیش حقوقی کارمند/);
  assert.match(r.text, /چاپ فیش/);
  assert.match(r.text, /ذخیره PDF/);
  assert.match(r.text, /حقوق پایه/);
  assert.match(r.text, /خالص قابل پرداخت/);

  r = await call("/api/finance/payslips/slip-royalty/print", "GET", undefined, member);
  assert.equal(r.status, 200, r.text);
  assert.match(r.text, /فیش تسویه حق‌التحریر خبرنگار/);
  assert.match(r.text, /خبر نمونه/);

  // فیش دیگری برای عضو دیگر دیده نمی‌شود و مدیر می‌بیند
  r = await call("/api/finance/payslips/slip-payroll/print", "GET", undefined, other);
  assert.equal(r.status, 404);
  r = await call("/api/finance/payslips/slip-payroll/print", "GET", undefined, admin);
  assert.equal(r.status, 200);
});
