import test from "node:test";
import assert from "node:assert/strict";
import { classifyEditorialRisk, canAutoPublish, countEditorialWords, validateEditorialLength, RADAR_MIN_SCORE } from "../src/editorial-policy.js";

test("routes security, detention, imprisonment, riots and protests to mandatory manager review", () => {
  for (const title of [
    "در ایران یک فعال مدنی بازداشت شد",
    "گزارش درباره پرونده امنیتی در تهران",
    "حبس یک شهروند ایرانی",
    "شورش و ناآرامی در شهر",
    "اعتراض و تجمع شهروندان",
    "عملیات امنیتی و بازداشت افراد"
  ]) {
    assert.equal(classifyEditorialRisk({ title }).classification, "manager_review");
  }
});

test("ordinary political topics use desk authority while national-security topics require manager review", () => {
  assert.equal(classifyEditorialRisk({ title: "تحولات انتخابات و احزاب سیاسی ایران" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "گزارش درباره امنیت ملی ایران" }).classification, "manager_review");
});

test("ordinary topics are not automatically considered publishable", () => {
  assert.equal(classifyEditorialRisk({ title: "افزایش پوشش بیمه‌ای کارگران" }).classification, "standard");
  assert.equal(canAutoPublish({ title: "افزایش پوشش بیمه‌ای کارگران" }).allowed, false);
});

test("requires independent trusted sources and verified claims", () => {
  const base = {
    title: "گزارش عمومی درباره بیمه",
    sources: [
      { independent: true, trusted: true },
      { independent: true, trusted: true }
    ],
    claims: [{ status: "verified" }],
    editorialQualityPassed: true
  };
  assert.equal(canAutoPublish(base).allowed, true);
  assert.equal(canAutoPublish({ ...base, claims: [{ status: "unverified" }] }).allowed, false);
  assert.equal(canAutoPublish({ ...base, sources: [{ independent: true, trusted: true }] }).allowed, false);
  assert.equal(canAutoPublish({ ...base, imageUrl: "https://example.test/a.jpg" }).allowed, false);
});

test("sensitive subject routing does not depend on desk geography or source", () => {
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", deskTitle: "حقوق شهروندی" }).classification, "manager_review");
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", deskTitle: "بین‌الملل" }).classification, "manager_review");
  assert.equal(classifyEditorialRisk({ title: "گزارش اعتراضات", deskTitle: "جامعه" }).requiresManager, true);
});

test("news must contain at least 250 words while other formats are not forced to", () => {
  const shortNews = { contentType: "news", body: Array(249).fill("واژه").join(" ") };
  const fullNews = { contentType: "news", body: Array(250).fill("واژه").join(" ") };
  assert.equal(countEditorialWords(shortNews.body), 249);
  assert.equal(validateEditorialLength(shortNews).passed, false);
  assert.equal(validateEditorialLength(fullNews).passed, true);
  assert.equal(validateEditorialLength({ contentType: "analysis", body: "متن کوتاه" }).passed, true);
});

test("automatic publication rejects news below 250 words", () => {
  const base = {
    contentType: "news",
    title: "خبر",
    body: Array(220).fill("واژه").join(" "),
    sources: [
      { independent: true, trusted: true },
      { independent: true, trusted: true }
    ],
    claims: [{ status: "verified" }],
    editorialQualityPassed: true
  };
  assert.equal(canAutoPublish(base).allowed, false);
  assert.match(canAutoPublish(base).reason, /250/);
});


test("legislative news mentioning imprisonment only as a penalty clause is not blocked", () => {
  // طرح مجلس که حبس را فقط به‌عنوان ماده مجازات ذکر می‌کند، خبر بازداشت نیست.
  assert.equal(classifyEditorialRisk({
    title: "استخراج غیرمجاز رمزارز؛ مجلس مجازات ماینرها را تشدید کرد",
    lead: "نمایندگان مجلس شورای اسلامی طرح تشدید مجازات استخراج غیرمجاز رمزارز را تصویب کردند؛ این طرح برای متخلفان حبس در نظر می‌گیرد."
  }).classification, "standard");
});

test("a penalty word in the body alone does not change the topic", () => {
  // حبس فقط در متن خبر تقنینی آمده و موضوع، اصلاح قانون است؛ متن کامل اسکن نمی‌شود.
  assert.equal(classifyEditorialRisk({
    title: "اصلاح قانون مجازات اسلامی در کمیسیون قضایی",
    lead: "نمایندگان کمیسیون قضایی مجلس طرح اصلاح مواد مربوط به حبس را بررسی کردند.",
    body: "در این طرح، بازداشت موقت متهمان نیز مورد بازنگری قرار گرفت."
  }).classification, "standard");
  // اما اگر حبس در موضوع خبر باشد و خبر تقنینی نباشد، همچنان مسدود است؛
  // واژه تقنینیِ فقط در متن، استثنا نمی‌سازد.
  assert.equal(classifyEditorialRisk({
    title: "حبس یک شهروند ایرانی",
    lead: "یک شهروند ایرانی به حبس محکوم شد.",
    body: "این حکم در حالی صادر شد که مجلس در حال بررسی طرحی است."
  }).classification, "manager_review");
});

test("a genuine arrest topic still requires manager review when the body mentions a bill", () => {
  assert.equal(classifyEditorialRisk({
    title: "بازداشت یک فعال مدنی در تهران",
    lead: "یک فعال مدنی در تهران بازداشت شد.",
    body: "مجلس در حال بررسی طرحی درباره حقوق شهروندی است."
  }).classification, "manager_review");
});

test("ordinary government announcements remain under department-editor publication authority", () => {
  assert.equal(classifyEditorialRisk({
    title: "وام ودیعه مسکن به ۳۰۰ همت رسید",
    lead: "سخنگوی دولت اعلام کرد سقف وام ودیعه مسکن در تهران ۳۶۵ میلیون تومان شد."
  }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "طرح اصلاح قانون انتخابات به مجلس رفت" }).classification, "standard");
});

test("radar requires a high public-impact score", () => {
  assert.equal(RADAR_MIN_SCORE, 65);
  assert.ok(RADAR_MIN_SCORE > 0 && RADAR_MIN_SCORE <= 100);
});
