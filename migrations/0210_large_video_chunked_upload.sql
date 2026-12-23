-- بارگذاری تکه‌تکه و ادامه‌پذیر ویدیوی بزرگ (تا ۳۰۰ مگابایت).
-- هر تکه ۴ مگابایتی جدا می‌رسد و در article_video_chunks ذخیره می‌شود؛
-- این جدول وضعیت نشست بارگذاری را نگه می‌دارد تا قطع اینترنت یا بستن
-- صفحه، کاربر را مجبور به شروع از صفر نکند.
CREATE TABLE IF NOT EXISTS article_video_uploads (
  upload_id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  total_chunks INTEGER NOT NULL,
  caption TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_article_video_uploads_article ON article_video_uploads(article_id);
