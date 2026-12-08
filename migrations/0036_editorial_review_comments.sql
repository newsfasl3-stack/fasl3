CREATE TABLE IF NOT EXISTS editorial_review_comments (
  id TEXT PRIMARY KEY,
  queue_id TEXT NOT NULL REFERENCES editorial_review_queue(id) ON DELETE CASCADE,
  article_id TEXT REFERENCES articles(id) ON DELETE SET NULL,
  author_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 2000),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_editorial_review_comments_queue_created
  ON editorial_review_comments(queue_id, created_at);
CREATE INDEX IF NOT EXISTS idx_editorial_review_comments_article_created
  ON editorial_review_comments(article_id, created_at);
