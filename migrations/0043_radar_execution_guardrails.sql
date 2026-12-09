-- قفل سراسری اجرای رادار و ثبت آمار عملیاتی هر اجرا
CREATE TABLE IF NOT EXISTS radar_execution_locks (
  lock_key TEXT PRIMARY KEY,
  owner_token TEXT NOT NULL,
  acquired_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS radar_execution_logs (
  id TEXT PRIMARY KEY,
  execution_type TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT NOT NULL,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL,
  source_count INTEGER NOT NULL DEFAULT 0,
  sources_checked INTEGER NOT NULL DEFAULT 0,
  feed_items_seen INTEGER NOT NULL DEFAULT 0,
  insert_attempts INTEGER NOT NULL DEFAULT 0,
  inserted_items INTEGER NOT NULL DEFAULT 0,
  duplicate_items INTEGER NOT NULL DEFAULT 0,
  ai_scored INTEGER NOT NULL DEFAULT 0,
  triage_checked INTEGER NOT NULL DEFAULT 0,
  telegram_sent INTEGER NOT NULL DEFAULT 0,
  errors INTEGER NOT NULL DEFAULT 0,
  details_json TEXT
);

CREATE INDEX IF NOT EXISTS idx_radar_execution_logs_started
  ON radar_execution_logs(started_at DESC);
