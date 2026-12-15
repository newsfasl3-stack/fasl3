import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { attachGenericBrandedImage, attachRelevantImageWithResult, isEditorManualCover, selectImageTargets } from "../src/images.js";

const migration = readFileSync(new URL("../migrations/0102_protect_manual_photos.sql", import.meta.url), "utf8");

function d1(db) {
  return {
    prepare(sql) {
      return { bind(...args) {
        return {
          async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
          async first() { return db.prepare(sql).get(...args) || null; },
          async all() { return { results: db.prepare(sql).all(...args) }; },
          _sql: sql, _args: args,
        };
      } };
    },
    async batch(stmts) { return stmts.map((s) => { const r = db.prepare(s._sql).run(...s._args); return { meta: { changes: Number(r.changes) } }; }); },
  };
}

function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE articles (id TEXT PRIMARY KEY,title TEXT,slug TEXT,lead TEXT,body TEXT,status TEXT,seo_title TEXT,meta_description TEXT,image_url TEXT,image_alt TEXT,image_credit TEXT,image_license TEXT,image_source_url TEXT,updated_at TEXT);
  CREATE TABLE article_images (storage_key TEXT PRIMARY KEY,article_id TEXT,mime_type TEXT,image_data BLOB,byte_size INTEGER,created_at TEXT,created_by TEXT);
  CREATE TABLE article_versions (id TEXT,article_id TEXT,version_number INTEGER,snapshot_json TEXT,changed_by TEXT,change_note TEXT);
  CREATE TABLE audit_logs (id TEXT,actor_user_id TEXT,action TEXT,entity_type TEXT,entity_id TEXT,details_json TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);`);
  return db;
}

test("migration restores surviving manual photo over kalabarg sweep cover and flags it", () => {
  const db = setup();
  db.prepare("INSERT INTO articles VALUES ('a1','کالابرگ','draft-765787b6-7a7f-4de1-86df-ae5d8b8076bb','لید','متن','published',NULL,NULL,'https://faslesevom.ir/cover-kalabarg-market.jpg','بازار','Wikimedia Commons','CC BY-SA 2.0','https://commons.wikimedia.org/x','2026-12-15')").run();
  db.prepare("INSERT INTO article_images VALUES ('articles/a1/manual.jpg','a1','image/jpeg',X'FFD8FF',3,'2026-12-15','user-1')").run();
  db.exec(migration);
  const row = db.prepare("SELECT image_url,image_manual,image_license FROM articles WHERE id='a1'").get();
  assert.equal(row.image_url, "https://faslesevom.ir/media/articles/a1/manual.jpg");
  assert.equal(row.image_manual, 1);
  assert.match(row.image_license, /عکس پیوست‌شده توسط دبیر/);
});

test("race: automatic generic attach after manual upload cannot overwrite or delete manual media", async () => {
  const db = setup();
  db.exec(migration);
  // Stale snapshot seen by automatic production before editor upload.
  const stale = { id: "a2", title: "خبر", slug: "s", lead: "لید", body: "متن", status: "editing", seo_title: null, meta_description: null, image_url: null, image_alt: null, image_credit: null, image_license: null, image_source_url: null, image_manual: 0 };
  db.prepare("INSERT INTO articles (id,title,slug,lead,body,status,image_url,image_license,image_source_url,image_manual) VALUES ('a2','خبر','s','لید','متن','editing','https://faslesevom.ir/media/articles/a2/manual.jpg','عکس پیوست‌شده توسط دبیر','https://faslesevom.ir/media/articles/a2/manual.jpg',1)").run();
  db.prepare("INSERT INTO article_images VALUES ('articles/a2/manual.jpg','a2','image/jpeg',X'FFD8FF',3,'2026-12-15','user-1')").run();
  await assert.rejects(() => attachGenericBrandedImage({ DB: d1(db) }, stale), /محافظت‌شده/);
  const row = db.prepare("SELECT image_url,image_manual FROM articles WHERE id='a2'").get();
  assert.equal(row.image_url, "https://faslesevom.ir/media/articles/a2/manual.jpg");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM article_images WHERE article_id='a2' AND created_by IS NOT NULL").get().n, 1);
});

test("manual flag: rescue targets exclude it and attach chain returns it unchanged", async () => {
  const manual = { id: "a3", title: "خبر", lead: "لید", body: "متن", status: "published", image_url: "https://faslesevom.ir/og-image.jpg", image_source_url: "https://faslesevom.ir/og-image.jpg", image_license: null, image_credit: null, image_manual: 1 };
  assert.equal(isEditorManualCover(manual), true);
  assert.deepEqual(selectImageTargets([manual], {}), []);
  const result = await attachRelevantImageWithResult({ DB: d1(setup()) }, manual, ["court"], "");
  assert.equal(result.ok, true);
  assert.equal(result.image.fallbackKind, "editor_manual");
});
