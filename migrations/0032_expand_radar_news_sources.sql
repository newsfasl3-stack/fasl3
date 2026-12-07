-- گسترش خوراک‌های رصد خبری و تنوع جغرافیایی منابع
-- خوراک‌های ملی برای کشف سوژه‌های داخلی و خوراک‌های بین‌المللی برای دپارتمان بین‌الملل افزوده می‌شوند.
INSERT OR IGNORE INTO radar_sources (id,title,feed_url,desk_id,is_active)
VALUES
 ('radar-tabnak','روزنامه و پایگاه خبری تابناک','https://www.tabnak.ir/fa/rss/allnews',NULL,1),
 ('radar-asriran','پایگاه خبری عصر ایران','https://www.asriran.com/fa/rss/allnews',NULL,1),
 ('radar-bbc-world','بی‌بی‌سی؛ اخبار جهان','https://feeds.bbci.co.uk/news/world/rss.xml','desk-world',1),
 ('radar-guardian-world','گاردین؛ اخبار جهان','https://www.theguardian.com/world/rss','desk-world',1),
 ('radar-aljazeera','الجزیره انگلیسی؛ اخبار جهان','https://www.aljazeera.com/xml/rss/all.xml','desk-world',1),
 ('radar-dw-world','دویچه‌وله؛ اخبار جهان','https://rss.dw.com/xml/rss-en-all','desk-world',1);
