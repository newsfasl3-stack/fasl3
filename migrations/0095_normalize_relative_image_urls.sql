-- جلدهای تولیدشده با نشانی نسبی (/cover-….jpg) ذخیره شده بودند و
-- ذخیره ویرایش خبر را با خطای «نشانی تصویر باید HTTPS باشد» متوقف
-- می‌کردند. نشانی نسبی خود سایت به نشانی کامل دامنه اصلی تبدیل می‌شود.
UPDATE articles SET image_url = 'https://faslesevom.ir' || image_url
  WHERE image_url LIKE '/%' AND image_url NOT LIKE '//%';
UPDATE articles SET image_source_url = 'https://faslesevom.ir' || image_source_url
  WHERE image_source_url LIKE '/%' AND image_source_url NOT LIKE '//%';
