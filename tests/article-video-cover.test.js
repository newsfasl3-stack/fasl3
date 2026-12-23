import test from "node:test";
import assert from "node:assert/strict";
import { articleCoverHtml, articleVideoHtml } from "../src/home.js";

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
