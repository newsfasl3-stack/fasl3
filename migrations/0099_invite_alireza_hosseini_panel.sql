-- دعوت ورود به پنل برای آقای علیرضا حسینی، بازرس فصل سوم
-- (دستور صریح شهرام مختاری، ۲۴ آذر ۱۴۰۵؛ فقط همین دعوت ارسال می‌شود
-- و قفل ارسال ایمیل برای سایر دعوت‌ها برقرار می‌ماند).
-- توکن خام فقط در ایمیل دعوت است؛ اینجا فقط هش SHA-256 آن می‌نشیند.
-- پیوند یک‌بارمصرف و هفت‌روزه است و در نخستین ورود، نام کاربری و
-- گذرواژه توسط خود ایشان تعیین می‌شود.

UPDATE user_invitations
SET status='revoked', revoked_at='2026-12-15T08:15:54.000Z', updated_at='2026-12-15T08:15:54.000Z'
WHERE lower(email)='alirezahosseini60@gmail.com' AND status='pending';

INSERT INTO user_invitations
  (id, display_name, email, org_unit_id, role_id, token_hash, status,
   email_status, invited_by, expires_at, sent_at, created_at, updated_at)
SELECT
  'invite-20261215-alireza-hosseini-auditor',
  'علیرضا حسینی',
  'alirezahosseini60@gmail.com',
  o.id, r.id, '6ee855cb6a4bd994df011390a0f89cdf3545c52eae5fa7b891f6a32f0d04deab', 'pending',
  'sent', appointer.id, '2026-12-22T08:15:54.000Z', '2026-12-15T08:15:54.000Z', '2026-12-15T08:15:54.000Z', '2026-12-15T08:15:54.000Z'
FROM org_units o
JOIN roles r ON r.code='auditor'
JOIN users appointer ON lower(trim(appointer.email))='mokhtari.sh@gmail.com'
WHERE o.code='auditor-office' AND o.is_active=1;

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'invite-email-sent-20261215-alireza-hosseini',
  appointer.id,
  'inspector_invite_email_sent',
  'user_invitation',
  'invite-20261215-alireza-hosseini-auditor',
  json_object(
    'name', 'علیرضا حسینی',
    'email', 'alirezahosseini60@gmail.com',
    'role', 'auditor',
    'note', 'ایمیل دعوت ورود به پنل با دستور صریح شهرام مختاری ارسال شد؛ پیوند یک‌بارمصرف هفت‌روزه و تعیین نام کاربری و گذرواژه در نخستین ورود.'
  )
FROM users appointer
WHERE lower(trim(appointer.email))='mokhtari.sh@gmail.com';
