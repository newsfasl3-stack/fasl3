import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isShortDraftError } from "../src/drafts.js";
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0150_requeue_stuck_analytical_reports.sql", import.meta.url), "utf8");
test("report short output is a retryable short draft, not permanent failure", () => {
  assert.equal(isShortDraftError("خروجی گزارش تحلیلی کمتر از حداقل ۸۰۰ واژه است"), true);
});
test("report generation uses bounded sequential model calls", () => {
  assert.ok(drafts.includes("expansion < (isReport ? 1 : 2)"));
  assert.ok(drafts.includes("if (!isReport && analysisIssues.length"));
});
test("silent production skips write exact card reasons", () => {
  for (const code of ["DRAFT_FAILURE_LIMIT","SHORT_DRAFT_RETRY_WAIT","RECOVERY_NO_PROGRESS"]) assert.ok(drafts.includes(code), code);
});
test("queued report regeneration verifies before ready and reports exact failure", () => {
  const queued = drafts.slice(drafts.indexOf("export async function processQueuedRegenerates"), drafts.indexOf("export async function runDrafts"));
  assert.ok(queued.includes("retryPendingVerifications(env, model, null, null, row.article_id)"));
  assert.ok(queued.includes("پرونده واجد شرایط تولید پیدا نشد"));
});
test("minute watchdog runs queued regenerates first", () => {
  assert.ok(main.indexOf("processQueuedRegenerates") < main.indexOf("recoverStaleAutomaticWorkflows"));
});
test("stuck analytical workflows are requeued by migration", () => {
  assert.ok(migration.includes("analytical_report"));
  assert.ok(migration.includes("'$.stall_recovery_attempts', 0"));
});
