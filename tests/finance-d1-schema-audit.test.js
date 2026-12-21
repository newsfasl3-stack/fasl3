import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { assertReadOnly, runAudit, CORE_QUERIES, DETAIL_QUERIES } from "../scripts/finance-d1-schema-audit.mjs";

const TOKEN = "test-secret-token-1234567890";
const TABLES = { alpha: ["id", "name"], beta: ["id", "alpha_id"], 'we"ird tbl': ["id"] };
const INDEXES = { alpha: ["idx_alpha_name"], beta: ["sqlite_autoindex_beta_1"], 'we"ird tbl': [] };

function rowsFor(sql, opts) {
  const tableArg = sql.match(/^PRAGMA (table_info|foreign_key_list|index_list)\("((?:[^"]|"")*)"\)$/);
  const xinfoArg = sql.match(/^PRAGMA index_xinfo\("((?:[^"]|"")*)"\)$/);
  const cols = (t) => TABLES[t].map((name, cid) => ({ cid, name, type: "TEXT", notnull: 0, dflt_value: null, pk: cid === 0 ? 1 : 0 }));
  if (tableArg) {
    const t = tableArg[2].replace(/""/g, '"');
    if (tableArg[1] === "table_info") return cols(t);
    if (tableArg[1] === "foreign_key_list") return t === "beta" ? [{ id: 0, seq: 0, table: "alpha", from: "alpha_id", to: "id", on_update: "NO ACTION", on_delete: "CASCADE", match: "NONE" }] : [];
    return INDEXES[t].map((name, seq) => ({ seq, name, unique: 0, origin: "c", partial: 0 }));
  }
  if (xinfoArg) return [{ seqno: 0, cid: 1, name: "name", desc: 0, coll: "BINARY", key: 1 }];
  if (/FROM d1_migrations/.test(sql)) return opts.applied.map((name, i) => ({ id: i + 1, name, applied_at: "2026-12-01 00:00:00" }));
  if (/^SELECT name FROM sqlite_master WHERE type='table'/.test(sql)) return opts.tables.map((name) => ({ name }));
  if (/^SELECT type, name, tbl_name, sql FROM sqlite_master/.test(sql)) return [{ type: "table", name: "alpha", tbl_name: "alpha", sql: "CREATE TABLE alpha (id TEXT)" }];
  if (/^PRAGMA foreign_keys$/.test(sql)) return [{ foreign_keys: 1 }];
  if (/^PRAGMA foreign_key_check$/.test(sql)) return opts.violations || [];
  if (/type='trigger'/.test(sql)) return [{ name: "trg_alpha", tbl_name: "alpha", sql: "CREATE TRIGGER trg_alpha AFTER INSERT ON alpha BEGIN SELECT 1; END" }];
  if (/pragma_table_info/.test(sql)) return Object.keys(TABLES).flatMap((t) => cols(t).map((c) => ({ table_name: t, ...c })));
  if (/pragma_foreign_key_list/.test(sql)) return [{ table_name: "beta", id: 0, seq: 0, table: "alpha", from: "alpha_id", to: "id", on_update: "NO ACTION", on_delete: "CASCADE", match: "NONE" }];
  if (/pragma_index_xinfo/.test(sql)) return Object.entries(INDEXES).flatMap(([t, list]) => list.map((index_name) => ({ table_name: t, index_name, seqno: 0, cid: 1, name: "name", desc: 0, coll: "BINARY", key: 1 })));
  if (/pragma_index_list/.test(sql)) return Object.entries(INDEXES).flatMap(([t, list]) => list.map((name, seq) => ({ table_name: t, seq, name, unique: 0, origin: "c", partial: 0 })));
  throw new Error("unexpected SQL in mock: " + sql);
}

async function withServer(mode, opts, fn) {
  const received = [];
  let requests = 0;
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      requests++;
      const send = (status, payload) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(payload)); };
      assert.equal(req.headers.authorization, `Bearer ${TOKEN}`);
      assert.match(req.url, /^\/accounts\/acct123\/d1\/database\/db-uuid-1\/query$/);
      const statements = JSON.parse(body).sql.split(";\n");
      received.push(...statements);
      if (mode === "flaky" && requests === 1) return send(503, { success: false, errors: [{ message: "unavailable" }] });
      if (mode === "core-fails" && statements.some((s) => /d1_migrations/.test(s))) return send(400, { success: false, errors: [{ message: "D1_ERROR: no such table: d1_migrations" }] });
      if (mode === "no-tvf" && statements.some((s) => /pragma_/.test(s))) return send(400, { success: false, errors: [{ message: "no such table-valued function" }] });
      send(200, { success: true, errors: [], result: statements.map((s) => ({ results: rowsFor(s, opts), success: true, meta: { timings: { sql_duration_ms: 1.5 } } })) });
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try { return await fn(`http://127.0.0.1:${server.address().port}`, received, () => requests); }
  finally { await new Promise((resolve) => server.close(resolve)); }
}

function setup(applied = ["0001_a", "0002_b"], files = ["0001_a.sql", "0002_b.sql"]) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "d1-audit-"));
  const migrations = path.join(dir, "migrations");
  fs.mkdirSync(migrations);
  for (const f of files) fs.writeFileSync(path.join(migrations, f), "-- noop\n");
  const toml = path.join(dir, "wrangler.toml");
  fs.writeFileSync(toml, 'name = "fasl3"\n\n[[d1_databases]]\nbinding = "DB"\ndatabase_name = "fasl3-db"\ndatabase_id = "db-uuid-1"\n');
  return { dir, migrations, toml, out: path.join(dir, "out"), summary: path.join(dir, "summary.md"), applied };
}

const audit = (ctx, base, extra = {}) => runAudit({
  env: { CLOUDFLARE_API_TOKEN: TOKEN, CLOUDFLARE_ACCOUNT_ID: "acct123" }, apiBase: base, outDir: ctx.out, migrationsDir: ctx.migrations,
  wranglerToml: ctx.toml, summaryFile: ctx.summary, log: () => {}, retryDelayMs: 5, ...extra
});
const allText = (ctx) => fs.readdirSync(ctx.out).map((f) => fs.readFileSync(path.join(ctx.out, f), "utf8")).join("\n") + fs.readFileSync(ctx.summary, "utf8");

test("assertReadOnly accepts every audit query and rejects anything that could write", () => {
  for (const [, sql] of [...CORE_QUERIES, ...DETAIL_QUERIES]) assert.equal(assertReadOnly(sql), sql);
  assert.equal(assertReadOnly('PRAGMA table_info("we""ird tbl")'), 'PRAGMA table_info("we""ird tbl")');
  for (const bad of ["INSERT INTO t VALUES (1)", "UPDATE t SET a=1", "DELETE FROM t", "DROP TABLE t", "CREATE TABLE t (a)", "ALTER TABLE t ADD c",
    "PRAGMA foreign_keys=OFF", "PRAGMA writable_schema", "PRAGMA journal_mode", "SELECT 1; DROP TABLE t", "SELECT 1; SELECT 2", "", "WITH x AS (SELECT 1) SELECT * FROM x", "SELECT 1 FROM t WHERE a IN (DELETE FROM t)"]) {
    assert.throws(() => assertReadOnly(bad), undefined, bad);
  }
});

test("the whole audit takes two requests instead of one wrangler call per table and index", async () => {
  const ctx = setup();
  await withServer("normal", { applied: ctx.applied, tables: Object.keys(TABLES) }, async (base, received, count) => {
    const state = await audit(ctx, base);
    assert.equal(state.ok, true, JSON.stringify(state.errors));
    assert.equal(count(), 2);
    assert.equal(state.requests.length, 2);
    for (const sql of received) assertReadOnly(sql);
    assert.deepEqual(state.verdict, { tables: 3, indexes: 2, views: 0, triggers: 1, foreign_key_rows: 1, foreign_key_check_violations: 0, foreign_keys_runtime: 1, migrations_applied: 2, migrations_in_repository: 2, migrations_exact_name_match: true });
  });
  const files = fs.readdirSync(ctx.out);
  for (const f of ["audit_results.json", "audit_verdict.json", "timings.json", "errors.json", "migrations.json", "tables.json", "schema_objects.json", "all_triggers.json",
    "foreign_key_check.json", "foreign_keys_runtime.json", "migration_reconciliation.json", "table_info_alpha.json", "foreign_key_list_beta.json", "index_list_alpha.json",
    "index_xinfo_idx_alpha_name.json", "table_info_we_ird_tbl.json", "README.txt"]) assert.ok(files.includes(f), f);
  const info = JSON.parse(fs.readFileSync(path.join(ctx.out, "table_info_alpha.json"), "utf8"));
  assert.deepEqual(info[0].results.map((r) => r.name), ["id", "name"]);
  assert.ok(!("table_name" in info[0].results[0]));
  const summary = fs.readFileSync(ctx.summary, "utf8");
  assert.match(summary, /وضعیت: موفق/);
  assert.match(summary, /زمان هر مرحله/);
  assert.match(summary, /fasl3-finance-d1-full-schema-audit/);
  assert.match(summary, /تخلف‌های PRAGMA foreign_key_check \| \*\*0\*\*/);
});

test("report and artifact never contain the API token", async () => {
  const ctx = setup();
  await withServer("core-fails", { applied: ctx.applied, tables: Object.keys(TABLES) }, async (base) => { await audit(ctx, base); });
  assert.ok(!allText(ctx).includes(TOKEN));
});

test("when table-valued pragma functions fail, batched PRAGMA statements give the same result", async () => {
  const normalCtx = setup(), fallbackCtx = setup();
  const opts = (ctx) => ({ applied: ctx.applied, tables: Object.keys(TABLES) });
  await withServer("normal", opts(normalCtx), async (base) => { await audit(normalCtx, base); });
  await withServer("no-tvf", opts(fallbackCtx), async (base, received, count) => {
    const state = await audit(fallbackCtx, base);
    assert.equal(state.ok, true, JSON.stringify(state.errors));
    assert.ok(count() <= 6, `requests: ${count()}`);
    assert.ok(received.every((sql) => { assertReadOnly(sql); return true; }));
  });
  for (const f of ["table_info_alpha.json", "foreign_key_list_beta.json", "index_list_alpha.json", "index_xinfo_idx_alpha_name.json", "columns_all.json", "index_columns_all.json"]) {
    const rows = (ctx) => JSON.parse(fs.readFileSync(path.join(ctx.out, f), "utf8"))[0].results;
    assert.deepEqual(rows(fallbackCtx), rows(normalCtx), f);
  }
});

test("a transient 503 is retried and the audit still succeeds", async () => {
  const ctx = setup();
  await withServer("flaky", { applied: ctx.applied, tables: Object.keys(TABLES) }, async (base) => {
    const state = await audit(ctx, base);
    assert.equal(state.ok, true, JSON.stringify(state.errors));
    assert.ok(state.requests.some((r) => r.attempts === 2));
  });
});

test("an API error fails the audit but timings, errors and the summary are still written", async () => {
  const ctx = setup();
  await withServer("core-fails", { applied: ctx.applied, tables: Object.keys(TABLES) }, async (base) => {
    const state = await audit(ctx, base);
    assert.equal(state.ok, false);
  });
  assert.ok(JSON.parse(fs.readFileSync(path.join(ctx.out, "errors.json"), "utf8")).length >= 1);
  assert.ok(fs.existsSync(path.join(ctx.out, "timings.json")));
  const summary = fs.readFileSync(ctx.summary, "utf8");
  assert.match(summary, /وضعیت: ناموفق/);
  assert.match(summary, /no such table: d1_migrations/);
  assert.match(summary, /زمان هر مرحله/);
});

test("a table without column info makes the audit fail instead of passing silently", async () => {
  const ctx = setup();
  await withServer("normal", { applied: ctx.applied, tables: [...Object.keys(TABLES), "ghost"] }, async (base) => {
    const state = await audit(ctx, base);
    assert.equal(state.ok, false);
    assert.ok(state.errors.some((e) => /ghost/.test(e.message)));
  });
});

test("migration mismatches and foreign key violations are reported without failing the audit run", async () => {
  const ctx = setup(["0001_a", "0003_x"], ["0001_a.sql", "0002_b.sql"]);
  await withServer("normal", { applied: ctx.applied, tables: Object.keys(TABLES), violations: [{ table: "beta", rowid: 1, parent: "alpha", fkid: 0 }] }, async (base) => {
    const state = await audit(ctx, base);
    assert.equal(state.ok, true);
    assert.equal(state.verdict.migrations_exact_name_match, false);
    assert.equal(state.verdict.foreign_key_check_violations, 1);
    assert.deepEqual(state.reconciliation.applied_names_missing_from_repository, ["0003_x"]);
    assert.deepEqual(state.reconciliation.repository_files_not_recorded_as_applied, ["0002_b"]);
  });
  assert.match(fs.readFileSync(ctx.summary, "utf8"), /تطبیق دقیق نام مهاجرت‌ها \| خیر/);
});

test("missing credentials are reported as an error", async () => {
  const ctx = setup();
  const state = await runAudit({ env: {}, outDir: ctx.out, migrationsDir: ctx.migrations, wranglerToml: ctx.toml, summaryFile: ctx.summary, log: () => {} });
  assert.equal(state.ok, false);
  assert.match(fs.readFileSync(ctx.summary, "utf8"), /CLOUDFLARE_API_TOKEN/);
});

test("the workflow runs the audit script once, keeps the artifact on failure and has no write or deploy step", () => {
  const yml = fs.readFileSync(new URL("../.github/workflows/finance-d1-schema-audit.yml", import.meta.url), "utf8");
  assert.match(yml, /node scripts\/finance-d1-schema-audit\.mjs/);
  assert.ok(!/wrangler/i.test(yml.replace(/#.*$/gm, "")), "no per-query wrangler calls");
  assert.match(yml, /timeout-minutes:/);
  assert.match(yml, /Upload read-only audit results\n\s+if: always\(\)/);
  assert.match(yml, /name: fasl3-finance-d1-full-schema-audit/);
  assert.match(yml, /workflow_dispatch:/);
  assert.ok(!/\bpush:|pull_request:|schedule:/.test(yml));
  assert.match(yml, /permissions:\n\s+contents: read\n\s+actions: read/);
  assert.ok(!/migrations apply|d1 execute|deploy|--file|INSERT|UPDATE |DELETE |DROP /i.test(yml.replace(/#.*$/gm, "")));
});
