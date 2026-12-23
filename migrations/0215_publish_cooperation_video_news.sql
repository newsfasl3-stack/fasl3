-- انتشار پیش‌نویس «فراخوان همکاری با پایگاه خبری فصل سوم» به دستور شهرام
-- (۲ دی ۱۴۰۵: «خودت انجام بده»). فقط پیش‌نویسی منتشر می‌شود که ویدیویش
-- کامل رسیده است (۲۸۸٬۹۴۵٬۰۴۱ بایت)؛ پیش‌نویس هم‌عنوان نیمه‌کاره
-- (d1be1105) دست نمی‌خورد. متن شهرام تغییر نمی‌کند؛ عکس جلد با نوشته
-- درست «فراخوان همکاری» جایگزین و قفل می‌شود و بخش چندرسانه‌ای می‌نشیند.
-- صفحه ثابت /cooperation دست نمی‌خورد.
UPDATE articles
SET status='published',
    manual_draft=0,
    desk_id=(SELECT id FROM desks WHERE code='multimedia' AND is_active=1),
    image_url='https://faslesevom.ir/cover-cooperation-video.jpg',
    image_alt='فراخوان همکاری با پایگاه خبری فصل سوم',
    image_manual=1,
    published_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='a320f032-52ad-436c-99cf-4fd1f96d853c'
AND status='draft'
AND EXISTS (
  SELECT 1 FROM article_videos
  WHERE article_id='a320f032-52ad-436c-99cf-4fd1f96d853c'
  AND byte_size=288945041
);

DELETE FROM editorial_review_queue
WHERE article_id='a320f032-52ad-436c-99cf-4fd1f96d853c';

UPDATE publication_workflows
SET status='completed',
    current_step='منتشر شد',
    progress=100,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE article_id='a320f032-52ad-436c-99cf-4fd1f96d853c'
AND status NOT IN ('completed','cancelled');

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES
('news-0215-1',NULL,'published','article','a320f032-52ad-436c-99cf-4fd1f96d853c','{"migration":"0215","change":"cooperation call draft with complete uploaded video published on Shahram order; cover replaced with correct keyword text and locked; multimedia desk; duplicate partial draft untouched; /cooperation page untouched"}');
