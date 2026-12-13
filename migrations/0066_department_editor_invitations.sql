-- دعوت‌نامه ایمیلی دبیران دپارتمان (دستور شهرام، ۲۳ آذر ۱۴۰۵):
-- مدیر سامانه برای دبیر منصوب‌شده دعوت می‌سازد؛ پیوند یک‌بارمصرف و
-- زمان‌دار به ایمیل او می‌رود و در نخستین ورود نام کاربری و گذرواژه
-- خودش را تعیین می‌کند. توکن خام هرگز ذخیره نمی‌شود؛ فقط هش SHA-256 آن.
-- نام کاربری روی users افزوده می‌شود تا ورود بعدی با نام کاربری یا ایمیل باشد.

ALTER TABLE users ADD COLUMN username TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username
  ON users (lower(username)) WHERE username IS NOT NULL;

CREATE TABLE IF NOT EXISTS user_invitations (
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  email TEXT NOT NULL,
  org_unit_id TEXT NOT NULL REFERENCES org_units(id) ON DELETE RESTRICT,
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
  token_hash TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','revoked')),
  email_status TEXT NOT NULL DEFAULT 'not_sent'
    CHECK (email_status IN ('not_sent','sent','failed','not_configured')),
  email_error TEXT,
  invited_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  accepted_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  expires_at TEXT NOT NULL,
  sent_at TEXT,
  accepted_at TEXT,
  revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_user_invitations_email_status
  ON user_invitations (lower(email), status, expires_at);
CREATE INDEX IF NOT EXISTS idx_user_invitations_created
  ON user_invitations (created_at DESC);
