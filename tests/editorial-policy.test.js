import test from "node:test";
import assert from "node:assert/strict";
import { classifyEditorialRisk, canAutoPublish } from "../src/editorial-policy.js";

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
