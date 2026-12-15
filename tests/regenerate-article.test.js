import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assessLegalAnalysisRelevance } from "../src/drafts.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("awaiting and draft cards offer تنظیم دوباره مطلب with on-card feedback", () => {
  assert.ok(panel.includes('"تنظیم دوباره مطلب"'));
  assert.ok(panel.includes('action:"regenerate_article",article_id:a.id'));
  assert.ok(panel.includes("regenerate-article-action"));
  assert.ok(panel.includes("عکس دستی حفظ می‌شود و تأییدهای قبلی باطل است"));
});

test("regenerate action forces full rewrite, invalidates approvals, keeps manual photo", () => {
  assert.ok(drafts.includes('body.action==="regenerate_article"'));
  assert.ok(drafts.includes("force:true"));
  assert.ok(drafts.includes("options.force !== true && !needsProductionRegeneration(row)"));
  assert.ok(drafts.includes("dept_editor_approved_by=NULL"));
  assert.ok(drafts.includes("Number(row.image_manual || 0) === 1"));
  assert.ok(drafts.includes("قانون روابط موجر و مستأجر"));
});

test("rent analysis naming law, right and path passes concrete-duty check", () => {
  const body = "حق مالکیت موجر و حق سکونت مستأجر هر دو در قانون روابط موجر و مستأجر حمایت شده است و مصوبه تمدید خودکار قراردادهای اجاره شرایط را مشخص می‌کند. موجر می‌تواند درخواست صدور حکم تخلیه را در شورای حل اختلاف ثبت کند و مستأجر حق دارد اعتراض کند.";
  const result = assessLegalAnalysisRelevance(body);
  assert.equal(result.ok, true, result.issues.join(","));
});
