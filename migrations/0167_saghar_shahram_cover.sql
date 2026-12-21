-- جلد فاخر تولیدشده برای مطلب سامانه ثبت ادعا به دستور شهرام، ۳۰ آذر ۱۴۰۵؛ قفل دستی
UPDATE articles
SET image_url = 'https://faslesevom.ir/cover-saghar-claim-registration-luxury.jpg',
    image_alt = 'میز فاخر با لپ‌تاپ سامانه ثبت ادعا، ماکت خانه، سند مالکیت حدنگار سبز، برگه ثبت ادعا، چکش قاضی و کلید خانه',
    image_credit = 'تصویر تولیدشده برای فصل سوم',
    image_license = 'AI-generated',
    image_source_url = 'https://faslesevom.ir/cover-saghar-claim-registration-luxury.jpg',
    image_manual = 1
WHERE slug = 'saghar-claim-registration-which-claims';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('cover-0167-saghar-luxury',NULL,'article_image_updated','article','news-20261221-saghar-claim-registration','{"migration":"0167","image_manual":true,"cover":"cover-saghar-claim-registration-luxury.jpg","note":"Shahram ordered beautiful luxurious object-scene cover instead of repetitive man-and-woman covers 2026-12-21"}');
