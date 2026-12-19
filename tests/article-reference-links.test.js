import test from "node:test";
import assert from "node:assert/strict";
import { renderReferencesHtml } from "../src/home.js";

test("renders a source name as a clickable HTTPS link", () => {
  const html = renderReferencesHtml("خبرگزاری ایلنا؛ https://www.ilna.ir/fa/tiny/news-1881219");
  assert.ok(html.includes('<h2>منابع و مستندات</h2>'));
  assert.ok(html.includes('href="https://www.ilna.ir/fa/tiny/news-1881219"'));
  assert.ok(html.includes(">خبرگزاری ایلنا</a>"));
});

test("keeps unsafe URLs as escaped text and does not create links", () => {
  const html = renderReferencesHtml('منبع؛ javascript:alert(1) <script>alert("x")</script>');
  assert.ok(!html.includes("href="));
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
});

test("supports multiple sources in separate paragraphs", () => {
  const html = renderReferencesHtml("خبرگزاری ایلنا؛ https://www.ilna.ir/1\n\nخبرگزاری مهر؛ https://www.mehrnews.com/2");
  assert.equal((html.match(/class="reference-link"/g) || []).length, 2);
  assert.equal((html.match(/<p>/g) || []).length, 2);
});
