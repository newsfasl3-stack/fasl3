-- کوتاه‌کردن کپشن و متن کلیپ «پشت‌صحنه وکالت» به دستور شهرام
-- (۲ دی ۱۴۰۵: «کپشن خیلی طولانیه و کوتاه باشه بهتره»). نشانی، تاریخ انتشار،
-- ویدیو و جلد قفل‌شده ثابت می‌مانند؛ فقط لید، متن، توضیح متا و کپشن ویدیو
-- کوتاه و مرتب می‌شوند.
UPDATE articles
SET lead='این کلیپ پشت‌صحنه وکالت را نشان می‌دهد؛ جایی که ۸۰ درصد کار وکیل بیرون دادگاه انجام می‌شود.',
    body='<p>وکالت در فیلم‌ها با دادوبیداد در دادگاه شناخته می‌شود، اما در واقعیت بخش بزرگ کار وکیل پشت میز دفتر است: مطالعه، بررسی قرارداد، نوشتن لایحه و گوش‌دادن به موکل.</p>
<p>پشت‌صحنه این شغل را در کلیپ ببینید.</p>',
    meta_description='کلیپ پشت‌صحنه وکالت؛ ۸۰ درصد کار وکیل بیرون دادگاه و پشت میز دفتر انجام می‌شود.',
    video_caption='پشت‌صحنه وکالت را ببینید؛ ۸۰ درصد کار وکیل بیرون دادگاه است.',
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='f95002d9-8b0b-4212-90a0-9059686db4c8'
AND status='published';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES
('news-0223-1',NULL,'updated','article','f95002d9-8b0b-4212-90a0-9059686db4c8','{"migration":"0223","change":"lawyering clip caption, lead, body and meta shortened on Shahram order; slug, published_at, video and locked cover unchanged"}');
