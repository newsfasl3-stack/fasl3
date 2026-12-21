-- Finance module phase 1: isolated schema proposal.
-- This file is intentionally outside /migrations: production deploy.yml automatically
-- applies every file in /migrations to the remote fasl3-db on main pushes.
-- Apply only to an isolated local/staging SQLite/D1 database after review.
PRAGMA foreign_keys = ON;

INSERT OR IGNORE INTO roles(id,code,title) VALUES
  ('role_finance_manager','finance_manager','مدیر مالی'),
  ('role_finance_officer','finance_officer','کارشناس مالی'),
  ('role_finance_approver','finance_approver','مقام تصویب مالی'),
  ('role_finance_auditor','finance_auditor','ناظر مالی'),
  ('role_finance_custodian','finance_custodian','متصدی تنخواه‌گردان');

CREATE TABLE IF NOT EXISTS fin_permissions (
  code TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_sensitive INTEGER NOT NULL DEFAULT 0 CHECK (is_sensitive IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS fin_role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_code TEXT NOT NULL REFERENCES fin_permissions(code) ON DELETE RESTRICT,
  scope_type TEXT NOT NULL DEFAULT 'global' CHECK (scope_type IN ('global','desk')),
  scope_id TEXT REFERENCES desks(id) ON DELETE RESTRICT,
  scope_key TEXT NOT NULL DEFAULT '*',
  max_amount_rial INTEGER CHECK (max_amount_rial IS NULL OR max_amount_rial >= 0),
  starts_at TEXT,
  expires_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (role_id, permission_code, scope_type, scope_key),
  CHECK ((scope_type='global' AND scope_id IS NULL AND scope_key='*') OR (scope_type='desk' AND scope_id IS NOT NULL AND scope_key=scope_id)),
  CHECK (expires_at IS NULL OR starts_at IS NULL OR expires_at > starts_at)
);

CREATE TABLE IF NOT EXISTS fin_permission_delegations (
  id TEXT PRIMARY KEY,
  grantor_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  grantee_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  permission_code TEXT NOT NULL REFERENCES fin_permissions(code) ON DELETE RESTRICT,
  scope_desk_id TEXT REFERENCES desks(id) ON DELETE RESTRICT,
  max_amount_rial INTEGER CHECK (max_amount_rial IS NULL OR max_amount_rial >= 0),
  starts_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  grantor_can_delegate INTEGER NOT NULL DEFAULT 0 CHECK (grantor_can_delegate IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (grantor_id <> grantee_id),
  CHECK (expires_at > starts_at),
  CHECK (revoked_at IS NULL OR revoked_at >= starts_at)
);
CREATE INDEX IF NOT EXISTS idx_fin_delegations_grantee ON fin_permission_delegations(grantee_id,permission_code,expires_at,revoked_at);

CREATE TABLE IF NOT EXISTS fin_rate_cards (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  scope_type TEXT NOT NULL DEFAULT 'global' CHECK (scope_type IN ('global','desk')),
  scope_desk_id TEXT REFERENCES desks(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','inactive','archived')),
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK ((scope_type='global' AND scope_desk_id IS NULL) OR (scope_type='desk' AND scope_desk_id IS NOT NULL)),
  CHECK ((status='approved' AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status<>'approved')
);

CREATE TABLE IF NOT EXISTS fin_rate_card_versions (
  id INTEGER PRIMARY KEY,
  rate_card_id TEXT NOT NULL REFERENCES fin_rate_cards(id) ON DELETE RESTRICT,
  version_no INTEGER NOT NULL CHECK (version_no > 0),
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','expired','withdrawn')),
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  approved_document_ref TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(rate_card_id,version_no),
  CHECK (effective_to IS NULL OR effective_to > effective_from),
  CHECK ((status='approved' AND approved_by IS NOT NULL AND approved_at IS NOT NULL AND approved_document_ref IS NOT NULL) OR status<>'approved')
);

CREATE TABLE IF NOT EXISTS fin_rate_card_items (
  id TEXT PRIMARY KEY,
  rate_card_version_id INTEGER NOT NULL REFERENCES fin_rate_card_versions(id) ON DELETE RESTRICT,
  content_type TEXT NOT NULL,
  billing_unit TEXT NOT NULL,
  selection_basis TEXT NOT NULL,
  amount_rial INTEGER NOT NULL CHECK (amount_rial >= 0),
  multiplier_ppm INTEGER NOT NULL DEFAULT 1000000 CHECK (multiplier_ppm > 0),
  min_units INTEGER NOT NULL DEFAULT 1 CHECK (min_units > 0),
  max_units INTEGER CHECK (max_units IS NULL OR max_units >= min_units),
  multiplier_basis TEXT NOT NULL DEFAULT 'none',
  is_enabled INTEGER NOT NULL DEFAULT 0 CHECK (is_enabled IN (0,1)),
  item_code TEXT,
  title_fa TEXT,
  max_cap_rial INTEGER CHECK (max_cap_rial IS NULL OR max_cap_rial >= 0),
  specialty_min_ppm INTEGER NOT NULL DEFAULT 1000000,
  specialty_max_ppm INTEGER NOT NULL DEFAULT 1200000,
  urgency_min_ppm INTEGER NOT NULL DEFAULT 1000000,
  urgency_max_ppm INTEGER NOT NULL DEFAULT 1200000,
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(rate_card_version_id,content_type,billing_unit,selection_basis),
  CHECK (is_enabled=0 OR amount_rial>0)
);

CREATE TABLE IF NOT EXISTS fin_deduction_rules (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('fixed_rial','percentage')),
  value_integer INTEGER NOT NULL CHECK (value_integer >= 0),
  effective_from TEXT NOT NULL,
  effective_to TEXT,
  legal_basis TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','inactive')),
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (effective_to IS NULL OR effective_to > effective_from),
  CHECK ((status='approved' AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status<>'approved')
);

CREATE TABLE IF NOT EXISTS fin_contributor_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE RESTRICT,
  contributor_type TEXT NOT NULL DEFAULT 'individual' CHECK (contributor_type IN ('individual','company','institution')),
  tax_identifier_masked TEXT,
  bank_name TEXT,
  bank_account_last4 TEXT CHECK (bank_account_last4 IS NULL OR length(bank_account_last4)=4),
  bank_account_secret_ref TEXT,
  bank_account_verified_at TEXT,
  bank_account_verified_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  notes TEXT NOT NULL DEFAULT '',
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (bank_account_secret_ref IS NULL OR bank_account_verified_at IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS fin_budgets (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  fiscal_year INTEGER NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  desk_id TEXT REFERENCES desks(id) ON DELETE RESTRICT,
  approved_amount_rial INTEGER NOT NULL CHECK (approved_amount_rial >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','closed','cancelled')),
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (period_end >= period_start),
  CHECK ((status='approved' AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status<>'approved')
);

CREATE TABLE IF NOT EXISTS fin_contracts (
  id TEXT PRIMARY KEY,
  contract_no TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  counterparty_user_id TEXT REFERENCES users(id) ON DELETE RESTRICT,
  counterparty_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  amount_rial INTEGER NOT NULL CHECK (amount_rial >= 0),
  currency TEXT NOT NULL DEFAULT 'IRR' CHECK (currency='IRR'),
  starts_on TEXT NOT NULL,
  ends_on TEXT,
  document_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','under_review','approved','active','completed','terminated','cancelled')),
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (ends_on IS NULL OR ends_on >= starts_on),
  CHECK ((status IN ('approved','active','completed') AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status NOT IN ('approved','active','completed'))
);

CREATE TABLE IF NOT EXISTS fin_commitments (
  id TEXT PRIMARY KEY,
  budget_id TEXT NOT NULL REFERENCES fin_budgets(id) ON DELETE RESTRICT,
  contract_id TEXT REFERENCES fin_contracts(id) ON DELETE RESTRICT,
  desk_id TEXT REFERENCES desks(id) ON DELETE RESTRICT,
  document_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  amount_rial INTEGER NOT NULL CHECK (amount_rial >= 0),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','rejected','released','settled')),
  requested_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(document_type,document_id),
  CHECK (requested_by <> approved_by OR approved_by IS NULL),
  CHECK ((status IN ('approved','settled') AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status NOT IN ('approved','settled'))
);

CREATE TABLE IF NOT EXISTS fin_royalty_items (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE RESTRICT,
  contributor_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  desk_id TEXT REFERENCES desks(id) ON DELETE RESTRICT,
  content_type TEXT NOT NULL,
  billing_unit TEXT NOT NULL,
  units INTEGER NOT NULL CHECK (units > 0),
  selection_basis TEXT NOT NULL,
  rate_card_version_id INTEGER NOT NULL REFERENCES fin_rate_card_versions(id) ON DELETE RESTRICT,
  rate_card_item_id TEXT NOT NULL REFERENCES fin_rate_card_items(id) ON DELETE RESTRICT,
  unit_rate_rial INTEGER NOT NULL CHECK (unit_rate_rial >= 0),
  multiplier_ppm INTEGER NOT NULL DEFAULT 1000000 CHECK (multiplier_ppm >= 0),
  gross_amount_rial INTEGER NOT NULL CHECK (gross_amount_rial >= 0),
  deduction_snapshot_json TEXT NOT NULL DEFAULT '[]',
  deductions_amount_rial INTEGER NOT NULL DEFAULT 0 CHECK (deductions_amount_rial >= 0),
  net_amount_rial INTEGER NOT NULL CHECK (net_amount_rial >= 0),
  currency_input TEXT NOT NULL DEFAULT 'IRR' CHECK (currency_input IN ('IRR','TOMAN')),
  calculation_snapshot_json TEXT NOT NULL,
  editorial_approved_at TEXT NOT NULL,
  published_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','reviewed','approved','in_batch','paid','disputed','rejected','cancelled')),
  reviewed_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  reviewed_at TEXT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (net_amount_rial = gross_amount_rial - deductions_amount_rial),
  CHECK (editorial_approved_at <= published_at),
  CHECK (created_by <> approved_by OR approved_by IS NULL),
  CHECK ((status IN ('approved','in_batch','paid') AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status NOT IN ('approved','in_batch','paid'))
);
CREATE INDEX IF NOT EXISTS idx_fin_royalty_user_status ON fin_royalty_items(contributor_user_id,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fin_royalty_article ON fin_royalty_items(article_id);
CREATE INDEX IF NOT EXISTS idx_fin_royalty_batch_status ON fin_royalty_items(status,approved_at);

CREATE TABLE IF NOT EXISTS fin_revenues (
  id TEXT PRIMARY KEY,
  budget_id TEXT REFERENCES fin_budgets(id) ON DELETE RESTRICT,
  revenue_type TEXT NOT NULL,
  payer_name TEXT,
  description TEXT NOT NULL,
  amount_rial INTEGER NOT NULL CHECK (amount_rial > 0),
  received_at TEXT,
  document_ref TEXT,
  status TEXT NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded','verified','reversed')),
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  verified_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS fin_expenses (
  id TEXT PRIMARY KEY,
  budget_id TEXT REFERENCES fin_budgets(id) ON DELETE RESTRICT,
  desk_id TEXT REFERENCES desks(id) ON DELETE RESTRICT,
  expense_type TEXT NOT NULL,
  description TEXT NOT NULL,
  amount_rial INTEGER NOT NULL CHECK (amount_rial > 0),
  incurred_on TEXT NOT NULL,
  receipt_ref TEXT,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','reviewed','approved','paid','rejected','reversed')),
  requested_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  reviewed_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (requested_by <> approved_by OR approved_by IS NULL)
);

CREATE TABLE IF NOT EXISTS fin_petty_cash (
  id TEXT PRIMARY KEY,
  custodian_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  budget_id TEXT NOT NULL REFERENCES fin_budgets(id) ON DELETE RESTRICT,
  allocated_amount_rial INTEGER NOT NULL CHECK (allocated_amount_rial > 0),
  balance_amount_rial INTEGER NOT NULL CHECK (balance_amount_rial >= 0 AND balance_amount_rial <= allocated_amount_rial),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','reconciliation','closed')),
  approved_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS fin_petty_cash_expenses (
  id TEXT PRIMARY KEY,
  petty_cash_id TEXT NOT NULL REFERENCES fin_petty_cash(id) ON DELETE RESTRICT,
  description TEXT NOT NULL,
  amount_rial INTEGER NOT NULL CHECK (amount_rial > 0),
  spent_on TEXT NOT NULL,
  receipt_ref TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','accepted','rejected','reimbursed')),
  submitted_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  reviewed_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (submitted_by <> reviewed_by OR reviewed_by IS NULL)
);

CREATE TABLE IF NOT EXISTS fin_petty_cash_returns (
  id TEXT PRIMARY KEY,
  petty_cash_id TEXT NOT NULL REFERENCES fin_petty_cash(id) ON DELETE RESTRICT,
  amount_rial INTEGER NOT NULL CHECK (amount_rial > 0),
  receipt_ref TEXT NOT NULL,
  returned_at TEXT NOT NULL,
  recorded_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS fin_payment_batches (
  id TEXT PRIMARY KEY,
  batch_no TEXT NOT NULL UNIQUE,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  total_amount_rial INTEGER NOT NULL DEFAULT 0 CHECK (total_amount_rial >= 0),
  item_count INTEGER NOT NULL DEFAULT 0 CHECK (item_count >= 0),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','under_review','approved','processing','paid','partially_paid','cancelled')),
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (period_end >= period_start),
  CHECK (created_by <> approved_by OR approved_by IS NULL)
);

CREATE TABLE IF NOT EXISTS fin_payments (
  id TEXT PRIMARY KEY,
  batch_id TEXT REFERENCES fin_payment_batches(id) ON DELETE RESTRICT,
  payee_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  source_document_type TEXT NOT NULL,
  source_document_id TEXT NOT NULL,
  amount_rial INTEGER NOT NULL CHECK (amount_rial > 0),
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','approved','processing','paid','failed','cancelled','reversed')),
  requested_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  approved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  approved_at TEXT,
  recorded_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  recorded_at TEXT,
  bank_reference_masked TEXT,
  transaction_reference TEXT,
  sod_override_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  sod_override_reason TEXT,
  currency_input TEXT NOT NULL DEFAULT 'IRR' CHECK (currency_input IN ('IRR','TOMAN')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(source_document_type,source_document_id),
  CHECK (requested_by <> approved_by OR approved_by IS NULL OR sod_override_by IS NOT NULL),
  CHECK (approved_by <> recorded_by OR recorded_by IS NULL OR sod_override_by IS NOT NULL),
  CHECK ((sod_override_by IS NULL AND sod_override_reason IS NULL) OR (sod_override_by IS NOT NULL AND length(trim(sod_override_reason)) >= 12)),
  CHECK ((status IN ('approved','processing','paid') AND approved_by IS NOT NULL AND approved_at IS NOT NULL) OR status NOT IN ('approved','processing','paid')),
  CHECK ((status='paid' AND recorded_by IS NOT NULL AND recorded_at IS NOT NULL AND transaction_reference IS NOT NULL) OR status<>'paid')
);
CREATE INDEX IF NOT EXISTS idx_fin_payments_status_created ON fin_payments(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fin_payments_payee ON fin_payments(payee_user_id,status);

CREATE TABLE IF NOT EXISTS fin_payment_batch_items (
  batch_id TEXT NOT NULL REFERENCES fin_payment_batches(id) ON DELETE RESTRICT,
  payment_id TEXT NOT NULL UNIQUE REFERENCES fin_payments(id) ON DELETE RESTRICT,
  amount_rial INTEGER NOT NULL CHECK (amount_rial > 0),
  PRIMARY KEY(batch_id,payment_id)
);

CREATE TABLE IF NOT EXISTS fin_disputes (
  id TEXT PRIMARY KEY,
  dispute_type TEXT NOT NULL CHECK (dispute_type IN ('royalty','expense','payment','contract','other')),
  document_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  opened_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assigned_to TEXT REFERENCES users(id) ON DELETE RESTRICT,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','assigned','investigating','extended','resolved','rejected','closed')),
  due_at TEXT,
  extended_due_at TEXT,
  extension_reason TEXT,
  resolution_note TEXT,
  resolved_by TEXT REFERENCES users(id) ON DELETE RESTRICT,
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (extended_due_at IS NULL OR (extension_reason IS NOT NULL AND length(trim(extension_reason)) >= 8)),
  CHECK (status NOT IN ('resolved','closed') OR (resolution_note IS NOT NULL AND length(trim(resolution_note)) >= 8 AND resolved_by IS NOT NULL AND resolved_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_fin_disputes_status_due ON fin_disputes(status,due_at);

CREATE TABLE IF NOT EXISTS fin_document_revisions (
  id TEXT PRIMARY KEY,
  document_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  revision_no INTEGER NOT NULL CHECK (revision_no > 0),
  previous_snapshot_json TEXT NOT NULL,
  revised_snapshot_json TEXT NOT NULL,
  reason TEXT NOT NULL,
  revised_by TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(document_type,document_id,revision_no)
);

CREATE TABLE IF NOT EXISTS fin_workflow_events (
  id TEXT PRIMARY KEY,
  document_type TEXT NOT NULL,
  document_id TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  reason TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_fin_workflow_document ON fin_workflow_events(document_type,document_id,created_at);

CREATE TABLE IF NOT EXISTS fin_publish_events (
  id TEXT PRIMARY KEY,
  article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('published','corrected','unpublished')),
  event_key TEXT NOT NULL UNIQUE,
  occurred_at TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  processed_at TEXT,
  processing_status TEXT NOT NULL DEFAULT 'received' CHECK (processing_status IN ('received','processed','needs_review','rejected')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS fin_system_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS fin_idempotency_keys (
  id INTEGER PRIMARY KEY,
  actor_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  operation_type TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'processing' CHECK (status IN ('processing','completed','failed')),
  locked_until TEXT,
  response_status INTEGER,
  response_body_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(actor_id,operation_type,idempotency_key)
);

CREATE TABLE IF NOT EXISTS fin_webhook_secrets (
  key_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  secret_reference TEXT NOT NULL,
  active_from TEXT NOT NULL,
  retired_at TEXT,
  created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (retired_at IS NULL OR retired_at > active_from)
);

CREATE TABLE IF NOT EXISTS fin_webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  event_id TEXT NOT NULL,
  key_id TEXT NOT NULL REFERENCES fin_webhook_secrets(key_id) ON DELETE RESTRICT,
  timestamp TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  signature_valid INTEGER NOT NULL CHECK (signature_valid IN (0,1)),
  processing_status TEXT NOT NULL DEFAULT 'received' CHECK (processing_status IN ('received','processed','rejected','failed')),
  processed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(provider,event_id)
);

CREATE TABLE IF NOT EXISTS fin_holiday_calendar (
  holiday_date TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  is_working_day INTEGER NOT NULL DEFAULT 0 CHECK (is_working_day IN (0,1)),
  source_ref TEXT,
  updated_by TEXT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS fin_audit_logs (
  id TEXT PRIMARY KEY,
  actor_user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  before_json TEXT,
  after_json TEXT,
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_fin_audit_entity ON fin_audit_logs(entity_type,entity_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fin_audit_actor ON fin_audit_logs(actor_user_id,created_at DESC);

-- Budget approvals are serialized at the database layer to prevent concurrent over-commitment.
CREATE TRIGGER IF NOT EXISTS trg_fin_commitment_budget_limit
BEFORE UPDATE OF status ON fin_commitments
WHEN NEW.status IN ('approved','settled')
 AND EXISTS (
   SELECT 1 FROM fin_budgets b WHERE b.id=NEW.budget_id
   AND (b.status<>'approved' OR
     COALESCE((SELECT SUM(c.amount_rial) FROM fin_commitments c WHERE c.budget_id=NEW.budget_id AND c.status IN ('approved','settled') AND c.id<>NEW.id),0)
     + COALESCE((SELECT SUM(e.amount_rial) FROM fin_expenses e WHERE e.budget_id=NEW.budget_id AND e.status IN ('approved','paid')),0)
     + COALESCE((SELECT SUM(p.allocated_amount_rial) FROM fin_petty_cash p WHERE p.budget_id=NEW.budget_id AND p.status IN ('active','reconciliation')),0)
     + COALESCE((SELECT SUM(e.amount_rial) FROM fin_petty_cash_expenses e JOIN fin_petty_cash p ON p.id=e.petty_cash_id WHERE p.budget_id=NEW.budget_id AND p.status='closed' AND e.status='accepted'),0)
     + NEW.amount_rial > b.approved_amount_rial)
 )
BEGIN SELECT RAISE(ABORT,'FIN_BUDGET_LIMIT_EXCEEDED'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_expense_budget_limit
BEFORE UPDATE OF status ON fin_expenses
WHEN NEW.status IN ('approved','paid')
 AND EXISTS (
   SELECT 1 FROM fin_budgets b WHERE b.id=NEW.budget_id
   AND (b.status<>'approved' OR
     COALESCE((SELECT SUM(c.amount_rial) FROM fin_commitments c WHERE c.budget_id=NEW.budget_id AND c.status IN ('approved','settled')),0)
     + COALESCE((SELECT SUM(e.amount_rial) FROM fin_expenses e WHERE e.budget_id=NEW.budget_id AND e.status IN ('approved','paid') AND e.id<>NEW.id),0)
     + COALESCE((SELECT SUM(p.allocated_amount_rial) FROM fin_petty_cash p WHERE p.budget_id=NEW.budget_id AND p.status IN ('active','reconciliation')),0)
     + NEW.amount_rial > b.approved_amount_rial)
 )
BEGIN SELECT RAISE(ABORT,'FIN_BUDGET_LIMIT_EXCEEDED'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_budget_cannot_shrink_below_used
BEFORE UPDATE OF approved_amount_rial ON fin_budgets
WHEN NEW.approved_amount_rial < (
  COALESCE((SELECT SUM(amount_rial) FROM fin_commitments WHERE budget_id=OLD.id AND status IN ('approved','settled')),0)
  + COALESCE((SELECT SUM(amount_rial) FROM fin_expenses WHERE budget_id=OLD.id AND status IN ('approved','paid')),0)
  + COALESCE((SELECT SUM(allocated_amount_rial) FROM fin_petty_cash WHERE budget_id=OLD.id AND status IN ('active','reconciliation')),0)
  + COALESCE((SELECT SUM(e.amount_rial) FROM fin_petty_cash_expenses e JOIN fin_petty_cash p ON p.id=e.petty_cash_id WHERE p.budget_id=OLD.id AND p.status='closed' AND e.status='accepted'),0)
)
BEGIN SELECT RAISE(ABORT,'FIN_BUDGET_ALREADY_COMMITTED'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_payment_source_guard
BEFORE INSERT ON fin_payments
WHEN (NEW.source_document_type='royalty' AND NOT EXISTS (
  SELECT 1 FROM fin_royalty_items r WHERE r.id=NEW.source_document_id
    AND r.status IN ('approved','in_batch') AND r.net_amount_rial=NEW.amount_rial
))
OR (NEW.source_document_type='expense' AND NOT EXISTS (
  SELECT 1 FROM fin_expenses e WHERE e.id=NEW.source_document_id
    AND e.status='approved' AND e.amount_rial=NEW.amount_rial
))
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_SOURCE_NOT_APPROVED'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_payment_paid_updates_royalty
AFTER UPDATE OF status ON fin_payments
WHEN NEW.status='paid' AND NEW.source_document_type='royalty'
BEGIN
  UPDATE fin_royalty_items SET status='paid'
  WHERE id=NEW.source_document_id AND status IN ('approved','in_batch');
END;

CREATE TRIGGER IF NOT EXISTS trg_fin_payment_sod_insert
BEFORE INSERT ON fin_payments
WHEN NEW.status IN ('approved','processing','paid')
 AND (NEW.requested_by=NEW.approved_by OR (NEW.status='paid' AND NEW.approved_by=NEW.recorded_by))
 AND NEW.sod_override_by IS NULL
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_SOD_APPROVAL'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_royalty_paid_immutable_update
BEFORE UPDATE OF article_id,contributor_user_id,units,rate_card_version_id,rate_card_item_id,unit_rate_rial,multiplier_ppm,gross_amount_rial,deduction_snapshot_json,deductions_amount_rial,net_amount_rial,calculation_snapshot_json
ON fin_royalty_items
WHEN OLD.status IN ('in_batch','paid')
BEGIN SELECT RAISE(ABORT,'FIN_ROYALTY_SNAPSHOT_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_royalty_paid_no_delete
BEFORE DELETE ON fin_royalty_items
WHEN OLD.status IN ('in_batch','paid')
BEGIN SELECT RAISE(ABORT,'FIN_ROYALTY_SNAPSHOT_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_audit_append_only_update
BEFORE UPDATE ON fin_audit_logs
BEGIN SELECT RAISE(ABORT,'FIN_AUDIT_APPEND_ONLY'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_audit_append_only_delete
BEFORE DELETE ON fin_audit_logs
BEGIN SELECT RAISE(ABORT,'FIN_AUDIT_APPEND_ONLY'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_workflow_append_only_update
BEFORE UPDATE ON fin_workflow_events
BEGIN SELECT RAISE(ABORT,'FIN_WORKFLOW_APPEND_ONLY'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_workflow_append_only_delete
BEFORE DELETE ON fin_workflow_events
BEGIN SELECT RAISE(ABORT,'FIN_WORKFLOW_APPEND_ONLY'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_royalty_approval_sod
BEFORE UPDATE OF status ON fin_royalty_items
WHEN NEW.status='approved' AND (NEW.approved_by=OLD.created_by OR NEW.approved_by=OLD.reviewed_by)
BEGIN SELECT RAISE(ABORT,'FIN_ROYALTY_APPROVAL_SOD'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_expense_approval_sod
BEFORE UPDATE OF status ON fin_expenses
WHEN NEW.status='approved' AND NEW.approved_by=OLD.reviewed_by
BEGIN SELECT RAISE(ABORT,'FIN_EXPENSE_APPROVAL_SOD'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_revenue_verification_sod
BEFORE UPDATE OF status ON fin_revenues
WHEN NEW.status='verified' AND NEW.verified_by=OLD.created_by
BEGIN SELECT RAISE(ABORT,'FIN_REVENUE_VERIFICATION_SOD'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_contributor_bank_verification_sod
BEFORE UPDATE OF bank_account_verified_by ON fin_contributor_profiles
WHEN NEW.bank_account_verified_by=OLD.user_id
BEGIN SELECT RAISE(ABORT,'FIN_CONTRIBUTOR_BANK_VERIFICATION_SOD'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_budget_approval_sod
BEFORE UPDATE OF status ON fin_budgets
WHEN NEW.status='approved' AND OLD.status<>'approved' AND NEW.approved_by=OLD.created_by
BEGIN SELECT RAISE(ABORT,'FIN_BUDGET_APPROVAL_SOD'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_contract_approval_sod
BEFORE UPDATE OF status ON fin_contracts
WHEN NEW.status IN ('approved','active','completed') AND NEW.approved_by=OLD.created_by
BEGIN SELECT RAISE(ABORT,'FIN_CONTRACT_APPROVAL_SOD'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_rate_version_approval_sod
BEFORE UPDATE OF status ON fin_rate_card_versions
WHEN NEW.status='approved' AND OLD.status<>'approved' AND NEW.approved_by=OLD.created_by
BEGIN SELECT RAISE(ABORT,'FIN_RATE_APPROVAL_SOD'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_deduction_rule_approval_guard
BEFORE UPDATE OF status ON fin_deduction_rules
WHEN NEW.status='approved' AND OLD.status<>'approved'
BEGIN
  SELECT CASE WHEN NEW.approved_by=OLD.created_by THEN RAISE(ABORT,'FIN_DEDUCTION_APPROVAL_SOD') END;
  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM fin_deduction_rules d WHERE d.code=OLD.code AND d.id<>OLD.id AND d.status='approved'
      AND (NEW.effective_to IS NULL OR d.effective_from<NEW.effective_to)
      AND (d.effective_to IS NULL OR d.effective_to>NEW.effective_from)
  ) THEN RAISE(ABORT,'FIN_DEDUCTION_RULE_OVERLAP') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_fin_petty_cash_approval_sod
BEFORE INSERT ON fin_petty_cash
WHEN NEW.custodian_user_id=NEW.approved_by
BEGIN SELECT RAISE(ABORT,'FIN_PETTY_CASH_APPROVAL_SOD'); END;

CREATE UNIQUE INDEX IF NOT EXISTS idx_fin_deduction_rule_code_start
ON fin_deduction_rules(code,effective_from);

CREATE TRIGGER IF NOT EXISTS trg_fin_rate_version_approve_guard
BEFORE UPDATE OF status ON fin_rate_card_versions
WHEN NEW.status='approved' AND OLD.status<>'approved'
BEGIN
  SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM fin_rate_card_items WHERE rate_card_version_id=OLD.id AND amount_rial>0)
    THEN RAISE(ABORT,'FIN_RATE_VERSION_REQUIRES_ITEMS') END;
  SELECT CASE WHEN EXISTS (
    SELECT 1 FROM fin_rate_card_versions v
    WHERE v.rate_card_id=OLD.rate_card_id AND v.id<>OLD.id AND v.status='approved'
      AND (NEW.effective_to IS NULL OR v.effective_from<NEW.effective_to)
      AND (v.effective_to IS NULL OR v.effective_to>NEW.effective_from)
  ) THEN RAISE(ABORT,'FIN_RATE_VERSION_OVERLAP') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_fin_rate_version_approved_fields_immutable
BEFORE UPDATE OF rate_card_id,version_no,effective_from,effective_to,approved_by,approved_at,approved_document_ref,notes,created_by
ON fin_rate_card_versions
WHEN OLD.status='approved'
BEGIN SELECT RAISE(ABORT,'FIN_APPROVED_RATE_VERSION_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_rate_item_requires_draft_insert
BEFORE INSERT ON fin_rate_card_items
WHEN (SELECT status FROM fin_rate_card_versions WHERE id=NEW.rate_card_version_id)<>'draft'
BEGIN SELECT RAISE(ABORT,'FIN_RATE_VERSION_NOT_DRAFT'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_rate_item_requires_draft_update
BEFORE UPDATE ON fin_rate_card_items
WHEN (SELECT status FROM fin_rate_card_versions WHERE id=OLD.rate_card_version_id)<>'draft'
 AND NOT EXISTS (SELECT 1 FROM fin_royalty_items WHERE rate_card_item_id=OLD.id)
BEGIN SELECT RAISE(ABORT,'FIN_RATE_VERSION_NOT_DRAFT'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_petty_cash_budget_limit
BEFORE INSERT ON fin_petty_cash
WHEN NOT EXISTS (
  SELECT 1 FROM fin_budgets b WHERE b.id=NEW.budget_id AND b.status='approved'
  AND COALESCE((SELECT SUM(c.amount_rial) FROM fin_commitments c WHERE c.budget_id=NEW.budget_id AND c.status IN ('approved','settled')),0)
    + COALESCE((SELECT SUM(e.amount_rial) FROM fin_expenses e WHERE e.budget_id=NEW.budget_id AND e.status IN ('approved','paid')),0)
    + COALESCE((SELECT SUM(p.allocated_amount_rial) FROM fin_petty_cash p WHERE p.budget_id=NEW.budget_id AND p.status IN ('active','reconciliation')),0)
    + NEW.allocated_amount_rial <= b.approved_amount_rial
)
BEGIN SELECT RAISE(ABORT,'FIN_BUDGET_LIMIT_EXCEEDED'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_petty_cash_return_guard
BEFORE INSERT ON fin_petty_cash_returns
WHEN NOT EXISTS (SELECT 1 FROM fin_petty_cash p WHERE p.id=NEW.petty_cash_id AND p.status='reconciliation' AND p.balance_amount_rial>=NEW.amount_rial)
BEGIN SELECT RAISE(ABORT,'FIN_PETTY_CASH_RETURN_INVALID'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_petty_cash_return_apply
AFTER INSERT ON fin_petty_cash_returns
BEGIN
  UPDATE fin_petty_cash SET balance_amount_rial=balance_amount_rial-NEW.amount_rial WHERE id=NEW.petty_cash_id AND status='reconciliation';
END;

CREATE TRIGGER IF NOT EXISTS trg_fin_petty_cash_expense_balance_guard
BEFORE UPDATE OF status ON fin_petty_cash_expenses
WHEN NEW.status='accepted' AND OLD.status<>'accepted'
 AND NOT EXISTS (SELECT 1 FROM fin_petty_cash p WHERE p.id=NEW.petty_cash_id AND p.status='active' AND p.balance_amount_rial>=NEW.amount_rial)
BEGIN SELECT RAISE(ABORT,'FIN_PETTY_CASH_INSUFFICIENT_BALANCE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_petty_cash_expense_balance_apply
AFTER UPDATE OF status ON fin_petty_cash_expenses
WHEN NEW.status='accepted' AND OLD.status<>'accepted'
BEGIN
  UPDATE fin_petty_cash SET balance_amount_rial=balance_amount_rial-NEW.amount_rial WHERE id=NEW.petty_cash_id AND status='active';
END;

CREATE TRIGGER IF NOT EXISTS trg_fin_document_revision_append_only_update
BEFORE UPDATE ON fin_document_revisions
BEGIN SELECT RAISE(ABORT,'FIN_DOCUMENT_REVISION_APPEND_ONLY'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_document_revision_append_only_delete
BEFORE DELETE ON fin_document_revisions
BEGIN SELECT RAISE(ABORT,'FIN_DOCUMENT_REVISION_APPEND_ONLY'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_publish_event_payload_immutable
BEFORE UPDATE OF article_id,event_type,event_key,occurred_at,payload_hash ON fin_publish_events
BEGIN SELECT RAISE(ABORT,'FIN_PUBLISH_EVENT_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_publish_event_no_delete
BEFORE DELETE ON fin_publish_events
BEGIN SELECT RAISE(ABORT,'FIN_PUBLISH_EVENT_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_webhook_event_payload_immutable
BEFORE UPDATE OF provider,event_id,key_id,timestamp,payload_hash,signature_valid ON fin_webhook_events
BEGIN SELECT RAISE(ABORT,'FIN_WEBHOOK_EVENT_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_webhook_event_no_delete
BEFORE DELETE ON fin_webhook_events
BEGIN SELECT RAISE(ABORT,'FIN_WEBHOOK_EVENT_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_deduction_approved_immutable
BEFORE UPDATE OF code,title,rule_type,value_integer,effective_from,effective_to,legal_basis,created_by ON fin_deduction_rules
WHEN OLD.status='approved'
BEGIN SELECT RAISE(ABORT,'FIN_APPROVED_DEDUCTION_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_delegation_immutable
BEFORE UPDATE OF grantor_id,grantee_id,permission_code,scope_desk_id,max_amount_rial,starts_at,expires_at,grantor_can_delegate,created_at ON fin_permission_delegations
BEGIN SELECT RAISE(ABORT,'FIN_PERMISSION_DELEGATION_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_payment_batch_item_immutable_update
BEFORE UPDATE ON fin_payment_batch_items
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_BATCH_ITEM_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_payment_batch_item_immutable_delete
BEFORE DELETE ON fin_payment_batch_items
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_BATCH_ITEM_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_payment_batch_core_immutable
BEFORE UPDATE OF batch_no,period_start,period_end,total_amount_rial,item_count,created_by,created_at ON fin_payment_batches
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_BATCH_CORE_IMMUTABLE'); END;
CREATE TRIGGER IF NOT EXISTS trg_fin_payment_batch_no_delete
BEFORE DELETE ON fin_payment_batches
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_BATCH_CORE_IMMUTABLE'); END;

-- Once a royalty calculation references a rate version, that version is immutable.
CREATE TRIGGER IF NOT EXISTS trg_fin_rate_version_immutable_update
BEFORE UPDATE ON fin_rate_card_versions
WHEN EXISTS (SELECT 1 FROM fin_royalty_items WHERE rate_card_version_id=OLD.id)
BEGIN SELECT RAISE(ABORT,'FIN_RATE_VERSION_IN_USE_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_rate_version_immutable_delete
BEFORE DELETE ON fin_rate_card_versions
WHEN EXISTS (SELECT 1 FROM fin_royalty_items WHERE rate_card_version_id=OLD.id)
BEGIN SELECT RAISE(ABORT,'FIN_RATE_VERSION_IN_USE_IMMUTABLE'); END;

-- Approved/used rate rows cannot be altered after a royalty snapshot exists.
CREATE TRIGGER IF NOT EXISTS trg_fin_rate_item_immutable_update
BEFORE UPDATE ON fin_rate_card_items
WHEN EXISTS (SELECT 1 FROM fin_royalty_items WHERE rate_card_item_id=OLD.id)
BEGIN SELECT RAISE(ABORT,'FIN_RATE_ITEM_IN_USE_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_rate_item_immutable_delete
BEFORE DELETE ON fin_rate_card_items
WHEN EXISTS (SELECT 1 FROM fin_royalty_items WHERE rate_card_item_id=OLD.id)
BEGIN SELECT RAISE(ABORT,'FIN_RATE_ITEM_IN_USE_IMMUTABLE'); END;

-- A completed payment is an immutable financial fact; corrections use revisions/reversals.
CREATE TRIGGER IF NOT EXISTS trg_fin_paid_payment_immutable_update
BEFORE UPDATE ON fin_payments
WHEN OLD.status='paid'
BEGIN SELECT RAISE(ABORT,'FIN_PAID_PAYMENT_IMMUTABLE'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_paid_payment_no_delete
BEFORE DELETE ON fin_payments
WHEN OLD.status='paid'
BEGIN SELECT RAISE(ABORT,'FIN_PAID_PAYMENT_IMMUTABLE'); END;

-- A payment may not be self-approved or self-recorded. Exceptional SoD override
-- requires an explicit actor and reason; API authorization must additionally
-- require fin.payment.override_sod and audit the override event.
CREATE TRIGGER IF NOT EXISTS trg_fin_payment_sod_approval
BEFORE UPDATE OF status,approved_by ON fin_payments
WHEN NEW.status IN ('approved','processing','paid')
 AND NEW.requested_by=NEW.approved_by
 AND NEW.sod_override_by IS NULL
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_SOD_APPROVAL'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_payment_sod_record
BEFORE UPDATE OF status,recorded_by ON fin_payments
WHEN NEW.status='paid'
 AND NEW.approved_by=NEW.recorded_by
 AND NEW.sod_override_by IS NULL
BEGIN SELECT RAISE(ABORT,'FIN_PAYMENT_SOD_RECORD'); END;

CREATE TRIGGER IF NOT EXISTS trg_fin_dispute_close_requires_resolution
BEFORE UPDATE OF status ON fin_disputes
WHEN NEW.status IN ('resolved','closed')
 AND (NEW.resolution_note IS NULL OR length(trim(NEW.resolution_note))<8 OR NEW.resolved_by IS NULL OR NEW.resolved_at IS NULL)
BEGIN SELECT RAISE(ABORT,'FIN_DISPUTE_RESOLUTION_REQUIRED'); END;
