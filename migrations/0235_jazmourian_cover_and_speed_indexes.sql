-- عکس جازموریان روی گوشی شهرام نیامد: اصل عکس در D1 بود ولی ۳۲۲ کیلوبایت
-- و خواندنش از D1 بیش از یک ثانیه طول می‌کشید، پس جای عکس آبی ماند.
-- همان عکس اصلی، سبک‌شده (۱۴۶ کیلوبایت) روی فایل ثابت سایت نشست و قفل شد
-- تا هیچ چرخه خودکاری جایگزینش نکند.
UPDATE articles
SET image_url = 'https://faslesevom.ir/cover-jazmourian.jpg',
    image_alt = 'زن روستایی جازموریان روی زمین خشک و ترک‌خورده',
    image_manual = 1,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'mshklat-jazmvryan-dr-bazdyd-maavn-ryys-jmhvr-brrsy-shd';

-- نمایه‌های مسیرهای عمومی پرتکرار: صفحه اصلی، بخش‌ها، خبر و پربازدیدها.
CREATE INDEX IF NOT EXISTS idx_articles_published_recent
  ON articles(status, content_type, published_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_articles_desk_published_recent
  ON articles(desk_id, status, published_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_articles_slug_published
  ON articles(slug, status);
CREATE INDEX IF NOT EXISTS idx_article_views_popular
  ON article_views(view_count DESC, last_viewed_at DESC);
