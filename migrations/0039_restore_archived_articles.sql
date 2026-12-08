-- 0039: بازگردانی خبرهای بایگانی‌شده به انتشار عمومی.
-- به دستور شهرام (۸ دسامبر ۲۰۲۶): همه خبرهایی که پیش‌تر منتشر شده بودند و
-- قانون ۲۴ ساعته آن‌ها را بایگانی کرده بود، دوباره منتشر می‌شوند تا سایت
-- عمومی خالی نماند. فقط خبرهایی برمی‌گردند که پیش‌تر منتشر شده بودند
-- (published_at دارند)؛ خبرهایی که هرگز منتشر نشده‌اند دست نمی‌خورند.
-- توجه: این بازگردانی زمان انتشار را به اکنون می‌گذارد، پس قانون ۲۴ ساعته
-- دوباره پس از ۲۴ ساعت آن‌ها را بایگانی می‌کند، مگر اینکه مهلت نمایش
-- تغییر کند.

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT 'restore-24h-' || id, NULL, 'article_restored_24h', 'article', id,
  json_object('reason', 'بازگردانی خبر بایگانی‌شده به دستور مدیر', 'published_at', published_at)
FROM articles WHERE status = 'archived' AND published_at IS NOT NULL;

UPDATE articles
SET status = 'published',
    published_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status = 'archived' AND published_at IS NOT NULL;
