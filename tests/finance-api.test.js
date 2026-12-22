import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("finance API is mounted only after normal user authentication", () => {
  const index = read("../src/index.js");
  const auth = index.indexOf('if (!actor) return json({ error: "برای دسترسی به این بخش باید وارد شوید." }, 401);');
  const route = index.indexOf('if (path.startsWith("/api/finance")) return financeFetch(req, env, actor);');
  assert.ok(auth >= 0 && route > auth);
  assert.match(index, /import \{ financeFetch, financeWebhookFetch, recordFinancePublishEvent \} from "\.\/finance\.js";/);
});

test("finance panel route is matched before the generic panel route", () => {
  const worker = read("../src/worker.js");
  const specific = worker.indexOf('pathname === "/panel/finance"');
  const generic = worker.indexOf('pathname === "/panel" || pathname.startsWith("/panel/")');
  assert.ok(specific >= 0 && generic > specific);
  assert.match(worker, /FINANCE_PANEL_HTML/);
});

test("panel offers finance entry and finance view remains permission-gated", () => {
  const panel = read("../src/member-panel.js");
  const finance = read("../src/finance.js");
  const financeUi = read("../src/finance-panel.js");
  assert.match(panel, /href="\/panel\/finance#summary">'\+fa\(financeStep\)\+'\. مدیریت مالی/);
  assert.match(finance, /permissionGranted\(db, actor, code\)/);
  assert.match(finance, /fin\.payment\.approve/);
  assert.match(finance, /fin\.payment\.record_tx/);
  assert.match(finance, /FINANCE_BOOTSTRAP_TOKEN/);
  assert.match(financeUi, /@media\(max-width:700px\)/);
  assert.match(financeUi, /sessionStorage\.getItem\("t"\)/);
  // بخش‌های پنل مالی کشویی و در ابتدا همه بسته‌اند؛ فقط عنوان‌ها دیده می‌شود
  assert.match(financeUi, /active=null/);
  assert.match(financeUi, /acc-head/);
  assert.match(financeUi, /همه بخش‌ها بسته‌اند/);
});

test("no admin-role shortcut or fabricated default rate is introduced", () => {
  const finance = read("../src/finance.js");
  assert.doesNotMatch(finance, /if\s*\(\s*\(actor\.roles\s*\|\|\s*\[\]\)\.includes\("admin"\)\s*\)\s*return\s+true/);
  assert.match(finance, /نرخ‌نامه مصوب و معتبر پیدا نشد/);
  assert.match(finance, /هیچ نقشی بیرون از واگذاری صریح/);
});

test("bank webhook is signed, replay-protected, and mounted before session authentication", () => {
  const index = read("../src/index.js");
  const finance = read("../src/finance.js");
  const webhook = index.indexOf("financeWebhookFetch(req, env)");
  const actor = index.indexOf("const actor = await actorOf(req, env);", webhook);
  assert.ok(webhook >= 0 && actor > webhook);
  assert.match(finance, /X-Signature/);
  assert.match(finance, /X-Event-Id/);
  assert.match(finance, /X-Timestamp/);
  assert.match(finance, /constantTimeEqual/);
  assert.match(finance, /Math\.abs\(now-seconds\)>300/);
  assert.match(finance, /UNIQUE constraint failed/);
  assert.match(finance, /secret_value_stored_in_d1:false/);
});

test("finance workflows cover budgets, petty cash, batch settlement and revisions", () => {
  const finance = read("../src/finance.js");
  const schema = read("../finance/migrations/0001_finance_core.sql");
  assert.match(finance, /createPaymentBatch/);
  assert.match(finance, /Idempotency-Key/);
  assert.match(finance, /createPettyCash/);
  assert.match(finance, /recordPettyCashReturn/);
  assert.match(finance, /createDocumentRevision/);
  assert.match(schema, /FIN_BUDGET_LIMIT_EXCEEDED/);
  assert.match(schema, /FIN_PETTY_CASH_INSUFFICIENT_BALANCE/);
  assert.match(schema, /FIN_PAYMENT_SOURCE_NOT_APPROVED/);
});

test("publication events create reviewable royalty cases without automatic payment", () => {
  const finance = read("../src/finance.js");
  const index = read("../src/index.js");
  const ui = read("../src/finance-panel.js");
  assert.match(finance, /export async function recordFinancePublishEvent/);
  assert.match(finance, /publish_event_id/);
  assert.match(finance, /i\.item_code=\?/);
  assert.match(finance, /processing_status='processed'/);
  assert.match(index, /recordFinancePublishEvent\(env\.DB/);
  assert.match(ui, /create-royalty-from-event/);
  assert.match(ui, /هیچ پرداختی انجام نشده است/);
});

test("finance panel exposes masked contributor details, deduction approval and immutable revision records", () => {
  const finance = read("../src/finance.js");
  const ui = read("../src/finance-panel.js");
  assert.match(finance, /bank_account_last4/);
  assert.match(finance, /bank_account_secret_ref/);
  assert.match(finance, /original_document_unchanged:true/);
  assert.match(ui, /profile-form/);
  assert.match(ui, /deduction-form/);
  assert.match(ui, /revision-form/);
});

test("article publication creates a reviewable finance event, never an automatic payment", () => {
  const index = read("../src/index.js");
  const finance = read("../src/finance.js");
  assert.match(index, /recordFinancePublishEvent\(env\.DB/);
  assert.match(finance, /INSERT OR IGNORE INTO fin_publish_events/);
  assert.match(finance, /processing_status='needs_review'/);
  assert.match(finance, /publish_event_id/);
  assert.match(finance, /ابتدا رویداد انتشار خبر/);
});

test("confidential reports use a dedicated permission and a bounded period", () => {
  const finance = read("../src/finance.js");
  const ui = read("../src/finance-panel.js");
  assert.match(finance, /\/api\/finance\/reports\/period/);
  assert.match(finance, /fin\.reports\.confidential/);
  assert.match(finance, /span>366/);
  assert.match(ui, /report-form/);
  assert.match(ui, /گزارش محرمانه/);
});

test("bank profile never stores a raw account number and webhook secrets stay outside D1", () => {
  const finance = read("../src/finance.js");
  assert.match(finance, /bank_account_last4/);
  assert.match(finance, /bank_account_secret_ref/);
  assert.match(finance, /registerWebhookSecret\(req,db,actor,env\)/);
  assert.match(finance, /secret_value_stored_in_d1:false/);
});

test("commitments can be released with an audited reason and only against approved contracts", () => {
  const finance = read("../src/finance.js");
  const ui = read("../src/finance-panel.js");
  assert.match(finance, /async function releaseCommitment/);
  assert.match(finance, /commitment_released/);
  assert.match(finance, /تعهد فقط به قرارداد مصوب یا فعال متصل می‌شود/);
  assert.match(ui, /release-commitment/);
});

test("payment batch idempotency uses an atomic expiring lock and tracks partial settlement", () => {
  const finance = read("../src/finance.js");
  assert.match(finance, /locked_until<=\?/);
  const partial = finance.indexOf("if(Number(counts.paid)>0)");
  const allApproved = finance.indexOf("if(Number(counts.approved)===Number(counts.total))");
  assert.ok(partial >= 0 && allApproved > partial);
});

test("finance bootstrap requires its dedicated secret and never falls back to the general site bootstrap token", () => {
  const finance = read("../src/finance.js");
  assert.match(finance, /const expected = typeof env\.FINANCE_BOOTSTRAP_TOKEN === "string" && env\.FINANCE_BOOTSTRAP_TOKEN\.length >= 32 \? env\.FINANCE_BOOTSTRAP_TOKEN : "";/);
  assert.doesNotMatch(finance, /env\.BOOTSTRAP_TOKEN/);
});
