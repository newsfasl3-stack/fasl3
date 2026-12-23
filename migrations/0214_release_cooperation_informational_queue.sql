-- پرونده فراخوان همکاری (۲ دی ۱۴۰۵) در صف تولید گیر کرده بود: خبر دستی
-- اطلاع‌رسانی ۱۴۲ واژه‌ای با وضعیت fact_check و گردش دستی «بررسی منابع»
-- ۳۹ دقیقه «در حال پردازش» ماند و پنل آن را «ناقص — در انتظار تولید
-- مجدد» نشان می‌داد، در حالی که تولید مجدد آن را رد می‌کرد.
-- صفحه منتشرشده فراخوان (/cooperation) دست نمی‌خورد. دو رکورد دستی
-- هم‌عنوان از صف تولید بیرون می‌آیند و پیش‌نویس دستی می‌شوند تا متن،
-- عکس و ویدیوی پیوستشان حفظ شود و شهرام ادامه و منتشرشان کند.
UPDATE articles
SET status='draft', manual_draft=1, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id IN (
  'a320f032-52ad-436c-99cf-4fd1f96d853c',
  'd1be1105-522d-4d5a-af26-5b5d04806469'
)
AND status NOT IN ('published','corrected','archived');

DELETE FROM editorial_review_queue
WHERE article_id IN (
  'a320f032-52ad-436c-99cf-4fd1f96d853c',
  'd1be1105-522d-4d5a-af26-5b5d04806469'
)
AND status IN ('awaiting_fact_check','manager_review','approved');

UPDATE publication_workflows
SET status='waiting_user',
    current_step='پیش‌نویس اطلاع‌رسانی آماده ادامه',
    progress=85,
    input_json=json_set(COALESCE(input_json,'{}'),
      '$.stop_reason','این مورد صفحه ثابت، فراخوان یا خبر صرفاً اطلاع‌رسانی است و وارد چرخه تولید نمی‌شود؛ پرونده از صف تولید بیرون آمد و به‌صورت پیش‌نویس دستی آماده ادامه و انتشار است.',
      '$.stop_code','INFORMATIONAL_MANUAL',
      '$.waiting_for','ادامه پیش‌نویس و انتشار',
      '$.waiting_since',strftime('%Y-%m-%dT%H:%M:%fZ','now')),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE article_id IN (
  'a320f032-52ad-436c-99cf-4fd1f96d853c',
  'd1be1105-522d-4d5a-af26-5b5d04806469'
)
AND status NOT IN ('completed','cancelled');

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES
('news-0214-1',NULL,'stuck_processing_released','article','a320f032-52ad-436c-99cf-4fd1f96d853c','{"migration":"0214","change":"cooperation informational manual article released from production queue to manual draft; body, image and uploaded video preserved; published /cooperation page untouched"}'),
('news-0214-2',NULL,'stuck_processing_released','article','d1be1105-522d-4d5a-af26-5b5d04806469','{"migration":"0214","change":"duplicate cooperation informational manual article released from production queue to manual draft; published /cooperation page untouched"}');
