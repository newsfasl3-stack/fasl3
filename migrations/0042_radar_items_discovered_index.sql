-- بهینه‌سازی مرتب‌سازی فهرست رادار بر اساس زمان کشف سوژه
-- پرس‌وجوی فهرست رادار فیلتر وضعیت ندارد، پس ایندکس قبلی (status, discovered_at)
-- ترتیب ORDER BY discovered_at DESC را پوشش نمی‌دهد و دیتابیس به SCAN جدول و
-- TEMP B-TREE برای مرتب‌سازی می‌رسد؛ این ایندکس همان مسیر را هدف می‌گیرد.
CREATE INDEX IF NOT EXISTS idx_radar_items_discovered_desc
  ON radar_items(discovered_at DESC);
