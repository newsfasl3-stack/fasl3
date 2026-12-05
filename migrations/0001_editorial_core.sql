-- فصل سوم: هسته پایگاه داده تحریریه
-- Migration 0001: هویت سازمانی و گردش کار تحریریه

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  status TEXT NOT NULL DEFAULT 'invited'
    CHECK (status IN ('invited','active','suspended')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_roles (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS desks (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS sources (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'other'
    CHECK (source_type IN ('official','media','social','document','other')),
  url TEXT,
  reliability_note TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS story_ideas (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT,
  desk_id TEXT REFERENCES desks(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new','reviewing','approved','assigned','rejected','published','archived')),
  priority INTEGER NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
  source_url TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  assigned_editor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  story_idea_id TEXT REFERENCES story_ideas(id) ON DELETE SET NULL,
  desk_id TEXT REFERENCES desks(id) ON DELETE SET NULL,
  assigned_to TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  brief TEXT NOT NULL,
  due_at TEXT,
  status TEXT NOT NULL DEFAULT 'assigned'
    CHECK (status IN ('assigned','accepted','in_progress','submitted','revision_requested','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  desk_id TEXT REFERENCES desks(id) ON DELETE SET NULL,
  story_idea_id TEXT REFERENCES story_ideas(id) ON DELETE SET NULL,
  author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  editor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  lead TEXT,
  body TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','fact_check','editing','seo_review','approved','published','corrected','archived')),
  seo_title TEXT,
  meta_description TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS article_sources (
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE RESTRICT,
  note TEXT,
  PRIMARY KEY (article_id, source_id)
);

CREATE TABLE IF NOT EXISTS article_versions (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  changed_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  change_note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (article_id, version_number)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON user_roles(role_id);
CREATE INDEX IF NOT EXISTS idx_story_ideas_status_created ON story_ideas(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_story_ideas_desk_status ON story_ideas(desk_id, status);
CREATE INDEX IF NOT EXISTS idx_assignments_assignee_status ON assignments(assigned_to, status);
CREATE INDEX IF NOT EXISTS idx_articles_status_updated ON articles(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_desk_status ON articles(desk_id, status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

INSERT OR IGNORE INTO roles (id, code, title) VALUES
  ('role-admin','admin','مدیر سامانه'),
  ('role-media-manager','media_manager','مدیر رسانه'),
  ('role-chief-editor','chief_editor','سردبیر'),
  ('role-desk-editor','desk_editor','دبیر میز'),
  ('role-reporter','reporter','خبرنگار'),
  ('role-researcher','researcher','پژوهشگر'),
  ('role-fact-checker','fact_checker','راستی‌آزما'),
  ('role-seo-editor','seo_editor','کارشناس سئو');

INSERT OR IGNORE INTO desks (id, code, title) VALUES
  ('desk-rights','rights','حقوق ملت و قانون اساسی'),
  ('desk-judiciary','judiciary','حقوق و قضا'),
  ('desk-politics','politics','سیاست و حکمرانی'),
  ('desk-society','society','اجتماعی'),
  ('desk-economy','economy','اقتصاد'),
  ('desk-culture','culture','فرهنگ و رسانه'),
  ('desk-world','world','بین‌الملل'),
  ('desk-investigations','investigations','تحقیقات'),
  ('desk-multimedia','multimedia','چندرسانه‌ای'),
  ('desk-data','data','داده و راستی‌آزمایی');
