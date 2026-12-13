-- Migration 0072: source name only once in produced news (Shahram,
-- 14 Dec 2026: «در خبر تولیدی یک بار بیشتر نام منبع را نیاور. هایپرلینک
-- زیر خبر باشد.»). The concert article named خبرگزاری ایسنا in the lead
-- and again at the top of the body («بر اساس گزارش خبرگزاری ایسنا، …»).
-- The lead attribution stays; the hyperlink lives in the «منابع:» box
-- under the article. A 48-hour sweep found three more repeats, fixed the
-- same way. Facts, lead and sources box are untouched.

UPDATE articles SET
  body = REPLACE(body,
    '<p>بر اساس گزارش خبرگزاری ایسنا، رییس دفتر رییس‌جمهور اعلام کرده است که',
    '<p>رییس دفتر رییس‌جمهور اعلام کرده است که'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-1a8456ca-8459-415f-96ea-a96e5c1ed575' AND status = 'published';

UPDATE articles SET
  body = REPLACE(body,
    '<p>خبرگزاری ایسنا گزارش داده است که افزایش تعرفه اینترنت',
    '<p>افزایش تعرفه اینترنت'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-66592249-73d0-485a-bbdb-39b337164192' AND status = 'published';

UPDATE articles SET
  body = REPLACE(body,
    'توازنی که گزارش کانون وکلای بین‌المللی در پی آن است',
    'توازنی که این گزارش در پی آن است'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'iba-third-party-participation-investment-arbitration-report' AND status = 'published';

UPDATE articles SET
  body = REPLACE(REPLACE(REPLACE(body,
    '<p>کانون وکلای بین‌المللی می‌گوید این پیش‌نویس',
    '<p>کمیته داوری می‌گوید این پیش‌نویس'),
    'دستورالعمل تازه کانون وکلای بین‌المللی دقیقاً برای همین خلأ نوشته شده است',
    'این دستورالعمل تازه دقیقاً برای همین خلأ نوشته شده است'),
    'دستورالعمل‌های کانون وکلای بین‌المللی در شمار «حقوق نرم»‌اند',
    'این دستورالعمل‌ها در شمار «حقوق نرم»‌اند'),
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'iba-privilege-attorney-secrecy-arbitration-guidelines' AND status = 'published';
