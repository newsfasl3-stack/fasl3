import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildImageSearchPlan, imageMetadataRelevant, GENERIC_BRANDED_IMAGE } from "../src/images.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const images = readFileSync(new URL("../src/images.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

test("delete uses inline two-tap confirmation with visible feedback, not confirm()", () => {
  const fn = panel.slice(panel.indexOf("function deleteArticles"), panel.indexOf("function load()", panel.indexOf("function deleteArticles")));
  assert.ok(!fn.includes("confirm("));
  assert.ok(fn.includes("برای حذف قطعی دوباره بزنید"));
  assert.ok(fn.includes("در حال حذف…"));
  assert.ok(fn.includes("drafts-delete-feedback"));
  assert.ok(panel.includes('class:"drafts-delete-feedback"'));
});

test("bulk delete reports per-item backend failures instead of silent 500", () => {
  assert.ok(index.includes("حذف انجام نشد: "));
  assert.ok(index.includes("catch (error) { result = { ok: false, id,"));
});

test("lawyer / legal-institute topic gets specific queries, not generic court", () => {
  const plan = buildImageSearchPlan(
    { title: "پروانه وکالت برای وکیل است یا دلالان پرونده و مؤسسات غیرمجاز؟", lead: "مخالفت اتحادیه و کانون‌های وکلا با مؤسسات حقوقی غیرمجاز" },
    []
  );
  const queries = plan.flatMap((s) => s.queries).join(" | ");
  assert.match(queries, /lawyer|attorney|briefcase/);
});

test("generic logo cover is flagged needs-photo and not metadata-relevant", () => {
  assert.match(GENERIC_BRANDED_IMAGE.alt, /نیازمند عکس/);
  assert.equal(imageMetadataRelevant({
    title: "مؤسسات حقوقی غیرمجاز", lead: "کانون وکلا",
    image_alt: GENERIC_BRANDED_IMAGE.alt,
    image_source_url: "https://faslesevom.ir/og-image.jpg",
    image_credit: GENERIC_BRANDED_IMAGE.credit
  }), false);
  assert.ok(panel.includes("نیازمند عکس؛ تصویر عمومی فصل سوم است"));
});

test("generated image is vision-checked with one regeneration on rejection", () => {
  const fn = images.slice(images.indexOf("export async function tryAttachAiGeneratedImage"));
  assert.ok(fn.includes("verifyImageVisually(env, article, file"));
  assert.ok(fn.includes("attempt < 2"));
  assert.ok(images.includes("wordmark|emblem"));
});
