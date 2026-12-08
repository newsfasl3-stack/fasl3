-- 0037: امتیاز اهمیت خبر برای مرتب‌سازی صفحه اصلی بر پایه اهمیت و بازدید.
-- مقدار از امتیاز هوش مصنوعی سوژه رادار (ai_score) می‌آید و در زمان تدوین
-- پیش‌نویس ثبت می‌شود؛ خبرهای دستی یا قدیمی بدون امتیاز، خنثی (۵۰) شمرده می‌شوند.
ALTER TABLE articles ADD COLUMN importance_score INTEGER;
UPDATE articles SET importance_score = (
  SELECT i.ai_score FROM radar_items i
  WHERE i.story_idea_id = articles.story_idea_id AND i.ai_score IS NOT NULL
  ORDER BY i.ai_scored_at DESC LIMIT 1
) WHERE EXISTS (
  SELECT 1 FROM radar_items i
  WHERE i.story_idea_id = articles.story_idea_id AND i.ai_score IS NOT NULL
);
