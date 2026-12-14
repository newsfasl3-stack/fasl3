-- Migration 0091: replace the 4 remaining low-quality covers found by the
-- archive audit (Shahram, 14 Dec 2026: replace irrelevant/low-quality
-- covers; quality floor in PR #402). New covers visually inspected:
-- relevant and recognizable at a glance, at least 1280px wide, sharp,
-- no source-attribution writing or watermark on the image.

-- اظهارنامه رسمی: پاکت مهر و موم‌شده با قلم روی میز، ۱۵۳۶×۱۰۲۴
UPDATE articles SET image_url = 'https://satha.co.uk/_next/image?url=%2Fimages%2Fservice-wills-probate.png&w=3840&q=75', image_alt = 'پاکت نامه رسمی مهر و موم‌شده و قلم روی میز', image_credit = '', image_license = '', image_source_url = 'https://satha.co.uk/_next/image?url=%2Fimages%2Fservice-wills-probate.png&w=3840&q=75', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug = 'editorial-draft-education-08' AND status = 'published';

-- وام ودیعه مسکن: برج‌های مسکونی و برج میلاد تهران، ۱۲۸۰×۷۲۰
UPDATE articles SET image_url = 'https://cdn2.tala.ir/content/thumb/tumbnail1280x720/content/post-img/202504/186649-551927.jpg', image_alt = 'برج‌های مسکونی تهران و برج میلاد', image_credit = '', image_license = '', image_source_url = 'https://cdn2.tala.ir/content/thumb/tumbnail1280x720/content/post-img/202504/186649-551927.jpg', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug = 'economic-resilience-package-housing-loan' AND status = 'published';

-- مالیات کسب‌وکارهای کوچک: ماشین‌حساب و دفتر روی میز، ۲۹۴۰×۱۹۶۰
UPDATE articles SET image_url = 'https://static.vecteezy.com/system/resources/previews/008/643/223/large_2x/top-view-office-desk-with-calculator-pen-eyeglasses-blank-notebook-and-coffee-cup-on-wood-table-background-workspace-or-home-office-with-copy-space-for-text-concept-free-photo.jpg', image_alt = 'ماشین‌حساب، دفتر و قلم روی میز کار', image_credit = '', image_license = '', image_source_url = 'https://static.vecteezy.com/system/resources/previews/008/643/223/large_2x/top-view-office-desk-with-calculator-pen-eyeglasses-blank-notebook-and-coffee-cup-on-wood-table-background-workspace-or-home-office-with-copy-space-for-text-concept-free-photo.jpg', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug = 'editorial-draft-economy-03' AND status = 'published';

-- حقوق سهام‌دار اقلیت: سهامدار در برابر تابلوی بورس اوراق بهادار تهران، ۱۲۸۰×۸۰۱
UPDATE articles SET image_url = 'https://eghtesaad24.ir/files/fa/news/1399/12/9/162791_487.jpg', image_alt = 'سهامدار در برابر تابلوی معاملات بورس اوراق بهادار تهران', image_credit = '', image_license = '', image_source_url = 'https://eghtesaad24.ir/files/fa/news/1399/12/9/162791_487.jpg', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug = 'editorial-draft-economy-08' AND status = 'published';
