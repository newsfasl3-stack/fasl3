-- کاهش اسکن‌های پرهزینه در گزارش انتشار و فهرست رادار
-- این ایندکس‌ها فقط مسیر دسترسی را بهینه می‌کنند و هیچ داده‌ای را تغییر یا حذف نمی‌کنند.

-- اتصال خبرهای منتشرشده به سوژه رادار و محاسبه سهم خبرهای بین‌المللی
CREATE INDEX IF NOT EXISTS idx_articles_status_published_story
  ON articles(status, published_at, story_idea_id);

CREATE INDEX IF NOT EXISTS idx_radar_items_story_geography
  ON radar_items(story_idea_id, ai_geography)
  WHERE story_idea_id IS NOT NULL;

-- بازیابی آخرین خبر مرتبط با هر سوژه در فهرست رادار و گردش کار
CREATE INDEX IF NOT EXISTS idx_articles_story_created
  ON articles(story_idea_id, created_at DESC)
  WHERE story_idea_id IS NOT NULL;
