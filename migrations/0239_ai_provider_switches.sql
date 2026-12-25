CREATE TABLE IF NOT EXISTS ai_provider_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  gemini_enabled INTEGER NOT NULL DEFAULT 1 CHECK (gemini_enabled IN (0,1)),
  claude_enabled INTEGER NOT NULL DEFAULT 1 CHECK (claude_enabled IN (0,1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT
);
INSERT OR IGNORE INTO ai_provider_settings (id, gemini_enabled, claude_enabled) VALUES (1, 1, 1);
