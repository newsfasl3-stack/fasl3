-- دستور شهرام (۱ دی ۱۴۰۵): دسترسی آقای علیرضا حسینی از بخش‌های
-- مدیریتی و فنی سایت بسته شود؛ فقط بازرس با مشاهده پنل تحریریه و
-- ارسال خبر خودش بماند. هر نقش یا دسترسی افزوده‌ای که در عمل روی
-- حساب او نشسته باشد برداشته می‌شود و انتصاب بازرسی او می‌ماند.
INSERT OR IGNORE INTO roles (id, code, title) VALUES ('role-auditor', 'auditor', 'بازرس');

INSERT OR IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u JOIN roles r ON r.code = 'auditor'
WHERE lower(trim(u.email)) = 'alirezahosseini60@gmail.com';

DELETE FROM user_roles
WHERE user_id IN (SELECT id FROM users WHERE lower(trim(email)) = 'alirezahosseini60@gmail.com')
  AND role_id NOT IN (SELECT id FROM roles WHERE code = 'auditor');

DELETE FROM user_panel_access
WHERE user_id IN (SELECT id FROM users WHERE lower(trim(email)) = 'alirezahosseini60@gmail.com');

DELETE FROM org_unit_members
WHERE user_id IN (SELECT id FROM users WHERE lower(trim(email)) = 'alirezahosseini60@gmail.com')
  AND NOT (
    org_unit_id IN (SELECT id FROM org_units WHERE code = 'auditor-office')
    AND role_id IN (SELECT id FROM roles WHERE code = 'auditor')
  );

-- امور مالی برای بازرس بسته است: مجوز نقش بازرس و تفویض‌های او لغو می‌شود.
DELETE FROM fin_role_permissions
WHERE role_id IN (SELECT id FROM roles WHERE code = 'auditor');

UPDATE fin_permission_delegations
SET revoked_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE grantee_id IN (SELECT id FROM users WHERE lower(trim(email)) = 'alirezahosseini60@gmail.com')
  AND revoked_at IS NULL;

INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT 'inspector-access-restricted-20261222', NULL,
  'inspector_management_access_closed', 'user', u.id,
  json_object('note', 'دستور شهرام، ۱ دی ۱۴۰۵: دسترسی بازرس از بخش‌های مدیریتی و فنی بسته شد؛ فقط مشاهده پنل تحریریه و ارسال خبر خودش.')
FROM users u
WHERE lower(trim(u.email)) = 'alirezahosseini60@gmail.com'
  AND NOT EXISTS (SELECT 1 FROM audit_logs WHERE id = 'inspector-access-restricted-20261222');
