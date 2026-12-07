-- راه‌اندازی خوراک‌های اولیه رصد و طبقه‌بندی هوشمند سوژه‌ها
ALTER TABLE radar_items ADD COLUMN ai_desk_code TEXT;
ALTER TABLE radar_items ADD COLUMN ai_geography TEXT;

INSERT OR IGNORE INTO radar_sources (id,title,feed_url,desk_id,is_active)
VALUES
 ('radar-isna','خبرگزاری ایسنا','https://www.isna.ir/rss',NULL,1),
 ('radar-mehr','خبرگزاری مهر','https://www.mehrnews.com/rss',NULL,1),
 ('radar-yjc','باشگاه خبرنگاران جوان','https://www.yjc.ir/fa/rss/allnews',NULL,1),
 ('radar-tasnim','خبرگزاری تسنیم','https://www.tasnimnews.com/fa/rss/feed/0/8/0/%D9%85%D9%87%D9%85%D8%AA%D8%B1%DB%8C%D9%86-%D8%A7%D8%AE%D8%A8%D8%A7%D8%B1-%D8%AA%D8%B3%D9%86%DB%8C%D9%85',NULL,1),
 ('radar-khabaronline','خبرآنلاین','https://www.khabaronline.ir/rss',NULL,1),
 ('radar-un-news','اخبار سازمان ملل متحد','https://news.un.org/feed/subscribe/en/news/all/rss.xml','desk-world',1);
