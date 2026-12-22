import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// دستور شهرام (۲۳ آذر ۱۴۰۵): در صفحه مأموریت‌های تحریریه هیچ فرم
// ارجاع به دبیر دپارتمان، رابط استانی یا خبرنگار دیده نمی‌شد؛ فرم
// وجود داشت اما صفحه همیشه با allowCreate=false صدا زده می‌شد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const view = panel.slice(panel.indexOf("function assignmentsView(box,allowCreate,scope)"), panel.indexOf("function chatView(box)"));

test("missions page shows referral form for editor, liaison and reporter", () => {
  assert.ok(panel.includes("assignmentsView(main,true,S.assignmentScope)"));
  assert.ok(view.includes('"ارجاع و اعطای مأموریت"'));
  for (const label of ["نوع گیرنده مأموریت", "دبیر دپارتمان", "رابط استانی", "خبرنگار",
    "گیرنده از کاربران پنل", "نام گیرنده", "عنوان مأموریت", "شرح و دستور کار",
    "دپارتمان", "استان", "اولویت", "مهلت (شمسی)", "سوژه مرتبط", "ثبت و ارجاع مأموریت",
    "هنوز مأموریتی ثبت نشده است", "در حال انجام", "تکمیل‌شده"]) {
    assert.ok(view.includes(label), label);
  }
  assert.ok(view.includes("jalaliDateTimePicker"));
  assert.ok(view.includes('api("/api/assignments","POST"'));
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

test("mission API: liaison free-text assignee, province required, list and status", async () => {
  const { db, env } = makeEnv();
  try {
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سایت','admin@example.com','x','active'),
        ('rep-1','خبرنگار یک','rep@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');
    `);
    const call = async (sub, path, method, body) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, sub), "content-type": "application/json" },
        body: method === "GET" ? undefined : JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    // رابط استانی بدون استان رد می‌شود و علت روشن دارد
    const noProvince = await call("admin-1", "/api/assignments", "POST",
      { assignee_type: "provincial_liaison", assignee_name: "رابط فارس", brief: "گزارش میدانی" });
    assert.equal(noProvince.status, 400);
    assert.match((await noProvince.json()).error, /استان/);

    // گیرنده آزاد (بیرون از پنل) با استان و اولویت و مهلت ثبت می‌شود
    const created = await call("admin-1", "/api/assignments", "POST", {
      assignee_type: "provincial_liaison", assignee_name: "رابط فارس", province: "فارس",
      title: "پیگیری پرونده آب", brief: "گزارش میدانی از شیراز", priority: "high",
      desk_id: "desk-rights", due_at: "2026-12-20"
    });
    assert.equal(created.status, 201, await created.clone().text());
    const createdBody = await created.json();
    assert.equal(createdBody.assignment.assignee_type, "provincial_liaison");
    assert.equal(createdBody.assignment.province, "فارس");
    const row = db.prepare("SELECT * FROM assignments WHERE id=?").get(createdBody.assignment.id);
    assert.equal(row.assigned_to, null);
    assert.equal(row.assignee_name, "رابط فارس");
    assert.equal(db.prepare("SELECT COUNT(*) c FROM audit_logs WHERE action='assignment_created' AND entity_id=?").get(row.id).c, 1);

    // ارجاع به کاربر پنل هم کار می‌کند و در فهرست با نام دیده می‌شود
    const toUser = await call("admin-1", "/api/assignments", "POST",
      { assignee_type: "reporter", assigned_to: "rep-1", title: "مصاحبه", brief: "مصاحبه با وکیل" });
    assert.equal(toUser.status, 201, await toUser.clone().text());

    const list = await call("admin-1", "/api/assignments?limit=100", "GET");
    assert.equal(list.status, 200);
    const assignments = (await list.json()).assignments;
    assert.equal(assignments.length, 2);
    assert.ok(assignments.some(a => a.assignee_name === "رابط فارس" && a.province === "فارس"));
    assert.ok(assignments.some(a => a.assignee_name === "خبرنگار یک"));

    // تغییر وضعیت تا تکمیل
    const patch = await call("admin-1", "/api/assignments/" + row.id, "PATCH", { status: "completed" });
    assert.equal(patch.status, 200, await patch.clone().text());
    assert.equal(db.prepare("SELECT status FROM assignments WHERE id=?").get(row.id).status, "completed");

    // بدون گیرنده و شرح، خطای روشن
    const empty = await call("admin-1", "/api/assignments", "POST", { brief: "" });
    assert.equal(empty.status, 400);
  } finally {
    db.close();
  }
});
