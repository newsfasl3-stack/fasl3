-- برداشتن کلیپ «سؤال کوچیک ساعت ۱۱ شب، گاهی پرونده‌ای بزرگ است» به دستور شهرام، ۶ دی ۱۴۰۵
-- («پاکش کن» و سپس «هم سایت هم اینستاگرام»)؛ ریلز اینستاگرام DhcqZL7uW7R آرشیو شد.
-- مطلب، ویدیوی میزبانی‌شده، تکه‌های ویدیو و کاور حذف می‌شوند تا لینک کوتاه 05f4cf
-- و صفحه مطلب دیگر آن را نشان ندهند و هرگز دوباره منتشر نشود.
CREATE TABLE IF NOT EXISTS telegram_deletion_requests (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL,
  chat_id TEXT NOT NULL,
  telegram_message_id INTEGER NOT NULL,
  deleted_at TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(chat_id, telegram_message_id)
);
INSERT OR IGNORE INTO telegram_deletion_requests (id,article_id,chat_id,telegram_message_id)
SELECT 'tgdel-' || id, article_id, chat_id, telegram_message_id
FROM article_telegram_deliveries
WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2')
  AND status='sent' AND telegram_message_id IS NOT NULL AND deleted_at IS NULL;
DELETE FROM article_sources
WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2');
DELETE FROM editorial_review_queue
WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2');
DELETE FROM featured_articles
WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2');
DELETE FROM article_views
WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2');
DELETE FROM article_video_chunks
WHERE storage_key IN (
  SELECT storage_key FROM article_videos
  WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2')
);
DELETE FROM article_videos
WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2');
DELETE FROM article_image_chunks
WHERE storage_key IN (
  SELECT storage_key FROM article_images
  WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2')
);
DELETE FROM article_images
WHERE article_id IN (SELECT id FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2');
DELETE FROM articles WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES ('delete-0255-late-night-question-clip',NULL,'article_deleted','article','sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2','{"migration":"0255","slug":"sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2","short":"05f4cf","note":"Removed per Shahram 2026-12-27 from site and Instagram; reel DhcqZL7uW7R archived; never repost"}');
