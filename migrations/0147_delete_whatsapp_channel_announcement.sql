-- حذف اطلاعیه کانال واتس‌اپ به دستور شهرام، ۲۷ آذر ۱۴۰۵ («نه اینو پاک کن»).
-- لینک کانال واتس‌اپ در شبکه‌های اجتماعی سایت می‌ماند؛ فقط خود اطلاعیه حذف می‌شود.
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
WHERE article_id='announcement-20261218-whatsapp-channel'
  AND status='sent' AND telegram_message_id IS NOT NULL AND deleted_at IS NULL;
DELETE FROM article_sources WHERE article_id='announcement-20261218-whatsapp-channel';
DELETE FROM editorial_review_queue WHERE article_id='announcement-20261218-whatsapp-channel';
DELETE FROM articles WHERE id='announcement-20261218-whatsapp-channel'
  AND slug='fasl-sevom-whatsapp-channel';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES ('delete-0147-whatsapp-announcement',NULL,'article_deleted','article','announcement-20261218-whatsapp-channel','{"migration":"0147","slug":"fasl-sevom-whatsapp-channel","note":"Deleted per Shahram; WhatsApp channel link kept in site socials"}');
