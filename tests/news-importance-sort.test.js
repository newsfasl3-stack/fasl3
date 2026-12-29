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

test("homepage and desk archive sort by publication date descending", () => {
  const order = "ORDER BY a.published_at DESC,a.id DESC";
  assert.ok(home.split(order).length - 1 >= 2, "expected publication-date ordering on both homepage and desk archive");
  assert.match(home, /LEFT JOIN article_views v ON v\.article_id=a\.id/);
});

test("story cards show an importance badge and the view count", () => {
  assert.match(home, /اهمیت بالا/);
  assert.match(home, /tag-hot/);
  assert.match(home, /بازدید/);
  assert.match(home, /view_count/);
});

test("radar panel shows fresh news with importance and uses global category counts", () => {
  assert.match(panel, /api\("\/api\/radar\/items\?active=1&limit=100&offset=0"\)/);
  assert.match(panel, /radarCounts\[d\.ai\]/);
  assert.match(panel, /eligible=selected\.filter\(function\(x\)/); assert.doesNotMatch(panel, /Number\(x\.ai_score\)>=75/);
  assert.match(panel, /بارگذاری ۱۰۰ سوژه بعدی/);
  assert.doesNotMatch(panel, /۷۲ ساعت اخیر|72\*60\*60\*1000/);
});

test("radar automatically registers IBA and reputable international sources", () => {
  const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
  for (const id of ["radar-seed-ibanet","radar-seed-echr-press","radar-seed-un-geneva","radar-seed-bbc-world","radar-seed-dw","radar-seed-france24","radar-seed-guardian","radar-seed-aljazeera","radar-seed-reuters","radar-seed-ap","radar-seed-afp","radar-seed-bloomberg","radar-seed-economist","radar-seed-ft","radar-seed-nyt","radar-seed-washingtonpost","radar-seed-mee","radar-seed-almonitor","radar-seed-isna","radar-seed-irna","radar-seed-tasnim","radar-seed-fars","radar-seed-mizan","radar-seed-ilna","radar-seed-donyaeqtesad","radar-seed-ecoiran","radar-seed-khabaronline","radar-seed-asriran","radar-seed-dotic","radar-seed-rrk","radar-seed-bbcpersian","radar-seed-euronewspersian","radar-seed-dwpersian"]) {
    assert.match(radar, new RegExp(id));
  }
});

test("radar dedupes before translation and caps fresh items per feed", () => {
  const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
  assert.match(radar, /blocks\.slice\(0,100\)/);
  assert.match(radar, /const selected=await freshFeedItems\(env,ordered,20\)/);
  const runStart = radar.indexOf("async function runRadarUnlocked");
  assert.ok(radar.indexOf("freshFeedItems(env,ordered,20)", runStart) < radar.indexOf("translateInternationalItems(env,toTranslate)", runStart));
  assert.doesNotMatch(radar, /dailyLimit|acceptedToday/);
});

test("importance badge thresholds are selective, not on nearly every card", () => {
  assert.match(home, /score >= 92/);
  assert.match(home, /score >= 85/);
  assert.doesNotMatch(home, /score >= 80 \? `<span class="tag tag-hot">/);
});
