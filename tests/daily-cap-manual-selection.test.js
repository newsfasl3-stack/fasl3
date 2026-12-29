import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runDrafts } from "../src/drafts.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const workflows = readFileSync(new URL("../src/publication-workflows.js", import.meta.url), "utf8");

/** D1 ساختگی: شمارش پیش‌نویس‌های امروز همیشه «سقف پر است» را برمی‌گرداند و همه SQLها را ثبت می‌کند. */
function fakeEnv(todayCount) {
  const log = [];
  const stmt = (sql, args = []) => ({
    bind: (...next) => stmt(sql, next),
    first: async () => (sql.includes("COUNT(*) n FROM audit_logs") ? { n: todayCount } : null),
    all: async () => ({ results: [] }),
    run: async () => ({ meta: { changes: 0 } })
  });
  return {
    log,
    env: {
      GEMINI_API_KEY: "test-key", FABLEAI_API_KEY: "test-key",
      DRAFT_DAILY_LIMIT: "10",
      DB: { prepare: (sql) => { log.push(sql); return stmt(sql); }, batch: async () => [] }
    }
  };
}

test("the scheduled run stops at the daily cap and counts only non-manual drafts", async () => {
  const { env, log } = fakeEnv(10);
  const result = await runDrafts(env);
  assert.equal(result.daily_limit_reached, true);
  const countSql = log.find((sql) => sql.includes("COUNT(*) n FROM audit_logs"));
  assert.ok(countSql, "scheduled run must count today's drafts");
  assert.ok(countSql.includes("json_extract(details_json,'$.trigger'),'')<>'manual'"), "manual drafts must not consume the scheduled quota");
});

test("an explicit subject selection is never blocked by the daily cap and does not read the counter", async () => {
  const { env, log } = fakeEnv(10);
  const result = await runDrafts(env, { radarItemId: "radar-1" });
  assert.notEqual(result.daily_limit_reached, true);
  assert.ok(!log.some((sql) => sql.includes("COUNT(*) n FROM audit_logs")), "manual selection skips the daily counter entirely");
  assert.ok(!log.some((sql) => sql.includes("'$.stop_code','DAILY_DRAFT_LIMIT'")), "no workflow is marked blocked by the cap");
});

test("drafts record who triggered them so the cap can tell scheduled and manual apart", () => {
  assert.ok(drafts.includes('async function persist(env, item, draft, model, trigger = "scheduled")'));
  assert.ok(drafts.includes("JSON.stringify({ trigger, radar_item_id: item.item_id"));
  assert.ok(drafts.includes('persist(env, item, draft, model, manualSelection ? "manual" : "scheduled")'));
});

test("creating an automatic workflow no longer returns the daily-cap error", () => {
  const create = workflows.slice(workflows.indexOf('if(path==="/api/publication-workflows"&&method==="POST")'), workflows.indexOf("const deleteWorkflow="));
  assert.ok(!create.includes("DAILY_DRAFT_LIMIT_REACHED"));
  assert.ok(!create.includes("audit_logs"));
  assert.ok(create.includes("existing:true"));
});

test("publication rules are untouched: explicit publish is still required", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.ok(index.includes('status==="published"&&old.status!=="published"&&b.explicit_publish!==true'));
});
