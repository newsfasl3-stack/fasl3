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
  assert.match(home, /'multimedia','world','daily-report','other'/);
  // بخش‌های خبری پیش‌فرض بازند تا خبر تازه هر بخش در نگاه نخست دیده شود.
  assert.ok(home.includes('<details class="section wrap home-sec" id="desks" open>'));
  assert.ok(home.includes('<details class="section wrap home-sec" id="latest" open>'));
  // پربازدیدترین گزارش‌ها هم پیش‌فرض باز است؛ کاربر می‌تواند دستی ببندد.
  assert.ok(home.includes('<details class="section wrap home-sec" id="popular" open>'));
});

test("latest section and slider stay publish-date ordered", () => {
  assert.match(home, /ORDER BY a\.published_at DESC,a\.id DESC LIMIT 12/);
  assert.match(home, /ROW_NUMBER\(\) OVER \(PARTITION BY a\.desk_id ORDER BY a\.published_at DESC,a\.id DESC\)/);
  assert.match(home, /desk_rank<=2 ORDER BY published_at DESC,id DESC/);
  assert.ok(home.includes('const slides = items.slice(0, 20);'));
});

test("desktop homepage grids have complete rows without orphan boxes", () => {
  // تازه‌ترین‌ها: ۱۲ خبر در ردیف‌های چهارتایی؛ پربازدیدها: ۱۶ خبر چهارتایی؛
  // بخش‌های خبری: شش باکس (پنج بخش + سایر اخبار) در یک ردیف دسکتاپ.
  assert.match(home, /\.news-grid\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(home, /\.popular-list\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(home, /\.desks\{display:grid;grid-template-columns:repeat\(6,minmax\(0,1fr\)\)/);
  assert.match(home, /ORDER BY v\.view_count DESC,v\.last_viewed_at DESC LIMIT 16/);
  // موبایل بدون تغییر: خبرها تک‌ستونه، پربازدیدها و بخش‌ها دو ستونه.
  assert.match(home, /@media\(max-width:600px\)[\s\S]*\.news-grid\{grid-template-columns:1fr\}/);
  assert.match(home, /\.popular-list\{grid-template-columns:1fr 1fr/);
  assert.match(home, /\.desks,\.desks:has\(>:nth-child\(7\)\),\.desks:has\(>:nth-child\(8\)\),\.desks:has\(>:nth-child\(9\)\)\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\);gap:8px\}/);
});

test("slider holds two latest per section incl daily-report and articles, deduped newest first", () => {
  assert.match(home, /desk_rank<=2/);
  assert.match(home, /'daily-report','other'/);
  assert.match(home, /essays\.slice\(0, 2\)/);
  assert.match(home, /desk_title: "مقالات"/);
  assert.match(home, /seenSlide/);
  assert.match(home, /items\.slice\(0, 20\)/);
});

test("articles box sits in desk grid with count, latest essay and /articles link", () => {
  assert.ok(home.includes('class="desk-card-title" href="/articles"><strong>مقالات</strong>'));
  assert.match(home, /AS total_count/);
  assert.ok(home.includes('href="/articles/${encodeURIComponent(latestEssay.slug)}"'));
  assert.ok(home.includes("deskCardList.splice(otherIdx, 0, articlesDeskCard)"));
  // هشت باکس در یک ردیف دسکتاپ و چهار ردیف دوتایی موبایل؛ نه باکس هم ردیف کامل.
  assert.match(home, /\.desks:has\(>:nth-child\(9\)\)\{grid-template-columns:repeat\(9,minmax\(0,1fr\)\)\}/);
});
