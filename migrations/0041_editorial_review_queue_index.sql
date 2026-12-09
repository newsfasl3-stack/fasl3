-- کاهش اسکن در زیرپرس‌وجوهای آخرین وضعیت بررسی تحریریه در فهرست رادار
-- ایندکس پوششی برای جست‌وجوی آخرین رکورد هر سوژه بدون اسکن کل صف بررسی
CREATE INDEX IF NOT EXISTS idx_editorial_review_queue_radar_updated
  ON editorial_review_queue(radar_item_id, updated_at DESC, status, reason);
