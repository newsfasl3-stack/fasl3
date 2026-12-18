-- حذف گزارش بازنشستگان داوود محمدی به دستور شهرام، ۲۷ آذر ۱۴۰۵.
-- درخواست حذف پیام‌های تلگرامی پیش از حذف مقاله در جدول مستقل ثبت می‌شود
-- تا cascade حذف مقاله، امکان deleteMessage را از بین نبرد.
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
WHERE article_id='report-20261218-retirees-livelihood'
  AND status='sent' AND telegram_message_id IS NOT NULL AND deleted_at IS NULL;
DELETE FROM article_sources WHERE article_id='report-20261218-retirees-livelihood';
DELETE FROM editorial_review_queue WHERE article_id='report-20261218-retirees-livelihood';
DELETE FROM articles WHERE id='report-20261218-retirees-livelihood'
  AND slug='retirees-livelihood-allowance-3-million';
DELETE FROM sources WHERE id IN ('src-retirees-allowance-isna-20261218','src-retirees-allowance-eghtesad-20261218');
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES ('delete-0141-retirees-report',NULL,'article_deleted','article','report-20261218-retirees-livelihood','{"migration":"0141","slug":"retirees-livelihood-allowance-3-million","note":"Deleted per Shahram; telegram deletion requests preserved independently"}');
