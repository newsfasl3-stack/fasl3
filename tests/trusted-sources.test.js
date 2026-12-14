import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { trustedSourceAssessment } from "../src/editorial-policy.js";

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0038_trusted_source_assessment.sql", import.meta.url), "utf8");

test("trusted official sources get an automatic credibility assessment", () => {
  assert.match(trustedSourceAssessment("https://treaties.un.org/pages/ViewDetails.aspx"), /منبع رسمی اولیه/);
  assert.match(trustedSourceAssessment("https://www.un.org/en/about-us"), /منبع رسمی اولیه/);
  assert.match(trustedSourceAssessment("https://rc.majlis.ir/fa/news/1"), /منبع رسمی اولیه/);
  assert.match(trustedSourceAssessment("https://www.mizanonline.ir/news/1"), /منبع رسمی اولیه/);
  assert.match(trustedSourceAssessment("https://rrk.ir/news/1"), /منبع رسمی اولیه/);
});

test("trusted national and international news agencies get an automatic assessment", () => {
  assert.match(trustedSourceAssessment("https://www.irna.ir/news/1"), /خبرگزاری معتبر/);
  assert.match(trustedSourceAssessment("https://www.isna.ir/news/1"), /خبرگزاری معتبر/);
  assert.match(trustedSourceAssessment("https://www.reuters.com/world/abc"), /خبرگزاری معتبر/);
  assert.match(trustedSourceAssessment("https://www.bbc.com/news/world"), /خبرگزاری معتبر/);
  assert.match(trustedSourceAssessment("https://apnews.com/article/1"), /خبرگزاری معتبر/);
  assert.match(trustedSourceAssessment("https://yonhapnews.co.kr/international"), /خبرگزاری معتبر/);
  assert.match(trustedSourceAssessment("https://www.aljazeera.com/news/1"), /خبرگزاری معتبر/);
});

test("unknown, spoofed, and invalid sources get no automatic assessment", () => {
  assert.equal(trustedSourceAssessment("https://example.com/news/1"), null);
  assert.equal(trustedSourceAssessment("https://un.org.evil.com/x"), null);
  assert.equal(trustedSourceAssessment("https://notreuters.com/x"), null);
  assert.equal(trustedSourceAssessment("not-a-url"), null);
  assert.equal(trustedSourceAssessment(""), null);
});

test("article sources auto-fill the assessment; source bank keeps name and homepage only", () => {
  assert.match(drafts, /trustedSourceAssessment\(sourceUrl\)/);
  assert.match(index, /INSERT INTO source_bank \(id,name,domain,homepage_url,source_type,category,category_manual\)/);
  assert.match(index, /این منبع قبلاً در بانک منابع ثبت شده است/);
});

test("migration backfills existing trusted sources without touching manual assessments", () => {
  assert.match(migration, /UPDATE sources SET reliability_note = 'منبع رسمی اولیه/);
  assert.match(migration, /UPDATE sources SET reliability_note = 'خبرگزاری معتبر/);
  assert.match(migration, /reliability_note IS NULL/);
  assert.match(migration, /بررسی نشده/);
});
