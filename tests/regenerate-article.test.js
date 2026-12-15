import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  assessLegalAnalysisRelevance,
  buildRegenerateInstructions,
  collectPreviousDraftDefects
} from "../src/drafts.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("awaiting and draft cards open an inline editor-feedback field before regenerating", () => {
  assert.ok(panel.includes('"تنظیم دوباره مطلب"'));
  assert.ok(panel.includes('"ایراد متن فعلی چیست؟"'));
  assert.ok(panel.includes('class:"regenerate-feedback-input"'));
  assert.ok(panel.includes('maxlength:"2000"'));
  assert.ok(panel.includes('"تنظیم دوباره با همین ایراد"'));
  assert.ok(panel.includes('action:"regenerate_article",article_id:options.articleId,feedback:feedback'));
  assert.equal((panel.match(/regenerateFeedbackControl\(\{articleId:a\.id/g) || []).length, 2);
  assert.ok(panel.includes("اختیاری است، اما هرچه دقیق‌تر بنویسید"));
  assert.ok(panel.includes("عکس دستی حفظ و تأییدهای قبلی باطل می‌شود"));
  assert.ok(panel.includes(".regenerate-feedback-control{grid-column:1/-1"));
  assert.ok(panel.includes("@media(max-width:420px){.regenerate-feedback-actions"));
});

test("regenerate feedback is an explicit prompt instruction with previous defects", () => {
  const instructions = buildRegenerateInstructions(
    "تحلیل کلی است و قانون حاکم را نام نبرده؛ تیتر هم روشن نیست.",
    ["قانون یا مقرره حاکم با نام کامل نیامده است", "تیتر نارسا و ناشواست"]
  );
  assert.ok(instructions.includes("دستور صریح دبیر درباره ایراد متن فعلی"));
  assert.ok(instructions.includes("تحلیل کلی است و قانون حاکم را نام نبرده"));
  assert.ok(instructions.includes("این ایراد را در متن تازه تکرار نکن"));
  assert.ok(instructions.includes("نقص‌های شناخته‌شده متن قبلی که نباید تکرار شوند"));
  assert.ok(instructions.includes("قانون یا مقرره حاکم با نام کامل نیامده است"));
  assert.ok(instructions.includes("هیچ واقعیت یا استناد تازه‌ای نساز"));
});

test("previous defects include checklist and review-queue analysis defects", () => {
  const defects = collectPreviousDraftDefects({
    title: "حکم تخلیه ملک با پایان قرارداد اجاره چه شد؟",
    lead: "به گزارش فصل سوم، دادگاه صلح تهران حکم تخلیه صادر کرد.",
    body: "<p>اختلاف موجر و مستأجر ادامه دارد و پرسش اصلی این است که تکلیف چیست؟</p>",
    desk_id: "desk-society"
  }, "مطلب دوباره تنظیم شد. نیازمند ویرایش تحلیل: حق مشخص اشخاص با تکلیف معین نهاد نام‌برده نیامده است.");
  assert.ok(defects.some((item) => item.includes("قانون یا مقرره حاکم")));
  assert.ok(defects.some((item) => item.includes("نیازمند ویرایش تحلیل")));
});

test("regenerate action stores feedback in audit and workflow, forces rewrite, keeps manual photo", () => {
  assert.ok(drafts.includes('body.action==="regenerate_article"'));
  assert.ok(drafts.includes("body.feedback ?? body.editor_feedback"));
  assert.ok(drafts.includes("collectPreviousDraftDefects(article,queue?.reason"));
  assert.ok(drafts.includes("article_regenerate_requested"));
  assert.ok(drafts.includes("$.regenerate_feedback"));
  assert.ok(drafts.includes("$.regenerate_previous_defects"));
  assert.ok(drafts.includes("editorFeedback,previousDefects"));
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
