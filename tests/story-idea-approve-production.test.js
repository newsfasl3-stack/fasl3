import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("approving a story idea immediately starts production instead of only changing status", () => {
  // مسیر پرونده سوژه (سوژه‌های در انتظار بررسی) باید به همان موتور انتخاب
  // رادار وصل باشد: انتخاب، شروع تدوین در پس‌زمینه و پاسخ وضعیت تولید.
  assert.ok(index.includes('import { startRadarSubjectSelection, beginRadarSubjectDrafting } from "./subject-selection.js";'));
  const patch = index.slice(index.indexOf("تأیید سوژه در پرونده سوژه باید همان لحظه تولید خبر را شروع کند"));
  assert.ok(patch.includes('if (effectiveStatus === "approved")'));
  // تغییر قالب تولید (خبر به گزارش تحلیلی) در پرونده سوژه خودش دستور تولید است؛
  // سوژه نباید در «در حال بررسی» بماند و هیچ گزارشی ساخته نشود.
  assert.ok(index.includes('const formatChanged = productionFormat !== normalizeProductionFormat(old.production_format);'));
  assert.ok(index.includes('const effectiveStatus = formatChanged && ["new","reviewing"].includes(status) ? "approved" : status;'));
  assert.ok(patch.includes("startRadarSubjectSelection(env, {"));
  assert.ok(patch.includes("beginRadarSubjectDrafting(env, { workflowId: selection.workflowId, radarItemId: selection.radarItemId })"));
  assert.ok(patch.includes('await import("./drafts.js")'));
  assert.ok(patch.includes("ctx.waitUntil(task)"));
  assert.ok(patch.includes("production = { started: true"));
  assert.ok(patch.includes("return json({ ok: true, production });"));
});

test("former banned categories enter production but need editor or admin approval to publish", () => {
  const patch = index.slice(index.indexOf("تأیید سوژه در پرونده سوژه باید همان لحظه تولید خبر را شروع کند"));
  // خطای انتخاب (از جمله دسته ممنوعه) وضعیت را برمی‌گرداند و علت را می‌رساند.
  assert.ok(patch.includes('production: { started: false, blocked: true }'));
  assert.ok(patch.includes("UPDATE story_ideas SET status=?,updated_at=? WHERE id=?"));
  // سوژه دستی بدون قلم رادار هم پیش از ساخت پرونده از طبقه‌بندی ریسک
  // می‌گذرد؛ دسته ممنوعه برای هیچ نقشی، از جمله مدیر ارشد، استثنا ندارد.
  assert.ok(patch.includes("classifyEditorialRisk({ title: idea?.title"));
  assert.ok(patch.includes("دسته پیش‌تر ممنوعه وارد تولید می‌شود و انتشارش تأیید سردبیر یا مدیر سامانه می‌خواهد"));
  assert.ok(!patch.includes("seniorManagerOverride"));
  assert.ok(!patch.includes("senior_manager_banned_topic_override"));
  assert.ok(patch.includes('risk.classification === "blocked"'));
});

test("story idea detail exposes production state to the panel", () => {
  assert.ok(index.includes("radar_item_id"));
  assert.ok(index.includes("workflow_status"));
  assert.ok(index.includes("workflow_step"));
});

test("panel approve button starts production in one click and shows feedback", () => {
  assert.ok(panel.includes('"تأیید سوژه و شروع تولید خبر"'));
  assert.ok(panel.includes('"در حال شروع تولید خبر…"'));
  assert.ok(panel.includes("تولید خبر شروع شد؛ پیش‌نویس در قالب فصل سوم در حال تدوین است."));
  assert.ok(panel.includes("تولید خبر شروع شده است"));
  assert.ok(panel.includes('"بررسی وضعیت تولید"'));
  // متن گمراه‌کننده قبلی که تولید را به ارجاع/دسترسی خبرنگار گره می‌زد حذف شده است.
  assert.ok(!panel.includes("پس از ارجاع سوژه یا دریافت دسترسی خبرنگار"));
  assert.ok(panel.includes("با تأیید سوژه، تولید خبر بلافاصله شروع می‌شود"));
});

test("manual idea form starts production immediately without radar bank", () => {
  assert.ok(panel.includes('"ثبت سوژه و شروع تولید خبر"'));
  assert.ok(panel.includes("سوژه دستی لازم نیست در بانک سوژه رادار باشد"));
  assert.ok(panel.includes('api("/api/drafts/run","POST",{article_id:articleId})'));
  assert.ok(panel.includes("برای شروع تولید، دپارتمان سوژه را انتخاب کنید."));
});
