-- فرم ارجاع و اعطای مأموریت (دستور شهرام، ۲۳ آذر ۱۴۰۵):
-- صفحه مأموریت‌های تحریریه فرم ارجاع به دبیر دپارتمان، رابط استانی
-- یا خبرنگار نداشت. گیرنده می‌تواند کاربر پنل یا نام آزاد (رابط/خبرنگار
-- بیرون از پنل) باشد؛ عنوان، نوع گیرنده، استان و اولویت هم ثبت می‌شود.
CREATE TABLE assignments_new (
  id TEXT PRIMARY KEY,
  story_idea_id TEXT REFERENCES story_ideas(id) ON DELETE SET NULL,
  desk_id TEXT REFERENCES desks(id) ON DELETE SET NULL,
  assigned_to TEXT REFERENCES users(id) ON DELETE RESTRICT,
  assigned_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  title TEXT,
  assignee_type TEXT NOT NULL DEFAULT 'reporter'
    CHECK (assignee_type IN ('desk_editor','provincial_liaison','reporter')),
  assignee_name TEXT,
  province TEXT,
  priority TEXT NOT NULL DEFAULT 'normal'
    CHECK (priority IN ('low','normal','high','urgent')),
  brief TEXT NOT NULL,
  due_at TEXT,
  status TEXT NOT NULL DEFAULT 'assigned'
    CHECK (status IN ('assigned','accepted','in_progress','submitted','revision_requested','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
INSERT INTO assignments_new (id,story_idea_id,desk_id,assigned_to,assigned_by,brief,due_at,status,created_at,updated_at)
  SELECT id,story_idea_id,desk_id,assigned_to,assigned_by,brief,due_at,status,created_at,updated_at FROM assignments;
DROP TABLE assignments;
ALTER TABLE assignments_new RENAME TO assignments;
CREATE INDEX IF NOT EXISTS idx_assignments_assignee_status ON assignments(assigned_to, status);
