import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const freshness = "published_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-24 hours')";

// قاعده درست (دستور شهرام، ۸ دسامبر ۲۰۲۶): قانون ۲۴ ساعته فقط برای
// سوژه‌های خام و استفاده‌نشده رادار در پنل مدیریت است؛ خبر منتشرشده
// باید روی سایت عمومی بماند و هرگز به‌خاطر گذشت ۲۴ ساعت پنهان یا
// بایگانی نشود.

test("published news stays public regardless of age (no 24-hour window on articles)", () => {
  assert.ok(!home.includes(freshness), "homepage/article/desk queries must not filter published articles by 24 hours");
  assert.ok(!worker.includes(freshness), "sitemap/feed/share/analytics must not filter published articles by 24 hours");
  assert.doesNotMatch(worker, /UPDATE articles SET status='archived'/);
  assert.doesNotMatch(worker, /article_auto_archived/);
});

test("unused radar subjects older than 24 hours are deleted with an audit record", () => {
  assert.match(worker, /DELETE FROM radar_items WHERE status='new'/);
  assert.match(worker, /discovered_at < strftime\('%Y-%m-%dT%H:%M:%fZ','now','-24 hours'\)/);
  assert.match(worker, /radar_item_auto_deleted/);
  // فقط سوژه خامِ استفاده‌نشده: نه سوژه انتخاب‌شده، نه وارد گردش کار شده.
  assert.match(worker, /story_idea_id IS NULL/);
  assert.match(worker, /NOT EXISTS \(SELECT 1 FROM editorial_review_queue/);
  // پاک‌سازی سوژه هرگز به خبر منتشرشده یا آرشیو دست نمی‌زند.
  assert.doesNotMatch(worker, /DELETE\s+FROM\s+articles/i);
});
