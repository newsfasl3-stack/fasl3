-- برداشتن کلیپ «مدرک اول، نظر بعد؛ حدس جای مدرک را نمی‌گیرد» به دستور شهرام، ۶ دی ۱۴۰۵
-- («کلیپ را از سایت و اینستاگرام بردار») به علت کیفیت بد صدا؛ نسخه اصلاح‌شده صدا هم رد شد.
-- مطلب، ویدیوی میزبانی‌شده و تکه‌هایش حذف می‌شوند تا لینک کوتاه و صفحه مطلب دیگر آن را نشان ندهند.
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
WHERE article_id='clip-20261227-documents-first'
  AND status='sent' AND telegram_message_id IS NOT NULL AND deleted_at IS NULL;
DELETE FROM article_sources WHERE article_id='clip-20261227-documents-first';
DELETE FROM editorial_review_queue WHERE article_id='clip-20261227-documents-first';
DELETE FROM article_video_chunks WHERE storage_key='clip-20261227-documents-first.mp4';
DELETE FROM article_videos WHERE storage_key='clip-20261227-documents-first.mp4';
DELETE FROM articles WHERE id='clip-20261227-documents-first'
  AND slug='documents-first-guessing-no-substitute';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES ('delete-0254-documents-first-clip',NULL,'article_deleted','article','clip-20261227-documents-first','{"migration":"0254","slug":"documents-first-guessing-no-substitute","note":"Removed per Shahram 2026-12-27 due to bad clip audio quality; Instagram reel archived; WhatsApp queue entry blocked"}');
