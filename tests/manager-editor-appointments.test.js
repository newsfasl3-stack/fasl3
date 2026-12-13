import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { acceptInvitation, createInvitation } from "../src/invitations.js";

const migration0066 = readFileSync(
  new URL("../migrations/0066_department_editor_invitations.sql", import.meta.url), "utf8"
);
const migration0067 = readFileSync(
  new URL("../migrations/0067_register_managers_and_department_editors.sql", import.meta.url), "utf8"
);

function makeDb({ conflictingSocietyEditor = false } = {}) {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE users (
      id TEXT PRIMARY KEY, display_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      password_hash TEXT, status TEXT NOT NULL DEFAULT 'invited',
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    CREATE TABLE roles (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL);
    CREATE TABLE user_roles (
      user_id TEXT NOT NULL REFERENCES users(id), role_id TEXT NOT NULL REFERENCES roles(id),
      PRIMARY KEY (user_id, role_id)
    );
    CREATE TABLE org_units (
      id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
      unit_type TEXT NOT NULL, linked_desk_id TEXT, is_active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE org_unit_members (
      id TEXT PRIMARY KEY, org_unit_id TEXT NOT NULL REFERENCES org_units(id),
      user_id TEXT NOT NULL REFERENCES users(id), role_id TEXT NOT NULL REFERENCES roles(id),
      appointed_by TEXT, note TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      UNIQUE(org_unit_id,user_id,role_id)
    );
    CREATE TABLE audit_logs (
      id TEXT PRIMARY KEY, actor_user_id TEXT, action TEXT NOT NULL,
      entity_type TEXT NOT NULL, entity_id TEXT, details_json TEXT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
    );
    INSERT INTO org_units (id,code,title,unit_type,linked_desk_id) VALUES
      ('org-managing-director','managing-director','مدیر مسئول','executive',NULL),
      ('org-development','development-planning','مدیریت توسعه و برنامه‌ریزی','executive',NULL),
      ('org-research-evaluation','research-evaluation','مدیریت پژوهش و ارزیابی','executive',NULL),
      ('org-dept-citizenship','department-citizenship','دپارتمان حقوق شهروندی','editorial','desk-rights'),
      ('org-dept-society','department-law-society','دپارتمان حقوق و جامعه','editorial','desk-society'),
      ('org-dept-education','department-public-education','دپارتمان آموزش حقوقی','editorial','desk-education-public'),
      ('org-dept-business','department-business-innovation-economy','دپارتمان حقوق کسب‌وکار و اقتصاد','editorial','desk-economy'),
      ('org-dept-multimedia','department-multimedia-social','دپارتمان چندرسانه‌ای','editorial','desk-multimedia'),
      ('org-dept-international','department-international','دپارتمان بین‌الملل','editorial','desk-world'),
      ('org-dept-other','department-other','دپارتمان سایر','editorial','desk-other'),
      ('org-auditor','auditor-office','بازرس','oversight',NULL);
    INSERT INTO roles (id,code,title) VALUES
      ('role-admin','admin','مدیر سامانه'),
      ('role-development-manager','development_manager','مدیر توسعه و برنامه‌ریزی'),
      ('role-dept-citizenship-editor','dept_citizenship_editor','دبیر حقوق شهروندی'),
      ('role-dept-society-editor','dept_society_editor','دبیر حقوق و جامعه'),
      ('role-dept-education-editor','dept_education_editor','دبیر آموزش حقوقی'),
      ('role-dept-business-editor','dept_business_editor','دبیر حقوق کسب‌وکار و اقتصاد'),
      ('role-dept-multimedia-editor','dept_multimedia_editor','دبیر چندرسانه‌ای'),
      ('role-dept-international-editor','dept_international_editor','دبیر بین‌الملل'),
      ('role-dept-other-editor','dept_other_editor','دبیر سایر');
    INSERT INTO users (id,display_name,email,password_hash,status) VALUES
      ('shahram-1','شهرام مختاری','mokhtari.sh@gmail.com','pbkdf2$existing','active');
    INSERT INTO user_roles VALUES
      ('shahram-1','role-admin'),
      ('shahram-1','role-development-manager'),
      ('shahram-1','role-dept-citizenship-editor'),
      ('shahram-1','role-dept-society-editor'),
      ('shahram-1','role-dept-education-editor'),
      ('shahram-1','role-dept-business-editor'),
      ('shahram-1','role-dept-multimedia-editor'),
      ('shahram-1','role-dept-international-editor'),
      ('shahram-1','role-dept-other-editor');
    INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id,appointed_by,note) VALUES
      ('cover-citizenship','org-dept-citizenship','shahram-1','role-dept-citizenship-editor','shahram-1','پوشش موقت'),
      ('cover-society','org-dept-society','shahram-1','role-dept-society-editor','shahram-1','پوشش موقت'),
      ('cover-education','org-dept-education','shahram-1','role-dept-education-editor','shahram-1','پوشش موقت'),
      ('cover-business','org-dept-business','shahram-1','role-dept-business-editor','shahram-1','پوشش موقت'),
      ('cover-multimedia','org-dept-multimedia','shahram-1','role-dept-multimedia-editor','shahram-1','پوشش موقت'),
      ('cover-international','org-dept-international','shahram-1','role-dept-international-editor','shahram-1','پوشش موقت'),
      ('cover-other','org-dept-other','shahram-1','role-dept-other-editor','shahram-1','پوشش موقت');
  `);
  if (conflictingSocietyEditor) {
    sqlite.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status)
      VALUES ('existing-society-editor','دبیر فعلی جامعه','existing@example.ir','pbkdf2$existing','active');
      INSERT INTO user_roles VALUES ('existing-society-editor','role-dept-society-editor');
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id,appointed_by,note)
      VALUES ('existing-society-member','org-dept-society','existing-society-editor','role-dept-society-editor','shahram-1','دبیر فعلی');
    `);
  }
  sqlite.exec(migration0066);
  const db = {
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...values) { args = values; return stmt; },
        async first() { return sqlite.prepare(sql).get(...args) || null; },
        async all() { return { results: sqlite.prepare(sql).all(...args) }; },
        async run() {
          const result = sqlite.prepare(sql).run(...args);
          return { meta: { changes: Number(result.changes) } };
        }
      };
      return stmt;
    }
  };
  return { db, sqlite };
}

function memberships(sqlite) {
  return sqlite.prepare(`
    SELECT lower(u.email) AS email, o.code AS org_code, r.code AS role_code
    FROM org_unit_members m
    JOIN users u ON u.id=m.user_id
    JOIN org_units o ON o.id=m.org_unit_id
    JOIN roles r ON r.id=m.role_id
    ORDER BY o.code, u.email
  `).all().map((row) => `${row.email}|${row.org_code}|${row.role_code}`);
}

test("0067 registers managers and editors, retires only temporary cover, and is idempotent", () => {
  const { sqlite } = makeDb();
  sqlite.exec(migration0067);
  sqlite.exec(migration0067);

  const users = sqlite.prepare(
    "SELECT display_name, lower(email) email, status, password_hash FROM users ORDER BY email"
  ).all();
  assert.deepEqual(users.map((u) => [u.display_name, u.email, u.status, u.password_hash]), [
    ["علیرضا حسینی", "alirezahosseini60@gmail.com", "invited", null],
    ["حسین عسکری‌راد", "askariradd@gmail.com", "invited", null],
    ["علی خواجویی‌راد", "khajoee.ali@gmail.com", "invited", null],
    ["دکتر نظری‌نژاد", "m.nazarinejad@gmail.com", "invited", null],
    ["شهرام مختاری", "mokhtari.sh@gmail.com", "active", "pbkdf2$existing"],
    ["محمد رحمانی", "rahmani.mohammad@gmail.com", "invited", null],
    ["سیروس شهریاری", "sirousshahryari@gmail.com", "invited", null]
  ]);

  assert.deepEqual(memberships(sqlite).sort(), [
    "mokhtari.sh@gmail.com|department-citizenship|dept_citizenship_editor",
    "rahmani.mohammad@gmail.com|department-business-innovation-economy|dept_business_editor",
    "mokhtari.sh@gmail.com|department-international|dept_international_editor",
    "khajoee.ali@gmail.com|department-law-society|dept_society_editor",
    "mokhtari.sh@gmail.com|department-multimedia-social|dept_multimedia_editor",
    "mokhtari.sh@gmail.com|department-other|dept_other_editor",
    "sirousshahryari@gmail.com|department-public-education|dept_education_editor",
    "alirezahosseini60@gmail.com|auditor-office|auditor",
    "mokhtari.sh@gmail.com|development-planning|development_manager",
    "askariradd@gmail.com|managing-director|managing_director",
    "m.nazarinejad@gmail.com|research-evaluation|research_evaluation_manager"
  ].sort());

  const shahramRoles = sqlite.prepare(`
    SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id
    WHERE ur.user_id='shahram-1' ORDER BY r.code
  `).all().map((row) => row.code);
  assert.deepEqual(shahramRoles, [
    "admin", "dept_citizenship_editor", "dept_international_editor",
    "dept_multimedia_editor", "dept_other_editor", "development_manager"
  ]);

  assert.equal(sqlite.prepare(
    "SELECT COUNT(*) n FROM audit_logs WHERE action='manager_or_department_editor_appointment_registered'"
  ).get().n, 10);
  assert.equal(sqlite.prepare(
    "SELECT COUNT(*) n FROM audit_logs WHERE action='department_editor_temporary_cover_retired'"
  ).get().n, 3);
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM user_invitations").get().n, 0);
  assert.equal(sqlite.prepare(
    "SELECT COUNT(*) n FROM audit_logs WHERE action='inspector_appointment_registered'"
  ).get().n, 1);
});

test("0067 preserves a different current department editor and records the conflict", () => {
  const { sqlite } = makeDb({ conflictingSocietyEditor: true });
  sqlite.exec(migration0067);

  const society = memberships(sqlite).filter((row) => row.includes("department-law-society"));
  assert.deepEqual(society, [
    "existing@example.ir|department-law-society|dept_society_editor",
    "mokhtari.sh@gmail.com|department-law-society|dept_society_editor"
  ]);
  assert.equal(sqlite.prepare(`
    SELECT COUNT(*) n FROM user_roles ur
    JOIN users u ON u.id=ur.user_id JOIN roles r ON r.id=ur.role_id
    WHERE lower(u.email)='khajoee.ali@gmail.com' AND r.code='dept_society_editor'
  `).get().n, 0);
  const conflict = sqlite.prepare(`
    SELECT details_json FROM audit_logs
    WHERE action='manager_or_department_editor_appointment_conflict'
  `).get();
  assert.match(conflict.details_json, /existing@example\.ir/);
  assert.match(conflict.details_json, /khajoee\.ali@gmail\.com/);
});

test("pre-registered invited editor can later accept an invitation on the same account", async () => {
  const { db, sqlite } = makeDb();
  sqlite.exec(migration0067);
  const before = sqlite.prepare(
    "SELECT id,status,password_hash FROM users WHERE lower(email)='khajoee.ali@gmail.com'"
  ).get();
  assert.equal(before.status, "invited");
  assert.equal(before.password_hash, null);

  const created = await createInvitation(db, {
    displayName: "علی خواجویی‌راد",
    email: "khajoee.ali@gmail.com",
    departmentCode: "department-law-society",
    invitedBy: "shahram-1"
  }, new Date("2026-12-14T00:00:00.000Z"));
  assert.equal(created.ok, true);
  assert.equal(created.invite.email_status, "not_sent");

  const accepted = await acceptInvitation(db, {
    token: created.token,
    username: "ali.khajoee",
    passwordHash: "pbkdf2$100000$salt$hash"
  }, new Date("2026-12-14T00:00:00.000Z"));
  assert.equal(accepted.ok, true);
  assert.equal(accepted.user.id, before.id);
  assert.deepEqual(accepted.user.roles, ["dept_society_editor"]);

  const after = sqlite.prepare(
    "SELECT id,username,status,password_hash FROM users WHERE lower(email)='khajoee.ali@gmail.com'"
  ).get();
  assert.deepEqual({ ...after }, {
    id: before.id,
    username: "ali.khajoee",
    status: "active",
    password_hash: "pbkdf2$100000$salt$hash"
  });
  assert.equal(sqlite.prepare(`
    SELECT COUNT(*) n FROM org_unit_members m JOIN users u ON u.id=m.user_id
    WHERE lower(u.email)='khajoee.ali@gmail.com' AND m.org_unit_id='org-dept-society'
  `).get().n, 1);
});
