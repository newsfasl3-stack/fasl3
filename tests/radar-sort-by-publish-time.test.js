import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

// اسکرین‌شات شهرام (۲۲ آذر ۱۴۰۵): فهرست شماره‌دار سوژه‌های رادار بر پایه
// امتیاز اهمیت مرتب بود (۹۰، ۹۰، ۸۵، ۸۵) و تاریخ انتشار منبع‌ها
// ۲۰، ۱۹، ۲۱، ۲۰ آذر بود؛ دستور او: «سورت کردن اخبار رادار بر پایه
// زمان انتشار باشد». امتیاز فقط نشان روی کارت می‌ماند.

test("radar items API orders by source publication time, newest first", () => {
  assert.ok(radar.includes("ORDER BY COALESCE(i.published_at,i.discovered_at) DESC,i.discovered_at DESC LIMIT ? OFFSET ?"));
  assert.ok(radar.includes("const itemTime=x=>Date.parse(x.published_at||x.discovered_at||\"\")||0;"));
  assert.ok(radar.includes("itemTime(b)-itemTime(a)"));
});

test("API sort no longer ranks by importance score", () => {
  assert.doesNotMatch(radar, /items\.sort\(\(a,b\)=>[^;]*radar_priority/);
  // نشان اهمیت روی کارت می‌ماند؛ فقط مبنای مرتب‌سازی نیست.
  assert.ok(radar.includes("item.radar_priority=Number(item.ai_score||0)"));
  assert.ok(panel.includes("\"اهمیت \"+fa(item.ai_score)+\"/۱۰۰\""));
});

test("blocked subjects stay last and sensitive keep dual-approval rank", () => {
  assert.ok(radar.includes("const classificationRank={standard:0,manager_review:1,blocked:2}"));
  assert.ok(radar.includes("(classificationRank[a.editorial_classification]??0)-(classificationRank[b.editorial_classification]??0)||itemTime(b)-itemTime(a)"));
  assert.ok(panel.includes("var classificationRank={standard:0,manager_review:1,blocked:2}"));
  assert.ok(panel.includes("حساس — تأیید دوگانه سردبیر و مدیر سایت"));
});

test("panel radar list re-sorts by publication time, not priority", () => {
  assert.ok(panel.includes("itemTime=function(x){return Date.parse(x.published_at||x.discovered_at||\"\")||0}"));
  assert.ok(panel.includes("recent.sort(function(a,b){return (classificationRank[a.editorial_classification]||0)-(classificationRank[b.editorial_classification]||0)||itemTime(b)-itemTime(a)"));
  assert.doesNotMatch(panel, /recent\.sort\(function\(a,b\)\{return Number\(b\.radar_priority/);
});

test("missing source time falls back to radar-entry time, matching the label", () => {
  // همان مبنای برچسب نمایش: «انتشار منبع» وگرنه «ورود به رادار».
  assert.ok(panel.includes("item.published_at?(\"انتشار منبع: \"+fdateTime(item.published_at)):(item.discovered_at?(\"ورود به رادار: \"+fdateTime(item.discovered_at)):\"\")"));
});

test("sibling radar lists use the same publication-time ordering", () => {
  const occurrences = radar.split("ORDER BY COALESCE(i.published_at,i.discovered_at) DESC,i.discovered_at DESC").length - 1;
  assert.equal(occurrences, 3, "items API plus the two Telegram-flow radar lists");
});

test("ordering rule: newest publication first, blocked last regardless of score", () => {
  const classificationRank = { standard: 0, manager_review: 1, blocked: 2 };
  const itemTime = x => Date.parse(x.published_at || x.discovered_at || "") || 0;
  const items = [
    { id: "old-high", editorial_classification: "standard", ai_score: 90, published_at: "2026-12-10T10:00:00Z", discovered_at: "2026-12-13T10:00:00Z" },
    { id: "new-low", editorial_classification: "standard", ai_score: 76, published_at: "2026-12-13T09:00:00Z", discovered_at: "2026-12-13T09:05:00Z" },
    { id: "no-source-time", editorial_classification: "standard", ai_score: 85, published_at: null, discovered_at: "2026-12-12T08:00:00Z" },
    { id: "blocked-newest", editorial_classification: "blocked", ai_score: 99, published_at: "2026-12-13T12:00:00Z", discovered_at: "2026-12-13T12:01:00Z" },
    { id: "sensitive-mid", editorial_classification: "manager_review", ai_score: 95, published_at: "2026-12-13T11:00:00Z", discovered_at: "2026-12-13T11:01:00Z" },
  ];
  items.sort((a, b) => (classificationRank[a.editorial_classification] ?? 0) - (classificationRank[b.editorial_classification] ?? 0) || itemTime(b) - itemTime(a) || String(b.discovered_at || "").localeCompare(String(a.discovered_at || "")));
  assert.deepEqual(items.map(x => x.id), ["new-low", "no-source-time", "old-high", "sensitive-mid", "blocked-newest"]);
});
