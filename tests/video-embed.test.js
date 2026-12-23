import test from "node:test";
import assert from "node:assert/strict";
import { parseVideoEmbedUrl, storedVideoEmbed } from "../src/video-embed.js";
import { articleVideoHtml } from "../src/home.js";

test("پیوندهای رایج درایو به پخش‌کننده رسمی برگردانده می‌شوند", () => {
  for (const raw of [
    "https://drive.google.com/file/d/1AbC_dEf-1234567890/view?usp=sharing",
    "https://drive.google.com/open?id=1AbC_dEf-1234567890",
    "https://docs.google.com/file/d/1AbC_dEf-1234567890/preview"
  ]) {
    const embed = parseVideoEmbedUrl(raw);
    assert.equal(embed.provider, "drive");
    assert.equal(embed.embedUrl, "https://drive.google.com/file/d/1AbC_dEf-1234567890/preview");
    assert.equal(embed.mime, "embed/drive");
  }
});

test("یوتیوب و ویمئو پشتیبانی و نشانی نامعتبر رد می‌شود", () => {
  assert.equal(parseVideoEmbedUrl("https://youtu.be/dQw4w9WgXcQ").embedUrl, "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  assert.equal(parseVideoEmbedUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3").provider, "youtube");
  assert.equal(parseVideoEmbedUrl("https://vimeo.com/123456789").embedUrl, "https://player.vimeo.com/video/123456789");
  assert.equal(parseVideoEmbedUrl("https://example.com/video.mp4"), null);
  assert.equal(parseVideoEmbedUrl("javascript:alert(1)"), null);
  assert.equal(parseVideoEmbedUrl("https://drive.google.com.evil.example/file/d/1AbC_dEf-1234567890/view"), null);
  assert.equal(parseVideoEmbedUrl("http://drive.google.com/file/d/1AbC_dEf-1234567890/view"), null);
});

test("صفحه خبر ویدیوی پیوندی را در قاب رسمی و داده دست‌کاری‌شده را هیچ‌جا پخش می‌کند", () => {
  const html = articleVideoHtml({ video_url: "https://drive.google.com/file/d/1AbC_dEf-1234567890/preview", video_mime: "embed/drive", video_caption: "توضیح" });
  assert.match(html, /<iframe src="https:\/\/drive\.google\.com\/file\/d\/1AbC_dEf-1234567890\/preview"/);
  assert.match(html, /allowfullscreen/);
  assert.equal(articleVideoHtml({ video_url: "https://evil.example/x", video_mime: "embed/drive" }), "");
  assert.equal(storedVideoEmbed("https://drive.google.com/file/d/1AbC_dEf-1234567890/view", "embed/drive"), null);
  assert.match(articleVideoHtml({ video_url: "https://faslesevom.ir/media-video/a.mp4", video_mime: "video/mp4" }), /<video /);
});
