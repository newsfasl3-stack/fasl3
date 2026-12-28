import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// اسکرین‌شات شهرام (۲۴ آذر ۱۴۰۵): روی کارت تأیید دوگانه خبر حساس
// (تأیید سردبیر: در انتظار؛ تأیید مدیر سایت: شهرام مختاری ثبت شده)
// پیام قرمز «مسیر موردنظر پیدا نشد» آمد. علت: گفت‌وگوی پیگیری نشانی
// /api/editorial-review/<queue>/comments دارد ولی Worker فقط
// /api/radar/* را به هندلر رادار می‌فرستاد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const workerSrc = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

test("comments route reaches the radar handler instead of the generic 404", () => {
  assert.ok(workerSrc.includes('pathname.startsWith("/api/editorial-review/")'));
  assert.ok(panel.includes('"/api/editorial-review/"+encodeURIComponent(queueId)+"/comments"'));
});

test("sensitive card states media-manager-or-chief-only next action", () => {
  assert.ok(panel.includes("function dualApprovalNextActions(queue,availability)"));
  assert.ok(panel.includes("فقط مدیر رسانه یا سردبیر می‌تواند تأیید ثبت کند"));
  assert.ok(panel.includes("دبیر دپارتمان نمی‌تواند این تأیید را ثبت کند"));
  assert.ok(panel.includes("تأیید مدیر رسانه یا سردبیر ثبت شده است"));
  assert.ok(!panel.includes("یک کاربر نمی‌تواند هر دو جایگاه را تأیید کند"));
  assert.ok(panel.includes("dualApprovalNextActions(x,data.dual_approval_availability||null)"));
  assert.ok(panel.includes("dualApprovalNextActions(q,dualAvailability)"));
});

test("every approval action gives persistent feedback", () => {
  const view = panel.slice(panel.indexOf("function editorialReviewView(box)"), panel.indexOf("function publicationWorkspaceView(box)"));
  assert.ok(view.includes('class:"draft-action-feedback"'));
  assert.ok(view.includes("در حال ثبت تأیید «"));
  assert.ok(view.includes("تأیید ثبت نشد: "));
  assert.ok(view.includes("در حال رد مورد…"));
  assert.ok(view.includes("رد مورد ثبت نشد: "));
  const comments = panel.slice(panel.indexOf("function editorialCommentsView(articleId,queueId)"), panel.indexOf("function dualApprovalNextActions"));
  assert.ok(comments.includes("پیام‌ها دریافت نشد: "));
  assert.ok(comments.includes("پیام ثبت شد."));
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

test("queue comments GET/POST work through worker routing; availability lists approvers", async () => {
  const { db, env } = makeEnv();
  try {
    const now = new Date().toISOString();
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','شهرام مختاری','admin@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin'),('admin-1','role-media-manager');
      INSERT INTO articles (id,desk_id,title,slug,lead,body,status,created_at,updated_at) VALUES
        ('art-1','desk-rights','اعتراض خیابانی مردم در تهران','sensitive-one','اعتراض خیابانی مردم برگزار شد.','متن','editing','${now}','${now}');
      INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,site_manager_decision_by,site_manager_decision_at,created_at,updated_at)
        VALUES ('q-1','art-1','manager_review','manager_review','خبر حساس','admin-1','${now}','${now}','${now}');
    `);
    const call = async (path, method, body) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, "admin-1"), "x-active-role": "media_manager", "content-type": "application/json" },
        body: method === "GET" ? undefined : JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    // همان مسیری که پیام «مسیر موردنظر پیدا نشد» می‌داد
    const list = await call("/api/editorial-review/q-1/comments", "GET");
    assert.equal(list.status, 200, await list.clone().text());
    assert.deepEqual((await list.json()).comments, []);

    const post = await call("/api/editorial-review/q-1/comments", "POST", { comment: "پیگیری تأیید سردبیر" });
    assert.equal(post.status, 201, await post.clone().text());
    const after = await call("/api/editorial-review/q-1/comments", "GET");
    assert.equal((await after.json()).comments.length, 1);

    // دسترس‌پذیری جایگاه‌ها: مدیر سایت هست، سردبیر نیست؛ پنل همین را
    // به‌صورت «کاربر دوم وجود ندارد» روی کارت نشان می‌دهد.
    const review = await call("/api/radar/editorial-review?status=manager_review", "GET");
    assert.equal(review.status, 200, await review.clone().text());
    const data = await review.json();
    assert.equal(data.items.length, 1);
    assert.equal(data.items[0].site_manager_decision_name, "شهرام مختاری");
    assert.equal(data.items[0].chief_decision_by, null);
    assert.deepEqual(data.dual_approval_availability.site_manager, [{ id: "admin-1", name: "شهرام مختاری" }]);
    assert.deepEqual(data.dual_approval_availability.chief_editor, []);

    // تأیید دوگانه موقتاً برداشته شده؛ یک تأیید کافی است و مورد آزاد می‌شود
    const selfSecond = await call("/api/radar/editorial-review/q-1/decision", "POST", { decision: "approve" });
    assert.equal(selfSecond.status, 200, await selfSecond.clone().text());
    assert.equal(db.prepare("SELECT classification FROM editorial_review_queue WHERE id='q-1'").get().classification, "standard");
  } finally {
    db.close();
  }
});
