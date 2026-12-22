-- درخواست‌های همکاری فراخوان فصل سوم (۱ دی ۱۴۰۵)
CREATE TABLE IF NOT EXISTS cooperation_requests (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  bar_name TEXT NOT NULL,
  professional_status TEXT NOT NULL,
  license_year TEXT,
  areas_json TEXT NOT NULL,
  format TEXT,
  sample_text TEXT,
  sample_link TEXT,
  note TEXT,
  email_status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_cooperation_requests_created ON cooperation_requests(created_at DESC);
