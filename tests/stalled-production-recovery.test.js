import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { isStaleWorkflow, recoverStaleAutomaticWorkflows } from "../src/drafts.js";
import { ACTIVE_RADAR_ELIGIBLE_WHERE } from "../src/radar.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const workflows = readFileSync(new URL("../src/publication-workflows.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE publication_workflows (
      id TEXT PRIMARY KEY, mode TEXT, status TEXT, current_step TEXT, progress INTEGER,
      steps_json TEXT, input_json TEXT, radar_item_id TEXT, article_id TEXT,
      created_at TEXT, updated_at TEXT
    );
    CREATE TABLE articles (id TEXT PRIMARY KEY, story_idea_id TEXT, status TEXT, body TEXT, image_url TEXT, title TEXT, lead TEXT, desk_id TEXT, updated_at TEXT, slug TEXT, seo_title TEXT, meta_description TEXT, image_alt TEXT, image_credit TEXT, image_license TEXT, image_source_url TEXT, image_manual INTEGER DEFAULT 0);
    CREATE TABLE article_versions (id TEXT PRIMARY KEY, article_id TEXT, version_number INTEGER, snapshot_json TEXT, changed_by TEXT, change_note TEXT);
    CREATE TABLE article_images (storage_key TEXT, article_id TEXT, mime_type TEXT, image_data BLOB, byte_size INTEGER, created_at TEXT, created_by TEXT);
    CREATE TABLE article_image_chunks (storage_key TEXT, chunk_index INTEGER, image_data BLOB, PRIMARY KEY (storage_key, chunk_index));
    CREATE TABLE radar_execution_locks (lock_key TEXT PRIMARY KEY, owner_token TEXT, acquired_at TEXT, expires_at TEXT);
    CREATE TABLE radar_sources (id TEXT PRIMARY KEY, desk_id TEXT, title TEXT, is_active INTEGER DEFAULT 1);
    CREATE TABLE story_ideas (id TEXT PRIMARY KEY, status TEXT);
    CREATE TABLE editorial_review_queue (
      id TEXT PRIMARY KEY, radar_item_id TEXT, article_id TEXT, classification TEXT, status TEXT,
      decision_by TEXT, chief_decision_by TEXT, site_manager_decision_by TEXT,
      reason TEXT, updated_at TEXT
    );
    CREATE TABLE article_claims (id TEXT PRIMARY KEY, article_id TEXT, claim_text TEXT, status TEXT, checked_at TEXT);
    CREATE TABLE audit_logs (id TEXT PRIMARY KEY, actor_user_id TEXT, action TEXT, entity_type TEXT, entity_id TEXT, details_json TEXT, created_at TEXT);
    CREATE TABLE article_sources (article_id TEXT, source_id TEXT);
    CREATE TABLE sources (id TEXT PRIMARY KEY, title TEXT, url TEXT, source_type TEXT);
    CREATE TABLE desks (id TEXT PRIMARY KEY, title TEXT, code TEXT);
    CREATE TABLE radar_items (
      id TEXT PRIMARY KEY, source_id TEXT, status TEXT, story_idea_id TEXT,
      published_at TEXT, discovered_at TEXT, ai_score INTEGER, summary TEXT, item_url TEXT, ai_geography TEXT,
      ai_desk_code TEXT, translated_at TEXT, title TEXT, ai_model TEXT
    );
  `);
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
    },
    async batch(statements) {
      const out = [];
      for (const stmt of statements) out.push(await stmt.run());
      return out;
    }
  };
  return { db, env: { DB } };
}

const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000).toISOString();
const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

test("stale threshold matches the panel warning at two minutes", () => {
  const now = Date.parse("2026-12-13T19:54:00.000Z");
  assert.equal(isStaleWorkflow("2026-12-13T19:53:00.000Z", now), false);
  assert.equal(isStaleWorkflow("2026-12-13T19:52:00.000Z", now), true);
  assert.equal(isStaleWorkflow("", now), false);
});

test("stale image-stage workflow completes the image chain in the same recovery run", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  // جست‌وجوی کامنز در دسترس نیست و تولید هوش مصنوعی هم نیست؛ زنجیره باید
  // در همان اجرا به تصویر عمومی برسد، نه پارک image_blocked تا چرخه بعد.
  globalThis.fetch = async () => { throw new Error("network down"); };
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO articles (id,story_idea_id,status,body,image_url,title,lead) VALUES ('a1','idea1','draft','متن خبر',NULL,'تأخیر پروازها','مسافران در فرودگاه سرگردان شدند');
    INSERT INTO publication_workflows VALUES (
      'w1','automatic','in_progress','کنترل تصویر',43,'[]','{}','r1','a1',
      '${minutesAgo(30)}','${minutesAgo(12)}'
    );
  `);
  const result = await recoverStaleAutomaticWorkflows(env, { limit: 4 });
  assert.deepEqual(result, { checked: 1, recovered: 1, skipped: 0, failed: 0, errors: 0 });
  const row = db.prepare("SELECT status,current_step,input_json FROM publication_workflows WHERE id='w1'").get();
  assert.equal(row.status, "in_progress");
  assert.equal(row.current_step, "راستی‌آزمایی ادعاها");
  assert.equal(JSON.parse(row.input_json).stall_recovery_attempts, 1);
  const article = db.prepare("SELECT status,image_url FROM articles WHERE id='a1'").get();
  assert.equal(article.status, "editing");
  assert.match(article.image_url, /og-image\.jpg/);
  db.close();
});

test("live draft lock is never broken by recovery", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO publication_workflows VALUES (
      'w1','automatic','in_progress','بررسی منابع مکمل',14,'[]','{}','r1',NULL,
      '${minutesAgo(30)}','${minutesAgo(12)}'
    );
    INSERT INTO radar_execution_locks VALUES ('draft:r1','owner','${minutesAgo(1)}','${minutesAgo(-2)}');
  `);
  const result = await recoverStaleAutomaticWorkflows(env, { limit: 4 });
  assert.deepEqual(result, { checked: 1, recovered: 0, skipped: 1, failed: 0, errors: 0 });
  assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id='w1'").get().status, "in_progress");
  db.close();
});

test("bounded recovery eventually fails with a clear next action", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO publication_workflows VALUES (
      'w1','automatic','in_progress','بررسی منابع مکمل',14,
      '[{"key":"1","label":"انتخاب سوژه","status":"completed"},{"key":"2","label":"بررسی منابع مکمل","status":"in_progress"}]',
      '{"stall_recovery_attempts":3}','r1',NULL,
      '${minutesAgo(60)}','${minutesAgo(20)}'
    );
  `);
  const result = await recoverStaleAutomaticWorkflows(env, { limit: 4 });
  assert.equal(result.failed, 1);
  const row = db.prepare("SELECT status,input_json FROM publication_workflows WHERE id='w1'").get();
  assert.equal(row.status, "failed");
  assert.match(JSON.parse(row.input_json).stop_reason, /ادامه پردازش|بازتولید خبر/);
  db.close();
});

test("triaged promoted subjects remain in the bank until selected or in production", () => {
  const { db } = makeDb();
  db.exec(`
    INSERT INTO radar_sources (id,desk_id) VALUES ('src1','desk-rights');
    INSERT INTO story_ideas VALUES ('idea-selectable','new'),('idea-producing','new'),('idea-published','published');
    INSERT INTO publication_workflows (id,mode,status,radar_item_id,updated_at)
      VALUES ('w-producing','automatic','in_progress','promoted-producing','${minutesAgo(1)}');
  `);
  const insert = db.prepare(`
    INSERT INTO radar_items (id,source_id,status,story_idea_id,published_at,discovered_at,ai_score,ai_desk_code,translated_at,ai_model) VALUES (?,?,?,?,?,?,?,?,?,'test:radar-v3')
  `);
  insert.run("new-fresh", "src1", "new", null, hoursAgo(1), hoursAgo(1), 82, "citizenship", hoursAgo(1));
  insert.run("promoted-selectable", "src1", "promoted", "idea-selectable", hoursAgo(2), hoursAgo(2), 84, "citizenship", hoursAgo(2));
  insert.run("promoted-producing", "src1", "promoted", "idea-producing", hoursAgo(2), hoursAgo(2), 84, "citizenship", hoursAgo(2));
  insert.run("promoted-published", "src1", "promoted", "idea-published", hoursAgo(2), hoursAgo(2), 84, "citizenship", hoursAgo(2));
  insert.run("promoted-old", "src1", "promoted", "idea-selectable", hoursAgo(72), hoursAgo(72), 84, "citizenship", hoursAgo(72));
  const ids = db.prepare(
    "SELECT i.id FROM radar_items i JOIN radar_sources s ON s.id=i.source_id WHERE " +
    ACTIVE_RADAR_ELIGIBLE_WHERE + " ORDER BY i.id"
  ).all().map((row) => row.id);
  assert.deepEqual(ids, ["new-fresh", "promoted-selectable"]);
  db.close();
});

test("recovery resumes at verification and only verified claims reach final review", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO articles (id,story_idea_id,status,body,image_url,title,lead)
      VALUES ('a1','idea1','draft','متن خبر','https://example.com/a.jpg','تیتر','لید');
    INSERT INTO editorial_review_queue (id,radar_item_id,article_id,classification,status,updated_at)
      VALUES ('q1','r1','a1','standard','awaiting_fact_check','${minutesAgo(20)}');
    INSERT INTO article_claims VALUES ('c1','a1','ادعا','verified','${minutesAgo(15)}');
    INSERT INTO publication_workflows VALUES (
      'w1','automatic','in_progress','راستی‌آزمایی ادعاها',57,'[]','{}','r1','a1',
      '${minutesAgo(30)}','${minutesAgo(12)}'
    );
  `);
  const result = await recoverStaleAutomaticWorkflows(env, { limit: 1 });
  assert.equal(result.recovered, 1);
  const row = db.prepare("SELECT status,current_step,steps_json FROM publication_workflows WHERE id='w1'").get();
  assert.equal(row.status, "waiting_user");
  assert.equal(row.current_step, "بازبینی نهایی");
  assert.deepEqual(JSON.parse(row.steps_json).map((x) => x.status), [
    "completed", "completed", "completed", "completed", "completed", "waiting_user", "pending"
  ]);
  db.close();
});

test("contradicted claims stop at verification and are never presented as ready", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO articles (id,story_idea_id,status,body,image_url,title,lead)
      VALUES ('a1','idea1','editing','متن خبر','https://example.com/a.jpg','تیتر','لید');
    INSERT INTO editorial_review_queue (id,radar_item_id,article_id,classification,status,updated_at)
      VALUES ('q1','r1','a1','standard','awaiting_fact_check','${minutesAgo(20)}');
    INSERT INTO article_claims VALUES ('c1','a1','ادعا','false','${minutesAgo(15)}');
    INSERT INTO publication_workflows VALUES (
      'w1','automatic','in_progress','راستی‌آزمایی ادعاها',57,'[]','{}','r1','a1',
      '${minutesAgo(30)}','${minutesAgo(12)}'
    );
  `);
  await recoverStaleAutomaticWorkflows(env, { limit: 1 });
  const row = db.prepare("SELECT status,current_step,input_json FROM publication_workflows WHERE id='w1'").get();
  assert.equal(row.status, "blocked");
  assert.equal(row.current_step, "راستی‌آزمایی ادعاها");
  assert.equal(JSON.parse(row.input_json).stop_code, "FACT_CHECK_CONTRADICTED");
  db.close();
});

test("waiting for evidence is not exhausted as a stalled process", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO radar_sources (id,desk_id,title,is_active) VALUES ('src1','desk-rights','منبع',1);
    INSERT INTO radar_items (id,source_id,status,story_idea_id,title,summary,item_url,ai_geography)
      VALUES ('r1','src1','promoted','idea1','تیتر','شرح','https://example.com/news','domestic');
    INSERT INTO articles (id,story_idea_id,status,body,image_url,title,lead)
      VALUES ('a1','idea1','editing','متن خبر','https://example.com/a.jpg','تیتر','لید');
    INSERT INTO editorial_review_queue (id,radar_item_id,article_id,classification,status,updated_at)
      VALUES ('q1','r1','a1','standard','awaiting_fact_check','${minutesAgo(20)}');
    INSERT INTO article_claims VALUES ('c1','a1','ادعا','unverifiable','${minutesAgo(10)}');
    INSERT INTO publication_workflows VALUES (
      'w1','automatic','in_progress','راستی‌آزمایی ادعاها',57,'[]',
      '{"stall_recovery_attempts":3,"stop_code":"FACT_CHECK_PENDING"}','r1','a1',
      '${minutesAgo(60)}','${minutesAgo(20)}'
    );
  `);
  const result = await recoverStaleAutomaticWorkflows(env, { limit: 1 });
  assert.equal(result.failed, 0);
  const row = db.prepare("SELECT status,current_step,input_json FROM publication_workflows WHERE id='w1'").get();
  assert.equal(row.status, "in_progress");
  assert.equal(row.current_step, "راستی‌آزمایی ادعاها");
  assert.equal(JSON.parse(row.input_json).stop_code, "FACT_CHECK_PENDING");
  assert.equal(JSON.parse(row.input_json).stall_recovery_attempts, 0);
  db.close();
});

test("heartbeat, minute recovery and panel continue action are wired", () => {
  assert.ok(drafts.includes("startWorkflowHeartbeat"));
  assert.ok(drafts.includes("WORKFLOW_HEARTBEAT_MS = 20 * 1000"));
  assert.ok(drafts.includes("DRAFT_LOCK_LEASE_MS = 90 * 1000"));
  assert.ok(drafts.includes("recoverStaleAutomaticWorkflows"));
  assert.ok(drafts.includes('body.action==="resume_stalled"'));
  assert.ok(main.includes("recoverStaleAutomaticWorkflows(env, { limit: 4 })"));
  assert.ok(panel.includes('"ادامه پردازش"'));
  assert.ok(panel.includes('action:"resume_stalled"'));
  assert.ok(!panel.includes("صفحه را بازخوانی کنید و علت توقف را در وضعیت گردش ببینید"));
  assert.ok(!workflows.includes("STALE_TIMEOUT"), "listing workflows must not fail stale runs instead of recovering them");
  assert.ok(!panel.includes("active=1&status=new"), "bank must not exclude triaged promoted subjects");
  assert.ok(radar.includes("promoted_in_production"));
});
