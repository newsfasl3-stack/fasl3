-- Migration 0068: replace irrelevant cover of the internet-tariff article
-- (Shahram, 14 Dec 2026: «عکس نامربوط است» و «سایز آن نیز نامناسب است»).
-- The old cover was a screenshot of a US court PACER document list.
-- New cover: telecommunications tower parabolic antennas, landscape,
-- visually verified, no people. Iranian Milad Tower candidates were too
-- distant, contained people/watermark, or did not show the tower, so the
-- clearly relevant licensed telecom photo wins over a weak Iranian one.

UPDATE articles SET
  image_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/dc/Parabolic_antennas_on_a_telecommunications_tower_on_Willans_Hill.jpg/1280px-Parabolic_antennas_on_a_telecommunications_tower_on_Willans_Hill.jpg',
  image_alt = 'آنتن‌های سهموی برج مخابراتی؛ زیرساخت ارتباطات و اینترنت',
  image_credit = 'Bidgee',
  image_license = 'CC BY-SA 2.5 au',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Parabolic_antennas_on_a_telecommunications_tower_on_Willans_Hill.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-66592249-73d0-485a-bbdb-39b337164192' AND status = 'published';
