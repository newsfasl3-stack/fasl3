import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { startRadarSubjectSelection } from "../src/subject-selection.js";

// بازتولید دقیق خطای ۲۵ آذر ۱۴۰۵: در D1 کلید خارجی روشن است و وصل‌کردن
// radar_items به story_ideaای که هنوز ساخته نشده با
// «D1_ERROR: FOREIGN KEY constraint failed» رد می‌شد. تست‌های قبلی با
// foreign_keys=OFF این را نمی‌دیدند؛ اینجا عمداً ON است.
function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch { /* داده‌ای */ }
  }
  db.exec("PRAGMA foreign_keys=ON");
  const DB = {
    prepare(sql) {
      return {
        _v: [],
        bind(...v) { this._v = v; return this; },
        async all() { return { results: db.prepare(sql).all(...this._v) }; },
        async first() { return db.prepare(sql).get(...this._v) || null; },
        async run() { const i = db.prepare(sql).run(...this._v); return { meta: { changes: Number(i.changes) } }; }
      };
    },
    async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; }
  };
  return { db, env: { DB } };
}

function seed(db, id, status, storyIdeaId = null) {
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO radar_items (id,source_id,title,summary,item_url,published_at,discovered_at,status,story_idea_id,ai_score,ai_desk_code,ai_geography,translated_at) VALUES (?,?,?,?,?,?,?,?,?,90,'citizenship','domestic',?)"
  ).run(id, "radar-mehr", "سوژه آزمایشی " + id, "شرح سوژه", "https://www.mehrnews.com/news/" + id, now, now, status, storyIdeaId, now);
}

const actor = { id: "admin-1", roles: ["admin"], departmentDeskIds: [], departmentDeskCodes: [] };

test("selecting a fresh subject works with foreign_keys ON (D1 behaviour)", async () => {
  const { db, env } = makeEnv();
  db.exec("INSERT INTO users (id,display_name,email,password_hash,status) VALUES ('admin-1','مدیر','a@example.com','x','active')");
  seed(db, "r-new", "new");
  const sel = await startRadarSubjectSelection(env, { radarItemId: "r-new", selectedFrom: "panel", channel: "site", actor, input: { auto_publish: false } });
  assert.equal(sel.shouldStartDraft, true);
  const item = db.prepare("SELECT status,story_idea_id FROM radar_items WHERE id='r-new'").get();
  assert.equal(item.status, "promoted");
  assert.ok(db.prepare("SELECT id FROM story_ideas WHERE id=?").get(item.story_idea_id));
  assert.ok(db.prepare("SELECT id FROM publication_workflows WHERE radar_item_id='r-new'").get());
});

test("promoted subject without a story file can still be selected", async () => {
  const { db, env } = makeEnv();
  seed(db, "r-promoted", "promoted");
  const sel = await startRadarSubjectSelection(env, { radarItemId: "r-promoted", selectedFrom: "panel", channel: "site", actor: { ...actor, id: "ghost-user" }, input: {} });
  assert.equal(sel.shouldStartDraft, true);
  const idea = db.prepare("SELECT created_by FROM story_ideas WHERE id=?").get(sel.storyIdeaId);
  assert.equal(idea.created_by, null, "missing actor must not break the FK");
});

test("dangling story_idea_id gets its parent recreated", async () => {
  const { db, env } = makeEnv();
  db.exec("PRAGMA foreign_keys=OFF");
  seed(db, "r-dangling", "promoted", "missing-idea");
  db.exec("PRAGMA foreign_keys=ON");
  const sel = await startRadarSubjectSelection(env, { radarItemId: "r-dangling", selectedFrom: "panel", channel: "site", actor, input: {} });
  assert.equal(sel.storyIdeaId, "missing-idea");
  assert.ok(db.prepare("SELECT id FROM story_ideas WHERE id='missing-idea'").get());
});
