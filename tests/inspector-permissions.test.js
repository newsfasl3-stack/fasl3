import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// بازرس (علیرضا حسینی، اعلام شهرام ۲۳ آذر ۱۴۰۵): مشاهده پنل مدیریت و
// ارسال خبر خودش؛ بدون حذف خبر، بدون ویرایش خبر دیگران، بدون تأیید
// نهایی و انتشار. مجوزها سمت سرور اعمال می‌شوند، نه فقط پنهان‌سازی UI.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("panel shows inspector read-only final approval, no approve/reject buttons", () => {
  assert.ok(panel.includes("مشاهده بازرس؛ تأیید نهایی و انتشار در اختیار شما نیست."));
  // دکمه رد فقط برای مدیر تحریریه/دبیر همان دپارتمان است؛ بازرس در
  // canRejectFinal نیست و دکمه تأیید نهایی هم فقط مدیر ارشد/نویسنده ارشد.
  assert.ok(panel.includes("if(canRejectFinal(a.desk_id))bar.appendChild(reject)"));
  assert.ok(panel.includes('function canRejectFinal(deskId){return has(["admin","media_manager","chief_editor"])'));
  assert.ok(panel.includes('function canFinalPublish(a){if(has(["admin","development_manager","media_manager","chief_editor"]))return true'));
  // منوی بازرس بخش مدیریتی/فنی ندارد و پیوند مدیریت مالی هم نمی‌بیند
  assert.ok(panel.includes("var auditorOnly="));
  assert.ok(!panel.includes('class:"header-actions"') || !/class:"header-actions"[^\n]*href:"\/panel\/(?:finance|tickets|members)"/.test(panel));
  assert.ok(!panel.includes('has(["admin","media_manager","chief_editor","auditor"])'));
});

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch { /* مهاجرت داده‌ای ناسازگار با sqlite محلی */ }
  }
  db.exec("PRAGMA foreign_keys=OFF");
  const DB = {
    prepare(sql) {
      return {
        _values: [],
        bind(...values) { this._values = values; return this; },
        async all() { return { results: db.prepare(sql).all(...this._values) }; },
        async first() { return db.prepare(sql).get(...this._values) || null; },
        async run() {
          const info = db.prepare(sql).run(...this._values);
          return { meta: { changes: Number(info.changes) } };
        }
      };
    },
    async batch(statements) {
      const out = [];
      for (const stmt of statements) out.push(await stmt.run());
      return out;
    }
  };
  return { db, env: { DB, AUTH_SECRET: "test-auth-secret-at-least-32-chars-long" } };
}

async function tokenFor(env, sub) {
  const enc = new TextEncoder();
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64(enc.encode(JSON.stringify({ sub, iat: 1, exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(head + "." + body));
  return head + "." + body + "." + b64(new Uint8Array(sig));
}

test("inspector views panel and submits own news; delete/edit-others/approve refused", async () => {
  const { db, env } = makeEnv();
  const now = new Date().toISOString();
  // حساب بازرس را مهاجرت ۰۰۶۷ با وضعیت invited ساخته است؛ برای تست
  // مجوزها همان حساب فعال می‌شود (در عمل با پذیرش دعوت‌نامه).
  db.exec(`
    UPDATE users SET status='active', password_hash='x'
    WHERE lower(email)='alirezahosseini60@gmail.com';
    INSERT INTO users (id,display_name,email,password_hash,status) VALUES
      ('author-1','نویسنده دیگر','author@example.com','x','active');
    INSERT INTO articles (id,desk_id,author_id,title,slug,lead,body,status,created_at,updated_at) VALUES
      ('other-draft','desk-rights','author-1','پیش‌نویس دیگران','other-draft','لید','متن','draft','${now}','${now}'),
      ('ready-1','desk-rights','author-1','خبر آماده انتشار','ready-one','لید','${"واژه ".repeat(260)}','approved','${now}','${now}');
  `);
  const call = async (path, method, body) => worker.fetch(
    new Request("https://faslesevom.ir" + path, {
      method,
      headers: { authorization: "Bearer " + await tokenFor(env, "user-alireza-hosseini"), "content-type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body || {})
    }), env, { waitUntil() {} });

  // مشاهده پنل: فهرست خبرها و خبر دیگران دیده می‌شود
  const list = await call("/api/articles?limit=50", "GET");
  assert.equal(list.status, 200, await list.clone().text());
  const listBody = await list.json();
  assert.ok(listBody.articles.some((a) => a.id === "other-draft"));
  const single = await call("/api/articles/other-draft", "GET");
  assert.equal(single.status, 200, await single.clone().text());

  // ارسال خبر خودش از مسیر عادی گردش کار
  const created = await call("/api/articles", "POST", {
    title: "خبر ارسالی بازرس", slug: "inspector-submitted-news",
    lead: "لید خبر بازرس", body: "متن خبر ارسالی بازرس برای بررسی تحریریه.",
    desk_id: "desk-rights"
  });
  assert.equal(created.status, 201, await created.clone().text());
  const createdBody = await created.json();
  assert.equal(createdBody.article.status, "fact_check");
  assert.equal(
    db.prepare("SELECT author_id FROM articles WHERE id=?").get(createdBody.article.id).author_id,
    "user-alireza-hosseini"
  );

  // حذف تکی و گروهی ممنوع
  const delSingle = await call("/api/articles/other-draft", "DELETE", {});
  assert.equal(delSingle.status, 403, await delSingle.clone().text());
  assert.ok(db.prepare("SELECT id FROM articles WHERE id='other-draft'").get());
  const delBulk = await call("/api/articles/delete", "POST", { ids: ["other-draft"] });
  assert.equal(delBulk.status, 200, await delBulk.clone().text());
  assert.equal((await delBulk.json()).deleted_count, 0);
  assert.ok(db.prepare("SELECT id FROM articles WHERE id='other-draft'").get());

  // ویرایش خبر دیگران ممنوع
  const editOther = await call("/api/articles/other-draft", "PATCH", { title: "عنوان دست‌کاری‌شده" });
  assert.equal(editOther.status, 403, await editOther.clone().text());
  assert.equal(
    db.prepare("SELECT title FROM articles WHERE id='other-draft'").get().title,
    "پیش‌نویس دیگران"
  );

  // تأیید نهایی و انتشار ممنوع، حتی برای خبر آماده
  const publish = await call("/api/articles/ready-1", "PATCH", { status: "published", explicit_publish: true });
  assert.equal(publish.status, 403, await publish.clone().text());
  assert.equal(db.prepare("SELECT status FROM articles WHERE id='ready-1'").get().status, "approved");

  // رد از فهرست منتظر تأیید و مدیریت کاربران هم ممنوع
  const reject = await call("/api/final-approval/reject", "POST", { article_id: "ready-1" });
  assert.equal(reject.status, 403, await reject.clone().text());
  const createUser = await call("/api/users", "POST", {
    display_name: "کاربر تازه", email: "new@example.com",
    password: "long-enough-password", roles: ["auditor"]
  });
  assert.equal(createUser.status, 403, await createUser.clone().text());

  // بخش‌های مدیریتی و فنی برای بازرس بسته‌اند (دستور شهرام، ۱ دی ۱۴۰۵)؛
  // فقط مشاهده تحریریه، خبر خودش و هزینه خودش باز است.
  for (const [path, method] of [
    ["/api/users", "GET"], ["/api/invitations", "GET"], ["/api/roles", "GET"],
    ["/api/analytics/summary", "GET"], ["/api/finance/payroll", "GET"],
    ["/api/finance/members", "GET"],
    ["/api/tickets/admin", "GET"], ["/api/instagram/state", "GET"],
    ["/api/sources", "GET"], ["/api/assignments", "GET"],
    ["/api/members", "GET"], ["/api/members/export.xlsx", "GET"],
    ["/api/radar/organization", "GET"], ["/api/radar/organization-members", "GET"],
    ["/api/radar/telegram-channels", "GET"], ["/api/radar/sources", "GET"]
  ]) {
    const res = await call(path, method);
    assert.equal(res.status, 403, path + " -> " + res.status + " " + await res.clone().text());
  }
  // تیکت و پیشخوان خودش باز می‌ماند
  const ownTickets = await call("/api/tickets/me", "GET");
  assert.equal(ownTickets.status, 200, await ownTickets.clone().text());
  // مسیر مالی شخصی خودش از گیت بازرس رد نمی‌شود (در این محیط آزمایشی
  // ساختار مالی نصب نیست و ۵۰۳ می‌دهد، اما ۴۰۳ بازرس نیست).
  const ownFinance = await call("/api/finance/me", "GET");
  assert.notEqual(ownFinance.status, 403, "/api/finance/me -> " + ownFinance.status);

  // مهاجرت ۰۱۹۵ هر نقش و دسترسی افزوده حساب او را برمی‌دارد
  db.exec(`
    INSERT OR IGNORE INTO user_roles (user_id, role_id)
      SELECT 'user-alireza-hosseini', id FROM roles WHERE code IN ('admin','media_manager','finance_manager');
    INSERT OR REPLACE INTO user_panel_access (user_id, section_code, can_view, access_level)
      VALUES ('user-alireza-hosseini','analytics',1,'manager'),('user-alireza-hosseini','telegram',1,'manager');
  `);
  db.exec(`CREATE TABLE IF NOT EXISTS fin_role_permissions (role_id TEXT, permission_code TEXT);
    CREATE TABLE IF NOT EXISTS fin_permission_delegations (grantee_id TEXT, revoked_at TEXT);`);
  db.exec(readFileSync(new URL("../migrations/0195_restrict_inspector_access.sql", import.meta.url), "utf8"));
  const roles = db.prepare(
    "SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id='user-alireza-hosseini'"
  ).all().map((r) => r.code);
  assert.deepEqual(roles, ["auditor"]);
  assert.equal(
    db.prepare("SELECT COUNT(*) n FROM user_panel_access WHERE user_id='user-alireza-hosseini'").get().n, 0);
});
