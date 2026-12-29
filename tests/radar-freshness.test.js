import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import {
  scoreRadarItems,
  translatePendingInternationalItems,
  reconcilePublishedRadarSubjects
} from "../src/radar.js";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const selection = readFileSync(new URL("../src/subject-selection.js", import.meta.url), "utf8");
const migration0059 = readFileSync(
  new URL("../migrations/0059_link_published_compulsory_education_subject.sql", import.meta.url),
  "utf8"
);

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE radar_sources (id TEXT PRIMARY KEY, title TEXT, feed_url TEXT, desk_id TEXT, is_active INTEGER DEFAULT 1, last_checked_at TEXT, last_error TEXT, created_at TEXT, updated_at TEXT, daily_limit INTEGER);
    CREATE TABLE desks (id TEXT PRIMARY KEY, code TEXT, title TEXT, is_active INTEGER DEFAULT 1);
    CREATE TABLE story_ideas (id TEXT PRIMARY KEY, title TEXT, summary TEXT, desk_id TEXT, status TEXT DEFAULT 'new', priority INTEGER DEFAULT 3, source_url TEXT, created_by TEXT, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
    CREATE TABLE articles (id TEXT PRIMARY KEY, desk_id TEXT, story_idea_id TEXT, title TEXT, slug TEXT, lead TEXT, body TEXT DEFAULT '', status TEXT DEFAULT 'draft', published_at TEXT, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
    CREATE TABLE sources (id TEXT PRIMARY KEY, title TEXT, source_type TEXT, url TEXT, reliability_note TEXT);
    CREATE TABLE article_sources (article_id TEXT, source_id TEXT, note TEXT, PRIMARY KEY (article_id, source_id));
    CREATE TABLE editorial_review_queue (id TEXT PRIMARY KEY, radar_item_id TEXT UNIQUE, article_id TEXT, classification TEXT, status TEXT, reason TEXT, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
    CREATE TABLE publication_workflows (id TEXT PRIMARY KEY, radar_item_id TEXT, story_idea_id TEXT, mode TEXT, status TEXT);
    CREATE TABLE radar_items (
      id TEXT PRIMARY KEY, source_id TEXT, title TEXT, summary TEXT, item_url TEXT UNIQUE,
      published_at TEXT, status TEXT DEFAULT 'new', story_idea_id TEXT,
      discovered_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      ai_score INTEGER, ai_summary TEXT, ai_reason TEXT, ai_model TEXT, ai_scored_at TEXT,
      ai_desk_code TEXT, ai_geography TEXT, original_title TEXT, original_summary TEXT,
      source_language TEXT, translated_at TEXT
    );
    CREATE TABLE audit_logs (id TEXT PRIMARY KEY, actor_user_id TEXT, action TEXT, entity_type TEXT, entity_id TEXT, details_json TEXT, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
    CREATE TABLE ai_provider_alerts (id TEXT PRIMARY KEY, provider TEXT, task TEXT, kind TEXT, message TEXT, fallback_state TEXT, occurrences INTEGER DEFAULT 1, first_seen_at TEXT, last_seen_at TEXT, email_sent_at TEXT, resolved_at TEXT);
    CREATE TABLE ai_provider_settings (id INTEGER PRIMARY KEY, gemini_enabled INTEGER DEFAULT 1, claude_enabled INTEGER DEFAULT 1);
    INSERT INTO desks VALUES ('desk-rights','rights','حقوق شهروندی',1);
    INSERT INTO radar_sources (id,title,feed_url,desk_id) VALUES ('src1','منبع','https://example.ir/feed','desk-rights');
  `);
  // Minimal D1-shaped adapter over node:sqlite.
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
  return { db, env: { DB, GEMINI_API_KEY: "test-key", FABLEAI_API_KEY: "test-key", GEMINI_MODEL: "gemini-3.5-flash-lite" } };
}

const hoursAgo = (h) => new Date(Date.now() - h * 3600e3).toISOString();

function insertItem(db, id, publishedHoursAgo, extra = {}) {
  const title = extra.title || ("سوژه " + id);
  db.prepare(
    `INSERT INTO radar_items (id,source_id,title,summary,item_url,published_at,discovered_at,translated_at,source_language)
     VALUES (?,?,?,?,?,?,?,?,?)`
  ).run(
    id, "src1", title, "خلاصه فارسی", "https://example.ir/" + id,
    hoursAgo(publishedHoursAgo), hoursAgo(publishedHoursAgo),
    extra.translated === false ? null : hoursAgo(publishedHoursAgo), "fa"
  );
}

function stubGeminiScoring(calls) {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    const userText = body.contents[0].parts[0].text;
    const payload = JSON.parse(userText.slice(userText.indexOf("[")));
    calls.push(payload.map((x) => x.title));
    const items = payload.map((x) => ({
      id: x.id, score: 82, summary: "خلاصه", reason: "اثر عمومی",
      desk_code: "citizenship", geography: "domestic"
    }));
    return {
      ok: true,
      async json() {
        return { content: [{ type: "text", text: JSON.stringify({ items }) }], candidates: [{ content: { parts: [{ text: JSON.stringify({ items }) }] } }] };
      },
      async text() { return ""; }
    };
  };
  return () => { globalThis.fetch = original; };
}

test("scoring prioritises today's subjects over the old backlog and skips stale items", async () => {
  const { db, env } = makeDb();
  // 35 items from yesterday (within 48h) + 5 from today + 3 stale (>48h).
  for (let i = 0; i < 35; i++) insertItem(db, "old-" + i, 30);
  for (let i = 0; i < 5; i++) insertItem(db, "today-" + i, 1);
  for (let i = 0; i < 3; i++) insertItem(db, "stale-" + i, 72);
  const calls = [];
  const restore = stubGeminiScoring(calls);
  try {
    const result = await scoreRadarItems(env);
    // First batch must contain today's subjects, not only yesterday's queue.
    assert.ok(calls[0].some((t) => t.includes("today-")), "today's subjects scored in first batch");
    // Quota bound: at most four 5-item scoring batches per hourly cycle.
    assert.equal(result.scored, 20);
    assert.equal(result.batches, 4);
    const stale = db.prepare("SELECT COUNT(*) n FROM radar_items WHERE id LIKE 'stale-%' AND ai_score IS NOT NULL").get().n;
    assert.equal(stale, 0, "stale items outside 48h window are not scored");
  } finally { restore(); db.close(); }
});

test("translation backlog also processes newest first within 48 hours", async () => {
  const { db, env } = makeDb();
  for (let i = 0; i < 45; i++) insertItem(db, "fa-old-" + i, 30, { translated: false, title: "سوژه فارسی دیروز" });
  insertItem(db, "fa-today", 1, { translated: false, title: "سوژه فارسی امروز" });
  insertItem(db, "fa-stale", 72, { translated: false, title: "سوژه فارسی کهنه" });
  const result = await translatePendingInternationalItems(env);
  assert.equal(result.marked_persian, 16);
  const today = db.prepare("SELECT translated_at FROM radar_items WHERE id='fa-today'").get();
  assert.ok(today.translated_at, "today's item translated in first pass");
  const stale = db.prepare("SELECT translated_at FROM radar_items WHERE id='fa-stale'").get();
  assert.equal(stale.translated_at, null, "stale item not translated");
  db.close();
});

test("published subject leaves the selectable bank via reconciliation", async () => {
  const { db, env } = makeDb();
  db.exec(`
    INSERT INTO story_ideas (id,title,desk_id,status,source_url)
      VALUES ('idea1','گام قانونی آموزش‌وپرورش برای جلوگیری از ممانعت والدین از تحصیل فرزندان','desk-rights','new','https://example.ir/news/1');
    INSERT INTO sources VALUES ('s1','همشهری آنلاین','media','https://example.ir/news/1',NULL);
    INSERT INTO articles (id,desk_id,title,slug,status) VALUES ('art1','desk-rights','تحصیل اجباری فرزندان','compulsory','published');
    INSERT INTO article_sources VALUES ('art1','s1',NULL);
  `);
  const result = await reconcilePublishedRadarSubjects(env);
  assert.equal(result.linked, 1);
  assert.equal(result.storyIdeasPublished, 1);
  assert.equal(db.prepare("SELECT story_idea_id FROM articles WHERE id='art1'").get().story_idea_id, "idea1");
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='idea1'").get().status, "published");
  // Idempotent.
  const again = await reconcilePublishedRadarSubjects(env);
  assert.deepEqual(again, { linked: 0, storyIdeasPublished: 0 });
  db.close();
});

test("migration 0059 links the compulsory-education article and marks its subject published", () => {
  const { db } = makeDb();
  db.exec(`
    INSERT INTO story_ideas (id,title,desk_id,status,source_url)
      VALUES ('idea1','گام قانونی آموزش‌وپرورش برای جلوگیری از ممانعت والدین از تحصیل فرزندان','desk-rights','new','https://example.ir/news/1');
    INSERT INTO articles (id,desk_id,title,slug,status)
      VALUES ('compulsory-edu-20261213-01','desk-rights','تحصیل اجباری فرزندان','compulsory-education-bill-parents-prevent-schooling','published');
    INSERT INTO radar_items (id,source_id,title,item_url,status,story_idea_id,ai_score,ai_desk_code,translated_at)
      VALUES ('ri1','src1','گام قانونی آموزش‌وپرورش','https://example.ir/news/1','promoted','idea1',82,'citizenship','2026-12-12T00:00:00Z');
    INSERT INTO editorial_review_queue (id,radar_item_id,classification,status,reason)
      VALUES ('q1','ri1','standard','awaiting_fact_check','دلیل');
  `);
  db.exec(migration0059);
  db.exec(migration0059); // idempotent
  assert.equal(
    db.prepare("SELECT story_idea_id FROM articles WHERE id='compulsory-edu-20261213-01'").get().story_idea_id,
    "idea1"
  );
  assert.equal(db.prepare("SELECT status FROM story_ideas WHERE id='idea1'").get().status, "published");
  assert.equal(db.prepare("SELECT status FROM editorial_review_queue WHERE id='q1'").get().status, "published");
  db.close();
});

test("freshness wiring: newest-first stages, terminal story ideas excluded, selection guard", () => {
  assert.ok(radar.includes("RADAR_NEWEST_FIRST"));
  assert.ok(!radar.includes("ORDER BY i.discovered_at ASC LIMIT 30"));
  assert.ok(!radar.includes("ORDER BY i.discovered_at ASC LIMIT 40"));
  assert.ok(!radar.includes("ORDER BY i.discovered_at ASC LIMIT 10"));
  assert.ok(radar.includes("six.status IN ('new','reviewing')"));
  assert.ok(radar.includes("reconcilePublishedRadarSubjects(env)"));
  assert.ok(selection.includes("این سوژه قبلاً منتشر شده است"));
});
