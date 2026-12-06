-- اتصال میزهای خبری به گروه‌های تلگرامی
CREATE TABLE IF NOT EXISTS desk_telegram_channels (
  id TEXT PRIMARY KEY,
  desk_id TEXT NOT NULL UNIQUE REFERENCES desks(id) ON DELETE CASCADE,
  chat_id TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_desk_telegram_active ON desk_telegram_channels(is_active, desk_id);
ALTER TABLE radar_items ADD COLUMN telegram_sent_at TEXT;
ALTER TABLE radar_items ADD COLUMN telegram_error TEXT;
