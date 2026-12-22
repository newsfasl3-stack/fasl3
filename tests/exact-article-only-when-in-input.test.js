import test from "node:test";
import assert from "node:assert/strict";
import { assessLegalAnalysisRelevance, assessDraftQuality, evidenceHasArticleReference } from "../src/drafts.js";

// تحلیل بدون شماره ماده اما با نام نهاد، حق، تکلیف و مسیر شهروند.
const noArticle = "وزارت کار طبق قانون کار موظف است مصوبه را ابلاغ کند و کارگران حق اعتراض دارند؛ کارگر می‌تواند در اداره کار شکایت خود را ثبت کند.";

test("بدون ماده در ورودی، شماره دقیق ماده الزامی نیست و نام قانون کافی است", () => {
  const r = assessLegalAnalysisRelevance(noArticle, { evidenceHasArticle: false });
  assert.ok(!r.issues.includes("missing_exact_article"));
  assert.ok(!r.issues.includes("missing_named_law"));
});

test("بدون گزینه یا وقتی ماده در ورودی هست، ذکر دقیق ماده همچنان الزامی است", () => {
  assert.ok(assessLegalAnalysisRelevance(noArticle).issues.includes("missing_exact_article"));
  assert.ok(assessLegalAnalysisRelevance(noArticle, { evidenceHasArticle: true }).issues.includes("missing_exact_article"));
});

test("جمله داخلی نبود سند نقص نام قانون را پنهان نمی‌کند و پرکننده است", () => {
  const r = assessLegalAnalysisRelevance("برای ارزیابی قطعی، متن سند حقوقی مرتبط لازم است.", { evidenceHasArticle: false });
  assert.ok(r.issues.includes("missing_named_law"));
  assert.ok(r.issues.includes("generic_filler"));
});

test("تشخیص ماده در متن ورودی", () => {
  assert.equal(evidenceHasArticleReference("طبق ماده ۱۲ قانون کار", null), true);
  assert.equal(evidenceHasArticleReference(["خبر بدون ارجاع", ["متن دیگر"]]), false);
});

test("نبود سند در ورودی تحلیل را مستند نشان نمی‌دهد", () => {
  const body = "بند.\n\n" + noArticle;
  const q = assessDraftQuality({ title: "عنوان خبر نمونه برای آزمون کیفیت", lead: "به گزارش فصل سوم، وزیر اعلام کرد.", body }, { title: "عنوان خبر نمونه", evidence_has_article: false });
  assert.equal(q.legal_documentation, "undocumented");
  assert.equal(assessDraftQuality({ title: "x", lead: "y", body }, { title: "x" }).legal_documentation, "documented");
});
