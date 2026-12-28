-- سرعت صفحه‌های عمومی: فهرست دپارتمان و تازه‌ترین‌ها بر اساس
-- (دپارتمان، وضعیت، تاریخ انتشار) و (وضعیت، تاریخ انتشار) مرتب می‌شوند.
CREATE INDEX IF NOT EXISTS idx_articles_desk_status_published ON articles(desk_id, status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_articles_status_published ON articles(status, published_at DESC);
