-- Migration 0102: editor manual photos are pinned and protected.
-- Root cause: automatic image production could start from a stale article
-- snapshot, finish after the editor uploaded a photo, then overwrite the
-- manual cover (often with the generic logo) and delete its media row.
-- A durable flag, healed from existing manual markers/media, lets every
-- automatic writer refuse atomically. Manual media rows still present are
-- restored over generic/logo covers and over the two 0101 sweep covers
-- (Beirut/Kalabarg) if the editor had in fact attached his own photo.
ALTER TABLE articles ADD COLUMN image_manual INTEGER NOT NULL DEFAULT 0;

UPDATE articles SET image_manual = 1
WHERE COALESCE(image_license,'') LIKE '%عکس پیوست‌شده توسط دبیر%'
   OR COALESCE(image_credit,'') LIKE '%عکس پیوست‌شده توسط دبیر%'
   OR EXISTS (
     SELECT 1 FROM article_images ai
     WHERE ai.article_id = articles.id AND ai.created_by IS NOT NULL
       AND instr(COALESCE(articles.image_url,''), '/media/' || ai.storage_key) > 0
   );

-- Restore latest surviving editor-uploaded media where the current cover is
-- generic/logo, missing, or one of the 0101 sweep replacements.
UPDATE articles SET
  image_url = 'https://faslesevom.ir/media/' || (
    SELECT ai.storage_key FROM article_images ai
    WHERE ai.article_id = articles.id AND ai.created_by IS NOT NULL
    ORDER BY ai.created_at DESC LIMIT 1),
  image_source_url = 'https://faslesevom.ir/media/' || (
    SELECT ai.storage_key FROM article_images ai
    WHERE ai.article_id = articles.id AND ai.created_by IS NOT NULL
    ORDER BY ai.created_at DESC LIMIT 1),
  image_license = CASE WHEN COALESCE(image_license,'') LIKE '%عکس پیوست‌شده توسط دبیر%'
    THEN image_license ELSE 'عکس پیوست‌شده توسط دبیر' END,
  image_manual = 1,
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE EXISTS (
    SELECT 1 FROM article_images ai
    WHERE ai.article_id = articles.id AND ai.created_by IS NOT NULL)
  AND (
    image_url IS NULL OR TRIM(image_url) = ''
    OR image_url LIKE '%/og-image.jpg%'
    OR COALESCE(image_source_url,'') LIKE '%/og-image.jpg%'
    OR (slug IN ('draft-32ea407b-70fb-4c83-8271-8c3c2c9cd8e8',
                 'draft-765787b6-7a7f-4de1-86df-ae5d8b8076bb')
        AND image_url IN ('https://faslesevom.ir/cover-beirut-port-explosion.jpg',
                          'https://faslesevom.ir/cover-kalabarg-market.jpg'))
  );
