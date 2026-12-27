-- برداشتن کلیپ «سؤال کوچیک ساعت ۱۱ شب، گاهی پرونده‌ای بزرگ است» به دستور شهرام، ۶ دی ۱۴۰۵
-- («پاکش کن» و سپس «هم سایت هم اینستاگرام»)؛ ریلز اینستاگرام DhcqZL7uW7R آرشیو شد.
-- این کلیپ از پنل منتشر شده و رویداد انتشار مالی (fin_publish_events) با
-- ON DELETE RESTRICT و تریگر حذف‌ناپذیری به آن وصل است؛ حذف فیزیکی ردیف مقاله
-- سابقه مالی را می‌شکند و مجاز نیست. پس مطلب بایگانی می‌شود (از همه خروجی‌های
-- عمومی: صفحه مطلب، لینک کوتاه 05f4cf، چندرسانه‌ای، صفحه اصلی و sitemap حذف
-- می‌شود، چون همه فقط status='published' را می‌خوانند) و ویدیو، تکه‌هایش و
-- کاور حذف می‌شوند تا فایل‌ها هم 404 بدهند و هرگز دوباره منتشر نشود.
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
UPDATE articles
SET status='archived', video_url=NULL, video_mime=NULL, video_caption=NULL,
    image_url=NULL, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug='sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES ('delete-0255-late-night-question-clip',NULL,'article_deleted','article','sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2','{"migration":"0255","slug":"sval-kvchyk-saat-11-shb-gahy-prvndh-ay-bzrg-ast-ns2j2","short":"05f4cf","note":"Removed per Shahram 2026-12-27 from site and Instagram; reel DhcqZL7uW7R archived; article archived and media deleted because fin_publish_events RESTRICT prevents hard delete; never repost"}');
