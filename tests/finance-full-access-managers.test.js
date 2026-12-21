import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = readFileSync(new URL("../migrations/0174_finance_full_access_managers.sql", import.meta.url), "utf8");
const finance = readFileSync(new URL("../src/finance.js", import.meta.url), "utf8");

test("migration grants every finance permission to the four manager roles only", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE roles(id TEXT PRIMARY KEY, code TEXT, title TEXT);
    CREATE TABLE users(id TEXT PRIMARY KEY, status TEXT, created_at TEXT);
    CREATE TABLE user_roles(user_id TEXT, role_id TEXT);
    CREATE TABLE desks(id TEXT PRIMARY KEY);
    INSERT INTO roles VALUES
      ('role-admin','admin','مدیر سامانه'),
      ('role-media-manager','media_manager','مدیر رسانه'),
      ('role_finance_manager','finance_manager','مدیر مالی'),
      ('role-managing-director','managing_director','مدیر مسئول'),
      ('role-chief-editor','chief_editor','سردبیر'),
      ('role-reporter','reporter','خبرنگار');
    INSERT INTO users VALUES('u-admin','active','2026-01-01');
    INSERT INTO user_roles VALUES('u-admin','role-admin');
  `);
  db.exec(readFileSync(new URL("../finance/migrations/0001_finance_core.sql", import.meta.url), "utf8")
    .split(";").filter(s => /fin_permissions|fin_role_permissions|fin_audit_logs/.test(s) && /CREATE TABLE/.test(s)).join(";") + ";");
  db.exec(migration);
  const perms = db.prepare("SELECT COUNT(*) c FROM fin_permissions").get().c;
  assert.equal(perms, 20);
  for (const code of ["admin", "media_manager", "finance_manager", "managing_director"]) {
    const row = db.prepare(
      "SELECT COUNT(*) c FROM fin_role_permissions rp JOIN roles r ON r.id=rp.role_id WHERE r.code=? AND rp.scope_type='global'"
    ).get(code);
    assert.equal(row.c, 20, code);
  }
  const others = db.prepare(
    "SELECT COUNT(*) c FROM fin_role_permissions rp JOIN roles r ON r.id=rp.role_id WHERE r.code NOT IN ('admin','media_manager','finance_manager','managing_director')"
  ).get().c;
  assert.equal(others, 0);
  // اجرای دوباره مهاجرت تکراری نمی‌سازد
  db.exec(migration);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM fin_role_permissions").get().c, 80);
});

test("bootstrap may grant the manager roles, including the senior manager's own role", () => {
  assert.match(finance, /FULL_ACCESS_ROLES = \["admin", "development_manager", "media_manager", "finance_manager", "managing_director"\]/);
  assert.doesNotMatch(finance, /نقش مقصد باید موجود و جدا از نقش فعال مدیر سامانه باشد/);
});
