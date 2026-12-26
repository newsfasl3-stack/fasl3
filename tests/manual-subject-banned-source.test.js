import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { filterManualResearchCandidates } from "../src/drafts.js";
import { classifyEditorialRisk } from "../src/editorial-policy.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

// نمونه واقعی ۲ دی ۱۴۰۵: سوژه عادی «نقش اجتماعی وکلای دادگستری» با
// منبع پژوهشی نامرتبط و دسته ممنوعه مسدود شد و متن صفر واژه ماند.
test("banned research source is excluded, ordinary manual subject is not blocked", () => {
  const subject = {
    title: "نقش اجتماعی وکلای دادگستری",
    summary: "در مورد نقش اجتماعی وکلا و اهمیت و اثر گذاری ان گزارشی تهیه کنید."
  };
  assert.notEqual(classifyEditorialRisk(subject).classification, "blocked");
  const { usable, excludedBanned, subjectBlocked } = filterManualResearchCandidates(subject, [
    { title: "سالگرد اعتراض‌های ایران؛ یک‌ سال دستگیری و محاکمه وکلای دادگستری", summary: "به جز بازداشت وکلای دادگستری" },
    { title: "پذیرش وکالت آسیب‌دیدگان از سوی کانون وکلای مرکز", summary: "ارائه خدمات مشاوره حقوقی رایگان به شهروندان" }
  ]);
  assert.equal(subjectBlocked, false);
  assert.equal(excludedBanned, 1);
  assert.equal(usable.length, 1);
  assert.match(usable[0].title, /پذیرش وکالت/);
});

test("genuinely former banned manual subject stays sensitive and keeps its sources", () => {
  const subject = { title: "بازداشت یک فعال صنفی", summary: "خبر دستگیری و بازداشت" };
  assert.equal(classifyEditorialRisk(subject).classification, "manager_review");
  assert.equal(classifyEditorialRisk(subject).formerBanned, true);
  const result = filterManualResearchCandidates(subject, [
    { title: "مشاوره حقوقی رایگان کانون وکلا", summary: "خدمات معاضدت قضایی" }
  ]);
  assert.equal(result.subjectBlocked, false);
  assert.equal(result.subjectFormerBanned, true);
  assert.equal(result.usable.length, 1);
});

test("manual research never falls back to an irrelevant first result", () => {
  assert.doesNotMatch(drafts, /\|\| \{ index: 0, confidence: 0\.5, role: "primary" \}/);
  assert.match(drafts, /نتایج جست‌وجو ارتباط کافی با سوژه نداشتند/);
  assert.match(drafts, /filterManualResearchCandidates\(/);
});
