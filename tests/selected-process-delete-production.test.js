import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { selectedStage, selectedNextStep, listSelectedProcess, selectedProcessTotals } from "../src/selected-process.js";

const read = (f) => readFileSync(new URL("../src/" + f, import.meta.url), "utf8");

test("selected process contains only active subjects; rejected/deleted/published leave list and count", async () => {
  let sql = "";
  const env = { DB: { prepare(q) { sql = q; return { bind: () => ({ all: async () => ({ results: [] }), first: async () => ({ total_count: 2, active_count: 2 }) }) }; } } };
  await listSelectedProcess(env, {}, { kind: "all" });
  assert.match(sql, /si\.status IN \('approved','assigned'\)/);
  assert.doesNotMatch(sql, /'published','rejected','archived'.*48 hours/);
  assert.match(sql, /NOT EXISTS \(SELECT 1 FROM articles pa WHERE pa\.story_idea_id=si\.id AND pa\.status IN \('published','corrected','archived'\)\)/);
  const totals = await selectedProcessTotals(env, { kind: "all" });
  assert.deepEqual(totals, { total_count: 2, active_count: 2 });
  assert.match(sql, /COUNT\(\*\) total_count, COUNT\(\*\) active_count/);
  const panel = read("panel.js");
  assert.doesNotMatch(panel, /فعال از/);
});

test("legal-angle stop is its own actionable stage with exact next step", () => {
  const stage = selectedStage({ workflow_status: "waiting_user", stop_code: "LEGAL_ANGLE_MISSING", progress: 57 });
  assert.equal(stage.key, "legal_fix");
  assert.match(selectedNextStep({}, stage), /ویرایشگر/);
  assert.match(selectedNextStep({}, stage), /انتشار تا تکمیل آن بسته است/);
});

test("delete archives the idea, default idea list excludes closed, panel success needs server confirmation", () => {
  const index = read("index.js"), panel = read("panel.js");
  assert.match(index, /UPDATE story_ideas SET status='archived'.*WHERE id=\? AND status<>'published'/);
  assert.match(index, /else where\.push\("s\.status NOT IN \('rejected','archived'\)"\)/);
  assert.match(panel, /r\.deleted!==true/);
  assert.match(panel, /r\.status!=="dismissed"/);
  assert.match(panel, /selected-resume-action/);
});

test("production saves legal-missing draft and exhausted auto-resume reopens after six hours", () => {
  const drafts = read("drafts.js");
  assert.doesNotMatch(drafts, /error\.code = "LEGAL_ANGLE_MISSING";\n    throw error;/);
  assert.match(drafts, /legal_core_issues: legalCore/);
  assert.match(drafts, /'LEGAL_ANGLE_MISSING','\$\.waiting_for','تکمیل نگاه حقوقی در ویرایشگر'/);
  assert.match(drafts, /resumeWindowExpired/);
  assert.match(drafts, /6 \* 3600 \* 1000/);
});

import { listAiProviderStatus } from "../src/ai-alerts.js";
import { groqInputFits } from "../src/ai-provider.js";
test("provider status shows current availability and cooldown, not stale counts", async () => {
  const now = Date.parse("2026-12-30T23:39:00.000Z");
  const env = { DB: { prepare(sql) { return { all: async () => ({ results: sql.includes("ai_provider_alerts") ? [
    { provider: "fableai", kind: "cap", last_seen_at: "2026-12-29T15:02:54.000Z" },
    { provider: "gemini", kind: "cap", last_seen_at: "2026-12-30T23:01:47.000Z" },
    { provider: "groq", kind: "rate_minute", last_seen_at: "2026-12-30T23:38:20.000Z" }
  ] : [
    { provider: "cloudflare", last_success_at: "2026-12-30T23:39:06.000Z" },
    { provider: "groq", last_success_at: "2026-12-30T23:38:19.000Z" }
  ] }) }; } } };
  const status = await listAiProviderStatus(env, now);
  const by = Object.fromEntries(status.map((x) => [x.provider, x]));
  assert.equal(by.fableai.state, "manual_cap_full");
  assert.equal(by.gemini.state, "quota_cooldown");
  assert.equal(by.gemini.cooldown_until, "2026-12-31T00:01:47.000Z");
  assert.equal(by.groq.state, "minute_cooldown");
  assert.equal(by.cloudflare.state, "available");
  assert.equal(groqInputFits("x".repeat(20000), ""), false);
  assert.equal(groqInputFits("خبر کوتاه", ""), true);
});
