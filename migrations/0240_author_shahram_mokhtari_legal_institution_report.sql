-- دستور شهرام، ۴ دی ۱۴۰۵: گزارش مؤسسات حقوقی به نام او منتشر شود؛
-- نشانی، تاریخ انتشار و عکس ثابت می‌ماند.
UPDATE articles
SET author_name='شهرام مختاری',
    author_title='وکیل دادگستری',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='report-20261224-legal-institution-license';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('report-0240-author-1',NULL,'article_corrected','article','report-20261224-legal-institution-license','{"migration":"0240","ordered_by":"Shahram","note":"author Shahram Mokhtari, lawyer; slug, published_at and photo fixed"}');
