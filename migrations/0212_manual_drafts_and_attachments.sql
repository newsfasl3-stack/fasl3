-- پیش‌نویس دستی کاربر: خبر/مقاله ناقص بدون ورود به گردش کار ذخیره می‌شود
-- تا بعداً عکس، ویدیو یا فایل پیوست به آن اضافه و منتشر شود.
ALTER TABLE articles ADD COLUMN manual_draft INTEGER NOT NULL DEFAULT 0;

-- فایل پیوست عمومی مطلب (سند، PDF و مانند آن)؛ تکه‌تکه در D1، همان الگوی عکس و ویدیو.
CREATE TABLE IF NOT EXISTS article_attachments (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_article_attachments_article ON article_attachments(article_id);

CREATE TABLE IF NOT EXISTS article_attachment_chunks (
  attachment_id TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,
  file_data BLOB NOT NULL,
  PRIMARY KEY (attachment_id, chunk_index)
);
