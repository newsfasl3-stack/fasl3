import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { needsProductionRegeneration, isTransientDraftError } from "../src/drafts.js";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const selection = readFileSync(new URL("../src/subject-selection.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

test("radar shows fresh news with importance and the user decides conversion", () => {
  // دستور شهرام ۷ دی ۱۴۰۵: دروازه عمق برداشته شد؛ خبر بیشتر بهتر از
  // رادار خالی است و تبدیل به سوژه تصمیم کاربر است.
  assert.ok(radar.includes('const RADAR_SCORING_VERSION = "radar-v2"'));
  assert.ok(radar.includes("ACTIVE_RADAR_ELIGIBLE_WHERE=\"(i.status='new' OR \"+SELECTABLE_PROMOTED_RADAR_WHERE+\") AND \"+RADAR_FRESH_WINDOW"));
  assert.ok(!radar.includes("classifyRadarLegalDepth"));
  assert.ok(!radar.includes("applyRadarDepthGate"));
  assert.ok(!selection.includes("classifyRadarLegalDepth"), "direct selection has no depth gate");
  assert.ok(!panel.includes('endsWith(":radar-v3")'), "panel selection has no scoring-version gate");
  assert.ok(!index.includes("radar-v3"), "dashboard count has no scoring-version gate");
  assert.ok(panel.includes("در انتظار ارزیابی"), "unscored items still appear as pending");
  assert.ok(radar.includes("ACTIVE_RADAR_ELIGIBLE_WHERE+\" AND i.status='new'"), "telegram private subjects use the same broad set");
});

test("zero-word draft needs regeneration and editor is never locked", () => {
  assert.equal(needsProductionRegeneration({ title: "خبر", body: "", production_format: "news" }), true);
  assert.equal(needsProductionRegeneration({ title: "گزارش", body: "  ", production_format: "analytical_report" }), true);
  assert.ok(!drafts.includes("COALESCE(TRIM(a.body),'')<>''"), "empty body is a regeneration candidate");
  assert.ok(!panel.includes("ویرایشگر باز نمی‌شود"));
  assert.ok(panel.includes("ویرایشگر باز است و تولید مجدد در دسترس است"));
  assert.ok(panel.includes("incompleteReasonText"));
  assert.ok(index.includes("workflow_stop_reason"));
});

test("provider cap, quota and empty output are transient, not permanent failure", () => {
  for (const message of ["FableAI cap reached", "Gemini quota exceeded", "Workers AI empty response", "invalid JSON from provider", "سهمیه تمام شد"]) {
    assert.equal(isTransientDraftError(message), true, message);
  }
});

test("48-hour cleanup fixes ids first and preserves protected records", () => {
  assert.ok(worker.includes("export async function cleanupStaleSubjects(env)"));
  assert.ok(worker.includes("si.created_by IS NULL OR EXISTS (SELECT 1 FROM radar_items ri WHERE ri.story_idea_id=si.id)"));
  assert.ok(worker.includes("DELETE FROM story_ideas WHERE id IN ("));
  assert.ok(worker.includes("NOT EXISTS (SELECT 1 FROM articles a WHERE a.story_idea_id=si.id)"));
  assert.ok(worker.includes("asn.status IN ('assigned','accepted','in_progress','submitted','revision_requested')"));
  assert.ok(worker.includes("q.decision_by IS NOT NULL"));
  assert.ok(worker.includes("story_idea_auto_deleted"));
  assert.ok(worker.includes("radar_item_auto_deleted"));
  assert.ok(!panel.includes('"new":"تازه"'), "old subject is not labelled fresh");
  assert.ok(panel.includes("قدیمی‌تر از ۴۸ ساعت — سوژه دستی، حفظ شده است"));
});

test("48-hour cleanup runs before telegram and source bank in scheduled handler", () => {
  const cleanupAt = main.indexOf("await cleanupStaleSubjects(env)");
  assert.ok(cleanupAt > 0);
  assert.ok(cleanupAt < main.indexOf("processTelegramDeletionRequests(env)"), "cleanup cannot wait behind telegram network work");
  assert.ok(cleanupAt < main.indexOf("syncSourceBank(env)"), "cleanup cannot wait behind source bank upserts");
  assert.ok(main.includes("subject_cleanup_48h_run"), "cleanup reach and counts are auditable");
  assert.ok(main.includes("subject_cleanup_48h_failed"), "cleanup failure is auditable, not console-only");
});

test("Workers AI fallback gets enough time for a 20-item scoring batch", () => {
  assert.ok(radar.includes("timeoutMs:120000"), "Cloudflare AI fallback needs the full Worker request budget");
  assert.ok(radar.includes("LIMIT 30"), "scoring batch keeps up with hourly feed volume");
  assert.ok(radar.includes("maxOutputTokens:6000"));
  assert.ok(radar.includes('"+RADAR_NEWEST_FIRST+" LIMIT 20"'));
  assert.ok(drafts.includes("110000"), "writing fallback is not cut at 60s");
});

test("48-hour cleanup batch stays under the D1 bound-variable limit", () => {
  assert.ok(worker.includes("const BATCH = 50"), "D1 allows at most 100 bound variables per statement");
  assert.ok(!worker.includes("LIMIT 200"), "200-id batches failed live with too many SQL variables");
  assert.ok(radar.includes("clean(e.message,1200)"), "scoring error keeps every provider route reason");
});

test("Workers AI fallback is asked for JSON object output", () => {
  const provider = readFileSync(new URL("../src/ai-provider.js", import.meta.url), "utf8");
  assert.ok(provider.includes('response_format: { type: "json_object" }'));
  assert.ok(provider.includes("<think>"), "reasoning wrapper is stripped before JSON parse");
});
