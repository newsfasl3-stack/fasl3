import test from "node:test";
import assert from "node:assert/strict";
import { paragraphizeText, paragraphizeHtml, splitSentences, normalizeBodyHtml, promoteAnalyticalReportHeadings } from "../src/paragraphs.js";
import { draftBodyToHtml } from "../src/drafts.js";

const sentence = (n) => `جمله شماره ${n} درباره موضوع خبر و اثر آن بر مردم و حقوق شهروندان توضیح می‌دهد و جزئیات لازم را روشن می‌کند.`;
const longBlock = Array.from({ length: 12 }, (_, i) => sentence(i + 1)).join(" ") + " پرسش پایانی درباره نظارت و پاسخ‌گویی چیست؟";

test("متن یکپارچه بلند به بندهای خوانا شکسته می‌شود و واژه‌ای گم نمی‌شود", () => {
  const paragraphs = paragraphizeText(longBlock);
  assert.ok(paragraphs.length >= 4, `paragraphs=${paragraphs.length}`);
  assert.equal(paragraphs.join(" ").split(/\s+/).length, longBlock.split(/\s+/).length);
  assert.ok(paragraphs[paragraphs.length - 1].endsWith("؟"));
});

test("بندهای کوتاه موجود دست نمی‌خورند و نقطه اعشاری جمله را نمی‌شکند", () => {
  assert.deepEqual(paragraphizeText("بند نخست کوتاه است.\n\nبند دوم هم کوتاه است."), ["بند نخست کوتاه است.", "بند دوم هم کوتاه است."]);
  assert.equal(splitSentences("نرخ ۱.۵ درصد شد. جمله دوم آمد.").length, 2);
});

test("draftBodyToHtml متن بدون خط خالی را چند <p> می‌کند", () => {
  const html = draftBodyToHtml(longBlock);
  assert.ok((html.match(/<p>/g) || []).length >= 4);
});

test("paragraphizeHtml بند بلند منتشرشده را می‌شکند و بند کوتاه و پیونددار را نگه می‌دارد", () => {
  const html = paragraphizeHtml(`<p>${longBlock}</p><p>بند کوتاه.</p><p>${longBlock} <a href="https://example.com">پیوند</a></p>`);
  const paras = html.match(/<p>/g) || [];
  assert.ok(paras.length >= 6);
  assert.match(html, /<p>بند کوتاه\.<\/p>/);
  assert.match(html, /<a href="https:\/\/example\.com">پیوند<\/a>/);
  assert.equal(paragraphizeHtml(""), "");
});



test("میان‌تیترهای Markdown حتی با تگ strong به h2 تبدیل می‌شوند", () => {
  assert.equal(
    normalizeBodyHtml("<p>متن پیشین</p><p>## <strong>عنوان دوم</strong></p><p>متن بعدی</p>"),
    "<p>متن پیشین</p><h2>عنوان دوم</h2><p>متن بعدی</p>"
  );
  assert.equal(
    normalizeBodyHtml(`## عنوان نخست

متن توضیحی`),
    "<h2>عنوان نخست</h2>\n<p>متن توضیحی</p>"
  );
});

test("میان‌تیترهای بدون نشانه در گزارش تحلیلی منتشرشده تشخیص داده می‌شوند", () => {
  const html = [
    "<p>متن مقدمه‌ای که باید به شکل بند عادی باقی بماند و جمله کاملی است.</p>",
    "<p>تأیید نهایی متقاضی، پایان بررسی نیست؛ آغاز تعهد اجرایی است</p>",
    "<p>قانون چه چیزی را از دولت خواسته است؟</p>",
    "<p>زمین الحاق‌شده، هنوز خانه نیست</p>",
    "<p>این یک بند کوتاه معمولی است.</p>"
  ].join("");
  const out = promoteAnalyticalReportHeadings(html);
  assert.ok(out.includes("<h2>تأیید نهایی متقاضی، پایان بررسی نیست؛ آغاز تعهد اجرایی است</h2>"));
  assert.ok(out.includes("<h2>قانون چه چیزی را از دولت خواسته است؟</h2>"));
  assert.ok(out.includes("<h2>زمین الحاق‌شده، هنوز خانه نیست</h2>"));
  assert.ok(out.includes("<p>این یک بند کوتاه معمولی است.</p>"));
  assert.ok(out.includes("<p>متن مقدمه‌ای که باید به شکل بند عادی باقی بماند"));
});

test("میان‌تیتر با ### یا #### در ورود دستی h2 (بولد و سرمه‌ای) می‌شود، نه بند عادی", async () => {
  const { normalizeBodyHtml, paragraphizeHtml } = await import("../src/paragraphs.js");
  const para = "این بند نمونه برای آزمایش است و چند جمله دارد تا بند عادی دیده شود. جمله دوم هم اینجا آمده است.";
  for (const marker of ["##", "###", "####"]) {
    const stored = normalizeBodyHtml(`${para}\n\n${marker} قانون چه می‌گوید؟\n\n${para}`);
    assert.match(stored, /<h2>قانون چه می‌گوید؟<\/h2>/, marker);
    assert.doesNotMatch(stored, /#/, marker);
  }
  assert.match(paragraphizeHtml("<p>بند.</p><p>### میان‌تیتر</p><p>بند دوم.</p>"), /<h2>میان‌تیتر<\/h2>/);
  assert.match(normalizeBodyHtml("<p>بند.</p><p>### **میان‌تیتر**</p>"), /<h2>میان‌تیتر<\/h2>/);
});

test("میان‌تیتر دوکلمه‌ای بدون نشانه در گزارش تحلیلی h2 می‌شود ولی بند پایان‌یافته با نقطه نه", async () => {
  const { promoteAnalyticalReportHeadings } = await import("../src/paragraphs.js");
  const out = promoteAnalyticalReportHeadings("<p>سابقه قانونی</p><p>این یک بند کوتاه است.</p>");
  assert.match(out, /<h2>سابقه قانونی<\/h2>/);
  assert.match(out, /<p>این یک بند کوتاه است\.<\/p>/);
});
