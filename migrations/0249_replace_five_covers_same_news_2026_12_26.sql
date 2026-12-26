-- جایگزینی عکس پنج مطلب ۵ دی ۱۴۰۵ با عکس هم‌خبر/جاری (دستور شهرام، ۶ دی ۱۴۰۵)
-- نشانی و تاریخ انتشار خبرها تغییر نمی‌کند؛ فقط جلد و فراداده عکس.
UPDATE articles SET
  image_url='https://faslesevom.ir/cover-state-companies-bonuses-jahangir-20261226.jpg',
  image_alt='اصغر جهانگیر، رئیس سازمان بازرسی کل کشور، در حال اعلام ارقام پاداش مدیران شرکت‌های زیان‌ده',
  image_credit='عکس هم‌خبر از اعلام ارقام پاداش مدیران شرکت‌های زیان‌ده، ۱۹ آبان ۱۴۰۵',
  image_license='editorial-same-news',
  image_source_url='https://snn.ir/fa/news/1486700/%D9%BE%D8%B1%D8%AF%D8%A7%D8%AE%D8%AA-104-%D9%85%DB%8C%D9%84%DB%8C%D8%A7%D8%B1%D8%AF-%D8%AA%D9%88%D9%85%D8%A7%D9%86-%D9%BE%D8%A7%D8%AF%D8%A7%D8%B4-%D8%A8%D9%87-%D9%85%D8%AF%DB%8C%D8%B1%D8%A7%D9%86-%D8%B4%D8%B1%DA%A9%D8%AA-%D9%87%D8%A7%DB%8C-%D8%B2%DB%8C%D8%A7%D9%86-%D8%AF%D9%87-%D8%AF%D9%88%D9%84%D8%AA%DB%8C-%D8%AF%D8%B1-%D8%B3%D8%A7%D9%84-1404',
  image_manual=1,
  updated_at='2026-12-26T12:30:00Z'
WHERE slug='state-loss-companies-managers-bonus-104-billion' AND status='published';

UPDATE articles SET
  image_url='https://faslesevom.ir/cover-thailand-passengers-kojaro-20261226.jpg',
  image_alt='مسافران ایرانی گرفتار در فرودگاه پوکت پس از لغو پرواز بازگشت به تهران',
  image_credit='عکس هم‌خبر مسافران ایرانی در فرودگاه پوکت، ۲۵ دسامبر ۲۰۲۶',
  image_license='editorial-same-news',
  image_manual=1,
  updated_at='2026-12-26T12:30:00Z'
WHERE slug='iranian-passengers-thailand-return-costs' AND status='published';

UPDATE articles SET
  image_url='https://faslesevom.ir/cover-itikaf-co-rouydad24-20261226.jpg',
  image_alt='نیروهای امدادی و آمبولانس کنار مسجد در حادثه مسمومیت معتکفان با مونوکسید کربن',
  image_credit='عکس هم‌خبر حادثه مسمومیت اعتکاف، ۲۴ دسامبر ۲۰۲۶',
  image_license='editorial-same-news',
  image_manual=1,
  updated_at='2026-12-26T12:30:00Z'
WHERE slug='itikaf-carbon-monoxide-heating-safety' AND status='published';

UPDATE articles SET
  image_url='https://faslesevom.ir/cover-environment-guards-khzdoe-20261226.jpg',
  image_alt='محیط‌بانان یگان حفاظت محیط‌زیست در برابر ساختمان سازمان حفاظت محیط‌زیست',
  image_credit='عکس جاری محیط‌بانان، اداره کل حفاظت محیط‌زیست خوزستان، ۷ آبان ۱۴۰۵',
  image_license='editorial-government',
  image_source_url='https://khzdoe.ir/image/Mataleb/afcddffa.jpg',
  image_manual=1,
  updated_at='2026-12-26T12:30:00Z'
WHERE slug='weapons-law-amendment-environment-guards-parliament' AND status='published';

UPDATE articles SET
  image_url='https://faslesevom.ir/cover-kalabarg-hamshahri-20261226.jpg',
  image_alt='کارت کالابرگ در کنار دستگاه کارت‌خوان فروشگاه',
  image_credit='عکس هم‌خبر کالابرگ؛ تصویر پیش‌تر در مهر ۱۴۰۵ منتشر و در خبر منابع کالابرگ ۱۴۰۶ بازنشر شده است',
  image_license='editorial-same-news-reused',
  image_source_url='https://www.hamshahrionline.ir/news/1097647/شارژ-سنگین-کالابرگ-برای-سال-بعد-جزئیات',
  image_manual=1,
  updated_at='2026-12-26T12:30:00Z'
WHERE slug='kalabarg-budget-1406-household-share' AND status='published';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('fix-0249-five-covers',NULL,'news_corrected','article','report-20261226-state-companies-bonuses','{"migration":"0249","fix":"five same-news cover replacements 2026-12-26","slugs":["state-loss-companies-managers-bonus-104-billion","iranian-passengers-thailand-return-costs","itikaf-carbon-monoxide-heating-safety","weapons-law-amendment-environment-guards-parliament","kalabarg-budget-1406-household-share"]}');
