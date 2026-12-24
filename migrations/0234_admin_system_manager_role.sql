-- دستور شهرام مختاری (۳ دی ۱۴۰۵): حساب mokhtari.sh@gmail.com مدیر سامانه (admin) باشد.
-- بررسی پیش از تغییر: این حساب هم‌اکنون تنها دارنده admin بود و managing_director
-- (مدیرمسئول) در اختیار حساب دیگری است و دست‌نخورده می‌ماند. این مهاجرت انتساب
-- admin را قطعی و عنوان نمایشی آن را «مدیر سامانه محترم» می‌کند و اگر
-- managing_director روی همین حساب بود، فقط از همین حساب برمی‌دارد.
INSERT INTO roles (id, code, title) VALUES ('role-admin', 'admin', 'مدیر سامانه محترم')
ON CONFLICT(code) DO UPDATE SET title='مدیر سامانه محترم';
INSERT OR IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id FROM users u JOIN roles r ON r.code='admin'
WHERE lower(trim(u.email))='mokhtari.sh@gmail.com';
DELETE FROM user_roles
WHERE user_id IN (SELECT id FROM users WHERE lower(trim(email))='mokhtari.sh@gmail.com')
  AND role_id IN (SELECT id FROM roles WHERE code='managing_director');
