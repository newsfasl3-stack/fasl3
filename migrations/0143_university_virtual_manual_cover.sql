-- عکس دستی شهرام برای گزارش آموزش مجازی دانشگاه‌ها؛ قفل پایدار عکس دستی
UPDATE articles
SET image_url = 'https://faslesevom.ir/cover-university-virtual-students.jpg',
    image_alt = 'دانشجویان ایرانی با لپ‌تاپ و تلفن همراه در محوطه دانشگاه',
    image_credit = 'دبیر فصل سوم',
    image_license = 'عکس پیوست‌شده توسط دبیر',
    image_source_url = 'https://faslesevom.ir/cover-university-virtual-students.jpg',
    image_manual = 1,
    updated_at = '2026-12-18T09:10:00Z'
WHERE slug = 'university-virtual-classes-exams-bahman';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('report-0143-1',NULL,'article_image_updated','article','report-20261218-university-virtual','{"migration":"0143","image_manual":true,"cover":"cover-university-virtual-students.jpg"}');
