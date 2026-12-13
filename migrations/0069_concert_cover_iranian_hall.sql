-- Migration 0069: replace irrelevant cover of the concert-cancellation article
-- (Shahram, 14 Dec 2026: «اخه این عکس چه ارتباطی به خبر داره. اولویت عکس‌های ایرانی بود»).
-- The old cover showed a foreign political press conference with Israeli/US
-- flags for a domestic ISNA concert article. New cover: Roudaki Hall
-- (Vahdat Hall), Tehran — Iranian concert hall, landscape, visually
-- verified, no people. Interior Vahdat Hall candidates contained audience
-- members and were rejected under the no-person rule.

UPDATE articles SET
  image_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/Roudaki_Hall.jpg/1280px-Roudaki_Hall.jpg',
  image_alt = 'تالار رودکی (وحدت) تهران؛ سالن کنسرت و رویدادهای موسیقی در ایران',
  image_credit = 'Tehran Pariroz',
  image_license = 'Public domain',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Roudaki_Hall.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-1a8456ca-8459-415f-96ea-a96e5c1ed575' AND status = 'published';
