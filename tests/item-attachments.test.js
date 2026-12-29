import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { renderReferencesHtml, thumbImageUrl } from "../src/home.js";

// دستور شهرام (۸ دی ۱۴۰۵): «زیر خبر چرا جای پیوست عکس، فایل و ویدیو
// نداره» و «اینها که قبلا بوده چرا حذف شده؟»
// علت تاریخی: PR #668 (۲۳ آذر) کنترل‌های ویرایشگر و کارت مقاله را برای
// جمع‌وجورشدن موبایل داخل بخش جمع‌شونده «عکس و ویدیو» پنهان کرد و
// PR #671 عکس را بیرون آورد ولی ویدیو و فایل داخل «ویدیو و فایل پیوست»
// ماندند؛ زیر کارت خبر در فهرست‌ها و صف‌ها اصلاً کنترلی نبود. این آزمون
// نگهبان است تا کنترل پیوست زیر هر مورد بی‌صدا ناپدید نشود.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

test("attachment controls exist under every covered surface", () => {
  assert.match(panel, /function itemAttachmentControls\(opts\)/);
  for (const label of ["پیوست عکس", "پیوست فایل", "پیوست ویدیو", "منشأ عکس", "ثبت عکس به‌عنوان جلد خبر"]) {
    assert.ok(panel.includes(label), label);
  }
  // سه دکمه همیشه دیده می‌شوند، نه داخل details جمع‌شونده
  assert.match(panel, /class:"item-attachment-actions"/);
  assert.match(panel, /\.item-attachment-actions\{display:grid;grid-template-columns:repeat\(3/);
  const surfaces = [
    // فهرست سوژه‌ها و پرونده سوژه
    /var ideaAttach=attachmentControlsFor\(\{article_id:item\.article_id/,
    /var ideaFileAttach=attachmentControlsFor\(\{article_id:item\.article_id/,
    // مقالات و فهرست خبرها/پیش‌نویس‌ها (سطح اسکرین‌شات شهرام)
    /var essayAttach=attachmentControlsFor\(\{article_id:a\.id/,
    /var draftAttach=attachmentControlsFor\(\{article_id:a\.id/,
    // منتظر تأیید انتشار، راستی‌آزمایی، صف مدیر
    /var awaitingAttach=attachmentControlsFor\(\{article_id:a\.id/,
    /var factAttach=attachmentControlsFor\(\{article_id:a\.id/,
    /var managerAttach=attachmentControlsFor\(\{article_id:x\.article_id/,
    // پروسه سوژه‌های انتخاب‌شده در داشبورد
    /var selectedAttach=attachmentControlsFor\(\{article_id:it\.article_id/,
    // جزئیات خبر و ویرایشگر
    /var detailAttach=attachmentControlsFor\(\{article_id:a\.id/,
    /var editorAttach=attachmentControlsFor\(\{article_id:id/,
    // کارت گردش کار: متوقف و در حال انجام
    /var stoppedAttach=attachmentControlsFor\(\{article_id:w\.article_id/,
    /var workflowAttach=attachmentControlsFor\(\{article_id:w\.article_id/,
  ];
  for (const re of surfaces) assert.match(panel, re, String(re));
  // پیشرفت و خطای دقیق روی همان کارت
  assert.match(panel, /item-attachment-progress/);
  assert.match(panel, /uploadFormWithProgress/);
  assert.match(panel, /makeImageThumb640/);
  assert.match(panel, /هنوز پرونده خبر این سوژه ساخته نشده است/);
});

test("file attachment renders inside منابع و مستندات, cards use 640 thumb", () => {
  const html = renderReferencesHtml("منبع؛ https://example.com/1", [
    { file_name: "بخشنامه.pdf", href: "/api/articles/a1/attachments/f1/download" },
  ]);
  assert.match(html, /<h2>منابع و مستندات<\/h2>/);
  assert.ok(html.indexOf("بخشنامه.pdf") > html.indexOf("منابع و مستندات"));
  assert.doesNotMatch(html, /فایل‌های پیوست/);
  const onlyFile = renderReferencesHtml("", [
    { file_name: "سند.pdf", href: "/api/articles/a1/attachments/f1/download" },
  ]);
  assert.match(onlyFile, /منابع و مستندات/);
  assert.equal(
    thumbImageUrl("https://faslesevom.ir/media/articles/a1/cover-uuid.jpg"),
    "/media/articles/a1/cover-uuid-640.jpg"
  );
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
        bind(...values) { this._values = values.map(v => v instanceof ArrayBuffer ? new Uint8Array(v) : v); return this; },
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

const BODY = Array.from({ length: 6 }, () => Array.from({ length: 55 }, () => "واژه").join(" ")).join("\n\n");

test("manual photo unblocks image_blocked, locks cover, stores provenance and 640 thumb; unauthorised blocked", async () => {
  const { db, env } = makeEnv();
  const waits = [];
  const ctx = { waitUntil(p) { waits.push(Promise.resolve(p).catch(() => {})); } };
  try {
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سامانه','admin@example.com','x','active'),
        ('dept-1','دبیر حقوق شهروندی','dept@example.com','x','active'),
        ('reporter-1','خبرنگار دیگر','rep@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES
        ('admin-1','role-admin'),('dept-1','role-dept-citizenship-editor'),('reporter-1','role-reporter');
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
        VALUES ('m1','org-dept-citizenship','dept-1','role-dept-citizenship-editor');
    `);
    db.prepare("INSERT INTO articles (id,desk_id,title,slug,lead,body,status,created_at,updated_at) VALUES ('blocked-1','desk-rights','خبر متوقف در کنترل تصویر','blocked-one','لید',?,'draft','2026-12-28T00:00:00Z','2026-12-28T00:00:00Z')").run(BODY);
    db.exec(`
      INSERT INTO publication_workflows (id,mode,channel,status,current_step,progress,steps_json,article_id,input_json,created_at,updated_at)
        VALUES ('wf-1','automatic','site','image_blocked','کنترل تصویر',43,'[]','blocked-1','{"stop_reason":"عکس معتبر پیدا نشد","stop_code":"IMAGE_NOT_VALID"}','2026-12-28T00:00:00Z','2026-12-28T00:00:00Z');
      INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,created_at,updated_at)
        VALUES ('q-1','blocked-1','standard','awaiting_fact_check','توقف تصویر','2026-12-28T00:00:00Z','2026-12-28T00:00:00Z');
    `);
    const jpeg = new Uint8Array(4096); jpeg[0] = 0xff; jpeg[1] = 0xd8; jpeg[2] = 0xff;
    const thumb = new Uint8Array(1024); thumb[0] = 0xff; thumb[1] = 0xd8; thumb[2] = 0xff;
    const photoForm = () => {
      const form = new FormData();
      form.set("image", new File([jpeg], "cover.jpg", { type: "image/jpeg" }));
      form.set("image_thumb", new File([thumb], "cover-640.jpg", { type: "image/jpeg" }));
      form.set("image_provenance", "عکس اختصاصی فصل سوم");
      return form;
    };
    // خبرنگار نامرتبط: سرور رد می‌کند و چیزی ذخیره نمی‌شود
    const denied = await worker.fetch(new Request("https://faslesevom.ir/api/articles/blocked-1/image", {
      method: "POST",
      headers: { authorization: "Bearer " + await tokenFor(env, "reporter-1") },
      body: photoForm(),
    }), env, ctx);
    assert.equal(denied.status, 403, await denied.clone().text());
    assert.equal(db.prepare("SELECT image_url FROM articles WHERE id='blocked-1'").get().image_url, null);

    // دبیر همان دپارتمان: عکس جلد قفل، منشأ، نسخه سبک و رفع توقف
    const upload = await worker.fetch(new Request("https://faslesevom.ir/api/articles/blocked-1/image", {
      method: "POST",
      headers: { authorization: "Bearer " + await tokenFor(env, "dept-1") },
      body: photoForm(),
    }), env, ctx);
    assert.equal(upload.status, 200, await upload.clone().text());
    const body = await upload.json();
    assert.equal(body.manual_locked, true);
    assert.equal(body.workflow_resumed, true);
    assert.match(body.thumb_url, /-640\.jpg$/);
    const article = db.prepare("SELECT status,image_url,image_credit,image_manual FROM articles WHERE id='blocked-1'").get();
    assert.equal(article.status, "editing");
    assert.equal(article.image_manual, 1);
    assert.equal(article.image_credit, "عکس اختصاصی فصل سوم");
    const workflow = db.prepare("SELECT status,current_step,input_json FROM publication_workflows WHERE id='wf-1'").get();
    assert.equal(workflow.status, "in_progress");
    assert.equal(workflow.current_step, "راستی‌آزمایی ادعاها");
    assert.doesNotMatch(workflow.input_json, /IMAGE_NOT_VALID/);
    const thumbRow = db.prepare("SELECT storage_key FROM article_images WHERE storage_key LIKE '%-640.jpg'").get();
    assert.ok(thumbRow, "640 thumb stored");
    const auditRow = db.prepare("SELECT details_json FROM audit_logs WHERE entity_id='blocked-1' AND action='article_image_uploaded'").get();
    assert.ok(auditRow, "photo upload audited");
    const details = JSON.parse(auditRow.details_json);
    assert.equal(details.provenance, "عکس اختصاصی فصل سوم");
    assert.equal(details.workflow_resumed, true);
    // نسخه سبک از همان نشانی سرو می‌شود
    const served = await worker.fetch(new Request(body.thumb_url), env, ctx);
    assert.equal(served.status, 200);
    await Promise.all(waits);
  } finally {
    db.close();
  }
});

test("document attachment: type/size Persian errors, stored, audited, unauthorised blocked", async () => {
  const { db, env } = makeEnv();
  const ctx = { waitUntil() {} };
  try {
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سامانه','admin@example.com','x','active'),
        ('reporter-1','خبرنگار دیگر','rep@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin'),('reporter-1','role-reporter');
    `);
    db.prepare("INSERT INTO articles (id,desk_id,title,slug,lead,body,status,created_at,updated_at) VALUES ('doc-1','desk-rights','خبر سنددار','doc-one','لید',?,'editing','2026-12-28T00:00:00Z','2026-12-28T00:00:00Z')").run(BODY);
    const post = async (sub, file) => {
      const form = new FormData();
      form.set("file", file);
      return worker.fetch(new Request("https://faslesevom.ir/api/articles/doc-1/attachments", {
        method: "POST",
        headers: { authorization: "Bearer " + await tokenFor(env, sub) },
        body: form,
      }), env, ctx);
    };
    const pdf = new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "بخشنامه.pdf", { type: "application/pdf" });
    assert.equal((await post("reporter-1", pdf)).status, 403);
    const bad = await post("admin-1", new File(["x"], "برنامه.exe", { type: "application/x-msdownload" }));
    assert.equal(bad.status, 415);
    assert.match((await bad.json()).error, /فقط سندهای PDF/);
    const ok = await post("admin-1", pdf);
    assert.equal(ok.status, 201, await ok.clone().text());
    assert.match((await ok.json()).message, /منابع و مستندات/);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM article_attachments WHERE article_id='doc-1'").get().n, 1);
    assert.ok(db.prepare("SELECT id FROM audit_logs WHERE entity_id='doc-1' AND action='article_attachment_uploaded'").get());
    assert.match(index, /سقف ۲۵ مگابایت/);
  } finally {
    db.close();
  }
});

test("video attachment reuses chunked resumable upload with role check and audit", () => {
  assert.match(panel, /uploadVideo\("\/api\/articles\/"\+encodeURIComponent\(articleId\)\+"\/video"/);
  assert.match(index, /article_video_uploaded/);
  assert.match(index, /اجازه بارگذاری ویدیو برای این مطلب را ندارید/);
});
