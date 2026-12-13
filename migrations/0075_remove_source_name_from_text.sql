-- Migration 0075: remove source name completely from article text
-- (Shahram, 14 Dec 2026: «اسم منبع را در خبر کاملاً حذف کن»), superseding
-- the once-only rule of migration 0072. The source hyperlink stays only
-- in the «منابع:» box under the article. A live sweep of the last 48
-- hours found the reporting agency still named in the leads of the
-- land-grabbing, concert-cancellation and internet-tariff articles;
-- the electronic-bail and anti-infiltration leads named it too.
-- Attribution to speakers/institutions and all facts stay; institution
-- names that are actors in the story (e.g. سازمان برنامه و بودجه in the
-- livelihood article, کانون وکلای بین‌المللی committees in the IBA trio)
-- are not reporting agencies and are untouched.

UPDATE articles SET
  lead = REPLACE(lead,
    'به گزارش فصل سوم، به نقل از خبرگزاری ایسنا، ',
    'به گزارش فصل سوم، '),
  body = REPLACE(body,
    'به گزارش فصل سوم، به نقل از خبرگزاری ایسنا، ',
    'به گزارش فصل سوم، '),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug IN (
  'draft-7906e25e-bafc-4fbe-8265-ad11b1c79b28',
  'draft-1a8456ca-8459-415f-96ea-a96e5c1ed575'
) AND status = 'published';

UPDATE articles SET
  lead = REPLACE(lead,
    'به گزارش فصل سوم، خبرگزاری ایسنا اعلام کرد که افزایش تعرفه اینترنت',
    'به گزارش فصل سوم، افزایش تعرفه اینترنت'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-66592249-73d0-485a-bbdb-39b337164192' AND status = 'published';

UPDATE articles SET
  lead = REPLACE(lead,
    'ایرنا روز جمعه ۱۳ آذر از مرکز رسانه قوه قضاییه خبر داد که این دستورالعمل در عدلیه تصویب شده است.',
    'مرکز رسانه قوه قضاییه روز جمعه ۱۳ آذر خبر داد که این دستورالعمل در عدلیه تصویب شده است.'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'electronic-bail-judiciary-directive' AND status = 'published';

UPDATE articles SET
  lead = REPLACE(lead,
    'خبرگزاری ایسنا گزارش داده است که این هیأت در جلسه روز چهارشنبه',
    'این هیأت در جلسه روز چهارشنبه'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'anti-infiltration-bill-high-supervisory-review' AND status = 'published';
