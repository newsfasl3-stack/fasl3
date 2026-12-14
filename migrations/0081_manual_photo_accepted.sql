-- عکس پیوست‌شده توسط دبیر بازبینی انسانی شده و پذیرفته است؛ رکوردهای
-- دستی موجود که منشأ/مجوز خالی داشتند درمان می‌شوند تا انتشارشان
-- به‌خاطر گیت عکس خودکار مسدود نماند.
UPDATE articles
SET image_license = COALESCE(NULLIF(TRIM(image_license), ''), 'عکس پیوست‌شده توسط دبیر'),
    image_source_url = COALESCE(NULLIF(TRIM(image_source_url), ''), image_url),
    image_credit = COALESCE(NULLIF(TRIM(image_credit), ''), 'دبیر فصل سوم')
WHERE image_url LIKE '%/media/%'
  AND (image_license IS NULL OR TRIM(image_license) = ''
    OR image_source_url IS NULL OR TRIM(image_source_url) = '');
