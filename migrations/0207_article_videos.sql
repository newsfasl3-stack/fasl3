-- ویدیوی پیوست‌شده توسط دبیر برای خبر/مطلب چندرسانه‌ای.
-- فایل تکه‌تکه در D1 ذخیره می‌شود (همان الگوی عکس‌ها) تا به فضای ذخیره‌سازی
-- پولی جدا نیاز نباشد؛ سقف بارگذاری در کد ۲۵ مگابایت است.
ALTER TABLE articles ADD COLUMN video_url TEXT;
ALTER TABLE articles ADD COLUMN video_mime TEXT;
ALTER TABLE articles ADD COLUMN video_caption TEXT;

CREATE TABLE IF NOT EXISTS article_videos (
  storage_key TEXT PRIMARY KEY,
  article_id TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_article_videos_article ON article_videos(article_id);

CREATE TABLE IF NOT EXISTS article_video_chunks (
  storage_key TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  video_data BLOB NOT NULL,
  PRIMARY KEY (storage_key, chunk_index)
);
