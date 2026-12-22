import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { applyRoleView } from "../src/role-view.js";

// نمای نقش (دستور شهرام، ۲۳ آذر ۱۴۰۵): کاربر چندنقشه پنل را بر اساس هر
// نقش می‌بیند؛ نقش فعال سمت سرور با نقش‌های واقعی سنجیده می‌شود و فقط
// دسترسی را محدود می‌کند، هرگز مجوز تازه نمی‌سازد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const memberPanel = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8");
const financePanel = readFileSync(new URL("../src/finance-panel.js", import.meta.url), "utf8");
const ticketsPanel = readFileSync(new URL("../src/tickets.js", import.meta.url), "utf8");

test("login asks multi-role user which role; switcher has no all-roles", () => {
  assert.ok(panel.includes("با کدام نقش وارد می‌شوید؟"));
  assert.ok(panel.includes("options.length>1"));
  assert.ok(panel.includes("تغییر نقش:"));
  assert.ok(!panel.includes("همه نقش‌ها"));
  assert.ok(panel.includes("roleViewSwitcher()"));
  assert.ok(panel.includes('o.headers["x-active-role"]=S.activeRole'));
});

test("applyRoleView scopes roles and departments, refuses unheld role", () => {
  const actor = {
    id: "u1",
    roles: ["admin", "auditor", "dept_society_editor", "dept_citizenship_editor"],
    departmentDeskIds: ["desk-society", "desk-rights"],
    departmentDeskCodes: ["society", "rights"]
  };
  const all = applyRoleView(actor, null);
  assert.equal(all.activeRole, null);
  assert.equal(all.roleSelectionRequired, true);
  assert.deepEqual(all.roles, []);
  assert.deepEqual(all.departmentDeskCodes, []);
  assert.deepEqual(all.allRoles, actor.roles);
  const singleAuto = applyRoleView({ id: "u3", roles: ["finance_manager"] }, null);
  assert.equal(singleAuto.activeRole, "finance_manager");
  assert.deepEqual(singleAuto.roles, ["finance_manager"]);
  const society = applyRoleView(actor, "dept_society_editor");
  assert.deepEqual(society.roles, ["dept_society_editor"]);
  assert.deepEqual(society.departmentDeskIds, ["desk-society"]);
  assert.deepEqual(society.departmentDeskCodes, ["society"]);
  assert.deepEqual(society.allRoles, actor.roles);
  const granted = { ...actor, panelAccess: ["members", "sources"], panelAccessLevels: { members: "manager" }, panelAccessPermissions: { members: { view: true } } };
  const deptView = applyRoleView(granted, "dept_citizenship_editor");
  assert.deepEqual(deptView.panelAccess, [], "دسترسی اعطایی شخصی در نمای دبیر دپارتمان دیده نمی‌شود");
  assert.deepEqual(deptView.panelAccessLevels, {});
  const adminView = applyRoleView(granted, "admin");
  assert.deepEqual(adminView.panelAccess, ["members", "sources"], "مدیر ارشد همه سربرگ‌ها را می‌بیند");
  const single = applyRoleView({ id: "u2", roles: ["finance_manager"], panelAccess: ["members"] }, "finance_manager");
  assert.deepEqual(single.panelAccess, ["members"], "کاربر تک‌نقشه دسترسی اعطایی خودش را نگه می‌دارد");
  const auditor = applyRoleView(actor, "auditor");
  assert.deepEqual(auditor.roles, ["auditor"]);
  assert.deepEqual(auditor.departmentDeskIds, []);
  assert.equal(applyRoleView(actor, "chief_editor"), null);
});

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch { /* مهاجرت داده‌ای ناسازگار با sqlite محلی */ }
  }
  db.exec("PRAGMA foreign_keys=OFF");
  const DB = {
    prepare(sql) {
      return {
        _values: [],
        bind(...values) { this._values = values; return this; },
        async all() { return { results: db.prepare(sql).all(...this._values) }; },
        async first() { return db.prepare(sql).get(...this._values) || null; },
        async run() {
          const info = db.prepare(sql).run(...this._values);
          return { meta: { changes: Number(info.changes) } };
        }
      };
    },
    async batch(statements) {
      const out = [];
      for (const stmt of statements) out.push(await stmt.run());
      return out;
    }
  };
  return { db, env: { DB, AUTH_SECRET: "test-auth-secret-at-least-32-chars-long" } };
}

async function tokenFor(env, sub) {
  const enc = new TextEncoder();
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64(enc.encode(JSON.stringify({ sub, iat: 1, exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(head + "." + body));
  return head + "." + body + "." + b64(new Uint8Array(sig));
}

test("multi-role user switches view; scope enforced server-side; escalation refused", async () => {
  const { db, env } = makeEnv();
  const now = new Date().toISOString();
  db.exec(`
    INSERT INTO users (id,display_name,email,password_hash,status) VALUES
      ('multi-1','مدیر چندنقشه','multi@example.com','x','active'),
      ('single-1','دبیر تک‌نقشه','single@example.com','x','active');
    INSERT INTO user_roles (user_id,role_id)
      SELECT 'multi-1',id FROM roles WHERE code IN ('admin','auditor','dept_society_editor','dept_citizenship_editor');
    INSERT INTO user_roles (user_id,role_id)
      SELECT 'single-1',id FROM roles WHERE code='dept_society_editor';
    INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
      SELECT 'rv-m1',o.id,'multi-1',r.id FROM org_units o,roles r
      WHERE o.code='department-law-society' AND r.code='dept_society_editor';
    INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
      SELECT 'rv-m2',o.id,'multi-1',r.id FROM org_units o,roles r
      WHERE o.code='department-citizenship' AND r.code='dept_citizenship_editor';
    INSERT INTO articles (id,desk_id,author_id,title,slug,lead,body,status,created_at,updated_at) VALUES
      ('society-draft','desk-society','multi-1','پیش‌نویس جامعه','society-draft','لید','متن','draft','${now}','${now}'),
      ('rights-draft','desk-rights','multi-1','پیش‌نویس شهروندی','rights-draft','لید','متن','draft','${now}','${now}'),
      ('society-draft-2','desk-society','multi-1','پیش‌نویس دوم جامعه','society-draft-2','لید','متن','draft','${now}','${now}');
  `);
  const call = async (path, method, { user = "multi-1", role = null, body = null } = {}) => worker.fetch(
    new Request("https://faslesevom.ir" + path, {
      method,
      headers: {
        authorization: "Bearer " + await tokenFor(env, user),
        "content-type": "application/json",
        ...(role ? { "x-active-role": role } : {})
      },
      body: method === "GET" ? undefined : JSON.stringify(body || {})
    }), env, { waitUntil() {} });

  // بدون نقش فعال، هیچ نمای همه‌نقشه‌ای وجود ندارد؛ فقط گزینه‌های انتخاب می‌آیند
  const meAll = await (await call("/api/auth/me", "GET")).json();
  assert.equal(meAll.user.activeRole, null);
  assert.equal(meAll.user.roleSelectionRequired, true);
  assert.deepEqual(meAll.user.roles, []);
  assert.deepEqual([...meAll.user.allRoles].sort(), ["admin", "auditor", "dept_citizenship_editor", "dept_society_editor"]);
  assert.equal(meAll.user.roleOptions.length, 4);
  assert.ok(meAll.user.roleOptions.every((o) => o.title && o.title !== o.code));
  assert.deepEqual(meAll.user.departmentDeskCodes, []);
  for (const path of ["/api/finance/me", "/api/members/me", "/api/tickets/me", "/api/dashboard/summary", "/api/articles?limit=5", "/api/radar/items?active=1"]) {
    const direct = await call(path, "GET");
    assert.equal(direct.status, 409, path + " " + await direct.clone().text());
    assert.equal((await direct.json()).code, "ROLE_SELECTION_REQUIRED", path);
  }

  // نمای دبیر حقوق و جامعه: فقط همان نقش و همان دپارتمان
  const meSociety = await (await call("/api/auth/me", "GET", { role: "dept_society_editor" })).json();
  assert.equal(meSociety.user.activeRole, "dept_society_editor");
  assert.deepEqual(meSociety.user.roles, ["dept_society_editor"]);
  assert.deepEqual(meSociety.user.departmentDeskCodes, ["society"]);
  assert.equal(meSociety.user.roleOptions.length, 4);

  // شمارنده‌های پیشخوان در نمای دپارتمان، دپارتمانی‌اند
  const summary = await (await call("/api/dashboard/summary", "GET", { role: "dept_society_editor" })).json();
  assert.equal(summary.summary.department_only, true);

  // حذف پیش‌نویس دپارتمان دیگر در نمای دبیر جامعه ممنوع است،
  // هرچند کاربر در نمای همه نقش‌ها مدیر است
  const delRights = await call("/api/articles/rights-draft", "DELETE", { role: "dept_society_editor" });
  assert.equal(delRights.status, 403, await delRights.clone().text());
  assert.ok(db.prepare("SELECT id FROM articles WHERE id='rights-draft'").get());

  // حذف پیش‌نویس دپارتمان خودش مجاز و با نقش فعال حسابرسی می‌شود
  const delOwn = await call("/api/articles/society-draft", "DELETE", { role: "dept_society_editor" });
  assert.equal(delOwn.status, 200, await delOwn.clone().text());
  const auditRow = db.prepare(
    "SELECT details_json FROM audit_logs WHERE action='article_draft_deleted' AND entity_id='society-draft'"
  ).get();
  assert.ok(auditRow, "audit row exists");
  assert.equal(JSON.parse(auditRow.details_json).active_role, "dept_society_editor");

  // نمای بازرس: مشاهده هست، حذف نیست؛ حتی با مدیر بودن کاربر
  const delAuditor = await call("/api/articles/society-draft-2", "DELETE", { role: "auditor" });
  assert.equal(delAuditor.status, 403, await delAuditor.clone().text());
  assert.ok(db.prepare("SELECT id FROM articles WHERE id='society-draft-2'").get());

  // نقش نداشته هرگز داده نمی‌شود: نه در me و نه در فهرست خبرها و رادار
  const meForged = await (await call("/api/auth/me", "GET", { role: "chief_editor" })).json();
  assert.equal(meForged.user, null);
  const listForged = await call("/api/articles?limit=5", "GET", { role: "chief_editor" });
  assert.equal(listForged.status, 401, await listForged.clone().text());
  const radarForged = await call("/api/radar/items?active=1", "GET", { role: "chief_editor" });
  assert.equal(radarForged.status, 401, await radarForged.clone().text());

  // all هم دیگر نمای همه نقش‌ها نیست و به انتخاب نقش برمی‌گردد
  const meBack = await (await call("/api/auth/me", "GET", { role: "all" })).json();
  assert.equal(meBack.user.activeRole, null);
  assert.equal(meBack.user.roleSelectionRequired, true);
  assert.deepEqual(meBack.user.roles, []);

  // کاربر تک‌نقشه فقط یک گزینه دارد؛ گزینشگر برای او نشان داده نمی‌شود
  const meSingle = await (await call("/api/auth/me", "GET", { user: "single-1" })).json();
  assert.equal(meSingle.user.roleOptions.length, 1);
  assert.equal(meSingle.user.activeRole, "dept_society_editor");
  const singleDirect = await call("/api/dashboard/summary", "GET", { user: "single-1" });
  assert.equal(singleDirect.status, 200, await singleDirect.clone().text());
});

test("all four pages share role selection, switch, greeting and cross-tab session", () => {
  for (const src of [panel, memberPanel, financePanel, ticketsPanel]) {
    assert.ok(src.includes("با کدام نقش وارد می‌شوید؟"));
    assert.ok(src.includes("تغییر نقش:"));
    assert.ok(src.includes("fasl3-active-role"));
    assert.ok(src.includes("fasl3-session-event"));
    assert.ok(src.includes('addEventListener("storage"'));
  }
  assert.ok(financePanel.includes('id="role-greeting"'));
  assert.ok(ticketsPanel.includes('id="role-greeting"'));
  assert.ok(financePanel.includes("به‌عنوان «"));
  assert.ok(ticketsPanel.includes("به‌عنوان «"));
  assert.ok(memberPanel.includes("is_development_manager"));
  // سربرگ مالی از پرچم سرور می‌آید، نه حدس مرورگر از روی نام نقش‌ها
  assert.ok(memberPanel.includes("var financeSections=me.can_access_finance_management?"));
  assert.ok(!memberPanel.includes("me.is_finance_manager||me.is_manager||me.is_development_manager"));
  assert.ok(financePanel.includes("در حال بارگذاری همین زیرصفحه مالی"));
  assert.ok(financePanel.includes("tabs.hidden=true;root.innerHTML"));
  assert.ok(financePanel.includes("بازگشت به بخش‌های مالی"));
  assert.ok(panel.includes("ثبت هزینه ایاب‌وذهاب و مأموریت"));
  assert.ok(panel.includes('href:"/panel/finance#my-expense"'));
});
