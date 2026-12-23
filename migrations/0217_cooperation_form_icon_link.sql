-- دستور شهرام (۲ دی ۱۴۰۵) درباره خبر فراخوان همکاری با ویدیو
-- (https://faslesevom.ir/n/2ps6om): «فرم همکاری رو در قالب یک ایکون بیار».
-- پیوند فرم زیر متن با برچسب کوتاه «فرم همکاری» می‌نشیند و نمایش عمومی
-- آن را آیکن برداری بزرگ و قابل لمس می‌کند. نشانی و تاریخ انتشار و متن
-- و ویدیو ثابت می‌مانند و عکس حذف‌شده برنمی‌گردد.
UPDATE articles
SET body=replace(body,
      '<p><a href="https://faslesevom.ir/cooperation">فرم همکاری با فصل سوم</a></p>',
      '<p><a href="https://faslesevom.ir/cooperation">فرم همکاری</a></p>'),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='a320f032-52ad-436c-99cf-4fd1f96d853c'
AND status='published'
AND body LIKE '%<p><a href="https://faslesevom.ir/cooperation">فرم همکاری با فصل سوم</a></p>%';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES
('news-0217-1',NULL,'updated','article','a320f032-52ad-436c-99cf-4fd1f96d853c','{"migration":"0217","change":"cooperation form link shown as a large tappable vector icon labelled فرم همکاری on Shahram order; slug, published_at, text and video unchanged; removed cover does not return"}');
