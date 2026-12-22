import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assessDraftQuality, assessWritingQuality, systemPromptForFormat, writingModel } from "../src/drafts.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

test("writing uses the stronger Gemini model while light work stays separate", () => {
  assert.equal(writingModel({}), "gemini-3.6-flash");
  assert.equal(writingModel({ GEMINI_WRITING_MODEL: "gemini-3.6-flash" }), "gemini-3.6-flash");
  assert.match(wrangler, /GEMINI_MODEL = "gemini-3\.5-flash-lite"/);
  assert.match(wrangler, /GEMINI_WRITING_MODEL = "gemini-3\.6-flash"/);
  assert.match(drafts, /const model = writingModel\(env\)/);
});

test("news and report prompts share Wally writing standard", () => {
  for (const format of ["news", "analytical_report"]) {
    const prompt = systemPromptForFormat(format);
    assert.match(prompt, /روش کار پیش از نوشتن/);
    assert.match(prompt, /توضیح بر استناد مقدم است/);
    assert.match(prompt, /مانند دبیر سخت‌گیر بازخوانی کن/);
    assert.match(prompt, /نام منبع در متن نیاید/);
  }
});

test("quality gate rejects two-part headline, wrong paragraphs and repetition", () => {
  const issues = assessWritingQuality({
    title: "افزایش حقوق اعلام شد؛ بازنشستگان چه می‌گویند؟",
    body: "این جمله برای آزمون تکرار در متن خبر نوشته شده است.\n\nاین جمله برای آزمون تکرار در متن خبر نوشته شده است."
  }, "news");
  assert.ok(issues.includes("two_part_headline"));
  assert.ok(issues.includes("paragraph_count"));
  assert.ok(issues.includes("repeated_sentence"));
});

test("quality gate rejects generic report subheadings and abstract filler", () => {
  const body = "## قانون چه می‌گوید؟\n\nلزوم توجه به سازوکارهای حمایتی و تقویت نظارت و شفافیت احساس می‌شود.";
  assert.ok(assessWritingQuality({ title: "حق بازنشسته در برابر تأخیر پرداخت", body }, "analytical_report")
    .includes("report_generic_subheading"));
  const quality = assessDraftQuality({
    kicker: "گزارش تحلیلی فصل سوم | تأخیر پرداخت",
    title: "حق بازنشسته در برابر تأخیر پرداخت مستمری",
    lead: "تأخیر پرداخت، معیشت بازنشسته را مستقیم هدف می‌گیرد.",
    body
  }, { title: "تأخیر پرداخت مستمری", production_format: "analytical_report" });
  assert.ok(quality.issues.includes("generic_filler"));
});

test("incomplete output is rewritten inside production and best version kept", () => {
  assert.match(drafts, /for \(let expansion = 0; expansion < 3; expansion\+\+\)/);
  assert.match(drafts, /بهترین نسخه نگه داشته می‌شود/);
  assert.match(drafts, /out = bestOut/);
});
