import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const migration = readFileSync(new URL("../migrations/0178_rename_admin_role_senior_manager.sql", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
test("admin role displays as senior manager in role options", () => {
  assert.match(migration, /UPDATE roles SET title='مدیر ارشد' WHERE code='admin'/);
  assert.ok(index.includes("roleOptions: roleRows.map"));
  assert.doesNotMatch(index, /مدیر سامانه/);
});
