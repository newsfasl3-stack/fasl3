// تیکتینگ فصل سوم.
//
// دستور شهرام (۱ دی ۱۴۰۵): کاربران درخواست‌های فنی و اشکال‌های استفاده از
// امکانات سایت را از پیشخوان ثبت کنند؛ تیکت در پنل مدیر ارشد ثبت شود و
// برای او ایمیل گردد؛ در متن کاربر اشاره‌ای به گیرنده نشود و فقط گفته شود
// نتیجه پس از بررسی به اطلاع شما می‌رسد؛ نتیجه و پاسخ در پیشخوان کاربر
// بنشیند و اعلان داشته باشد.
//
// ایمیل از مسیر Resend است و فقط وقتی سرّهای RESEND_API_KEY و EMAIL_FROM
// روی Worker ثبت و دامنه فرستنده تأیید شده باشد ارسال می‌شود (src/email.js).
// تا آن زمان وضعیت ایمیل روی خود تیکت «not_configured» ثبت می‌شود و ثبت در
// پنل و اعلان داخلی کامل انجام می‌شود؛ موفقیت ایمیلیِ انجام‌نشده ادعا نمی‌شود.

import { emailConfigured } from "./email.js";
import { PANEL_HEADER_CSS, panelHeader } from "./panel-header.js";

export const TICKET_CATEGORIES = [
  "اشکال فنی سایت",
  "مشکل ورود و حساب کاربری",
  "مشکل پنل و پیشخوان",
  "مشکل بارگذاری خبر یا عکس",
  "درخواست امکان تازه",
  "سایر"
];
export const TICKET_PRIORITIES = { low: "کم", normal: "عادی", high: "زیاد", urgent: "فوری" };
export const TICKET_STATUSES = {
  open: "جدید",
  in_review: "در حال بررسی",
  answered: "پاسخ داده شد",
  closed: "بسته شد"
};
export const TICKET_USER_NOTICE = "درخواست شما ثبت شد. نتیجه پس از بررسی به اطلاع شما می‌رسد و در همین پیشخوان دیده می‌شود.";

const esc = (v = "") => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const cleanBlock = (v, max) => String(v ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
export const isSenior = (actor) => Boolean(actor && (actor.roles || []).includes("admin"));

export function validateTicket(input = {}) {
  const errors = [];
  const data = {
    subject: clean(input.subject, 180),
    category: clean(input.category, 80),
    priority: clean(input.priority, 20) || "normal",
    description: cleanBlock(input.description, 8000),
    attachment: null
  };
  if (data.subject.length < 4) errors.push("موضوع تیکت را روشن بنویسید.");
  if (!TICKET_CATEGORIES.includes(data.category)) errors.push("دسته تیکت را از فهرست انتخاب کنید.");
  if (!TICKET_PRIORITIES[data.priority]) errors.push("اولویت تیکت را از فهرست انتخاب کنید.");
  if (data.description.length < 10) errors.push("شرح اشکال یا درخواست را کامل‌تر بنویسید.");
  const att = input.attachment;
  if (att && (att.content_base64 || att.name)) {
    const name = clean(att.name, 180).replace(/[\\/:*?"<>|]/g, "-") || "attachment";
    const mime = clean(att.mime, 100).toLowerCase();
    const content = String(att.content_base64 || "").replace(/\s/g, "");
    if (!/^(image\/(png|jpeg|jpg|webp|gif)|application\/pdf|text\/plain)$/.test(mime)) {
      errors.push("پیوست باید عکس، PDF یا متن ساده باشد.");
    } else if (!content || !/^[A-Za-z0-9+/]+={0,2}$/.test(content)) {
      errors.push("پیوست خوانده نشد؛ فایل دیگری انتخاب کنید.");
    } else if (content.length > 2800000) {
      errors.push("حجم پیوست بیش از دو مگابایت است؛ فایل کوچک‌تری بفرستید.");
    } else {
      data.attachment = { name, mime, content_base64: content, size: Math.floor(content.length * 3 / 4) };
    }
  }
  return { data, errors };
}

export async function ensureTicketSchema(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, subject TEXT NOT NULL,
      category TEXT NOT NULL, priority TEXT NOT NULL DEFAULT 'normal',
      description TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open',
      email_status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL, closed_at TEXT)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS support_ticket_messages (
      id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL, author_id TEXT NOT NULL,
      author_kind TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS support_ticket_attachments (
      id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL, file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL, byte_size INTEGER NOT NULL,
      content_base64 TEXT NOT NULL, created_at TEXT NOT NULL)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS support_ticket_notifications (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, ticket_id TEXT,
      title TEXT NOT NULL, body TEXT, read_at TEXT, created_at TEXT NOT NULL)`),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON support_tickets(user_id, created_at DESC)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status, created_at DESC)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_support_ticket_messages_ticket ON support_ticket_messages(ticket_id, created_at)"),
    db.prepare("CREATE INDEX IF NOT EXISTS idx_support_ticket_notifications_user ON support_ticket_notifications(user_id, read_at, created_at DESC)")
  ]);
}

async function notify(db, userId, ticketId, title, body, now) {
  await db.prepare("INSERT INTO support_ticket_notifications (id,user_id,ticket_id,title,body,created_at) VALUES (?,?,?,?,?,?)")
    .bind(crypto.randomUUID(), userId, ticketId || null, title, body || null, now).run();
}

async function seniorUsers(db) {
  const rows = await db.prepare(`SELECT DISTINCT u.id,u.display_name,u.email FROM users u
    JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id
    WHERE r.code='admin' AND u.status='active' ORDER BY u.display_name`).all();
  return rows.results || [];
}

export function buildTicketEmail(ticket, requester) {
  const subject = "تیکت تازه فصل سوم — " + ticket.subject;
  const lines = [
    "تیکت فنی تازه در فصل سوم ثبت شد.",
    "",
    "موضوع: " + ticket.subject,
    "دسته: " + ticket.category,
    "اولویت: " + (TICKET_PRIORITIES[ticket.priority] || ticket.priority),
    "ثبت‌کننده: " + (requester.display_name || "") + (requester.email ? " (" + requester.email + ")" : ""),
    "",
    "شرح درخواست:",
    ticket.description,
    "",
    "مشاهده و پاسخ در پنل تیکتینگ: https://faslesevom.ir/panel/tickets"
  ];
  const text = lines.join("\n");
  const html = "<div dir=\"rtl\" lang=\"fa\" style=\"font-family:Tahoma,Arial,sans-serif;line-height:2;color:#17263d;max-width:640px;margin:0 auto;padding:24px\">"
    + "<h1 style=\"font-size:19px;color:#013765\">تیکت فنی تازه فصل سوم</h1>"
    + text.split("\n").slice(2).map(l => l ? "<p style=\"margin:4px 0\">" + esc(l) + "</p>" : "").join("")
    + "</div>";
  return { subject, text, html };
}

export async function sendTicketEmail(env, ticket, requester, recipients, fetchImpl = fetch) {
  const to = [...new Set((recipients || []).map(r => String(r.email || r).trim().toLowerCase())
    .filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)))];
  if (!emailConfigured(env)) return { sent: false, status: "not_configured", recipients: to.length };
  if (!to.length) return { sent: false, status: "no_recipient", recipients: 0 };
  const fromRaw = String(env.EMAIL_FROM).trim();
  const from = fromRaw.includes("<") ? fromRaw : "فصل سوم <" + fromRaw + ">";
  const message = buildTicketEmail(ticket, requester);
  let response;
  try {
    response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { "authorization": "Bearer " + String(env.RESEND_API_KEY).trim(), "content-type": "application/json" },
      body: JSON.stringify({ from, to, reply_to: requester.email || undefined, subject: message.subject, text: message.text, html: message.html })
    });
  } catch {
    return { sent: false, status: "failed", recipients: to.length };
  }
  if (!response || !response.ok) return { sent: false, status: "failed", recipients: to.length };
  return { sent: true, status: "sent", recipients: to.length };
}

async function ticketBundle(db, rows) {
  const tickets = rows || [];
  if (!tickets.length) return [];
  const ids = tickets.map(t => t.id);
  const marks = ids.map(() => "?").join(",");
  const [messages, attachments] = await Promise.all([
    db.prepare(`SELECT id,ticket_id,author_kind,body,created_at FROM support_ticket_messages WHERE ticket_id IN (${marks}) ORDER BY created_at`).bind(...ids).all(),
    db.prepare(`SELECT id,ticket_id,file_name,mime_type,byte_size,created_at FROM support_ticket_attachments WHERE ticket_id IN (${marks}) ORDER BY created_at`).bind(...ids).all()
  ]);
  return tickets.map(t => ({
    ...t,
    status_label: TICKET_STATUSES[t.status] || t.status,
    priority_label: TICKET_PRIORITIES[t.priority] || t.priority,
    messages: (messages.results || []).filter(m => m.ticket_id === t.id),
    attachments: (attachments.results || []).filter(a => a.ticket_id === t.id)
      .map(a => ({ ...a, download_path: "/api/tickets/attachments/" + a.id }))
  }));
}

async function readBody(request) {
  try { return await request.json(); } catch { return {}; }
}

export async function ticketsFetch(request, env, actor) {
  if (!actor) return json({ error: "برای دسترسی به این بخش باید وارد شوید." }, 401);
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const db = env.DB;
  try {
    await ensureTicketSchema(db);

    if (path === "/api/tickets/me" && method === "GET") {
      const rows = await db.prepare(`SELECT id,user_id,subject,category,priority,description,status,created_at,updated_at,closed_at
        FROM support_tickets WHERE user_id=? ORDER BY updated_at DESC LIMIT 100`).bind(actor.id).all();
      const notes = await db.prepare(`SELECT id,ticket_id,title,body,read_at,created_at FROM support_ticket_notifications
        WHERE user_id=? ORDER BY created_at DESC LIMIT 50`).bind(actor.id).all();
      const allNotifications = notes.results || [];
      const isManagerial = (n) => /^(تیکت تازه:|پیام تازه در تیکت:)/.test(String(n.title || ""));
      const notifications = allNotifications.filter(n => !isManagerial(n));
      const adminNotifications = isSenior(actor) ? allNotifications.filter(isManagerial) : [];
      return json({
        ok: true, is_senior: isSenior(actor),
        categories: TICKET_CATEGORIES, priorities: TICKET_PRIORITIES, statuses: TICKET_STATUSES,
        tickets: await ticketBundle(db, rows.results || []),
        notifications, admin_notifications: adminNotifications,
        unread: notifications.filter(n => !n.read_at).length,
        admin_unread: adminNotifications.filter(n => !n.read_at).length
      });
    }

    if (path === "/api/tickets" && method === "POST") {
      const { data, errors } = validateTicket(await readBody(request));
      if (errors.length) return json({ ok: false, error: errors.join(" ") }, 400);
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      await db.prepare(`INSERT INTO support_tickets
        (id,user_id,subject,category,priority,description,status,email_status,created_at,updated_at)
        VALUES (?,?,?,?,?,?, 'open','pending',?,?)`)
        .bind(id, actor.id, data.subject, data.category, data.priority, data.description, now, now).run();
      if (data.attachment) {
        await db.prepare(`INSERT INTO support_ticket_attachments
          (id,ticket_id,file_name,mime_type,byte_size,content_base64,created_at) VALUES (?,?,?,?,?,?,?)`)
          .bind(crypto.randomUUID(), id, data.attachment.name, data.attachment.mime, data.attachment.size, data.attachment.content_base64, now).run();
      }
      const seniors = await seniorUsers(db);
      for (const senior of seniors) {
        if (senior.id !== actor.id) {
          await notify(db, senior.id, id, "تیکت تازه: " + data.subject,
            data.category + " ـ اولویت " + TICKET_PRIORITIES[data.priority], now);
        }
      }
      const email = await sendTicketEmail(env, { ...data }, actor, seniors);
      await db.prepare("UPDATE support_tickets SET email_status=? WHERE id=?").bind(email.status, id).run();
      return json({ ok: true, id, message: TICKET_USER_NOTICE, email_status: email.status }, 201);
    }

    if (path === "/api/tickets/notifications/read" && method === "POST") {
      await db.prepare("UPDATE support_ticket_notifications SET read_at=? WHERE user_id=? AND read_at IS NULL")
        .bind(new Date().toISOString(), actor.id).run();
      return json({ ok: true });
    }

    const attachmentMatch = path.match(/^\/api\/tickets\/attachments\/([^/]+)$/);
    if (attachmentMatch && method === "GET") {
      const row = await db.prepare(`SELECT a.*,t.user_id FROM support_ticket_attachments a
        JOIN support_tickets t ON t.id=a.ticket_id WHERE a.id=?`).bind(decodeURIComponent(attachmentMatch[1])).first();
      if (!row || (row.user_id !== actor.id && !isSenior(actor))) return json({ error: "پیوست پیدا نشد." }, 404);
      const binary = atob(row.content_base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      return new Response(bytes, { headers: {
        "content-type": row.mime_type,
        "content-disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(row.file_name),
        "cache-control": "no-store", "x-content-type-options": "nosniff",
        "content-security-policy": "default-src 'none'; sandbox"
      }});
    }

    const messageMatch = path.match(/^\/api\/tickets\/([^/]+)\/messages$/);
    if (messageMatch && method === "POST") {
      const ticket = await db.prepare("SELECT * FROM support_tickets WHERE id=?").bind(decodeURIComponent(messageMatch[1])).first();
      if (!ticket || (ticket.user_id !== actor.id && !isSenior(actor))) return json({ error: "تیکت پیدا نشد." }, 404);
      if (ticket.status === "closed" && !isSenior(actor)) return json({ error: "این تیکت بسته شده است؛ برای موضوع تازه تیکت جدید ثبت کنید." }, 409);
      const body = cleanBlock((await readBody(request)).body, 8000);
      if (body.length < 2) return json({ error: "متن پیام را بنویسید." }, 400);
      const now = new Date().toISOString();
      const senior = isSenior(actor) && ticket.user_id !== actor.id;
      await db.prepare("INSERT INTO support_ticket_messages (id,ticket_id,author_id,author_kind,body,created_at) VALUES (?,?,?,?,?,?)")
        .bind(crypto.randomUUID(), ticket.id, actor.id, senior ? "support" : "user", body, now).run();
      const nextStatus = senior ? "answered" : (ticket.status === "closed" ? "open" : "in_review");
      await db.prepare("UPDATE support_tickets SET status=?,updated_at=?,closed_at=NULL WHERE id=?")
        .bind(nextStatus, now, ticket.id).run();
      if (senior) {
        await notify(db, ticket.user_id, ticket.id, "پاسخ تیکت شما رسید: " + ticket.subject,
          "نتیجه بررسی در پیشخوان شما ثبت شد.", now);
      } else {
        for (const s of await seniorUsers(db)) {
          if (s.id !== actor.id) await notify(db, s.id, ticket.id, "پیام تازه در تیکت: " + ticket.subject, body.slice(0, 180), now);
        }
      }
      return json({ ok: true, status: nextStatus, message: senior ? "پاسخ ثبت شد و در پیشخوان کاربر نشست." : TICKET_USER_NOTICE });
    }

    if (path.startsWith("/api/tickets/admin")) {
      if (!isSenior(actor)) return json({ error: "این بخش فقط برای مدیر ارشد است." }, 403);

      if (path === "/api/tickets/admin" && method === "GET") {
        const q = clean(url.searchParams.get("q"), 120);
        const status = clean(url.searchParams.get("status"), 30);
        const rows = await db.prepare(`SELECT t.id,t.user_id,t.subject,t.category,t.priority,t.description,t.status,
            t.email_status,t.created_at,t.updated_at,t.closed_at,
            u.display_name AS requester_name,u.email AS requester_email
          FROM support_tickets t JOIN users u ON u.id=t.user_id
          WHERE (?='' OR t.status=?) AND (?='' OR t.subject LIKE '%'||?||'%' OR t.description LIKE '%'||?||'%'
            OR u.display_name LIKE '%'||?||'%' OR u.email LIKE '%'||?||'%')
          ORDER BY CASE t.status WHEN 'open' THEN 0 WHEN 'in_review' THEN 1 WHEN 'answered' THEN 2 ELSE 3 END,
            t.updated_at DESC LIMIT 200`)
          .bind(status, status, q, q, q, q, q).all();
        const counts = await db.prepare(`SELECT status,COUNT(*) AS n FROM support_tickets GROUP BY status`).all();
        return json({
          ok: true, email_configured: emailConfigured(env),
          counts: Object.fromEntries((counts.results || []).map(r => [r.status, r.n])),
          tickets: await ticketBundle(db, rows.results || [])
        });
      }

      const adminMatch = path.match(/^\/api\/tickets\/admin\/([^/]+)\/(reply|close|status)$/);
      if (adminMatch && method === "POST") {
        const ticket = await db.prepare("SELECT * FROM support_tickets WHERE id=?").bind(decodeURIComponent(adminMatch[1])).first();
        if (!ticket) return json({ error: "تیکت پیدا نشد." }, 404);
        const input = await readBody(request);
        const body = cleanBlock(input.body, 8000);
        const action = adminMatch[2];
        const now = new Date().toISOString();
        let nextStatus = ticket.status;
        const selectedStatus = clean(input.status, 30);
        if (selectedStatus && !TICKET_STATUSES[selectedStatus]) return json({ error: "وضعیت تیکت معتبر نیست." }, 400);
        if (action === "reply") {
          if (body.length < 2 && !selectedStatus && !input.close) return json({ error: "متن پاسخ را بنویسید یا وضعیت تیکت را انتخاب کنید." }, 400);
          nextStatus = input.close || selectedStatus === "closed" ? "closed" : (selectedStatus || "answered");
        } else if (action === "close") {
          nextStatus = "closed";
        } else {
          nextStatus = selectedStatus;
          if (!TICKET_STATUSES[nextStatus]) return json({ error: "وضعیت تیکت معتبر نیست." }, 400);
        }
        if (body) {
          await db.prepare("INSERT INTO support_ticket_messages (id,ticket_id,author_id,author_kind,body,created_at) VALUES (?,?,?,?,?,?)")
            .bind(crypto.randomUUID(), ticket.id, actor.id, "support", body, now).run();
        }
        await db.prepare("UPDATE support_tickets SET status=?,updated_at=?,closed_at=? WHERE id=?")
          .bind(nextStatus, now, nextStatus === "closed" ? now : null, ticket.id).run();
        if (ticket.user_id !== actor.id) {
          await notify(db, ticket.user_id, ticket.id,
            nextStatus === "closed" ? "تیکت شما بسته شد: " + ticket.subject : "نتیجه تیکت شما ثبت شد: " + ticket.subject,
            body ? body.slice(0, 240) : "وضعیت تیکت: " + TICKET_STATUSES[nextStatus], now);
        }
        return json({ ok: true, status: nextStatus, message: "نتیجه در پیشخوان کاربر ثبت شد و اعلان برای او نشست." });
      }
    }

    return json({ error: "مسیر تیکتینگ پیدا نشد." }, 404);
  } catch (error) {
    console.error("Ticketing failed", String(error && error.message).slice(0, 240));
    return json({ error: "خطای داخلی در بخش تیکتینگ رخ داد." }, 500);
  }
}

export const TICKETS_PANEL_HTML = String.raw`<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>تیکتینگ فصل سوم</title>
<style>
@font-face{font-family:"Vazirmatn";src:url("/fonts/Vazirmatn.ttf") format("truetype");font-weight:100 900;font-display:swap}
:root{--blue:#013765;--gold:#daa521;--line:#dbe4ef;--muted:#64748c;--ink:#16283f}
*{box-sizing:border-box}body{margin:0;background:#eef2f7;color:var(--ink);font:14px/1.9 Vazirmatn,Tahoma,sans-serif;overflow-x:hidden}
header{background:linear-gradient(135deg,#01294e,var(--blue));color:#fff;padding:20px max(16px,calc((100vw - 1120px)/2));border-bottom:3px solid var(--gold);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center}
h1{font-size:21px;margin:0}header p{margin:2px 0 0;color:#cfe0ef;font-size:12.5px}
main{max-width:1120px;margin:18px auto;padding:0 14px 44px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:0 4px 18px #0137650f}
.card h2{font-size:16px;margin:0 0 12px;color:var(--blue)}
form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--muted);font-weight:600}
input,textarea,select{width:100%;border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-height:46px;font:inherit;background:#fff;color:var(--ink)}
textarea{min-height:110px}.span2{grid-column:1/-1}
button,.btn{border:1px solid var(--line);border-radius:11px;padding:9px 15px;min-height:44px;background:#fff;color:var(--blue);font:inherit;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;gap:6px}
button.primary{background:var(--gold);border-color:var(--gold);color:#2c2100}
button:disabled{opacity:.6;cursor:wait}
.notice{padding:11px 15px;border:1px solid #ecd9a8;background:#fbf3dd;border-radius:13px;margin-bottom:14px;font-size:13px}
.muted{color:var(--muted);font-size:12.5px}
.badge{display:inline-block;border-radius:999px;background:#eef3f8;color:#31506b;padding:2px 10px;font-size:11.5px;font-weight:700}
.badge.gold{background:#e7f4ec;color:#1e7a4c}.badge.warn{background:#fbf3dd;color:#76551c}.badge.closed{background:#eceff3;color:#5b6b7d}
.ticket{border:1px solid var(--line);border-radius:14px;padding:14px;background:#fbfcfe;margin-bottom:12px;min-width:0}
.ticket h3{margin:0 0 6px;color:var(--blue);font-size:15px;overflow-wrap:anywhere}
.meta{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px}
.body{white-space:pre-wrap;overflow-wrap:anywhere;text-align:justify}
.msg{border-radius:12px;padding:10px 13px;margin-top:9px;white-space:pre-wrap;overflow-wrap:anywhere}
.msg.user{background:#eef3f8}.msg.support{background:#eef7ee;border:1px solid #bcdcc2}
.msg .who{font-size:11.5px;font-weight:800;color:var(--blue)}
.actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:11px}.actions button{flex:1;min-width:130px}
.note{border:1px solid var(--line);border-radius:12px;padding:10px 13px;margin-bottom:8px;background:#fff}
.note.unread{border-color:var(--gold);background:#fffaf0}
.ticket-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}.ticket-tabs button[aria-current="page"]{background:var(--gold);border-color:var(--gold);color:#2c2100}.search{display:grid;grid-template-columns:minmax(0,1fr) 180px auto;gap:9px;align-items:end;margin-bottom:14px}
#role-switch{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700}#role-switch select{width:auto;min-height:46px}#role-switch label{color:#fff}@media(max-width:700px){#role-switch{width:100%}#role-switch select{flex:1}form{grid-template-columns:1fr}.span2{grid-column:auto}main{padding:0 10px 40px}.card{padding:14px}.search{grid-template-columns:1fr}.search button{width:100%}input,textarea,select{font-size:16px}}
${PANEL_HEADER_CSS}
</style></head><body>
${panelHeader("تیکتینگ فصل سوم",'<span id="role-greeting">درخواست فنی و اشکال‌های استفاده از امکانات سایت</span>','<div id="role-switch"></div><a class="btn" href="/panel/members" aria-label="بازگشت به پیشخوان" title="بازگشت به پیشخوان">⌂ بازگشت به پیشخوان</a>')}

<main><div id="notice" class="notice">در حال بارگذاری…</div><section id="content"></section></main>
<script>
(function(){
"use strict";
var root=document.getElementById("content"),notice=document.getElementById("notice"),token=null,activeRole=null,state=null,authUser=null,subpage=(location.hash||"").replace("#","")||"new";
try{token=sessionStorage.getItem("t");activeRole=localStorage.getItem("fasl3-active-role")||sessionStorage.getItem("active-role")}catch(e){}
function setActiveRole(v){activeRole=v||null;try{if(activeRole){localStorage.setItem("fasl3-active-role",activeRole);sessionStorage.setItem("active-role",activeRole)}else{localStorage.removeItem("fasl3-active-role");sessionStorage.removeItem("active-role")}}catch(e){}}
function broadcastSession(kind){try{localStorage.setItem("fasl3-session-event",JSON.stringify({kind:kind,role:activeRole,at:Date.now()}))}catch(e){}}
window.addEventListener("storage",function(e){if(e.key==="fasl3-active-role"&&(e.newValue||null)!==activeRole)window.location.reload();if(e.key==="fasl3-session-event"&&e.newValue){try{var ev=JSON.parse(e.newValue);if(ev.kind==="logout"){try{sessionStorage.removeItem("t");sessionStorage.removeItem("active-role")}catch(err){}window.location.assign("/panel")}else if(ev.kind==="login"&&!state)window.location.reload()}catch(err){}}});
function authHeaders(extra){var headers=Object.assign({},extra||{});if(token)headers.Authorization="Bearer "+token;if(activeRole)headers["x-active-role"]=activeRole;return headers}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fa(v){return String(v==null?"":v).replace(/[0-9]/g,function(d){return "۰۱۲۳۴۵۶۷۸۹"[Number(d)]})}
function faDate(v){try{return new Intl.DateTimeFormat("fa-IR-u-ca-persian",{calendar:"persian",timeZone:"Asia/Tehran",dateStyle:"medium",timeStyle:"short"}).format(new Date(v))}catch(e){return fa(String(v||"").slice(0,16))}}
function api(path,method,body){var headers=authHeaders({"Content-Type":"application/json"});
 var ctrl=window.AbortController?new AbortController():null;var timer=ctrl?setTimeout(function(){ctrl.abort()},15000):null;
 return fetch(path,{method:method||"GET",credentials:"same-origin",cache:"no-store",headers:headers,signal:ctrl?ctrl.signal:undefined,body:body?JSON.stringify(body):undefined}).then(function(r){
  return r.json().catch(function(){return {}}).then(function(d){if(!r.ok){var e=new Error(d.error||"خطا در دریافت اطلاعات");e.status=r.status;throw e}return d})}).catch(function(e){if(e&&e.name==="AbortError")throw new Error("پاسخ سامانه دیر شد؛ اتصال اینترنت را بررسی و دوباره تلاش کنید.");throw e}).then(function(d){if(timer)clearTimeout(timer);return d},function(e){if(timer)clearTimeout(timer);throw e})}
function showError(e){notice.textContent=e.message||"خطای نامشخص"}
function showLoadError(e){showError(e);root.innerHTML='<div class="card empty"><p>'+esc(e.message||"بارگذاری انجام نشد.")+'</p><button type="button" class="primary" data-action="retry-load" style="min-height:50px;padding:12px 28px">تلاش دوباره</button></div>'}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest('button[data-action="retry-load"]');if(b){b.disabled=true;b.textContent="در حال تلاش دوباره…";load()}});
function renderRoleHeader(){if(window.renderPanelAccessNav)window.renderPanelAccessNav();var el=document.getElementById("role-switch"),g=document.getElementById("role-greeting");if(!authUser)return;var opts=authUser.roleOptions||[],sel=opts.find(function(o){return o.code===activeRole});var hr=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Tehran",hour:"numeric",hourCycle:"h23"}).format(new Date()));if(g)g.textContent=(authUser.greeting_name||authUser.display_name||"")+"، "+(hr>=5&&hr<12?"صبح بخیر":hr>=12&&hr<19?"عصر بخیر":"شب بخیر")+(sel?" ـ به‌عنوان «"+sel.title+"» وارد شده‌اید.":"");if(!el)return;if(opts.length<2){el.innerHTML=opts.length?'<span>'+esc(opts[0].title)+'</span>':"";return}el.innerHTML='<label for="active-role-select">تغییر نقش:</label><select id="active-role-select" aria-label="تغییر نقش فعال">'+opts.map(function(o){return '<option value="'+esc(o.code)+'"'+(o.code===activeRole?' selected':'')+'>'+esc(o.title)+'</option>'}).join("")+'</select>';document.getElementById("active-role-select").addEventListener("change",function(e){setActiveRole(e.target.value);broadcastSession("role");state=null;load()})}
function ensureRole(done){
 api("/api/auth/me").then(function(d){
  if(!d.user&&activeRole){setActiveRole(null);return ensureRole(done)}
  if(!d.user){var e=new Error("نشست معتبر نیست.");e.status=401;throw e}
  authUser=d.user;var opts=d.user.roleOptions||[];
  if(opts.length===1&&activeRole!==opts[0].code)setActiveRole(opts[0].code);
  renderRoleHeader();
  if(opts.length>1&&!activeRole){
   notice.textContent="با کدام نقش وارد می‌شوید؟";
   root.innerHTML='<section class="card"><h2>انتخاب نقش ورود</h2><p class="muted">تیکتینگ و همه بخش‌ها بر اساس نقش انتخابی دیده می‌شوند.</p>'+opts.map(function(o){return '<button type="button" class="primary" data-role-choice="'+esc(o.code)+'" style="width:100%;margin-top:8px;min-height:50px">'+esc(o.title)+'</button>'}).join("")+'</section>';
   Array.prototype.forEach.call(root.querySelectorAll("[data-role-choice]"),function(b){b.addEventListener("click",function(){setActiveRole(b.dataset.roleChoice);broadcastSession("role");load()})});
   return;
  }
  done();
 }).catch(function(e){if(e.status===401){notice.textContent="برای ثبت تیکت نخست وارد پنل شوید؛ پس از ورود، همین صفحه نشست شما را می‌شناسد.";root.innerHTML='<div class="card"><a class="btn" href="/panel">ورود به پنل</a></div>'}else showLoadError(e)});
}
function statusBadge(t){var cls=t.status==="answered"?"gold":t.status==="closed"?"closed":"warn";
 return '<span class="badge '+cls+'">'+esc(t.status_label)+'</span>'}
function ticketHtml(t,admin){
 var msgs=(t.messages||[]).map(function(m){
  return '<div class="msg '+esc(m.author_kind)+'"><div class="who">'+(m.author_kind==="support"?"پاسخ بررسی":"پیام شما")+" ـ "+esc(faDate(m.created_at))+'</div>'+esc(m.body)+'</div>'}).join("");
 var atts=(t.attachments||[]).map(function(a){
  return '<div class="muted">پیوست: <button type="button" data-action="download" data-id="'+esc(a.id)+'" data-name="'+esc(a.file_name)+'">'+esc(a.file_name)+'</button> ('+fa(Math.max(1,Math.round(a.byte_size/1024)))+' کیلوبایت)</div>'}).join("");
 var head='<h3>'+esc(t.subject)+'</h3><div class="meta">'+statusBadge(t)+
  '<span class="badge">'+esc(t.category)+'</span><span class="badge">اولویت: '+esc(t.priority_label)+'</span>'+
  '<span class="badge">'+esc(faDate(t.created_at))+'</span>'+
  (admin?'<span class="badge">'+esc(t.requester_name||"")+'</span><span class="badge" dir="ltr">'+esc(t.requester_email||"")+'</span>'+
   '<span class="badge '+(t.email_status==="sent"?"gold":"warn")+'">ایمیل: '+esc({sent:"ارسال شد",not_configured:"پیکربندی نشده",failed:"ناموفق",no_recipient:"گیرنده ندارد",pending:"در انتظار"}[t.email_status]||t.email_status)+'</span>':"")+
  '</div><div class="body">'+esc(t.description)+'</div>'+atts+msgs;
 if(admin){
  return '<article class="ticket">'+head+
   '<form class="admin-reply" data-id="'+esc(t.id)+'" style="margin-top:12px">'+
   '<label class="span2">پاسخ و نتیجه بررسی<textarea name="body" placeholder="پاسخ را بنویسید؛ در پیشخوان کاربر می‌نشیند و اعلان می‌گیرد…"></textarea></label>'+
   '<label>وضعیت<select name="status">'+Object.keys(state.statuses).map(function(k){
     return '<option value="'+k+'"'+(k===t.status?" selected":"")+'>'+esc(state.statuses[k])+'</option>'}).join("")+'</select></label>'+
   '<div class="actions"><button class="primary" type="submit">ثبت پاسخ و نتیجه</button>'+
   '<button type="button" data-action="close-ticket" data-id="'+esc(t.id)+'">بستن تیکت</button></div></form></article>';
 }
 return '<article class="ticket">'+head+(t.status!=="closed"?
  '<form class="user-reply" data-id="'+esc(t.id)+'" style="margin-top:12px">'+
  '<label class="span2">توضیح تکمیلی<textarea name="body" placeholder="اگر نکته تازه‌ای هست بنویسید…"></textarea></label>'+
  '<button class="primary span2" type="submit">ارسال توضیح تکمیلی</button></form>':"")+'</article>';
}
function notesHtml(list){
 return (list||[]).map(function(n){
  return '<div class="note'+(n.read_at?"":" unread")+'"><strong>'+esc(n.title)+'</strong>'+
   (n.body?'<div class="muted">'+esc(n.body)+'</div>':"")+
   '<div class="muted">'+esc(faDate(n.created_at))+(n.read_at?"":" ـ تازه")+'</div></div>'}).join("");
}
function render(){
 var pages=[["new","ثبت تیکت"],["mine","تیکت‌های من"],["notifications","اعلان‌ها"+(state.unread?" ("+fa(state.unread)+" تازه)":"")]];
 if(state.is_senior)pages.push(["admin","مدیریت تیکت‌ها"+(state.admin_unread?" ("+fa(state.admin_unread)+" تازه)":"")]);
 if(!pages.some(function(x){return x[0]===subpage}))subpage="new";
 var html='<nav class="ticket-tabs" aria-label="زیربخش‌های تیکتینگ">'+pages.map(function(x){
  return '<button type="button" data-ticket-page="'+x[0]+'" aria-current="'+(subpage===x[0]?"page":"false")+'">'+esc(x[1])+'</button>'}).join("")+'</nav>';
 if(subpage==="new"){
  html+='<section class="card"><h2>ثبت تیکت فنی</h2>'+
   '<p class="muted">درخواست فنی یا اشکالی را که در استفاده از امکانات سایت دیده‌اید با شرح روشن ثبت کنید. نتیجه پس از بررسی به اطلاع شما می‌رسد و در همین پیشخوان دیده می‌شود.</p>'+
   '<form id="ticket-form">'+
   '<label class="span2">موضوع *<input name="subject" required maxlength="180" placeholder="مثلاً عکس خبر بارگذاری نمی‌شود"></label>'+
   '<label>دسته *<select name="category" required><option value="">انتخاب کنید</option>'+
    state.categories.map(function(c){return '<option>'+esc(c)+'</option>'}).join("")+'</select></label>'+
   '<label>اولویت<select name="priority">'+Object.keys(state.priorities).map(function(k){
    return '<option value="'+k+'"'+(k==="normal"?" selected":"")+'>'+esc(state.priorities[k])+'</option>'}).join("")+'</select></label>'+
   '<label class="span2">شرح درخواست یا اشکال *<textarea name="description" required maxlength="8000" placeholder="چه کاری انجام دادید، چه اتفاقی افتاد و در کدام بخش سایت؟"></textarea></label>'+
   '<label class="span2">پیوست (عکس، PDF یا متن ساده؛ حداکثر دو مگابایت)<input name="attachment" type="file" accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain"></label>'+
   '<button class="primary span2" type="submit">ثبت تیکت</button></form></section>';
 }else if(subpage==="mine"){
  html+='<section class="card"><h2>تیکت‌های من</h2>'+
   (state.tickets.length?state.tickets.map(function(t){return ticketHtml(t,false)}).join(""):
    '<p class="muted">هنوز تیکتی ثبت نکرده‌اید.</p>')+'</section>';
 }else if(subpage==="notifications"){
  var notes=notesHtml(state.notifications);
  html+='<section class="card"><h2>اعلان‌های تیکت'+(state.unread?' ('+fa(state.unread)+' تازه)':"")+'</h2>'+
   (notes||'<p class="muted">اعلانی ندارید.</p>')+
   (state.unread?'<button type="button" data-action="read-notes">همه خوانده شد</button>':"")+'</section>';
 }else if(subpage==="admin"&&state.is_senior){
  var adminNotes=notesHtml(state.admin_notifications);
  html+='<section class="card"><h2>اعلان‌های مدیریتی تیکت</h2>'+(adminNotes||'<p class="muted">اعلان مدیریتی تازه‌ای نیست.</p>')+'</section>'+
   '<section class="card" id="admin-card"><h2>مدیریت تیکت‌ها</h2><div id="admin-box"><p class="muted">در حال بارگذاری تیکت‌ها…</p></div></section>';
 }
 root.innerHTML=html;
 if(subpage==="admin"&&state.is_senior)loadAdmin("","");
}
function loadAdmin(q,status){
 var box=document.getElementById("admin-box");if(!box)return;
 api("/api/tickets/admin?q="+encodeURIComponent(q||"")+"&status="+encodeURIComponent(status||"")).then(function(d){
  var counts=Object.keys(state.statuses).map(function(k){
   return esc(state.statuses[k])+": "+fa(d.counts[k]||0)}).join(" ـ ");
  box.innerHTML='<p class="muted">'+counts+'</p>'+
   (d.email_configured?'<p class="muted">ارسال ایمیل تیکت فعال است.</p>':
    '<p class="notice">ارسال ایمیل خودکار هنوز پیکربندی نشده است؛ تیکت‌ها در همین پنل ثبت می‌شوند و اعلان داخلی می‌گیرید.</p>')+
   '<form id="admin-search" class="search"><label>جست‌وجو<input name="q" value="'+esc(q||"")+'" placeholder="موضوع، شرح، نام یا ایمیل"></label>'+
   '<label>وضعیت<select name="status"><option value="">همه وضعیت‌ها</option>'+
    Object.keys(state.statuses).map(function(k){return '<option value="'+k+'"'+(k===status?" selected":"")+'>'+esc(state.statuses[k])+'</option>'}).join("")+
   '</select></label><button class="primary" type="submit">جست‌وجو</button></form>'+
   (d.tickets.length?d.tickets.map(function(t){return ticketHtml(t,true)}).join(""):
    '<p class="muted">تیکتی با این جست‌وجو پیدا نشد.</p>');
 }).catch(function(e){box.innerHTML='<p class="muted">'+esc(e.message)+'</p>'});
}
function load(message,page){
 if(page)subpage=page;
 ensureRole(function(){
 api("/api/tickets/me").then(function(d){state=d;
  notice.textContent=message||(d.unread?("شما "+fa(d.unread)+" اعلان تازه تیکت دارید؛ نتیجه بررسی در تیکت‌های شما ثبت شده است."):
   "درخواست فنی یا اشکال خود را ثبت کنید؛ نتیجه پس از بررسی به اطلاع شما می‌رسد.");
  render()}).catch(function(e){if(e.status===401){notice.textContent="برای ثبت تیکت نخست وارد پنل شوید؛ پس از ورود، همین صفحه نشست شما را می‌شناسد.";
   root.innerHTML='<div class="card"><a class="btn" href="/panel">ورود به پنل</a></div>'}else showLoadError(e)});
 });
}
function readAttachment(file){
 return new Promise(function(resolve,reject){
  if(!file)return resolve(null);
  if(file.size>2*1024*1024)return reject(new Error("حجم پیوست بیش از دو مگابایت است؛ فایل کوچک‌تری انتخاب کنید."));
  var reader=new FileReader();
  reader.onload=function(){resolve({name:file.name,mime:file.type||"text/plain",
   content_base64:String(reader.result||"").split(",")[1]||""})};
  reader.onerror=function(){reject(new Error("پیوست خوانده نشد؛ فایل دیگری انتخاب کنید."))};
  reader.readAsDataURL(file);
 });
}
root.addEventListener("submit",function(e){
 var f=e.target;
 if(f.id==="ticket-form"){e.preventDefault();
  var btn=f.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="در حال ثبت…";
  var fd=new FormData(f);
  readAttachment(f.querySelector("input[name=attachment]").files[0]).then(function(att){
   return api("/api/tickets","POST",{subject:fd.get("subject"),category:fd.get("category"),
    priority:fd.get("priority"),description:fd.get("description"),attachment:att});
  }).then(function(d){load(d.message,"mine")})
  .catch(function(err){showError(err);btn.disabled=false;btn.textContent="ثبت تیکت"});return}
 if(f.id==="admin-search"){e.preventDefault();
  loadAdmin(new FormData(f).get("q")||"",new FormData(f).get("status")||"");return}
 if(f.classList.contains("user-reply")){e.preventDefault();
  api("/api/tickets/"+encodeURIComponent(f.dataset.id)+"/messages","POST",
   {body:new FormData(f).get("body")}).then(function(d){load(d.message,"mine")}).catch(showError);return}
 if(f.classList.contains("admin-reply")){e.preventDefault();
  var fd2=new FormData(f),body=fd2.get("body"),status=fd2.get("status");
  api("/api/tickets/admin/"+encodeURIComponent(f.dataset.id)+"/reply","POST",
   {body:body,status:status,close:status==="closed"})
   .then(function(d){load(d.message,"admin")}).catch(showError);return}
});
root.addEventListener("click",function(e){
 var pageBtn=e.target.closest("button[data-ticket-page]");
 if(pageBtn){subpage=pageBtn.dataset.ticketPage;try{history.replaceState(null,"","#"+subpage)}catch(err){}render();return}
 var b=e.target.closest("button[data-action]");if(!b)return;
 if(b.dataset.action==="read-notes"){
  api("/api/tickets/notifications/read","POST",{}).then(function(){load("اعلان‌ها خوانده شد.","notifications")}).catch(showError);return}
 if(b.dataset.action==="close-ticket"){
  var form=b.closest("form"),body=form?new FormData(form).get("body"):"";
  api("/api/tickets/admin/"+encodeURIComponent(b.dataset.id)+"/reply","POST",{body:body||"",status:"closed",close:true})
   .then(function(d){load(d.message,"admin")}).catch(showError);return}
 if(b.dataset.action==="download"){
  fetch("/api/tickets/attachments/"+encodeURIComponent(b.dataset.id),
   {credentials:"same-origin",headers:authHeaders()}).then(function(r){
    if(!r.ok)return r.json().catch(function(){return {}}).then(function(d){throw new Error(d.error||"پیوست دریافت نشد؛ لطفاً دوباره تلاش کنید.")});return r.blob()}).then(function(blob){
    var a=document.createElement("a");a.href=URL.createObjectURL(blob);
    a.download=b.dataset.name||"attachment";a.click()}).catch(showError);return}
});
load();
})();
</script></body></html>`;
