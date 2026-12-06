-- پشتیبانی از چند گروه برای هر میز، ثبت گروه‌های کشف‌شده و واکنش‌های تلگرامی
PRAGMA foreign_keys = OFF;
ALTER TABLE desk_telegram_channels RENAME TO desk_telegram_channels_old;
CREATE TABLE desk_telegram_channels (
  id TEXT PRIMARY KEY,
  desk_id TEXT NOT NULL REFERENCES desks(id) ON DELETE CASCADE,
  chat_id TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT INTO desk_telegram_channels (id,desk_id,chat_id,is_active,created_by,created_at,updated_at)
SELECT id,desk_id,chat_id,is_active,created_by,created_at,updated_at FROM desk_telegram_channels_old;
DROP TABLE desk_telegram_channels_old;
CREATE UNIQUE INDEX IF NOT EXISTS idx_desk_telegram_desk_chat ON desk_telegram_channels(desk_id,chat_id);
CREATE INDEX IF NOT EXISTS idx_desk_telegram_active ON desk_telegram_channels(is_active,desk_id);

CREATE TABLE IF NOT EXISTS telegram_discovered_chats (
  chat_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  chat_type TEXT NOT NULL,
  username TEXT,
  discovered_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS telegram_item_responses (
  id TEXT PRIMARY KEY,
  radar_item_id TEXT NOT NULL REFERENCES radar_items(id) ON DELETE CASCADE,
  telegram_user_id TEXT NOT NULL,
  telegram_username TEXT,
  action TEXT NOT NULL CHECK (action IN ('take','skip')),
  chat_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(radar_item_id,telegram_user_id)
);
CREATE INDEX IF NOT EXISTS idx_telegram_responses_item ON telegram_item_responses(radar_item_id,created_at DESC);
