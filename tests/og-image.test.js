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
  assert.match(html, /<meta property="og:image" content="https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/f\/f4\/Iran_parliament_3\.jpg">/);
  assert.match(html, /<meta name="twitter:image" content="https:\/\/upload\.wikimedia\.org/);
  assert.match(html, /<meta property="og:image:alt" content="خبر آزمایشی \| فصل سوم">/);
});

test("صفحه خبر بدون عکس، og:image پیش‌فرض سایت را می‌گذارد", async () => {
  const noImage = { ...baseArticle, image_url: "" };
  const response = await renderArticle({ url: "https://faslesevom.ir/news/test-article", method: "GET" }, mockEnv(noImage), "test-article");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<meta property="og:image" content="https:\/\/faslesevom\.ir\/og-image\.png">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
});

test("تابع page همیشه og:image و og:site_name دارد", () => {
  assert.match(home, /og:image/);
  assert.match(home, /og:site_name/);
  assert.match(home, /twitter:image/);
});

test("تصویر پیش‌فرض og-image.png در public هست و ۱۲۰۰×۶۳۰ است", () => {
  const path = new URL("../public/og-image.png", import.meta.url);
  assert.ok(existsSync(path), "public/og-image.png باید وجود داشته باشد");
  const buf = readFileSync(path);
  // PNG signature + IHDR width/height (big-endian uint32 at bytes 16 and 20)
  assert.equal(buf.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(buf.readUInt32BE(16), 1200);
  assert.equal(buf.readUInt32BE(20), 630);
});
