-- مدل اختیار شهرام (۷ دی ۱۴۰۵): مدیر رسانه همه اختیارات سایت را دارد.
-- دارنده فعلی admin نقش مدیر رسانه را هم می‌گیرد تا هیچ اختیاری از دست نرود؛
-- «مدیر ارشد سایت» عنوان جداگانه نیست و admin همان «مدیر سامانه» است.
INSERT OR IGNORE INTO roles(id,code,title) VALUES('role-media-manager','media_manager','مدیر رسانه');
INSERT OR IGNORE INTO user_roles(user_id,role_id)
SELECT u.id,r.id FROM users u
JOIN user_roles ur ON ur.user_id=u.id
JOIN roles ar ON ar.id=ur.role_id AND ar.code='admin'
JOIN roles r ON r.code='media_manager'
WHERE u.status='active';
