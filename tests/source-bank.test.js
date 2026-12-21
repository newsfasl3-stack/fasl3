import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { syncSourceBank, sourceDomain, homepageUrl, sourceCategory, SOURCE_CATEGORIES } from "../src/source-bank.js";

function envWith(rows, radarRows = []) {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0090_source_bank_homepage_only.sql", import.meta.url), "utf8"));
  db.exec(readFileSync(new URL("../migrations/0092_source_bank_categories.sql", import.meta.url), "utf8"));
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
  assert.ok(first.total >= 4);
  const rows = db.prepare("SELECT name,domain,homepage_url FROM source_bank WHERE domain IN ('example.com','isna.ir','mizanonline.ir','noyabpress.ir') ORDER BY domain").all();
  assert.deepEqual(rows.map((r) => r.homepage_url),
    ["https://example.com/", "https://isna.ir/", "https://mizanonline.ir/", "https://noyabpress.ir/"]);
  assert.equal(rows.find((r) => r.domain === "noyabpress.ir").name, "نویاب‌پرس");
  assert.equal(rows.find((r) => r.domain === "isna.ir").name, "خبرگزاری ایسنا");
  // همگام‌سازی روزانه تکراری نمی‌سازد و منبع تازه را اضافه می‌کند.
  db.prepare("INSERT INTO sources VALUES ('x','خبرگزاری مهر','media','https://www.mehrnews.com/news/1')").run();
  const second = await syncSourceBank(env);
  assert.ok(second.total >= 5);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM source_bank WHERE domain='noyabpress.ir'").get().c, 1);
});

test("categories cover legal newsroom and known domains map correctly", () => {
  assert.deepEqual(SOURCE_CATEGORIES.map((c) => c.label),
    ["رسمی و مقررات","قوه قضاییه و دادگستری","وکالت و داوری","دولت و مجلس","خبرگزاری‌ها","اقتصادی و مالی","بین‌المللی","استانی","سایر"]);
  assert.equal(sourceCategory("rrk.ir", "روزنامه رسمی", "official"), "official_regulations");
  assert.equal(sourceCategory("mizanonline.ir", "خبرگزاری میزان", "media"), "judiciary");
  assert.equal(sourceCategory("vokalapress.ir", "وکلاپرس", "media"), "advocacy");
  assert.equal(sourceCategory("ibanet.org", "کانون وکلای بین‌المللی", "media"), "advocacy");
  assert.equal(sourceCategory("dolat.ir", "پایگاه اطلاع‌رسانی دولت", "official"), "government_parliament");
  assert.equal(sourceCategory("isna.ir", "خبرگزاری ایسنا", "media"), "agencies");
  assert.equal(sourceCategory("tax.gov.ir", "سازمان امور مالیاتی", "official"), "economic");
  assert.equal(sourceCategory("reuters.com", "خبرگزاری رویترز", "media"), "international");
  assert.equal(sourceCategory("example.ir", "دادگستری استان فارس", "official"), "judiciary");
  assert.equal(sourceCategory("example.ir", "پایگاه خبری استان گیلان", "media"), "provincial");
  assert.equal(sourceCategory("unknown.example", "نام نامشخص", "media"), "other");
});

test("sync assigns categories, google-news feed resolves real domain, manual category preserved", async () => {
  const { env, db } = envWith([
    ["روزنامه رسمی", "official", "https://rrk.ir/ords/r/rrk/front"],
    ["خبرگزاری ایسنا", "media", "https://www.isna.ir/news/1"],
  ], [["سامانه ملی قوانین و مقررات", "https://news.google.com/rss/search?q=site%3Aqavanin.ir&hl=fa"]]);
  await syncSourceBank(env);
  const rows = db.prepare("SELECT domain,category FROM source_bank WHERE domain IN ('isna.ir','qavanin.ir','rrk.ir') ORDER BY domain").all();
  assert.deepEqual(rows.map((r) => [r.domain, r.category]),
    [["isna.ir","agencies"],["qavanin.ir","official_regulations"],["rrk.ir","official_regulations"]]);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM source_bank WHERE domain='news.google.com'").get().c, 0);
  // دسته دستی دبیر با همگام‌سازی روزانه بازنویسی نمی‌شود.
  db.prepare("UPDATE source_bank SET category='other',category_manual=1 WHERE domain='isna.ir'").run();
  await syncSourceBank(env);
  assert.equal(db.prepare("SELECT category FROM source_bank WHERE domain='isna.ir'").get().category, "other");
  const counts = db.prepare("SELECT category,COUNT(*) c FROM source_bank WHERE domain IN ('isna.ir','qavanin.ir','rrk.ir') GROUP BY category ORDER BY category").all();
  assert.deepEqual(counts.map((r) => [r.category, r.c]), [["official_regulations",2],["other",1]]);
});
