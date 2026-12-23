-- Manus video jobs: additive queue table. No existing production data is modified.
CREATE TABLE IF NOT EXISTS video_jobs (
  id TEXT PRIMARY KEY,
  created_by TEXT NOT NULL,
  title TEXT NOT NULL,
  format TEXT NOT NULL DEFAULT 'news_short',
  status TEXT NOT NULL DEFAULT 'queued',
  manus_task_id TEXT,
  task_url TEXT,
  output_url TEXT,
  credit_usage INTEGER,
  error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_video_jobs_creator_created ON video_jobs(created_by, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_video_jobs_manus_task ON video_jobs(manus_task_id) WHERE manus_task_id IS NOT NULL;
