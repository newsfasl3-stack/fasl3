import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  TICKET_USER_NOTICE, validateTicket, buildTicketEmail, sendTicketEmail,
  ticketsFetch, TICKETS_PANEL_HTML
} from "../src/tickets.js";

const user = { id: "u1", display_name: "کاربر نمونه", email: "user@example.com", roles: ["desk_editor"] };
const senior = { id: "admin1", display_name: "مدیر ارشد", email: "news.fasl3@gmail.com", roles: ["admin"] };
const valid = {
  subject: "عکس خبر بارگذاری نمی‌شود",
  category: "مشکل بارگذاری خبر یا عکس",
  priority: "high",
  description: "در پنل تحریریه هنگام بارگذاری عکس خبر خطا می‌گیرم و عکس ذخیره نمی‌شود."
};

function fakeDb() {
  const db = {
    tickets: [], messages: [], attachments: [], notifications: [],
    seniors: [{ id: "admin1", display_name: "مدیر ارشد", email: "news.fasl3@gmail.com" }],
    async batch(stmts) { for (const s of stmts) await s.run(); return []; },
    prepare(sql) {
      const stmt = {
        args: [],
        bind(...args) { this.args = args; return this; },
        async run() {
          const a = this.args;
          if (/INSERT INTO support_tickets/.test(sql)) {
            db.tickets.push({ id: a[0], user_id: a[1], subject: a[2], category: a[3], priority: a[4],
              description: a[5], status: "open", email_status: "pending", created_at: a[6], updated_at: a[7], closed_at: null });
          } else if (/INSERT INTO support_ticket_attachments/.test(sql)) {
            db.attachments.push({ id: a[0], ticket_id: a[1], file_name: a[2], mime_type: a[3], byte_size: a[4], content_base64: a[5], created_at: a[6] });
          } else if (/INSERT INTO support_ticket_notifications/.test(sql)) {
            db.notifications.push({ id: a[0], user_id: a[1], ticket_id: a[2], title: a[3], body: a[4], read_at: null, created_at: a[5] });
          } else if (/INSERT INTO support_ticket_messages/.test(sql)) {
            db.messages.push({ id: a[0], ticket_id: a[1], author_id: a[2], author_kind: a[3], body: a[4], created_at: a[5] });
          } else if (/UPDATE support_tickets SET email_status/.test(sql)) {
            const t = db.tickets.find(x => x.id === a[1]); if (t) t.email_status = a[0];
          } else if (/UPDATE support_tickets SET status=\?,updated_at=\?,closed_at=NULL/.test(sql)) {
            const t = db.tickets.find(x => x.id === a[2]); if (t) { t.status = a[0]; t.updated_at = a[1]; t.closed_at = null; }
          } else if (/UPDATE support_tickets SET status=\?,updated_at=\?,closed_at=\?/.test(sql)) {
            const t = db.tickets.find(x => x.id === a[3]); if (t) { t.status = a[0]; t.updated_at = a[1]; t.closed_at = a[2]; }
          } else if (/UPDATE support_ticket_notifications SET read_at/.test(sql)) {
            db.notifications.filter(n => n.user_id === a[1] && !n.read_at).forEach(n => { n.read_at = a[0]; });
          }
          return { meta: { changes: 1 } };
        },
        async first() {
          const a = this.args;
          if (/FROM support_ticket_attachments a/.test(sql)) {
            const att = db.attachments.find(x => x.id === a[0]);
            if (!att) return null;
            const t = db.tickets.find(x => x.id === att.ticket_id);
            return { ...att, user_id: t.user_id };
          }
          if (/FROM support_tickets WHERE id=\?/.test(sql)) return db.tickets.find(x => x.id === a[0]) || null;
          return null;
        },
        async all() {
          const a = this.args;
          if (/FROM users u/.test(sql)) return { results: db.seniors };
          if (/FROM support_ticket_messages/.test(sql)) return { results: db.messages.filter(m => a.includes(m.ticket_id)) };
          if (/FROM support_ticket_attachments/.test(sql)) return { results: db.attachments.filter(x => a.includes(x.ticket_id)) };
          if (/FROM support_ticket_notifications/.test(sql)) return { results: db.notifications.filter(n => n.user_id === a[0]) };
          if (/GROUP BY status/.test(sql)) {
            const counts = {};
            db.tickets.forEach(t => { counts[t.status] = (counts[t.status] || 0) + 1; });
            return { results: Object.entries(counts).map(([status, n]) => ({ status, n })) };
          }
          if (/FROM support_tickets t JOIN users/.test(sql)) {
            const [status, , q] = a;
            return { results: db.tickets
              .filter(t => (!status || t.status === status) && (!q || t.subject.includes(q) || t.description.includes(q)))
              .map(t => ({ ...t, requester_name: user.display_name, requester_email: user.email })) };
          }
          if (/FROM support_tickets WHERE user_id=\?/.test(sql)) {
            return { results: db.tickets.filter(t => t.user_id === a[0]) };
          }
          return { results: [] };
        }
      };
      return stmt;
    }
  };
  return db;
}

const req = (path, method = "GET", body) => new Request("https://faslesevom.ir" + path, {
  method, headers: { "content-type": "application/json" },
  body: body ? JSON.stringify(body) : undefined
});

test("ticket validation and user notice never name a recipient", () => {
  assert.deepEqual(validateTicket(valid).errors, []);
  assert.ok(validateTicket({ subject: "x" }).errors.length >= 3);
  assert.match(TICKET_USER_NOTICE, /نتیجه پس از بررسی به اطلاع شما می‌رسد/);
  assert.doesNotMatch(TICKET_USER_NOTICE, /مدیر ارشد|شهرام|ایمیل/);
  const badAtt = validateTicket({ ...valid, attachment: { name: "x.exe", mime: "application/x-msdownload", content_base64: "AAAA" } });
  assert.ok(badAtt.errors.some(e => /پیوست/.test(e)));
});

test("ticket email is addressed to the senior manager mailbox", async () => {
  const message = buildTicketEmail(valid, user);
  assert.match(message.subject, /تیکت تازه فصل سوم/);
  assert.match(message.text, /عکس خبر بارگذاری نمی‌شود/);
  let sentBody = null;
  const fetchSpy = async (url, init) => { sentBody = JSON.parse(init.body); return { ok: true, status: 200 }; };
  const sent = await sendTicketEmail(
    { RESEND_API_KEY: "test-key", EMAIL_FROM: "invite@faslesevom.ir" },
    valid, user, [{ email: "news.fasl3@gmail.com" }], fetchSpy);
  assert.equal(sent.status, "sent");
  assert.deepEqual(sentBody.to, ["news.fasl3@gmail.com"]);
  const off = await sendTicketEmail({}, valid, user, [{ email: "news.fasl3@gmail.com" }], fetchSpy);
  assert.equal(off.status, "not_configured");
});

test("user ticket lands in senior panel with notification, answer lands back in user dashboard", async () => {
  const db = fakeDb();
  const env = { DB: db };
  const created = await ticketsFetch(req("/api/tickets", "POST", {
    ...valid,
    attachment: { name: "error.png", mime: "image/png", content_base64: Buffer.from("png-bytes").toString("base64") }
  }), env, user);
  assert.equal(created.status, 201);
  const createdBody = await created.json();
  assert.equal(createdBody.message, TICKET_USER_NOTICE);
  assert.equal(createdBody.email_status, "not_configured");
  assert.equal(db.tickets.length, 1);
  assert.equal(db.attachments.length, 1);
  assert.ok(db.notifications.some(n => n.user_id === "admin1" && /تیکت تازه/.test(n.title)));

  const denied = await ticketsFetch(req("/api/tickets/admin"), env, user);
  assert.equal(denied.status, 403);

  const adminList = await (await ticketsFetch(req("/api/tickets/admin?q=عکس"), env, senior)).json();
  assert.equal(adminList.tickets.length, 1);
  assert.equal(adminList.tickets[0].requester_name, user.display_name);
  assert.equal(adminList.email_configured, false);

  const reply = await ticketsFetch(req("/api/tickets/admin/" + db.tickets[0].id + "/reply", "POST",
    { body: "اشکال رفع شد؛ دوباره بارگذاری کنید." }), env, senior);
  assert.equal(reply.status, 200);
  assert.equal(db.tickets[0].status, "answered");
  assert.ok(db.notifications.some(n => n.user_id === "u1" && !n.read_at));

  const mine = await (await ticketsFetch(req("/api/tickets/me"), env, user)).json();
  assert.equal(mine.tickets[0].status_label, "پاسخ داده شد");
  assert.equal(mine.tickets[0].messages[0].body, "اشکال رفع شد؛ دوباره بارگذاری کنید.");
  assert.equal(mine.unread, 1);

  const download = await ticketsFetch(req(mine.tickets[0].attachments[0].download_path), env, user);
  assert.equal(download.status, 200);
  assert.equal(await download.text(), "png-bytes");
  const stranger = await ticketsFetch(req(mine.tickets[0].attachments[0].download_path), env,
    { id: "other", display_name: "دیگری", email: "o@example.com", roles: [] });
  assert.equal(stranger.status, 404);

  const close = await ticketsFetch(req("/api/tickets/admin/" + db.tickets[0].id + "/close", "POST", {}), env, senior);
  assert.equal(close.status, 200);
  assert.equal(db.tickets[0].status, "closed");
});

test("ticketing page and panel links are wired and mobile friendly", () => {
  for (const phrase of ["ثبت تیکت فنی", "تیکت‌های من", "اعلان‌های تیکت",
    "نتیجه پس از بررسی به اطلاع شما می‌رسد", "/api/tickets", "پیوست"]) {
    assert.ok(TICKETS_PANEL_HTML.includes(phrase), "missing: " + phrase);
  }
  assert.match(TICKETS_PANEL_HTML, /@media\(max-width:700px\)/);
  const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  assert.match(worker, /pathname === "\/panel\/tickets"/);
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(index, /path\.startsWith\("\/api\/tickets"\)/);
  const members = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8");
  assert.doesNotMatch(members, /href="\/panel\/(?:tickets|finance)">(?:تیکتینگ|مدیریت مالی)<\/a><\/div><\/header>/);
  assert.match(members, /hasFinanceGroup.*<summary>'\+fa\(financeGroupNo\)\+'\. مدیریت مالی<\/summary>/);
  // تیکتینگ سربرگ شماره‌دار مستقیم پیشخوان است و زیرصفحه‌های جدا دارد
  assert.match(members, /href="\/panel\/tickets">'\+fa\(ticketGroupNo\)\+'\. تیکتینگ<\/a>/);
  assert.match(TICKETS_PANEL_HTML, /data-ticket-page/);
  for (const label of ["ثبت تیکت", "تیکت‌های من", "اعلان‌ها", "مدیریت تیکت‌ها"])
    assert.ok(TICKETS_PANEL_HTML.includes(label), label);
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.doesNotMatch(panel, /class:"header-actions"[^\n]*href:"\/panel\/(?:tickets|finance|members)"/);
  const migration = readFileSync(new URL("../migrations/0193_support_tickets.sql", import.meta.url), "utf8");
  assert.match(migration, /CREATE TABLE IF NOT EXISTS support_tickets/);
  assert.match(migration, /support_ticket_notifications/);
});
