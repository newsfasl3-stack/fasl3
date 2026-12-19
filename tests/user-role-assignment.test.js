import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const api = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("active member role assignment is additive and restricted to admins", () => {
  const start = api.indexOf("const assignRoleMatch = path.match");
  const end = api.indexOf("const um = path.match", start);
  assert.ok(start >= 0 && end > start, "dedicated role-assignment route exists");
  const route = api.slice(start, end);
  assert.match(route, /hasRole\(actor,\s*\["admin"\]\)/);
  assert.match(route, /target\.status !== "active"/);
  assert.match(route, /SELECT id,code,title FROM roles WHERE code=\?/);
  assert.match(route, /INSERT OR IGNORE INTO user_roles/);
  assert.match(route, /user_role_assigned/);
  assert.doesNotMatch(route, /DELETE FROM user_roles/);
});

test("users panel offers existing unassigned roles only to active members", () => {
  assert.match(panel, /u\.status==="active"/);
  assert.match(panel, /assigned\.indexOf\(r\.code\)<0/);
  assert.match(panel, /\/roles\/assign/);
  assert.match(panel, /نقش‌های قبلی حفظ شدند/);
});
