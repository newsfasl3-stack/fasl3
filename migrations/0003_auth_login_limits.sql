-- محدودسازی تلاش‌های ورود برای کاهش حملات حدس گذرواژه
CREATE TABLE IF NOT EXISTS auth_login_limits (
  bucket_key TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_started_at INTEGER NOT NULL,
  blocked_until INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_auth_login_limits_window ON auth_login_limits(window_started_at);
