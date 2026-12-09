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
const migrationTrust=readFileSync(new URL("../migrations/0052_smart_publication_source_trust.sql",import.meta.url),"utf8");
const wrangler=readFileSync(new URL("../wrangler.toml",import.meta.url),"utf8");

test("publication home offers exactly four dedicated methods",()=>{
 const workspace=panel.slice(panel.indexOf("function publicationWorkspaceView(box)"),panel.indexOf("function appView()"));
 for(const label of ["تولید خودکار خبر","تولید دستی خبر","رادار زمان‌بندی‌شده","انتشار هوشمند"])assert.ok(workspace.includes(label),label);
 assert.ok(panel.includes("(automatic|manual|radar|smart)"));
 assert.ok(panel.includes("function workflowModeView(box,mode)"));
});

test("Telegram exposes one compact hub for the four dedicated methods",()=>{
 const menu=radar.slice(radar.indexOf("async function tgMenu"),radar.indexOf("async function tgShowDesk"));
 for(const label of ["🤖 تولید خودکار","✍️ تولید دستی","📡 رادار زمان‌بندی‌شده","🧠 انتشار هوشمند"])assert.ok(!menu.includes(label),label);
 assert.ok(menu.includes("🧭 مرکز تولید و انتشار"));
 assert.ok(radar.includes('cmd==="/publish"'));
 assert.ok(radar.includes('base+"automatic"+query'));
 assert.ok(radar.includes('base+"manual"+query'));
 assert.ok(panel.includes("تولید خودکار خبر")&&panel.includes("انتشار هوشمند"));
 assert.ok(worker.includes('pathname.startsWith("/api/publication-workflows")'));
});

test("automatic and manual workflows persist actual step progress",()=>{
 assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS publication_workflows"));
 assert.ok(smart.includes("mode,channel,status,current_step,progress,steps_json"));
 assert.ok(panel.includes("workflowRunCard(w)"));
 assert.ok(panel.includes('mode:"automatic",channel:mem("workflowChannel")||"site"'));
 assert.ok(panel.includes('mode:"manual",channel:mem("workflowChannel")||"site"'));
 assert.ok(drafts.includes("UPDATE publication_workflows SET status='waiting_user'"));
 assert.ok(smart.includes("notifyWorkflowTelegram"));
});

test("smart monitoring has its own schedule and does not replace the radar schedule",()=>{
 assert.ok(wrangler.includes('crons = ["0 * * * *", "0 5 * * *", "*/15 * * * *"]'));
 assert.ok(main.includes('controller.cron === "*/15 * * * *"'));
 assert.ok(main.includes("runSmartPublicationMonitor(env)"));
});

test("smart publishing uses independent sources, manager policy and claim verification",()=>{
 for(const table of ["smart_publication_policies","smart_publication_sources","smart_publication_items"])assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS "+table));
 assert.ok(migrationTrust.includes("is_trusted"));
 assert.ok(migrationTrust.includes("ALTER TABLE article_sources ADD COLUMN smart_source_id"));
 assert.ok(smart.includes("matchSmartItems"));
 assert.ok(smart.includes("verifyArticleClaims"));
 assert.ok(smart.includes("Number(policy.auto_publish)===1"));
 assert.ok(smart.includes("status='manager_review'"));
 assert.ok(smart.includes("status='blocked'"));
 assert.ok(smart.includes("trustedSourceAssessment"));
 assert.ok(smart.includes("canAutoPublish"));
 assert.ok(smart.includes("checkSmartPolicyCompliance"));
 assert.ok(smart.includes("manager_trusted"));
});

test("smart sensitive stories cannot bypass manager approval or final human review",()=>{
 assert.ok(smart.includes('risk.classification==="manager_review"'));
 assert.ok(smart.includes('queueStatus==="manager_review"'));
 assert.ok(smart.includes("status='waiting_manager'"));
 assert.ok(radar.includes('smartFlow&&decision==="approve"'));
 assert.ok(radar.includes("status='awaiting_final_review'"));
 assert.ok(smart.includes('const finalStatus=publish?"published":"approved"'));
});
