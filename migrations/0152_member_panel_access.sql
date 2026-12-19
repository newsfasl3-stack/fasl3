-- دسترسی مشاهده بخش‌های پنل برای اعضای فعال؛ نقش‌ها و مجوزهای عملیاتی موجود مستقل می‌مانند.
CREATE TABLE IF NOT EXISTS user_panel_access (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  section_code TEXT NOT NULL CHECK (section_code IN (
    'dashboard','publication','ideas','radar','articles','factcheck',
    'finalapproval','editorialreview','telegram','instagram','assignments',
    'sources','desks','analytics','organization','chat'
  )),
  can_view INTEGER NOT NULL DEFAULT 1 CHECK (can_view IN (0,1)),
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, section_code)
);
CREATE INDEX IF NOT EXISTS idx_user_panel_access_section
  ON user_panel_access(section_code, can_view);
