-- حذف پست تلگرامی خبر: علامت حذف و درخواست حذف روی رکورد ارسال.
-- رکورد ارسال حذف نمی‌شود تا ارسال خودکار خبر را دوباره نفرستد.
ALTER TABLE article_telegram_deliveries ADD COLUMN deleted_at TEXT;
ALTER TABLE article_telegram_deliveries ADD COLUMN delete_requested_at TEXT;

-- دستور شهرام (۲۳ آذر ۱۴۰۵): پست خبر زمین‌خواری به‌خاطر عکس سکه‌های
-- پهلوی از تلگرام حذف شود. درخواست حذف ثبت می‌شود و چرخه زمان‌بندی‌شده
-- بعدی آن را با deleteMessage اجرا می‌کند.
UPDATE article_telegram_deliveries
SET delete_requested_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE status = 'sent'
  AND telegram_message_id IS NOT NULL
  AND deleted_at IS NULL
  AND article_id IN (
    SELECT id FROM articles
    WHERE slug = 'draft-7906e25e-bafc-4fbe-8265-ad11b1c79b28'
  );
