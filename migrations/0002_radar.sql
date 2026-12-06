-- رادار منابع خبری و سوژه‌های کشف‌شده
CREATE TABLE IF NOT EXISTS radar_sources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  feed_url TEXT NOT NULL UNIQUE,
  desk_id TEXT REFERENCES desks(id) ON DELETE SET NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  last_checked_at TEXT,
  last_error TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS radar_items (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL REFERENCES radar_sources(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  summary TEXT,
  item_url TEXT NOT NULL UNIQUE,
  published_at TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewing','promoted','dismissed')),
  story_idea_id TEXT REFERENCES story_ideas(id) ON DELETE SET NULL,
  discovered_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_radar_items_status_discovered ON radar_items(status, discovered_at DESC);
CREATE INDEX IF NOT EXISTS idx_radar_items_source ON radar_items(source_id, discovered_at DESC);
CREATE INDEX IF NOT EXISTS idx_radar_sources_active ON radar_sources(is_active, last_checked_at);
