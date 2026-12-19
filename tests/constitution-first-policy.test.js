import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANALYTICAL_REPORT_PROMPT } from "../src/analytical-report-prompt.js";
import { LEGAL_CITATION_POLICY_NEWS, LEGAL_CITATION_POLICY_REPORT, CONSTITUTION_REFERENCE } from "../src/legal-citation-policy.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("سیاست استناد حقوقی در دستور خبر و گزارش تحلیلی هر دو هست", () => {
  assert.match(drafts, /LEGAL_CITATION_POLICY_NEWS,/);
  assert.ok(ANALYTICAL_REPORT_PROMPT.includes(LEGAL_CITATION_POLICY_REPORT));
});

test("قانون اساسی اولویت دارد ولی تحمیل مکانیکی و شماره‌سازی ممنوع است", () => {
  for (const policy of [LEGAL_CITATION_POLICY_NEWS, LEGAL_CITATION_POLICY_REPORT]) {
    assert.match(policy, /قانون اساسی نقطه شروع تحلیل حقوق ملت/);
    assert.match(policy, /تحمیل نکن/);
    assert.match(policy, /حدس نزن/);
    assert.match(policy, /چه حقی را به رسمیت می‌شناسد/);
  }
});

test("گزارش تحلیلی بخش مستقل و عمیق‌تر قانون اساسی دارد ولی خبر فقط استناد کوتاه", () => {
  assert.match(LEGAL_CITATION_POLICY_REPORT, /بخش مستقل با میان‌تیتر اختصاصی/);
  assert.doesNotMatch(LEGAL_CITATION_POLICY_NEWS, /بخش مستقل/);
  assert.match(LEGAL_CITATION_POLICY_NEWS, /هیچ برچسب یا میان‌تیتر نداشته باشد/);
});

test("فهرست مرجع اصول شماره‌های تکراری یا خارج از محدوده ندارد", () => {
  const numbers = [...CONSTITUTION_REFERENCE.matchAll(/اصل (\d+|[۰-۹]+)(?: و ([۰-۹]+))?/g)]
    .flatMap((m) => [m[1], m[2]].filter(Boolean))
    .map((n) => Number(String(n).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))));
  assert.equal(new Set(numbers).size, numbers.length);
  assert.ok(numbers.every((n) => n >= 19 && n <= 177));
});

test("نبود سند به هشدار قالبی در متن عمومی یا ساختن تکلیف نظارتی منجر نمی‌شود", () => {
  for (const policy of [LEGAL_CITATION_POLICY_NEWS, LEGAL_CITATION_POLICY_REPORT]) {
    assert.match(policy, /یادداشت داخلی بازبینی/);
    assert.match(policy, /از نسبت‌دادن وظیفه نظارتی/);
  }
  assert.doesNotMatch(drafts, /دقیقاً با این جمله بنویسید/);
  assert.match(drafts, /نباید به‌صورت هشدار قالبی وارد بدنه/);
  assert.match(drafts, /if \(namedLaw && !/);
});
