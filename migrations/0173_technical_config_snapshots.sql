-- Technical configuration snapshots for manager-only point-in-time restore.
-- This intentionally excludes editorial content, articles, reports, users, and secrets.
CREATE TABLE IF NOT EXISTS technical_config_snapshots (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  config_json TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'settings-change',
  created_at TEXT NOT NULL,
  created_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_technical_config_snapshots_category_created
  ON technical_config_snapshots(category, created_at DESC);
