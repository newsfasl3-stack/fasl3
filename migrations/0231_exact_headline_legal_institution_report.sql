-- تیتر دقیق شهرام برای گزارش مؤسسات حقوقی، پنجشنبه ۳ دی ۱۴۰۵؛ نشانی و تاریخ انتشار ثابت
UPDATE articles
SET title='پروانه وکیل نباید سهم و سرمایه‌ای شود که شرکای فاقد پروانه از آن بهره ببرند',
    seo_title='پروانه وکیل نباید سهم و سرمایه‌ای شود که شرکای فاقد پروانه از آن بهره ببرند',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='report-20261224-legal-institution-license';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('report-0231-exact-1',NULL,'article_corrected','article','report-20261224-legal-institution-license','{"migration":"0231","ordered_by":"Shahram","note":"exact headline given by Shahram, slug and published_at fixed"}');
