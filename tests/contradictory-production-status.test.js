import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { resumeStoppedAutomaticWorkflows, NON_RESUMABLE_STOP_CODES } from "../src/drafts.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

test("subject file shows one truthful production status, never stopped and running together", () => {
  assert.match(panel, /function productionStatusText\(item\)/);
  assert.match(panel, /تولید خبر متوقف است؛ علت: /);
  assert.match(panel, /تولید خبر در حال انجام است/);
  // the old unconditional line that contradicted the stopped message is gone
  assert.doesNotMatch(panel, /"تولید خبر شروع شده است"\+/);
  // progress box receives the exact stop reason instead of the generic text
  assert.match(panel, /stop_reason:item\.workflow_stop_reason/);
  // check button resumes instead of only reloading the page
  assert.match(panel, /بررسی وضعیت تولید و ادامه پردازش/);
  assert.match(panel, /action:"resume_stalled",radar_item_id:item\.radar_item_id,workflow_id:item\.workflow_id/);
});

test("story detail API exposes workflow stop reason, code and times", () => {
  assert.match(index, /workflow_stop_reason/);
  assert.match(index, /workflow_stop_code/);
  assert.match(index, /workflow_updated_at/);
  assert.match(index, /workflow_id/);
});

test("scheduled cycle auto-resumes stopped non-policy workflows", () => {
  assert.match(main, /resumeStoppedAutomaticWorkflows\(env, \{ limit: 2 \}\)/);
  assert.ok(NON_RESUMABLE_STOP_CODES.includes("EDITORIAL_POLICY_BLOCKED"));
  assert.ok(NON_RESUMABLE_STOP_CODES.includes("FACT_CHECK_CONTRADICTED"));
});

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE publication_workflows (
    id TEXT PRIMARY KEY, mode TEXT, status TEXT, current_step TEXT, progress INTEGER,
    steps_json TEXT, input_json TEXT, radar_item_id TEXT, article_id TEXT,
    created_at TEXT, updated_at TEXT);`);
  const DB = {
    prepare(sql) {
      return {
        _values: [],
        bind(...values) { this._values = values; return this; },
        async all() { return { results: db.prepare(sql).all(...this._values) }; },
        async first() { return db.prepare(sql).get(...this._values) || null; },
        async run() {
          const info = db.prepare(sql).run(...this._values);
          return { meta: { changes: Number(info.changes) } };
        }
      };
    }
  };
  return { db, env: { DB } };
}

const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000).toISOString();

test("policy-blocked, exhausted and fresh stopped workflows are not auto-resumed", async () => {
  const { db, env } = makeDb();
  const ins = db.prepare("INSERT INTO publication_workflows VALUES (?,?,?,?,?,?,?,?,?,?,?)");
  ins.run("w-policy", "automatic", "blocked", "مسدود", 10, "[]",
    JSON.stringify({ stop_code: "EDITORIAL_POLICY_BLOCKED", stop_reason: "سیاستی" }),
    "r1", null, minutesAgo(60), minutesAgo(60));
  ins.run("w-exhausted", "automatic", "failed", "تدوین خبر", 10, "[]",
    JSON.stringify({ stop_code: "AI_DRAFT_FAILED", auto_resume_attempts: 3 }),
    "r2", null, minutesAgo(60), minutesAgo(60));
  ins.run("w-fresh", "automatic", "blocked", "تدوین خبر", 10, "[]",
    JSON.stringify({ stop_code: "DAILY_DRAFT_LIMIT" }),
    "r3", null, minutesAgo(2), minutesAgo(2));
  const result = await resumeStoppedAutomaticWorkflows(env, { limit: 2 });
  assert.equal(result.resumed, 0);
  assert.equal(result.checked, 0);
  const rows = db.prepare("SELECT id,status FROM publication_workflows ORDER BY id").all();
  assert.deepEqual(rows.map((r) => r.status), ["failed", "blocked", "blocked"]);
});
