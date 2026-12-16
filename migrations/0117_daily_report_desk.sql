-- Migration 0117: new «گزارش روز» desk (Shahram order 25 Azar 1405) and move the
-- passenger-rights analytical report into it. Slug and publish date unchanged.
INSERT OR IGNORE INTO desks (id,code,title,description,is_active)
VALUES ('desk-daily-report','daily-report','گزارش روز','گزارش‌های تحلیلی روز؛ مسئله روز با تحلیل مستند حقوقی و راه عملی شهروند.',1);

INSERT OR IGNORE INTO org_units
(id,code,title,unit_type,parent_id,linked_desk_id,mission,responsibilities_json,is_active,sort_order)
VALUES
('org-dept-daily-report','department-daily-report','دپارتمان گزارش روز','editorial','org-editorial','desk-daily-report',
 'تولید گزارش تحلیلی مسئله روز در قالب مصوب فصل سوم.',
 '["گزارش تحلیلی روزانه با روتیتر و میان‌تیتر","تحلیل مستند با مواد دقیق قانون و راه عملی شهروند"]',
 1,92);

UPDATE articles SET desk_id='desk-daily-report', updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug='draft-74457600-6dad-4ab2-9078-7e87a81f1bda';

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
VALUES ('daily-report-desk-0117', NULL, 'article_moved_to_daily_report_desk', 'article',
 'draft-74457600-6dad-4ab2-9078-7e87a81f1bda',
 '{"migration":"0117","from":"rights","to":"daily-report","reason":"Shahram order: section should be گزارش روز not حقوق شهروندی"}');
