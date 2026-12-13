import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");

test("homepage desk sections follow the automatic-publication structure", () => {
  // تازه‌ترین خبر منتشرشده هر بخش روی کارت همان بخش دیده می‌شود.
  assert.match(home, /AS latest_title/);
  assert.match(home, /AS latest_slug/);
  assert.match(home, /ORDER BY a\.published_at DESC,a\.id DESC LIMIT 1\) AS latest_title/);
  assert.ok(home.includes('class="desk-latest"'));
  // بخش خالی (بدون خبر منتشرشده) روی صفحه اصلی نمی‌آید و با انتشار نخست خودکار برمی‌گردد؛
  // «سایر اخبار» به دستور مدیر همیشه دیده می‌شود، حتی با شمار صفر و متن خالی صادقانه.
  assert.ok(home.includes('desks.filter((d) => Number(d.article_count) > 0 || d.code === "other")'));
  assert.ok(home.includes('"سایر اخبار"'));
  assert.ok(home.includes("هنوز خبری در این بخش منتشر نشده است."));
  assert.match(home, /'multimedia','world','other'/);
  // بخش‌های خبری پیش‌فرض بازند تا خبر تازه هر بخش در نگاه نخست دیده شود.
  assert.ok(home.includes('<details class="section wrap home-sec" id="desks" open>'));
  assert.ok(home.includes('<details class="section wrap home-sec" id="latest" open>'));
});

test("latest section and slider stay publish-date ordered", () => {
  assert.match(home, /ORDER BY a\.published_at DESC,a\.id DESC LIMIT 13/);
  assert.match(home, /WHERE a\.status='published' ORDER BY a\.published_at DESC LIMIT 5/);
});
