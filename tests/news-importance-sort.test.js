import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0037_article_importance_score.sql", import.meta.url), "utf8");

test("articles carry an importance score backfilled from the radar item score", () => {
  assert.match(migration, /ALTER TABLE articles ADD COLUMN importance_score INTEGER/);
  assert.match(migration, /radar_items[\s\S]*ai_score/);
  assert.match(drafts, /importance_score/);
  assert.match(drafts, /INSERT INTO articles[\s\S]*importance_score/);
});

test("draft creation copies the radar item ai_score into the article", () => {
  assert.match(drafts, /i\.ai_score,s\.title AS source_title/);
  assert.match(drafts, /importanceScore/);
});

test("homepage and desk archive sort by importance, then views, then recency", () => {
  const order = "ORDER BY COALESCE(a.importance_score,50) DESC,COALESCE(v.view_count,0) DESC,a.published_at DESC";
  assert.ok(home.split(order).length - 1 >= 2, "expected the importance/views sort on both homepage and desk archive");
  assert.match(home, /LEFT JOIN article_views v ON v\.article_id=a\.id/);
});

test("story cards show an importance badge and the view count", () => {
  assert.match(home, /اهمیت بالا/);
  assert.match(home, /tag-hot/);
  assert.match(home, /بازدید/);
  assert.match(home, /view_count/);
});

test("radar panel only shows important national or international subjects", () => {
  assert.match(panel, /ai_geography==="domestic"\|\|x\.ai_geography==="international"/);
  assert.match(panel, /Number\(x\.ai_score\)>=65/);
  assert.match(panel, /ai_desk_code!=="other"/);
});
