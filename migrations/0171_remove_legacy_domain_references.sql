-- حذف کامل دامنه قدیمی (دستور شهرام، ۳۰ آذر ۱۴۰۵): نشانی‌های ذخیره‌شده
-- با دامنه پیشین به دامنه رسمی منتقل می‌شوند تا پس از برداشتن مسیرهای
-- دامنه قدیمی، عکس و پیوندی نشکند.
UPDATE articles SET
  image_url = replace(replace(image_url, 'https://www.dlf.ir', 'https://faslesevom.ir'), 'https://dlf.ir', 'https://faslesevom.ir'),
  image_source_url = replace(replace(image_source_url, 'https://www.dlf.ir', 'https://faslesevom.ir'), 'https://dlf.ir', 'https://faslesevom.ir'),
  lead = replace(replace(lead, 'https://www.dlf.ir', 'https://faslesevom.ir'), 'https://dlf.ir', 'https://faslesevom.ir'),
  body = replace(replace(body, 'https://www.dlf.ir', 'https://faslesevom.ir'), 'https://dlf.ir', 'https://faslesevom.ir')
WHERE image_url LIKE '%dlf.ir%' OR image_source_url LIKE '%dlf.ir%' OR lead LIKE '%dlf.ir%' OR body LIKE '%dlf.ir%';
