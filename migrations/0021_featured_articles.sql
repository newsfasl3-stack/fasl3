CREATE TABLE IF NOT EXISTS featured_articles (
  article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE,
  position INTEGER NOT NULL UNIQUE CHECK(position BETWEEN 1 AND 5),
  selected_by TEXT,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_featured_articles_position ON featured_articles(position);
