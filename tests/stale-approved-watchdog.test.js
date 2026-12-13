import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { auditCleanStaleApprovedAndWatchdog, classifyApprovedSubject } from "../src/workflow-watchdog.js";

const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0060_expire_stale_approved_subjects.sql", import.meta.url), "utf8");

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE story_ideas (id TEXT PRIMARY KEY, title TEXT, status TEXT, created_at TEXT, updated_at TEXT);
    CREATE TABLE radar_items (id TEXT PRIMARY KEY, story_idea_id TEXT, status TEXT, published_at TEXT, discovered_at TEXT);
    CREATE TABLE articles (id TEXT PRIMARY KEY, story_idea_id TEXT, status TEXT);
    CREATE TABLE editorial_review_queue (id TEXT PRIMARY KEY, radar_item_id TEXT, article_id TEXT, status TEXT, reason TEXT, updated_at TEXT);
    CREATE TABLE publication_workflows (id TEXT PRIMARY KEY, story_idea_id TEXT, radar_item_id TEXT, article_id TEXT, status TEXT, current_step TEXT, input_json TEXT, updated_at TEXT);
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
    INSERT INTO story_ideas VALUES ('old','کهنه','approved','${hoursAgo(72)}','${hoursAgo(72)}');
    INSERT INTO radar_items VALUES ('r-old','old','promoted','${hoursAgo(72)}','${hoursAgo(72)}');
    INSERT INTO articles VALUES ('a-old','old','draft');
    INSERT INTO editorial_review_queue VALUES ('q-old','r-old','a-old','manager_review','x','${hoursAgo(70)}');
    INSERT INTO publication_workflows VALUES ('w-old','old','r-old','a-old','waiting_manager','بازبینی نهایی','{}','${hoursAgo(70)}');
    INSERT INTO story_ideas VALUES ('new','تازه','approved','${hoursAgo(2)}','${hoursAgo(2)}');
    INSERT INTO radar_items VALUES ('r-new','new','promoted','${hoursAgo(2)}','${hoursAgo(2)}');
    INSERT INTO story_ideas VALUES ('pub','منتشرشده','approved','${hoursAgo(100)}','${hoursAgo(100)}');
    INSERT INTO articles VALUES ('a-pub','pub','published');
    INSERT INTO story_ideas VALUES ('act','در تولید','approved','${hoursAgo(100)}','${minutesAgo(5)}');
    INSERT INTO publication_workflows VALUES ('w-act','act',NULL,NULL,'in_progress','تدوین خبر','{}','${minutesAgo(5)}');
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
    INSERT INTO publication_workflows VALUES ('w-wait',NULL,NULL,NULL,'waiting_manager','بازبینی نهایی','{}','${minutesAgo(90)}');
    INSERT INTO publication_workflows VALUES ('w-silent',NULL,NULL,NULL,'selected','انتخاب سوژه','{}','${minutesAgo(90)}');
    INSERT INTO publication_workflows VALUES ('w-gate',NULL,NULL,NULL,'blocked','راستی‌آزمایی ادعاها','{"stop_reason":"ادعای متناقض"}','${minutesAgo(90)}');
  `);
  const result = await auditCleanStaleApprovedAndWatchdog(env);
  assert.equal(result.waiting_named, 1);
  assert.equal(result.watchdog_flagged, 1);
  const wait = JSON.parse(db.prepare("SELECT input_json FROM publication_workflows WHERE id='w-wait'").get().input_json);
  assert.match(wait.waiting_for, /تأیید دوگانه/);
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
