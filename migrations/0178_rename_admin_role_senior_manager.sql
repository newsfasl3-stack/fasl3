-- «مدیر سامانه» همان نقش مدیر ارشد سایت (admin) است؛ نام نمایشی اصلاح می‌شود
-- تا در فهرست نقش‌ها و «مشاهده به‌عنوان» با نام درست دیده شود.
-- کد نقش و همه مجوزها (مالی و تأیید نهایی) دست‌نخورده می‌مانند.
UPDATE roles SET title='مدیر ارشد' WHERE code='admin';

-- شهرام می‌خواهد پنل مدیر مالی را خودش ببیند: نقش مدیر مالی به حساب
-- مدیر ارشد اضافه می‌شود تا در «مشاهده به‌عنوان» دیده شود؛ حساب تازه‌ای
-- ساخته نمی‌شود و دسترسی دیگران تغییر نمی‌کند.
INSERT OR IGNORE INTO roles(id,code,title) VALUES('role-finance-manager','finance_manager','مدیر مالی');
INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,created_by)
SELECT r.id,p.code,'global',NULL,'*',NULL FROM roles r JOIN fin_permissions p ON 1=1
WHERE r.code='finance_manager';
INSERT OR IGNORE INTO user_roles(user_id,role_id)
SELECT u.id,r.id FROM users u
JOIN user_roles ur ON ur.user_id=u.id
JOIN roles ar ON ar.id=ur.role_id AND ar.code='admin'
JOIN roles r ON r.code='finance_manager'
WHERE u.status='active';
