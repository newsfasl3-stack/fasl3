#!/usr/bin/env node
// ممیزی فقط‌خواندنیِ ساختار D1 تولید «فصل سوم».
// فقط دستورهای SELECT و PRAGMAهای خواندنیِ فهرست‌شده به دیتابیس فرستاده می‌شود؛
// هیچ مهاجرت، DDL، INSERT، UPDATE، DELETE یا Deploy در این فایل وجود ندارد.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ALLOWED_PRAGMAS = new Set(["foreign_keys", "foreign_key_check", "table_info", "foreign_key_list", "index_list", "index_xinfo"]);
const FORBIDDEN_WORDS = /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|REPLACE|ATTACH|DETACH|VACUUM|REINDEX|ANALYZE|BEGIN|COMMIT|ROLLBACK)\b/i;

/** فقط یک دستور SELECT یا PRAGMA خواندنیِ مجاز پذیرفته می‌شود. */
export function assertReadOnly(sql) {
  const text = String(sql ?? "").trim();
  const bare = text.replace(/"(?:[^"]|"")*"/g, '""').replace(/'(?:[^']|'')*'/g, "''");
  if (!text || bare.includes(";")) throw new Error("Exactly one SQL statement is allowed.");
  const pragma = bare.match(/^PRAGMA\s+([a-z_]+)/i);
  if (pragma) {
    if (!ALLOWED_PRAGMAS.has(pragma[1].toLowerCase()) || bare.includes("=")) throw new Error(`PRAGMA is not allowed: ${pragma[1]}`);
    return text;
  }
  if (!/^SELECT\b/i.test(bare) || FORBIDDEN_WORDS.test(bare)) throw new Error("Only read-only SELECT statements are allowed.");
  return text;
}

const USER_TABLE = "m.type='table' AND m.name NOT LIKE 'sqlite_%' AND m.name NOT GLOB '_cf_*'";
export const CORE_QUERIES = [
  ["migrations", "SELECT id, name, applied_at FROM d1_migrations ORDER BY id"],
  ["tables", "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT GLOB '_cf_*' ORDER BY name"],
  ["schema_objects", "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE type IN ('table','index','view','trigger') AND name NOT LIKE 'sqlite_%' AND name NOT GLOB '_cf_*' AND tbl_name NOT GLOB '_cf_*' ORDER BY type, tbl_name, name"],
  ["foreign_keys_runtime", "PRAGMA foreign_keys"],
  ["foreign_key_check", "PRAGMA foreign_key_check"],
  ["all_triggers", "SELECT name, tbl_name, sql FROM sqlite_master WHERE type='trigger' ORDER BY tbl_name, name"]
];
// ستون‌ها، کلیدهای خارجی، ایندکس‌ها و ستون‌های ایندکس همه‌ی جدول‌ها در چهار دستور (توابع جدولیِ PRAGMA).
export const DETAIL_QUERIES = [
  ["columns_all", `SELECT m.name AS table_name, p.* FROM sqlite_master m JOIN pragma_table_info(m.name) p WHERE ${USER_TABLE} ORDER BY m.name, p.cid`],
  ["foreign_keys_all", `SELECT m.name AS table_name, p.* FROM sqlite_master m JOIN pragma_foreign_key_list(m.name) p WHERE ${USER_TABLE} ORDER BY m.name, p.id, p.seq`],
  ["indexes_all", `SELECT m.name AS table_name, p.* FROM sqlite_master m JOIN pragma_index_list(m.name) p WHERE ${USER_TABLE} ORDER BY m.name, p.seq`],
  ["index_columns_all", `SELECT x.tbl AS table_name, x.idx AS index_name, p.* FROM (SELECT m.name AS tbl, i.name AS idx FROM sqlite_master m JOIN pragma_index_list(m.name) i WHERE ${USER_TABLE}) x JOIN pragma_index_xinfo(x.idx) p ORDER BY x.tbl, x.idx, p.seqno`]
];

const quoteId = (name) => `"${String(name).replace(/"/g, '""')}"`;
const safeName = (name) => String(name).replace(/[^A-Za-z0-9_]/g, "_");
const wrap = (rows, meta = {}) => [{ results: rows, success: true, meta }];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const pad = (n) => String(n).padStart(2, "0");

function resolveDatabaseId(env, wranglerToml) {
  if (env.D1_DATABASE_ID) return env.D1_DATABASE_ID;
  const text = fs.readFileSync(wranglerToml, "utf8");
  const block = text.split("[[d1_databases]]").slice(1).find((part) => /database_name\s*=\s*"fasl3-db"/.test(part));
  const id = block?.match(/database_id\s*=\s*"([^"]+)"/)?.[1];
  if (!id) throw new Error("database_id of fasl3-db was not found in wrangler.toml");
  return id;
}

/** اجرای ممیزی. همه‌ی رخدادها در state ثبت می‌شود تا حتی هنگام خطا گزارش کامل بماند. */
export async function runAudit(options = {}) {
  const env = options.env || process.env;
  const outDir = options.outDir || env.AUDIT_OUT_DIR || "finance-d1-schema-audit";
  const apiBase = (options.apiBase || env.CLOUDFLARE_API_BASE || "https://api.cloudflare.com/client/v4").replace(/\/$/, "");
  const migrationsDir = options.migrationsDir || "migrations";
  const wranglerToml = options.wranglerToml || "wrangler.toml";
  const state = { started_at_utc: new Date().toISOString(), phases: [], requests: [], errors: [], files: [], results: {}, verdict: {}, coverage: {} };
  const t0 = Date.now();
  const log = options.log || ((line) => console.log(line));

  async function phase(name, fn) {
    const start = Date.now();
    const entry = { name, status: "running", duration_ms: 0 };
    state.phases.push(entry);
    try {
      const value = await fn();
      entry.status = "ok";
      return value;
    } catch (error) {
      entry.status = "failed";
      entry.error = String(error?.message || error);
      state.errors.push({ phase: name, message: entry.error });
      log(`::error::${name}: ${entry.error}`);
      throw error;
    } finally {
      entry.duration_ms = Date.now() - start;
      log(`[${pad(Math.round((Date.now() - t0) / 1000))}s] ${name}: ${entry.status} in ${entry.duration_ms} ms`);
    }
  }

  async function query(label, queries) {
    const statements = queries.map(([, sql]) => assertReadOnly(sql));
    const body = JSON.stringify({ sql: statements.join(";\n") });
    const url = `${apiBase}/accounts/${state.accountId}/d1/database/${state.databaseId}/query`;
    const request = { label, statements: statements.length, attempts: 0, duration_ms: 0, sql_duration_ms: 0, status: "running" };
    state.requests.push(request);
    const start = Date.now();
    let lastError;
    for (let attempt = 1; attempt <= 3; attempt++) {
      request.attempts = attempt;
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { authorization: `Bearer ${state.token}`, "content-type": "application/json" },
          body,
          signal: AbortSignal.timeout(90000)
        });
        const text = await response.text();
        let payload;
        try { payload = JSON.parse(text); } catch { payload = null; }
        if (response.status === 429 || response.status >= 500) throw Object.assign(new Error(`HTTP ${response.status}`), { retryable: true });
        if (!response.ok || !payload?.success) {
          const detail = (payload?.errors || []).map((e) => e.message).join("; ") || text.slice(0, 300);
          throw new Error(`D1 query failed (HTTP ${response.status}): ${detail}`);
        }
        const results = payload.result;
        if (!Array.isArray(results) || results.length !== queries.length) throw new Error(`Expected ${queries.length} result sets, received ${Array.isArray(results) ? results.length : "none"}.`);
        results.forEach((item, index) => { if (item?.success === false) throw new Error(`Statement ${queries[index][0]} failed.`); });
        request.status = "ok";
        request.duration_ms = Date.now() - start;
        request.sql_duration_ms = Math.round(results.reduce((sum, item) => sum + Number(item?.meta?.timings?.sql_duration_ms || item?.meta?.duration || 0), 0) * 100) / 100;
        return Object.fromEntries(queries.map(([name], index) => [name, results[index]]));
      } catch (error) {
        lastError = error;
        if (error.name === "TimeoutError" || error.retryable || error instanceof TypeError) { await sleep(options.retryDelayMs ?? 1000 * attempt); continue; }
        break;
      }
    }
    request.status = "failed";
    request.duration_ms = Date.now() - start;
    request.error = String(lastError?.message || lastError);
    throw lastError;
  }

  const rowsOf = (result) => (Array.isArray(result?.results) ? result.results : []);
  const write = (name, data) => {
    fs.writeFileSync(path.join(outDir, name), JSON.stringify(data, null, 2) + "\n");
    state.files.push(name);
  };

  try {
    await phase("پیکربندی و بررسی دسترسی", async () => {
      state.token = env.CLOUDFLARE_API_TOKEN;
      state.accountId = env.CLOUDFLARE_ACCOUNT_ID;
      if (!state.token || !state.accountId) throw new Error("CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID are required.");
      state.databaseId = resolveDatabaseId(env, wranglerToml);
      fs.mkdirSync(outDir, { recursive: true });
    });

    // درخواست ۱ و ۲ همزمان؛ هر دو فقط‌خواندنی هستند.
    let core, detail, detailError;
    await phase("پرس‌وجوی فهرست جدول‌ها، مهاجرت‌ها، foreign_key_check و Triggerها (یک درخواست)", async () => {
      const coreRequest = query("core", CORE_QUERIES);
      const detailRequest = query("detail", DETAIL_QUERIES).catch((error) => { detailError = error; return null; });
      [core, detail] = await Promise.all([coreRequest, detailRequest]);
    });

    const tables = rowsOf(core.tables).map((row) => row.name).filter((name) => typeof name === "string" && name);

    if (!detail) {
      // مسیر جایگزین: PRAGMAهای جداگانه، ولی در چند درخواست دسته‌ای.
      await phase("مسیر جایگزین: PRAGMA جدول‌ها و ایندکس‌ها به‌صورت دسته‌ای", async () => {
        log(`::warning::Consolidated pragma functions failed (${detailError?.message}); using batched PRAGMA statements.`);
        const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, i * size + size));
        const perTable = tables.flatMap((table) => [["table_info", table], ["foreign_key_list", table], ["index_list", table]]);
        const collected = { columns_all: [], foreign_keys_all: [], indexes_all: [] };
        const target = { table_info: "columns_all", foreign_key_list: "foreign_keys_all", index_list: "indexes_all" };
        for (const group of chunk(perTable, 40)) {
          const result = await query("fallback-tables", group.map(([kind, table], i) => [`${kind}_${i}`, `PRAGMA ${kind}(${quoteId(table)})`]));
          group.forEach(([kind, table], i) => rowsOf(result[`${kind}_${i}`]).forEach((row) => collected[target[kind]].push({ table_name: table, ...row })));
        }
        const indexes = collected.indexes_all.map((row) => [row.table_name, row.name]);
        const xinfo = [];
        for (const group of chunk(indexes, 40)) {
          const result = await query("fallback-indexes", group.map(([, index], i) => [`x_${i}`, `PRAGMA index_xinfo(${quoteId(index)})`]));
          group.forEach(([table, index], i) => rowsOf(result[`x_${i}`]).forEach((row) => xinfo.push({ table_name: table, index_name: index, ...row })));
        }
        const single = (rows) => ({ results: rows, success: true, meta: { source: "batched PRAGMA fallback" } });
        detail = {
          columns_all: single(collected.columns_all), foreign_keys_all: single(collected.foreign_keys_all),
          indexes_all: single(collected.indexes_all), index_columns_all: single(xinfo)
        };
      });
    }

    await phase("بررسی پوشش (هر جدول و هر ایندکس باید بررسی شده باشد)", async () => {
      const columns = rowsOf(detail.columns_all), indexes = rowsOf(detail.indexes_all), xinfo = rowsOf(detail.index_columns_all);
      const tablesWithColumns = new Set(columns.map((r) => r.table_name));
      const indexKeys = new Set(indexes.map((r) => `${r.table_name}\u0000${r.name}`));
      const xinfoKeys = new Set(xinfo.map((r) => `${r.table_name}\u0000${r.index_name}`));
      state.coverage = {
        tables: tables.length, tables_with_columns: tablesWithColumns.size,
        tables_without_columns: tables.filter((t) => !tablesWithColumns.has(t)),
        indexes: indexKeys.size, indexes_with_column_info: xinfoKeys.size,
        indexes_without_column_info: [...indexKeys].filter((k) => !xinfoKeys.has(k)).map((k) => k.replace("\u0000", ".")),
        foreign_key_rows: rowsOf(detail.foreign_keys_all).length
      };
      if (!tables.length) throw new Error("Production table list is empty.");
      if (state.coverage.tables_without_columns.length) throw new Error(`Tables without column info: ${state.coverage.tables_without_columns.join(", ")}`);
      if (state.coverage.indexes_without_column_info.length) throw new Error(`Indexes without column info: ${state.coverage.indexes_without_column_info.join(", ")}`);
    });

    await phase("تطبیق نام مهاجرت‌های اعمال‌شده با فایل‌های مخزن", async () => {
      const normalize = (value) => String(value || "").replace(/\.sql$/i, "");
      const appliedRows = rowsOf(core.migrations);
      const applied = appliedRows.map((row) => normalize(row.name)).filter(Boolean);
      const repoFiles = fs.readdirSync(migrationsDir, { withFileTypes: true }).filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".sql")).map((e) => normalize(e.name));
      const duplicates = (values) => [...new Set(values.filter((v, i) => values.indexOf(v) !== i))].sort();
      const appliedSet = new Set(applied), repoSet = new Set(repoFiles);
      state.reconciliation = {
        generated_at_utc: new Date().toISOString(),
        applied_migration_rows: appliedRows.length,
        repository_sql_files: repoFiles.length,
        applied_names_missing_from_repository: [...appliedSet].filter((x) => !repoSet.has(x)).sort(),
        repository_files_not_recorded_as_applied: [...repoSet].filter((x) => !appliedSet.has(x)).sort(),
        duplicate_applied_names: duplicates(applied),
        duplicate_repository_names: duplicates(repoFiles),
        exact_name_match: appliedSet.size === repoSet.size && [...appliedSet].every((x) => repoSet.has(x)) && [...repoSet].every((x) => appliedSet.has(x))
      };
    });

    await phase("نوشتن خروجی کامل (JSON تجمیعی و فایل جداگانه‌ی هر جدول و ایندکس)", async () => {
      for (const [name] of CORE_QUERIES) write(`${name}.json`, [core[name]]);
      for (const [name] of DETAIL_QUERIES) write(`${name}.json`, [detail[name]]);
      const used = new Map();
      const unique = (prefix, name) => {
        let base = `${prefix}_${safeName(name)}`, n = 1;
        while (used.has(base)) base = `${prefix}_${safeName(name)}_${++n}`;
        used.set(base, true);
        return base;
      };
      const strip = (row, keys) => Object.fromEntries(Object.entries(row).filter(([k]) => !keys.includes(k)));
      for (const table of tables) {
        write(`${unique("table_info", table)}.json`, wrap(rowsOf(detail.columns_all).filter((r) => r.table_name === table).map((r) => strip(r, ["table_name"]))));
        write(`${unique("foreign_key_list", table)}.json`, wrap(rowsOf(detail.foreign_keys_all).filter((r) => r.table_name === table).map((r) => strip(r, ["table_name"]))));
        write(`${unique("index_list", table)}.json`, wrap(rowsOf(detail.indexes_all).filter((r) => r.table_name === table).map((r) => strip(r, ["table_name"]))));
      }
      const indexNames = [...new Set(rowsOf(detail.index_columns_all).map((r) => r.index_name))];
      for (const index of indexNames) write(`${unique("index_xinfo", index)}.json`, wrap(rowsOf(detail.index_columns_all).filter((r) => r.index_name === index).map((r) => strip(r, ["table_name", "index_name"]))));
      write("migration_reconciliation.json", state.reconciliation);
      fs.writeFileSync(path.join(outDir, "table_inventory_count.txt"), String(tables.length));
      fs.writeFileSync(path.join(outDir, "index_inventory_count.txt"), String(state.coverage.indexes));
    });

    const fkViolations = rowsOf(core.foreign_key_check);
    const fkRuntime = rowsOf(core.foreign_keys_runtime)[0];
    const schema = rowsOf(core.schema_objects);
    state.verdict = {
      tables: tables.length,
      indexes: state.coverage.indexes,
      views: schema.filter((r) => r.type === "view").length,
      triggers: rowsOf(core.all_triggers).length,
      foreign_key_rows: state.coverage.foreign_key_rows,
      foreign_key_check_violations: fkViolations.length,
      foreign_keys_runtime: fkRuntime ? Object.values(fkRuntime)[0] : null,
      migrations_applied: state.reconciliation.applied_migration_rows,
      migrations_in_repository: state.reconciliation.repository_sql_files,
      migrations_exact_name_match: state.reconciliation.exact_name_match
    };
    state.results = { core, detail };
    log(`verdict: ${JSON.stringify(state.verdict)}`);
    if (!state.reconciliation.exact_name_match) log(`::warning::migration name mismatch: ${JSON.stringify({ missing_from_repository: state.reconciliation.applied_names_missing_from_repository, not_recorded_as_applied: state.reconciliation.repository_files_not_recorded_as_applied })}`);
    if (state.verdict.foreign_key_check_violations) log(`::warning::PRAGMA foreign_key_check reported ${state.verdict.foreign_key_check_violations} violation(s).`);
  } catch (error) {
    if (!state.errors.some((e) => e.message === String(error?.message || error))) state.errors.push({ phase: "audit", message: String(error?.message || error) });
  } finally {
    state.finished_at_utc = new Date().toISOString();
    state.total_duration_ms = Date.now() - t0;
    state.ok = state.errors.length === 0;
    try {
      fs.mkdirSync(outDir, { recursive: true });
      write("timings.json", { total_duration_ms: state.total_duration_ms, phases: state.phases, requests: state.requests });
      write("errors.json", state.errors);
      write("audit_verdict.json", { ok: state.ok, ...state.verdict, coverage: state.coverage });
      if (state.results.core) write("audit_results.json", { generated_at_utc: state.finished_at_utc, verdict: state.verdict, reconciliation: state.reconciliation, ...state.results });
      fs.writeFileSync(path.join(outDir, "README.txt"), [
        "Fasl3 Production D1 schema audit (read-only)",
        "--------------------------------------------",
        "Manual-only workflow (workflow_dispatch). Only SELECT statements and read-only PRAGMA inspections are sent",
        "(enforced by assertReadOnly in scripts/finance-d1-schema-audit.mjs). No migration, Worker deploy, DDL, INSERT,",
        "UPDATE, DELETE, export or any other write operation is executed.",
        "Files: audit_results.json (everything), audit_verdict.json, timings.json, errors.json, migration_reconciliation.json,",
        "per-query JSON files (migrations, tables, schema_objects, all_triggers, foreign_key_check, ...) and one file per",
        "table (table_info_*, foreign_key_list_*, index_list_*) and per index (index_xinfo_*).",
        `Generated at (UTC): ${state.finished_at_utc}`, ""
      ].join("\n"));
    } catch (error) {
      state.errors.push({ phase: "write-output", message: String(error?.message || error) });
      state.ok = false;
    }
    const summaryFile = options.summaryFile ?? env.GITHUB_STEP_SUMMARY;
    if (summaryFile) { try { fs.appendFileSync(summaryFile, buildSummary(state, outDir)); } catch (error) { log(`::warning::could not write summary: ${error.message}`); } }
  }
  return state;
}

const fence = (value) => ["```json", value, "```"].join("\n");
const cell = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");

/** گزارش Markdown برای Actions Summary: زمان مراحل، خطاها، نتیجه و خروجی کامل. */
export function buildSummary(state, outDir = "finance-d1-schema-audit") {
  const lines = [
    "# گزارش ممیزی فقط‌خواندنی D1 فصل سوم", "",
    state.ok ? "**وضعیت: موفق ✅**" : "**وضعیت: ناموفق ❌**", "",
    "فقط دستورهای SELECT و PRAGMA خواندنی اجرا شده‌اند؛ هیچ تغییری در داده یا ساختار دیتابیس ایجاد نشده است.", "",
    `زمان کل اجرای ممیزی: **${((state.total_duration_ms || 0) / 1000).toFixed(1)} ثانیه** · تعداد درخواست به D1: **${state.requests.length}**`, "",
    "## زمان هر مرحله", "", "| مرحله | وضعیت | زمان (ms) |", "|---|---|---:|",
    ...state.phases.map((p) => `| ${cell(p.name)} | ${p.status === "ok" ? "✅" : "❌"} | ${p.duration_ms} |`), "",
    "| درخواست D1 | دستورها | تلاش | وضعیت | زمان کل (ms) | زمان SQL (ms) |", "|---|---:|---:|---|---:|---:|",
    ...state.requests.map((r) => `| ${cell(r.label)} | ${r.statements} | ${r.attempts} | ${r.status === "ok" ? "✅" : "❌ " + cell(r.error)} | ${r.duration_ms} | ${r.sql_duration_ms} |`), ""
  ];
  if (state.errors.length) lines.push("## خطاها", "", ...state.errors.map((e) => `- **${cell(e.phase)}**: ${cell(e.message)}`), "");
  const v = state.verdict || {};
  if (Object.keys(v).length) {
    const rec = state.reconciliation || {};
    lines.push("## نتیجه ممیزی", "", "| مورد | مقدار |", "|---|---|",
      `| جدول‌ها | ${v.tables} |`, `| ایندکس‌ها (همه‌ی ایندکس‌های جدول‌ها) | ${v.indexes} |`, `| Viewها | ${v.views} |`, `| Triggerها | ${v.triggers} |`,
      `| ردیف‌های کلید خارجی | ${v.foreign_key_rows} |`, `| PRAGMA foreign_keys | ${v.foreign_keys_runtime} |`,
      `| تخلف‌های PRAGMA foreign_key_check | **${v.foreign_key_check_violations}** |`,
      `| مهاجرت‌های اعمال‌شده / فایل‌های مخزن | ${v.migrations_applied} / ${v.migrations_in_repository} |`,
      `| تطبیق دقیق نام مهاجرت‌ها | ${v.migrations_exact_name_match ? "بله ✅" : "خیر ❌"} |`, "");
    if (!v.migrations_exact_name_match) lines.push("اختلاف مهاجرت‌ها:", "", fence(JSON.stringify({ missing_from_repository: rec.applied_names_missing_from_repository, not_recorded_as_applied: rec.repository_files_not_recorded_as_applied, duplicates: [rec.duplicate_applied_names, rec.duplicate_repository_names] }, null, 2)), "");
  }
  lines.push("## خروجی کامل", "", `خروجی کامل در Artifact با نام **fasl3-finance-d1-full-schema-audit** قابل دانلود است (${outDir}/audit_results.json شامل همه‌ی داده‌هاست). متن همان خروجی در ادامه آمده است.`, "");
  let total = lines.join("\n").length;
  const maxChars = 800000;
  const sections = [["migrations", state.results?.core?.migrations], ["tables", state.results?.core?.tables], ["schema_objects", state.results?.core?.schema_objects],
    ["foreign_keys_runtime", state.results?.core?.foreign_keys_runtime], ["foreign_key_check", state.results?.core?.foreign_key_check], ["all_triggers", state.results?.core?.all_triggers],
    ["columns_all", state.results?.detail?.columns_all], ["foreign_keys_all", state.results?.detail?.foreign_keys_all], ["indexes_all", state.results?.detail?.indexes_all], ["index_columns_all", state.results?.detail?.index_columns_all]];
  for (const [name, result] of sections) {
    if (!result) continue;
    const rows = Array.isArray(result.results) ? result.results : [];
    const body = fence(rows.length ? "[\n" + rows.map((r) => "  " + JSON.stringify(r)).join(",\n") + "\n]" : "[]");
    const section = `## ${name} (${rows.length} ردیف)\n\n${body}\n`;
    if (total + section.length > maxChars) { lines.push(`## ${name}`, "", "_ادامه خروجی به‌دلیل محدودیت حجم Summary فقط در Artifact موجود است._", ""); continue; }
    lines.push(section);
    total += section.length;
  }
  return lines.join("\n") + "\n";
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const state = await runAudit();
  process.exit(state.ok ? 0 : 1);
}
