import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// رگرسیون ۲۳ آذر ۱۴۰۵: شهرام روی «تأیید نهایی و انتشار» خبر ۳
// («چشم هوشمند دولت روی زمین‌های کشور»، بدون دپارتمان) دو بار زد و
// هیچ پیامی نگرفت. علت‌ها: مورد صف بدون پرونده خبر با دکمه انتشار در
// فهرست بود و فقط پیام گذرا می‌داد؛ خطای تأیید تحریریه بی‌صدا
// بلعیده می‌شد؛ و برای خبر بدون دپارتمان نه انتخابی روی کارت بود و
// نه علت روشنی از سرور. هر لمس حالا بازخورد ماندگار روی کارت دارد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const finalApproval = panel.slice(panel.indexOf("function finalApprovalView"), panel.indexOf("function sourcesView"));

test("every final-approval tap gives persistent on-card feedback, never silence", () => {
  assert.ok(finalApproval.includes('class:"awaiting-action-feedback"'));
  assert.ok(finalApproval.includes("function showFeedback(message,bad)"));
  assert.ok(finalApproval.includes('showFeedback("در حال تأیید نهایی و انتشار خبر…")'));
  assert.ok(finalApproval.includes('showFeedback("در حال رد سوژه…")'));
  assert.ok(finalApproval.includes("تأیید و انتشار در حال انجام است؛ چند لحظه صبر کنید."));
  assert.ok(finalApproval.includes("function actionError(e,button,label)"));
  assert.ok(finalApproval.includes("اقدام بعدی: "));
  // خطای تأیید تحریریه دیگر بی‌صدا بلعیده نمی‌شود
  assert.ok(!finalApproval.includes('/editorial-approval","POST",{}).catch(function(){})'));
  assert.ok(finalApproval.includes("تأیید تحریریه ثبت نشد"));
  // درخواست گیرکرده هم پیام و تازه‌سازی فهرست دارد
  assert.ok(finalApproval.includes("function withTimeout(promise)"));
  assert.ok(finalApproval.includes("پاسخ سرور در مهلت مقرر نرسید"));
});

test("queue items without an article do not pose as publishable in the list", () => {
  assert.ok(finalApproval.includes('if(!q.article_id&&!(q.classification==="manager_review"&&q.status==="manager_review"))return;'));
  assert.ok(finalApproval.includes("پرونده خبر هنوز ساخته نشده"));
});

test("department-less card offers department choice with a clear prompt", () => {
  assert.ok(finalApproval.includes("awaiting-department-select"));
  assert.ok(finalApproval.includes("بخش خبری مشخص نیست؛ ابتدا یکی از هفت بخش خبری را روی همین کارت انتخاب کنید"));
  assert.ok(finalApproval.includes('api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{desk_id:deskSelect.value})'));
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

async function adminToken(env) {
  const enc = new TextEncoder();
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64(enc.encode(JSON.stringify({ sub: "admin-1", iat: 1, exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(head + "." + body));
  return head + "." + body + "." + b64(new Uint8Array(sig));
}

const LEGAL_PARA = "حق سلامت و حق درمان بیماران در اصل ۲۹ قانون اساسی به رسمیت شناخته شده و دولت مکلف به تأمین خدمات درمانی است و قانون برنامه هفتم توسعه وزارت بهداشت درمان و آموزش پزشکی را موظف کرده است پوشش بیمه‌ای بیماران را کامل کند و سازمان بیمه سلامت مکلف است هزینه دارو را بپردازد و بیمار می‌تواند برای دریافت پوشش به سازمان بیمه سلامت مراجعه کند و اعتراض خود را ثبت کند و پیگیری کند و اگر درخواست او رد شد به دادگاه مراجعه کند.";
const BODY = Array.from({ length: 6 }, () => LEGAL_PARA).join("\n\n");

test("department-less article: publish tap returns exact reason, then department assignment publishes", async () => {
  const { db, env } = makeEnv();
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("<html><body>منبع</body></html>", { status: 200, headers: { "content-type": "text/html" } });
  try {
    const now = new Date().toISOString();
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES ('admin-1','مدیر سایت','admin@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');
      INSERT INTO articles (id,desk_id,title,slug,lead,body,status,image_url,image_source_url,image_license,created_at,updated_at)
      VALUES ('a-nodept',NULL,'چشم هوشمند دولت روی زمین‌های کشور','smart-eye-state-lands','به گزارش فصل سوم، پایش زمین‌های کشور هوشمند می‌شود.','${BODY.replace(/\n/g, " ")}','approved',
        'https://faslesevom.ir/media/x.jpg','https://commons.wikimedia.org/wiki/File:X.jpg','CC BY 4.0','${now}','${now}');
      INSERT INTO sources (id,title,source_type,url,reliability_note) VALUES ('s-mehr','خبرگزاری مهر','media','https://www.mehrnews.com/news/3','خبرگزاری معتبر');
      INSERT INTO article_sources (article_id,source_id,note) VALUES ('a-nodept','s-mehr','منبع اصلی');
      INSERT INTO article_claims (id,article_id,claim_text,status) VALUES ('c1','a-nodept','پایش زمین‌های کشور هوشمند می‌شود','unverifiable');
      INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,created_at,updated_at)
      VALUES ('q1','a-nodept','standard','awaiting_fact_check','در انتظار شواهد','${now}','${now}');
    `);
    const token = await adminToken(env);
    const headers = { authorization: "Bearer " + token, "content-type": "application/json" };
    const call = (path, method, body) => worker.fetch(
      new Request("https://faslesevom.ir" + path, { method, headers, body: JSON.stringify(body || {}) }),
      env, { waitUntil() {} });

    // لمس انتشار بدون دپارتمان: علت دقیق و اقدام بعدی، نه سکوت
    const blocked = await call("/api/articles/a-nodept", "PATCH", { status: "published", explicit_publish: true });
    assert.equal(blocked.status, 409);
    const blockedBody = await blocked.json();
    assert.equal(blockedBody.code, "DEPARTMENT_REQUIRED");
    assert.match(blockedBody.error, /دپارتمان خبر مشخص نیست/);
    assert.match(blockedBody.next_action, /انتخاب دپارتمان/);
    assert.equal(db.prepare("SELECT status FROM articles WHERE id='a-nodept'").get().status, "approved");

    // انتخاب دپارتمان روی کارت، تأیید تحریریه و انتشار
    const assign = await call("/api/articles/a-nodept", "PATCH", { desk_id: "desk-rights" });
    assert.equal(assign.status, 200, await assign.clone().text());
    const approval = await call("/api/articles/a-nodept/editorial-approval", "POST", {});
    assert.equal(approval.status, 200, await approval.clone().text());
    const publish = await call("/api/articles/a-nodept", "PATCH", { status: "published", explicit_publish: true });
    assert.equal(publish.status, 200, await publish.clone().text());
    const publishBody = await publish.json();
    assert.equal(publishBody.article.slug, "smart-eye-state-lands");
    assert.equal(db.prepare("SELECT status FROM articles WHERE id='a-nodept'").get().status, "published");
  } finally {
    globalThis.fetch = originalFetch;
    db.close();
  }
});
