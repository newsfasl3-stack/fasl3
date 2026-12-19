-- مجوزهای جزئی هر بخش؛ مقدار اولیه برای رکوردهای قبلی در API از سطح عادی/مدیریتی استنتاج می‌شود.
ALTER TABLE user_panel_access
  ADD COLUMN actions_json TEXT NOT NULL DEFAULT '{}';
