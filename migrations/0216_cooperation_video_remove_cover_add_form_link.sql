-- دستور شهرام (۲ دی ۱۴۰۵) درباره خبر فراخوان همکاری با ویدیو
-- (https://faslesevom.ir/n/2ps6om): «عکس رو بردار» و «لینک صفحه فرم دار
-- رو هم زیرش بزار». عکس جلد «فراخوان همکاری» روی مانیتور برداشته می‌شود؛
-- ویدیو رسانه نخست صفحه است. برای کارت صفحه اصلی و اسلایدر و پیش‌نمایش
-- اشتراک، قاب خود ویدیو می‌نشیند و قفل می‌شود تا چرخه خودکار عکس تازه
-- نگذارد و عکس حذف‌شده برنگردد. نشانی و تاریخ انتشار و متن و ویدیو ثابت
-- می‌مانند؛ فقط پیوند فرم همکاری زیر متن افزوده می‌شود.
UPDATE articles
SET image_url='https://faslesevom.ir/cover-cooperation-video-frame.jpg',
    image_alt='قاب ویدیوی فراخوان همکاری با پایگاه خبری فصل سوم',
    image_credit='فصل سوم',
    image_license='قاب ویدیوی فصل سوم',
    image_source_url='https://faslesevom.ir/cover-cooperation-video-frame.jpg',
    image_manual=1,
    body=body || '<p><a href="https://faslesevom.ir/cooperation">فرم همکاری با فصل سوم</a></p>',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='a320f032-52ad-436c-99cf-4fd1f96d853c'
AND status='published'
AND body NOT LIKE '%faslesevom.ir/cooperation%';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES
('news-0216-1',NULL,'updated','article','a320f032-52ad-436c-99cf-4fd1f96d853c','{"migration":"0216","change":"cooperation video news: cover photo removed on Shahram order, video is first media; video frame used for card/slider/share and locked; cooperation form link added under text; slug, published_at, text and video unchanged"}');
