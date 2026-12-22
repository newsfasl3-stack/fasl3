import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// دستور شهرام (۲۳ آذر ۱۴۰۵): «امکان ویرایش خبر و تغییر عکس را حتی بعد
// از انتشار نیز بگذارید». خبر منتشرشده در تمام مدت ویرایش منتشرشده
// می‌ماند؛ نشانی و تاریخ انتشار نخست ثابت است و ذخیره بدون صف تأیید
// دوباره روی سایت اعمال می‌شود.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("published card and detail offer edit + change photo; editor saves live", () => {
  assert.ok(panel.includes('class:"btn ghost published-edit-action"'));
  assert.ok(panel.includes('class:"btn ghost published-image-action"'));
  assert.ok(panel.includes('"تغییر عکس"'));
  assert.ok(panel.includes("ذخیره ویرایش خبر منتشرشده"));
  assert.ok(panel.includes("به صف تأیید دوباره نمی‌رود"));
  assert.ok(panel.includes("ویرایش خبر منتشرشده ذخیره و روی سایت اعمال شد."));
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
        // D1 مقدار ArrayBuffer را برای BLOB می‌پذیرد، اما node:sqlite در
        // Node 22 (CI) فقط Uint8Array را می‌بندد؛ تبدیل در پوشش تست است.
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

test("published article edits live: slug/date/status fixed, audit, permissions, photo change", async () => {
  const { db, env } = makeEnv();
  try {
    const publishedAt = "2026-12-10T08:00:00.000Z";
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سایت','admin@example.com','x','active'),
        ('dept-1','دبیر حقوق شهروندی','dept@example.com','x','active'),
        ('outsider-1','کاربر دیگر','out@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin'),('dept-1','role-dept-citizenship-editor');
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
        VALUES ('m1','org-dept-citizenship','dept-1','role-dept-citizenship-editor');
    `);
    db.prepare("INSERT INTO articles (id,desk_id,title,slug,lead,body,seo_title,meta_description,image_url,status,published_at,created_at,updated_at) VALUES ('pub-1','desk-rights','اظهارنامه رسمی، گام پیش از طرح دعوا','formal-notice','لید نخست',?,'سئو نخست','متا نخست','https://faslesevom.ir/media/articles/pub-1/old.jpg','published',?,?,?)").run(BODY, publishedAt, publishedAt, publishedAt);
    const call = async (sub, path, method, body) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, sub), "content-type": "application/json" },
        body: JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    // مدیر: ویرایش تیتر/لید/متن/سئو بدون explicit_publish؛ تلاش تغییر
    // نشانی نادیده گرفته می‌شود و خبر منتشرشده می‌ماند.
    const edit = await call("admin-1", "/api/articles/pub-1", "PATCH", {
      title: "اظهارنامه رسمی؛ گام نخست پیش از طرح دعوا",
      slug: "changed-slug",
      lead: "لید تازه",
      body: BODY + "\n\nبند تازه پس از انتشار.",
      seo_title: "سئو تازه",
      meta_description: "متا تازه",
      desk_id: "desk-rights",
      change_note: "ویرایش پس از انتشار"
    });
    assert.equal(edit.status, 200, await edit.clone().text());
    const editBody = await edit.json();
    assert.equal(editBody.published_edit, true);
    assert.equal(editBody.article.slug, "formal-notice");
    assert.ok(editBody.changed_fields.includes("title"));
    const row = db.prepare("SELECT * FROM articles WHERE id='pub-1'").get();
    assert.equal(row.status, "published");
    assert.equal(row.slug, "formal-notice");
    assert.equal(row.published_at, publishedAt);
    assert.equal(row.title, "اظهارنامه رسمی؛ گام نخست پیش از طرح دعوا");
    assert.ok(row.updated_at > publishedAt);
    const auditRow = db.prepare("SELECT action,details_json FROM audit_logs WHERE entity_id='pub-1' AND action='article_published_edited'").get();
    assert.ok(auditRow, "published edit audited");
    assert.ok(JSON.parse(auditRow.details_json).changed_fields.includes("body"));

    // صفحه عمومی همان نشانی، تیتر تازه را نشان می‌دهد.
    const page = await worker.fetch(new Request("https://faslesevom.ir/news/formal-notice"), env, { waitUntil() {} });
    assert.equal(page.status, 200);
    assert.match(await page.text(), /گام نخست پیش از طرح دعوا/);

    // دبیر همان دپارتمان می‌تواند ویرایش کند؛ کاربر بیرونی نمی‌تواند.
    const deptEdit = await call("dept-1", "/api/articles/pub-1", "PATCH", { lead: "لید دبیر دپارتمان" });
    assert.equal(deptEdit.status, 200, await deptEdit.clone().text());
    const denied = await call("outsider-1", "/api/articles/pub-1", "PATCH", { lead: "لید غیرمجاز" });
    assert.equal(denied.status, 403);
    assert.equal(db.prepare("SELECT lead FROM articles WHERE id='pub-1'").get().lead, "لید دبیر دپارتمان");

    // تغییر عکس پس از انتشار با بارگذاری دستی دبیر همان دپارتمان.
    const jpeg = new Uint8Array(2048); jpeg[0] = 0xff; jpeg[1] = 0xd8; jpeg[2] = 0xff;
    const form = new FormData();
    form.set("image", new File([jpeg], "notice.jpg", { type: "image/jpeg" }));
    const upload = await worker.fetch(new Request("https://faslesevom.ir/api/articles/pub-1/image", {
      method: "POST",
      headers: { authorization: "Bearer " + await tokenFor(env, "dept-1") },
      body: form
    }), env, { waitUntil() {} });
    assert.equal(upload.status, 200, await upload.clone().text());
    const uploadBody = await upload.json();
    assert.equal(uploadBody.published, true);
    assert.match(uploadBody.image_url, /\/media\/articles\/pub-1\//);
    assert.equal(db.prepare("SELECT image_url FROM articles WHERE id='pub-1'").get().image_url, uploadBody.image_url);
    assert.ok(db.prepare("SELECT id FROM audit_logs WHERE entity_id='pub-1' AND action='article_published_image_changed'").get());
    // وضعیت و تاریخ انتشار پس از تغییر عکس هم ثابت است.
    const after = db.prepare("SELECT status,published_at,slug FROM articles WHERE id='pub-1'").get();
    assert.deepEqual({ ...after }, { status: "published", published_at: publishedAt, slug: "formal-notice" });
  } finally {
    db.close();
  }
});

// رگرسیون اسکرین‌شات شهرام (۲۳ آذر ۱۴۰۵): جلد خبر مسدودسازی حساب با
// نشانی نسبی ‎/cover-….jpg‎ ذخیره شده بود و ذخیره ویرایش با خطای
// «نشانی تصویر باید HTTPS باشد» رد می‌شد، هرچند عکس دستی انتخاب شده بود.
test("published edit with relative own cover saves and manual JPEG upload succeeds", async () => {
  const { db, env } = makeEnv();
  try {
    const publishedAt = "2026-12-14T12:30:00.000Z";
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سایت','admin@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');
    `);
    db.prepare("INSERT INTO articles (id,desk_id,title,slug,lead,body,seo_title,meta_description,image_url,status,published_at,created_at,updated_at) VALUES ('pub-2','desk-rights','مسدودسازی حساب بانکی بدون تذکر قبلی ممنوع شد','bank-account-blocking-test','لید خبر',?,'سئو','متا','/cover-bank-account-warning.jpg','published',?,?,?)").run(BODY, publishedAt, publishedAt, publishedAt);
    const token = await tokenFor(env, "admin-1");
    // همان بار پنل: ذخیره ویرایش بدون image_url، پیش از بارگذاری عکس.
    const save = await worker.fetch(new Request("https://faslesevom.ir/api/articles/pub-2", {
      method: "PATCH",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ title: "مسدودسازی حساب بانکی بدون تذکر قبلی ممنوع شد", lead: "لید خبر", body: BODY, seo_title: "سئو", meta_description: "متا", desk_id: "desk-rights" })
    }), env, { waitUntil() {} });
    assert.equal(save.status, 200, await save.clone().text());
    assert.equal(db.prepare("SELECT image_url FROM articles WHERE id='pub-2'").get().image_url,
      "https://faslesevom.ir/cover-bank-account-warning.jpg");
    // بارگذاری عکس دستی JPEG و ذخیره دوباره هر دو موفق‌اند.
    const jpeg = new Uint8Array(2048); jpeg[0] = 0xff; jpeg[1] = 0xd8; jpeg[2] = 0xff;
    const form = new FormData();
    form.set("image", new File([jpeg], "IMG_2624.jpeg", { type: "image/jpeg" }));
    const upload = await worker.fetch(new Request("https://faslesevom.ir/api/articles/pub-2/image", {
      method: "POST", headers: { authorization: "Bearer " + token }, body: form
    }), env, { waitUntil() {} });
    assert.equal(upload.status, 200, await upload.clone().text());
    const uploadBody = await upload.json();
    assert.match(uploadBody.image_url, /^https:\/\/faslesevom\.ir\/media\/articles\/pub-2\//);
    const save2 = await worker.fetch(new Request("https://faslesevom.ir/api/articles/pub-2", {
      method: "PATCH",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ lead: "لید پس از تغییر عکس" })
    }), env, { waitUntil() {} });
    assert.equal(save2.status, 200, await save2.clone().text());
    assert.equal(db.prepare("SELECT image_url FROM articles WHERE id='pub-2'").get().image_url, uploadBody.image_url);
  } finally {
    db.close();
  }
});

// رگرسیون اسکرین‌شات شهرام (۲۵ آذر ۱۴۰۵): سوژه دستی بدون منبع، عکس PNG
// دستی بزرگ‌تر از ۱ مگابایت؛ ذخیره با «خطای داخلی سامانه» رد می‌شد چون
// byte_size جدول عکس سقف ۱ مگابایت داشت ولی بارگذاری تا ۴ مگابایت مجاز بود.
test("zero-source manual article saves and large manual PNG uploads chunked and serves intact", async () => {
  const { db, env } = makeEnv();
  try {
    const now = "2026-12-16T11:00:00.000Z";
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سایت','admin@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');
      INSERT INTO story_ideas (id,title,summary,desk_id,status,created_by,created_at,updated_at)
        VALUES ('idea-1','آزادی اراده در قراردادهای وکالت','لید دبیر درباره حدود آزادی اراده','desk-rights','approved','admin-1','${now}','${now}');
    `);
    db.prepare("INSERT INTO articles (id,desk_id,story_idea_id,title,slug,lead,body,status,created_at,updated_at) VALUES ('manual-1','desk-rights','idea-1','آزادی اراده در قراردادهای وکالت','manual-wakalat','لید خبر',?,'editing',?,?)").run(BODY, now, now);
    const token = await tokenFor(env, "admin-1");
    const save = await worker.fetch(new Request("https://faslesevom.ir/api/articles/manual-1", {
      method: "PATCH",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ title: "آزادی اراده در قراردادهای وکالت", lead: "لید ویرایش‌شده", body: BODY, desk_id: "desk-rights" })
    }), env, { waitUntil() {} });
    assert.equal(save.status, 200, await save.clone().text());

    const png = new Uint8Array(2_500_000);
    png.set([0x89, 0x50, 0x4e, 0x47]);
    for (let i = 4; i < png.length; i++) png[i] = i % 251;
    const form = new FormData();
    form.set("image", new File([png], "57B8E8A5-098-63BE5306.png", { type: "image/png" }));
    const upload = await worker.fetch(new Request("https://faslesevom.ir/api/articles/manual-1/image", {
      method: "POST", headers: { authorization: "Bearer " + token }, body: form
    }), env, { waitUntil() {} });
    assert.equal(upload.status, 200, await upload.clone().text());
    const uploadBody = await upload.json();
    assert.match(uploadBody.image_url, /\.png$/);
    const row = db.prepare("SELECT image_url,image_manual FROM articles WHERE id='manual-1'").get();
    assert.equal(row.image_url, uploadBody.image_url);
    assert.equal(row.image_manual, 1);
    const chunks = db.prepare("SELECT COUNT(*) n, MAX(LENGTH(image_data)) biggest FROM article_image_chunks").get();
    assert.ok(chunks.n >= 5);
    assert.ok(chunks.biggest <= 512 * 1024);
    const media = await worker.fetch(new Request(uploadBody.image_url), env, { waitUntil() {} });
    assert.equal(media.status, 200);
    const served = new Uint8Array(await media.arrayBuffer());
    assert.equal(served.length, png.length);
    assert.deepEqual(served.slice(0, 8), png.slice(0, 8));
    assert.deepEqual(served.slice(-8), png.slice(-8));
  } finally {
    db.close();
  }
});
