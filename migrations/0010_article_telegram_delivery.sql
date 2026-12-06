-- ثبت وضعیت ارسال هر خبر به هر کانال تلگرامی
CREATE TABLE IF NOT EXISTS article_telegram_deliveries (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  channel_id TEXT NOT NULL REFERENCES desk_telegram_channels(id) ON DELETE CASCADE,
  chat_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','failed')),
  telegram_message_id INTEGER,
  error TEXT,
  sent_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(article_id, channel_id)
);
CREATE INDEX IF NOT EXISTS idx_article_telegram_delivery_status ON article_telegram_deliveries(status, updated_at);
