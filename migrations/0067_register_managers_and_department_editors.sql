-- ثبت مدیران و دبیران دپارتمان‌های پایگاه خبری فصل سوم
-- فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.
--
-- این مهاجرت هیچ ایمیلی ارسال نمی‌کند و برای هیچ‌کس گذرواژه نمی‌سازد.
-- افراد تازه با وضعیت invited ثبت می‌شوند تا در ورود نخست، از مسیر
-- دعوت‌نامه، نام کاربری و گذرواژه اختصاصی خود را تعیین کنند.
-- دبیر فعلی هیچ دپارتمانی جایگزین نمی‌شود: اگر برای یک سمت، عضوی
-- غیر از فرد منصوب (و در دپارتمان‌های دارای دبیر نام‌برده، غیر از
-- پوشش موقت شهرام مختاری) وجود داشته باشد، عضویت تازه ساخته نمی‌شود
-- و تعارض در audit_logs ثبت می‌شود.

INSERT OR IGNORE INTO roles (id, code, title) VALUES
  ('role-admin', 'admin', 'مدیر سامانه'),
  ('role-managing-director', 'managing_director', 'مدیر مسئول'),
  ('role-development-manager', 'development_manager', 'مدیر توسعه و برنامه‌ریزی'),
  ('role-research-evaluation-manager', 'research_evaluation_manager', 'مدیر پژوهش و ارزیابی'),
  ('role-dept-citizenship-editor', 'dept_citizenship_editor', 'دبیر دپارتمان حقوق شهروندی'),
  ('role-dept-society-editor', 'dept_society_editor', 'دبیر دپارتمان حقوق و جامعه'),
  ('role-dept-education-editor', 'dept_education_editor', 'دبیر دپارتمان آموزش و مشاوره حقوقی عمومی'),
  ('role-dept-business-editor', 'dept_business_editor', 'دبیر دپارتمان حقوق کسب‌وکار، نوآوری و اقتصاد'),
  ('role-dept-multimedia-editor', 'dept_multimedia_editor', 'دبیر دپارتمان چندرسانه‌ای و شبکه‌های اجتماعی'),
  ('role-dept-international-editor', 'dept_international_editor', 'دبیر دپارتمان بین‌الملل'),
  ('role-dept-other-editor', 'dept_other_editor', 'دبیر دپارتمان سایر');

-- ثبت اشخاص اعلام‌شده بر پایه ایمیل؛ حساب موجود دوباره ساخته نمی‌شود.
INSERT INTO users (id, display_name, email, password_hash, status)
SELECT 'user-hossein-askari-rad', 'حسین عسکری‌راد', 'askariradd@gmail.com', NULL, 'invited'
WHERE NOT EXISTS (SELECT 1 FROM users existing WHERE lower(trim(existing.email)) = 'askariradd@gmail.com');
INSERT INTO users (id, display_name, email, password_hash, status)
SELECT 'user-shahram-mokhtari', 'شهرام مختاری', 'mokhtari.sh@gmail.com', NULL, 'invited'
WHERE NOT EXISTS (SELECT 1 FROM users existing WHERE lower(trim(existing.email)) = 'mokhtari.sh@gmail.com');
INSERT INTO users (id, display_name, email, password_hash, status)
SELECT 'user-nazari-nejad', 'دکتر نظری‌نژاد', 'm.nazarinejad@gmail.com', NULL, 'invited'
WHERE NOT EXISTS (SELECT 1 FROM users existing WHERE lower(trim(existing.email)) = 'm.nazarinejad@gmail.com');
INSERT INTO users (id, display_name, email, password_hash, status)
SELECT 'user-ali-khajoee-rad', 'علی خواجویی‌راد', 'khajoee.ali@gmail.com', NULL, 'invited'
WHERE NOT EXISTS (SELECT 1 FROM users existing WHERE lower(trim(existing.email)) = 'khajoee.ali@gmail.com');
INSERT INTO users (id, display_name, email, password_hash, status)
SELECT 'user-sirous-shahryari', 'سیروس شهریاری', 'sirousshahryari@gmail.com', NULL, 'invited'
WHERE NOT EXISTS (SELECT 1 FROM users existing WHERE lower(trim(existing.email)) = 'sirousshahryari@gmail.com');
INSERT INTO users (id, display_name, email, password_hash, status)
SELECT 'user-mohammad-rahmani', 'محمد رحمانی', 'rahmani.mohammad@gmail.com', NULL, 'invited'
WHERE NOT EXISTS (SELECT 1 FROM users existing WHERE lower(trim(existing.email)) = 'rahmani.mohammad@gmail.com');

-- نام نمایشی اعلام‌شده برای همان حساب ایمیلی ثبت می‌شود؛ وضعیت و
-- گذرواژه حساب موجود دست نمی‌خورد.
UPDATE users SET display_name = 'حسین عسکری‌راد', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE lower(trim(email)) = 'askariradd@gmail.com';
UPDATE users SET display_name = 'شهرام مختاری', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE lower(trim(email)) = 'mokhtari.sh@gmail.com';
UPDATE users SET display_name = 'دکتر نظری‌نژاد', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE lower(trim(email)) = 'm.nazarinejad@gmail.com';
UPDATE users SET display_name = 'علی خواجویی‌راد', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE lower(trim(email)) = 'khajoee.ali@gmail.com';
UPDATE users SET display_name = 'سیروس شهریاری', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE lower(trim(email)) = 'sirousshahryari@gmail.com';
UPDATE users SET display_name = 'محمد رحمانی', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE lower(trim(email)) = 'rahmani.mohammad@gmail.com';

-- عضویت مدیران در واحد سازمانی مربوط، فقط اگر همان سمت در اختیار
-- شخص دیگری نباشد.
INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'انتصاب مدیرمسئول پایگاه خبری فصل سوم؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'managing-director' AND o.is_active = 1
JOIN roles r ON r.code = 'managing_director'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'askariradd@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'askariradd@gmail.com'
  );

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'انتصاب مدیر توسعه و برنامه‌ریزی پایگاه و مدیر ارشد سایت؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'development-planning' AND o.is_active = 1
JOIN roles r ON r.code = 'development_manager'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'mokhtari.sh@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'mokhtari.sh@gmail.com'
  );

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'انتصاب مدیر پژوهش و ارزیابی پایگاه خبری فصل سوم؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'research-evaluation' AND o.is_active = 1
JOIN roles r ON r.code = 'research_evaluation_manager'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'm.nazarinejad@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'm.nazarinejad@gmail.com'
  );

-- نقش مدیریتی فقط همراه عضویت سازمانی همان سمت اعطا می‌شود؛
-- شهرام مختاری علاوه بر مدیریت توسعه، مدیر ارشد سایت (admin) است.
INSERT OR IGNORE INTO user_roles (user_id, role_id)
SELECT m.user_id, m.role_id
FROM org_unit_members m
JOIN org_units o ON o.id = m.org_unit_id
JOIN roles r ON r.id = m.role_id
JOIN users u ON u.id = m.user_id
WHERE
  (lower(trim(u.email)) = 'askariradd@gmail.com' AND o.code = 'managing-director' AND r.code = 'managing_director')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'development-planning' AND r.code = 'development_manager')
  OR (lower(trim(u.email)) = 'm.nazarinejad@gmail.com' AND o.code = 'research-evaluation' AND r.code = 'research_evaluation_manager');

INSERT OR IGNORE INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u
JOIN roles r ON r.code IN ('admin', 'development_manager')
WHERE lower(trim(u.email)) = 'mokhtari.sh@gmail.com';

-- عضویت دبیران دپارتمان‌ها. در حقوق و جامعه، آموزش حقوقی و
-- حقوق کسب‌وکار و اقتصاد، پوشش موقت شهرام مانع انتصاب دبیر
-- نام‌برده نیست؛ اما دبیر فعلی دیگری جایگزین نمی‌شود.
INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'انتصاب دبیر دپارتمان حقوق شهروندی؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'department-citizenship' AND o.is_active = 1 AND o.unit_type = 'editorial'
JOIN roles r ON r.code = 'dept_citizenship_editor'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'mokhtari.sh@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'mokhtari.sh@gmail.com'
    AND NOT (
      'mokhtari.sh@gmail.com' <> 'mokhtari.sh@gmail.com'
      AND lower(trim(existing_user.email)) = 'mokhtari.sh@gmail.com'
    )
  );

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'انتصاب دبیر دپارتمان حقوق و جامعه؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'department-law-society' AND o.is_active = 1 AND o.unit_type = 'editorial'
JOIN roles r ON r.code = 'dept_society_editor'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'khajoee.ali@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'khajoee.ali@gmail.com'
    AND NOT (
      'khajoee.ali@gmail.com' <> 'mokhtari.sh@gmail.com'
      AND lower(trim(existing_user.email)) = 'mokhtari.sh@gmail.com'
    )
  );

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'انتصاب دبیر دپارتمان آموزش حقوقی؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'department-public-education' AND o.is_active = 1 AND o.unit_type = 'editorial'
JOIN roles r ON r.code = 'dept_education_editor'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'sirousshahryari@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'sirousshahryari@gmail.com'
    AND NOT (
      'sirousshahryari@gmail.com' <> 'mokhtari.sh@gmail.com'
      AND lower(trim(existing_user.email)) = 'mokhtari.sh@gmail.com'
    )
  );

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'انتصاب دبیر دپارتمان حقوق کسب‌وکار و اقتصاد؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'department-business-innovation-economy' AND o.is_active = 1 AND o.unit_type = 'editorial'
JOIN roles r ON r.code = 'dept_business_editor'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'rahmani.mohammad@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'rahmani.mohammad@gmail.com'
    AND NOT (
      'rahmani.mohammad@gmail.com' <> 'mokhtari.sh@gmail.com'
      AND lower(trim(existing_user.email)) = 'mokhtari.sh@gmail.com'
    )
  );

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'پوشش دپارتمان چندرسانه‌ای توسط مدیر ارشد سایت تا تأیید دبیر؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'department-multimedia-social' AND o.is_active = 1 AND o.unit_type = 'editorial'
JOIN roles r ON r.code = 'dept_multimedia_editor'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'mokhtari.sh@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'mokhtari.sh@gmail.com'
    AND NOT (
      'mokhtari.sh@gmail.com' <> 'mokhtari.sh@gmail.com'
      AND lower(trim(existing_user.email)) = 'mokhtari.sh@gmail.com'
    )
  );

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'پوشش دپارتمان بین‌الملل توسط مدیر ارشد سایت تا تأیید دبیر؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'department-international' AND o.is_active = 1 AND o.unit_type = 'editorial'
JOIN roles r ON r.code = 'dept_international_editor'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'mokhtari.sh@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'mokhtari.sh@gmail.com'
    AND NOT (
      'mokhtari.sh@gmail.com' <> 'mokhtari.sh@gmail.com'
      AND lower(trim(existing_user.email)) = 'mokhtari.sh@gmail.com'
    )
  );

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-' || o.code || '-' || r.code,
  o.id, u.id, r.id, appointer.id,
  'انتصاب دبیر دپارتمان سایر در صورت فقدان دبیر قبلی؛ فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'department-other' AND o.is_active = 1 AND o.unit_type = 'editorial'
JOIN roles r ON r.code = 'dept_other_editor'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'mokhtari.sh@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members existing
    JOIN users existing_user ON existing_user.id = existing.user_id
    WHERE existing.org_unit_id = o.id
      AND existing.role_id = r.id
      AND lower(trim(existing_user.email)) <> 'mokhtari.sh@gmail.com'
    AND NOT (
      'mokhtari.sh@gmail.com' <> 'mokhtari.sh@gmail.com'
      AND lower(trim(existing_user.email)) = 'mokhtari.sh@gmail.com'
    )
  );

-- سند پایان پوشش موقت شهرام در دپارتمان‌هایی که دبیر نام‌برده
-- آن‌ها اکنون عضو شده است.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-cover-retired-20261214-' || o.code,
  appointer.id,
  'department_editor_temporary_cover_retired',
  'org_unit',
  o.id,
  json_object(
    'org_unit', o.code,
    'role', r.code,
    'retired_email', 'mokhtari.sh@gmail.com',
    'editor_email', lower(trim(editor.email)),
    'note', 'پوشش موقت مدیر ارشد سایت با ثبت دبیر نام‌برده دپارتمان پایان یافت.'
  )
FROM org_units o
JOIN roles r ON r.code = 'dept_society_editor'
JOIN users editor ON lower(trim(editor.email)) = 'khajoee.ali@gmail.com'
JOIN org_unit_members editor_member
  ON editor_member.org_unit_id = o.id AND editor_member.role_id = r.id AND editor_member.user_id = editor.id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'department-law-society'
  AND EXISTS (
    SELECT 1 FROM org_unit_members cover
    WHERE cover.org_unit_id = o.id AND cover.role_id = r.id AND cover.user_id = appointer.id
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-cover-retired-20261214-' || o.code,
  appointer.id,
  'department_editor_temporary_cover_retired',
  'org_unit',
  o.id,
  json_object(
    'org_unit', o.code,
    'role', r.code,
    'retired_email', 'mokhtari.sh@gmail.com',
    'editor_email', lower(trim(editor.email)),
    'note', 'پوشش موقت مدیر ارشد سایت با ثبت دبیر نام‌برده دپارتمان پایان یافت.'
  )
FROM org_units o
JOIN roles r ON r.code = 'dept_education_editor'
JOIN users editor ON lower(trim(editor.email)) = 'sirousshahryari@gmail.com'
JOIN org_unit_members editor_member
  ON editor_member.org_unit_id = o.id AND editor_member.role_id = r.id AND editor_member.user_id = editor.id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'department-public-education'
  AND EXISTS (
    SELECT 1 FROM org_unit_members cover
    WHERE cover.org_unit_id = o.id AND cover.role_id = r.id AND cover.user_id = appointer.id
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-cover-retired-20261214-' || o.code,
  appointer.id,
  'department_editor_temporary_cover_retired',
  'org_unit',
  o.id,
  json_object(
    'org_unit', o.code,
    'role', r.code,
    'retired_email', 'mokhtari.sh@gmail.com',
    'editor_email', lower(trim(editor.email)),
    'note', 'پوشش موقت مدیر ارشد سایت با ثبت دبیر نام‌برده دپارتمان پایان یافت.'
  )
FROM org_units o
JOIN roles r ON r.code = 'dept_business_editor'
JOIN users editor ON lower(trim(editor.email)) = 'rahmani.mohammad@gmail.com'
JOIN org_unit_members editor_member
  ON editor_member.org_unit_id = o.id AND editor_member.role_id = r.id AND editor_member.user_id = editor.id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'department-business-innovation-economy'
  AND EXISTS (
    SELECT 1 FROM org_unit_members cover
    WHERE cover.org_unit_id = o.id AND cover.role_id = r.id AND cover.user_id = appointer.id
  );

-- پایان پوشش موقت شهرام فقط در همان سه دپارتمان دارای دبیر نام‌برده.
DELETE FROM org_unit_members
WHERE user_id IN (SELECT id FROM users WHERE lower(trim(email)) = 'mokhtari.sh@gmail.com')
  AND org_unit_id IN (
    SELECT o.id FROM org_units o
    JOIN roles r ON r.code IN ('dept_society_editor', 'dept_education_editor', 'dept_business_editor')
    JOIN org_unit_members editor_member ON editor_member.org_unit_id = o.id AND editor_member.role_id = r.id
    JOIN users editor ON editor.id = editor_member.user_id
    WHERE
      (o.code = 'department-law-society' AND r.code = 'dept_society_editor' AND lower(trim(editor.email)) = 'khajoee.ali@gmail.com')
      OR (o.code = 'department-public-education' AND r.code = 'dept_education_editor' AND lower(trim(editor.email)) = 'sirousshahryari@gmail.com')
      OR (o.code = 'department-business-innovation-economy' AND r.code = 'dept_business_editor' AND lower(trim(editor.email)) = 'rahmani.mohammad@gmail.com')
  )
  AND role_id IN (
    SELECT id FROM roles
    WHERE code IN ('dept_society_editor', 'dept_education_editor', 'dept_business_editor')
  );

DELETE FROM user_roles
WHERE user_id IN (SELECT id FROM users WHERE lower(trim(email)) = 'mokhtari.sh@gmail.com')
  AND role_id IN (
    SELECT r.id FROM roles r
    JOIN org_units o ON
      (o.code = 'department-law-society' AND r.code = 'dept_society_editor')
      OR (o.code = 'department-public-education' AND r.code = 'dept_education_editor')
      OR (o.code = 'department-business-innovation-economy' AND r.code = 'dept_business_editor')
    JOIN org_unit_members editor_member ON editor_member.org_unit_id = o.id AND editor_member.role_id = r.id
    JOIN users editor ON editor.id = editor_member.user_id
    WHERE lower(trim(editor.email)) IN (
      'khajoee.ali@gmail.com', 'sirousshahryari@gmail.com', 'rahmani.mohammad@gmail.com'
    )
  )
  AND NOT EXISTS (
    SELECT 1 FROM org_unit_members remaining
    WHERE remaining.user_id = user_roles.user_id
      AND remaining.role_id = user_roles.role_id
  );

-- نقش دبیری فقط همراه عضویت سازمانی همان دپارتمان اعطا می‌شود.
INSERT OR IGNORE INTO user_roles (user_id, role_id)
SELECT m.user_id, m.role_id
FROM org_unit_members m
JOIN org_units o ON o.id = m.org_unit_id
JOIN roles r ON r.id = m.role_id
JOIN users u ON u.id = m.user_id
WHERE
  (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'department-citizenship' AND r.code = 'dept_citizenship_editor')
  OR (lower(trim(u.email)) = 'khajoee.ali@gmail.com' AND o.code = 'department-law-society' AND r.code = 'dept_society_editor')
  OR (lower(trim(u.email)) = 'sirousshahryari@gmail.com' AND o.code = 'department-public-education' AND r.code = 'dept_education_editor')
  OR (lower(trim(u.email)) = 'rahmani.mohammad@gmail.com' AND o.code = 'department-business-innovation-economy' AND r.code = 'dept_business_editor')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'department-multimedia-social' AND r.code = 'dept_multimedia_editor')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'department-international' AND r.code = 'dept_international_editor')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'department-other' AND r.code = 'dept_other_editor');

-- سند حسابرسی انتصاب‌های ثبت‌شده.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-registered-20261214-' || o.code || '-' || r.code,
  appointer.id,
  'manager_or_department_editor_appointment_registered',
  'org_unit',
  o.id,
  json_object(
    'name', u.display_name,
    'email', lower(trim(u.email)),
    'org_unit', o.code,
    'role', r.code,
    'note', 'انتصاب بر پایه فهرست اعلامی شهرام مختاری، ۲۳ آذر ۱۴۰۵؛ هیچ ایمیلی ارسال نشده است.'
  )
FROM org_unit_members m
JOIN org_units o ON o.id = m.org_unit_id
JOIN roles r ON r.id = m.role_id
JOIN users u ON u.id = m.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE
  (lower(trim(u.email)) = 'askariradd@gmail.com' AND o.code = 'managing-director' AND r.code = 'managing_director')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'development-planning' AND r.code = 'development_manager')
  OR (lower(trim(u.email)) = 'm.nazarinejad@gmail.com' AND o.code = 'research-evaluation' AND r.code = 'research_evaluation_manager')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'department-citizenship' AND r.code = 'dept_citizenship_editor')
  OR (lower(trim(u.email)) = 'khajoee.ali@gmail.com' AND o.code = 'department-law-society' AND r.code = 'dept_society_editor')
  OR (lower(trim(u.email)) = 'sirousshahryari@gmail.com' AND o.code = 'department-public-education' AND r.code = 'dept_education_editor')
  OR (lower(trim(u.email)) = 'rahmani.mohammad@gmail.com' AND o.code = 'department-business-innovation-economy' AND r.code = 'dept_business_editor')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'department-multimedia-social' AND r.code = 'dept_multimedia_editor')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'department-international' AND r.code = 'dept_international_editor')
  OR (lower(trim(u.email)) = 'mokhtari.sh@gmail.com' AND o.code = 'department-other' AND r.code = 'dept_other_editor');

-- اگر سمت در اختیار شخص دیگری بوده است، او حفظ شده و تعارض برای
-- بررسی مدیر ارشد ثبت می‌شود؛ انتصاب اعلامی روی او نوشته نمی‌شود.
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-conflict-20261214-managing-director-managing_director',
  appointer.id,
  'manager_or_department_editor_appointment_conflict',
  'org_unit',
  o.id,
  json_object(
    'declared_email', 'askariradd@gmail.com',
    'org_unit', 'managing-director',
    'role', 'managing_director',
    'existing_editor_email', lower(trim(existing_user.email)),
    'note', 'سمت در اختیار شخص دیگری است؛ عضو فعلی حفظ شد و انتصاب اعلامی جایگزین او نشد.'
  )
FROM org_units o
JOIN roles r ON r.code = 'managing_director'
JOIN org_unit_members existing ON existing.org_unit_id = o.id AND existing.role_id = r.id
JOIN users existing_user ON existing_user.id = existing.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'managing-director'
  AND lower(trim(existing_user.email)) <> 'askariradd@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members declared
    JOIN users declared_user ON declared_user.id = declared.user_id
    WHERE declared.org_unit_id = o.id
      AND declared.role_id = r.id
      AND lower(trim(declared_user.email)) = 'askariradd@gmail.com'
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-conflict-20261214-development-planning-development_manager',
  appointer.id,
  'manager_or_department_editor_appointment_conflict',
  'org_unit',
  o.id,
  json_object(
    'declared_email', 'mokhtari.sh@gmail.com',
    'org_unit', 'development-planning',
    'role', 'development_manager',
    'existing_editor_email', lower(trim(existing_user.email)),
    'note', 'سمت در اختیار شخص دیگری است؛ عضو فعلی حفظ شد و انتصاب اعلامی جایگزین او نشد.'
  )
FROM org_units o
JOIN roles r ON r.code = 'development_manager'
JOIN org_unit_members existing ON existing.org_unit_id = o.id AND existing.role_id = r.id
JOIN users existing_user ON existing_user.id = existing.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'development-planning'
  AND lower(trim(existing_user.email)) <> 'mokhtari.sh@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members declared
    JOIN users declared_user ON declared_user.id = declared.user_id
    WHERE declared.org_unit_id = o.id
      AND declared.role_id = r.id
      AND lower(trim(declared_user.email)) = 'mokhtari.sh@gmail.com'
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-conflict-20261214-research-evaluation-research_evaluation_manager',
  appointer.id,
  'manager_or_department_editor_appointment_conflict',
  'org_unit',
  o.id,
  json_object(
    'declared_email', 'm.nazarinejad@gmail.com',
    'org_unit', 'research-evaluation',
    'role', 'research_evaluation_manager',
    'existing_editor_email', lower(trim(existing_user.email)),
    'note', 'سمت در اختیار شخص دیگری است؛ عضو فعلی حفظ شد و انتصاب اعلامی جایگزین او نشد.'
  )
FROM org_units o
JOIN roles r ON r.code = 'research_evaluation_manager'
JOIN org_unit_members existing ON existing.org_unit_id = o.id AND existing.role_id = r.id
JOIN users existing_user ON existing_user.id = existing.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'research-evaluation'
  AND lower(trim(existing_user.email)) <> 'm.nazarinejad@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members declared
    JOIN users declared_user ON declared_user.id = declared.user_id
    WHERE declared.org_unit_id = o.id
      AND declared.role_id = r.id
      AND lower(trim(declared_user.email)) = 'm.nazarinejad@gmail.com'
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-conflict-20261214-department-citizenship-dept_citizenship_editor',
  appointer.id,
  'manager_or_department_editor_appointment_conflict',
  'org_unit',
  o.id,
  json_object(
    'declared_email', 'mokhtari.sh@gmail.com',
    'org_unit', 'department-citizenship',
    'role', 'dept_citizenship_editor',
    'existing_editor_email', lower(trim(existing_user.email)),
    'note', 'سمت در اختیار شخص دیگری است؛ عضو فعلی حفظ شد و انتصاب اعلامی جایگزین او نشد.'
  )
FROM org_units o
JOIN roles r ON r.code = 'dept_citizenship_editor'
JOIN org_unit_members existing ON existing.org_unit_id = o.id AND existing.role_id = r.id
JOIN users existing_user ON existing_user.id = existing.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'department-citizenship'
  AND lower(trim(existing_user.email)) <> 'mokhtari.sh@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members declared
    JOIN users declared_user ON declared_user.id = declared.user_id
    WHERE declared.org_unit_id = o.id
      AND declared.role_id = r.id
      AND lower(trim(declared_user.email)) = 'mokhtari.sh@gmail.com'
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-conflict-20261214-department-law-society-dept_society_editor',
  appointer.id,
  'manager_or_department_editor_appointment_conflict',
  'org_unit',
  o.id,
  json_object(
    'declared_email', 'khajoee.ali@gmail.com',
    'org_unit', 'department-law-society',
    'role', 'dept_society_editor',
    'existing_editor_email', lower(trim(existing_user.email)),
    'note', 'سمت در اختیار شخص دیگری است؛ عضو فعلی حفظ شد و انتصاب اعلامی جایگزین او نشد.'
  )
FROM org_units o
JOIN roles r ON r.code = 'dept_society_editor'
JOIN org_unit_members existing ON existing.org_unit_id = o.id AND existing.role_id = r.id
JOIN users existing_user ON existing_user.id = existing.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'department-law-society'
  AND lower(trim(existing_user.email)) <> 'khajoee.ali@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members declared
    JOIN users declared_user ON declared_user.id = declared.user_id
    WHERE declared.org_unit_id = o.id
      AND declared.role_id = r.id
      AND lower(trim(declared_user.email)) = 'khajoee.ali@gmail.com'
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-conflict-20261214-department-public-education-dept_education_editor',
  appointer.id,
  'manager_or_department_editor_appointment_conflict',
  'org_unit',
  o.id,
  json_object(
    'declared_email', 'sirousshahryari@gmail.com',
    'org_unit', 'department-public-education',
    'role', 'dept_education_editor',
    'existing_editor_email', lower(trim(existing_user.email)),
    'note', 'سمت در اختیار شخص دیگری است؛ عضو فعلی حفظ شد و انتصاب اعلامی جایگزین او نشد.'
  )
FROM org_units o
JOIN roles r ON r.code = 'dept_education_editor'
JOIN org_unit_members existing ON existing.org_unit_id = o.id AND existing.role_id = r.id
JOIN users existing_user ON existing_user.id = existing.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'department-public-education'
  AND lower(trim(existing_user.email)) <> 'sirousshahryari@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members declared
    JOIN users declared_user ON declared_user.id = declared.user_id
    WHERE declared.org_unit_id = o.id
      AND declared.role_id = r.id
      AND lower(trim(declared_user.email)) = 'sirousshahryari@gmail.com'
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-conflict-20261214-department-business-innovation-economy-dept_business_editor',
  appointer.id,
  'manager_or_department_editor_appointment_conflict',
  'org_unit',
  o.id,
  json_object(
    'declared_email', 'rahmani.mohammad@gmail.com',
    'org_unit', 'department-business-innovation-economy',
    'role', 'dept_business_editor',
    'existing_editor_email', lower(trim(existing_user.email)),
    'note', 'سمت در اختیار شخص دیگری است؛ عضو فعلی حفظ شد و انتصاب اعلامی جایگزین او نشد.'
  )
FROM org_units o
JOIN roles r ON r.code = 'dept_business_editor'
JOIN org_unit_members existing ON existing.org_unit_id = o.id AND existing.role_id = r.id
JOIN users existing_user ON existing_user.id = existing.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'department-business-innovation-economy'
  AND lower(trim(existing_user.email)) <> 'rahmani.mohammad@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members declared
    JOIN users declared_user ON declared_user.id = declared.user_id
    WHERE declared.org_unit_id = o.id
      AND declared.role_id = r.id
      AND lower(trim(declared_user.email)) = 'rahmani.mohammad@gmail.com'
  );

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-conflict-20261214-department-other-dept_other_editor',
  appointer.id,
  'manager_or_department_editor_appointment_conflict',
  'org_unit',
  o.id,
  json_object(
    'declared_email', 'mokhtari.sh@gmail.com',
    'org_unit', 'department-other',
    'role', 'dept_other_editor',
    'existing_editor_email', lower(trim(existing_user.email)),
    'note', 'سمت در اختیار شخص دیگری است؛ عضو فعلی حفظ شد و انتصاب اعلامی جایگزین او نشد.'
  )
FROM org_units o
JOIN roles r ON r.code = 'dept_other_editor'
JOIN org_unit_members existing ON existing.org_unit_id = o.id AND existing.role_id = r.id
JOIN users existing_user ON existing_user.id = existing.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE o.code = 'department-other'
  AND lower(trim(existing_user.email)) <> 'mokhtari.sh@gmail.com'
  AND NOT EXISTS (
    SELECT 1
    FROM org_unit_members declared
    JOIN users declared_user ON declared_user.id = declared.user_id
    WHERE declared.org_unit_id = o.id
      AND declared.role_id = r.id
      AND lower(trim(declared_user.email)) = 'mokhtari.sh@gmail.com'
  );

-- بازرس پایگاه: آقای علیرضا حسینی (اعلام شهرام مختاری، ۲۳ آذر ۱۴۰۵).
-- دسترسی: مشاهده پنل مدیریت و ارسال خبر خودش؛ بدون حذف خبر، بدون
-- ویرایش خبر دیگران و بدون تأیید نهایی/انتشار. حساب invited و بدون
-- گذرواژه است و هیچ ایمیلی ارسال نمی‌شود.
INSERT OR IGNORE INTO roles (id, code, title) VALUES
  ('role-auditor', 'auditor', 'بازرس');

INSERT INTO users (id, display_name, email, password_hash, status)
SELECT 'user-alireza-hosseini', 'علیرضا حسینی', 'alirezahosseini60@gmail.com', NULL, 'invited'
WHERE NOT EXISTS (
  SELECT 1 FROM users existing
  WHERE lower(trim(existing.email)) = 'alirezahosseini60@gmail.com'
);

UPDATE users SET display_name = 'علیرضا حسینی',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE lower(trim(email)) = 'alirezahosseini60@gmail.com';

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appointment-20261214-auditor-office-auditor',
  o.id, u.id, r.id, appointer.id,
  'انتصاب بازرس پایگاه خبری فصل سوم؛ مشاهده پنل و ارسال خبر، بدون حذف یا ویرایش خبر دیگران. اعلام شهرام مختاری، ۲۳ آذر ۱۴۰۵.'
FROM users u
JOIN org_units o ON o.code = 'auditor-office' AND o.is_active = 1
JOIN roles r ON r.code = 'auditor'
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'alirezahosseini60@gmail.com';

INSERT OR IGNORE INTO user_roles (user_id, role_id)
SELECT m.user_id, m.role_id
FROM org_unit_members m
JOIN org_units o ON o.id = m.org_unit_id AND o.code = 'auditor-office'
JOIN roles r ON r.id = m.role_id AND r.code = 'auditor'
JOIN users u ON u.id = m.user_id
WHERE lower(trim(u.email)) = 'alirezahosseini60@gmail.com';

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
SELECT
  'appointment-registered-20261214-auditor-office-auditor',
  appointer.id,
  'inspector_appointment_registered',
  'org_unit',
  o.id,
  json_object(
    'name', u.display_name,
    'email', lower(trim(u.email)),
    'org_unit', o.code,
    'role', r.code,
    'permissions', 'مشاهده پنل مدیریت و ارسال خبر خودش؛ بدون حذف، بدون ویرایش خبر دیگران، بدون تأیید نهایی و انتشار',
    'note', 'انتصاب بازرس بر پایه اعلام شهرام مختاری، ۲۳ آذر ۱۴۰۵؛ هیچ ایمیلی ارسال نشده است.'
  )
FROM org_unit_members m
JOIN org_units o ON o.id = m.org_unit_id AND o.code = 'auditor-office'
JOIN roles r ON r.id = m.role_id AND r.code = 'auditor'
JOIN users u ON u.id = m.user_id
JOIN users appointer ON lower(trim(appointer.email)) = 'mokhtari.sh@gmail.com'
WHERE lower(trim(u.email)) = 'alirezahosseini60@gmail.com';
