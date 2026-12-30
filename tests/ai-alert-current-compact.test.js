import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { isCurrentAiAlert, listAiCapAlerts, recordAiCapAlert } from "../src/ai-alerts.js";

const NOW = Date.parse("2026-12-30T23:26:00.000Z"); // 02:56 Tehran, screenshot time
const row = (provider, kind, last, extra = {}) => ({ provider, kind, first_seen_at: last, last_seen_at: last, error_count: 9, email_status: "sent", ...extra });

test("screenshot alerts: stale manual-only FableAI and minute-rate Groq are not current, fresh Gemini quota is", () => {
  assert.equal(isCurrentAiAlert(row("fableai", "cap", "2026-12-28T20:31:00.000Z"), NOW), false);
  assert.equal(isCurrentAiAlert(row("groq", "rate_minute", "2026-12-30T23:01:00.000Z", { email_status: "suppressed_rate_minute" }), NOW), false);
  assert.equal(isCurrentAiAlert(row("gemini", "cap", "2026-12-30T17:01:00.000Z"), NOW), true);
  // a fresh manual Claude failure still warns inside its cooldown hour
  assert.equal(isCurrentAiAlert(row("fableai", "cap", "2026-12-30T23:00:00.000Z"), NOW), true);
  // automatic-provider quota older than a day is history, not a current warning
  assert.equal(isCurrentAiAlert(row("gemini", "cap", "2026-12-29T20:00:00.000Z"), NOW), false);
});

test("listAiCapAlerts filters stale and suppressed rows, keeps current counts", async () => {
  const rows = [
    row("fableai", "cap", "2026-12-28T20:31:00.000Z", { error_count: 25 }),
    row("gemini", "cap", "2026-12-30T17:01:00.000Z", { error_count: 9 }),
    row("groq", "rate_minute", "2026-12-30T23:01:00.000Z", { error_count: 1, email_status: "suppressed_rate_minute" })
  ];
  const env = { DB: { prepare: () => ({ all: async () => ({ results: rows }) }) } };
  const listed = await listAiCapAlerts(env, NOW);
  assert.deepEqual(listed.map((r) => [r.provider, r.error_count]), [["gemini", 9]]);
});

test("a new incident after the current window restarts the count instead of adding to the stale one", async () => {
  let saved = null;
  const stale = row("fableai", "cap", "2020-01-01T00:00:00.000Z", { error_count: 25 });
  const env = { DB: { prepare: (sql) => ({
    bind: (...args) => ({
      first: async () => stale,
      run: async () => { if (sql.startsWith("INSERT INTO ai_provider_alerts")) saved = args; return { meta: { changes: 1 } }; }
    })
  }) } };
  const result = await recordAiCapAlert(env, { provider: "fableai", kind: "cap", task: "writing", error: "spend limit", suppressEmail: true });
  assert.equal(result.errorCount, 1);
  assert.equal(saved[4], 1);
});

test("panel alert detail is a compact popover anchored to the pills, not a full-width banner", async () => {
  const panel = await readFile(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.match(panel, /\.ai-alert-detail\{position:absolute/);
  assert.match(panel, /width:min\(340px,calc\(100vw - 32px\)\)/);
  assert.match(panel, /alertIcons\.appendChild\(alertDetail\)/);
  assert.doesNotMatch(panel, /box\.appendChild\(alertDetail\)/);
  assert.doesNotMatch(panel, /ایمیل هشدار هنوز ارسال نشده است/);
});

test("mobile panel header clears the browser domain pill and never overlaps the title", async () => {
  const header = await readFile(new URL("../src/panel-header.js", import.meta.url), "utf8");
  assert.match(header, /padding-top:calc\(30px \+ env\(safe-area-inset-top,0px\)\)/);
  assert.match(header, /\.panel-masthead-title\{flex:1 1 0;min-width:0\}/);
});
