-- تیتر روشن‌تر به انتخاب شهرام «پس همین رو بنویس»، پنجشنبه ۳ دی ۱۴۰۵؛ نشانی و تاریخ انتشار ثابت
UPDATE articles
SET title='مؤسسه حقوقی با چهار شریک فاقد پروانه و یک وکیل ساخته می‌شود',
    seo_title='مؤسسه حقوقی با چهار شریک فاقد پروانه و یک وکیل ساخته می‌شود',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='report-20261224-legal-institution-license';
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('report-0231-1',NULL,'article_corrected','article','report-20261224-legal-institution-license','{"migration":"0231","ordered_by":"Shahram","note":"clearer headline chosen by Shahram, slug and published_at fixed"}');
