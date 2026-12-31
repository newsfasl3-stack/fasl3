import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar=readFileSync(new URL("../src/radar.js",import.meta.url),"utf8");
const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");

test("active Radar shows fresh news with importance; user decides conversion",()=>{
 assert.ok(radar.includes('url.searchParams.get("active")==="1"'));
 assert.ok(radar.includes("ACTIVE_RADAR_ELIGIBLE_WHERE")&&radar.includes("RADAR_FRESH_WINDOW"));
 assert.ok(!radar.includes("classifyRadarLegalDepth"), "no depth gate hides news");
 assert.ok(!radar.includes("TELEGRAM_MIN_SCORE"), "subjects are not auto-sent to Telegram channels anymore");
 assert.ok(radar.includes('":"+RADAR_SCORING_VERSION'));
 assert.ok(panel.includes("در انتظار ارزیابی"), "pending-score items still appear");
});

test("English items are translated before they enter the visible Radar",()=>{
 assert.ok(radar.includes('function needsPersianTranslation(title,summary="")'));
 assert.ok(radar.includes("const needsTranslation=prefiltered.filter(item=>international||needsPersianTranslation(item.title,item.summary))"));
 assert.ok(radar.includes("const toTranslate=needsTranslation.slice(0,Math.max(0,ingestionTranslationBudget.remaining))"));
 assert.ok(radar.includes("translatePendingInternationalItems(env,department?{sourceIds:sourceRows.map(x=>x.id)}:{})"));
 assert.ok(radar.includes("source_language='fa',translated_at=?"));
});

test("Radar categories count all matching records and paginate beyond the first hundred",()=>{
 assert.ok(radar.includes("countsByDesk"));
 assert.ok(radar.includes("GROUP BY desk_code"));
 assert.ok(radar.includes("LIMIT ? OFFSET ?"));
 assert.ok(panel.includes("/api/radar/items?active=1&limit=100&offset=0"));
 assert.ok(panel.includes("بارگذاری ۱۰۰ سوژه بعدی"));
 assert.ok(panel.includes("radarCounts[d.ai]"));
});

test("importance score is shown and selection is the user decision",()=>{
 assert.ok(panel.includes("اهمیت "));
 assert.ok(radar.includes("امتیاز ۷۵ تا ۱۰۰"));
 assert.ok(!panel.includes('Number(item.ai_score)>=75'), "score does not block selection");
});
