-- سطح دسترسی عملیاتی هر بخش؛ رکوردهای قدیمی به‌صورت پیش‌فرض «عادی» باقی می‌مانند.
ALTER TABLE user_panel_access
  ADD COLUMN access_level TEXT NOT NULL DEFAULT 'standard'
  CHECK (access_level IN ('standard','manager'));
