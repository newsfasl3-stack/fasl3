-- Appoint the site manager as secretary only for editorial desks that have no secretary.
-- The exact active account is resolved by email at migration time; no user or article data is created.
INSERT OR IGNORE INTO roles (id, code, title)
VALUES ('role-dept-other-editor', 'dept_other_editor', 'دبیر دپارتمان سایر');

INSERT OR IGNORE INTO org_unit_members
  (id, org_unit_id, user_id, role_id, appointed_by, note)
SELECT
  'appoint-manager-' || o.code,
  o.id,
  u.id,
  r.id,
  u.id,
  'انتصاب مدیر ارشد سایت به‌عنوان دبیر دپارتمان فاقد دبیر؛ به درخواست مدیر ارشد.'
FROM users u
JOIN org_units o ON o.is_active=1 AND o.unit_type='editorial'
JOIN roles r ON (
  (o.code='department-multimedia-social' AND r.code='dept_multimedia_editor') OR
  (o.code='department-international' AND r.code='dept_international_editor') OR
  (o.code='department-other' AND r.code='dept_other_editor')
)
WHERE lower(trim(u.email))='mokhtari.sh@gmail.com'
  AND u.status='active'
  AND NOT EXISTS (
    SELECT 1 FROM org_unit_members m
    WHERE m.org_unit_id=o.id AND m.role_id=r.id
  );

INSERT OR IGNORE INTO user_roles (user_id, role_id)
SELECT m.user_id, m.role_id
FROM org_unit_members m
JOIN users u ON u.id=m.user_id
JOIN roles r ON r.id=m.role_id
WHERE lower(trim(u.email))='mokhtari.sh@gmail.com'
  AND r.code IN ('dept_multimedia_editor','dept_international_editor','dept_other_editor')
  AND m.org_unit_id IN ('org-dept-multimedia','org-dept-international','org-dept-other');
