import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const sql = readFileSync(new URL("../migrations/0168_publish_forged_official_titles_circular.sql", import.meta.url), "utf8");

test("خبر بخشنامه جعل عناوین رسمی با سند میزبانی‌شده و تحلیل ماده ۵۵۵ منتشر می‌شود", () => {
  assert.match(sql, /دادگستری استان‌ها مأمور برخورد قاطع با جاعلان عناوین رسمی شدند/);
  assert.doesNotMatch(sql.split("VALUES")[1].split("INSERT OR IGNORE INTO sources")[0], /خبرگزاری مهر|ایسنا|fasl3\.news/);
  assert.match(sql, /تصویر اصل بخشنامه در منابع و مستندات آمده است/);
  assert.match(sql, /ماده ۵۵۵ کتاب پنجم قانون مجازات اسلامی/);
  assert.match(sql, /حبس از شش ماه تا دو سال/);
  assert.match(sql, /https:\/\/faslesevom\.ir\/bakhshnameh-jal-anavin-rasmi\.jpg/);
  assert.ok(existsSync(new URL("../public/bakhshnameh-jal-anavin-rasmi.jpg", import.meta.url)));
  assert.ok(existsSync(new URL("../public/cover-forged-official-titles-circular.jpg", import.meta.url)));
});
