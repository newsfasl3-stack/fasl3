-- عکس ارسالی شهرام برای خبر پاداش مدیران شرکت‌های زیان‌ده (۵ دی ۱۴۰۵)
-- جلد دستی قفل‌شده؛ نشانی و تاریخ انتشار خبر تغییر نمی‌کند.
UPDATE articles SET
  image_url='https://faslesevom.ir/cover-state-companies-bonuses-magnifier-20261226.jpg',
  image_alt='بررسی اسناد مالی با ذره‌بین و ماشین‌حساب',
  image_credit='عکس ارسالی شهرام برای خبر پاداش مدیران شرکت‌های زیان‌ده',
  image_license='editorial-supplied',
  image_source_url=NULL,
  image_manual=1,
  updated_at='2026-12-26T13:00:00Z'
WHERE slug='state-loss-companies-managers-bonus-104-billion' AND status='published';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('fix-0250-bonuses-magnifier-cover',NULL,'news_corrected','article','report-20261226-state-companies-bonuses','{"migration":"0250","fix":"Shahram supplied magnifier locked cover","slug":"state-loss-companies-managers-bonus-104-billion"}');
