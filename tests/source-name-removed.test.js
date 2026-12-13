import test from "node:test";
import assert from "node:assert/strict";
import { assessDraftQuality, assessSourceNameInText, countSourceNameMentions, ANALYSIS_ISSUE_LABELS_FA } from "../src/drafts.js";

// قاعده شهرام (۲۳ آذر ۱۴۰۵): «اسم منبع را در خبر کاملاً حذف کن» —
// جایگزین قاعده «فقط یک بار» شد. متن واقعی خبر لغو کنسرت‌ها نام ایسنا
// را در لید داشت؛ حتی همان یک بار هم نقص است و پیوند منبع فقط در
// جعبه «منابع:» زیر خبر می‌آید.
const concertLeadWithSource = "به گزارش فصل سوم، به نقل از خبرگزاری ایسنا، رییس دفتر رییس‌جمهور در تاریخ نهم آذر ۱۴۰۵ با تأکید بر ضرورت احترام به مجوزهای قانونی صادرشده برای برگزاری کنسرت‌ها، لغو این برنامه‌ها را اقدامی ناپسند و خلاف قانون دانست و از پیگیری دولت خبر داد.";
const concertLeadClean = "به گزارش فصل سوم، رییس دفتر رییس‌جمهور در تاریخ نهم آذر ۱۴۰۵ با تأکید بر ضرورت احترام به مجوزهای قانونی صادرشده برای برگزاری کنسرت‌ها، لغو این برنامه‌ها را اقدامی ناپسند و خلاف قانون دانست و از پیگیری دولت خبر داد.";
const concertBody = "رییس دفتر رییس‌جمهور اعلام کرده است که دولت لغو کنسرت‌های دارای مجوز قانونی را تأیید نمی‌کند و آن را خلاف قانون می‌داند؛ وی از پیگیری دولت خبر داد.";

test("source name even once in the lead is a defect", () => {
  const out = { title: "لغو کنسرت‌ها چه تبعاتی دارد و موضع دولت چیست؟", lead: concertLeadWithSource, body: concertBody };
  assert.deepEqual(assessSourceNameInText(out, { source_title: "خبرگزاری ایسنا" }), ["source_name_in_text"]);
  assert.ok(ANALYSIS_ISSUE_LABELS_FA.source_name_in_text.includes("منابع:"));
  const quality = assessDraftQuality(out, { title: "لغو کنسرت‌ها", source_title: "خبرگزاری ایسنا" });
  assert.ok(quality.issues.includes("source_name_in_text"));
});

test("source name in headline or body is a defect", () => {
  assert.deepEqual(
    assessSourceNameInText({ title: "ایسنا: لغو کنسرت‌ها چه تبعاتی دارد؟", lead: concertLeadClean, body: concertBody }, { source_title: "خبرگزاری ایسنا" }),
    ["source_name_in_text"]
  );
  assert.deepEqual(
    assessSourceNameInText({ title: "لغو کنسرت‌ها چه تبعاتی دارد؟", lead: concertLeadClean, body: "بر اساس گزارش خبرگزاری ایسنا، " + concertBody }, { source_title: "خبرگزاری ایسنا" }),
    ["source_name_in_text"]
  );
});

test("no source name anywhere passes; actor institution names stay", () => {
  const out = { title: "لغو کنسرت‌ها چه تبعاتی دارد و موضع دولت چیست؟", lead: concertLeadClean, body: concertBody };
  assert.deepEqual(assessSourceNameInText(out, { source_title: "خبرگزاری ایسنا" }), []);
  // نهاد بازیگر رویداد (سازمان برنامه و بودجه) منبع گزارش‌دهنده نیست.
  const actor = { title: "کمک معیشتی چه کسانی می‌گیرند؟", lead: "به گزارش فصل سوم، سازمان برنامه و بودجه اعلام کرد کمک معیشتی پرداخت می‌شود.", body: "سازمان برنامه و بودجه تأمین اعتبار را بر عهده دارد." };
  assert.deepEqual(assessSourceNameInText(actor, { source_title: "خبرگزاری مهر" }), []);
});

test("short and full source forms are not double-counted", () => {
  assert.equal(countSourceNameMentions("به نقل از خبرگزاری ایسنا، رییس دفتر رییس‌جمهور گفت.", "خبرگزاری ایسنا"), 1);
  assert.equal(countSourceNameMentions("ایسنا اعلام کرد. خبرگزاری ایسنا گزارش داد.", "خبرگزاری ایسنا"), 2);
  assert.equal(countSourceNameMentions("متن بدون نام منبع.", "خبرگزاری ایسنا"), 0);
  assert.equal(countSourceNameMentions("متن.", ""), 0);
});
