import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { memberFetch, MEMBER_PANEL_HTML, MEMBER_EXPORT_COLUMNS } from "../src/member-panel.js";
import { PANEL_HEADER_CSS, PANEL_HEADER_JS, panelHeader } from "../src/panel-header.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const memberSrc = read("../src/member-panel.js");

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
  const now0 = new Date().toISOString();
  db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES('49041eae-6a2f-4a83-96e4-97320c1a9e4a','مدیر ارشد نمونه','admin@example.ir','active',?,?)").run(now0, now0);
  db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT '49041eae-6a2f-4a83-96e4-97320c1a9e4a',id FROM roles WHERE code='admin'").run();
  db.exec(read("../migrations/0173_finance_rate_card_1405_approved.sql"));
  db.exec(read("../migrations/0174_finance_full_access_managers.sql"));
  db.exec(read("../migrations/0176_finance_operational_completion.sql"));
  db.exec(read("../migrations/0177_finance_honorary_collaboration.sql"));
  db.exec(read("../migrations/0179_finance_staff_payroll.sql"));
  db.exec(read("../migrations/0180_member_dashboard.sql"));
  db.exec(read("../migrations/0181_member_english_name.sql"));
  db.exec(read("../migrations/0182_member_gender.sql"));
  const now = new Date().toISOString();
  for (const [code, title] of [["employee", "کارکنان فصل سوم"], ["auditor", "بازرس"],
    ["technical_support", "پشتیبان فنی و زیرساخت"], ["media_manager", "مدیر رسانه"],
    ["managing_director", "مدیرمسئول"], ["development_manager", "مدیر توسعه و برنامه‌ریزی"]])
    db.prepare("INSERT OR IGNORE INTO roles(id,code,title) VALUES(?,?,?)").run("role-" + code, code, title);
  const users = [
    ["u-fin", "finance_manager", "خبرنگار و مدیر مالی"],
    ["u-emp", "employee", null],
    ["u-aud", "auditor", null],
    ["u-tech", "technical_support", "پشتیبانی فنی"],
    ["u-rep", "reporter", null],
    ["u-desk", "desk_editor", "دبیر حقوق شهروندی"],
    ["u-media", "media_manager", null],
    ["u-md", "managing_director", null],
    ["u-dev", "development_manager", null]
  ];
  for (const [id, role, position] of users) {
    db.prepare("INSERT INTO users(id,display_name,email,status,created_at,updated_at) VALUES(?,?,?,'active',?,?)")
      .run(id, "عضو " + id, id + "@example.ir", now, now);
    db.prepare("INSERT INTO user_roles(user_id,role_id) SELECT ?,id FROM roles WHERE code=?").run(id, role);
    if (position) {
      db.prepare("INSERT OR IGNORE INTO member_profiles(user_id,position_title,updated_at) VALUES(?,?,?)").run(id, position, now);
    }
  }
  // تولد میلادی ذخیره‌شده؛ نمایش و خروجی باید شمسی باشد
  db.prepare("INSERT OR IGNORE INTO member_profiles(user_id,birth_date,updated_at) VALUES('u-fin','1990-01-01',?)").run(now);
  db.prepare("UPDATE member_profiles SET birth_date='1990-01-01' WHERE user_id='u-fin'").run();
  const env = { DB: d1(db), FINANCE_VAULT_KEY: "test-vault-key-at-least-32-characters-long" };
  const me = async (id, role) => {
    const res = await memberFetch(new Request("https://faslesevom.ir/api/members/me"), env, { id, roles: [role] });
    return { status: res.status, data: await res.json() };
  };
  return { db, env, me };
}

test("۱) منوی حدسی مرورگر نیست؛ editorial_menu خالی یعنی نبود دسته تحریریه", () => {
  assert.doesNotMatch(memberSrc, /if\(!editorialGroups\.length&&/);
  assert.match(MEMBER_PANEL_HTML, /var editorialGroups=me\.editorial_menu\|\|\[\];/);
  assert.match(MEMBER_PANEL_HTML, /editorialMenu\?'<section class="menu-category" aria-label="دسته بخش تحریریه">/);
});

test("۲) سمت نمایشی: خبرنگار فقط برای نقش‌های مقرر", async () => {
  const { me } = setup();
  assert.equal((await me("u-fin", "finance_manager")).data.member.display_title, "مدیر مالی");
  assert.equal((await me("u-emp", "employee")).data.member.display_title, "کارکنان فصل سوم");
  assert.equal((await me("u-aud", "auditor")).data.member.display_title, "بازرس");
  assert.equal((await me("u-tech", "technical_support")).data.member.display_title, "پشتیبانی فنی");
  assert.equal((await me("u-rep", "reporter")).data.member.display_title, "خبرنگار");
  assert.equal((await me("u-desk", "desk_editor")).data.member.display_title, "خبرنگار و دبیر حقوق شهروندی");
});

test("۳) یادداشت فیلد حساس فقط در زیرصفحه مشخصات من است", () => {
  assert.doesNotMatch(memberSrc, /notice\.textContent=d\.sensitive_fields_note/);
  assert.match(MEMBER_PANEL_HTML, /class="notice sensitive-note"/);
  assert.match(MEMBER_PANEL_HTML, /\.notice:empty\{display:none\}/);
});

test("۴) فرم جست‌وجوی خروجی با Enter رفرش نمی‌کند و دکمه اعمال دارد", () => {
  assert.match(MEMBER_PANEL_HTML, /id="export-search-form"[\s\S]*?اعمال جست‌وجو<\/button><\/form>/);
  assert.match(MEMBER_PANEL_HTML, /f\.id==="export-search-form"\)\{e\.preventDefault\(\)/);
});

test("۵) ویرایش عضو زیرصفحه جداست و دکمه ثبت سمت با prompt نیست", () => {
  assert.match(MEMBER_PANEL_HTML, /id="member-editor-page"/);
  assert.match(MEMBER_PANEL_HTML, /editingMember=membersById\[b\.dataset\.id\]/);
  assert.doesNotMatch(memberSrc, /prompt\(|set-position|ثبت سمت<\/button>/);
  // فهرست زیر فرم ویرایش نمی‌ماند: در شاخه ویرایش فقط صفحه ویرایش رندر می‌شود
  assert.match(MEMBER_PANEL_HTML, /if\(editingMember\)\{root\.innerHTML='<section class="card members-page" id="member-editor-page">/);
});

test("۶) تولد شمسی، وضعیت حساب فارسی، جای‌نگهدار فارسی، پیام ساده به‌جای Worker", async () => {
  const { me } = setup();
  const fin = (await me("u-fin", "finance_manager")).data.member;
  assert.equal(fin.birth_date_jalali, "۱۳۶۸/۱۰/۱۱");
  assert.equal(fin.user_status_label, "فعال");
  assert.equal(MEMBER_EXPORT_COLUMNS.user_status[1](fin), "فعال");
  assert.equal(MEMBER_EXPORT_COLUMNS.birth_date[1](fin), "۱۳۶۸/۱۰/۱۱");
  assert.match(MEMBER_PANEL_HTML, /row\("تاریخ تولد",fa\(m\.birth_date_jalali/);
  assert.match(MEMBER_PANEL_HTML, /placeholder="نام به انگلیسی"/);
  assert.match(MEMBER_PANEL_HTML, /placeholder="نام خانوادگی به انگلیسی"/);
  assert.doesNotMatch(memberSrc, /First name|Last name|در Worker/);
  assert.match(memberSrc, /ثبت امن این مشخصات فعلاً ممکن نیست؛ لطفاً به مدیر ارشد اطلاع دهید/);
});

test("۷) خوشامد محترم حتی در fallback، نقش یک‌بار، برچسب نقش فعال خوانا", () => {
  assert.match(MEMBER_PANEL_HTML, /function respectfulTitle\(t\)\{[^}]*محترم/);
  assert.match(MEMBER_PANEL_HTML, /selectedRoleTitle=respectfulTitle\(selectedRole\?selectedRole\.title:\(m\.display_title\|\|"عضو فصل سوم"\)\)/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /به‌عنوان «'\+esc\(selectedRoleTitle\)/);
  assert.match(MEMBER_PANEL_HTML, /class="active-role-label">نقش فعال: /);
  assert.match(PANEL_HEADER_CSS, /\.active-role-label\{background:#fff;color:#013765/);
});

test("۸) هدر: aria-current هم‌هش، موبایل می‌پیچد، تغییر نقش لینک قبلی را همان لحظه پاک می‌کند، ارتفاع رزرو است", () => {
  assert.match(PANEL_HEADER_JS, /var current=path===parts\[0\]&&hash===linkHash/);
  assert.match(PANEL_HEADER_JS, /addEventListener\("hashchange"/);
  assert.match(PANEL_HEADER_CSS, /@media\(max-width:700px\)\{[\s\S]*\.panel-access-nav-inner\{[^}]*flex-wrap:wrap;overflow-x:visible/);
  assert.match(PANEL_HEADER_JS, /#active-role-select,\.role-view-select[\s\S]*inner\.innerHTML=""/);
  assert.match(PANEL_HEADER_CSS, /\.panel-access-nav\{[^}]*min-height:47px/);
  assert.match(PANEL_HEADER_CSS, /\.panel-access-nav\{min-height:89px\}/);
  assert.doesNotMatch(panelHeader("ت", "ز"), /panel-access-nav" aria-label="بخش‌های قابل دسترس" hidden/);
});

test("۹) ورودی موبایل ۱۶ پیکسل، کنتراست فرعی روی آبی روشن، نشانه ＋/−، گروه تک‌عضوی مستقیم", () => {
  assert.match(MEMBER_PANEL_HTML, /@media\(max-width:700px\)\{input,textarea,select\{font-size:16px\}/);
  assert.match(PANEL_HEADER_CSS, /#role-switch select[^{]*\{font-size:16px\}/);
  assert.match(MEMBER_PANEL_HTML, /\.welcome-panel \.muted,\.welcome-panel label[^{]*\{color:#334e68\}/);
  assert.match(MEMBER_PANEL_HTML, /\.welcome-group>summary::after\{content:"＋"/);
  assert.match(MEMBER_PANEL_HTML, /\.welcome-group\[open\]>summary::after\{content:"−"\}/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /▾/);
  assert.match(MEMBER_PANEL_HTML, /if\(g\.items\.length===1\)return '<a class="btn welcome-direct"/);
  assert.match(MEMBER_PANEL_HTML, /welcome-direct" href="\/panel\/tickets">/);
});

test("۱۰) ثبت هزینه در هدر برای همه؛ سربرگ مالی فقط از پرچم سرور", async () => {
  assert.match(PANEL_HEADER_JS, /links\.push\(\["ثبت هزینه ایاب‌وذهاب و مأموریت","\/panel\/finance#my-expense"\]\)/);
  assert.doesNotMatch(PANEL_HEADER_JS, /editorial_menu/);
  assert.match(PANEL_HEADER_JS, /if\(d\.can_access_finance_management\)links\.push\(\["مدیریت مالی"/);
  assert.doesNotMatch(PANEL_HEADER_JS, /is_development_manager|is_finance_manager/);
  assert.match(MEMBER_PANEL_HTML, /var financeSections=me\.can_access_finance_management\?/);
  assert.doesNotMatch(MEMBER_PANEL_HTML, /financeSections=\(me\.is_finance_manager/);
  const { db, me } = setup();
  // مدیر رسانه و مدیرمسئول دسترسی کامل مالی دارند؛ حتی بدون ردیف مجوز
  db.exec("DELETE FROM fin_role_permissions WHERE role_id IN (SELECT id FROM roles WHERE code IN ('media_manager','managing_director','development_manager'))");
  assert.equal((await me("u-media", "media_manager")).data.can_access_finance_management, true);
  assert.equal((await me("u-md", "managing_director")).data.can_access_finance_management, true);
  // مدیر توسعه فقط اگر سرور (مجوز اعطایی) مجاز بداند
  assert.equal((await me("u-dev", "development_manager")).data.can_access_finance_management, false);
});
