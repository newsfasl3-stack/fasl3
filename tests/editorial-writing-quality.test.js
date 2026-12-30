import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assessDraftQuality, assessWritingQuality, systemPromptForFormat, writingModel } from "../src/drafts.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

test("automatic provider is FableAI; Haiku/Sonnet/Opus are selected by task", () => {
  assert.equal(writingModel({}), "claude-sonnet-5-6");
  assert.equal(writingModel({ FABLEAI_WRITING_MODEL: "x-model" }), "x-model");
  assert.match(wrangler, /AI_PROVIDER = "fableai"/);
  assert.match(wrangler, /AI_FALLBACK_PROVIDER = "cloudflare"/);
  assert.match(wrangler, /FABLEAI_WRITING_MODEL = "claude-sonnet-5-6"/);
  assert.match(wrangler, /FABLEAI_ANALYSIS_MODEL = "claude-opus-5-6"/);
  assert.match(wrangler, /FABLEAI_DEFAULT_MODEL = "claude-haiku-5-5"/);
  assert.match(drafts, /writingModel/);
});

test("news and report prompts share Wally writing standard", () => {
  for (const format of ["news", "analytical_report"]) {
    const prompt = systemPromptForFormat(format);
    assert.match(prompt, /روش کار پیش از نوشتن/);
    assert.match(prompt, /توضیح بر استناد مقدم است/);
    assert.match(prompt, /مانند دبیر سخت‌گیر بازخوانی کن/);
    assert.match(prompt, /نام منبع در متن نیاید/);
  }
});

test("quality gate rejects two-part headline, wrong paragraphs and repetition", () => {
  const issues = assessWritingQuality({
    title: "افزایش حقوق اعلام شد؛ بازنشستگان چه می‌گویند؟",
    body: "این جمله برای آزمون تکرار در متن خبر نوشته شده است.\n\nاین جمله برای آزمون تکرار در متن خبر نوشته شده است."
  }, "news");
  assert.ok(issues.includes("two_part_headline"));
  assert.ok(issues.includes("paragraph_count"));
  assert.ok(issues.includes("repeated_sentence"));
});

test("quality gate rejects generic report subheadings and abstract filler", () => {
  const body = "## قانون چه می‌گوید؟\n\nلزوم توجه به سازوکارهای حمایتی و تقویت نظارت و شفافیت احساس می‌شود.";
  assert.ok(assessWritingQuality({ title: "حق بازنشسته در برابر تأخیر پرداخت", body }, "analytical_report")
    .includes("report_generic_subheading"));
  const quality = assessDraftQuality({
    kicker: "گزارش تحلیلی فصل سوم | تأخیر پرداخت",
    title: "حق بازنشسته در برابر تأخیر پرداخت مستمری",
    lead: "تأخیر پرداخت، معیشت بازنشسته را مستقیم هدف می‌گیرد.",
    body
  }, { title: "تأخیر پرداخت مستمری", production_format: "analytical_report" });
  assert.ok(quality.issues.includes("generic_filler"));
});

test("incomplete output is rewritten inside production and best version kept", () => {
  assert.match(drafts, /for \(let expansion = 0; expansion < 2; expansion\+\+\)/);
  assert.match(drafts, /بهترین نسخه نگه داشته می‌شود/);
  assert.match(drafts, /out = bestOut/);
});

test("peace-court test defects are caught without false speaker or figure flags", () => {
  const lead = "به گزارش فصل سوم، رئیس‌کل دادگستری استان تهران در ابلاغیه‌ای خطاب به مراجع قضایی، دستور اجرای بخشنامه معاون اول قوه قضاییه مبنی بر افزایش نصاب صلاحیت دادگاه‌های صلح در دعاوی مالی تا سقف ۳۵۰ میلیون تومان را از اول دی‌ماه ۱۴۰۵ صادر کرد.";
  const body = [
    "به گزارش فصل سوم، رئیس‌کل دادگستری استان تهران در ابلاغیه‌ای خطاب به محاکم صلح و مراجع قضایی، دستور اجرای بخشنامه معاون اول قوه قضاییه درباره افزایش نصاب صلاحیت دادگاه‌های صلح را صادر کرد. بر اساس این ابلاغیه، هماهنگی و آمادگی شعب برای اعمال تغییرات جدید از اول دی‌ماه ۱۴۰۵ الزام‌آور شده است.",
    "بر این اساس، نصاب صلاحیت دادگاه‌های صلح در دعاوی مالی از مبلغ یک میلیارد ریال، معادل ۱۰۰ میلیون تومان، به سه میلیارد و ۵۰۰ میلیون ریال، معادل ۳۵۰ میلیون تومان، افزایش یافته است. این تغییر نصاب منحصراً شامل پرونده‌هایی است که از تاریخ اول دی‌ماه ۱۴۰۵ به مراجع قضایی ارجاع می‌شوند.",
    "همچنین بر پایه دستور صادرشده، پرونده‌هایی که پیش از اول دی‌ماه ارجاع شده و هم‌اکنون در جریان رسیدگی هستند، در همان مرجع قبلی رسیدگی و تعیین تکلیف خواهند شد. از این رو صرف تغییر نصاب، مرجع رسیدگی پرونده‌های پیشین را تغییر نمی‌دهد و شهروندان باید زمان ارجاع پرونده خود را دقیقاً بسنجند.",
    "افزایش صلاحیت مالی دادگاه‌های صلح، مستقیماً بر نحوه دسترسی شهروندان به مراجع قضایی و سرعت رسیدگی به مطالبات مالی تأثیر می‌گذارد. آگاهی خواهان‌ها از مرجع صالح، مانع از ثبت نادرست دادخواست، سردرگمی در شعب و اطاله دادرسی در فرایند پرونده‌های حقوقی می‌شود.",
    "از دیدگاه حقوقی، مبنای قانونی این تغییر، تبصره ذیل بند یک ماده ۱۲ قانون شوراهای حل اختلاف مصوب ۱۴۰۲ است که اختیار تعدیل نصاب دعاوی مالی را به رئیس قوه قضاییه داده است. مطابق اصل سی‌وچهارم قانون اساسی، دادخواهی حق همگانی است و تعیین دقیق صلاحیت مراجع، جهت تضمین دادرسی عادلانه اهمیت دارد.",
    "علاوه بر آن، مطابق بند الف تبصره پنج ماده ۱۲ همان قانون، تجدیدنظرخواهی از رأی دادگاه صلح در دعاوی مالی به بیشتر بودن خواسته از نصف نصاب بند یک وابسته است؛ بنابراین با نصاب ۳۵۰ میلیون تومانی جدید، آستانه تجدیدنظرخواهی به ۱۷۵ میلیون تومان رسیده است و پرونده‌های با خواسته کمتر از این میزان، قطعی محسوب می‌شوند.",
    "با آغاز اجرای این بخشنامه از اول دی‌ماه، نحوه نظارت بر حسن اجرای آن و میزان موفقیت محاکم صلح در کاهش اطاله دادرسی پرونده‌های مالی چگونه ارزیابی خواهد شد؟"
  ].join("\n\n");
  const quality = assessDraftQuality({
    title: "افزایش نصاب صلاحیت مالی دادگاه‌های صلح به ۳۵۰ میلیون تومان",
    lead,
    body
  }, { title: "افزایش نصاب صلاحیت مالی دادگاه‌های صلح", evidence_has_article: true });
  for (const code of ["headline_missing_verb", "lead_repeated_in_body", "dry_administrative_style", "missing_citizen_route"]) {
    assert.ok(quality.issues.includes(code), code + ": " + quality.issues.join(","));
  }
  assert.ok(!quality.issues.includes("lead_missing_source"), quality.issues.join(","));
  assert.ok(!quality.issues.includes("unattributed_figure"), quality.issues.join(","));
});

test("quality gate rejects internal filler and mismatched birth unit", () => {
  const body = [
    "تولدها از یک میلیون مورد به کمتر از نهصد هزار مورد رسیده و افت ۶۸۰ هزار تومانی ثبت شده است.",
    "برای ارزیابی قطعی ضمانت اجرا، متن سند حقوقی مرتبط لازم است.",
    "خانواده‌ها برای دریافت تسهیلات قانونی به بانک مراجعه می‌کنند.",
    "اصل ۲۹ قانون اساسی حق تأمین اجتماعی را همگانی می‌داند.",
    "بانک مرکزی موظف است تسهیلات فرزندآوری را طبق قانون حمایت از خانواده و جوانی جمعیت بپردازد.",
    "خانواده واجد شرایط درخواست خود را در سامانه بانک مرکزی ثبت می‌کند؟"
  ].join("\n\n");
  const issues = assessWritingQuality({ title: "تولدها در یک دهه ۴۳ درصد کم شد", body }, "news");
  assert.ok(issues.includes("internal_filler"), issues.join(","));
  assert.ok(issues.includes("mismatched_unit"), issues.join(","));
});

test("writing standard demands connected fluent prose, not staccato fragments", () => {
  for (const format of ["news", "analytical_report"]) {
    const prompt = systemPromptForFormat(format);
    assert.match(prompt, /نه تکه‌تکه/);
    assert.match(prompt, /روایت پیوسته/);
    assert.match(prompt, /با صدای بلند/);
    assert.doesNotMatch(prompt, /جمله‌ها کوتاه و خوش‌خوان باشند/);
  }
  assert.doesNotMatch(drafts, /حداکثر سه جمله/);
  const fragmented = Array.from({ length: 6 }, (_, i) =>
    `این نکته شماره ${i + 1} در خبر امروز آمده است. وکیل آن را بررسی می‌کند.`).join("\n\n");
  const issues = assessWritingQuality({ title: "کانون‌های وکلا آثار برتر خود را می‌فرستند", body: fragmented }, "news");
  assert.ok(issues.includes("fragmented_prose"), issues.join(","));
});
