-- قاعده تازه شهرام (۲ دی ۱۴۰۵): عکس تولیدی خبر برای تناسب بیشتر با خبر،
-- کلیدواژه موضوع را روی عنصر طبیعی صحنه داشته باشد؛ نمونه او: خبر
-- اساسنامه شرکت‌ها با نوشته «اساسنامه شرکت‌ها» یا «سامانه کاتب» روی
-- مانیتور. عکس تازه دفتر ایرانی با مانیتوری است که «اساسنامه شرکت‌ها»
-- روی آن خوانا نوشته شده؛ نوشته پیش از پذیرش بصری بررسی شد. عکس قفل
-- می‌شود و نشانی و تاریخ انتشار خبر ثابت می‌ماند.
UPDATE articles
SET image_url = 'https://faslesevom.ir/cover-kateb-company-charter-inquiry-v2.jpg',
    image_alt = 'مانیتور دفتر شرکت با نوشته اساسنامه شرکت‌ها',
    image_source_url = 'https://faslesevom.ir/cover-kateb-company-charter-inquiry-v2.jpg',
    image_manual = 1,
    updated_at = '2026-12-23T11:12:00Z'
WHERE id = 'news-20261223-kateb-charter-inquiry';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('news-0209-1',NULL,'article_image_replaced','article','news-20261223-kateb-charter-inquiry','{"migration":"0209","change":"cover replaced per Shahram keyword-text rule: generated office scene, monitor displays exact readable Persian «اساسنامه شرکت‌ها», visually checked, image locked"}');
