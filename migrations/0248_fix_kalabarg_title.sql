-- اصلاح تیتر کالابرگ: روتیتر جای تیتر اصلی نشسته بود (تذکر شهرام، ۵ دی ۱۴۰۵)
UPDATE articles
SET title='منابع کالابرگ ۳۶ درصد بیشتر شد اما سهم ماهانه هر خانوار هنوز معلوم نیست',
    updated_at='2026-12-26T11:30:00Z'
WHERE slug='kalabarg-budget-1406-household-share'
  AND title='گزارش تحلیلی فصل سوم';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('fix-0248-kalabarg-title',NULL,'news_corrected','article','report-20261226-kalabarg-budget-1406','{"migration":"0248","fix":"kicker replaced title"}');
