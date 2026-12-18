-- عکس دستی شهرام برای خبر کوچک شدن اقتصاد؛ قفل پایدار عکس دستی
UPDATE articles
SET image_url = 'https://faslesevom.ir/cover-iran-economy-contraction.jpg',
    image_alt = 'بازار و پرچم ایران در کنار اسکناس و دود؛ تصویر کوچک شدن اقتصاد',
    image_credit = 'دبیر فصل سوم',
    image_license = 'عکس پیوست‌شده توسط دبیر',
    image_source_url = 'https://faslesevom.ir/cover-iran-economy-contraction.jpg',
    image_manual = 1,
    updated_at = '2026-12-18T18:45:00Z'
WHERE slug = 'iran-economy-contraction-first-half-1405';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('report-0145-1',NULL,'article_image_updated','article','selected-20261218-economy-contraction','{"migration":"0145","image_manual":true,"cover":"cover-iran-economy-contraction.jpg"}');
