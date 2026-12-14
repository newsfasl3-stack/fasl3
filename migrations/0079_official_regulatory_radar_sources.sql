-- منابع رسمی مقررات با اولویت مهم در رادار (دستور شهرام، ۲۴ آذر ۱۴۰۵).
-- دستورالعمل‌ها، آیین‌نامه‌ها، تصویب‌نامه‌های هیئت وزیران و ابلاغیه‌های رئیس
-- قوه قضاییه از منبع اصلی گرفته می‌شوند، نه از بازنشر وکلاپرس.
INSERT OR IGNORE INTO radar_sources (id,title,feed_url,desk_id,is_active) VALUES
 ('radar-seed-rrk','روزنامه رسمی جمهوری اسلامی ایران','https://news.google.com/rss/search?q=site%3Arrk.ir&hl=fa&gl=IR&ceid=IR:fa','desk-rights',1),
 ('radar-seed-qavanin','سامانه ملی قوانین و مقررات','https://news.google.com/rss/search?q=site%3Aqavanin.ir&hl=fa&gl=IR&ceid=IR:fa','desk-rights',1),
 ('radar-seed-dotic','پایگاه اطلاع‌رسانی قوانین و مقررات کشور','https://news.google.com/rss/search?q=site%3Adotic.ir&hl=fa&gl=IR&ceid=IR:fa','desk-rights',1),
 ('radar-seed-dolat','پایگاه اطلاع‌رسانی دولت؛ مصوبات هیئت وزیران','https://news.google.com/rss/search?q=site%3Adolat.ir&hl=fa&gl=IR&ceid=IR:fa','desk-rights',1),
 ('radar-seed-mizan','خبرگزاری میزان','https://news.google.com/rss/search?q=site%3Amizanonline.ir&hl=fa&gl=IR&ceid=IR:fa','desk-rights',1),
 ('radar-seed-sccr','شورای عالی انقلاب فرهنگی','https://news.google.com/rss/search?q=site%3Asccr.ir&hl=fa&gl=IR&ceid=IR:fa','desk-society',1),
 ('radar-seed-intamedia','سازمان امور مالیاتی؛ رسانه مالیاتی','https://news.google.com/rss/search?q=site%3Aintamedia.ir&hl=fa&gl=IR&ceid=IR:fa','desk-economy',1),
 ('radar-seed-tax','سازمان امور مالیاتی کشور','https://news.google.com/rss/search?q=site%3Atax.gov.ir&hl=fa&gl=IR&ceid=IR:fa','desk-economy',1);

UPDATE radar_sources SET is_active=1
WHERE id IN ('radar-seed-rrk','radar-seed-qavanin','radar-seed-dotic','radar-seed-dolat',
             'radar-seed-mizan','radar-seed-sccr','radar-seed-intamedia','radar-seed-tax');
