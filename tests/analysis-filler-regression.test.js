import test from "node:test";
import assert from "node:assert/strict";
import { assessLegalAnalysisRelevance, assessDraftQuality, draftBodyToHtml, ANALYSIS_ISSUE_LABELS_FA } from "../src/drafts.js";

// متن واقعی منتشرشده خبر لغو کنسرت‌ها (۲۳ آذر ۱۴۰۵) که شهرام گفت:
// «تحلیل حقوقی مناسب نیست و جملات فاقد معناست».
const concertFiller = `بر اساس گزارش خبرگزاری ایسنا، مقام مذکور اعلام کرده است که دولت به هیچ وجه لغو کنسرت‌هایی را که دارای مجوز قانونی هستند تأیید نمی‌کند و این روند را خلاف قانون می‌داند. این اظهارات در پی لغو برخی برنامه‌های هنری مطرح شده است که نگرانی‌هایی را برای هنرمندان و برگزارکنندگان ایجاد کرده و ابهاماتی را درباره اعتبار مجوزهای رسمی به همراه داشته است.

بررسی ابعاد این موضوع نشان می‌دهد که مجوزهای صادر شده از سوی مراجع ذی‌صلاح دارای اعتبار قانونی بوده و خدشه‌دار کردن آن‌ها بدون مستندات صریح قانونی می‌تواند مسئولیت‌هایی را متوجه عاملان کند. در این میان، نقش نهادهای ناظر و دستگاه‌های اجرایی این است که با نظارت مؤثر بر روند اجرای قوانین، از سلیقه‌گرایی جلوگیری کرده و از حقوق شهروندان و فعالان این حوزه صیانت کنند.

محدودیت‌های موجود در اطلاعات ارائه‌شده مانع از آن است که بتوان حکم قطعی درباره جزئیات پرونده‌های خاص صادر کرد و ارزیابی نهایی مست نیازمند دسترسی به جزئیات بیشتری است. پرسش اصلی این است که تا زمان رسیدن به نتیجه مطلوب و شفاف‌سازی کامل، نهادهای نظارتی چگونه و با چه ابزاری قرار است از تکرار این دست اقدامات جلوگیری کرده و حقوق آسیب‌دیدگان را تعیین تکلیف کنند؟`;

test("concert filler analysis is flagged on every defect", () => {
  const result = assessLegalAnalysisRelevance(concertFiller);
  assert.equal(result.ok, false);
  assert.ok(result.issues.includes("generic_filler"));
  assert.ok(result.issues.includes("missing_named_law"), "«خلاف قانون دانست» نام قانون نیست");
  assert.ok(result.issues.includes("missing_concrete_duty"), "«نهادهای ناظر» مبهم تکلیف مشخص نیست");
  assert.ok(result.issues.includes("forbidden_phrase"), "«پرسش اصلی این است» بدون «اکنون» هم ممنوع است");
  for (const code of result.issues) assert.ok(ANALYSIS_ISSUE_LABELS_FA[code], code);
});

test("rewritten concert analysis passes with named law and remedy", () => {
  const good = `مرجع صدور مجوز روشن است: ماده ۲۰ آیین‌نامه اماکن عمومی، اصلاحی هیئت وزیران در ۱۳ تیر ۱۳۹۵، صدور مجوز اجرای صحنه‌ای موسیقی را بر عهده وزارت فرهنگ و ارشاد اسلامی گذاشته و نیروی انتظامی موظف است فقط بررسی انتظامی و ترافیکی را ظرف ده روز انجام دهد. اصل ۹ قانون اساسی سلب آزادی‌های مشروع را ممنوع کرده و مجوز صادرشده برای برگزارکننده و خریدار بلیت حق مکتسبه ایجاد می‌کند. تصمیم لغو برنامه دارای مجوز در دیوان عدالت اداری قابل شکایت است و جبران خسارت مستند به عمل دولت بر پایه ماده ۱۱ قانون مسئولیت مدنی بر عهده دولت است. دولت پیگیری را به ابطال لغوهای بدون مستند می‌رساند یا فقط موضع‌گیری می‌کند؟`;
  assert.deepEqual(assessLegalAnalysisRelevance(good), { ok: true, issues: [] });
});

test("forbidden formula is stripped from stored body", () => {
  const html = draftBodyToHtml(concertFiller);
  assert.ok(!html.includes("پرسش اصلی این است"));
});

test("draft quality surfaces analysis defects for the editor", () => {
  const out = {
    title: "لغو کنسرت‌ها چه تبعاتی دارد و موضع دولت چیست؟",
    lead: "به گزارش فصل سوم، رییس دفتر رییس‌جمهور اعلام کرد لغو کنسرت‌های دارای مجوز خلاف قانون است.",
    body: concertFiller + "\n\n" + "این بند برای رساندن متن به حداقل واژه است و جزئیات زمینه رویداد، اثر آن بر هنرمندان، برگزارکنندگان و خریداران بلیت و واکنش دستگاه‌های مرتبط را با انتساب روشن به منابع خبری شرح می‌دهد تا متن کامل شود. ".repeat(3)
  };
  const quality = assessDraftQuality(out, { title: "لغو کنسرت‌ها" });
  assert.equal(quality.ok, false);
  assert.ok(quality.issues.includes("generic_filler"));
  assert.ok(quality.issues.includes("forbidden_phrase"));
});

test("vaccine analysis admitting no law is rejected on every missing element", () => {
  const weak = "در غیاب مکانیسم‌های حمایتی مشخص از سوی سازمان‌های بیمه‌گر، شهروندان کل مبلغ را شخصاً بپردازند. در داده‌های موجود، نام قانون خاص یا ماده قانونی مشخصی برای الزام بیمه‌ها ذکر نشده و راهکار اداری یا قانونی دیگری نیامده است، که لزوم بازنگری نهادهای مسئول در سیاست‌های حمایتی را دوچندان می‌کند.";
  const result = assessLegalAnalysisRelevance(weak);
  assert.equal(result.ok, false);
  for (const code of ["generic_filler","missing_exact_article","missing_specific_right","missing_responsible_authority","missing_citizen_route"]) assert.ok(result.issues.includes(code), code);
  const good = "حق برخورداری از خدمات بهداشتی و درمانی در اصل ۲۹ قانون اساسی آمده است. ماده ۱۰ قانون بیمه همگانی خدمات درمانی کشور تعیین حداقل شمول خدمات پزشکی و دارو را به پیشنهاد وزارت بهداشت، درمان و آموزش پزشکی، تأیید شورای عالی بیمه سلامت کشور و تصویب هیئت وزیران سپرده و ماده ۱۱ همان قانون خدمات بهداشتی شبکه وزارت بهداشت را رایگان دانسته است. بیمه‌شده تأمین اجتماعی نیز بر پایه ماده ۵۴ قانون تأمین اجتماعی از خدمات پزشکی و تحویل داروهای لازم بهره‌مند است؛ پس شهروند برای پوشش واکسن گروه پرخطر باید درخواست کتبی خود را به سازمان بیمه‌گر ارائه کند و پاسخ منفی را از مسیر اعتراض اداری پیگیری کند.";
  assert.deepEqual(assessLegalAnalysisRelevance(good), { ok: true, issues: [] });
});
