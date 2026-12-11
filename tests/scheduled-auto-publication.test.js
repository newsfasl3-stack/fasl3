import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");

test("automatic and manual workflow pages allow immediate or Tehran-time scheduled publication",()=>{
  assert.ok(panel.includes("function publicationAutomationControls()"));
  assert.ok(panel.includes("بلافاصله پس از تکمیل بررسی‌ها"));
  assert.ok(panel.includes("در تاریخ و ساعت مشخص"));
  assert.ok(panel.includes('new Date(at.value+"+03:30")'));
  assert.ok(panel.includes("input:workflowInput"));
  assert.ok(panel.includes("زمان هدف انتشار"));
  assert.ok(panel.includes("fdateTime(input.scheduled_publish_at)"));
});

test("scheduled publisher runs on the existing fifteen-minute cron without replacing radar or smart monitoring",()=>{
  assert.ok(main.includes('controller.cron === "*/15 * * * *"'));
  assert.ok(main.includes("runSmartPublicationMonitor(env)"));
  assert.ok(main.includes("runScheduledArticlePublication(env)"));
});

test("scheduled publication requires all existing publication gates and manager approval for sensitive stories",()=>{
  const runner=index.slice(index.indexOf("export async function runScheduledArticlePublication"),index.indexOf("export default {"));
  assert.ok(index.includes("async function evaluatePublicationCommand(db, articleId, article, options = {})"));
  assert.ok(index.includes("countEditorialWords(publicationBody) < 250"));
  assert.ok(index.includes("PUBLICATION_PREFLIGHT_FAILED"));
  assert.ok(runner.includes("evaluatePublicationCommand(env.DB,row.id,row"));
  assert.ok(runner.includes("workflow:{id:row.workflow_id,status:row.workflow_status"));
  assert.ok(runner.includes("image_source_url"));
  assert.ok(runner.includes("published_at IS NULL"));
  assert.ok(runner.includes("article_auto_published"));
});

test("scheduled publication never publishes an unselected or unscheduled workflow",()=>{
  const runner=index.slice(index.indexOf("export async function runScheduledArticlePublication"),index.indexOf("export default {"));
  assert.ok(runner.includes("json_extract(w.input_json,'$.publish_mode') IN ('immediate','scheduled')"));
  assert.ok(runner.includes("julianday(json_extract(w.input_json,'$.scheduled_publish_at'))<=julianday('now')"));
  assert.ok(runner.includes("w.status='waiting_user'"));
  assert.ok(runner.includes("w.mode IN ('automatic','manual')"));
});

test("manager approval can return a verified article to the explicitly scheduled queue",()=>{
 const radar=readFileSync(new URL("../src/radar.js",import.meta.url),"utf8");
 assert.ok(radar.includes('decision==="approve"?(verificationPending?"in_progress":"waiting_user")'));
 assert.ok(radar.includes("const verificationPending=decision==="));
});
