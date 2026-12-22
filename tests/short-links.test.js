import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { shortCode, uniqueShortCode, shortUrl } from "../src/slug.js";
import { renderArticle } from "../src/home.js";
import worker from "../src/worker.js";

const IBA_SLUG = "athadyh-byn-almlly-vkla-khvastar-thvl-dr-amvzsh-hghvghy-shd-nsl-ayndh-vkla-ba-hfz-tfkr-antghady-v-tslt-br-hvsh-msnvay-trbyt-my-shvnd-tzfar";

test("کد کوتاه قطعی، شش‌نویسه‌ای و یکسان با پیاده‌سازی پایتون خط لوله اینستاگرام است", () => {
  assert.equal(shortCode(IBA_SLUG), "0iqy4z");
  assert.equal(shortCode(IBA_SLUG), shortCode(IBA_SLUG));
  assert.match(shortCode("registry-tax-online-property-data-luxury-homes"), /^[0-9a-z]{6}$/);
  assert.equal(shortUrl(IBA_SLUG), "https://faslesevom.ir/n/0iqy4z");
  assert.ok(shortUrl(IBA_SLUG).length < ("https://faslesevom.ir/news/" + IBA_SLUG).length / 4);
});

test("برخورد هش در شش نویسه، کد نه‌نویسه‌ای یکتا می‌سازد", () => {
  // جفت برخوردی واقعی در همین الگوریتم:
  assert.equal(shortCode("test-slug-118490"), shortCode("test-slug-160628"));
  const all = ["test-slug-118490", "test-slug-160628"];
  assert.equal(uniqueShortCode("test-slug-118490", all), "31o0zhvbt");
  assert.equal(uniqueShortCode("test-slug-160628", all), "31o0zhnm2");
  assert.equal(uniqueShortCode("test-slug-118490", ["test-slug-118490"]), "31o0zh");
});

function mockEnv(rows) {
  return {
    DB: {
      prepare: (sql) => ({
        bind: () => ({
          first: async () => null,
          all: async () => ({ results: rows }),
          run: async () => ({}),
        }),
        all: async () => ({ results: rows }),
        first: async () => null,
      }),
    },
  };
}
const ctx = { waitUntil: () => {} };

test("مسیر /n/<code> با ریدایرکت ۳۰۱ به نشانی اصلی خبر و مقاله می‌رود", async () => {
  const env = mockEnv([
    { slug: IBA_SLUG, content_type: "news" },
    { slug: "azady-aradh-dr-ghrardadhay-vkalt", content_type: "article" },
  ]);
  const news = await worker.fetch(new Request("https://faslesevom.ir/n/" + shortCode(IBA_SLUG)), env, ctx);
  assert.equal(news.status, 301);
  assert.equal(news.headers.get("location"), "https://faslesevom.ir/news/" + IBA_SLUG);
  const article = await worker.fetch(new Request("https://faslesevom.ir/n/" + shortCode("azady-aradh-dr-ghrardadhay-vkalt")), env, ctx);
  assert.equal(article.status, 301);
  assert.equal(article.headers.get("location"), "https://faslesevom.ir/articles/azady-aradh-dr-ghrardadhay-vkalt");
});

test("لینک کوتاه فراخوان همکاری به صفحه فراخوان می‌رود", async () => {
  const r = await worker.fetch(new Request("https://faslesevom.ir/n/2qefi7"), mockEnv([]), ctx);
  assert.equal(r.status, 301);
  assert.equal(r.headers.get("location"), "https://faslesevom.ir/cooperation");
});

test("کد ناموجود، نامعتبر و مبهم ۴۰۴ فارسی می‌دهد و به مطلب اشتباه نمی‌رود", async () => {
  const env = mockEnv([
    { slug: "test-slug-118490", content_type: "news" },
    { slug: "test-slug-160628", content_type: "news" },
  ]);
  for (const path of ["/n/zzzzzz", "/n/ABC123", "/n/31o0zh", "/n/کوتاه"]) {
    const r = await worker.fetch(new Request("https://faslesevom.ir" + encodeURI(path)), env, ctx);
    assert.equal(r.status, 404, path);
    assert.match(await r.text(), /پیوند کوتاه پیدا نشد/);
  }
  // کد نه‌نویسه‌ای یکتای مورد برخوردی کار می‌کند:
  const ok = await worker.fetch(new Request("https://faslesevom.ir/n/31o0zhvbt"), env, ctx);
  assert.equal(ok.status, 301);
  assert.equal(ok.headers.get("location"), "https://faslesevom.ir/news/test-slug-118490");
});

test("دکمه‌های اشتراک و کپی در صفحه خبر لینک کوتاه دارند و canonical دست‌نخورده است", async () => {
  const article = {
    id: "t1", desk_id: "world", title: "خبر آزمایشی", slug: IBA_SLUG,
    lead: "لید", body: "<p>متن</p>", image_url: "", published_at: "2026-12-20T00:00:00Z",
    desk_code: "world", desk_title: "بین‌الملل", content_type: "news",
  };
  const env = {
    DB: {
      prepare: (sql) => ({
        bind: () => ({
          first: async () => (sql.includes("FROM articles a") ? article : null),
          all: async () => ({ results: [{ slug: IBA_SLUG }] }),
          run: async () => ({}),
        }),
        all: async () => ({ results: [{ slug: IBA_SLUG }] }),
      }),
    },
  };
  const response = await renderArticle({ url: "https://faslesevom.ir/news/" + IBA_SLUG, method: "GET" }, env, IBA_SLUG);
  const html = await response.text();
  assert.equal((html.match(/data-url="https:\/\/faslesevom\.ir\/n\/0iqy4z"/g) || []).length, 2);
  assert.match(html, /s\.dataset\.url\|\|location\.href/);
  assert.match(html, /c\.dataset\.url\|\|location\.href/);
  assert.ok(html.includes(`<link rel="canonical" href="https://faslesevom.ir/news/${IBA_SLUG}">`));
});

test("لینک ارسالی تلگرام کوتاه است", () => {
  const delivery = readFileSync(new URL("../src/telegram-publication.js", import.meta.url), "utf8");
  assert.match(delivery, /shortUrl\(article\.slug,publishedSlugs\)/);
  assert.doesNotMatch(delivery, /faslesevom\.ir\/news\/"\+encodeURIComponent\(article\.slug\)/);
});
