-- تکمیل عملیاتی مدیریت مالی: پنل شخصی خبرنگار، فیش و اعلان، خزانه شبا، خروجی و بایگانی و پشتیبان
INSERT OR IGNORE INTO fin_permissions(code,title,description,is_sensitive) VALUES
 ('fin.self.request','ثبت درخواست حق‌التحریر خود','ثبت درخواست برای مطلب منتشرشده خود و اعتراض به سند خود',0),
 ('fin.self.view','مشاهده مطالب و مبالغ خود','مشاهده پرونده‌ها، پرداخت‌ها، فیش و اعلان‌های خود',0),
 ('fin.documents.archive','بایگانی مستندات مالی','بارگذاری و مشاهده مستندات بایگانی مالی',1),
 ('fin.backup.manage','پشتیبان و بازیابی مالی','ساخت پشتیبان و آزمون بازیابی',1);

-- مجوز محدود خبرنگار، خبرنگار استانی، دبیر میز، سردبیر و دبیران دپارتمان
INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,created_by)
SELECT r.id,p.code,'global',NULL,'*',NULL FROM roles r
JOIN fin_permissions p ON p.code IN ('fin.self.request','fin.self.view')
WHERE r.code IN ('reporter','provincial_reporter','desk_editor','chief_editor',
 'dept_citizenship_editor','dept_society_editor','dept_education_editor',
 'dept_business_editor','dept_multimedia_editor');

-- نقش‌های مدیریتی دارای دسترسی کامل، مجوزهای تازه را هم می‌گیرند
INSERT OR IGNORE INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key,created_by)
SELECT r.id,p.code,'global',NULL,'*',NULL FROM roles r
JOIN fin_permissions p ON p.code IN ('fin.self.request','fin.self.view','fin.documents.archive','fin.backup.manage')
WHERE r.code IN ('admin','development_manager','media_manager','finance_manager','finance_support_manager','managing_director');

CREATE TABLE IF NOT EXISTS fin_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  entity_type TEXT,
  entity_id TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_fin_notifications_user ON fin_notifications(user_id,read_at,created_at DESC);

CREATE TABLE IF NOT EXISTS fin_payslips (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  period TEXT NOT NULL,
  batch_id TEXT REFERENCES fin_payment_batches(id) ON DELETE RESTRICT,
  item_count INTEGER NOT NULL DEFAULT 0,
  gross_amount_rial INTEGER NOT NULL DEFAULT 0,
  deductions_amount_rial INTEGER NOT NULL DEFAULT 0,
  net_amount_rial INTEGER NOT NULL DEFAULT 0,
  paid_amount_rial INTEGER NOT NULL DEFAULT 0,
  snapshot_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued','paid','cancelled')),
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(user_id,period,batch_id)
);

CREATE TABLE IF NOT EXISTS fin_bank_vault (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
  iban_ciphertext TEXT NOT NULL,
  iban_iv TEXT NOT NULL,
  iban_masked TEXT NOT NULL,
  iban_last4 TEXT NOT NULL,
  bank_code TEXT,
  verified_at TEXT,
  verified_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

ALTER TABLE fin_contributor_profiles ADD COLUMN national_code_masked TEXT;
ALTER TABLE fin_contributor_profiles ADD COLUMN national_code_hash TEXT;
ALTER TABLE fin_contributor_profiles ADD COLUMN insurance_no_masked TEXT;
ALTER TABLE fin_contributor_profiles ADD COLUMN insurance_status TEXT NOT NULL DEFAULT 'not_registered';

CREATE TABLE IF NOT EXISTS fin_documents_archive (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  doc_type TEXT NOT NULL DEFAULT 'other',
  related_type TEXT,
  related_id TEXT,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  sha256 TEXT NOT NULL,
  content_base64 TEXT NOT NULL,
  retention_years INTEGER NOT NULL DEFAULT 10,
  retention_until TEXT NOT NULL,
  uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_fin_documents_related ON fin_documents_archive(related_type,related_id,created_at DESC);

CREATE TABLE IF NOT EXISTS fin_backups (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'manual',
  table_counts_json TEXT NOT NULL DEFAULT '{}',
  snapshot_json TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS fin_backup_restore_tests (
  id TEXT PRIMARY KEY,
  backup_id TEXT NOT NULL REFERENCES fin_backups(id) ON DELETE RESTRICT,
  status TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  tested_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
