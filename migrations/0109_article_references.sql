-- منابع و مستندات اختیاری مقاله؛ خالی یعنی بخش نمایش داده نمی‌شود.
ALTER TABLE articles ADD COLUMN references_text TEXT;
-- انتقال مطلب آزادی اراده قراردادهای وکالت به بخش مقالات؛ نشانی قدیمی با ریدایرکت حفظ می‌شود.
UPDATE articles SET content_type='article' WHERE slug='azady-aradh-dr-ghrardadhay-vkalt-v-mrzhay-msyvlyt-antzamy-vkyl-0xwa4';
