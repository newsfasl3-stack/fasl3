-- قاعده همکاری افتخاری: فقط خبرنگاران و کارکنان فصل سوم مشمول حق‌الزحمه‌اند؛
-- مدیران ستادی، دبیران دپارتمان‌ها، رابطین استانی و همکاران علمی/پژوهشی افتخاری و رایگان‌اند
-- (ماده ۱۳ دستورالعمل جامع و ماده ۷ شرح وظایف رابطین استانی).
ALTER TABLE fin_contributor_profiles ADD COLUMN employment_status TEXT NOT NULL DEFAULT 'honorary'
  CHECK (employment_status IN ('paid','honorary'));
ALTER TABLE fin_contributor_profiles ADD COLUMN employment_basis TEXT;
ALTER TABLE fin_contributor_profiles ADD COLUMN employment_approval_ref TEXT;

-- خبرنگاران و خبرنگاران استانی مشمول پرداخت بر اساس اثرند.
INSERT INTO fin_contributor_profiles(user_id,employment_status,employment_basis,updated_at)
SELECT DISTINCT ur.user_id,'paid','خبرنگار فصل سوم ـ پرداخت بر اساس اثر طبق دستورالعمل جامع',strftime('%Y-%m-%dT%H:%M:%fZ','now')
FROM user_roles ur JOIN roles r ON r.id=ur.role_id
WHERE r.code IN ('reporter','provincial_reporter')
ON CONFLICT(user_id) DO UPDATE SET employment_status='paid',
  employment_basis='خبرنگار فصل سوم ـ پرداخت بر اساس اثر طبق دستورالعمل جامع';

-- نقش‌های افتخاری شناخته‌شده صریح ثبت می‌شوند؛ پیش‌فرض بقیه هم افتخاری است.
INSERT INTO fin_contributor_profiles(user_id,employment_status,employment_basis,updated_at)
SELECT DISTINCT ur.user_id,'honorary','همکاری افتخاری و رایگان طبق دستورالعمل جامع',strftime('%Y-%m-%dT%H:%M:%fZ','now')
FROM user_roles ur JOIN roles r ON r.id=ur.role_id
WHERE r.code IN ('volunteer_writer','scientific_collaborator','provincial_coordinator',
  'dept_citizenship_editor','dept_society_editor','dept_education_editor',
  'dept_business_editor','dept_multimedia_editor','desk_editor','chief_editor',
  'managing_director','development_manager','research_evaluation_manager','auditor')
ON CONFLICT(user_id) DO NOTHING;

-- دبیران و سردبیر افتخاری‌اند؛ مجوز درخواست مبلغ از آن نقش‌ها برداشته می‌شود
-- (مشاهده مطالب و مبالغ خود می‌ماند؛ خبرنگارِ هم‌زمان از نقش خبرنگاری مجوز می‌گیرد).
DELETE FROM fin_role_permissions
WHERE permission_code='fin.self.request'
  AND role_id IN (SELECT id FROM roles WHERE code IN
    ('desk_editor','chief_editor','dept_citizenship_editor','dept_society_editor',
     'dept_education_editor','dept_business_editor','dept_multimedia_editor'));
