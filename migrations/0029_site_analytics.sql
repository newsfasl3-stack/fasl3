-- آمار بازدیدکنندگان و عملکرد مطالب با حفظ حریم خصوصی
CREATE TABLE IF NOT EXISTS site_analytics_events (
  id TEXT PRIMARY KEY,
  occurred_at TEXT NOT NULL,
  event_date TEXT NOT NULL,
  path TEXT NOT NULL,
  article_id TEXT,
  country TEXT,
  referrer_host TEXT,
  traffic_source TEXT NOT NULL,
  device_type TEXT NOT NULL,
  visitor_hash TEXT NOT NULL,
  session_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_site_analytics_time ON site_analytics_events(occurred_at);
CREATE INDEX IF NOT EXISTS idx_site_analytics_article ON site_analytics_events(article_id,occurred_at);
CREATE INDEX IF NOT EXISTS idx_site_analytics_country ON site_analytics_events(country,occurred_at);
CREATE INDEX IF NOT EXISTS idx_site_analytics_source ON site_analytics_events(traffic_source,occurred_at);
