-- پاک‌سازی موارد قدیمی صف بازبینی که مطلب مرتبط با آن‌ها قبلاً منتشر یا اصلاح‌شده است.
-- سابقه تصمیم‌ها حفظ می‌شود؛ فقط وضعیت صف با وضعیت واقعی مطلب همگام می‌شود.
UPDATE editorial_review_queue
SET status = 'published', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE status = 'manager_review'
  AND classification = 'manager_review'
  AND article_id IN (SELECT id FROM articles WHERE status IN ('published', 'corrected', 'archived'));
