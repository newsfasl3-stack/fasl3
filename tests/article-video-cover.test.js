import test from "node:test";
import assert from "node:assert/strict";
import { articleCoverHtml, articleVideoHtml, cooperationFormIconHtml } from "../src/home.js";

test("خبر ویدیودار عکس جلد جدا ندارد و ویدیو رسانه نخست است", () => {
  const article = {
    title: "فراخوان همکاری",
    image_url: "https://faslesevom.ir/cover-cooperation-video-frame.jpg",
    image_alt: "قاب ویدیوی فراخوان همکاری",
    video_url: "https://faslesevom.ir/media-video/articles/x/y.mov",
    video_mime: "video/quicktime"
  };
  assert.equal(articleCoverHtml(article), "");
  const video = articleVideoHtml(article);
  assert.match(video, /<video /);
  assert.match(video, /poster="\/cover-cooperation-video-frame\.jpg"/);
});

test("خبر بدون ویدیو عکس جلد را نشان می‌دهد", () => {
  const html = articleCoverHtml({ title: "خبر", image_url: "https://faslesevom.ir/cover-x.jpg", image_alt: "عکس" });
  assert.match(html, /class="article-cover"><img/);
  assert.equal(articleCoverHtml({ title: "خبر" }), "");
});

test("پیوند فرم همکاری آیکن بزرگ قابل کلیک با برچسب کوتاه می‌شود", () => {
  const html = cooperationFormIconHtml('<p>متن خبر</p><p><a href="https://faslesevom.ir/cooperation" rel="nofollow noopener" target="_blank">فرم همکاری با فصل سوم</a></p>');
  assert.match(html, /class="cooperation-form-icon" href="https:\/\/faslesevom\.ir\/cooperation#form"/);
  assert.match(html, /<svg /);
  assert.match(html, /<span>فرم همکاری<\/span>/);
  assert.doesNotMatch(html, /فرم همکاری با فصل سوم<\/a>/);
  assert.equal(cooperationFormIconHtml("<p>بدون پیوند</p>"), "<p>بدون پیوند</p>");
});

test("برچسب ساده فرم همکاری در متن ساده هم آیکن می‌شود", () => {
  const html = cooperationFormIconHtml("<p>متن</p><p>فرم همکاری با فصل سوم</p>");
  assert.match(html, /class="cooperation-form-icon"/);
  assert.match(html, /<span>فرم همکاری<\/span>/);
});
