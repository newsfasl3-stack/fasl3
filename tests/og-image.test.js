import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { renderArticle } from "../src/home.js";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");

function mockEnv(article) {
  return {
    DB: {
      prepare: (sql) => ({
        bind: (...args) => ({
          first: async () => {
            if (sql.includes("FROM articles a")) return article;
            if (sql.includes("view_count")) return { view_count: 5 };
            return null;
          },
          all: async () => ({ results: [] }),
          run: async () => ({}),
        }),
      }),
    },
  };
}

const baseArticle = {
  id: "test-1",
  desk_id: "rights",
  title: "خبر آزمایشی",
  slug: "test-article",
  lead: "لید آزمایشی",
  body: "<p>متن خبر آزمایشی</p>",
  image_url: "https://upload.wikimedia.org/wikipedia/commons/f/f4/Iran_parliament_3.jpg",
  image_alt: "مجلس",
  image_credit: "",
  image_license: "",
  image_source_url: "",
  published_at: "2026-12-09T11:27:00Z",
  desk_code: "economy",
  desk_title: "حقوق کسب‌وکار و اقتصاد",
};

test("صفحه خبر og:image را با عکس خود خبر می‌گذارد", async () => {
  const response = await renderArticle({ url: "https://faslesevom.ir/news/test-article", method: "GET" }, mockEnv(baseArticle), "test-article");
  assert.equal(response.status, 200);
  const html = await response.text();
  // og:image نسخه برنددار اشتراک‌گذاری است؛ جلد صفحه خبر تمیز می‌ماند.
  assert.match(html, /<meta property="og:image" content="https:\/\/faslesevom\.ir\/share\/test-article\.jpg\?v=[a-z0-9]+">/);
  assert.match(html, /<meta name="twitter:image" content="https:\/\/faslesevom\.ir\/share\/test-article\.jpg\?v=[a-z0-9]+">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="1200">/);
  assert.doesNotMatch(html, /(?:content|src)="https:\/\/(?:upload|thumb)\.wikimedia\.org/);
  assert.match(html, /<meta property="og:image:alt" content="خبر آزمایشی \| فصل سوم">/);
});

test("og:title و twitter:title تیتر جاری خبرند، نه seo_title مانده از تیتر قبلی", async () => {
  const stale = { ...baseArticle, seo_title: "تیتر قدیمی پیش از اصلاح" };
  const response = await renderArticle({ url: "https://faslesevom.ir/news/test-article", method: "GET" }, mockEnv(stale), "test-article");
  const html = await response.text();
  assert.match(html, /<meta property="og:title" content="خبر آزمایشی">/);
  assert.match(html, /<meta name="twitter:title" content="خبر آزمایشی">/);
  assert.doesNotMatch(html, /<meta property="og:title" content="تیتر قدیمی/);
});

test("صفحه خبر بدون عکس، og:image پیش‌فرض سایت را می‌گذارد", async () => {
  const noImage = { ...baseArticle, image_url: "" };
  const response = await renderArticle({ url: "https://faslesevom.ir/news/test-article", method: "GET" }, mockEnv(noImage), "test-article");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<meta property="og:image" content="https:\/\/faslesevom\.ir\/og-image\.jpg\?v=7">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="800">/);
});

test("تابع page همیشه og:image و og:site_name دارد", () => {
  assert.match(home, /og:image/);
  assert.match(home, /og:site_name/);
  assert.match(home, /twitter:image/);
  assert.match(home, /<strong>Third Chapter News Agency<\/strong>/);
  assert.doesNotMatch(home, /Chapter Three News Portal/);
});

test("تصویر پیش‌فرض og-image.jpg در public هست، JPEG است و زیر ۳۰۰ کیلوبایت است", () => {
  const path = new URL("../public/og-image.jpg", import.meta.url);
  assert.ok(existsSync(path), "public/og-image.jpg باید وجود داشته باشد");
  const buf = readFileSync(path);
  // JPEG starts with FFD8 and ends with FFD9
  assert.equal(buf[0], 0xff);
  assert.equal(buf[1], 0xd8);
  assert.equal(buf[buf.length - 2], 0xff);
  assert.equal(buf[buf.length - 1], 0xd9);
  assert.ok(buf.length < 300 * 1024, `og-image.jpg باید زیر ۳۰۰ کیلوبایت باشد (الان ${buf.length} بایت)`);
  // بوم بلندتر اشتراک لینک: ۱۲۰۰×۸۰۰ تا لوگو در برش تلگرام کامل دیده شود (از نشانگر SOF جی‌پگ خوانده می‌شود)
  let width = 0, height = 0;
  for (let i = 2; i < buf.length - 9; i++) {
    if (buf[i] !== 0xff) continue;
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      height = buf.readUInt16BE(i + 5);
      width = buf.readUInt16BE(i + 7);
      break;
    }
  }
  assert.equal(width, 1200);
  assert.equal(height, 800);
});
