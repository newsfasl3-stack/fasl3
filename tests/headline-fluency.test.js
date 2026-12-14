import test from "node:test";
import assert from "node:assert/strict";
import { assessHeadlineFluency, ANALYSIS_ISSUE_LABELS_FA } from "../src/drafts.js";

// شهرام، ۲۳ آذر ۱۴۰۵: تیتر اغلب خبرها، خصوصاً بین‌المللِ ترجمه‌ای، روانی
// و شیوایی ندارد و علامت سؤال پایان تیتر در خیلی از خبرها بی‌معناست.
test("decorative question mark on a declarative headline is a defect", () => {
  assert.ok(assessHeadlineFluency({ title: "استیضاح وزیر کار رأی نیاورد؛ میدری با ۱۴۴ رأی مخالف ماند؟" }).includes("decorative_question_mark"));
  assert.ok(assessHeadlineFluency({ title: "مشوق هتل‌سازی تهران؛ فرصتی برای رونق گردشگری و اشتغال؟" }).includes("decorative_question_mark"));
  assert.deepEqual(assessHeadlineFluency({ title: "استیضاح وزیر کار رأی نیاورد؛ میدری با ۱۴۴ رأی مخالف ماند" }), []);
});

test("genuine open question keeps its question mark", () => {
  assert.deepEqual(assessHeadlineFluency({ title: "کمک معیشتی ۳ میلیون تومانی؛ چه کسانی تا پایان سال می‌گیرند؟" }), []);
  assert.deepEqual(assessHeadlineFluency({ title: "اموال عمومی خارج از کشور را دولت چگونه پس می‌گیرد؟" }), []);
});

test("awkward calqued headlines are flagged, fluent rewrites pass", () => {
  assert.ok(assessHeadlineFluency({ title: "هوش مصنوعی جای حاکمیت قانون را در نگرانی وکلای جهان گرفت؟" }).includes("awkward_headline"));
  assert.ok(assessHeadlineFluency({ title: "داور خودش دنبال فساد بگردد؛ رأی او چه زمانی بی‌اعتبار می‌شود؟" }).includes("awkward_headline"));
  assert.deepEqual(assessHeadlineFluency({ title: "هوش مصنوعی، نگرانی نخست وکلای جهان در سال ۲۰۲۶" }), []);
  assert.ok(ANALYSIS_ISSUE_LABELS_FA.decorative_question_mark.includes("تزئینی"));
  assert.ok(ANALYSIS_ISSUE_LABELS_FA.awkward_headline.includes("صدای بلند"));
});
