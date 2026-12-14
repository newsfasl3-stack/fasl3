-- Migration 0087: replace housing-loan article cover (Shahram, 14 Dec 2026:
-- «عکس این خبر رو هم تغییر بده»). Published cover was a 10,000-rial
-- banknote with English text. New cover visually inspected: dense
-- residential apartment buildings on a Tehran hillside; no people and no
-- source-attribution writing or watermark on the image, so publishable
-- under Shahram's photo rule (14 Dec 2026).

UPDATE articles SET
  image_url = 'https://baztab.ir/wp-content/uploads/2019/10/39-43.jpg',
  image_alt = 'ساختمان‌های مسکونی متراکم در دامنه‌های تهران',
  image_credit = '',
  image_license = '',
  image_source_url = 'https://baztab.ir/wp-content/uploads/2019/10/39-43.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'economic-resilience-package-housing-loan' AND status = 'published';
