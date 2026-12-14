import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { syncSourceBank, sourceDomain, homepageUrl } from "../src/source-bank.js";

function envWith(rows, radarRows = []) {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0090_source_bank_homepage_only.sql", import.meta.url), "utf8"));
  db.exec("CREATE TABLE sources (id TEXT,title TEXT,source_type TEXT,url TEXT); CREATE TABLE radar_sources (id TEXT,title TEXT,feed_url TEXT);");
  rows.forEach((r, i) => db.prepare("INSERT INTO sources VALUES (?,?,?,?)").run(String(i), r[0], r[1], r[2]));
  radarRows.forEach((r, i) => db.prepare("INSERT INTO radar_sources VALUES (?,?,?)").run(String(i), r[0], r[1]));
  const wrap = (sql) => ({
    bind: (...args) => ({
      all: async () => ({ results: db.prepare(sql).all(...args) }),
      first: async () => db.prepare(sql).get(...args) || null,
      run: async () => ({ meta: { changes: db.prepare(sql).run(...args).changes } }),
    }),
    all: async () => ({ results: db.prepare(sql).all() }),
    first: async () => db.prepare(sql).get() || null,
  });
  return { env: { DB: { prepare: wrap } }, db };
}

test("homepage normalization strips path and www", () => {
  assert.equal(sourceDomain("https://www.noyabpress.ir/72219/abc/"), "noyabpress.ir");
  assert.equal(homepageUrl("https://noyabpress.ir/72219/abc/"), "https://noyabpress.ir/");
  assert.equal(homepageUrl("not a url"), null);
});

test("bank keeps one homepage row per domain, article links excluded", async () => {
  const { env, db } = envWith([
    ["بسته حمایتی هتل‌سازی تهران", "media", "https://noyabpress.ir/72219/%d8%aa%d8%ae/"],
    ["خبر دیگری از همان منبع", "media", "https://www.noyabpress.ir/73000/xyz/"],
    ["خبرگزاری ایسنا", "media", "https://www.isna.ir/news/1405/1"],
    ["منبع پیوندخورده", "other", "https://example.com/deep/article"],
  ], [["خبرگزاری میزان", "https://www.mizanonline.ir/rss"]]);
  const first = await syncSourceBank(env);
  assert.equal(first.total, 4);
  const rows = db.prepare("SELECT name,domain,homepage_url FROM source_bank ORDER BY domain").all();
  assert.deepEqual(rows.map((r) => r.homepage_url),
    ["https://example.com/", "https://isna.ir/", "https://mizanonline.ir/", "https://noyabpress.ir/"]);
  assert.equal(rows.find((r) => r.domain === "noyabpress.ir").name, "نویاب‌پرس");
  assert.equal(rows.find((r) => r.domain === "isna.ir").name, "خبرگزاری ایسنا");
  // همگام‌سازی روزانه تکراری نمی‌سازد و منبع تازه را اضافه می‌کند.
  db.prepare("INSERT INTO sources VALUES ('x','خبرگزاری مهر','media','https://www.mehrnews.com/news/1')").run();
  const second = await syncSourceBank(env);
  assert.equal(second.total, 5);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM source_bank WHERE domain='noyabpress.ir'").get().c, 1);
});
