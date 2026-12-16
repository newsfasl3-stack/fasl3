import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const shell = readFileSync(new URL("../src/site-shell.js", import.meta.url), "utf8");

test("article cover frame is locked to 16/9 landscape", () => {
  // قاب جلد خودش نسبت ۱۶:۹ دارد و عکس داخلش با object-fit:cover پر می‌شود؛
  // عکس عمودی هم دیگر قاب بلند نمی‌سازد.
  assert.ok(home.includes(".article-cover{margin:18px 0 24px;aspect-ratio:16/9;"));
  assert.ok(home.includes(".article-cover img{display:block;width:100%;height:100%;aspect-ratio:16/9;object-fit:cover}"));
  assert.ok(home.includes('class="article-cover"><img'));
  assert.ok(home.includes('width="1280" height="720" fetchpriority="high"'));
});

test("cards and slider keep consistent image dimensions", () => {
  assert.ok(home.includes(".story-image{display:block;width:100%;flex:0 0 auto;"));
  assert.ok(home.includes("aspect-ratio:16/9;background:var(--soft)}.story-image img{width:100%;height:100%;object-fit:cover"));
  assert.ok(home.includes(".featured-slide>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover"));
  // هیچ تگ عکسی ابعاد تکراری ندارد.
  assert.ok(!home.includes('width="1280" height="720" width="1280"'));
  // بندانگشتی‌های ۴:۳ ابعاد هم‌نسبت با قابشان دارند.
  assert.ok(home.includes('width="104" height="78" loading="lazy"'));
  assert.ok(shell.includes('width="104" height="78" loading="lazy"'));
});
