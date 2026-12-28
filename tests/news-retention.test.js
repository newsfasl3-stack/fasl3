import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const freshness = "published_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-24 hours')";
const freshness48 = "published_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-48 hours')";

// قاعده درست (دستور شهرام، ۸ دسامبر ۲۰۲۶): قانون انقضا فقط برای
// سوژه‌های خام و استفاده‌نشده رادار در پنل مدیریت است (پنجره نمایش و
// انقضا از ۲۲ آذر ۱۴۰۵ چهل‌وهشت ساعت است)؛ خبر منتشرشده
// باید روی سایت عمومی بماند و هرگز به‌خاطر گذشت زمان پنهان یا
// بایگانی نشود.

test("published news stays public regardless of age (no freshness window on articles)", () => {
  assert.ok(!home.includes(freshness), "homepage/article/desk queries must not filter published articles by 24 hours");
  assert.ok(!worker.includes(freshness), "sitemap/feed/share/analytics must not filter published articles by 24 hours");
  assert.ok(!home.includes(freshness48) && !worker.includes(freshness48), "the 48-hour radar window must never hide published articles");
  assert.doesNotMatch(worker, /UPDATE articles SET status='archived'/);
  assert.doesNotMatch(worker, /article_auto_archived/);
});

test("unused radar subjects older than 48 hours are deleted with an audit record", () => {
  assert.match(worker, /SELECT i\.id FROM radar_items i WHERE i\.status='new'/);
  assert.match(worker, /COALESCE\(NULLIF\(i\.published_at,''\),i\.discovered_at\) < /);
  assert.match(worker, /radar_item_auto_deleted/);
  // فقط سوژه خامِ استفاده‌نشده: نه سوژه انتخاب‌شده، نه وارد گردش کار شده.
  assert.match(worker, /story_idea_id IS NULL/);
  assert.match(worker, /NOT EXISTS \(SELECT 1 FROM editorial_review_queue/);
  // پاک‌سازی سوژه هرگز به خبر منتشرشده یا آرشیو دست نمی‌زند.
  assert.doesNotMatch(worker, /DELETE\s+FROM\s+articles/i);
});
