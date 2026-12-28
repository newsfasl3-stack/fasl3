import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// دستور شهرام (۲۳ آذر ۱۴۰۵): حذف تکی/گروهی پیش‌نویس. دستور ۷ دی ۱۴۰۵:
// خبر منتشرشده هم برای مدیر سامانه، مدیر ارشد، سردبیر و مدیر رسانه
// قابل حذف است (خروج از سایت با بایگانی و حفظ سابقه مالی)؛ دبیر
// دپارتمان و بقیه نقش‌ها منتشرشده را حذف نمی‌کنند.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const articles = panel.slice(panel.indexOf("function articlesView(box)"), panel.indexOf("function articleEditorView(box,id)"));

test("drafts list offers single delete, checkboxes, select-all and sticky bulk bar", () => {
  assert.ok(articles.includes('class:"drafts-delete-bar"'));
  assert.ok(articles.includes('"انتخاب همه"'));
  assert.ok(articles.includes('"حذف انتخاب‌شده‌ها"'));
  assert.ok(articles.includes('class:"draft-select"'));
  assert.ok(articles.includes('class:"btn danger draft-delete-action item-delete-action"'));
  assert.ok(articles.includes('api("/api/articles/delete","POST",{ids:ids})'));
  assert.ok(articles.includes("مورد انتخاب شده"));
  // منتشرشده فقط برای نقش‌های مجاز حذف دارد
  assert.ok(articles.includes('["published","corrected"].includes(a.status)?has(["admin","development_manager","chief_editor","media_manager"])'));
  assert.ok(panel.includes(".drafts-delete-bar{position:sticky"));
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

test("single and bulk delete cancel workflow; published delete only for authorised roles, audit each item", async () => {
  const { db, env } = makeEnv();
  try {
    const now = new Date().toISOString();
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سایت','admin@example.com','x','active'),
        ('dept-1','دبیر حقوق شهروندی','dept@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
        VALUES ('m1','org-dept-citizenship','dept-1','role-dept-citizenship-editor');
      INSERT INTO story_ideas (id,title,status,desk_id,created_at,updated_at)
        VALUES ('idea-1','سوژه پیش‌نویس','approved','desk-rights','${now}','${now}');
      INSERT INTO articles (id,desk_id,story_idea_id,title,slug,lead,body,status,created_at,updated_at) VALUES
        ('draft-1','desk-rights','idea-1','پیش‌نویس یک','draft-one','لید','متن','draft','${now}','${now}'),
        ('arch-1','desk-rights',NULL,'بایگانی یک','arch-one','لید','متن','archived','${now}','${now}'),
        ('pub-1','desk-rights',NULL,'خبر منتشرشده','pub-one','لید','متن','published','${now}','${now}'),
        ('other-1','desk-society',NULL,'پیش‌نویس دپارتمان دیگر','other-one','لید','متن','draft','${now}','${now}');
      INSERT INTO publication_workflows (id,mode,channel,status,current_step,article_id,story_idea_id,created_at,updated_at)
        VALUES ('wf-1','automatic','site','in_progress','تدوین خبر','draft-1','idea-1','${now}','${now}');
      INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,created_at,updated_at)
        VALUES ('q-1','draft-1','standard','awaiting_fact_check','در انتظار','${now}','${now}');
    `);
    const call = async (sub, path, method, body) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, sub), "content-type": "application/json" },
        body: JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    // دبیر دپارتمان: پیش‌نویس دپارتمان دیگر حذف نمی‌شود و علت برمی‌گردد
    const deptOther = await call("dept-1", "/api/articles/delete", "POST", { ids: ["other-1"] });
    assert.equal(deptOther.status, 200);
    const deptOtherBody = await deptOther.json();
    assert.equal(deptOtherBody.deleted_count, 0);
    assert.equal(deptOtherBody.failed_count, 1);
    assert.match(deptOtherBody.failures[0].error, /دبیر دپارتمان خودش/);
    assert.ok(db.prepare("SELECT id FROM articles WHERE id='other-1'").get());

    // حذف تکی پیش‌نویس خودش: گردش فعال لغو، صف رد، سوژه رد، سند حسابرسی
    const single = await call("dept-1", "/api/articles/delete", "POST", { ids: ["draft-1"] });
    assert.equal(single.status, 200, await single.clone().text());
    const singleBody = await single.json();
    assert.equal(singleBody.deleted_count, 1);
    assert.equal(singleBody.failed_count, 0);
    assert.equal(db.prepare("SELECT id FROM articles WHERE id='draft-1'").get(), undefined);
    assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id='wf-1'").get().status, "cancelled");
    assert.equal(db.prepare("SELECT status FROM editorial_review_queue WHERE id='q-1'").get().status, "rejected");
    assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='idea-1'").get().status, "rejected");
    assert.equal(db.prepare("SELECT COUNT(*) c FROM audit_logs WHERE action='article_draft_deleted' AND entity_id='draft-1'").get().c, 1);

    // دبیر دپارتمان خبر منتشرشده را حذف نمی‌کند
    const deptPub = await call("dept-1", "/api/articles/delete", "POST", { ids: ["pub-1"] });
    const deptPubBody = await deptPub.json();
    assert.equal(deptPubBody.deleted_count, 0);
    assert.match(deptPubBody.failures[0].error, /حذف خبر منتشرشده فقط در اختیار/);
    assert.equal(db.prepare("SELECT status FROM articles WHERE id='pub-1'").get().status, "published");

    // حذف گروهی مدیر: بایگانی حذف دائمی، منتشرشده از سایت خارج و بایگانی
    const bulk = await call("admin-1", "/api/articles/delete", "POST", { ids: ["arch-1", "pub-1", "missing-1"] });
    assert.equal(bulk.status, 200, await bulk.clone().text());
    const bulkBody = await bulk.json();
    assert.equal(bulkBody.deleted_count, 2);
    assert.equal(bulkBody.failed_count, 1);
    assert.equal(db.prepare("SELECT id FROM articles WHERE id='arch-1'").get(), undefined);
    // ردیف منتشرشده برای سابقه مالی می‌ماند ولی بایگانی است و در سایت نیست
    assert.equal(db.prepare("SELECT status FROM articles WHERE id='pub-1'").get().status, "archived");
    assert.equal(db.prepare("SELECT COUNT(*) c FROM audit_logs WHERE action='article_draft_deleted' AND entity_id='arch-1'").get().c, 1);
    assert.equal(db.prepare("SELECT COUNT(*) c FROM audit_logs WHERE action='article_published_deleted' AND entity_id='pub-1'").get().c, 1);
  } finally {
    db.close();
  }
});
