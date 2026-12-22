-- عکس ارسالی شهرام روی مطلب خشکسالی، ۱ دی ۱۴۰۵؛ تیتر و نشانی و تاریخ انتشار ثابت می‌ماند و عکس قفل دستی است
UPDATE articles
SET image_url = 'https://faslesevom.ir/cover-drought-cracked-earth.jpg',
    image_alt = 'زمین خشک و ترک‌خورده در خشکسالی زیر آفتاب',
    image_credit = 'عکس ارسالی شهرام مختاری',
    image_license = 'Editor-supplied',
    image_source_url = 'https://faslesevom.ir/cover-drought-cracked-earth.jpg',
    image_manual = 1
WHERE slug = 'fratr-az-khshksaly-chra-bhran-ab-ayran-malvl-hkmrany-nakaramd-ast' AND status = 'published';
