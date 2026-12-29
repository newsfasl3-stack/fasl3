import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// ممیزی ۸ دی ۱۴۰۵ («سایت خیلی بهم ریخته»): هر ۲۱ عکس /media/...-640.jpg
// روی صفحه اصلی و صفحه بخش زنده ۴۰۴ می‌داد، درحالی‌که اصل عکس ۲۰۰ بود.
// کارت‌ها نسخه سبکِ ساخته‌نشده را می‌خواهند؛ سرور باید اصل را برگرداند،
// چه ردیف نسخه سبک اصلاً نباشد و چه ردیفش خالی/بدون تکه مانده باشد.

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch { /* مهاجرت داده‌ای */ }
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

const ctx = { waitUntil() {} };
const webp = () => {
  const b = new Uint8Array(2048);
  b.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  b.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  return b;
};

function seedOriginal(db, articleId, key) {
  db.prepare("INSERT INTO articles (id,desk_id,title,slug,lead,body,status,created_at,updated_at) VALUES (?,'desk-rights','خبر','slug-','لید','متن','published','2026-12-28T00:00:00Z','2026-12-28T00:00:00Z')")
    .run(articleId);
  // اصل chunked: image_data خالی، داده در تکه‌ها (مثل رکوردهای زنده)
  db.prepare("INSERT INTO article_images (storage_key,article_id,mime_type,image_data,byte_size,created_at) VALUES (?,?,?,CAST('' AS BLOB),2048,'2026-12-28T00:00:00Z')")
    .run(key, articleId, "image/webp");
  db.prepare("INSERT INTO article_image_chunks (storage_key,chunk_index,image_data) VALUES (?,0,?)")
    .run(key, webp());
}

test("missing 640 thumb falls back to chunked webp original", async () => {
  const { db, env } = makeEnv();
  try {
    seedOriginal(db, "a-missing", "articles/a-missing/cover-1.webp");
    const res = await worker.fetch(
      new Request("https://faslesevom.ir/media/articles/a-missing/cover-1-640.jpg"), env, ctx);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "image/webp");
    assert.equal((await res.arrayBuffer()).byteLength, 2048);
  } finally { db.close(); }
});

test("empty 640 thumb row still falls back to original", async () => {
  const { db, env } = makeEnv();
  try {
    seedOriginal(db, "a-empty", "articles/a-empty/cover-2.jpg");
    // ردیف نسخه سبک هست ولی هیچ تکه‌ای ندارد
    db.prepare("INSERT INTO article_images (storage_key,article_id,mime_type,image_data,byte_size,created_at) VALUES ('articles/a-empty/cover-2-640.jpg','a-empty','image/jpeg',CAST('' AS BLOB),1024,'2026-12-28T00:00:00Z')")
      .run();
    const res = await worker.fetch(
      new Request("https://faslesevom.ir/media/articles/a-empty/cover-2-640.jpg"), env, ctx);
    assert.equal(res.status, 200);
    assert.equal((await res.arrayBuffer()).byteLength, 2048);
  } finally { db.close(); }
});

test("truly missing image is 404 and not cacheable", async () => {
  const { db, env } = makeEnv();
  try {
    const res = await worker.fetch(
      new Request("https://faslesevom.ir/media/articles/nope/none-640.jpg"), env, ctx);
    assert.equal(res.status, 404);
    assert.match(res.headers.get("cache-control") || "", /no-store/);
  } finally { db.close(); }
});
