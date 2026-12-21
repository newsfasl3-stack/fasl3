import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderPopular } from "../src/home.js";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

test("گزینه «آخرین خبرها» در ناوبری پایین به «پربازدیدها» با پیوند /popular تبدیل شد", () => {
  assert.match(home, /<a href="\/popular">/);
  assert.match(home, /<small>پربازدیدها<\/small>/);
  assert.doesNotMatch(home, /<small>آخرین خبرها<\/small>/);
});

test("مسیر /popular در ورکر ثبت شده است", () => {
  assert.match(worker, /renderPopular/);
  assert.match(worker, /pathname === "\/popular"/);
});

test("صفحه پربازدیدها خبرها را بر اساس بازدید مرتب می‌کند", async () => {
  const rows = [
    { title: "کم‌بازدید", slug: "low", lead: "", body: "", image_url: "", image_alt: "", published_at: "2026-12-09T10:00:00Z", importance_score: 50, desk_title: "حقوق شهروندی", view_count: 3 },
    { title: "پربازدید", slug: "high", lead: "", body: "", image_url: "", image_alt: "", published_at: "2026-12-09T09:00:00Z", importance_score: 50, desk_title: "حقوق شهروندی", view_count: 120 },
  ];
  const env = {
    DB: {
      prepare: () => ({
        all: async () => ({ results: [...rows].sort((a, b) => b.view_count - a.view_count) }),
      }),
    },
  };
  const response = await renderPopular({ url: "https://faslesevom.ir/popular" }, env);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /پربازدیدها/);
  assert.ok(html.indexOf("پربازدید") < html.indexOf("کم‌بازدید"), "پربازدیدترین خبر باید اول بیاید");
  assert.match(html, /۱۲۰ بازدید/);
});

test("صفحه پربازدیدها وقتی بازدیدی ثبت نشده پیام مناسب نشان می‌دهد", async () => {
  const env = { DB: { prepare: () => ({ all: async () => ({ results: [] }) }) } };
  const html = await renderPopular({ url: "https://faslesevom.ir/popular" }, env).then(r => r.text());
  assert.match(html, /با ثبت بازدید خبرها، این بخش فعال می‌شود/);
});

test("پربازدیدترین‌ها باکس با تیتر و عکس کوچک کنار آن است", async () => {
  const rows = [
    { title: "خبر پربازدید", slug: "hot", lead: "", body: "", image_url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Example.jpg/640px-Example.jpg", image_alt: "عکس خبر", published_at: "2026-12-09T10:00:00Z", importance_score: 50, desk_title: "حقوق شهروندی", view_count: 71 },
  ];
  const env = { DB: { prepare: () => ({ all: async () => ({ results: rows }) }) } };
  const html = await renderPopular({ url: "https://faslesevom.ir/popular" }, env).then(r => r.text());
  assert.match(html, /class="popular-item" href="\/news\/hot"/);
  assert.match(html, /class="popular-thumb" src="\/img\//);
  assert.match(html, /class="popular-body"/);
  assert.match(html, /۱ · حقوق شهروندی · ۷۱ بازدید/);
  // باکس کارت حفظ شده و عکس کوچک کنار تیتر است، نه عکس بزرگ بالای کارت
  assert.match(home, /\.popular-item\{display:flex;[^}]*border:1px solid/);
  assert.match(home, /\.popular-thumb\{[^}]*object-fit:cover/);
  assert.doesNotMatch(html, /class="story-image"/);
  // پرس‌وجوی پربازدید صفحه اصلی عکس را هم می‌خواند
  assert.match(home, /SELECT a\.title,a\.slug,a\.image_url,a\.image_alt,a\.published_at,a\.production_format,d\.title AS desk_title,v\.view_count FROM article_views/);
});

test("بخش پربازدیدترین صفحه اصلی ۱۶ خبر می‌آورد", () => {
  assert.match(home, /ORDER BY v\.view_count DESC,v\.last_viewed_at DESC LIMIT 16/);
});
