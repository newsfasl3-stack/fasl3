-- عکس ارسالی شهرام برای خبر معاهده ایران و روسیه، ۳۰ آذر ۱۴۰۵؛ قفل دستی
UPDATE articles
SET image_url = 'https://faslesevom.ir/cover-iran-russia-justice-ministry-meeting.jpg',
    image_alt = 'جلسه مقامات ایران و روسیه در وزارت دادگستری با پرچم‌های دو کشور روی میز مذاکره',
    image_credit = 'دبیر فصل سوم',
    image_license = 'عکس پیوست‌شده توسط دبیر',
    image_source_url = 'https://faslesevom.ir/cover-iran-russia-justice-ministry-meeting.jpg',
    image_manual = 1
WHERE slug = 'iran-russia-justice-treaty-unilateral-measures';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('cover-0159-iran-russia-shahram',NULL,'article_image_updated','article','news-20261221-iran-russia-justice-treaty','{"migration":"0159","image_manual":true,"cover":"cover-iran-russia-justice-ministry-meeting.jpg","note":"Shahram supplied cover 2026-12-21, bottom watermark strip cropped"}');
