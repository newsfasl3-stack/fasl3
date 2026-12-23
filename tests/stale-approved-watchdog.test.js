import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { auditCleanStaleApprovedAndWatchdog, classifyApprovedSubject, closeAwaitingApprovalItem } from "../src/workflow-watchdog.js";

const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0060_expire_stale_approved_subjects.sql", import.meta.url), "utf8");

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE story_ideas (id TEXT PRIMARY KEY, title TEXT, status TEXT, created_at TEXT, updated_at TEXT, summary TEXT, desk_id TEXT);
    CREATE TABLE radar_items (id TEXT PRIMARY KEY, story_idea_id TEXT, status TEXT, published_at TEXT, discovered_at TEXT, title TEXT, summary TEXT, ai_geography TEXT, ai_desk_code TEXT, source_id TEXT, item_url TEXT);
    CREATE TABLE articles (id TEXT PRIMARY KEY, story_idea_id TEXT, status TEXT, title TEXT, desk_id TEXT, created_at TEXT, updated_at TEXT, lead TEXT, kicker TEXT, slug TEXT, manual_draft INTEGER);
    CREATE TABLE editorial_review_queue (id TEXT PRIMARY KEY, radar_item_id TEXT, article_id TEXT, status TEXT, reason TEXT, updated_at TEXT, created_at TEXT, decision_at TEXT, decision_note TEXT, dept_editor_approved_by TEXT, dept_editor_approved_at TEXT, dept_editor_approval_note TEXT, classification TEXT, decision_by TEXT, chief_decision_by TEXT, chief_decision_at TEXT, site_manager_decision_by TEXT, site_manager_decision_at TEXT);
    CREATE TABLE desks (id TEXT PRIMARY KEY, code TEXT, title TEXT);
    CREATE TABLE radar_sources (id TEXT PRIMARY KEY, desk_id TEXT);
    CREATE TABLE publication_workflows (id TEXT PRIMARY KEY, story_idea_id TEXT, radar_item_id TEXT, article_id TEXT, status TEXT, current_step TEXT, input_json TEXT, updated_at TEXT, mode TEXT, progress INTEGER, created_at TEXT);
    CREATE TABLE audit_logs (id TEXT PRIMARY KEY, actor_user_id TEXT, action TEXT, entity_type TEXT, entity_id TEXT, details_json TEXT);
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
    }
  };
  return { db, env: { DB } };
}
const hoursAgo = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();
const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000).toISOString();

test("classification: published and active-fresh are never stale-cleaned", () => {
  const now = Date.now();
  assert.equal(classifyApprovedSubject({ published: 1, source_at: hoursAgo(100) }, now), "published");
  assert.equal(classifyApprovedSubject({ active_fresh: 1, source_at: hoursAgo(100) }, now), "active");
  assert.equal(classifyApprovedSubject({ source_at: hoursAgo(49) }, now), "stale");
  assert.equal(classifyApprovedSubject({ source_at: hoursAgo(2), waiting_status: "waiting_manager" }, now), "waiting");
  assert.equal(classifyApprovedSubject({ source_at: hoursAgo(2) }, now), "fresh");
});

test("stale approved subject leaves every queue with audit; fresh and published stay", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO story_ideas VALUES ('old','کهنه','approved','${hoursAgo(72)}','${hoursAgo(72)}',NULL,NULL);
    INSERT INTO radar_items VALUES ('r-old','old','promoted','${hoursAgo(72)}','${hoursAgo(72)}',NULL,NULL,NULL,NULL,NULL,NULL);
    INSERT INTO articles VALUES ('a-old','old','draft','کهنه',NULL,'${hoursAgo(72)}','${hoursAgo(72)}',NULL,NULL,NULL,0);
    INSERT INTO editorial_review_queue (id,radar_item_id,article_id,status,reason,updated_at,created_at) VALUES ('q-old','r-old','a-old','manager_review','x','${hoursAgo(70)}','${hoursAgo(70)}');
    INSERT INTO publication_workflows VALUES ('w-old','old','r-old','a-old','waiting_manager','بازبینی نهایی','{}','${hoursAgo(70)}','automatic',0,NULL);
    INSERT INTO story_ideas VALUES ('new','تازه','approved','${hoursAgo(2)}','${hoursAgo(2)}',NULL,NULL);
    INSERT INTO radar_items VALUES ('r-new','new','promoted','${hoursAgo(2)}','${hoursAgo(2)}',NULL,NULL,NULL,NULL,NULL,NULL);
    INSERT INTO story_ideas VALUES ('pub','منتشرشده','approved','${hoursAgo(100)}','${hoursAgo(100)}',NULL,NULL);
    INSERT INTO articles VALUES ('a-pub','pub','published','منتشرشده',NULL,'${hoursAgo(100)}','${hoursAgo(100)}',NULL,NULL,NULL,0);
    INSERT INTO story_ideas VALUES ('act','در تولید','approved','${hoursAgo(100)}','${minutesAgo(5)}',NULL,NULL);
    INSERT INTO publication_workflows VALUES ('w-act','act',NULL,NULL,'in_progress','تدوین خبر','{}','${minutesAgo(5)}','automatic',0,NULL);
  `);
  const result = await auditCleanStaleApprovedAndWatchdog(env);
  assert.equal(result.stale_cleaned, 1);
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='old'").get().status, "archived");
  assert.equal(db.prepare("SELECT status FROM radar_items WHERE id='r-old'").get().status, "dismissed");
  assert.equal(db.prepare("SELECT status FROM editorial_review_queue WHERE id='q-old'").get().status, "rejected");
  assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id='w-old'").get().status, "cancelled");
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='new'").get().status, "approved");
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='pub'").get().status, "approved");
  assert.equal(db.prepare("SELECT status FROM articles WHERE id='a-pub'").get().status, "published");
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='act'").get().status, "approved");
  const audits = db.prepare("SELECT action FROM audit_logs WHERE entity_id='old'").all();
  assert.deepEqual(audits.map((a) => a.action), ["stale_approved_subject_expired"]);
  db.close();
});

test("no silent waiting: approval wait is named, reasonless wait is flagged", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO publication_workflows VALUES ('w-wait',NULL,NULL,NULL,'waiting_manager','بازبینی نهایی','{}','${minutesAgo(90)}','automatic',0,NULL);
    INSERT INTO publication_workflows VALUES ('w-silent',NULL,NULL,NULL,'selected','انتخاب سوژه','{}','${minutesAgo(90)}','automatic',0,NULL);
    INSERT INTO publication_workflows VALUES ('w-gate',NULL,NULL,NULL,'blocked','راستی‌آزمایی ادعاها','{"stop_reason":"ادعای متناقض"}','${minutesAgo(90)}','automatic',0,NULL);
  `);
  const result = await auditCleanStaleApprovedAndWatchdog(env);
  assert.equal(result.waiting_named, 1);
  assert.equal(result.watchdog_flagged, 1);
  const wait = JSON.parse(db.prepare("SELECT input_json FROM publication_workflows WHERE id='w-wait'").get().input_json);
  assert.match(wait.waiting_for, /تأیید/);
  assert.ok(wait.waiting_since);
  const silent = JSON.parse(db.prepare("SELECT input_json FROM publication_workflows WHERE id='w-silent'").get().input_json);
  assert.equal(silent.stop_code, "WATCHDOG_NO_GATE_REASON");
  assert.match(silent.stop_reason, /اقدام بعدی/);
  const gate = JSON.parse(db.prepare("SELECT input_json FROM publication_workflows WHERE id='w-gate'").get().input_json);
  assert.equal(gate.stop_reason, "ادعای متناقض");
  db.close();
});

test("watchdog runs in both scheduled cycles and panel names the wait", () => {
  assert.match(main, /auditCleanStaleApprovedAndWatchdog/);
  assert.equal((main.match(/auditCleanStaleApprovedAndWatchdog\(env\)/g) || []).length, 2);
  assert.match(panel, /waiting_for/);
  assert.match(panel, /waiting_since/);
  assert.match(migration, /stale_approved_subject_expired/);
  assert.match(migration, /-48 hours/);
});

test("instant reject from awaiting list closes article, queue, workflow, story and radar", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO story_ideas VALUES ('s1','خبر منتظر','approved','${hoursAgo(5)}','${hoursAgo(5)}',NULL,NULL);
    INSERT INTO radar_items VALUES ('r1','s1','promoted','${hoursAgo(5)}','${hoursAgo(5)}',NULL,NULL,NULL,NULL,NULL,NULL);
    INSERT INTO articles VALUES ('a1','s1','approved','خبر منتظر',NULL,'${hoursAgo(5)}','${hoursAgo(5)}',NULL,NULL,NULL,0);
    INSERT INTO editorial_review_queue (id,radar_item_id,article_id,status,reason,updated_at,created_at) VALUES ('q1','r1','a1','manager_review','x','${hoursAgo(4)}','${hoursAgo(4)}');
    INSERT INTO publication_workflows VALUES ('w1','s1','r1','a1','waiting_manager','بازبینی نهایی','{}','${hoursAgo(4)}','automatic',0,NULL);
    INSERT INTO articles VALUES ('a2',NULL,'published','منتشرشده',NULL,'${hoursAgo(5)}','${hoursAgo(5)}',NULL,NULL,NULL,0);
  `);
  const result = await closeAwaitingApprovalItem(env, { articleId: "a1", queueId: "q1", workflowId: "w1", actorId: "u1", reason: "سوژه در فهرست منتظر تأیید انتشار رد شد." });
  assert.equal(result.ok, true);
  assert.equal(db.prepare("SELECT status FROM articles WHERE id='a1'").get().status, "archived");
  assert.equal(db.prepare("SELECT status FROM editorial_review_queue WHERE id='q1'").get().status, "rejected");
  assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id='w1'").get().status, "cancelled");
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='s1'").get().status, "rejected");
  assert.equal(db.prepare("SELECT status FROM radar_items WHERE id='r1'").get().status, "dismissed");
  const audit = db.prepare("SELECT action,actor_user_id FROM audit_logs WHERE entity_id='a1'").get();
  assert.equal(audit.action, "awaiting_approval_rejected");
  assert.equal(audit.actor_user_id, "u1");
  const published = await closeAwaitingApprovalItem(env, { articleId: "a2", actorId: "u1" });
  assert.equal(published.ok, false);
  assert.equal(published.status, 409);
  assert.match(published.error, /منتشر شده است/);
  assert.equal(db.prepare("SELECT status FROM articles WHERE id='a2'").get().status, "published");
  db.close();
});

test("stale awaiting-approval items expire even when story idea was never approved", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO story_ideas VALUES ('s-old','منتظر از ۱۷ آذر','reviewing','${hoursAgo(144)}','${hoursAgo(144)}',NULL,NULL);
    INSERT INTO radar_items VALUES ('r-old2','s-old','promoted','${hoursAgo(144)}','${hoursAgo(144)}',NULL,NULL,NULL,NULL,NULL,NULL);
    INSERT INTO articles VALUES ('a-wait','s-old','approved','منتظر از ۱۷ آذر',NULL,'${hoursAgo(144)}','${hoursAgo(144)}',NULL,NULL,NULL,0);
    INSERT INTO editorial_review_queue (id,radar_item_id,article_id,status,reason,updated_at,created_at) VALUES ('q-wait','r-old2','a-wait','manager_review','x','${hoursAgo(144)}','${hoursAgo(144)}');
    INSERT INTO publication_workflows VALUES ('w-wait2','s-old','r-old2','a-wait','waiting_manager','بازبینی نهایی','{"waiting_since":"${hoursAgo(144)}"}','${hoursAgo(144)}','automatic',0,NULL);
    INSERT INTO articles VALUES ('a-fresh',NULL,'approved','تازه',NULL,'${hoursAgo(2)}','${hoursAgo(2)}',NULL,NULL,NULL,0);
    INSERT INTO articles VALUES ('a-edit',NULL,'approved','در ویرایش فعال',NULL,'${hoursAgo(100)}','${minutesAgo(5)}',NULL,NULL,NULL,0);
    INSERT INTO articles VALUES ('a-pub2',NULL,'published','منتشرشده کهنه',NULL,'${hoursAgo(200)}','${hoursAgo(200)}',NULL,NULL,NULL,0);
    INSERT INTO radar_items VALUES ('r-qonly',NULL,'promoted','${hoursAgo(100)}','${hoursAgo(100)}',NULL,NULL,NULL,NULL,NULL,NULL);
    INSERT INTO editorial_review_queue (id,radar_item_id,article_id,status,reason,updated_at,created_at) VALUES ('q-only','r-qonly',NULL,'manager_review','x','${hoursAgo(100)}','${hoursAgo(100)}');
    INSERT INTO publication_workflows VALUES ('w-only',NULL,NULL,NULL,'waiting_user','بازبینی نهایی','{"waiting_since":"${hoursAgo(100)}"}','${hoursAgo(100)}','automatic',0,NULL);
  `);
  const result = await auditCleanStaleApprovedAndWatchdog(env);
  assert.equal(result.awaiting_expired, 3);
  assert.equal(db.prepare("SELECT status FROM articles WHERE id='a-wait'").get().status, "archived");
  assert.equal(db.prepare("SELECT status FROM editorial_review_queue WHERE id='q-wait'").get().status, "rejected");
  assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id='w-wait2'").get().status, "cancelled");
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='s-old'").get().status, "archived");
  assert.equal(db.prepare("SELECT status FROM articles WHERE id='a-fresh'").get().status, "approved");
  assert.equal(db.prepare("SELECT status FROM articles WHERE id='a-edit'").get().status, "approved");
  assert.equal(db.prepare("SELECT status FROM articles WHERE id='a-pub2'").get().status, "published");
  assert.equal(db.prepare("SELECT status FROM editorial_review_queue WHERE id='q-only'").get().status, "rejected");
  assert.equal(db.prepare("SELECT status FROM publication_workflows WHERE id='w-only'").get().status, "cancelled");
  const audits = db.prepare("SELECT action FROM audit_logs WHERE action='awaiting_approval_expired'").all();
  assert.equal(audits.length, 3);
  db.close();
});

test("watchdog never auto-releases old sensitive items and preserves manager approval", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO desks VALUES ('desk-society','society','حقوق و جامعه');
    INSERT INTO story_ideas VALUES ('s-voucher','لقمانی: مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود','approved','${hoursAgo(2)}','${hoursAgo(2)}','مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود.','desk-society');
    INSERT INTO radar_items VALUES ('r-voucher','s-voucher','promoted','${hoursAgo(2)}','${hoursAgo(2)}','لقمانی: مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود','مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود.','domestic','society',NULL,NULL);
    INSERT INTO articles VALUES ('a-voucher','s-voucher','editing','لقمانی: مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود','desk-society','${hoursAgo(2)}','${hoursAgo(2)}','مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود.',NULL,NULL,0);
    INSERT INTO editorial_review_queue (id,radar_item_id,article_id,classification,status,reason,site_manager_decision_by,site_manager_decision_at,updated_at,created_at)
      VALUES ('q-voucher','r-voucher','a-voucher','manager_review','manager_review','گروه اخبار حساس','shahram','${hoursAgo(1)}','${hoursAgo(1)}','${hoursAgo(2)}');
    INSERT INTO publication_workflows VALUES ('w-voucher','s-voucher','r-voucher','a-voucher','waiting_manager','بازبینی نهایی','{"waiting_for":"تأیید دوگانه سردبیر و مدیر سایت","waiting_since":"${hoursAgo(1)}"}','${hoursAgo(1)}','automatic',0,NULL);
    INSERT INTO radar_items VALUES ('r-protest',NULL,'promoted','${hoursAgo(2)}','${hoursAgo(2)}','تجمع اعتراضی بازنشستگان مقابل مجلس','تجمع اعتراضی برگزار شد.','domestic','society',NULL,NULL);
    INSERT INTO editorial_review_queue (id,radar_item_id,classification,status,reason,updated_at,created_at)
      VALUES ('q-protest','r-protest','manager_review','manager_review','گروه اخبار حساس','${hoursAgo(1)}','${hoursAgo(2)}');
  `);
  const result = await auditCleanStaleApprovedAndWatchdog(env);
  // آزادسازی خودکار حساس قدیمی دورزدن تأیید نهایی مدیر ارشد است؛
  // watchdog هیچ‌کدام را آزاد نمی‌کند، حتی مثبت کاذب کالابرگ را.
  assert.equal(result.sensitive_released, 0);
  const queue = db.prepare("SELECT classification,status,dept_editor_approved_by,site_manager_decision_by,chief_decision_by FROM editorial_review_queue WHERE id='q-voucher'").get();
  assert.deepEqual({ ...queue }, {
    classification: "manager_review",
    status: "manager_review",
    dept_editor_approved_by: null,
    site_manager_decision_by: "shahram",
    chief_decision_by: null
  });
  const workflow = db.prepare("SELECT status,input_json FROM publication_workflows WHERE id='w-voucher'").get();
  assert.equal(workflow.status, "waiting_manager");
  assert.equal(db.prepare("SELECT classification FROM editorial_review_queue WHERE id='q-protest'").get().classification, "manager_review");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action='sensitive_false_positive_released'").get().n, 0);
  db.close();
});
