import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const workflows = readFileSync(new URL("../src/publication-workflows.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

// دستور شهرام (۲۳ آذر ۱۴۰۵): «تاریخ انتشار خبر رو هم در پنل ذکر کنید».

test("article date meta shows registration and publication, labelled, Shamsi with time", () => {
  assert.ok(panel.includes('function articleDateMeta(a){var out=[];if(a&&a.created_at)out.push("ثبت: "+fdateTime(a.created_at));if(a&&a.published_at)out.push("انتشار: "+fdateTime(a.published_at));return out}'));
  // fdateTime = Jalali, Asia/Tehran, Persian digits
  assert.ok(panel.includes('timeZone:"Asia/Tehran",dateStyle:"long",timeStyle:"short"'));
});

test("drafts list and article file cards show publication date beside registration", () => {
  const occurrences = panel.split('[a.desk_title||"بدون دپارتمان",a.author_name||""].concat(articleDateMeta(a),imageVisualMeta(a))').length - 1;
  assert.equal(occurrences, 2); // فهرست خبرها + پرونده خبر
});

test("awaiting-approval cards and editor show the dates", () => {
  assert.ok(panel.includes('].concat(articleDateMeta(a),imageVisualMeta(a)))'));
  assert.ok(panel.includes('articleDates.textContent=articleDateMeta(a).join(" · ")'));
  assert.ok(panel.includes('class:"meta article-dates"'));
});

test("APIs return article published_at where the panel needs it", () => {
  // فهرست و پرونده خبر
  assert.ok(index.includes("a.published_at,a.created_at,a.updated_at"));
  // گردش‌ها و صف بازبینی: تاریخ مقاله جدا از تاریخ منبع رادار
  assert.ok(workflows.includes("a.created_at AS article_created_at,a.published_at AS article_published_at"));
  assert.ok(radar.includes("a.created_at AS article_created_at,a.published_at AS article_published_at"));
  assert.ok(panel.includes("published_at:w.article_published_at||null"));
  assert.ok(panel.includes("published_at:q.article_published_at||null"));
});
