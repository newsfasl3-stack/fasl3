-- مدیر ارشد می‌تواند دسترسی پیشخوان اعضا و خروجی مشخصات را جداگانه اعطا کند؛
-- نقش مدیر مالی به‌تنهایی این دسترسی را ندارد و فقط به بخش‌های مالی محدود است.
ALTER TABLE user_panel_access RENAME TO user_panel_access_old;
CREATE TABLE user_panel_access (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  section_code TEXT NOT NULL CHECK (section_code IN (
    'dashboard','publication','ideas','radar','articles','factcheck',
    'finalapproval','editorialreview','telegram','instagram','assignments',
    'sources','desks','analytics','organization','chat','members'
  )),
  can_view INTEGER NOT NULL DEFAULT 1 CHECK (can_view IN (0,1)),
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  access_level TEXT NOT NULL DEFAULT 'standard'
    CHECK (access_level IN ('standard','manager')),
  actions_json TEXT NOT NULL DEFAULT '{}',
  PRIMARY KEY (user_id, section_code)
);
INSERT INTO user_panel_access(user_id,section_code,can_view,updated_by,updated_at,access_level,actions_json)
SELECT user_id,section_code,can_view,updated_by,updated_at,access_level,actions_json
FROM user_panel_access_old;
DROP TABLE user_panel_access_old;
CREATE INDEX IF NOT EXISTS idx_user_panel_access_section
  ON user_panel_access(section_code, can_view);
