-- Migration 0073: remove irrelevant Pahlavi gold-coins cover from the
-- land-grabbing article (Shahram, 14 Dec 2026: «عکس رو حذف کن»).
-- Root cause: the gold topic pattern matched «طلا» inside «اطلاعات»
-- (وزارت ارتباطات و فناوری اطلاعات), so a land-management article was
-- treated as a coin-market article. Replacement is a visually inspected
-- Iranian aerial photograph of agricultural land parcels in Zaveh County,
-- Razavi Khorasan: patchwork fields and dirt roads seen from above, a
-- village and hills in the distance; no people, no text.

UPDATE articles SET
  image_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1c/Fields_of_Zaveh_County.jpg/1280px-Fields_of_Zaveh_County.jpg',
  image_alt = 'نمای هوایی قطعات زمین کشاورزی شهرستان زاوه؛ مرز قطعات اراضی از بالا دیده می‌شود',
  image_credit = 'Behnam Minaei',
  image_license = 'CC BY-SA 4.0',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Fields_of_Zaveh_County.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-7906e25e-bafc-4fbe-8265-ad11b1c79b28' AND status = 'published';
