-- Migration 0093: اظهارنامه رسمی cover. The Russian postal-envelope pin in
-- src/image-plan.js kept reverting the migration-set cover in the scheduled
-- image sweep (Shahram, 14 Dec 2026: «تصویر بی‌ارتباط است»). The pin is
-- removed in this PR; this migration sets the visually inspected relevant
-- cover: sealed official envelope with pen on a desk, 1920x1080, sharp,
-- no people, no foreign text/stamps/portraits, no source-attribution writing.
UPDATE articles SET image_url = 'https://a.storyblok.com/f/252228/1920x1080/7df77aa030/what-you-should-say-in-your-resignation-letter.jpg', image_alt = 'پاکت نامه رسمی مهرشده و قلم روی میز', image_credit = '', image_license = '', image_source_url = 'https://a.storyblok.com/f/252228/1920x1080/7df77aa030/what-you-should-say-in-your-resignation-letter.jpg', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE slug = 'editorial-draft-education-08' AND status = 'published';
