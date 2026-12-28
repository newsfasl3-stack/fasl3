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
    const text = await res.text();
    let data = null; try { data = JSON.parse(text); } catch {}
    return { status: res.status, data, text, headers: res.headers };
  };
  return { db, env, actor, call };
}

test("member dashboard: profile, sensitive approval, national masking, photo, iban, card readiness", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);
  const member = actor("u-member", ["desk_editor"]);
  const other = actor("u-other", ["reporter"]);
  const finmgr = actor("u-finmgr", ["finance_manager"]);

  // فیلدها خالی‌اند و داده‌ای ساخته نشده است
  let r = await call("/api/members/me", "GET", undefined, member);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.member.father_name, null);
  assert.equal(r.data.member.national_code, null);
  assert.equal(r.data.member.card_status, "not_issued");
  assert.equal(r.data.member.has_reporter_title, true, "دبیر علاوه بر سمت عنوان خبرنگار دارد");
  assert.match(r.data.member.display_title, /خبرنگار/);
  assert.match(r.data.member.reporter_title_note, /مشمول حق‌الزحمه نمی‌کند/);
  assert.match(MEMBER_PANEL_HTML, /پیشخوان اعضای فصل سوم/);
  assert.match(MEMBER_PANEL_HTML, /شبای بانکی من/);
  assert.match(MEMBER_PANEL_HTML, /انتخاب عکس از گوشی/);
  assert.match(MEMBER_PANEL_HTML, /ثبت یا ویرایش شبا/);
  assert.match(MEMBER_PANEL_HTML, /تاریخ تولد \(شمسی\)/);
  // فهرست اعضا در موبایل کارت خواناست، نه جدول فشرده با سرریز افقی
  assert.match(MEMBER_PANEL_HTML, /class="member-list"/);
  assert.match(MEMBER_PANEL_HTML, /member-item/);
  assert.match(MEMBER_PANEL_HTML, /اقلام ناقص کارت/);
  assert.match(MEMBER_PANEL_HTML, /word-break:break-all/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /table-wrap|min-width:760px/);
  // بخش‌های پیشخوان کشویی و در ابتدا همه بسته‌اند؛ فقط عنوان‌ها دیده می‌شود
  assert.match(MEMBER_PANEL_HTML, /acc-head/);
  assert.match(MEMBER_PANEL_HTML, /openCard=null/);
  assert.match(MEMBER_PANEL_HTML, /انتخاب از تقویم شمسی/);

  // ویرایش عمومی بی‌درنگ و فیلد حساس در انتظار تأیید مدیر
  r = await call("/api/members/me", "PUT",
    { display_name: "عضو نمونه", first_name_en: "Sample", last_name_en: "Member", father_name: "پدر نمونه", national_code: "0499370899",
      birth_date_jalali: "۱۳۶۸/۱۰/۱۱", gender: "male", mobile: "09123456789", phone: "02112345678", address: "نشانی نمونه" }, member);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.pending_approval, true);
  assert.equal(r.data.member.mobile, "09123456789");
  assert.equal(r.data.member.father_name, null);
  assert.ok(r.data.member.pending_changes);
  // شماره ملی خام در دیتابیس نیست
  const stored = db.prepare("SELECT pending_changes_json FROM member_profiles WHERE user_id='u-member'").get();
  assert.ok(!stored.pending_changes_json.includes("0499370899"));

  // عضو دیگر مشخصات و فهرست را نمی‌بیند
  r = await call("/api/members/u-member", "GET", undefined, other);
  assert.equal(r.status, 404);
  r = await call("/api/members", "GET", undefined, other);
  assert.equal(r.status, 403);

  // مدیر ارشد فهرست و جست‌وجو و تأیید تغییرات حساس
  r = await call("/api/members?q=" + encodeURIComponent("عضو نمونه"), "GET", undefined, admin);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.count, 1);
  assert.equal(r.data.items[0].national_code_masked, null);
  r = await call("/api/members/u-member/approve-changes", "POST", { decision: "approve" }, member);
  assert.equal(r.status, 403);
  r = await call("/api/members/u-member/approve-changes", "POST", { decision: "approve" }, admin);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.member.father_name, "پدر نمونه");
  assert.equal(r.data.member.full_name_en, "Sample Member");
  assert.equal(r.data.member.birth_date, "1990-01-01");
  assert.equal(r.data.member.birth_date_jalali, "۱۳۶۸/۱۰/۱۱");
  assert.equal(r.data.member.national_code, "0499370899");
  assert.equal(r.data.member.national_code_masked, "049****899");
  // مدیر مالی به‌تنهایی مشخصات و شماره ملی عضو دیگر را نمی‌بیند؛
  // فقط با دسترسی اعطایی مدیر ارشد به پیشخوان اعضا می‌بیند.
  r = await call("/api/members/u-member", "GET", undefined, finmgr);
  assert.equal(r.status, 404);
  r = await call("/api/members/u-member", "GET", undefined, { ...finmgr, panelAccess: ["members"] });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.member.national_code, "0499370899");
  r = await call("/api/members/me", "GET", undefined, finmgr);
  assert.equal(r.data.can_access_finance_management, true);
  assert.equal(r.data.can_manage_members, false);
  db.prepare("DELETE FROM fin_role_permissions WHERE role_id=(SELECT id FROM roles WHERE code='finance_manager')").run();
  r = await call("/api/finance/me", "GET", undefined, finmgr);
  assert.equal(r.status, 200, r.text);
  // مدیر مالی پیش‌فرض همه بخش‌های مالی را دارد ولی ابرکاربر نیست:
  // مدیریت مجوز، استثنای تفکیک وظایف، پشتیبان و گزارش محرمانه فقط مدیر ارشد است
  const seniorOnly = ["fin.permissions.manage", "fin.payment.override_sod",
    "fin.backup.manage", "fin.reports.confidential"];
  for (const code of seniorOnly) assert.equal(r.data.permissions[code], false, code);
  for (const [code, granted] of Object.entries(r.data.permissions))
    if (!seniorOnly.includes(code)) assert.equal(granted, true, code);

  // عکس امن
  const photo = Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64");
  r = await call("/api/members/me/photo", "POST", { mime_type: "image/jpeg", content_base64: photo }, member);
  assert.equal(r.status, 200, r.text);
  r = await call("/api/members/u-member/photo", "GET", undefined, member);
  assert.equal(r.status, 200);
  r = await call("/api/members/u-member/photo", "GET", undefined, other);
  assert.equal(r.status, 404);

  // شبا در پیشخوان خودش: ثبت، ماسک، تأیید مستقل مدیر مالی
  r = await call("/api/finance/my/bank-iban", "POST", { iban: "IR062960000000100324200001" }, member);
  assert.equal(r.status, 200, r.text);
  r = await call("/api/members/me", "GET", undefined, member);
  assert.match(r.data.member.iban_masked, /\*\*/);
  assert.equal(r.data.member.iban_verified, false);
  assert.ok(!r.text.includes("2960000000100324200001"));
  r = await call("/api/finance/contributors/u-member/verify-iban", "POST", {}, finmgr);
  assert.equal(r.status, 200, r.text);
  r = await call("/api/members/me", "GET", undefined, member);
  assert.equal(r.data.member.iban_verified, true);

  // سمت توسط مدیر ارشد و آماده‌سازی کارت شناسایی بدون صدور
  r = await call("/api/members/u-member/position", "POST", { position_title: "دبیر دپارتمان نمونه" }, admin);
  assert.equal(r.status, 200, r.text);
  r = await call("/api/members/u-member/card/prepare", "POST", {}, member);
  assert.equal(r.status, 403);
  r = await call("/api/members/u-member/card/prepare", "POST", {}, admin);
  assert.equal(r.status, 200, r.text);
  assert.match(r.data.membership_number, /^FASL3-\d{4}$/);
  assert.equal(r.data.card_status, "ready");
  assert.match(r.data.note, /هنوز صادر نشده/);
  const firstNumber = r.data.membership_number;
  r = await call("/api/members/u-member/card/prepare", "POST", {}, admin);
  assert.equal(r.data.membership_number, firstNumber);
  r = await call("/api/members/u-member/card/preview", "GET", undefined, member);
  assert.equal(r.status, 200);
  assert.match(r.text, /نمونه ـ صادر نشده/);
  assert.match(r.text, /عضو نمونه/);
  assert.match(r.text, /Sample Member/);
  assert.equal(db.prepare("SELECT card_issued_at FROM member_profiles WHERE user_id='u-member'").get().card_issued_at, null);
});

test("member edit: senior manager edits any member fully, self edits own, others cannot", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);
  const member = actor("u-member", ["desk_editor"]);
  const other = actor("u-other", ["reporter"]);
  const finmgr = actor("u-finmgr", ["finance_manager"]);
  assert.match(MEMBER_PANEL_HTML, /ویرایش مشخصات/);
  assert.match(MEMBER_PANEL_HTML, /ویرایش مشخصات من/);
  assert.match(MEMBER_PANEL_HTML, /member-edit-form/);
  assert.match(MEMBER_PANEL_HTML, /edit-birth-input/);

  // مدیر ارشد مشخصات کامل عضو را مستقیم ویرایش می‌کند، بدون صف تأیید
  let r = await call("/api/members/u-member", "PUT", {
    display_name: "عضو ویرایش‌شده", first_name_en: "Edited", last_name_en: "Member",
    father_name: "پدر ویرایش‌شده", national_code: "0499370899", birth_date_jalali: "۱۳۷۰/۰۱/۰۱",
    mobile: "09120000000", phone: "02100000000", address: "نشانی تازه",
    email: "edited@example.ir", position_title: "دبیر نمونه", desk_id: "desk-education-public",
    employment_status: "honorary"
  }, admin);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.pending_approval, false);
  assert.match(r.data.message, /مشخصات عضو ذخیره شد/);
  assert.equal(r.data.member.display_name, "عضو ویرایش‌شده");
  assert.equal(r.data.member.full_name_en, "Edited Member");
  assert.equal(r.data.member.father_name, "پدر ویرایش‌شده");
  assert.equal(r.data.member.national_code_masked, "049****899");
  assert.equal(r.data.member.birth_date_jalali, "۱۳۷۰/۰۱/۰۱");
  assert.equal(r.data.member.email, "edited@example.ir");
  assert.equal(r.data.member.desk_id, "desk-education-public");
  assert.ok(db.prepare("SELECT id FROM audit_logs WHERE action='member:profile_edited_by_senior_manager' AND entity_id='u-member'").get());

  // مشمول‌کردن بدون مصوبه رد می‌شود، با مصوبه ثبت می‌شود
  r = await call("/api/members/u-member", "PUT", { display_name: "عضو ویرایش‌شده", employment_status: "paid" }, admin);
  assert.equal(r.status, 400);
  r = await call("/api/members/u-member", "PUT",
    { display_name: "عضو ویرایش‌شده", employment_status: "paid", employment_approval_ref: "مصوبه نمونه ۱" }, admin);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.member.employment_label, "خبرنگار مشمول حق‌الزحمه");

  // عکس و شبای عضو توسط مدیر ارشد؛ شبا ماسک‌شده و نیازمند تأیید مستقل
  const photo = Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString("base64");
  r = await call("/api/members/u-member/photo", "POST", { mime_type: "image/jpeg", content_base64: photo }, admin);
  assert.equal(r.status, 200, r.text);
  r = await call("/api/members/u-member/iban", "POST", { iban: "IR062960000000100324200001" }, admin);
  assert.equal(r.status, 200, r.text);
  assert.match(r.data.iban_masked, /\*\*/);
  assert.equal(r.data.verification_required, true);

  // دیگران و مدیر مالی مشخصات، عکس و شبای عضو را ویرایش نمی‌کنند
  for (const who of [other, finmgr]) {
    r = await call("/api/members/u-member", "PUT", { display_name: "دستکاری" }, who);
    assert.equal(r.status, 403);
    r = await call("/api/members/u-member/photo", "POST", { mime_type: "image/jpeg", content_base64: photo }, who);
    assert.equal(r.status, 403);
    r = await call("/api/members/u-member/iban", "POST", { iban: "IR062960000000100324200001" }, who);
    assert.equal(r.status, 403);
  }
  // خود عضو مشخصات خودش را ویرایش می‌کند
  r = await call("/api/members/u-member", "PUT", { display_name: "عضو ویرایش‌شده", mobile: "09121111111" }, member);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.member.mobile, "09121111111");
  // جنسیت و خطاب خوش‌آمد
  r = await call("/api/members/me", "PUT", { gender: "female" }, member);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.member.gender_label, "خانم");
  assert.match(r.data.member.greeting_name, /^سرکار خانم /);
});

test("welcome card greets member with photo, title, missing items and guide links", async () => {
  const { MEMBER_PANEL_HTML } = await import("../src/member-panel.js");
  assert.match(MEMBER_PANEL_HTML, /صبح بخیر/); assert.match(MEMBER_PANEL_HTML, /عصر بخیر/); assert.match(MEMBER_PANEL_HTML, /شب بخیر/); assert.doesNotMatch(MEMBER_PANEL_HTML, /به پیشخوان اعضای فصل سوم خوش آمدید/);
  assert.match(MEMBER_PANEL_HTML, /اقلام ناقص شما/);
  assert.match(MEMBER_PANEL_HTML, /مطالب و مبالغ و فیش‌های من/);
  assert.match(MEMBER_PANEL_HTML, /ثبت هزینه ایاب‌وذهاب و مأموریت/);
  assert.match(MEMBER_PANEL_HTML, /\/panel\/finance#my/);
  // بخش‌های مشخصات و عکس و شبا فقط داخل کارت خوش‌آمدند و کارت تکراری جدا ندارند
  assert.doesNotMatch(MEMBER_PANEL_HTML, /card\("مشخصات من"/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /card\("عکس من"/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /card\("شبای بانکی من"/);
  assert.match(MEMBER_PANEL_HTML, /فهرست همه اعضای فصل سوم/);
  assert.match(MEMBER_PANEL_HTML, /name="gender"/);
  assert.match(MEMBER_PANEL_HTML, /greeting_name/);
});

test("display title is reporter plus a single position; role management sits under each member name", async () => {
  const { MEMBER_PANEL_HTML } = await import("../src/member-panel.js");
  assert.match(MEMBER_PANEL_HTML, /esc\(title\)/);
  assert.match(MEMBER_PANEL_HTML, /نقش‌های فعلی/);
  assert.match(MEMBER_PANEL_HTML, /مدیریت نقش‌ها ـ دادن یا برداشتن نقش/);
  assert.match(MEMBER_PANEL_HTML, /data-action="save-member-roles"/);
  assert.match(MEMBER_PANEL_HTML, /name="member-role"/);
  assert.match(MEMBER_PANEL_HTML, /roleSection\(m\)/);
  // بخش نقش‌ها زیر سربرگ نام عضو و پیش از ردیف‌های مشخصات می‌آید
  assert.ok(MEMBER_PANEL_HTML.indexOf("roleSection(m)") < MEMBER_PANEL_HTML.indexOf('class="member-rows"'));
  assert.match(MEMBER_PANEL_HTML, /\.role-options\{display:grid;grid-template-columns:1fr/);
});

test("senior manager gives and removes member roles under the member name; others cannot", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]);
  const member = actor("u-member", ["desk_editor"]);
  const granted = { id: "u-finmgr", roles: ["finance_manager"], panelAccess: ["members"] };

  // فهرست: نقش‌های فعلی ساخت‌یافته و فهرست همه نقش‌ها فقط برای مدیر ارشد
  let r = await call("/api/members", "GET", undefined, admin);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.can_manage_roles, true);
  assert.ok(r.data.available_roles.length <= 16, "فقط نقش‌های اصلی برای انتخاب هست");
  assert.ok(r.data.available_roles.every(x => !["finance_officer","technical_support","researcher","seo_editor","employee","scientific_collaborator"].includes(x.code)), "نقش فرعی در فهرست تخصیص نیست");
  assert.ok(r.data.available_roles.some(x => x.code === "media_manager"), "مدیر رسانه در فهرست اصلی هست");
  const listed = r.data.items.find(m => m.user_id === "u-member");
  assert.deepEqual(listed.roles.map(x => x.code), ["desk_editor"]);
  r = await call("/api/members", "GET", undefined, granted);
  assert.equal(r.status, 200, r.text);
  assert.equal(r.data.can_manage_roles, false);
  assert.deepEqual(r.data.available_roles, []);
  assert.ok(r.data.items.find(m => m.user_id === "u-member").roles.length, "نقش فعلی دیده می‌شود");

  // دادن نقش تازه و برداشتن نقش قبلی، ذخیره و اعمال در پایگاه داده
  r = await call("/api/members/u-member/roles", "PUT",
    { roles: ["reporter", "dept_business_editor"] }, admin);
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.data.roles.map(x => x.code).sort(), ["dept_business_editor", "reporter"]);
  assert.match(r.data.message, /نقش ثبت شد/);
  assert.deepEqual(
    db.prepare("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id='u-member' ORDER BY r.code")
      .all().map(x => x.code),
    ["dept_business_editor", "reporter"]);
  assert.ok(db.prepare("SELECT id FROM audit_logs WHERE action='member:roles_changed' AND entity_id='u-member'").get());
  r = await call("/api/members?q=" + encodeURIComponent("عضو نمونه"), "GET", undefined, admin);
  assert.deepEqual(r.data.items[0].roles.map(x => x.code).sort(), ["dept_business_editor", "reporter"]);

  // دیگران، حتی دارای دسترسی پیشخوان اعضا، نقش نمی‌دهند و برنمی‌دارند
  for (const who of [member, granted]) {
    r = await call("/api/members/u-member/roles", "PUT", { roles: ["admin"] }, who);
    assert.equal(r.status, 403);
  }
  // نقش خالی یا نامعتبر رد می‌شود و نقش‌های قبلی می‌مانند
  r = await call("/api/members/u-member/roles", "PUT", { roles: [] }, admin);
  assert.equal(r.status, 400);
  r = await call("/api/members/u-member/roles", "PUT", { roles: ["no_such_role"] }, admin);
  assert.equal(r.status, 400);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM user_roles WHERE user_id='u-member'").get().c, 2);
  // مدیر ارشد نقش خودش و آخرین مدیر ارشد را برنمی‌دارد
  r = await call("/api/members/49041eae-6a2f-4a83-96e4-97320c1a9e4a/roles", "PUT", { roles: ["reporter"] }, admin);
  assert.equal(r.status, 400);
  r = await call("/api/members/49041eae-6a2f-4a83-96e4-97320c1a9e4a/roles", "PUT",
    { roles: ["reporter"] }, actor("u-other", ["admin"]));
  assert.equal(r.status, 403, "تغییر نقش مدیر فقط با مدیر رسانه است");
  assert.ok(db.prepare(`SELECT 1 ok FROM user_roles ur JOIN roles r ON r.id=ur.role_id
    WHERE ur.user_id='49041eae-6a2f-4a83-96e4-97320c1a9e4a' AND r.code='admin'`).get());
});

test("login lands on members dashboard by default", () => {
  const panel = read("../src/panel.js");
  assert.match(panel, /window\.location\.assign\(afterLoginDestination\(\)\)/);
});

test("open headers are mustard and open subsections a distinct blue", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.match(panel, /\.nav-group\[open\] summary\{background:#daa521/);
  assert.match(panel, /\.nav-group-items button\{[^}]*background:#dbeafe/);
  assert.match(panel, /\.nav-group-items button\.on\{background:#2563eb/);
  assert.match(MEMBER_PANEL_HTML, /\.acc\.open \.acc-head\{background:var\(--gold\)/);
  assert.match(MEMBER_PANEL_HTML, /\.acc\.open \.acc-body\{background:#e8f1fb/);
  assert.match(MEMBER_PANEL_HTML, /\.welcome-panel\{background:#e8f1fb/);
});

test("logout is a numbered header in members dashboard and editorial section, not in either page header", () => {
  const panel = read("../src/panel.js");
  assert.doesNotMatch(panel, /top-nav-logout/);
  assert.ok(panel.includes('class:"logout-nav",type:"button",onclick:logout},[fa(navNo)+". خروج"]'));
  assert.ok(MEMBER_PANEL_HTML.includes('data-action="logout"'));
  assert.ok(MEMBER_PANEL_HTML.includes("fa(logoutGroupNo)"));
  assert.ok(MEMBER_PANEL_HTML.includes(". خروج"));
  assert.match(MEMBER_PANEL_HTML, /fetch\("\/api\/auth\/logout",\{method:"POST",credentials:"same-origin"/);
  assert.match(MEMBER_PANEL_HTML, /sessionStorage\.removeItem\("t"\)/);
  assert.match(MEMBER_PANEL_HTML, /sessionStorage\.removeItem\("active-role"\)/);
  const memberHeader = MEMBER_PANEL_HTML.slice(MEMBER_PANEL_HTML.indexOf("<header>"), MEMBER_PANEL_HTML.indexOf("</header>"));
  assert.doesNotMatch(memberHeader, /خروج|logout/);
});

test("members dashboard headers are grouped with sub-pages, not a flat list", () => {
  for (const group of ["۱. مشخصات من","۲. مالی من","مدیریت مالی","تیکتینگ","بخش تحریریه"]) assert.ok(MEMBER_PANEL_HTML.includes(group), group);
  assert.match(MEMBER_PANEL_HTML, /class="welcome-group"/);
  assert.match(MEMBER_PANEL_HTML, /class="welcome-sub"/);
  assert.match(MEMBER_PANEL_HTML, /\.welcome-group\[open\]>summary\{background:var\(--gold\)/);
  assert.match(MEMBER_PANEL_HTML, /\.welcome-sub a,\.welcome-steps \.welcome-sub button\{background:#dbeafe/);
  assert.match(MEMBER_PANEL_HTML, /welcome-sub a\.active.*background:#2563eb/);
});

test("finance manager dashboard and view-as panel expose every finance section directly", () => {
  const panel = read("../src/panel.js");
  const finance = read("../src/finance-panel.js");
  for (const section of ["summary","royalties","payments","staff","records","rates","disputes","admin","reports","permissions"]) {
    assert.ok(MEMBER_PANEL_HTML.includes('["'+section+'"'), section);
    assert.ok(panel.includes('["'+section+'"'), section);
    assert.ok(finance.includes('data-tab="'+section+'"'), section);
  }
  // سربرگ مالی از پرچم سرور می‌آید، نه حدس مرورگر از روی نام نقش
  assert.match(MEMBER_PANEL_HTML, /var financeSections=me\.can_access_finance_management\?/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /financeSections=\(me\.is_finance_manager/);
  assert.match(panel, /financeOnly\?"بخش مالی":"بخش تحریریه"/);
  assert.match(finance, /"admin","reports","permissions"/);
});

test("account view is not the finance manager landing content below the headers", () => {
  const panel = read("../src/panel.js");
  assert.ok(panel.includes('if(financeOnly)tabs=[["finance","بخش مالی"],["account","حساب کاربری"]]'));
  assert.ok(panel.includes('S.tab=financeOnly?"finance":tabs[0][0]'));
  assert.ok(panel.includes('else if(S.tab==="finance")financeHomeView(main);else if(S.tab==="account")accountView(main);'));
  assert.doesNotMatch(panel, /financeOnly\?"account"/);
});

test("account view opens only from its own sub-header click, never below another section", () => {
  const panel = read("../src/panel.js");
  assert.match(panel, /accountExplicit:false,openNavGroup:null/);
  assert.match(panel, /S\.accountExplicit=tab==="account"&&explicitAccount===true/);
  assert.match(panel, /setTab\(t\.id,false,t\.id==="account"\)/);
  assert.match(panel, /if\(S\.tab==="account"&&!S\.accountExplicit\)closeAccountView\(\)/);
  // لینک مستقیم /panel/account صفحه خودش را باز می‌کند و به داشبورد برنمی‌گردد
  assert.match(panel, /S\.tab=tabFromPath\(\);var path=window\.location\.pathname;S\.accountExplicit=path==="\/panel\/account"\|\|path==="\/panel\/account\/"/);
  assert.match(panel, /group\.id!=="account"\)\{closeAccountView\(\);S\.openNavGroup=group\.id;S\.closedNavGroup=null;render\(\)\}/);
  assert.match(panel, /group\.id==="account"&&details\.open\)\{closeAccountView\(\);S\.openNavGroup=null;S\.closedNavGroup=group\.id;render\(\)\}/);
  assert.match(panel, /mem\("active-role",S\.activeRole\);broadcastSession\("role"\);closeAccountView\(\)/);
  assert.equal((panel.match(/accountView\(main\)/g) || []).length, 1);
});

test("senior manager finance header comes from the server flag, not a guessed editorial header", () => {
  const panel = read("../src/panel.js");
  const header = read("../src/panel-header.js");
  // منوی حدسی مرورگر حذف شده است: پنل تحریریه از روی نقش admin سربرگ مالی نمی‌سازد
  assert.doesNotMatch(panel, /group\.id==="account"&&has\(\["admin"\]\)/);
  // هدر مشترک و پیشخوان اعضا سربرگ مدیریت مالی را فقط با پرچم سرور نشان می‌دهند
  assert.match(header, /if\(d\.can_access_finance_management\)links\.push\(\["مدیریت مالی","\/panel\/finance#summary"\]\)/);
  assert.match(MEMBER_PANEL_HTML, /hasFinanceGroup\?'<details class="welcome-group"><summary>'\+fa\(financeGroupNo\)\+'\. مدیریت مالی<\/summary>/);
});

test("each role sees only its own dashboard headers; honorary expense stays for every role", async () => {
  const { actor, call } = setup();
  // دبیر دپارتمان: سربرگ مدیریت مالی ندارد، ولی ثبت هزینه ایاب‌وذهاب و مأموریت برایش می‌ماند
  const dept = actor("u-member", ["dept_citizenship_editor"]);
  let r = await call("/api/members/me", "GET", undefined, dept);
  assert.equal(r.data.is_finance_manager, false);
  assert.equal(r.data.can_access_finance_management, false, "مجوزهای fin.self سربرگ مدیریت مالی نمی‌سازد");
  assert.equal(r.data.can_manage_members, false);
  assert.equal(r.data.is_manager, false);
  assert.match(MEMBER_PANEL_HTML, /ثبت هزینه ایاب‌وذهاب و مأموریت/);
  assert.match(MEMBER_PANEL_HTML, /var financeSections=me\.can_access_finance_management\?/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /financeSections=\(me\.is_finance_manager/);
  // خبرنگار/کارکنان مشمول حق‌التحریر: فقط مطالب و مبالغ و فیش و درخواست خودش، نه مدیریت مالی دیگران
  for (const role of ["reporter", "provincial_reporter", "employee"]) {
    r = await call("/api/members/me", "GET", undefined, actor("u-other", [role]));
    assert.equal(r.data.is_finance_manager, false, role);
    assert.equal(r.data.can_access_finance_management, false, role);
    assert.equal(r.data.can_manage_members, false, role);
  }
  assert.match(MEMBER_PANEL_HTML, /مطالب و مبالغ و فیش‌های من/);
  const financePanel = read("../src/finance-panel.js");
  assert.match(financePanel, /if\(!requirePermission\("fin\.view\.summary"\)&&requirePermission\("fin\.self\.view"\)\)/);
  // مدیر مالی فقط مالی؛ مدیر ارشد همه
  r = await call("/api/members/me", "GET", undefined, actor("u-finmgr", ["finance_manager"]));
  assert.equal(r.data.is_finance_manager, true);
  assert.equal(r.data.can_access_editorial, false);
  r = await call("/api/members/me", "GET", undefined, actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin"]));
  assert.equal(r.data.is_manager, true);
  assert.equal(r.data.can_access_finance_management, true);
  assert.match(MEMBER_PANEL_HTML, /مدیریت مالی ـ نمای کلی/);
  // ارجاعات سردبیر زیر نمای کلی برای هیچ نقشی نیست؛ سربرگ مستقلش می‌ماند
  const panelSrc = read("../src/panel.js");
  assert.doesNotMatch(panelSrc, /ارجاعات سردبیر به دپارتمان/);
  assert.doesNotMatch(panelSrc, /مشاهده همه ارجاعات/);
  assert.match(panelSrc, /label:assignmentLabel/);
  // نقش فعال مشاهده به‌عنوان در پیشخوان، مالی و تیکتینگ فرستاده می‌شود
  for (const f of ["../src/member-panel.js", "../src/finance-panel.js", "../src/tickets.js"]) {
    const src = read(f);
    assert.match(src, /activeRole=localStorage\.getItem\("fasl3-active-role"\)\|\|sessionStorage\.getItem\("active-role"\)/, f);
    assert.match(src, /headers\["x-active-role"\]=activeRole/, f);
  }
});

test("تغییر نقش در سربرگ پیشخوان", () => { const src = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8"); assert.ok(src.includes('id="role-switch"')); assert.ok(src.includes("تغییر نقش:")); assert.ok(src.includes("با کدام نقش وارد می‌شوید؟")); });

test("فهرست اعضا سربرگ شماره‌دار پیشخوان است و زیر صفحه نمی‌آید؛ همه نقش‌ها بررسی شدند", async () => {
  const { actor, call } = setup();
  const roles = ["admin","auditor","chief_editor","dept_business_editor","dept_citizenship_editor","dept_education_editor","dept_international_editor","dept_multimedia_editor","dept_other_editor","dept_society_editor","desk_editor","development_manager","fact_checker","managing_director","media_manager","multimedia_producer","provincial_coordinator","provincial_reporter","reporter","research_evaluation_manager","researcher","scientific_collaborator","seo_editor","volunteer_writer","finance_manager","employee","finance_officer","finance_support_manager","technical_support"];
  assert.equal(roles.length, 29);
  for (const role of roles) {
    const r = await call("/api/members/me", "GET", undefined, actor("u-member", [role]));
    assert.equal(r.status, 200, role + " " + r.text);
    assert.equal(r.data.can_manage_members, role === "admin" || role === "media_manager", role);
  }
  const granted = await call("/api/members/me", "GET", undefined,
    { id: "u-finmgr", roles: ["finance_manager"], panelAccess: ["members"] });
  assert.equal(granted.data.can_manage_members, true);
  // سربرگ شماره‌دار داخل پیشخوان من است و صفحه فقط پس از کلیک همان سربرگ ساخته می‌شود
  assert.match(MEMBER_PANEL_HTML, /data-action="open-members-list"/);
  assert.match(MEMBER_PANEL_HTML, /fa\(membersGroupNo\)\+'. فهرست همه اعضای فصل سوم<\/button>'/);
  assert.match(MEMBER_PANEL_HTML, /me\.can_manage_members&&openCard==="فهرست همه اعضای فصل سوم"\?'<section class="card members-page">/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /card\("فهرست همه اعضای فصل سوم"/);
  assert.ok(MEMBER_PANEL_HTML.includes('if(me.can_manage_members&&openCard==="فهرست همه اعضای فصل سوم")loadMembers("");'));
  assert.match(MEMBER_PANEL_HTML, /\.members-page\{padding:18px\}/);
});

test("خروجی مشخصات اعضا سربرگ و صفحه جدا دارد و بالای فهرست اعضا نیست", () => {
  // سربرگ شماره‌دار جدا در پیشخوان من، پس از سربرگ فهرست اعضا
  assert.match(MEMBER_PANEL_HTML, /data-action="open-members-export"/);
  assert.match(MEMBER_PANEL_HTML, /fa\(exportGroupNo\)\+'. خروجی مشخصات اعضا<\/button>'/);
  assert.ok(MEMBER_PANEL_HTML.indexOf('data-action="open-members-list"') <
    MEMBER_PANEL_HTML.indexOf('data-action="open-members-export"'));
  // صفحه جدا فقط با زدن همان سربرگ ساخته می‌شود و جست‌وجو و ستون و دکمه‌های خروجی آنجاست
  assert.match(MEMBER_PANEL_HTML, /me\.can_manage_members&&openCard==="خروجی مشخصات اعضا"\?'<section class="card members-page export-page">/);
  assert.match(MEMBER_PANEL_HTML, /id="export-q"/);
  assert.ok(MEMBER_PANEL_HTML.includes('if(me.can_manage_members&&openCard==="خروجی مشخصات اعضا")renderExportColumns();'));
  assert.match(MEMBER_PANEL_HTML, /document\.getElementById\("export-q"\)/);
  // در صفحه فهرست اعضا دیگر بخش خروجی نیست
  const listPage = MEMBER_PANEL_HTML.slice(
    MEMBER_PANEL_HTML.indexOf('openCard==="فهرست همه اعضای فصل سوم"?'),
    MEMBER_PANEL_HTML.indexOf('openCard==="خروجی مشخصات اعضا"?'));
  assert.doesNotMatch(listPage, /export-cols|export-members|خروجی مشخصات اعضا/);
  assert.match(listPage, /members-list/);
});

test("main roles only: minor role preserved on save, new minor assignment rejected, confirmation message", async () => {
  const { db, actor, call } = setup();
  const admin = actor("49041eae-6a2f-4a83-96e4-97320c1a9e4a", ["admin","media_manager"]);
  db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT 'u-member',id FROM roles WHERE code='technical_support'").run();
  let r = await call("/api/members/u-member/roles", "PUT", { roles: ["media_manager"] }, admin);
  assert.equal(r.status, 200, r.text);
  assert.match(r.data.message, /نقش ثبت شد/);
  assert.match(r.data.message, /مدیر رسانه/);
  const codes = db.prepare("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id='u-member' ORDER BY r.code").all().map(x => x.code);
  assert.deepEqual(codes, ["media_manager", "technical_support"], "نقش فرعی قبلی حفظ شد");
  r = await call("/api/members/u-member/roles", "PUT", { roles: ["seo_editor"] }, admin);
  assert.equal(r.status, 400);
  assert.match(MEMBER_PANEL_HTML, /role-save-status/);
  assert.match(MEMBER_PANEL_HTML, /نقش ثبت نشد/);
});
