-- عکس دستی تا ۴ مگابایت اجازه داشت اما byte_size به ۱ مگابایت محدود بود؛
-- PNG بزرگ با CHECK constraint رد می‌شد. سقف ردیف برداشته و داده تصویر
-- تکه‌تکه ذخیره می‌شود تا هر ردیف زیر سقف D1 بماند.
CREATE TABLE IF NOT EXISTS article_image_chunks (
  storage_key TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  image_data BLOB NOT NULL,
  PRIMARY KEY (storage_key, chunk_index)
);
ALTER TABLE article_images RENAME TO article_images_legacy_0106;
CREATE TABLE article_images (
  storage_key TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/jpeg','image/png','image/webp','image/gif','image/avif')),
  image_data BLOB NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0),
  created_at TEXT NOT NULL,
  created_by TEXT
);
INSERT INTO article_images (storage_key,article_id,mime_type,image_data,byte_size,created_at,created_by)
  SELECT storage_key,article_id,mime_type,image_data,byte_size,created_at,created_by FROM article_images_legacy_0106;
DROP TABLE article_images_legacy_0106;
CREATE INDEX IF NOT EXISTS idx_article_images_article_id ON article_images(article_id);
