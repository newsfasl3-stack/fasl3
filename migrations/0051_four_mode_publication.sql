-- Independent user-requested publication modes and manager-controlled smart monitoring.
CREATE TABLE IF NOT EXISTS publication_workflows (
  id TEXT PRIMARY KEY,
  mode TEXT NOT NULL CHECK (mode IN ('automatic','manual','radar','smart')),
  channel TEXT NOT NULL CHECK (channel IN ('site','telegram','system')),
  status TEXT NOT NULL DEFAULT 'in_progress',
  current_step TEXT NOT NULL,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  steps_json TEXT NOT NULL DEFAULT '[]',
  actor_user_id TEXT,
  telegram_chat_id TEXT,
  radar_item_id TEXT,
  story_idea_id TEXT,
  article_id TEXT,
  input_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_publication_workflows_mode_status_updated
  ON publication_workflows(mode,status,updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_publication_workflows_article
  ON publication_workflows(article_id,updated_at DESC);

CREATE TABLE IF NOT EXISTS smart_publication_policies (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  desk_id TEXT,
  topics_json TEXT NOT NULL DEFAULT '[]',
  geographies_json TEXT NOT NULL DEFAULT '["domestic","international"]',
  policy_text TEXT NOT NULL DEFAULT '',
  style_examples_json TEXT NOT NULL DEFAULT '[]',
  auto_publish INTEGER NOT NULL DEFAULT 0 CHECK (auto_publish IN (0,1)),
  is_active INTEGER NOT NULL DEFAULT 0 CHECK (is_active IN (0,1)),
  scan_interval_minutes INTEGER NOT NULL DEFAULT 60,
  last_run_at TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_smart_publication_policies_active
  ON smart_publication_policies(is_active,updated_at DESC);

CREATE TABLE IF NOT EXISTS smart_publication_sources (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL REFERENCES smart_publication_policies(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  feed_url TEXT NOT NULL,
  geography TEXT NOT NULL DEFAULT 'domestic' CHECK (geography IN ('domestic','international','both')),
  is_trusted INTEGER NOT NULL DEFAULT 0 CHECK (is_trusted IN (0,1)),
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  last_checked_at TEXT,
  last_error TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(policy_id,feed_url)
);
CREATE INDEX IF NOT EXISTS idx_smart_publication_sources_policy
  ON smart_publication_sources(policy_id,is_active);

CREATE TABLE IF NOT EXISTS smart_publication_items (
  id TEXT PRIMARY KEY,
  policy_id TEXT NOT NULL REFERENCES smart_publication_policies(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES smart_publication_sources(id) ON DELETE CASCADE,
  item_url TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  geography TEXT NOT NULL DEFAULT 'domestic',
  relevance_score INTEGER,
  classification TEXT NOT NULL DEFAULT 'pending',
  status TEXT NOT NULL DEFAULT 'discovered',
  decision_reason TEXT,
  article_id TEXT,
  discovered_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  processed_at TEXT,
  UNIQUE(policy_id,item_url)
);
CREATE INDEX IF NOT EXISTS idx_smart_publication_items_policy_status
  ON smart_publication_items(policy_id,status,discovered_at DESC);

ALTER TABLE article_sources ADD COLUMN smart_source_id TEXT REFERENCES smart_publication_sources(id);
