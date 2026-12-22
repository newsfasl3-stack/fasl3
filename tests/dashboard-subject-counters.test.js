import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const dashboardStart = index.indexOf('path === "/api/dashboard/summary"');
const dashboardApi = index.slice(
  dashboardStart,
  index.indexOf('path === "/api/auth/change-password"', dashboardStart)
);
const dashboardView = panel.slice(
  panel.indexOf("function dashboardView"),
  panel.indexOf("function analyticsView")
);

test("radar counter matches the active eligible subject-bank list, not all stale new rows", () => {
  // Same eligibility as /api/radar/items?active=1: fresh 48h by source time,
  // score >= 75, desk assigned, translated, triaged promoted subjects still selectable included.
  for (const fragment of [
    "radarActiveWhere",
    "i.ai_score>=75",
    "i.ai_desk_code IS NOT NULL",
    "i.translated_at IS NOT NULL",
    "COALESCE(NULLIF(i.published_at,''),i.discovered_at) >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-48 hours')",
    "i.status='promoted'",
    "NOT EXISTS (SELECT 1 FROM articles ax WHERE ax.story_idea_id=i.story_idea_id)",
    "qx.status IN ('published','rejected')",
  ]) {
    assert.ok(dashboardApi.includes(fragment), `dashboard radar counter missing ${fragment}`);
  }
  // The old misleading count of every status='new' row is gone.
  assert.ok(!dashboardApi.includes("FROM radar_items WHERE status='new'"));
  assert.ok(!dashboardApi.includes("i.status IN ('new','promoted') AND (s.desk_id IN"));
});

test("open-ideas counter is one definition in every scope: awaiting decision only", () => {
  // سه دامنه: سراسری، دپارتمان و شخصیِ همکار تحریریه (هر نقش فقط بخش خودش)؛
  // تعریف «در انتظار تصمیم» در هر سه یکی است.
  const matches = dashboardApi.match(/FROM story_ideas WHERE status IN \('new','reviewing'\)/g) || [];
  assert.equal(matches.length, 3, "global, department and own scopes must share the definition");
  assert.ok(dashboardApi.includes("AND (created_by=? OR assigned_editor_id=?)"), "own scope for contributors");
  assert.ok(!dashboardApi.includes("'new','reviewing','approved','assigned'"));
});

test("overview cards name the two different stages with plain definitions", () => {
  assert.ok(dashboardView.includes('"پرونده سوژه در انتظار تصمیم"'));
  assert.ok(dashboardView.includes('"ثبت‌شده یا تریاژشده؛ پیش از تأیید تولید"'));
  assert.ok(dashboardView.includes('"سوژه‌های واجد شرایط رادار"'));
  assert.ok(dashboardView.includes('"تازه‌های ۴۸ ساعت اخیرِ قابل انتخاب"'));
  assert.ok(!dashboardView.includes('"سوژه‌های در انتظار بررسی"'));
  assert.ok(!dashboardView.includes('"سوژه‌های تازه رادار"'));
  assert.ok(panel.includes(".dashboard-metric-def"));
});

test("ideas card opens the list filtered to the same awaiting-decision definition", () => {
  assert.ok(dashboardView.includes('openPage("ideas","list","open")'));
  assert.ok(panel.includes('type==="ideas"&&action==="list"&&id'));
  assert.ok(panel.includes('value:"open"'));
  assert.ok(index.includes('status==="open"'));
  assert.ok(index.includes("s.status IN ('new','reviewing')"));
});
