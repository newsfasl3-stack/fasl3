import test from "node:test";
import assert from "node:assert/strict";
import { proxiedImageUrl, FALLBACK_IMAGE_PATH } from "../src/image-proxy.js";

test("جلد نمایشی کارت تمیز می‌ماند و تصویر اشتراک برنددار وارد کارت نمی‌شود", () => {
  assert.equal(proxiedImageUrl("/media/articles/a/b.jpg"), "/media/articles/a/b.jpg");
  assert.equal(proxiedImageUrl("https://faslesevom.ir/cover-x.jpg"), "/cover-x.jpg");
  assert.equal(proxiedImageUrl("/share/some-slug.jpg?v=abc"), FALLBACK_IMAGE_PATH);
  assert.equal(proxiedImageUrl("https://faslesevom.ir/share/some-slug.jpg?v=abc"), FALLBACK_IMAGE_PATH);
  assert.equal(proxiedImageUrl("https://dlf.ir/share/some-slug.jpg"), FALLBACK_IMAGE_PATH);
});
