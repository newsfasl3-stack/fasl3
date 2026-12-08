import test from "node:test";
import assert from "node:assert/strict";
import { classifyEditorialRisk, canAutoPublish, countEditorialWords, validateEditorialLength, RADAR_MIN_SCORE } from "../src/editorial-policy.js";

test("blocks prohibited domestic detention and internal-security coverage", () => {
  for (const title of [
    "در ایران یک فعال مدنی بازداشت شد",
    "گزارش درباره پرونده امنیتی در تهران",
    "حبس یک شهروند ایرانی"
  ]) {
    assert.equal(classifyEditorialRisk({ title }).classification, "blocked");
  }
});

test("routes political and security-sensitive topics to manager review", () => {
  assert.equal(classifyEditorialRisk({ title: "تحولات انتخابات و احزاب سیاسی ایران" }).classification, "manager_review");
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

test("uses domestic desk context when a local story omits the country name", () => {
  assert.equal(
    classifyEditorialRisk({ title: "بازداشت یک فعال", deskTitle: "حقوق شهروندی" }).classification,
    "blocked"
  );
  assert.equal(
    classifyEditorialRisk({ title: "بازداشت یک فعال", deskTitle: "بین‌الملل" }).classification,
    "standard"
  );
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


test("radar requires a high public-impact score", () => {
  assert.equal(RADAR_MIN_SCORE, 65);
  assert.ok(RADAR_MIN_SCORE > 0 && RADAR_MIN_SCORE <= 100);
});
