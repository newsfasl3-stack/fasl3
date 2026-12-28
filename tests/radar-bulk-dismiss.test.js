import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { bulkDismissRadarItems } from "../src/radar.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE radar_sources (id TEXT PRIMARY KEY, title TEXT, desk_id TEXT);
    CREATE TABLE story_ideas (id TEXT PRIMARY KEY, title TEXT, status TEXT DEFAULT 'new', created_by TEXT, updated_at TEXT);
    CREATE TABLE articles (id TEXT PRIMARY KEY, story_idea_id TEXT, status TEXT);
    CREATE TABLE publication_workflows (id TEXT PRIMARY KEY, radar_item_id TEXT, story_idea_id TEXT, mode TEXT, status TEXT);
    CREATE TABLE assignments (id TEXT PRIMARY KEY, story_idea_id TEXT, status TEXT);
    CREATE TABLE editorial_review_queue (id TEXT PRIMARY KEY, radar_item_id TEXT, article_id TEXT, status TEXT, decision_by TEXT, chief_decision_by TEXT, site_manager_decision_by TEXT, dept_editor_approved_by TEXT, updated_at TEXT);
    CREATE TABLE audit_logs (id TEXT PRIMARY KEY, actor_user_id TEXT, action TEXT, entity_type TEXT, entity_id TEXT, details_json TEXT);
    CREATE TABLE radar_items (id TEXT PRIMARY KEY, source_id TEXT, title TEXT, status TEXT DEFAULT 'new', story_idea_id TEXT, ai_desk_code TEXT, ai_score INTEGER, ai_scored_at TEXT);
    INSERT INTO radar_sources VALUES ('src1','منبع','desk-rights');
    INSERT INTO story_ideas (id,title,status,created_by) VALUES ('si1','الف','new',NULL),('si2','ب','new','human1'),('si3','ج','reviewing',NULL);
    INSERT INTO radar_items (id,source_id,title,status,story_idea_id,ai_desk_code) VALUES
      ('r1','src1','سوژه یک','new','si1','citizenship'),
      ('r2','src1','سوژه دستی','new','si2','citizenship'),
      ('r3','src1','سوژه دارای مقاله','promoted','si3','citizenship'),
      ('r4','src1','سوژه خام','new',NULL,'citizenship');
    INSERT INTO articles VALUES ('a1','si3','published');
    INSERT INTO editorial_review_queue (id,radar_item_id,status) VALUES ('q1','r1','manager_review'),('q4','r4','awaiting_fact_check');
  `);
  const DB = { prepare(sql) { return { _v: [], bind(...v) { this._v = v; return this; },
    async all() { return { results: db.prepare(sql).all(...this._v) }; },
    async first() { return db.prepare(sql).get(...this._v) || null; },
    async run() { const i = db.prepare(sql).run(...this._v); return { meta: { changes: Number(i.changes) } }; } }; } };
  return { db, env: { DB } };
}

test("bulk dismiss removes selected, preserves manual and article subjects, audits", async () => {
  const { db, env } = makeDb();
  const admin = { id: "admin1", roles: ["admin"], departmentDeskIds: [], departmentDeskCodes: [] };
  const out = await bulkDismissRadarItems(env, admin, ["r1", "r2", "r3", "r4", "missing"]);
  assert.equal(out.dismissed, 2);
  assert.equal(out.skipped_count, 3);
  assert.equal(db.prepare("SELECT status FROM radar_items WHERE id='r1'").get().status, "dismissed");
  assert.equal(db.prepare("SELECT status FROM radar_items WHERE id='r4'").get().status, "dismissed");
  assert.equal(db.prepare("SELECT status FROM radar_items WHERE id='r2'").get().status, "new");
  assert.equal(db.prepare("SELECT status FROM radar_items WHERE id='r3'").get().status, "promoted");
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='si1'").get().status, "rejected");
  assert.equal(db.prepare("SELECT status FROM editorial_review_queue WHERE id='q1'").get().status, "rejected");
  assert.equal(db.prepare("SELECT COUNT(*) c FROM audit_logs WHERE action='radar_items_bulk_dismissed'").get().c, 1);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM audit_logs WHERE action='radar_item_dismissed'").get().c, 2);
});

test("bulk dismiss blocks unauthorised role server-side", async () => {
  const { db, env } = makeDb();
  const outsider = { id: "x1", roles: ["finance_manager"], departmentDeskIds: [], departmentDeskCodes: [] };
  const out = await bulkDismissRadarItems(env, outsider, ["r1", "r4"]);
  assert.equal(out.dismissed, 0);
  assert.equal(out.skipped_count, 2);
  assert.equal(db.prepare("SELECT status FROM radar_items WHERE id='r1'").get().status, "new");
});

test("panel shows bulk delete beside compile with count confirmation and card reject", () => {
  assert.ok(panel.includes("حذف گروهی سوژه‌های انتخاب‌شده"));
  assert.ok(panel.includes("/api/radar/items/bulk-dismiss"));
  assert.match(panel, /confirm\(fa\(ids\.length\)/);
  assert.ok(panel.includes("cardReject"));
  assert.ok(radar.includes('path==="/api/radar/items/bulk-dismiss"'));
});

test("unscored item shows pending, not zero importance", () => {
  assert.match(panel, /item\.ai_scored_at===null\|\|item\.ai_scored_at===undefined\|\|item\.ai_score===null/);
  assert.ok(radar.includes('item.trend_label=!scored?"در انتظار ارزیابی"'));
});
