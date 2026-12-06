CREATE TABLE IF NOT EXISTS telegram_webhook_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  error TEXT
);
CREATE INDEX IF NOT EXISTS idx_telegram_webhook_events_received ON telegram_webhook_events(received_at DESC);
