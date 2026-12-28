import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  assessLegalAnalysisRelevance,
  assessRegenerateSimilarity,
  buildRegenerateInstructions,
  collectPreviousDraftDefects,
  previousVersionContext
} from "../src/drafts.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("awaiting and draft cards collapse the editor-feedback field behind its button", () => {
  assert.ok(panel.includes('"ذکر ایرادات و تولید مجدد خبر"'));
  assert.ok(panel.includes('"تولید مجدد خبر"'));
  assert.ok(panel.includes('"ایراد متن فعلی چیست؟"'));
  assert.ok(panel.includes('class:"regenerate-feedback-input"'));
  assert.ok(panel.includes('maxlength:"2000"'));
  assert.ok(panel.includes("form.hidden=true"),"feedback field starts collapsed");
  assert.ok(panel.includes('"aria-expanded":"false"'));
  assert.ok(panel.includes("toggle.addEventListener"));
  assert.ok(panel.includes("form.hidden=!form.hidden"));
  assert.ok(panel.includes(".regenerate-feedback-form[hidden]{display:none!important}"));
  assert.ok(panel.includes('action:"regenerate_article",article_id:options.articleId,feedback:feedback'));
  assert.equal((panel.match(/regenerateFeedbackControl\(\{articleId:a\.id/g) || []).length, 2);
  assert.ok(panel.includes("هرچه دقیق‌تر بنویسید"));
  assert.ok(panel.includes("مطلب از زاویه دیگری تنظیم می‌شود و متن قبلی تکرار نمی‌شود"));
  assert.ok(panel.includes("عکس دستی حفظ و تأییدهای قبلی باطل می‌شود"));
  assert.ok(panel.includes(".regenerate-feedback-control{grid-column:1/-1"));
  const control=panel.slice(panel.indexOf("function regenerateFeedbackControl"),panel.indexOf("function api("));
  assert.ok(control.indexOf("ایراد متن فعلی چیست؟")<control.lastIndexOf("submit\n ]);"),"field sits above the regenerate button in the form");
});

test("regenerate feedback is an explicit prompt instruction with previous defects", () => {
  const instructions = buildRegenerateInstructions(
    "تحلیل کلی است و قانون حاکم را نام نبرده؛ تیتر هم روشن نیست.",
    ["قانون یا مقرره حاکم با نام کامل نیامده است", "تیتر نارسا و ناشواست"],
    { title: "حکم تخلیه ملک با پایان قرارداد اجاره؛ مصوبه تمدید خودکار چه شد؟" }
  );
  assert.ok(instructions.includes("دستور صریح دبیر درباره ایراد متن فعلی"));
  assert.ok(instructions.includes("تحلیل کلی است و قانون حاکم را نام نبرده"));
  assert.ok(instructions.includes("این ایراد را در متن تازه تکرار نکن"));
  assert.ok(instructions.includes("نقص‌های شناخته‌شده متن قبلی که نباید تکرار شوند"));
  assert.ok(instructions.includes("قانون یا مقرره حاکم با نام کامل نیامده است"));
  assert.ok(instructions.includes("از زاویه دیگری بنویس"));
  assert.ok(instructions.includes("رویکرد تیتر، نقطه شروع لید، ترتیب بندها و کانون تحلیل باید آشکارا عوض شود"));
  assert.ok(instructions.includes("تیتر قبلی که نباید تکرار یا فقط کمی جابه‌جا شود"));
  assert.ok(instructions.includes("واقعیت‌ها، ارقام، انتساب‌ها و منابع همان قبلی بمانند"));
  assert.ok(instructions.includes("هیچ واقعیت یا استناد تازه‌ای نساز"));
});


test("near-duplicate regeneration is rejected while a different angle on same facts passes", () => {
  const previous = {
    title: "حکم تخلیه ملک با پایان قرارداد اجاره؛ مصوبه تمدید خودکار چه شد؟",
    lead: "به گزارش فصل سوم، دادگاه صلح تهران در اختلاف موجر و مستأجر حکم تخلیه صادر کرد و مصوبه تمدید خودکار قراردادهای اجاره را مبنا قرار داد.",
    body: "اختلاف موجر و مستأجر بر سر پایان قرارداد اجاره به دادگاه صلح تهران رسید. دادگاه با استناد به مصوبه تمدید خودکار قراردادهای اجاره حکم تخلیه صادر کرد. حق مالکیت موجر و حق سکونت مستأجر در قانون روابط موجر و مستأجر حمایت شده است. مستأجر می‌تواند در شورای حل اختلاف اعتراض کند و موجر نیز درخواست اجرای حکم را ثبت کند."
  };
  const nearDuplicate = {
    title: "حکم تخلیه ملک با پایان قرارداد اجاره؛ مصوبه تمدید خودکار چه شد؟",
    lead: previous.lead,
    body: previous.body.replace("به دادگاه صلح تهران رسید", "به دادگاه صلح تهران کشیده شد")
  };
  const differentAngle = {
    title: "مستأجر پس از حکم تخلیه چه راهی برای اعتراض دارد؟",
    lead: "به گزارش فصل سوم، پرسش عملی مستأجران پس از رأی دادگاه صلح تهران این است که اعتراض به تخلیه را کجا و با چه سندی ثبت کنند.",
    body: "برای خانواده‌ای که خانه را ترک می‌کند، مهلت و مرجع اعتراض از خود رأی مهم‌تر است. قانون روابط موجر و مستأجر حق سکونت مستأجر و حق مالکیت موجر را کنار هم می‌نشاند و مصوبه تمدید خودکار قراردادهای اجاره فقط در شرایط خودش اثر دارد. سند قرارداد، رسید پرداخت و ابلاغ رأی باید نگه داشته شود تا شورای حل اختلاف بتواند ادعای هر طرف را بسنجد. اجرای حکم نیز بدون طی مسیر قانونی اعتراض نباید شتاب‌زده شود."
  };
  assert.equal(assessRegenerateSimilarity(nearDuplicate, previous).nearDuplicate, true);
  assert.equal(assessRegenerateSimilarity(differentAngle, previous).nearDuplicate, false);
  assert.equal(previousVersionContext({ article_title: previous.title, lead: previous.lead, body: "<p>" + previous.body + "</p>" }).title, previous.title);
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
  assert.ok(drafts.includes("editorFeedback,previousDefects,previousVersion"));
  assert.ok(drafts.includes("do_not_repeat_previous_version"));
  assert.ok(drafts.includes("near_duplicate_previous"));
  assert.ok(drafts.includes("NEAR_DUPLICATE_REGENERATE"));
  assert.ok(drafts.includes("assessRegenerateSimilarity(out, options.previousVersion)"));
  assert.ok(drafts.includes("force:true"));
  assert.ok(drafts.includes("options.force !== true && !needsProductionRegeneration(row)"));
  assert.ok(drafts.includes("dept_editor_approved_by=NULL"));
  assert.ok(drafts.includes("Number(row.image_manual || 0) === 1"));
  assert.ok(drafts.includes("قانون روابط موجر و مستأجر"));
});

test("rent analysis naming law, right and path passes concrete-duty check", () => {
  const body = "حق مالکیت موجر و حق سکونت مستأجر هر دو در ماده ۱ قانون روابط موجر و مستأجر مصوب ۱۳۷۶ حمایت شده است و مصوبه تمدید خودکار قراردادهای اجاره شرایط را مشخص می‌کند. موجر می‌تواند درخواست صدور حکم تخلیه را در شورای حل اختلاف ثبت کند و مستأجر حق دارد اعتراض کند.";
  const result = assessLegalAnalysisRelevance(body);
  assert.equal(result.ok, true, result.issues.join(","));
});

test("regenerate shows live stage polling and next step on the card", () => {
  assert.ok(panel.includes("تنظیم دوباره شروع شد؛ معمولاً ۱ تا ۳ دقیقه طول می‌کشد"));
  assert.ok(panel.includes("همین کارت به‌روز می‌شود"));
  assert.ok(panel.includes("منتظر تأیید انتشار"));
  assert.ok(panel.includes('action:"regenerate_status",article_id:options.articleId'));
  assert.ok(panel.includes("در حال جست‌وجوی منابع"));
  assert.ok(panel.includes("در حال تدوین متن تازه"));
  assert.ok(panel.includes("در حال کنترل عکس"));
  assert.ok(!panel.includes("setTimeout(options.load,1500)"),"card must not rerender and lose status after 1.5s");
});

test("regenerate state persists, recovers from queue, and status endpoint exists", () => {
  assert.ok(drafts.includes("'$.regenerate_status','queued'"));
  assert.ok(drafts.includes("updateRegenerateState"));
  assert.ok(drafts.includes("processQueuedRegenerates"));
  assert.ok(drafts.includes("await processQueuedRegenerates(env, model)"));
  assert.ok(drafts.includes('body.action==="regenerate_status"'));
  assert.ok(drafts.includes("onStage"));
  assert.ok(drafts.includes("errors.push(message)"));
});

test("editor page has visible back buttons returning to previous list", () => {
  assert.ok(panel.includes('class:"btn ghost editor-back-button"'));
  assert.ok(panel.includes('["بازگشت"]'));
  assert.ok(panel.includes('mem("editorReturn",JSON.stringify(S.page))'));
  assert.ok(panel.includes('target.type==="finalapproval"'));
  assert.ok(panel.includes("window.history.back()"));
  // دو دکمه در ویرایشگر (بالا و پایین فرم)؛ متن زیر حداقل هم همان
  // ویرایشگر باز را دارد و کارت قفل جداگانه‌ای ندارد.
  assert.equal((panel.match(/box\.appendChild\(editorBackButton\(\)\)/g) || []).length, 2);
  assert.ok(panel.includes("ویرایشگر باز است و تولید مجدد در دسترس است"));
});

test("published cards, editor and article file show visible format-convert button", () => {
  assert.ok(panel.includes('"تبدیل به گزارش تحلیلی"'));
  assert.ok(panel.includes('"تبدیل به خبر"'));
  assert.ok(panel.includes("convert-format-action"));
  assert.ok(panel.includes('action:"regenerate_article",article_id:options.articleId,production_format:target,convert_format:true'));
  assert.ok((panel.match(/convertFormatControl\(\{articleId:a\.id/g) || []).length >= 3, "list card, editor and detail");
  assert.ok(panel.includes("به بخش «گزارش روز» رفت"));
  assert.ok(panel.includes("متن قبلی دست‌نخورده ماند"));
});

test("published conversion reuses regenerate path, moves desk, keeps old text on failure", () => {
  assert.ok(drafts.includes("allowPublishedConversion"));
  assert.ok(drafts.includes("convertingFormat"));
  assert.ok(drafts.includes("finalizeFormatConversion"));
  assert.ok(drafts.includes("code='daily-report'"));
  assert.ok(drafts.includes("convert_previous_desk_id"));
  assert.ok(drafts.includes("wasPublished&&!convertingFormat"));
});
