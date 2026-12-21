-- دستور شهرام ۳۰ آذر ۱۴۰۵: تعویض عکس خبر معاهده ایران و روسیه و حذف خبر کانون قم
UPDATE articles
SET image_url = 'https://faslesevom.ir/cover-iran-russia-presidents-treaty.jpg',
    image_alt = 'رؤسای جمهور ایران و روسیه با پوشه اسناد معاهده در برابر پرچم‌های دو کشور',
    image_credit = 'دبیر فصل سوم',
    image_license = 'عکس پیوست‌شده توسط دبیر',
    image_source_url = 'https://faslesevom.ir/cover-iran-russia-presidents-treaty.jpg',
    image_manual = 1
WHERE slug = 'iran-russia-justice-treaty-unilateral-measures';
INSERT OR IGNORE INTO telegram_deletion_requests (id,article_id,chat_id,telegram_message_id)
SELECT 'tgdel-' || id, article_id, chat_id, telegram_message_id
FROM article_telegram_deliveries
WHERE article_id='news-20261221-bar-exam-1405-registration'
  AND status='sent' AND telegram_message_id IS NOT NULL AND deleted_at IS NULL;
DELETE FROM article_sources WHERE article_id='news-20261221-bar-exam-1405-registration';
DELETE FROM editorial_review_queue WHERE article_id='news-20261221-bar-exam-1405-registration';
DELETE FROM articles WHERE id='news-20261221-bar-exam-1405-registration'
  AND slug='bar-exam-1405-accepted-registration';
DELETE FROM sources WHERE id='src-bar-exam-1405-qombar-20261221';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('cover-0158-iran-russia',NULL,'article_image_updated','article','news-20261221-iran-russia-justice-treaty','{"migration":"0158","image_manual":true,"cover":"cover-iran-russia-presidents-treaty.jpg","note":"Cover changed per Shahram 2026-12-21"}'),
('delete-0158-qom-bar-news',NULL,'article_deleted','article','news-20261221-bar-exam-1405-registration','{"migration":"0158","slug":"bar-exam-1405-accepted-registration","note":"Deleted per Shahram 2026-12-21: خبر کانون قم رو هم حذف کن"}');
