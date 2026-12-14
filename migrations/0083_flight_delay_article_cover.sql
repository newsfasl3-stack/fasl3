-- Migration 0083: replace flight-delay article cover (Shahram, 14 Dec 2026:
-- «عکس مناسب نیست تغییر دهید»). Published cover was the branded generic
-- فصل سوم logo. New cover visually inspected: Mehrabad Airport runway with
-- parked passenger aircraft, control tower and Alborz mountains behind;
-- no people, no source-attribution writing on the image.
-- Photo: Standardwhale, Wikimedia Commons, CC BY-SA 4.0.

UPDATE articles SET
  image_url = 'https://commons.wikimedia.org/wiki/Special:FilePath/Mehrabad%20airport%20-%202024.jpg',
  image_alt = 'باند فرودگاه مهرآباد تهران با هواپیماهای مسافربری پارک‌شده و برج مراقبت',
  image_credit = 'Standardwhale',
  image_license = 'CC BY-SA 4.0',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Mehrabad_airport_-_2024.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-10364a88-96e7-4a1b-8f1c-de47a959d634' AND status = 'published';
