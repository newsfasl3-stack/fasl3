-- عکس ارسالی شهرام برای خبر مسافران ایرانی تایلند (۵ دی ۱۴۰۵)
-- جلد دستی قفل‌شده؛ نشانی و تاریخ انتشار خبر تغییر نمی‌کند.
UPDATE articles SET
  image_url='https://faslesevom.ir/cover-thailand-passengers-shahram-20261226.jpg',
  image_alt='مسافران در سالن فرودگاه در برابر پنجره‌های بزرگ و هواپیما در آسمان',
  image_credit='عکس ارسالی شهرام برای خبر مسافران ایرانی تایلند',
  image_license='editorial-supplied',
  image_source_url=NULL,
  image_manual=1,
  updated_at='2026-12-26T13:02:00Z'
WHERE slug='iranian-passengers-thailand-return-costs' AND status='published';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('fix-0251-thailand-shahram-cover',NULL,'news_corrected','article','news-20261226-thailand-passengers-return','{"migration":"0251","fix":"Shahram supplied airport silhouette locked cover","slug":"iranian-passengers-thailand-return-costs"}');
