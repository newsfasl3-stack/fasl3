-- انتشار پیش‌نویس کلیپ «پشت‌صحنه و واقعیت‌های شغل وکالت» به دستور شهرام
-- (۲ دی ۱۴۰۵: «پیش نویس رو فایل ایجاد کردم براش یک کپشن بنویس و منتشر کن»
-- و «که بر همون اساس کپشن بنویسی؟»). کپشن و متن بر اساس خود کلیپ نوشته
-- شده است: وکیل فیلم‌ها در برابر دنیای واقعی، آرامش و استدلال دقیق به‌جای
-- دادوبیداد، حدود ۸۰ درصد کار بیرون دادگاه، ساعت‌ها مطالعه و بررسی کلمات
-- قرارداد و نوشتن لایحه، گوش‌دادن به موکل مضطرب و شفاف‌کردن مسیر، و پرسش
-- پایانی کلیپ از مخاطب. فقط پیش‌نویسی منتشر می‌شود که ویدیویش کامل رسیده
-- است (۱۹٬۱۰۱٬۲۹۶ بایت)؛ پیش‌نویس هم‌عنوان بدون فایل دست نمی‌خورد.
UPDATE articles
SET title='پشت‌صحنه وکالت را ببینید؛ ۸۰ درصد کار وکیل بیرون دادگاه است',
    lead='وکیل در فیلم‌ها با کت‌وشلوار شیک وارد دادگاه می‌شود، دادوبیداد می‌کند و همه‌چیز با یک جمله دراماتیک تمام می‌شود؛ اما در دنیای واقعی، بخش مهم کار وکیل اصلاً دادوبیداد نیست. این کلیپ کوتاه فصل سوم، پشت‌صحنه و واقعیت‌های شغل وکالت را نشان می‌دهد.',
    body='<p>در فیلم‌ها، وکیل با یک «اعتراض دارم آقای قاضی!» صحنه را می‌چرخاند؛ در واقعیت، آنچه پرونده را جلو می‌برد آرامش، استدلال دقیق و تسلط وکیل بر جزئیات پرونده است. کلیپ از همین فاصله میان تصویر سینمایی وکالت و زندگی واقعی وکیل آغاز می‌شود و قدم‌به‌قدم نشان می‌دهد کار اصلی کجا انجام می‌شود.</p>
<p>نکته محوری کلیپ این است که حدود ۸۰ درصد کار وکیل اصلاً در دادگاه نیست؛ پشت میز دفتر است. ساعت‌ها مطالعه، بررسی تک‌تک کلمات قرارداد، نوشتن لایحه و پیدا کردن همان ریزه‌کاری‌هایی که ممکن است سرنوشت یک پرونده را عوض کند، بخش بزرگ و کمتر دیده‌شده این شغل است.</p>
<p>بخش دیگری از واقعیت وکالت که کلیپ بر آن دست می‌گذارد، گوش‌دادن است. موکل اغلب با استرس و نگرانی سراغ وکیل می‌آید و نمی‌داند چه کار کند؛ وظیفه وکیل در چنین لحظه‌ای این است که به او آرامش بدهد و مسیر درست را برایش شفاف کند، پیش از آنکه نوبت به دفاع در دادگاه برسد.</p>
<p>جمع‌بندی کلیپ روشن است: وکالت شاید هیجان فیلم‌ها را نداشته باشد، اما پشت هر دفاع موفق، ساعت‌ها دقت، مطالعه و مسئولیت‌پذیری ایستاده است. اگر می‌خواهید شغل وکالت را از پشت‌صحنه ببینید، این کلیپ یک‌دقیقه‌ای را تماشا کنید.</p>
<p>و شما چه تصوری از شغل وکالت داشتید که واقعی از آب درنیامد؟ نظرتان را برای ما بنویسید.</p>',
    status='published',
    manual_draft=0,
    desk_id=(SELECT id FROM desks WHERE code='multimedia' AND is_active=1),
    seo_title='پشت‌صحنه وکالت را ببینید؛ ۸۰ درصد کار وکیل بیرون دادگاه است',
    meta_description='کلیپ فصل سوم پشت‌صحنه و واقعیت‌های شغل وکالت را نشان می‌دهد: حدود ۸۰ درصد کار وکیل بیرون دادگاه و پشت میز دفتر است؛ ساعت‌ها مطالعه، بررسی قرارداد، نوشتن لایحه و گوش‌دادن به موکل.',
    image_url='https://faslesevom.ir/cover-behind-scenes-lawyering.jpg',
    image_alt='میز دفتر وکیل با پرونده‌ها و نوشته ۸۰٪ کار، اینجاست؛ قاب کلیپ پشت‌صحنه و واقعیت‌های شغل وکالت',
    image_credit='قاب کلیپ فصل سوم',
    image_license='Fasl-e Sevom',
    image_source_url='https://faslesevom.ir/cover-behind-scenes-lawyering.jpg',
    image_manual=1,
    video_caption='پشت‌صحنه و واقعیت‌های شغل وکالت؛ وکیل در فیلم‌ها در مقابل دنیای واقعی. حدود ۸۰ درصد کار وکیل بیرون دادگاه است: ساعت‌ها مطالعه، بررسی قرارداد، نوشتن لایحه و گوش‌دادن به موکل.',
    published_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id='f95002d9-8b0b-4212-90a0-9059686db4c8'
AND status='draft'
AND EXISTS (
  SELECT 1 FROM article_videos
  WHERE article_id='f95002d9-8b0b-4212-90a0-9059686db4c8'
  AND byte_size=19101296
);

DELETE FROM editorial_review_queue
WHERE article_id='f95002d9-8b0b-4212-90a0-9059686db4c8';

UPDATE publication_workflows
SET status='completed',
    current_step='منتشر شد',
    progress=100,
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE article_id='f95002d9-8b0b-4212-90a0-9059686db4c8'
AND status NOT IN ('completed','cancelled');

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES
('news-0222-1',NULL,'published','article','f95002d9-8b0b-4212-90a0-9059686db4c8','{"migration":"0222","change":"behind-the-scenes lawyering clip draft with complete uploaded video published on Shahram order; caption and text written from the clip itself (film vs reality, 80 percent of work outside court, study and contract review, listening to anxious client); cover is a frame of the clip and locked; multimedia desk; duplicate draft without file untouched"}');
