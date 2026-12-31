import test from "node:test";
import assert from "node:assert/strict";
import { attachRelevantImageWithResult, coverKeywordPhrase, extractOgImage } from "../src/images.js";
import { normalizeVisualVerdict } from "../src/image-vision.js";

const verdict = (overrides = {}) => ({
  description_fa: "موضوع خبر در تصویر دیده می‌شود",
  reason_fa: "مرتبط و تشخیص‌پذیر است",
  visible_text_fa: "",
  relevant: true,
  recognizable_at_glance: true,
  persons_present: false,
  person_is_subject: false,
  child_face_present: false,
  unveiled_woman_present: false,
  watermark_or_logo_present: false,
  persian_phrase_exact: false,
  flags_present: false,
  prominent_text_present: false,
  screenshot_or_document: false,
  sensitive_content: false,
  ...overrides
});

test("generated cover phrase favors the news subject over a quoted official's name", () => {
  assert.equal(
    coverKeywordPhrase("سردار کریمی از راه‌اندازی کلانتری‌های هوشمند خبر داد"),
    "کلانتری‌های هوشمند"
  );
  assert.equal(
    coverKeywordPhrase("راه‌اندازی سامانه خدمات غیرحضوری قضایی آغاز شد"),
    "سامانه خدمات غیرحضوری قضایی"
  );
});

test("generated cover needs exact legible Persian phrase", () => {
  const base = verdict({ prominent_text_present: true });
  assert.equal(
    normalizeVisualVerdict(base, { expectedPersianPhrase: "سند رسمی" }).rejection,
    "visual_persian_phrase"
  );
  assert.equal(
    normalizeVisualVerdict(
      { ...base, persian_phrase_exact: true, visible_text_fa: "سند رسمي" },
      { expectedPersianPhrase: "سند رسمی" }
    ).accepted,
    true
  );
});

test("watermark, child face and non-subject person are rejected; subject person passes", () => {
  assert.equal(normalizeVisualVerdict(verdict({ watermark_or_logo_present: true })).rejection, "visual_watermark");
  assert.equal(normalizeVisualVerdict(verdict({ child_face_present: true })).rejection, "visual_child_face");
  assert.equal(
    normalizeVisualVerdict(verdict({ persons_present: true }), { allowPersonSubject: true }).rejection,
    "visual_person"
  );
  assert.equal(
    normalizeVisualVerdict(
      verdict({ persons_present: true, person_is_subject: true }),
      { allowPersonSubject: true }
    ).accepted,
    true
  );
});

test("og:image extraction resolves relative same-news photo", () => {
  assert.equal(
    extractOgImage('<meta property="og:image" content="/img/a.jpg">', "https://example.ir/news/1"),
    "https://example.ir/img/a.jpg"
  );
  assert.equal(extractOgImage("<html></html>", "https://example.ir/news/1"), null);
});

test("manual locked photo is returned unchanged and never replaced", async () => {
  const article = {
    id: "manual-1",
    title: "خبر با عکس دستی شهرام",
    lead: "متن خبر",
    image_url: "https://faslesevom.ir/media/articles/manual-1/manual.jpg",
    image_manual: 1,
    image_license: "عکس پیوست‌شده توسط دبیر",
    source_item_url: "https://example.ir/news/1"
  };
  const result = await attachRelevantImageWithResult(
    { DB: { prepare: () => { throw new Error("must not touch db"); } } },
    article,
    ["court building"],
    ""
  );
  assert.equal(result.ok, true);
  assert.equal(result.image.imageUrl, article.image_url);
  assert.equal(result.image.fallbackKind, "editor_manual");
});
