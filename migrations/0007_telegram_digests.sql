-- زمان ارسال خلاصه‌های دوره‌ای تلگرامی
ALTER TABLE radar_items ADD COLUMN telegram_digest_sent_at TEXT;
CREATE INDEX IF NOT EXISTS idx_radar_items_digest_pending ON radar_items(status, telegram_digest_sent_at, discovered_at DESC);
