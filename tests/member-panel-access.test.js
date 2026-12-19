import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = readFileSync(new URL("../migrations/0152_member_panel_access.sql", import.meta.url), "utf8");
const indexSource = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const panelSource = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("member panel access migration stores only known sections and ties grants to users", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=ON; CREATE TABLE users (id TEXT PRIMARY KEY); INSERT INTO users VALUES ('u1');");
  db.exec(migration);
  db.prepare("INSERT INTO user_panel_access (user_id,section_code,can_view) VALUES (?,?,1)").run("u1","articles");
  assert.equal(db.prepare("SELECT section_code FROM user_panel_access WHERE user_id='u1'").get().section_code,"articles");
  assert.throws(() => db.prepare("INSERT INTO user_panel_access (user_id,section_code,can_view) VALUES (?,?,1)").run("u1","super_admin"));
  assert.throws(() => db.prepare("INSERT INTO user_panel_access (user_id,section_code,can_view) VALUES (?,?,1)").run("missing","articles"));
  db.close();
});

test("custom section grants apply to GET only and admin-only APIs remain protected", () => {
  assert.ok(indexSource.includes("panelSectionForPath"));
  assert.ok(indexSource.includes('panelAccessOverride === true && !(roles.length === 1 && roles[0] === "admin")'));
  assert.ok(indexSource.includes('if (method === "GET")'));
  assert.ok(indexSource.includes("user_panel_access WHERE user_id=?"));
  assert.ok(indexSource.includes("relatedReadAccess"));
  assert.ok(indexSource.includes('path.startsWith("/api/story-ideas") && actor.panelAccess.includes("assignments")'));
  assert.ok(indexSource.includes("فقط مدیر سامانه می‌تواند دسترسی پنل اعضا را تغییر دهد"));
  assert.ok(indexSource.includes("INSERT OR IGNORE INTO user_roles"));
  assert.ok(indexSource.includes("user_panel_access_changed"));
});

test("admin user table exposes additive role assignment and per-member panel section controls", () => {
  assert.ok(panelSource.includes("دسترسی به بخش‌های پنل"));
  assert.ok(panelSource.includes("/roles/assign"));
  assert.ok(panelSource.includes("/access"));
  assert.ok(panelSource.includes("نقش‌های قبلی حفظ شدند"));
  assert.ok(panelSource.includes("ثبت، ویرایش، حذف و انتشار همچنان تابع مجوزهای عملیاتی نقش عضو باقی می‌ماند"));
});
