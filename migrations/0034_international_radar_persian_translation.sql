-- نگهداری متن اصلی و ثبت وضعیت ترجمه خبرهای بین‌المللی رادار
ALTER TABLE radar_items ADD COLUMN original_title TEXT;
ALTER TABLE radar_items ADD COLUMN original_summary TEXT;
ALTER TABLE radar_items ADD COLUMN source_language TEXT;
ALTER TABLE radar_items ADD COLUMN translated_at TEXT;
CREATE INDEX IF NOT EXISTS idx_radar_items_translation_pending ON radar_items(translated_at, discovered_at);
