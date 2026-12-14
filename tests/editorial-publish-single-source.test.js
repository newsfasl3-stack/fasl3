import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { publicationReadiness } from "../src/index.js";

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

function fakeDb() {
  return {
    prepare(sql) {
      return {
        bind() { return this; },
        async all() {
          if (sql.includes("article_sources")) return { results: [{ id: "s1", title: "ایسنا", url: "https://www.isna.ir/news/1", reliability_note: "معتبر" }] };
          if (sql.includes("article_claims")) return { results: [{ id: "c1", claim_text: "ادعای اصلی خبر تأخیر پروازها", status: "unverified", assessment: null, checked_by: null, checked_at: null }] };
          return { results: [] };
        },
        async first() { return null; }
      };
    }
  };
}

// وضعیت اسکرین‌شات شهرام: یک منبع معتبر + عکس دستی دبیر؛ انتشار تحریریه
// باید ممکن باشد و همان خبر برای انتشار خودکار همچنان دو منبع بخواهد.
test("screenshot state: one source + manual photo publishes editorially, auto still needs two", async () => {
  const article = { image_url: "https://faslesevom.ir/media/articles/a1/airport.jpg", image_source_url: null, image_license: null };
  const editorial = await publicationReadiness(fakeDb(), "a1", article, { editorialApproval: true, live: false });
  assert.equal(editorial.ok, true);
  const automatic = await publicationReadiness(fakeDb(), "a1", article, { live: false });
  assert.equal(automatic.ok, false);
  assert.match(automatic.reason, /دو منبع مستقل/);
});

test("editor publish click itself is the editorial approval (no separate pre-approval dead end)", () => {
  assert.ok(index.includes("implicitEditorialApproval"));
  assert.ok(index.includes("actorCanApprove"));
  assert.ok(index.includes("انتشار با تأیید تحریریه از انتهای صفحه ویرایش خبر"));
  assert.ok(index.includes("implicit_publish_click"));
});
