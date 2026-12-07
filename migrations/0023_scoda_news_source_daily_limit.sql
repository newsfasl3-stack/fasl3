-- افزودن منبع رسمی اسکودا با سقف حداکثر دو خبر در روز
ALTER TABLE radar_sources ADD COLUMN daily_limit INTEGER;

INSERT OR IGNORE INTO radar_sources (id,title,feed_url,desk_id,is_active,daily_limit)
VALUES ('radar-scoda','اتحادیه سراسری کانون‌های وکلای دادگستری ایران (اسکودا)','https://scoda.org/feed/',NULL,1,2);
