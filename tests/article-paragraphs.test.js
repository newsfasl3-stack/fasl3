import test from "node:test";
import assert from "node:assert/strict";
import { paragraphizeText, paragraphizeHtml, splitSentences, normalizeBodyHtml } from "../src/paragraphs.js";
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


test("میان‌تیترهای Markdown در متن و بند HTML به h2 واقعی تبدیل می‌شوند", () => {
  assert.equal(normalizeBodyHtml("## عنوان نخست\\n\\nمتن توضیحی"), "<h2>عنوان نخست</h2>\\n<p>متن توضیحی</p>");
  assert.equal(normalizeBodyHtml("<p>متن پیشین</p><p>## <strong>عنوان دوم</strong></p><p>متن بعدی</p>"), "<p>متن پیشین</p><h2>عنوان دوم</h2><p>متن بعدی</p>");
  assert.match(paragraphizeHtml("<p>## <strong>عنوان سوم</strong></p><p>متن بعدی</p>"), /<h2>عنوان سوم<\\/h2>/);
});
