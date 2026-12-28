import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classifyRadarLegalDepth, applyRadarDepthGate, RADAR_SCORING_VERSION } from "../src/radar-eligibility.js";
import { needsProductionRegeneration, isTransientDraftError } from "../src/drafts.js";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const selection = readFileSync(new URL("../src/subject-selection.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

test("screenshot service and individual-conviction items are never radar eligible", () => {
  const service = { title: "حذف نیاز به مراجعه حضوری برای شارژ من‌کارت در مشهد/ امکان اعمال تخفیف برای مسافران پرتردد" };
  const individual = { title: "محکومیت پزشک متخصص زنان به دلیل دریافت زیرمیزی" };
  assert.equal(classifyRadarLegalDepth(service).deep, false);
  assert.equal(classifyRadarLegalDepth(individual).deep, false);
  assert.ok(applyRadarDepthGate(85, service).score < 75);
  assert.ok(applyRadarDepthGate(88, individual).score < 75);
});

test("genuine legal and accountability subjects stay eligible", () => {
  for (const title of [
    "رأی وحدت رویه دیوان عالی کشور درباره خسارت تأخیر تأدیه صادر شد",
    "آیین‌نامه اجرایی قانون مالیات بر سوداگری ابلاغ شد",
    "محکومیت مدیرعامل هلدینگ خلیج فارس به انفصال از خدمت قطعی شد",
    "کانون وکلا درباره دسترسی شهروندان به معاضدت قضایی تصمیم گرفت",
    "قانون درباره افزایش حقوق و دستمزد چه می‌گوید؟",
  ]) {
    assert.equal(classifyRadarLegalDepth({ title }).deep, true, title);
    assert.equal(applyRadarDepthGate(90, { title }).score, 90, title);
  }
});

test("every radar eligibility path requires the current depth-gated scoring version", () => {
  assert.equal(RADAR_SCORING_VERSION, "radar-v3");
  assert.ok(radar.includes("RADAR_ELIGIBLE_MODEL_SQL"));
  assert.ok(radar.includes("applyRadarDepthGate(score"));
  assert.ok(radar.includes("classifyRadarLegalDepth(item).deep"));
  assert.ok(radar.includes("ACTIVE_RADAR_ELIGIBLE_WHERE+\" AND i.status='new'"), "telegram private subjects use eligible set");
  assert.ok(index.includes("LIKE '%:radar-v3'"), "dashboard count uses same version");
  assert.ok(panel.includes('endsWith(":radar-v3")'), "panel checkbox and bulk selection use same version");
  assert.ok(selection.includes("classifyRadarLegalDepth(item)"), "direct selection cannot bypass depth gate");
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

test("Workers AI fallback gets enough time and a small scoring batch", () => {
  assert.ok(radar.includes("timeoutMs:90000"), "35s timed out live on Cloudflare AI fallback");
  assert.ok(radar.includes("LIMIT 5"), "scoring batch is five items");
  assert.ok(radar.includes("maxOutputTokens:8000"));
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
