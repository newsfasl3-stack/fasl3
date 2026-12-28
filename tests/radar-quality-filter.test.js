import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar=readFileSync(new URL("../src/radar.js",import.meta.url),"utf8");
const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");

test("active Radar only exposes translated, scored high-quality items",()=>{
 assert.ok(radar.includes('url.searchParams.get("active")==="1"'));
 assert.ok(radar.includes("ACTIVE_RADAR_ELIGIBLE_WHERE")&&radar.includes("i.ai_score>=75"));
 assert.ok(radar.includes("i.translated_at IS NOT NULL"));
 assert.ok(radar.includes('":"+RADAR_SCORING_VERSION'));
 assert.ok(!radar.includes("TELEGRAM_MIN_SCORE"), "subjects are not auto-sent to Telegram channels anymore");
 assert.ok(radar.includes("NOT LIKE '%:\"+RADAR_SCORING_VERSION+\"'"));
});

test("English items are translated before they enter the visible Radar",()=>{
 assert.ok(radar.includes('function needsPersianTranslation(title,summary="")'));
 assert.ok(radar.includes("const needsTranslation=selected.filter(item=>international||needsPersianTranslation(item.title,item.summary))"));
 assert.ok(radar.includes("translatePendingInternationalItems(env,department?{sourceIds:sourceRows.map(x=>x.id)}:{})"));
 assert.ok(radar.includes("source_language='fa',translated_at=?"));
});

test("Radar categories count all matching records and paginate beyond the first hundred",()=>{
 assert.ok(radar.includes("countsByDesk"));
 assert.ok(radar.includes("GROUP BY i.ai_desk_code"));
 assert.ok(radar.includes("LIMIT ? OFFSET ?"));
 assert.ok(panel.includes("/api/radar/items?active=1&limit=100&offset=0"));
 assert.ok(panel.includes("بارگذاری ۱۰۰ سوژه بعدی"));
 assert.ok(panel.includes("radarCounts[d.ai]"));
});

test("scores below 75 are not selectable for drafting",()=>{
 assert.ok(panel.includes('Number(item.ai_score)>=75'));
 assert.ok(panel.includes('Number(x.ai_score)>=75'));
 assert.ok(radar.includes("امتیاز ۷۵ تا ۱۰۰"));
});

test("uncertain department assignments remain out of drafting and go to managerial review",()=>{
 assert.ok(panel.includes('item.ai_desk_code==="uncertain"'));
 assert.ok(radar.includes('item.ai_desk_code==="uncertain"'));
});
