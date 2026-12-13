import test from "node:test";
import assert from "node:assert/strict";
import { assessDraftQuality, assessRepeatedSourceName, countSourceNameMentions, ANALYSIS_ISSUE_LABELS_FA } from "../src/drafts.js";

// متن واقعی خبر لغو کنسرت‌ها (۲۳ آذر ۱۴۰۵): نام ایسنا در لید و دوباره در
// ابتدای بدنه آمده بود؛ شهرام گفت: «در خبر تولیدی یک بار بیشتر نام منبع
// را نیاور. هایپرلینک زیر خبر باشد.»
const concertLead = "به گزارش فصل سوم، به نقل از خبرگزاری ایسنا، رییس دفتر رییس‌جمهور در تاریخ نهم آذر ۱۴۰۵ با تأکید بر ضرورت احترام به مجوزهای قانونی صادرشده برای برگزاری کنسرت‌ها، لغو این برنامه‌ها را اقدامی ناپسند و خلاف قانون دانست و از پیگیری دولت خبر داد.";
const concertBodyRepeated = "بر اساس گزارش خبرگزاری ایسنا، رییس دفتر رییس‌جمهور اعلام کرده است که دولت لغو کنسرت‌های دارای مجوز قانونی را تأیید نمی‌کند و آن را خلاف قانون می‌داند.";

test("repeated source name after the lead is a defect", () => {
  const out = { title: "لغو کنسرت‌ها چه تبعاتی دارد و موضع دولت چیست؟", lead: concertLead, body: concertBodyRepeated };
  assert.deepEqual(assessRepeatedSourceName(out, { source_title: "خبرگزاری ایسنا" }), ["repeated_source_name"]);
  assert.ok(ANALYSIS_ISSUE_LABELS_FA.repeated_source_name.includes("منابع:"));
  const quality = assessDraftQuality(out, { title: "لغو کنسرت‌ها", source_title: "خبرگزاری ایسنا" });
  assert.ok(quality.issues.includes("repeated_source_name"));
});

test("source named only in the lead passes", () => {
  const out = {
    title: "لغو کنسرت‌ها چه تبعاتی دارد و موضع دولت چیست؟",
    lead: concertLead,
    body: "رییس دفتر رییس‌جمهور اعلام کرده است که دولت لغو کنسرت‌های دارای مجوز قانونی را تأیید نمی‌کند و آن را خلاف قانون می‌داند؛ وی از پیگیری دولت خبر داد."
  };
  assert.deepEqual(assessRepeatedSourceName(out, { source_title: "خبرگزاری ایسنا" }), []);
});

test("short and full source forms are not double-counted", () => {
  assert.equal(countSourceNameMentions("به نقل از خبرگزاری ایسنا، رییس دفتر رییس‌جمهور گفت.", "خبرگزاری ایسنا"), 1);
  assert.equal(countSourceNameMentions("ایسنا اعلام کرد. خبرگزاری ایسنا گزارش داد.", "خبرگزاری ایسنا"), 2);
  assert.equal(countSourceNameMentions("متن بدون نام منبع.", "خبرگزاری ایسنا"), 0);
  assert.equal(countSourceNameMentions("متن.", ""), 0);
});
