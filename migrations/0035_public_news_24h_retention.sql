-- مهلت نمایش عمومی خبرها: ۲۴ ساعت از زمان انتشار
-- سابقه خبرها و نسخه‌های تحریریه حفظ می‌شود؛ فقط وضعیت مطالب منقضی‌شده به archived تغییر می‌کند.

CREATE INDEX IF NOT EXISTS idx_articles_publication_freshness
  ON articles(status, published_at DESC);

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'auto-expire-24h-' || id,
  NULL,
  'article_auto_archived',
  'article',
  id,
  json_object(
    'reason', CASE
      WHEN published_at IS NULL THEN 'زمان انتشار ثبت نشده و امکان احراز مهلت نمایش وجود ندارد'
      ELSE 'بیش از ۲۴ ساعت از انتشار گذشته است'
    END,
    'published_at', published_at
  )
FROM articles
WHERE status='published'
  AND (published_at IS NULL OR published_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-24 hours'));

UPDATE articles
SET status='archived',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE status='published'
  AND (published_at IS NULL OR published_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-24 hours'));
