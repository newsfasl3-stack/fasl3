import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// دستور شهرام (۲۴ آذر ۱۴۰۵): در فهرست خبرها معلوم نبود خبرها چطور
// منتشر می‌شوند؛ کارت‌ها فقط نشانگر سه‌مرحله‌ای و دکمه حذف داشتند.
// حالا اقدام انتشار روی همان کارت است و هر حالت اقدام بعدی روشن دارد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const articles = panel.slice(panel.indexOf("function articlesView(box)"), panel.indexOf("function articleEditorView(box,id)"));

test("drafts list explains publish path and indicators are not buttons", () => {
  assert.ok(articles.includes("دکمه «تأیید نهایی و انتشار» روی همان کارت است"));
  assert.ok(articles.includes("فقط نشانگر وضعیت‌اند و دکمه نیستند"));
  assert.ok(panel.includes(".draft-card-actions .btn{flex:1 1 150px;min-height:48px}"));
  assert.ok(panel.includes(".workflow-progress-step{cursor:default;pointer-events:none"));
});

test("ready/awaiting cards publish in place with feedback, desk select and dual-approval seat", () => {
  assert.ok(articles.includes('class:"btn draft-publish-action awaiting-publish-action"'));
  assert.ok(articles.includes('"تأیید نهایی و انتشار"'));
  assert.ok(articles.includes('api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"published",explicit_publish:true})'));
  assert.ok(articles.includes('api("/api/articles/"+encodeURIComponent(a.id)+"/editorial-approval","POST",{})'));
  assert.ok(articles.includes('"/decision","POST",{decision:"approve",slot:slot'));
  assert.ok(articles.includes("تأیید مدیر رسانه یا سردبیر"));
  assert.ok(articles.includes('class:"draft-department-select"'));
  assert.ok(articles.includes("در حال تأیید نهایی و انتشار خبر…"));
  // موفقیت انتشار کارت تیتر و دکمه مشاهده دارد، نه نشانی خام
  assert.ok(articles.includes('setNotice("خبر منتشر شد",slug,a.title)'));
  assert.ok(!articles.includes("خبر با موفقیت منتشر شد: https://"));
  assert.ok(articles.includes('class:"draft-action-feedback"'));
  // آماده‌بودن مشروط به حداقل قالب است (خبر ۲۵۰، گزارش ۸۰۰)؛ ناقص دکمه
  // انتشار نمی‌گیرد و دکمه فقط برای مدیر ارشد است، دیگران وضعیت انتظار را می‌بینند.
  assert.ok(articles.includes('var awaiting=!terminal&&publishReady&&!isBelowMinimum(a)&&articleWordCount(a)>=minimumWords(a)'));
  assert.ok(articles.includes('if(awaiting&&canFinalPublish(a))'));
  assert.ok(articles.includes('if(awaiting&&!canFinalPublish(a))'));
});

test("incomplete, archived, in-progress and published cards each show their next action", () => {
  assert.ok(articles.includes('action:"complete_short_draft",article_id:a.id'));
  assert.ok(articles.includes("قابل انتشار نیست"));
  assert.ok(articles.includes("این خبر بایگانی‌شده است و از این فهرست مستقیم منتشر نمی‌شود"));
  assert.ok(articles.includes('class:"btn workflow-primary-action draft-restore-action"'));
  assert.ok(articles.includes('"بازگرداندن به گردش کار"'));
  assert.ok(articles.includes('action:"resume_stalled"'));
  assert.ok(articles.includes('"مشاهده خبر منتشرشده"'));
  // حذف تکی و گروهی PR #351 سر جایش است
  assert.ok(articles.includes('class:"btn danger draft-delete-action item-delete-action"'));
  assert.ok(articles.includes('"حذف انتخاب‌شده‌ها"'));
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

test("archived article cannot publish directly; restore resets approvals and re-enters workflow", async () => {
  const { db, env } = makeEnv();
  try {
    const now = new Date().toISOString();
    const body = Array.from({ length: 260 }, () => "واژه").join(" ");
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سایت','admin@example.com','x','active'),
        ('chief-1','سردبیر','chief@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');
      INSERT INTO articles (id,desk_id,title,slug,lead,body,status,created_at,updated_at) VALUES
        ('arch-1','desk-rights','خبر بایگانی‌شده','arch-one','لید خبر','${body}','archived','${now}','${now}');
      INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,decision_by,chief_decision_by,dept_editor_approved_by,created_at,updated_at)
        VALUES ('q-1','arch-1','standard','approved','تأیید قبلی','admin-1','chief-1','admin-1','${now}','${now}');
      INSERT INTO article_claims (id,article_id,claim_text,status,assessment,checked_by,created_at,updated_at)
        VALUES ('c-1','arch-1','ادعای خبر','verified','تأیید قبلی','admin-1','${now}','${now}');
      INSERT INTO publication_workflows (id,mode,channel,status,current_step,article_id,created_at,updated_at)
        VALUES ('wf-1','automatic','site','cancelled','لغوشده','arch-1','${now}','${now}');
    `);
    const call = async (path, method, body) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, "admin-1"), "content-type": "application/json" },
        body: JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    // انتشار مستقیم از بایگانی ممنوع است
    const direct = await call("/api/articles/arch-1", "PATCH", { status: "published", explicit_publish: true });
    assert.equal(direct.status, 409);
    assert.equal(db.prepare("SELECT status FROM articles WHERE id='arch-1'").get().status, "archived");

    // بازگرداندن: وضعیت ویرایش، تأییدها باطل، ادعا بازنشانی، گردش زنده، سند حسابرسی
    const restore = await call("/api/articles/arch-1", "PATCH", { status: "editing", change_note: "بازگرداندن خبر بایگانی‌شده به گردش کار از فهرست خبرها" });
    assert.equal(restore.status, 200, await restore.clone().text());
    assert.equal(db.prepare("SELECT status FROM articles WHERE id='arch-1'").get().status, "editing");
    const queue = db.prepare("SELECT classification,status,decision_by,chief_decision_by,dept_editor_approved_by FROM editorial_review_queue WHERE id='q-1'").get();
    assert.equal(queue.classification, "standard");
    assert.equal(queue.status, "awaiting_fact_check");
    assert.equal(queue.decision_by, null);
    assert.equal(queue.chief_decision_by, null);
    assert.equal(queue.dept_editor_approved_by, null);
    assert.equal(db.prepare("SELECT status FROM article_claims WHERE id='c-1'").get().status, "unverified");
    assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id='wf-1'").get().status, "waiting_user");
    assert.equal(db.prepare("SELECT COUNT(*) c FROM audit_logs WHERE action='article_restored_from_archive' AND entity_id='arch-1'").get().c, 1);
  } finally {
    db.close();
  }
});
