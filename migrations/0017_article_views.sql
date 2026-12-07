-- شمارش تجمیعی بازدید مطالب منتشرشده برای نمایش گزارش‌های پربازدید
CREATE TABLE IF NOT EXISTS article_views (
  article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE,
  view_count INTEGER NOT NULL DEFAULT 0 CHECK (view_count >= 0),
  last_viewed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_article_views_count ON article_views(view_count DESC, last_viewed_at DESC);
