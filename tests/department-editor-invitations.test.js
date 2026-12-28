import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  acceptInvitation, createInvitation, hashInviteToken, listInvitations,
  markInviteEmailResult, previewInvitation, resendInvitation,
  revokeInvitation, usernameError
} from "../src/invitations.js";
import { buildInviteEmail, emailConfigured, inviteEmailSendingEnabled, sendInviteEmail } from "../src/email.js";

// D1-شکل روی SQLite واقعی؛ مهاجرت ۰۰۶۶ عیناً روی اسکیمای پایه اعمال می‌شود.
function makeDb() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE users (id TEXT PRIMARY KEY, display_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
      password_hash TEXT, status TEXT NOT NULL DEFAULT 'invited', created_at TEXT, updated_at TEXT);
    CREATE TABLE roles (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL);
    CREATE TABLE user_roles (user_id TEXT NOT NULL REFERENCES users(id), role_id TEXT NOT NULL REFERENCES roles(id),
      PRIMARY KEY (user_id, role_id));
    CREATE TABLE desks (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL);
    CREATE TABLE org_units (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL,
      unit_type TEXT NOT NULL, linked_desk_id TEXT, is_active INTEGER NOT NULL DEFAULT 1);
    CREATE TABLE org_unit_members (id TEXT PRIMARY KEY, org_unit_id TEXT NOT NULL REFERENCES org_units(id),
      user_id TEXT NOT NULL REFERENCES users(id), role_id TEXT NOT NULL REFERENCES roles(id),
      appointed_by TEXT, note TEXT, created_at TEXT, UNIQUE(org_unit_id,user_id,role_id));
    INSERT INTO desks VALUES ('desk-rights','rights','حقوق شهروندی'),('desk-society','society','حقوق و جامعه');
    INSERT INTO org_units VALUES
      ('org-managing-director','managing-director','مدیرمسئول','executive',NULL,1),
      ('org-research-evaluation','research-evaluation','مدیریت پژوهش و ارزیابی','oversight',NULL,1),
      ('org-dept-citizenship','department-citizenship','دپارتمان حقوق شهروندی','editorial','desk-rights',1),
      ('org-dept-society','department-law-society','دپارتمان حقوق و جامعه','editorial','desk-society',1);
    INSERT INTO roles VALUES
      ('role-admin','admin','مدیر ارشد'),
      ('role-managing-director','managing_director','مدیرمسئول'),
      ('role-research-evaluation-manager','research_evaluation_manager','مدیر پژوهش و ارزیابی'),
      ('role-dept-citizenship-editor','dept_citizenship_editor','دبیر دپارتمان حقوق شهروندی'),
      ('role-dept-society-editor','dept_society_editor','دبیر دپارتمان حقوق و جامعه');
    INSERT INTO users (id,display_name,email,password_hash,status) VALUES
      ('admin-1','مدیر سایت','manager@example.ir','pbkdf2$100000$x$y','active'),
      ('user-1','کاربر موجود','taken@example.ir','pbkdf2$100000$x$y','active');
  `);
  sqlite.exec(readFileSync(new URL("../migrations/0066_department_editor_invitations.sql", import.meta.url), "utf8"));
  sqlite.exec("UPDATE users SET username='taken.name' WHERE id='user-1'");
  const db = {
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...values) { args = values; return stmt; },
        async first() { return sqlite.prepare(sql).get(...args) || null; },
        async all() { return { results: sqlite.prepare(sql).all(...args) }; },
        async run() { const r = sqlite.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; }
      };
      return stmt;
    }
  };
  return { db, sqlite };
}

const T0 = new Date("2026-12-14T00:00:00.000Z");
const inviteInput = {
  displayName: "دبیر نمونه", email: "editor@example.ir",
  departmentCode: "department-citizenship", invitedBy: "admin-1"
};

test("create: token is hashed at rest, status sent, duplicates and existing accounts rejected", async () => {
  const { db, sqlite } = makeDb();
  const created = await createInvitation(db, inviteInput, T0);
  assert.equal(created.ok, true);
  assert.equal(created.invite.status, "sent");
  assert.equal(created.invite.email_status, "not_sent");
  assert.equal(created.invite.role_code, "dept_citizenship_editor");
  const row = sqlite.prepare("SELECT token_hash FROM user_invitations WHERE id=?").get(created.invite.id);
  assert.notEqual(row.token_hash, created.token);
  assert.equal(row.token_hash, await hashInviteToken(created.token));
  assert.equal(row.token_hash.length, 64);

  const duplicate = await createInvitation(db, inviteInput, T0);
  assert.equal(duplicate.ok, false);
  assert.equal(duplicate.status, 409);

  const existing = await createInvitation(db, { ...inviteInput, email: "taken@example.ir" }, T0);
  assert.equal(existing.ok, false);
  assert.match(existing.error, /حساب کاربری وجود دارد/);

  const wrongRole = await createInvitation(db, {
    ...inviteInput, email: "other@example.ir", roleCode: "admin"
  }, T0);
  assert.equal(wrongRole.ok, false);
  assert.match(wrongRole.error, /نقش همان سمت/);
});

test("accept: username clash does not consume the invite; success activates account with department role and membership; reuse is rejected", async () => {
  const { db, sqlite } = makeDb();
  const created = await createInvitation(db, inviteInput, T0);

  const preview = await previewInvitation(db, created.token, T0);
  assert.equal(preview.ok, true);
  assert.equal(preview.invite.department_title, "دپارتمان حقوق شهروندی");

  const clash = await acceptInvitation(db, {
    token: created.token, username: "Taken.Name", passwordHash: "pbkdf2$100000$salt$hash"
  }, T0);
  assert.equal(clash.ok, false);
  assert.equal(clash.status, 409);
  assert.match(clash.error, /نام کاربری قبلاً انتخاب شده/);

  const badName = await acceptInvitation(db, {
    token: created.token, username: "نام فارسی", passwordHash: "pbkdf2$100000$salt$hash"
  }, T0);
  assert.equal(badName.ok, false);
  assert.equal(badName.status, 400);

  const accepted = await acceptInvitation(db, {
    token: created.token, username: "Editor.One", passwordHash: "pbkdf2$100000$salt$hash"
  }, T0);
  assert.equal(accepted.ok, true);
  assert.equal(accepted.user.username, "editor.one");
  assert.deepEqual(accepted.user.roles, ["dept_citizenship_editor"]);
  assert.deepEqual(accepted.user.departmentDeskIds, ["desk-rights"]);

  const user = sqlite.prepare("SELECT username,status,password_hash FROM users WHERE email=?").get("editor@example.ir");
  assert.equal(user.username, "editor.one");
  assert.equal(user.status, "active");
  assert.equal(user.password_hash, "pbkdf2$100000$salt$hash");
  const member = sqlite.prepare(
    "SELECT m.org_unit_id, r.code FROM org_unit_members m JOIN roles r ON r.id=m.role_id WHERE m.user_id=?"
  ).get(accepted.user.id);
  assert.equal(member.org_unit_id, "org-dept-citizenship");
  assert.equal(member.code, "dept_citizenship_editor");
  const userRole = sqlite.prepare(
    "SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?"
  ).get(accepted.user.id);
  assert.equal(userRole.code, "dept_citizenship_editor");

  const reuse = await acceptInvitation(db, {
    token: created.token, username: "another.name", passwordHash: "pbkdf2$100000$salt$hash"
  }, T0);
  assert.equal(reuse.ok, false);
  assert.match(reuse.error, /قبلاً پذیرفته شده/);
  const list = await listInvitations(db, T0);
  assert.equal(list[0].status, "accepted");
});

test("expired invite shows a clear message and resend rotates the token and revives it", async () => {
  const { db } = makeDb();
  const created = await createInvitation(db, inviteInput, T0);
  const later = new Date(T0.getTime() + 8 * 86400000);

  const preview = await previewInvitation(db, created.token, later);
  assert.equal(preview.ok, false);
  assert.equal(preview.status, 410);
  assert.match(preview.error, /مهلت این پیوند دعوت به پایان رسیده/);
  const list = await listInvitations(db, later);
  assert.equal(list[0].status, "expired");

  const resent = await resendInvitation(db, created.invite.id, later);
  assert.equal(resent.ok, true);
  assert.notEqual(resent.token, created.token);
  assert.equal(resent.invite.status, "sent");

  const oldLink = await previewInvitation(db, created.token, later);
  assert.equal(oldLink.ok, false);
  const newLink = await previewInvitation(db, resent.token, later);
  assert.equal(newLink.ok, true);
});

test("revoked invite cannot be previewed, accepted or resent", async () => {
  const { db } = makeDb();
  const created = await createInvitation(db, inviteInput, T0);
  const revoked = await revokeInvitation(db, created.invite.id, T0);
  assert.equal(revoked.ok, true);
  assert.equal(revoked.invite.status, "revoked");

  const preview = await previewInvitation(db, created.token, T0);
  assert.equal(preview.ok, false);
  assert.match(preview.error, /لغو شده/);
  const accept = await acceptInvitation(db, {
    token: created.token, username: "editor.two", passwordHash: "pbkdf2$100000$salt$hash"
  }, T0);
  assert.equal(accept.ok, false);
  const resend = await resendInvitation(db, created.invite.id, T0);
  assert.equal(resend.ok, false);
});

test("email: not configured sends nothing; configured Resend payload is Persian and carries no password", async () => {
  let calls = 0;
  const fetchSpy = async () => { calls++; return { ok: true, status: 200 }; };
  const invite = {
    email: "editor@example.ir", displayName: "دبیر نمونه",
    departmentTitle: "دپارتمان حقوق شهروندی", roleTitle: "دبیر دپارتمان حقوق شهروندی",
    inviteUrl: "https://faslesevom.ir/panel/invite/TOKEN", expiresAt: "2026-12-21T00:00:00.000Z"
  };
  assert.equal(emailConfigured({}), false);
  assert.equal(inviteEmailSendingEnabled({}), false);
  // دستور مدیر سایت: حتی با پیکربندی کامل Resend، بدون پرچم فعال‌سازی
  // هیچ ایمیلی ارسال نمی‌شود.
  const gated = await sendInviteEmail(
    { RESEND_API_KEY: "test-key", EMAIL_FROM: "invite@faslesevom.ir" }, invite, fetchSpy
  );
  assert.deepEqual(gated, { sent: false, status: "disabled" });
  assert.equal(calls, 0);
  const notConfigured = await sendInviteEmail({ INVITE_EMAIL_SENDING_ENABLED: "true" }, invite, fetchSpy);
  assert.deepEqual(notConfigured, { sent: false, status: "not_configured" });
  assert.equal(calls, 0);

  let payload = null;
  const okFetch = async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    payload = JSON.parse(options.body);
    return { ok: true, status: 200 };
  };
  const sent = await sendInviteEmail(
    { INVITE_EMAIL_SENDING_ENABLED: "true", RESEND_API_KEY: "test-key", EMAIL_FROM: "invite@faslesevom.ir" }, invite, okFetch
  );
  assert.equal(sent.sent, true);
  assert.deepEqual(payload.to, ["editor@example.ir"]);
  assert.match(payload.from, /فصل سوم/);
  assert.match(payload.subject, /دپارتمان حقوق شهروندی/);
  assert.match(payload.text, /نام کاربری و گذرواژه اختصاصی خودتان/);
  assert.match(payload.text, /panel\/invite\/TOKEN/);
  assert.doesNotMatch(payload.text + payload.html, /pbkdf2|password_hash/);

  const failed = await sendInviteEmail(
    { INVITE_EMAIL_SENDING_ENABLED: "true", RESEND_API_KEY: "test-key", EMAIL_FROM: "invite@faslesevom.ir" }, invite,
    async () => ({ ok: false, status: 403 })
  );
  assert.equal(failed.sent, false);
  assert.equal(failed.status, "failed");

  const message = buildInviteEmail(invite);
  assert.match(message.html, /dir="rtl"/);
});

test("email result is recorded on the invite for the admin list", async () => {
  const { db } = makeDb();
  const created = await createInvitation(db, inviteInput, T0);
  const updated = await markInviteEmailResult(db, created.invite.id, { sent: false, status: "not_configured" }, T0);
  assert.equal(updated.email_status, "not_configured");
  assert.equal(updated.status, "sent");
});

test("executive roles (مدیرمسئول، مدیر پژوهش و ارزیابی) are invitable with org membership", async () => {
  const { db, sqlite } = makeDb();
  const created = await createInvitation(db, {
    displayName: "مدیرمسئول نمونه", email: "md@example.ir",
    departmentCode: "managing-director", invitedBy: "admin-1"
  }, T0);
  assert.equal(created.ok, true);
  assert.equal(created.invite.role_code, "managing_director");
  const accepted = await acceptInvitation(db, {
    token: created.token, username: "managing.director", passwordHash: "pbkdf2$100000$salt$hash"
  }, T0);
  assert.equal(accepted.ok, true);
  assert.deepEqual(accepted.user.roles, ["managing_director"]);
  const member = sqlite.prepare("SELECT org_unit_id FROM org_unit_members WHERE user_id=?").get(accepted.user.id);
  assert.equal(member.org_unit_id, "org-managing-director");

  const research = await createInvitation(db, {
    displayName: "مدیر پژوهش نمونه", email: "research@example.ir",
    departmentCode: "research-evaluation", invitedBy: "admin-1"
  }, T0);
  assert.equal(research.ok, true);
  assert.equal(research.invite.role_code, "research_evaluation_manager");
});

test("username rules", () => {
  assert.equal(usernameError("editor.one"), null);
  assert.match(usernameError("ab"), /۳ تا ۳۲/);
  assert.match(usernameError("admin"), /رزرو/);
  assert.match(usernameError("has space"), /۳ تا ۳۲/);
});

test("panel and API wiring: admin invite UI, invite landing, username login", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(panel, /دعوت‌نامه دبیران و مدیران/);
  assert.match(panel, /کپی پیوند دعوت/);
  assert.match(panel, /ساخت پیوند تازه/);
  assert.match(panel, /ارسال ایمیل دعوت/);
  assert.match(panel, /تا دستور مدیر سایت غیرفعال است/);
  assert.match(panel, /ساخت دعوت \(بدون ارسال ایمیل\)/);
  assert.match(panel, /علی خواجویی‌راد/);
  assert.match(panel, /حسین عسکری‌راد/);
  assert.match(panel, /لغو دعوت/);
  assert.match(panel, /\/panel\\\/invite\\\//);
  assert.match(panel, /تعیین نام کاربری و گذرواژه و ورود به پنل/);
  assert.match(panel, /ایمیل یا نام کاربری/);
  assert.match(panel, /window\.location\.assign\(afterLoginDestination\(\)\)/);
  assert.match(index, /\/api\/invitations\/preview/);
  assert.match(index, /\/api\/invitations\/accept/);
  assert.match(index, /فقط مدیر سامانه یا مدیر رسانه می‌تواند دعوت‌نامه را مدیریت کند/);
  assert.match(index, /lower\(username\) = \?/);
  assert.match(index, /RESEND_API_KEY|sendInviteEmail/);
  assert.match(index, /send-email/);
  assert.match(index, /INVITE_EMAIL_SENDING_ENABLED|inviteEmailSendingEnabled/);
  assert.match(index, /ارسال ایمیل دعوت تا دستور مدیر سایت غیرفعال است/);
  // ساخت دعوت نباید ارسال ایمیل را صدا بزند: تنها فراخوانی sendInviteEmail
  // داخل اقدام جداگانه send-email است.
  assert.equal((index.match(/sendInviteEmail\(env/g) || []).length, 1);
});
