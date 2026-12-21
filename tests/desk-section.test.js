import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("homepage desk section is called «بخش‌های خبری» not «میزهای خبری»", () => {
  assert.match(home, /بخش‌های خبری فصل سوم/);
  assert.doesNotMatch(home, /میزهای خبری/);
  assert.match(home, /بخش‌های خبری در دسترس نیستند/);
});

test("desk cards show the published-article count, not the row number", () => {
  assert.match(home, /\(SELECT COUNT\(\*\) FROM articles a WHERE a\.desk_id=d\.id AND a\.status='published' AND COALESCE\(a\.content_type,'news'\)='news'\) AS article_count/);
  assert.match(home, /faNum\(d\.article_count\)/);
  assert.doesNotMatch(home, /desk-no[^<]*faNum\(String\(i \+ 1\)\.padStart/);
});

test("desk archive and article pages use «بخش» not «میز»", () => {
  assert.match(home, /data-desk-title=/);
  assert.match(home, /بخش خبری موردنظر پیدا نشد/);
  assert.match(home, /مطالب و گزارش‌های بخش /);
  assert.match(home, /هنوز مطلبی در این بخش منتشر نشده است/);
  assert.doesNotMatch(home, /بازگشت به میز |میز خبری موردنظر|مطالب و گزارش‌های میز |این میز منتشر نشده/);
});

test("panel desks tab is called «بخش‌های خبری»", () => {
  assert.match(panel, /"بخش‌های خبری"/);
  assert.doesNotMatch(panel, /"میزهای خبری"/);
});

test("migration 0047 deletes only the four published multimedia scenario articles", () => {
  const migration = readFileSync(new URL("../migrations/0047_delete_multimedia_scenarios.sql", import.meta.url), "utf8");
  for (const id of ["restored-multimedia-04", "restored-multimedia-05", "restored-multimedia-07", "restored-multimedia-10"]) {
    assert.match(migration, new RegExp(id));
  }
  assert.match(migration, /DELETE FROM articles/);
  assert.match(migration, /status = 'published'/);
  assert.doesNotMatch(migration, /restored-multimedia-0[123689]/);
  assert.match(migration, /article_deleted/);
});
