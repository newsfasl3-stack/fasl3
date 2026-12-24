-- انتشار دو مطلب آماده به دستور صریح شهرام «منتشر کن»، پنجشنبه ۳ دی ۱۴۰۵:
-- ۱) گزارش تحلیلی «خرید ملک سبزرنگ با مبایعه‌نامه عادی فاقد اثر حقوقی است»
-- ۲) خبر «وکلای دادگستری با معاضدت و مشاوره رایگان از حق مردم پاسداری می‌کنند»
UPDATE articles
SET status='published',
    published_at=strftime('%Y-%m-%dT%H:%M:%fZ','now'),
    updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE id IN ('87c57c14-91ba-4960-92da-77840522b833','a3824782-f9d8-4a45-b3ea-22bd44a58596')
AND status='approved';

INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json)
VALUES
('news-0229-1',NULL,'news_published','article','87c57c14-91ba-4960-92da-77840522b833','{"migration":"0229","ordered_by":"Shahram","note":"analytical report green deed published on explicit order"}'),
('news-0229-2',NULL,'news_published','article','a3824782-f9d8-4a45-b3ea-22bd44a58596','{"migration":"0229","ordered_by":"Shahram","note":"social role of lawyers published on explicit order"}');
