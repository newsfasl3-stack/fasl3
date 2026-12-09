-- Keep an explicit editorial destination for subjects outside specialist desks.
INSERT OR IGNORE INTO desks (id,code,title,description,is_active)
VALUES ('desk-other','other','سایر','سوژه‌هایی که در موضوع هیچ‌یک از دپارتمان‌های تخصصی فعال قرار نمی‌گیرند.',1);

INSERT OR IGNORE INTO org_units
(id,code,title,unit_type,parent_id,linked_desk_id,mission,responsibilities_json,is_active,sort_order)
VALUES
('org-dept-other','department-other','دپارتمان سایر','editorial','org-editorial','desk-other',
 'دریافت و پیگیری سوژه‌هایی که در حوزه تخصصی هیچ‌یک از دپارتمان‌های دیگر قرار نمی‌گیرند.',
 '["دسته‌بندی و پیگیری سوژه‌های خارج از موضوع دپارتمان‌های تخصصی","ارجاع سوژه به مسیر تحریریه متناسب در صورت نیاز"]',
 1,95);
