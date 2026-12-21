-- حقوق و دستمزد کارکنان و خبرنگاران فصل سوم ـ تکمیل استاندارد حسابداری حقوق
-- روی معماری موجود: قرارداد fin_contracts، تعهد fin_commitments، پرداخت fin_payments،
-- دسته پرداخت fin_payment_batches، فیش fin_payslips، قواعد کسور مصوب fin_deduction_rules،
-- پروفایل مالی fin_contributor_profiles، اعلان و ممیزی موجود. جدول تازه فقط برای
-- محاسبه حقوق ماهانه، حکم حقوق، کارکرد ماهانه، وام/مساعده و سند حسابداری است.
-- هیچ نرخ یا کسوری در این مهاجرت فعال نمی‌شود و هیچ پرداخت واقعی انجام نمی‌شود.

-- نقش کارمند: فقط مشاهده فیش و مبالغ خود
INSERT OR IGNORE INTO roles(id,code,title) VALUES('role-employee','employee','کارکنان فصل سوم');

INSERT OR IGNORE INTO fin_permissions(code,title,description,is_sensitive) VALUES
 ('fin.payroll.manage','مدیریت حقوق و دستمزد','ثبت کارمند و خبرنگار، قرارداد و حکم حقوق، کارکرد ماهانه، محاسبه حقوق، وام و مساعده و سند حسابداری حقوق',1),
 ('fin.expense.self.request','ثبت هزینه مأموریت و ایاب‌وذهاب خود','درخواست تسویه هزینه‌های ایاب‌وذهاب، مأموریت، اقامت و خوراک با تأیید قبلی و مستندات؛ جدا از حق‌الزحمه',0);

-- اعضای افتخاری و سایر همکاران می‌توانند هزینه مأموریت خود را درخواست کنند؛
-- تأیید و پرداخت در اختیار آنان نیست و همکاری افتخاری به حق‌الزحمه تبدیل نمی‌شود.
INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,created_by)
SELECT r.id,'fin.expense.self.request','global',NULL,'*',NULL FROM roles r
WHERE r.code IN ('volunteer_writer','scientific_collaborator','provincial_coordinator',
 'dept_citizenship_editor','dept_society_editor','dept_education_editor','dept_business_editor',
 'dept_multimedia_editor','dept_international_editor','dept_other_editor','desk_editor','chief_editor',
 'managing_director','development_manager','research_evaluation_manager','auditor','reporter',
 'provincial_reporter','employee','admin','media_manager','finance_manager','finance_support_manager');

-- تأیید قبلی و سند بایگانی‌شده هزینه‌های مأموریت و ایاب‌وذهاب
ALTER TABLE fin_expenses ADD COLUMN prior_approval_ref TEXT;
ALTER TABLE fin_expenses ADD COLUMN archive_document_id TEXT;
ALTER TABLE fin_expenses ADD COLUMN expense_group_id TEXT;
ALTER TABLE fin_expenses ADD COLUMN document_type TEXT;
ALTER TABLE fin_expenses ADD COLUMN document_amount_rial INTEGER;
ALTER TABLE fin_expenses ADD COLUMN document_date TEXT;
ALTER TABLE fin_expenses ADD COLUMN no_document_explanation TEXT;

-- دسترسی کامل نقش‌های مدیر موجود به مجوز تازه حقوق
INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,created_by)
SELECT r.id,'fin.payroll.manage','global',NULL,'*',NULL FROM roles r
WHERE r.code IN ('admin','development_manager','media_manager','managing_director','finance_manager','finance_support_manager');

-- کارمند فقط فیش و مبالغ خودش را می‌بیند
INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,created_by)
SELECT r.id,'fin.self.view','global',NULL,'*',NULL FROM roles r WHERE r.code='employee';

-- پرونده پرسنلی روی پروفایل مالی موجود
ALTER TABLE fin_contributor_profiles ADD COLUMN is_employee INTEGER NOT NULL DEFAULT 0 CHECK (is_employee IN (0,1));
ALTER TABLE fin_contributor_profiles ADD COLUMN employee_status TEXT NOT NULL DEFAULT 'inactive'
  CHECK (employee_status IN ('inactive','active','suspended','terminated'));
ALTER TABLE fin_contributor_profiles ADD COLUMN personnel_code TEXT;
ALTER TABLE fin_contributor_profiles ADD COLUMN job_title TEXT;
ALTER TABLE fin_contributor_profiles ADD COLUMN desk_id TEXT REFERENCES desks(id) ON DELETE SET NULL;
ALTER TABLE fin_contributor_profiles ADD COLUMN contract_type TEXT;
ALTER TABLE fin_contributor_profiles ADD COLUMN hired_on TEXT;
ALTER TABLE fin_contributor_profiles ADD COLUMN monthly_salary_rial INTEGER CHECK (monthly_salary_rial IS NULL OR monthly_salary_rial >= 0);
ALTER TABLE fin_contributor_profiles ADD COLUMN contract_id TEXT REFERENCES fin_contracts(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_fin_profile_personnel_code
  ON fin_contributor_profiles(personnel_code) WHERE personnel_code IS NOT NULL;

-- نوع فیش: تسویه حق‌التحریر خبرنگار یا فیش حقوقی کارمند
ALTER TABLE fin_payslips ADD COLUMN kind TEXT NOT NULL DEFAULT 'royalty'
  CHECK (kind IN ('royalty','payroll','expense_settlement'));

-- دامنه قاعده کسور: همه، فقط حق‌التحریر، یا فقط حقوق؛ پیش‌فرض موجود «همه» است
ALTER TABLE fin_deduction_rules ADD COLUMN applies_to TEXT NOT NULL DEFAULT 'all'
  CHECK (applies_to IN ('all','royalty','payroll'));

-- حکم حقوق: نسخه‌بندی‌شده، با اجزای ثابت حقوق و مزایا و مستند تصویب
CREATE TABLE IF NOT EXISTS fin_salary_decrees (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  contract_id TEXT REFERENCES fin_contracts(id) ON DELETE RESTRICT,
  decree_no TEXT NOT NULL,
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  base_salary_rial INTEGER NOT NULL CHECK (base_salary_rial >= 0),
  components_json TEXT NOT NULL DEFAULT '[]',
  approval_ref TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','superseded','cancelled')),
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(user_id,decree_no),
  CHECK (effective_to IS NULL OR effective_to > effective_from),
  CHECK ((status='approved' AND approved_by IS NOT NULL AND approved_at IS NOT NULL AND approval_ref IS NOT NULL) OR status<>'approved')
);
CREATE INDEX IF NOT EXISTS idx_fin_decree_user_status ON fin_salary_decrees(user_id,status,effective_from DESC);

-- کارکرد ماهانه: اضافه‌کاری، مأموریت، مرخصی، غیبت و سایر اقلام متغیر
-- مبلغ هر قلم فقط با مستند تصویب ثبت و پس از تأیید مستقل وارد محاسبه می‌شود؛
-- هیچ نرخ اضافه‌کاری یا مأموریتی در سامانه ساخته نمی‌شود.
CREATE TABLE IF NOT EXISTS fin_payroll_inputs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  period TEXT NOT NULL CHECK (period GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]'),
  input_type TEXT NOT NULL CHECK (input_type IN ('overtime','mission','leave','absence','other_earning','other_deduction')),
  quantity REAL NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  unit TEXT NOT NULL DEFAULT '',
  amount_rial INTEGER NOT NULL DEFAULT 0 CHECK (amount_rial >= 0),
  reason TEXT NOT NULL DEFAULT '',
  approval_ref TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','rejected','used')),
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  payroll_item_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK ((status IN ('approved','used') AND approved_by IS NOT NULL) OR status NOT IN ('approved','used'))
);
CREATE INDEX IF NOT EXISTS idx_fin_payroll_inputs_user_period ON fin_payroll_inputs(user_id,period,status);

-- وام و مساعده کارکنان؛ قسط فقط طبق همین سند مصوب از حقوق کسر می‌شود
CREATE TABLE IF NOT EXISTS fin_payroll_loans (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  loan_type TEXT NOT NULL DEFAULT 'loan' CHECK (loan_type IN ('loan','advance')),
  principal_rial INTEGER NOT NULL CHECK (principal_rial > 0),
  installment_rial INTEGER NOT NULL CHECK (installment_rial > 0),
  remaining_rial INTEGER NOT NULL CHECK (remaining_rial >= 0),
  starts_period TEXT NOT NULL CHECK (starts_period GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]'),
  approval_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','settled','cancelled')),
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK ((status IN ('active','settled') AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status NOT IN ('active','settled'))
);
CREATE INDEX IF NOT EXISTS idx_fin_payroll_loans_user ON fin_payroll_loans(user_id,status,starts_period);

-- محاسبه حقوق ماهانه هر کارمند
CREATE TABLE IF NOT EXISTS fin_payroll_items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  contract_id TEXT REFERENCES fin_contracts(id) ON DELETE RESTRICT,
  decree_id TEXT REFERENCES fin_salary_decrees(id) ON DELETE RESTRICT,
  budget_id TEXT REFERENCES fin_budgets(id) ON DELETE RESTRICT,
  commitment_id TEXT REFERENCES fin_commitments(id) ON DELETE RESTRICT,
  period TEXT NOT NULL CHECK (period GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]'),
  gross_amount_rial INTEGER NOT NULL CHECK (gross_amount_rial >= 0),
  deductions_amount_rial INTEGER NOT NULL DEFAULT 0 CHECK (deductions_amount_rial >= 0),
  net_amount_rial INTEGER NOT NULL CHECK (net_amount_rial >= 0),
  deduction_snapshot_json TEXT NOT NULL DEFAULT '[]',
  calculation_snapshot_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'calculated'
    CHECK (status IN ('calculated','reviewed','approved','in_batch','paid','cancelled')),
  correction_of TEXT REFERENCES fin_payroll_items(id) ON DELETE RESTRICT,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  reviewed_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  reviewed_at TEXT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (net_amount_rial = gross_amount_rial - deductions_amount_rial),
  CHECK ((status IN ('approved','in_batch','paid') AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status NOT IN ('approved','in_batch','paid'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_fin_payroll_user_period_active
  ON fin_payroll_items(user_id,period) WHERE status<>'cancelled';
CREATE INDEX IF NOT EXISTS idx_fin_payroll_period_status ON fin_payroll_items(period,status);

-- ردیف‌های فیش: اجزای حقوق و مزایا، کارکرد، کسورات و قسط وام
CREATE TABLE IF NOT EXISTS fin_payroll_lines (
  id TEXT PRIMARY KEY,
  payroll_item_id TEXT NOT NULL REFERENCES fin_payroll_items(id) ON DELETE RESTRICT,
  line_kind TEXT NOT NULL CHECK (line_kind IN ('earning','deduction')),
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  quantity REAL,
  unit TEXT NOT NULL DEFAULT '',
  amount_rial INTEGER NOT NULL CHECK (amount_rial >= 0),
  source_type TEXT NOT NULL DEFAULT '',
  source_id TEXT,
  snapshot_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_fin_payroll_lines_item ON fin_payroll_lines(payroll_item_id,line_kind);

-- سند حسابداری حقوق و مانده حساب‌ها
CREATE TABLE IF NOT EXISTS fin_journal_entries (
  id TEXT PRIMARY KEY,
  entry_no TEXT NOT NULL UNIQUE,
  period TEXT NOT NULL,
  document_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  description TEXT NOT NULL,
  total_debit_rial INTEGER NOT NULL CHECK (total_debit_rial >= 0),
  total_credit_rial INTEGER NOT NULL CHECK (total_credit_rial >= 0),
  status TEXT NOT NULL DEFAULT 'posted' CHECK (status IN ('draft','posted','reversed')),
  reversal_of TEXT REFERENCES fin_journal_entries(id) ON DELETE RESTRICT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  posted_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  posted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (total_debit_rial = total_credit_rial)
);
CREATE INDEX IF NOT EXISTS idx_fin_journal_period ON fin_journal_entries(period,status,created_at);
CREATE INDEX IF NOT EXISTS idx_fin_journal_document ON fin_journal_entries(document_type,document_id);

CREATE TABLE IF NOT EXISTS fin_journal_lines (
  id TEXT PRIMARY KEY,
  entry_id TEXT NOT NULL REFERENCES fin_journal_entries(id) ON DELETE RESTRICT,
  account_code TEXT NOT NULL,
  account_title TEXT NOT NULL,
  debit_rial INTEGER NOT NULL DEFAULT 0 CHECK (debit_rial >= 0),
  credit_rial INTEGER NOT NULL DEFAULT 0 CHECK (credit_rial >= 0),
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  description TEXT NOT NULL DEFAULT '',
  CHECK ((debit_rial > 0 AND credit_rial = 0) OR (credit_rial > 0 AND debit_rial = 0) OR (debit_rial = 0 AND credit_rial = 0))
);
CREATE INDEX IF NOT EXISTS idx_fin_journal_lines_account ON fin_journal_lines(account_code,entry_id);

-- سند قطعی حسابداری بازنویسی یا حذف نمی‌شود؛ اصلاح فقط با سند برگشتی است
CREATE TRIGGER IF NOT EXISTS trg_fin_journal_posted_immutable_update
BEFORE UPDATE OF entry_no,period,document_type,document_id,description,total_debit_rial,total_credit_rial,created_by,created_at
ON fin_journal_entries WHEN OLD.status='posted'
BEGIN SELECT RAISE(ABORT,'FIN_JOURNAL_POSTED_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_journal_posted_no_delete
BEFORE DELETE ON fin_journal_entries WHEN OLD.status IN ('posted','reversed')
BEGIN SELECT RAISE(ABORT,'FIN_JOURNAL_POSTED_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_journal_line_immutable_update
BEFORE UPDATE ON fin_journal_lines
BEGIN SELECT RAISE(ABORT,'FIN_JOURNAL_LINE_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_journal_line_immutable_delete
BEFORE DELETE ON fin_journal_lines
BEGIN SELECT RAISE(ABORT,'FIN_JOURNAL_LINE_IMMUTABLE'); END;

-- پرداخت حقوق فقط از محاسبه تأییدشده و هم‌مبلغ ساخته می‌شود
DROP TRIGGER IF EXISTS trg_fin_payment_source_guard;
CREATE TRIGGER trg_fin_payment_source_guard
BEFORE INSERT ON fin_payments
WHEN (NEW.source_document_type='royalty' AND NOT EXISTS (
  SELECT 1 FROM fin_royalty_items r WHERE r.id=NEW.source_document_id
    AND r.status IN ('approved','in_batch') AND r.net_amount_rial=NEW.amount_rial
))
OR (NEW.source_document_type='expense' AND NOT EXISTS (
  SELECT 1 FROM fin_expenses e WHERE e.id=NEW.source_document_id
    AND e.status='approved' AND e.amount_rial=NEW.amount_rial
))
OR (NEW.source_document_type='payroll' AND NOT EXISTS (
  SELECT 1 FROM fin_payroll_items p WHERE p.id=NEW.source_document_id
    AND p.status IN ('approved','in_batch') AND p.net_amount_rial=NEW.amount_rial
))
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_SOURCE_NOT_APPROVED'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_payment_paid_updates_payroll
AFTER UPDATE OF status ON fin_payments
WHEN NEW.status='paid' AND NEW.source_document_type='payroll'
BEGIN
  UPDATE fin_payroll_items SET status='paid'
  WHERE id=NEW.source_document_id AND status IN ('approved','in_batch');
END;

-- خبرنگاران موجود (اگر باشند) پرونده پرسنلی مشمول حق‌الزحمه می‌گیرند
INSERT INTO fin_contributor_profiles(user_id,employment_status,employment_basis,updated_at)
SELECT DISTINCT ur.user_id,'paid','خبرنگار فصل سوم ـ پرداخت بر اساس اثر طبق دستورالعمل جامع',strftime('%Y-%m-%dT%H:%M:%fZ','now')
FROM user_roles ur JOIN roles r ON r.id=ur.role_id
WHERE r.code IN ('reporter','provincial_reporter')
ON CONFLICT(user_id) DO UPDATE SET employment_status='paid';
