#!/usr/bin/env python3
"""Isolated SQLite contract tests for the proposed finance schema.

Uses only Python's standard library. It creates a minimal fixture matching the
actual TEXT primary-key contracts in migrations/0001 and 0011; it never opens D1.
"""
from pathlib import Path
import sqlite3
import sys

ROOT = Path(__file__).resolve().parents[2]
SCHEMA = ROOT / "finance/migrations/0001_finance_core.sql"

def must_fail(conn, sql, params=(), expected=None):
    try:
        conn.execute(sql, params)
    except sqlite3.IntegrityError as exc:
        if expected and expected not in str(exc):
            raise AssertionError(f"Expected {expected!r}, got {str(exc)!r}") from exc
        return
    raise AssertionError(f"Expected integrity failure: {sql}")

def main():
    conn = sqlite3.connect(":memory:")
    conn.execute("PRAGMA foreign_keys=ON")
    conn.executescript("""
      CREATE TABLE users(id TEXT PRIMARY KEY, display_name TEXT NOT NULL, email TEXT NOT NULL UNIQUE);
      CREATE TABLE roles(id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL);
      CREATE TABLE desks(id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL);
      CREATE TABLE articles(id TEXT PRIMARY KEY, desk_id TEXT REFERENCES desks(id), title TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, status TEXT NOT NULL);
      CREATE TABLE audit_logs(id TEXT PRIMARY KEY, actor_user_id TEXT REFERENCES users(id), action TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT, details_json TEXT);
      CREATE TABLE org_units(id TEXT PRIMARY KEY, title TEXT NOT NULL);
      CREATE TABLE org_unit_members(id TEXT PRIMARY KEY, org_unit_id TEXT REFERENCES org_units(id), user_id TEXT REFERENCES users(id), role_id TEXT REFERENCES roles(id));
      INSERT INTO users VALUES ('u1','Author','a@example.test'),('u2','Approver','b@example.test'),('u3','Recorder','c@example.test');
      INSERT INTO roles VALUES ('r1','finance_officer','Finance');
      INSERT INTO desks VALUES ('d1','rights','Rights');
      INSERT INTO articles VALUES ('a1','d1','Test article','test-article','published');
    """)
    conn.executescript(SCHEMA.read_text(encoding="utf-8"))

    tables = {r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
    required = {
      "fin_permissions","fin_role_permissions","fin_permission_delegations",
      "fin_rate_cards","fin_rate_card_versions","fin_rate_card_items","fin_deduction_rules",
      "fin_contributor_profiles","fin_budgets","fin_contracts","fin_commitments",
      "fin_royalty_items","fin_revenues","fin_expenses","fin_petty_cash",
      "fin_petty_cash_expenses","fin_petty_cash_returns","fin_payment_batches","fin_payments",
      "fin_payment_batch_items","fin_disputes","fin_document_revisions",
      "fin_workflow_events","fin_publish_events","fin_system_settings",
      "fin_idempotency_keys","fin_webhook_secrets","fin_webhook_events",
      "fin_holiday_calendar","fin_audit_logs"
    }
    assert required <= tables, f"Missing finance tables: {sorted(required-tables)}"
    assert conn.execute("PRAGMA foreign_key_check").fetchall() == []

    # Core foreign-key types: users/articles/desks are TEXT; rate version is INTEGER.
    cols = {r[1]: r[2].upper() for r in conn.execute("PRAGMA table_info(fin_rate_card_versions)")}
    assert cols["id"] == "INTEGER", cols
    fks = conn.execute("PRAGMA foreign_key_list(fin_royalty_items)").fetchall()
    assert any(r[2] == "articles" and r[3] == "article_id" and r[4] == "id" for r in fks)
    assert any(r[2] == "users" and r[3] == "contributor_user_id" for r in fks)
    assert any(r[2] == "fin_rate_card_versions" and r[3] == "rate_card_version_id" for r in fks)

    # No fabricated/active rate card or automatic financial records are seeded.
    assert conn.execute("SELECT count(*) FROM fin_rate_cards").fetchone()[0] == 0
    assert conn.execute("SELECT count(*) FROM fin_payments").fetchone()[0] == 0

    # Permission scope uniqueness works for both global and department grants.
    conn.execute("INSERT INTO fin_permissions(code,title) VALUES ('fin.view.summary','Summary')")
    conn.execute("INSERT INTO fin_role_permissions(role_id,permission_code) VALUES ('r1','fin.view.summary')")
    conn.execute("INSERT INTO fin_role_permissions(role_id,permission_code,scope_type,scope_id,scope_key) VALUES ('r1','fin.view.summary','desk','d1','d1')")
    must_fail(conn, "INSERT INTO fin_role_permissions(role_id,permission_code) VALUES ('r1','fin.view.summary')")

    # Rate card snapshots use integer rate-version IDs and become immutable when used.
    conn.execute("""INSERT INTO fin_rate_cards(id,code,title,status,approved_by,approved_at)
      VALUES ('rc1','standard','Standard','approved','u2','2026-12-01T00:00:00Z')""")
    conn.execute("""INSERT INTO fin_rate_card_versions(rate_card_id,version_no,effective_from,status,created_by)
      VALUES ('rc1',1,'2026-12-01','draft','u1')""")
    version_id = conn.execute("SELECT id FROM fin_rate_card_versions").fetchone()[0]
    conn.execute("""INSERT INTO fin_rate_card_items(id,rate_card_version_id,content_type,billing_unit,selection_basis,amount_rial,is_enabled)
      VALUES ('ri1',?,'report','item','approved',1000000,1)""", (version_id,))
    conn.execute("""UPDATE fin_rate_card_versions SET status='approved',approved_by='u2',approved_at='2026-12-01T00:00:00Z',
      approved_document_ref='resolution-1' WHERE id=?""",(version_id,))
    conn.execute("""INSERT INTO fin_royalty_items(
      id,article_id,contributor_user_id,content_type,billing_unit,units,selection_basis,
      rate_card_version_id,rate_card_item_id,unit_rate_rial,gross_amount_rial,
      deductions_amount_rial,net_amount_rial,calculation_snapshot_json,
      editorial_approved_at,published_at,created_by,status,approved_by,approved_at
    ) VALUES ('roy1','a1','u1','report','item',1,'approved',?,'ri1',1000000,1000000,0,1000000,'{}',
      '2026-12-02T00:00:00Z','2026-12-03T00:00:00Z','u1','approved','u2','2026-12-04T00:00:00Z')""", (version_id,))
    must_fail(conn, "UPDATE fin_rate_card_versions SET notes='changed' WHERE id=?", (version_id,), "FIN_RATE_VERSION_IN_USE_IMMUTABLE")
    must_fail(conn, "DELETE FROM fin_rate_card_items WHERE id='ri1'", expected="FIN_RATE_ITEM_IN_USE_IMMUTABLE")

    # Approved rate versions cannot overlap and cannot be approved without rate rows.
    conn.execute("""INSERT INTO fin_rate_card_versions(rate_card_id,version_no,effective_from,status,created_by)
      VALUES ('rc1',2,'2026-12-02','draft','u1')""")
    version2=conn.execute("SELECT id FROM fin_rate_card_versions WHERE version_no=2").fetchone()[0]
    conn.execute("""INSERT INTO fin_rate_card_items(id,rate_card_version_id,content_type,billing_unit,selection_basis,amount_rial,is_enabled)
      VALUES ('ri2',?,'report','word','approved',500,0)""",(version2,))
    must_fail(conn, """UPDATE fin_rate_card_versions SET status='approved',approved_by='u2',approved_at='2026-12-05',
      approved_document_ref='resolution-2' WHERE id=?""",(version2,),"FIN_RATE_VERSION_OVERLAP")
    conn.execute("""INSERT INTO fin_rate_card_versions(rate_card_id,version_no,effective_from,status,created_by)
      VALUES ('rc1',3,'2027-01-01','draft','u1')""")
    version3=conn.execute("SELECT id FROM fin_rate_card_versions WHERE version_no=3").fetchone()[0]
    must_fail(conn, """UPDATE fin_rate_card_versions SET status='approved',approved_by='u2',approved_at='2026-12-05',
      approved_document_ref='resolution-3' WHERE id=?""",(version3,),"FIN_RATE_VERSION_REQUIRES_ITEMS")
    must_fail(conn, """INSERT INTO fin_rate_card_items(id,rate_card_version_id,content_type,billing_unit,selection_basis,amount_rial,is_enabled)
      VALUES ('ri3',?,'report','item','approved',700,0)""",(version_id,),"FIN_RATE_VERSION_NOT_DRAFT")

    # Idempotency key is unique on actor + operation + key.
    conn.execute("""INSERT INTO fin_idempotency_keys(actor_id,operation_type,idempotency_key,request_hash)
      VALUES ('u1','payment.request','k1','hash1')""")
    must_fail(conn, """INSERT INTO fin_idempotency_keys(actor_id,operation_type,idempotency_key,request_hash)
      VALUES ('u1','payment.request','k1','hash1')""")

    # Segregation of duties: requester cannot approve; approver cannot record payment.
    conn.execute("""INSERT INTO fin_payments(id,payee_user_id,source_document_type,source_document_id,amount_rial,requested_by)
      VALUES ('p1','u1','royalty','roy1',1000000,'u1')""")
    must_fail(conn, "UPDATE fin_payments SET status='approved',approved_by='u1',approved_at='2026-12-05' WHERE id='p1'", expected="FIN_PAYMENT_SOD_APPROVAL")
    conn.execute("UPDATE fin_payments SET status='approved',approved_by='u2',approved_at='2026-12-05' WHERE id='p1'")
    must_fail(conn, """UPDATE fin_payments SET status='paid',recorded_by='u2',recorded_at='2026-12-06',
      transaction_reference='bank-ref' WHERE id='p1'""", expected="FIN_PAYMENT_SOD_RECORD")
    conn.execute("""UPDATE fin_payments SET status='paid',recorded_by='u3',recorded_at='2026-12-06',
      transaction_reference='bank-ref' WHERE id='p1'""")
    assert conn.execute("SELECT status FROM fin_royalty_items WHERE id='roy1'").fetchone()[0] == "paid"
    must_fail(conn, "UPDATE fin_payments SET amount_rial=1 WHERE id='p1'", expected="FIN_PAID_PAYMENT_IMMUTABLE")
    must_fail(conn, "DELETE FROM fin_payments WHERE id='p1'", expected="FIN_PAID_PAYMENT_IMMUTABLE")

    conn.execute("""INSERT INTO fin_expenses(id,expense_type,description,amount_rial,incurred_on,receipt_ref,status,requested_by,approved_by,approved_at)
      VALUES ('expense-1','travel','Approved expense',500000,'2026-12-01','receipt-1','approved','u1','u2','2026-12-02')""")
    # A narrowly documented SoD override is accepted; an empty reason is not.
    conn.execute("""INSERT INTO fin_payments(id,payee_user_id,source_document_type,source_document_id,amount_rial,requested_by)
      VALUES ('p2','u1','expense','expense-1',500000,'u1')""")
    must_fail(conn, """UPDATE fin_payments SET status='approved',approved_by='u1',approved_at='2026-12-05',
      sod_override_by='u1',sod_override_reason='short' WHERE id='p2'""")
    conn.execute("""UPDATE fin_payments SET status='approved',approved_by='u1',approved_at='2026-12-05',
      sod_override_by='u1',sod_override_reason='Approved exception documented' WHERE id='p2'""")
    conn.execute("""UPDATE fin_payments SET status='paid',recorded_by='u1',recorded_at='2026-12-06',
      transaction_reference='bank-ref-2' WHERE id='p2'""")

    # Budget ceiling is enforced by SQLite triggers, including cross-table concurrent reservations.
    conn.execute("""INSERT INTO fin_budgets(id,code,title,fiscal_year,period_start,period_end,approved_amount_rial,status,approved_by,approved_at,created_by)
      VALUES ('b1','B-2026','Budget',2026,'2026-01-01','2026-12-31',1000,'approved','u2','2026-01-01','u1')""")
    conn.execute("""INSERT INTO fin_commitments(id,budget_id,document_type,document_id,amount_rial,status,requested_by,reason)
      VALUES ('c1','b1','contract','c-1',800,'requested','u1','Test commitment')""")
    conn.execute("UPDATE fin_commitments SET status='approved',approved_by='u2',approved_at='2026-12-01' WHERE id='c1'")
    conn.execute("""INSERT INTO fin_expenses(id,budget_id,expense_type,description,amount_rial,incurred_on,receipt_ref,status,requested_by,reviewed_by)
      VALUES ('e1','b1','travel','Travel expense',400,'2026-12-01','receipt-1','reviewed','u1','u3')""")
    must_fail(conn, "UPDATE fin_expenses SET status='approved',approved_by='u2',approved_at='2026-12-02' WHERE id='e1'", expected="FIN_BUDGET_LIMIT_EXCEEDED")
    must_fail(conn, "UPDATE fin_budgets SET approved_amount_rial=700 WHERE id='b1'", expected="FIN_BUDGET_ALREADY_COMMITTED")
    conn.execute("""INSERT INTO fin_expenses(id,budget_id,expense_type,description,amount_rial,incurred_on,receipt_ref,status,requested_by,reviewed_by)
      VALUES ('e2','b1','travel','Small expense',200,'2026-12-01','receipt-2','reviewed','u1','u3')""")
    conn.execute("UPDATE fin_expenses SET status='approved',approved_by='u2',approved_at='2026-12-02' WHERE id='e2'")

    # Petty cash allocations consume budget; accepted expenses and returns reconcile the balance.
    conn.execute("""INSERT INTO fin_budgets(id,code,title,fiscal_year,period_start,period_end,approved_amount_rial,status,approved_by,approved_at,created_by)
      VALUES ('b2','B-2027','Petty Budget',2027,'2027-01-01','2027-12-31',1000,'approved','u2','2027-01-01','u1')""")
    conn.execute("""INSERT INTO fin_petty_cash(id,custodian_user_id,budget_id,allocated_amount_rial,balance_amount_rial,status,approved_by,approved_at)
      VALUES ('pc1','u1','b2',500,500,'active','u2','2027-01-02')""")
    conn.execute("""INSERT INTO fin_petty_cash_expenses(id,petty_cash_id,description,amount_rial,spent_on,receipt_ref,status,submitted_by)
      VALUES ('pce1','pc1','Stationery',200,'2027-01-03','receipt-pc','submitted','u1')""")
    conn.execute("UPDATE fin_petty_cash_expenses SET status='accepted',reviewed_by='u2' WHERE id='pce1'")
    assert conn.execute("SELECT balance_amount_rial FROM fin_petty_cash WHERE id='pc1'").fetchone()[0] == 300
    conn.execute("UPDATE fin_petty_cash SET status='reconciliation' WHERE id='pc1'")
    conn.execute("""INSERT INTO fin_petty_cash_returns(id,petty_cash_id,amount_rial,receipt_ref,returned_at,recorded_by)
      VALUES ('pcr1','pc1',300,'return-receipt','2027-01-04','u2')""")
    assert conn.execute("SELECT balance_amount_rial FROM fin_petty_cash WHERE id='pc1'").fetchone()[0] == 0
    conn.execute("UPDATE fin_petty_cash SET status='closed' WHERE id='pc1'")
    conn.execute("""INSERT INTO fin_commitments(id,budget_id,document_type,document_id,amount_rial,status,requested_by,reason)
      VALUES ('c2','b2','contract','c-2',801,'requested','u1','Over budget')""")
    must_fail(conn, "UPDATE fin_commitments SET status='approved',approved_by='u2',approved_at='2027-01-05' WHERE id='c2'", expected="FIN_BUDGET_LIMIT_EXCEEDED")

    # Independent approval guards for budgets, contracts, rate versions, deduction rules and petty cash.
    conn.execute("""INSERT INTO fin_budgets(id,code,title,fiscal_year,period_start,period_end,approved_amount_rial,status,created_by)
      VALUES ('b3','B-2028','SOD Budget',2028,'2028-01-01','2028-12-31',1000,'draft','u1')""")
    must_fail(conn, "UPDATE fin_budgets SET status='approved',approved_by='u1',approved_at='2028-01-02' WHERE id='b3'", expected="FIN_BUDGET_APPROVAL_SOD")
    conn.execute("""INSERT INTO fin_contracts(id,contract_no,title,counterparty_name,subject,amount_rial,starts_on,document_ref,status,created_by)
      VALUES ('contract-sod','C-SOD','SOD Contract','Counterparty','Subject',1000,'2028-01-01','contract-ref','draft','u1')""")
    must_fail(conn, "UPDATE fin_contracts SET status='approved',approved_by='u1',approved_at='2028-01-02' WHERE id='contract-sod'", expected="FIN_CONTRACT_APPROVAL_SOD")
    conn.execute("""INSERT INTO fin_rate_cards(id,code,title,scope_type,status,created_by)
      VALUES ('rc2','R2','Second rate card','global','draft','u1')""")
    conn.execute("""INSERT INTO fin_rate_card_versions(rate_card_id,version_no,effective_from,status,created_by)
      VALUES ('rc2',1,'2028-01-01','draft','u1')""")
    version4=conn.execute("SELECT id FROM fin_rate_card_versions WHERE rate_card_id='rc2' AND version_no=1").fetchone()[0]
    conn.execute("""INSERT INTO fin_rate_card_items(id,rate_card_version_id,content_type,billing_unit,selection_basis,amount_rial)
      VALUES ('ri4',?,'news','article','approved',1000)""",(version4,))
    must_fail(conn, """UPDATE fin_rate_card_versions SET status='approved',approved_by='u1',approved_at='2028-01-02',
      approved_document_ref='resolution-sod' WHERE id=?""",(version4,),"FIN_RATE_APPROVAL_SOD")
    conn.execute("""INSERT INTO fin_deduction_rules(id,code,title,rule_type,value_integer,effective_from,legal_basis,status,created_by)
      VALUES ('dr1','TAX','Tax','percentage',500,'2028-01-01','Legal basis','draft','u1')""")
    must_fail(conn, "UPDATE fin_deduction_rules SET status='approved',approved_by='u1',approved_at='2028-01-02' WHERE id='dr1'", expected="FIN_DEDUCTION_APPROVAL_SOD")
    must_fail(conn, """INSERT INTO fin_petty_cash(id,custodian_user_id,budget_id,allocated_amount_rial,balance_amount_rial,status,approved_by,approved_at)
      VALUES ('pc-sod','u1','b2',100,100,'active','u1','2027-01-03')""", expected="FIN_PETTY_CASH_APPROVAL_SOD")

    # Disputes cannot be closed without a documented resolution.
    conn.execute("""INSERT INTO fin_disputes(id,dispute_type,document_type,document_id,opened_by,subject,description)
      VALUES ('dis1','royalty','royalty','roy1','u1','Amount','Dispute')""")
    must_fail(conn, "UPDATE fin_disputes SET status='closed' WHERE id='dis1'", expected="FIN_DISPUTE_RESOLUTION_REQUIRED")
    conn.execute("""UPDATE fin_disputes SET status='resolved',resolution_note='Reviewed and explained',
      resolved_by='u2',resolved_at='2026-12-07' WHERE id='dis1'""")

    assert conn.execute("PRAGMA foreign_key_check").fetchall() == []
    print("PASS: finance schema, FK contracts, immutable rate snapshots, idempotency, SoD, paid-document immutability, dispute closure.")
    print(f"PASS: {len(required)} required tables; no rate or payment seed data.")

if __name__ == "__main__":
    main()
