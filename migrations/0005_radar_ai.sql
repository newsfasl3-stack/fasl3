-- امتیازدهی و خلاصه‌سازی اختیاری سوژه‌های رادار با OpenRouter
ALTER TABLE radar_items ADD COLUMN ai_score INTEGER;
ALTER TABLE radar_items ADD COLUMN ai_summary TEXT;
ALTER TABLE radar_items ADD COLUMN ai_reason TEXT;
ALTER TABLE radar_items ADD COLUMN ai_model TEXT;
ALTER TABLE radar_items ADD COLUMN ai_scored_at TEXT;
CREATE INDEX IF NOT EXISTS idx_radar_items_ai_pending ON radar_items(status, ai_scored_at, discovered_at DESC);
