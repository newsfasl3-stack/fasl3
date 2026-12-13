-- تأیید دوگانه خبر حساس و تأیید تحریریه دبیر دپارتمان (بسته ۲ اصلاح گردش،
-- تصمیم‌های ۱ و ۲ بررسی ۲۲ آذر ۱۴۰۵). مهاجرت حداقلی و امن برای داده:
-- فقط ستون‌های تازه با مقدار تهی و لغو مجوزهای انتشار خودکار تلگرامی که
-- با پیش‌فرض قدیمی «برمی‌دارم» ثبت شده بودند. چون مجوز صریح دکمه دوم هم
-- با همان authorization_source ثبت می‌شد و از مجوز ضمنی قدیمی قابل تفکیک
-- نیست، همه مجوزهای تلگرامی گردش‌های ناتمام لغو می‌شوند تا انتشار خودکار
-- فقط با مجوز صریح تازه انجام شود؛ هیچ خبر یا گردش دیگری حذف نمی‌شود.
ALTER TABLE editorial_review_queue ADD COLUMN chief_decision_by TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE editorial_review_queue ADD COLUMN chief_decision_at TEXT;
ALTER TABLE editorial_review_queue ADD COLUMN site_manager_decision_by TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE editorial_review_queue ADD COLUMN site_manager_decision_at TEXT;
ALTER TABLE editorial_review_queue ADD COLUMN dept_editor_approved_by TEXT REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE editorial_review_queue ADD COLUMN dept_editor_approved_at TEXT;
ALTER TABLE editorial_review_queue ADD COLUMN dept_editor_approval_note TEXT;

UPDATE publication_workflows
SET input_json = json_set(
      COALESCE(input_json, '{}'),
      '$.auto_publish', json('false'),
      '$.authorization_source', NULL
    ),
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE json_valid(COALESCE(input_json, '{}'))
  AND json_extract(input_json, '$.authorization_source') = 'telegram_explicit_automatic_selection'
  AND status NOT IN ('completed', 'cancelled');
