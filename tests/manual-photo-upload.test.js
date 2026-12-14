import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { publicationReadiness } from "../src/index.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0081_manual_photo_accepted.sql", import.meta.url), "utf8");

function fakeDb() {
  return { prepare(sql) { return { bind() { return this; },
    async all() {
      if (sql.includes("article_sources")) return { results: [{ id: "s1", title: "ایسنا", url: "https://www.isna.ir/news/1", reliability_note: "معتبر" }] };
      if (sql.includes("article_claims")) return { results: [{ id: "c1", claim_text: "ادعا", status: "unverified", assessment: null, checked_by: null, checked_at: null }] };
      return { results: [] };
    },
    async first() { return null; } }; } };
}

test("manual editor photo passes readiness with editorial approval and one reputable source", async () => {
  const article = { image_url: "https://faslesevom.ir/media/articles/a1/photo.jpg", image_source_url: null, image_license: null };
  const result = await publicationReadiness(fakeDb(), "a1", article, { editorialApproval: true, live: false });
  assert.equal(result.ok, true);
});

test("photo without source-attribution writing is publishable despite incomplete licence metadata", async () => {
  const article = { image_url: "https://upload.wikimedia.org/x.jpg", image_source_url: null, image_license: null };
  const result = await publicationReadiness(fakeDb(), "a1", article, { editorialApproval: true, live: false });
  assert.equal(result.ok, true);
});

test("upload records editor origin, optional credit, mobile shrink, no blocking error", () => {
  assert.ok(index.includes("عکس پیوست‌شده توسط دبیر"));
  assert.ok(index.includes("manual:true"));
  assert.ok(panel.includes("shrinkImageFile"));
  assert.ok(panel.includes("عکس پیوست‌شده توسط دبیر پذیرفته شده است"));
  assert.ok(!panel.includes("برای انتشار معتبر محسوب نمی‌شود"));
  assert.ok(migration.includes("/media/"));
});
