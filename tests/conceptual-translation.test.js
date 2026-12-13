import test from "node:test";
import assert from "node:assert/strict";
import { assessLiteralTranslation, assessDraftQuality, ANALYSIS_ISSUE_LABELS_FA } from "../src/drafts.js";
import { readFileSync } from "node:fs";

// شهرام، ۲۳ آذر ۱۴۰۵: «در تیترهای خبرهای بین‌المللی دقت کنیم که دارای
// معنا باشد و همچنین در تنظیم متن خبر و یا به عبارت دیگر ترجمه مفهومی
// کنید نه لفظی» — نمونه زنده تیتر خبر بازگرداندن اموال فساد بود.
test("literal-translation headline is a quality defect", () => {
  const out = {
    title: "بازگرداندن اموال فساد از خارج؛ راه حقوقی هست، ابزار نیست؟",
    lead: "به گزارش فصل سوم، گزارشی تطبیقی منتشر شد و یافته اصلی دوپهلوست.",
    body: "<p>راه قضایی باز است، اما ابزار پیمودن آن ناقص است و دستور کار حقوقی تازه منتشر شد.</p>"
  };
  assert.deepEqual(assessLiteralTranslation(out), ["literal_translation"]);
  assert.ok(ANALYSIS_ISSUE_LABELS_FA.literal_translation.includes("مفهومی"));
  const quality = assessDraftQuality(out, { title: "asset recovery report" });
  assert.ok(quality.issues.includes("literal_translation"));
});

test("conceptual Persian rewrite passes the literal-translation check", () => {
  const out = {
    title: "اموال عمومی به خارج برده شده؛ دولت چگونه می‌تواند آن را پس بگیرد؟",
    lead: "به گزارش فصل سوم، دولت صاحب مال برای پس‌گرفتن اموال برده‌شده به خارج ناچار نیست منتظر پایان پرونده کیفری بماند.",
    body: "<p>بررسی تازه در ۳۹ کشور نشان می‌دهد راه دعوای مدنی در دادگاه کشور محل مال باز است.</p>"
  };
  assert.deepEqual(assessLiteralTranslation(out), []);
});

test("migration 0078 rewrites all four world articles conceptually", () => {
  const sql = readFileSync(new URL("../migrations/0078_conceptual_translation_world_news.sql", import.meta.url), "utf8");
  for (const slug of [
    "iba-asset-recovery-report-39-jurisdictions",
    "us-bill-bar-enforcement-sanctions-arbitral-awards",
    "icc-corruption-inquiry-arbitration-roadmap",
    "iba-legal-agenda-2026-ai-top-priority-lawyers"
  ]) assert.ok(sql.includes(slug), slug);
  assert.ok(sql.includes("اموال عمومی به خارج برده شده؛ دولت چگونه می‌تواند آن را پس بگیرد؟"));
  assert.ok(!sql.includes("راه حقوقی هست، ابزار نیست؟"));
  // ارقام و استنادهای راستی‌آزمایی‌شده حفظ شده‌اند.
  for (const kept of ["ماده ۳۵", "ماده ۵۳", "۳۹ کشور", "اصل ۴۵ قانون اساسی", "کنوانسیون نیویورک", "اصل ۳۵ قانون اساسی"]) {
    assert.ok(sql.includes(kept), kept);
  }
});
