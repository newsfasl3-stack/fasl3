-- دستور شهرام (۲ دی ۱۴۰۵): بند استناد قانونی تحمیلی از خبر معرفی دو کتاب
-- حذف شود؛ خبر اطلاع‌رسانی لازم نیست مستند به قانون شود. نشانی، تاریخ
-- انتشار و عکس قفل‌شده دست نمی‌خورند.
UPDATE articles
SET body = replace(body, '<p>اهمیت چنین کتاب‌هایی برای حق مردم روشن است. اصل سی‌وچهارم قانون اساسی دادخواهی را حق مسلم هر فرد می‌داند و اصل یکصدوشصت‌ویکم، دیوان عالی کشور را برای نظارت بر اجرای صحیح قوانین در محاکم و ایجاد وحدت رویه قضایی پیش‌بینی کرده است؛ فرجام‌خواهی، راه رسیدن پرونده به همین نظارت عالی است.</p>' || char(10), ''),
    updated_at = '2026-12-23T11:05:00Z'
WHERE id = 'news-20261223-criminal-appeal-books';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('news-0208-1',NULL,'news_edited','article','news-20261223-criminal-appeal-books','{"migration":"0208","change":"removed forced legal-citation paragraph per Shahram rule: informational news, especially book introductions, need not be grounded in law"}');
