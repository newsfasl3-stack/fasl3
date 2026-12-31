import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("admin role displays as مدیر سامانه محترم and migration assigns it to Shahram only", () => {
  const index = read("src/index.js");
  assert.match(index, /admin: "مدیر سامانه محترم"/);
  assert.match(index, /\/api\/admin\/ai-usage[\s\S]{0,200}hasRole\(actor, \["admin","media_manager"\]\)/);
  const migration = read("migrations/0234_admin_system_manager_role.sql");
  assert.match(migration, /'admin', 'مدیر سامانه محترم'/);
  assert.match(migration, /mokhtari\.sh@gmail\.com/);
  // managing_director is removed only from Shahram's own account, never others
  assert.match(migration, /DELETE FROM user_roles[\s\S]*mokhtari\.sh@gmail\.com[\s\S]*managing_director/);
  assert.doesNotMatch(migration, /DELETE FROM users|DROP TABLE/);
});

test("AI usage dashboard tab is admin or media manager only", () => {
  const panel = read("src/panel.js");
  assert.match(panel, /canViewAiUsage = has\(\["admin","media_manager"\]\)/);
  assert.match(panel, /هوش مصنوعی و هزینه‌ها/);
});

import { editorialMenuFor } from "../src/member-panel.js";

test("AI usage sits under مدیریت و تحلیل for admin and media manager only", () => {
  const menuFor = (role) => editorialMenuFor({ roles: [role], panelAccess: [] });
  const adminMenu = menuFor("admin");
  const mgmt = adminMenu.find((g) => g.label === "مدیریت و تحلیل");
  assert.ok(mgmt, "admin must see مدیریت و تحلیل group");
  assert.deepEqual(mgmt.items.map((i) => i.label),
    ["تحلیل سایت و اخبار", "هوش مصنوعی و هزینه‌ها", "ساختار سازمانی", "تنظیمات انتشار هوشمند"]);
  assert.equal(mgmt.items[1].href, "/panel/ai-usage");
  const others = ["development_manager","chief_editor","managing_director",
    "dept_citizenship_editor","dept_society_editor","desk_editor","reporter","auditor",
    "finance_manager","employee","technical_support"];
  for (const role of others) {
    const flat = menuFor(role).flatMap((g) => g.items.map((i) => i.label));
    assert.ok(!flat.includes("هوش مصنوعی و هزینه‌ها"), role + " must not see AI usage");
  }
  const panel = read("src/panel.js");
  // client fallback menu mirrors server; no standalone top-level button remains
  assert.match(panel, /hasRole\(\["admin","media_manager"\]\)\)tabs\.push\(\["ai-usage","هوش مصنوعی و هزینه‌ها"\]\)/);
  assert.match(panel, /\{label:"مدیریت و تحلیل",items:\["analytics","ai-usage","organization","smart"\]\}/);
  assert.doesNotMatch(panel, /fa\(navNo\)\+"\. هوش مصنوعی و هزینه‌ها"/);
});

test("technical restore selects the end of the requested Tehran calendar day", () => {
  const index = read("src/index.js");
  assert.match(index, /const endOfDay = new Date\(Date\.parse\(requestedDate \+ "T00:00:00Z"\) \+ 20\*60\*60\*1000 \+ 29\*60\*1000 \+ 59999\)\.toISOString\(\)/);
});
