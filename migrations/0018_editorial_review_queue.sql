-- صف بازبینی مدیر و کنترل انتشار خودکار
CREATE TABLE IF NOT EXISTS editorial_review_queue (
  id TEXT PRIMARY KEY,
  radar_item_id TEXT UNIQUE REFERENCES radar_items(id) ON DELETE CASCADE,
  article_id TEXT REFERENCES articles(id) ON DELETE SET NULL,
  classification TEXT NOT NULL CHECK (classification IN ('standard','manager_review','blocked')),
  status TEXT NOT NULL CHECK (status IN ('awaiting_fact_check','manager_review','blocked','approved','rejected','published')),
  reason TEXT NOT NULL,
  decision_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  decision_at TEXT,
  decision_note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_editorial_review_status_created
  ON editorial_review_queue(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_editorial_review_article
  ON editorial_review_queue(article_id);
