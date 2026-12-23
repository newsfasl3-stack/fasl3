-- آوردن ویدیو از پیوند اشتراک (iCloud/Drive/فضای فایل) در پس‌زمینه سرور:
-- دبیر پیوند را می‌گذارد و می‌رود؛ کرون دقیقه‌ای فایل را تکه‌تکه می‌گیرد
-- و به پیش‌نویس/خبر وصل می‌کند تا روی صفحه نماند.
CREATE TABLE IF NOT EXISTS article_video_imports (
  import_id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL,
  source_url TEXT NOT NULL,
  final_url TEXT,
  storage_key TEXT NOT NULL,
  mime_type TEXT,
  byte_size INTEGER,
  fetched_bytes INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'queued',
  caption TEXT,
  error TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_article_video_imports_status ON article_video_imports(status, created_at);
CREATE INDEX IF NOT EXISTS idx_article_video_imports_article ON article_video_imports(article_id, created_at DESC);
