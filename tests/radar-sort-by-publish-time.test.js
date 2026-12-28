import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

// دستور شهرام (۷ دی ۱۴۰۵، ۲۱:۱۹ و ۲۲:۱۷ تهران): رادار اخبار تازه را با
// درجه اهمیت هرکدام نشان دهد و کاربر تصمیم بگیرد تبدیل به سوژه شود یا نه؛
// «اخبار بیشتر باشد بهتر است که هیچ خبری را رادار نشان ندهد» و «چرا اینا
// بهم ریخته». پس امتیازگرفته‌ها نخست و به ترتیب اهمیت‌اند، بی‌امتیازها
// «در انتظار ارزیابی» می‌خورند و نشان خالی «اهمیت /۱۰۰» نمی‌گیرند و در
// تساوی امتیاز، انتشار تازه‌تر جلوتر است. این دستور، مرتب‌سازی صرف بر
// پایه زمان انتشار (۲۲ آذر) را برای صفحه رادار پنل کنار گذاشت.

test("radar items API orders scored first by importance, then newest", () => {
  assert.ok(radar.includes("ORDER BY (i.ai_score IS NULL) ASC,i.ai_score DESC,COALESCE(i.published_at,i.discovered_at) DESC,i.discovered_at DESC LIMIT ? OFFSET ?"));
  assert.ok(radar.includes("const itemTime=x=>Date.parse(x.published_at||x.discovered_at||\"\")||0;"));
  assert.ok(radar.includes("((scoreOf(a)===null)-(scoreOf(b)===null))||((scoreOf(b)||0)-(scoreOf(a)||0))||itemTime(b)-itemTime(a)"));
});

test("unscored items show pending badge, never blank importance", () => {
  assert.ok(panel.includes('"در انتظار ارزیابی"'));
  assert.ok(panel.includes('item.ai_score===null||item.ai_score===undefined||item.ai_score===""||!Number.isFinite(scoreNum)'));
  assert.ok(panel.includes('"اهمیت "+fa(scoreNum)+"/۱۰۰"'));
  assert.ok(panel.includes("در انتظار ارزیابی و تعیین دپارتمان: کل "));
  assert.ok(panel.includes("مورد بارگذاری شده است"));
});

test("blocked subjects stay last and sensitive keep their rank", () => {
  assert.ok(radar.includes("const classificationRank={standard:0,manager_review:1,blocked:2}"));
  assert.ok(panel.includes("var classificationRank={standard:0,manager_review:1,blocked:2}"));
  assert.ok(panel.includes("حساس — تأیید مدیر رسانه یا سردبیر"));
});

test("panel radar list sorts scored first by importance", () => {
  assert.ok(panel.includes("itemTime=function(x){return Date.parse(x.published_at||x.discovered_at||\"\")||0}"));
  assert.ok(panel.includes("recent.sort(function(a,b){var sa=scoreOf(a),sb=scoreOf(b);return (classificationRank[a.editorial_classification]||0)-(classificationRank[b.editorial_classification]||0)||((sa===null)-(sb===null))||((sb||0)-(sa||0))||itemTime(b)-itemTime(a)})"));
});

test("missing source time falls back to radar-entry time, matching the label", () => {
  assert.ok(panel.includes("item.published_at?(\"انتشار منبع: \"+fdateTime(item.published_at)):(item.discovered_at?(\"ورود به رادار: \"+fdateTime(item.discovered_at)):\"\")"));
});

test("telegram-flow radar lists keep publication-time ordering", () => {
  const occurrences = radar.split("ORDER BY COALESCE(i.published_at,i.discovered_at) DESC,i.discovered_at DESC").length - 1;
  assert.equal(occurrences, 2, "the two Telegram-flow radar lists");
});

test("source management form is not on the radar page", () => {
  assert.ok(!panel.includes("افزودن منبع خبری"));
  assert.ok(!panel.includes("مدیریت منابع رصد خبری"));
  assert.ok(panel.includes("function sourcesView(box)"));
  assert.ok(panel.includes('sources:"بانک منابع"'));
});

test("ordering rule: scored by importance first, unscored after, blocked last", () => {
  const classificationRank = { standard: 0, manager_review: 1, blocked: 2 };
  const itemTime = x => Date.parse(x.published_at || x.discovered_at || "") || 0;
  const scoreOf = x => x.ai_score === null || x.ai_score === undefined ? null : Number(x.ai_score);
  const items = [
    { id: "unscored-newest", editorial_classification: "standard", ai_score: null, published_at: "2026-12-13T12:00:00Z", discovered_at: "2026-12-13T12:01:00Z" },
    { id: "low-new", editorial_classification: "standard", ai_score: 76, published_at: "2026-12-13T09:00:00Z", discovered_at: "2026-12-13T09:05:00Z" },
    { id: "high-old", editorial_classification: "standard", ai_score: 90, published_at: "2026-12-10T10:00:00Z", discovered_at: "2026-12-13T10:00:00Z" },
    { id: "blocked-highest", editorial_classification: "blocked", ai_score: 99, published_at: "2026-12-13T12:00:00Z", discovered_at: "2026-12-13T12:01:00Z" },
    { id: "sensitive-mid", editorial_classification: "manager_review", ai_score: 95, published_at: "2026-12-13T11:00:00Z", discovered_at: "2026-12-13T11:01:00Z" },
  ];
  items.sort((a, b) => (classificationRank[a.editorial_classification] ?? 0) - (classificationRank[b.editorial_classification] ?? 0) || ((scoreOf(a) === null) - (scoreOf(b) === null)) || ((scoreOf(b) || 0) - (scoreOf(a) || 0)) || itemTime(b) - itemTime(a));
  assert.deepEqual(items.map(x => x.id), ["high-old", "low-new", "unscored-newest", "sensitive-mid", "blocked-highest"]);
});
