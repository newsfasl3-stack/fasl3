import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("admin role displays as مدیر سامانه محترم and migration assigns it to Shahram only", () => {
  const index = read("src/index.js");
  assert.match(index, /admin: "مدیر سامانه محترم"/);
  assert.match(index, /\/api\/admin\/ai-usage[\s\S]{0,200}hasRole\(actor, \["admin"\]\)/);
  const migration = read("migrations/0234_admin_system_manager_role.sql");
  assert.match(migration, /'admin', 'مدیر سامانه محترم'/);
  assert.match(migration, /mokhtari\.sh@gmail\.com/);
  // managing_director is removed only from Shahram's own account, never others
  assert.match(migration, /DELETE FROM user_roles[\s\S]*mokhtari\.sh@gmail\.com[\s\S]*managing_director/);
  assert.doesNotMatch(migration, /DELETE FROM users|DROP TABLE/);
});

test("AI usage dashboard tab is admin-active-role only", () => {
  const panel = read("src/panel.js");
  assert.match(panel, /canViewAiUsage = S\.activeRole === "admin" && has\(\["admin"\]\)/);
  assert.match(panel, /هوش مصنوعی و هزینه‌ها/);
});
