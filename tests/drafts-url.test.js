import test from "node:test";
import assert from "node:assert/strict";
import { resolveFinalUrl, draftBodyToHtml } from "../src/drafts.js";

test("resolveFinalUrl: نشانی مستقیم ناشر بدون هیچ درخواستی همان‌طور برمی‌گردد", async (t) => {
  const originalFetch = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => { called = true; throw new Error("must not fetch"); };
  t.after(() => { globalThis.fetch = originalFetch; });
  assert.equal(await resolveFinalUrl("https://isna.ir/news/1405091801234"), "https://isna.ir/news/1405091801234");
  assert.equal(called, false);
});

test("resolveFinalUrl: نشانی نامعتبر همان‌طور برمی‌گردد", async () => {
  assert.equal(await resolveFinalUrl("not a url"), "not a url");
  assert.equal(await resolveFinalUrl(""), "");
});

test("resolveFinalUrl: پیوند گوگل‌نیوز به نشانی نهایی ناشر می‌رسد", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => ({ url: "https://www.isna.ir/news/1405091801234", body: null });
  assert.equal(
    await resolveFinalUrl("https://news.google.com/rss/articles/CBMiXmh0dHBzOi8vd3d3LmlzbmEuaXIvbmV3cy8xNDA1MDkxODAxMjM00gEA"),
    "https://www.isna.ir/news/1405091801234"
  );
});

test("resolveFinalUrl: اگر دنبال‌کردن ناموفق بود، نشانی اصلی حفظ می‌شود", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => { throw new Error("network down"); };
  const original = "https://news.google.com/rss/articles/CBMiXmh0dHBzOi8vd3d3LmlzbmEuaXIvbmV3cy8xNDA1MDkxODAxMjM00gEA";
  assert.equal(await resolveFinalUrl(original), original);
});

test("resolveFinalUrl: اگر نشانی نهایی هنوز تغییرمسیرکننده بود، نشانی اصلی حفظ می‌شود", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => ({ url: "https://news.google.com/rss/articles/other", body: null });
  const original = "https://news.google.com/rss/articles/CBMiXmh0dHBzOi8vd3d3LmlzbmEuaXIvbmV3cy8xNDA1MDkxODAxMjM00gEA";
  assert.equal(await resolveFinalUrl(original), original);
});

test("draftBodyToHtml: خبر یکپارچه است و برچسب تحلیل حقوقی حذف می‌شود", () => {
  const html = draftBodyToHtml("پاراگراف اول خبر.\n\n**تحلیل حقوقی:** پاراگراف تحلیل حقوقی.");
  assert.equal(html, "<p>پاراگراف اول خبر.</p>\n<p>پاراگراف تحلیل حقوقی.</p>");
  assert.ok(!html.includes("تحلیل حقوقی:"));
  const plain = draftBodyToHtml("پاراگراف اول خبر.\n\nتحلیل حقوقی فصل سوم: پاراگراف تحلیل.");
  assert.equal(plain, "<p>پاراگراف اول خبر.</p>\n<p>پاراگراف تحلیل.</p>");
});

test("draftBodyToHtml: میان‌تیتر گزارش تحلیلی h2 می‌شود و متن HTML گریز می‌شود", () => {
  const html = draftBodyToHtml("## میان‌تیتر گزارش\n\nمتن با a < b و c & d.");
  assert.equal(html, "<h2>میان‌تیتر گزارش</h2>\n<p>متن با a &lt; b و c &amp; d.</p>");
});

test("draftBodyToHtml: ورودی خالی رشته خالی می‌دهد", () => {
  assert.equal(draftBodyToHtml(""), "");
  assert.equal(draftBodyToHtml("   \n\n  "), "");
});
