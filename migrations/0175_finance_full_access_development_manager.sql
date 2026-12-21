-- دستور شهرام مختاری (۱ دی ۱۴۰۵): «مدیر ارشد و مدیر توسعه و برنامه‌ریزی هم من هستم».
-- نقش مدیر توسعه و برنامه‌ریزی (development_manager) نیز دسترسی کامل مدیریت مالی می‌گیرد؛
-- حساب شهرام مختاری هر دو نقش admin و development_manager را دارد و به نقش دیگری دسترسی داده نمی‌شود.
INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,max_amount_rial,starts_at,created_by)
SELECT r.id,p.code,'global',NULL,'*',NULL,strftime('%Y-%m-%dT%H:%M:%fZ','now'),
  (SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles ar ON ar.id=ur.role_id WHERE ar.code='admin' AND u.status='active' ORDER BY u.created_at LIMIT 1)
FROM roles r CROSS JOIN fin_permissions p
WHERE r.code = 'development_manager';

INSERT OR IGNORE INTO fin_audit_logs(id,actor_user_id,action,entity_type,entity_id,after_json,created_at)
VALUES('audit-finance-full-access-development-manager-1405',
  (SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles ar ON ar.id=ur.role_id WHERE ar.code='admin' AND u.status='active' ORDER BY u.created_at LIMIT 1),
  'permission_granted','finance','development_manager',
  '{"permissions":20,"full_access_role":"development_manager","document":"دستور شهرام مختاری ـ مدیر ارشد و مدیر توسعه و برنامه‌ریزی ـ ۱ دی ۱۴۰۵"}',
  strftime('%Y-%m-%dT%H:%M:%fZ','now'));
