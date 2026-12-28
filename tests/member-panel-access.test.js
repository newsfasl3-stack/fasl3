import { panelActionForRequest, panelPermissionGranted } from "../src/panel-permissions.js";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = readFileSync(new URL("../migrations/0152_member_panel_access.sql", import.meta.url), "utf8");
const accessLevelMigration = readFileSync(new URL("../migrations/0153_member_panel_access_levels.sql", import.meta.url), "utf8");
const actionPermissionMigration = readFileSync(new URL("../migrations/0154_member_panel_action_permissions.sql", import.meta.url), "utf8");
const membersAccessMigration = readFileSync(new URL("../migrations/0198_members_panel_access_grant.sql", import.meta.url), "utf8");
const indexSource = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const panelSource = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("member panel access migration stores only known sections and ties grants to users", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON; CREATE TABLE users (id TEXT PRIMARY KEY); INSERT INTO users VALUES ('u1');");
  db.exec(migration);
  db.exec(accessLevelMigration);
  db.exec(actionPermissionMigration);
  db.prepare("INSERT INTO user_panel_access (user_id,section_code,can_view,access_level) VALUES (?,?,1,?)").run("u1","articles","manager");
  const saved = db.prepare("SELECT section_code,access_level FROM user_panel_access WHERE user_id='u1'").get();
  assert.equal(saved.section_code,"articles");
  assert.equal(saved.access_level,"manager");
  assert.equal(db.prepare("SELECT actions_json FROM user_panel_access WHERE user_id='u1'").get().actions_json,"{}");
  assert.throws(() => db.prepare("UPDATE user_panel_access SET access_level='root' WHERE user_id='u1'").run());
  assert.throws(() => db.prepare("INSERT INTO user_panel_access (user_id,section_code,can_view) VALUES (?,?,1)").run("u1","super_admin"));
  assert.throws(() => db.prepare("INSERT INTO user_panel_access (user_id,section_code,can_view) VALUES (?,?,1)").run("missing","articles"));
  db.exec(membersAccessMigration);
  db.prepare("INSERT INTO user_panel_access (user_id,section_code,can_view,access_level) VALUES (?,?,1,?)").run("u1","members","manager");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM user_panel_access WHERE user_id='u1'").get().n, 2);
  db.close();
});

test("section access levels stay separate from roles and admin-only APIs remain protected", () => {
  assert.ok(indexSource.includes("panelSectionForPath"));
  assert.ok(indexSource.includes("const hasRole = (a, roles) => Boolean(a && Array.isArray(a.roles) && a.roles.some(r => roles.includes(r)))"));
  assert.ok(!indexSource.includes("panelAccessOverride"));
  assert.ok(!indexSource.includes("relatedReadAccess"));
  assert.ok(indexSource.includes("panelActionForRequest"));
  assert.ok(indexSource.includes("panelPermissionGranted"));
  assert.ok(indexSource.includes("scopedSection"));
  assert.ok(indexSource.includes("actions_json"));
  assert.ok(indexSource.includes("فقط مدیر سامانه یا مدیر رسانه می‌تواند دسترسی پنل اعضا را تغییر دهد"));
  assert.ok(indexSource.includes("panelAccessLevels"));
  assert.ok(indexSource.includes("access_level"));
  assert.ok(indexSource.includes("فقط مدیر سامانه یا مدیر رسانه می‌تواند دسترسی پنل اعضا را تغییر دهد"));
  assert.ok(indexSource.includes("INSERT OR IGNORE INTO user_roles"));
  assert.ok(indexSource.includes("user_panel_access_changed"));
  assert.ok(indexSource.includes("financeOnly"));
  assert.ok(indexSource.includes("دسترسی مدیر مالی به بخش‌های مالی محدود است"));
  assert.ok(panelSource.includes("financeOnly"));
  assert.ok(panelSource.includes("پیشخوان اعضا و خروجی مشخصات"));
});

test("admin user table exposes additive role assignment and per-member panel section controls", () => {
  assert.ok(panelSource.includes("دسترسی به بخش‌های پنل"));
  assert.ok(panelSource.includes("/roles/assign"));
  assert.ok(panelSource.includes("/access"));
  assert.ok(panelSource.includes("نقش ثبت شد"));
  assert.ok(panelSource.includes("دسترسی مدیریتی"));
  assert.ok(panelSource.includes("ذخیره دسترسی‌ها"));
  assert.ok(panelSource.includes("تعیین نوع اقدام"));
  assert.ok(panelSource.includes("مشاهده"));
  assert.ok(panelSource.includes("مدیریت تنظیمات"));
  assert.ok(panelSource.includes("user-action-grid"));
});

test("per-section action permissions enforce standard, manager and explicit overrides", () => {
  const standard = { panelAccessLevels: { articles: "standard" }, panelAccessPermissions: { articles: {} } };
  assert.equal(panelPermissionGranted(standard, "articles", "view"), true);
  assert.equal(panelPermissionGranted(standard, "articles", "create"), true);
  assert.equal(panelPermissionGranted(standard, "articles", "edit"), true);
  assert.equal(panelPermissionGranted(standard, "articles", "approve"), false);
  assert.equal(panelPermissionGranted(standard, "articles", "publish"), false);
  assert.equal(panelPermissionGranted(standard, "articles", "delete"), false);
  const manager = { panelAccessLevels: { articles: "manager" }, panelAccessPermissions: { articles: {} } };
  assert.equal(panelPermissionGranted(manager, "articles", "delete"), true);
  const customized = { panelAccessLevels: { articles: "manager" }, panelAccessPermissions: { articles: { publish: false, approve: true } } };
  assert.equal(panelPermissionGranted(customized, "articles", "publish"), false);
  assert.equal(panelPermissionGranted(customized, "articles", "approve"), true);
});

test("API method and route map to the intended action permission", async () => {
  assert.equal(await panelActionForRequest(new Request("https://faslesevom.ir/api/articles"), "/api/articles"), "view");
  assert.equal(await panelActionForRequest(new Request("https://faslesevom.ir/api/articles", { method: "POST" }), "/api/articles"), "create");
  assert.equal(await panelActionForRequest(new Request("https://faslesevom.ir/api/articles/1", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "x" }) }), "/api/articles/1"), "edit");
  assert.equal(await panelActionForRequest(new Request("https://faslesevom.ir/api/articles/1", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "published" }) }), "/api/articles/1"), "publish");
  assert.equal(await panelActionForRequest(new Request("https://faslesevom.ir/api/articles/1/editorial-approval", { method: "POST" }), "/api/articles/1/editorial-approval"), "approve");
  assert.equal(await panelActionForRequest(new Request("https://faslesevom.ir/api/articles/1/publish", { method: "POST" }), "/api/articles/1/publish"), "publish");
  assert.equal(await panelActionForRequest(new Request("https://faslesevom.ir/api/articles/delete", { method: "POST" }), "/api/articles/delete"), "delete");
  assert.equal(await panelActionForRequest(new Request("https://faslesevom.ir/api/radar/organization/units", { method: "POST" }), "/api/radar/organization/units", "organization"), "manage");
});
