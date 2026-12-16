-- ربات تلگرام تحریریه خصوصی است: فقط شناسه‌های عددی ثبت‌شده در این جدول
-- (یا متغیر محیطی TELEGRAM_ALLOWED_USER_IDS) می‌توانند دستور بدهند.
CREATE TABLE IF NOT EXISTS telegram_authorized_users (
  telegram_user_id TEXT PRIMARY KEY,
  telegram_username TEXT,
  display_name TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
-- کاربرانی که پیش‌تر در گروه تحریریه ثبت‌شده سوژه برداشته‌اند، مجاز می‌مانند.
INSERT OR IGNORE INTO telegram_authorized_users (telegram_user_id, telegram_username, display_name, created_by)
SELECT DISTINCT telegram_user_id, telegram_username, NULL, 'migration-0119-seed'
FROM telegram_item_responses
WHERE telegram_user_id IS NOT NULL AND telegram_user_id <> '';
