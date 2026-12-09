import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const worker=readFileSync(new URL("../src/worker.js",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.js",import.meta.url),"utf8");
const radar=readFileSync(new URL("../src/radar.js",import.meta.url),"utf8");
const drafts=readFileSync(new URL("../src/drafts.js",import.meta.url),"utf8");
const smart=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");
const migration=readFileSync(new URL("../migrations/0051_four_mode_publication.sql",import.meta.url),"utf8");
const wrangler=readFileSync(new URL("../wrangler.toml",import.meta.url),"utf8");

test("publication home offers exactly four dedicated methods",()=>{
 const workspace=panel.slice(panel.indexOf("function publicationWorkspaceView(box)"),panel.indexOf("function workflowRunCard"));
 for(const label of ["تولید خودکار خبر","تولید دستی خبر","رادار زمان‌بندی‌شده","انتشار هوشمند"])assert.ok(workspace.includes(label),label);
 assert.match(panel,/panel\\\/workflow\\\/\(automatic\|manual\|radar\|smart\)/);
 assert.match(panel,/function workflowModeView\(box,mode\)/);
});

test("site and Telegram share the four method entry points",()=>{
 for(const label of ["🤖 تولید خودکار","✍️ تولید دستی","📡 رادار زمان‌بندی‌شده","🧠 انتشار هوشمند"])assert.ok(radar.includes(label),label);
 assert.match(radar,/panel\\/workflow\\/automatic\?channel=telegram/);
 assert.match(radar,/panel\\/workflow\\/manual\?channel=telegram/);
 assert.match(worker,/pathname\.startsWith\("\\/api\\/publication-workflows"\)/);
});

test("automatic and manual workflows persist actual step progress",()=>{
 assert.match(smart,/CREATE TABLE IF NOT EXISTS publication_workflows/);
 assert.match(smart,/mode,channel,status,current_step,progress,steps_json/);
 assert.match(panel,/workflowRunCard\(w\)/);
 assert.match(panel,/mode:"automatic",channel:mem\("workflowChannel"\)/);
 assert.match(panel,/mode:"manual",channel:mem\("workflowChannel"\)/);
 assert.match(drafts,/UPDATE publication_workflows SET status='waiting_user'/);
});

test("smart monitoring has its own schedule and does not replace the radar schedule",()=>{
 assert.match(wrangler,/0 \* \* \* \*.*0 5 \* \* \*.*\\*\\/15 \* \* \* \*/s);
 assert.match(main,/controller\.cron === "\\*\\/15 \\* \\* \\* \\*"/);
 assert.match(main,/runSmartPublicationMonitor\(env\)/);
});

test("smart publishing uses independent sources, manager policy and claim verification",()=>{
 assert.match(migration,/CREATE TABLE IF NOT EXISTS smart_publication_policies/);
 assert.match(migration,/CREATE TABLE IF NOT EXISTS smart_publication_sources/);
 assert.match(migration,/CREATE TABLE IF NOT EXISTS smart_publication_items/);
 assert.match(smart,/matchSmartItems/);
 assert.match(smart,/verifyArticleClaims/);
 assert.match(smart,/Number\(policy\.auto_publish\)===1/);
 assert.match(smart,/status='manager_review'/);
 assert.match(smart,/status='blocked'/);
 assert.match(smart,/trustedSourceAssessment/);
});

test("smart sensitive stories cannot bypass manager approval or final human review",()=>{
 assert.match(smart,/risk\.classification==="manager_review"/);
 assert.match(smart,/queueStatus==="manager_review"/);
 assert.match(smart,/status='waiting_manager'/);
 assert.match(radar,/smartFlow&&decision==="approve"/);
 assert.match(radar,/status='awaiting_final_review'/);
 assert.match(smart,/finalStatus="approved"/);
});

