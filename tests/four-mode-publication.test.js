import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const worker=readFileSync(new URL("../src/worker.js",import.meta.url),"utf8");
const main=readFileSync(new URL("../src/main.js",import.meta.url),"utf8");
const radar=readFileSync(new URL("../src/radar.js",import.meta.url),"utf8");
const selection=readFileSync(new URL("../src/subject-selection.js",import.meta.url),"utf8");
const drafts=readFileSync(new URL("../src/drafts.js",import.meta.url),"utf8");
const smart=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");
const migration=readFileSync(new URL("../migrations/0051_four_mode_publication.sql",import.meta.url),"utf8");
const wrangler=readFileSync(new URL("../wrangler.toml",import.meta.url),"utf8");

test("publication home is one تولید خبر page; legacy modes alias to it and smart is settings",()=>{
 const workspace=panel.slice(panel.indexOf("function publicationWorkspaceView(box)"),panel.indexOf("function appView()"));
 for(const label of ["تولید خبر","ثبت خبر دستی"])assert.ok(workspace.includes(label),label);
 assert.ok(workspace.includes("automaticWorkflowView(box,automation)"));
 assert.ok(panel.includes("(automatic|manual|radar|smart)"));
 assert.ok(panel.includes('if(mode!=="smart"){publicationWorkspaceView(box);return}'));
 assert.ok(panel.includes("تنظیمات انتشار هوشمند"));
 assert.ok(panel.includes("function workflowModeView(box,mode)"));
});

test("Telegram exposes تولید خبر with production/manual aliases and smart settings",()=>{
 const menu=radar.slice(radar.indexOf("async function tgMenu"),radar.indexOf("async function tgShowDesk"));
 assert.ok(menu.includes("📰 تولید خبر"));
 assert.ok(menu.includes("async function tgShowPublicationCenter"));
 for(const mode of ["automatic","manual","smart"])assert.ok(menu.includes(mode+"?channel=telegram"),mode);
 assert.ok(!menu.includes('radar?channel=telegram'));
 for(const label of ["تولید خبر","ثبت خبر دستی","تنظیمات انتشار هوشمند"])assert.ok(menu.includes(label),label);
 assert.ok(radar.includes('menuText==="📰 مرکز تولید و انتشار خبر"'),"old menu text remains an alias");
 assert.ok(worker.includes('pathname.startsWith("/api/publication-workflows")'));
});

test("automatic and manual workflows persist actual step progress",()=>{
 assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS publication_workflows"));
 assert.ok(smart.includes("mode,channel,status,current_step,progress,steps_json"));
 assert.ok(panel.includes("workflowRunCard(w)"));
 assert.ok(panel.includes('"/select","POST"'));
 assert.ok(selection.includes("status=?"));
 assert.ok(panel.includes('mode:"manual",channel:mem("workflowChannel")||"site"'));
 assert.ok(drafts.includes('managerApprovalRequired?"waiting_manager":"waiting_user"'));
});

test("automatic publication starts from the searchable paginated radar bank",()=>{
 const view=panel.slice(panel.indexOf("function automaticWorkflowView(box,sharedControls)"),panel.indexOf("function workflowModeView"));
 assert.ok(view.includes("بانک سوژه‌ها و رادار خبری"));
 assert.ok(view.includes("/api/radar/items?active=1&limit=100&offset="));
 assert.ok(view.includes("جست‌وجو در عنوان و خلاصه سوژه‌ها"));
 assert.ok(view.includes("بارگذاری سوژه‌های بیشتر"));
 assert.ok(view.includes("انتخاب سوژه"));
});

test("automatic mode exposes only subject selection, news editing and publication actions",()=>{
 const view=panel.slice(panel.indexOf("function automaticWorkflowView(box,sharedControls)"),panel.indexOf("function workflowModeView"));
 assert.ok(view.includes("انتخاب سوژه"));
 assert.ok(panel.includes("تأیید نهایی و انتشار"));
 assert.ok(view.includes("انتشار"));
 for(const label of ["لغو گردش","اجرای مجدد","حذف گردش"])assert.ok(!view.includes(label),label);
 assert.ok(panel.includes("workflow_id:selection.workflowId"),"the shared selection response ID must be attached to draft generation");
 assert.ok(smart.includes('method==="DELETE"'));
 assert.ok(smart.includes('["cancelled","blocked","failed","completed"].includes(old.status)'));
 // کوئری گردش با پیوند مقاله/سوژه دامنه مالکیت را هم می‌سنجد؛ گردش
 // دیگران فقط برای مدیر یا صاحب پرونده/دپارتمان باز است.
 assert.ok(drafts.includes("SELECT w.id,w.actor_user_id,w.mode,w.status,w.radar_item_id,w.article_id,w.updated_at,json_extract(w.input_json,'$.stop_code') AS stop_code,a.desk_id AS article_desk_id,a.author_id AS article_author_id,si.desk_id AS story_desk_id,si.created_by AS story_created_by,si.title AS story_title,si.summary AS story_summary,json_extract(w.input_json,'$.manual_subject_research') AS manual_subject_research FROM publication_workflows w LEFT JOIN articles a ON a.id=w.article_id LEFT JOIN story_ideas si ON si.id=w.story_idea_id WHERE w.id=?"));
 assert.ok(drafts.includes("const workflowOwn=manager||w?.actor_user_id===actor.id||canRunDrafts(actor,"));
 assert.ok(drafts.includes("workflow_id"));
 assert.ok(drafts.includes("workflowActive"));
 assert.ok(drafts.includes("suppressTelegramNotificationForRadarItemId:body.retry_of?radarItemId:null"));
 assert.ok(panel.includes('cancelled:"لغوشده"'));
});

test("automatic draft workflow records real stages and never leaves empty runs at the initial progress",()=>{
 assert.ok(drafts.includes("بررسی منابع مکمل"));
 assert.ok(drafts.includes("تدوین خبر"));
 assert.ok(drafts.includes("کنترل تصویر"));
 assert.ok(drafts.includes("سوژه برای تدوین آماده نیست یا پرونده آن قبلاً ایجاد شده است"));
 assert.ok(drafts.includes("سقف روزانه تولید خبر تکمیل شده است"));
 assert.ok(drafts.includes("Number(result?.created||0)===0"));
 assert.ok(drafts.includes("steps_json=?,updated_at=? WHERE radar_item_id=? AND mode='automatic' AND status='in_progress' AND (? IS NULL OR id=?)"));
 assert.ok(drafts.includes('automaticWorkflowStepRows(1,"blocked")'));
 assert.ok(drafts.includes('automaticWorkflowStepRows(1,state)'));
 assert.ok(panel.includes('statusLabels[w.status]||"نامشخص"'));
 assert.ok(!panel.includes('[(w.current_step||"در حال پردازش")+" · "+fa(w.progress||0)+"٪"]'));
 assert.ok(smart.includes("a.title AS article_title,a.status AS article_status,a.slug AS article_slug,a.created_at AS article_created_at,a.published_at AS article_published_at,a.desk_id AS article_desk_id"));
});

test("smart monitoring has its own schedule and does not replace the radar schedule",()=>{
 assert.ok(wrangler.includes('crons = ["0 * * * *", "0 */3 * * *", "*/15 * * * *", "* * * * *"]'));
 assert.ok(main.includes('controller.cron === "0 * * * *"'));
 assert.ok(main.includes('runScheduledEditorialCycle(controller, env, { radar: true, drafts: false })'));
 assert.ok(main.includes('runScheduledEditorialCycle(controller, env, { radar: false, drafts: true })'));
 assert.ok(main.includes('controller.cron === "*/15 * * * *"'));
 assert.ok(main.includes("runSmartPublicationMonitor(env)"));
});

test("scheduled draft processing continues when the hourly radar fails",()=>{
 const cycle=worker.slice(worker.indexOf("export async function runScheduledEditorialCycle"));
 assert.ok(cycle.includes("result = await runRadar(env);"));
 assert.ok(cycle.includes("drafts = await runDrafts(env);"));
 assert.ok(cycle.includes("پردازش سوژه‌های انتخاب‌شده ادامه می‌یابد"));
});

test("automatic workflows blocked only by the daily draft cap resume on the next scheduled run",()=>{
 const runDrafts=drafts.slice(drafts.indexOf("export async function runDrafts"),drafts.indexOf("export async function draftsFetch"));
 assert.ok(runDrafts.includes("status='blocked' AND (current_step='سقف روزانه تولید خبر تکمیل شده است' OR json_extract(input_json,'$.stop_code')='DAILY_DRAFT_LIMIT')"));
 assert.ok(runDrafts.includes("SET status='in_progress',current_step='بررسی منابع مکمل',progress=?"));
 assert.ok(runDrafts.includes("AND NOT EXISTS (SELECT 1 FROM articles a JOIN radar_items i ON i.story_idea_id=a.story_idea_id"));
});

test("smart publishing uses independent sources, manager policy and claim verification",()=>{
 for(const table of ["smart_publication_policies","smart_publication_sources","smart_publication_items"])assert.ok(migration.includes("CREATE TABLE IF NOT EXISTS "+table));
 assert.ok(smart.includes("matchSmartItems"));
 assert.ok(smart.includes("verifyArticleClaims"));
 assert.ok(smart.includes("auto_publish"));
 assert.ok(!smart.includes("notifySmartPublication"));
 assert.ok(smart.includes("status='manager_review'"));
 assert.ok(smart.includes("status='blocked'"));
 assert.ok(smart.includes("trustedSourceAssessment"));
});

test("smart workflows retain manager holds and use authorized shared publication gate",()=>{
 assert.ok(smart.includes('risk.classification==="manager_review"'));
 assert.ok(smart.includes('queueStatus==="manager_review"'));
 assert.ok(smart.includes("status='waiting_manager'"));
 assert.ok(radar.includes('smartFlow&&decision==="approve"'));
 assert.ok(radar.includes("status='awaiting_final_review'"));
 assert.ok(smart.includes('else finalStatus="approved"'));
 assert.ok(smart.includes("publishAutomaticArticle(env"));
 assert.ok(smart.includes("p.auto_publish=1"));
 assert.ok(!smart.includes("UPDATE articles SET status='published'"));
});

test("Telegram editorial queues expose direct links to the corresponding case files",()=>{
 const flow=radar.slice(radar.indexOf("async function tgShowFlow"),radar.indexOf("export async function setupTelegramBot"));
 assert.ok(flow.includes('WHERE q.status=\'manager_review\''));
 assert.ok(flow.includes('WHERE q.status=\'awaiting_fact_check\''));
 assert.ok(flow.includes('بازکردن پرونده برای تصمیم'));
 assert.ok(flow.includes('بازکردن پرونده بازبینی'));
 assert.ok(flow.includes('پیگیری پرونده'));
 assert.ok(flow.includes('https://faslesevom.ir/panel/articles/'));
 assert.ok(flow.includes('اقدام لازم: مدیر یا سردبیر باید پرونده را باز کند'));
});

test("explicit subject selection is exempt from the daily cap and duplicate subjects are prevented",()=>{
 const create=smart.slice(smart.indexOf('if(path==="/api/publication-workflows"&&method==="POST")'),smart.indexOf('const deleteWorkflow='));
 assert.ok(!create.includes("DAILY_DRAFT_LIMIT_REACHED"),"a user's explicit selection must never be rejected by the daily cap");
 assert.ok(!create.includes("DRAFT_DAILY_LIMIT"));
 assert.ok(create.indexOf("existing:true")<create.indexOf("INSERT INTO publication_workflows"),"an existing workflow must be returned before creating new work");
 assert.ok(create.includes("WHERE (?='' OR NOT EXISTS (SELECT 1 FROM publication_workflows WHERE mode='automatic' AND radar_item_id=?))"),"workflow insertion must be idempotent per radar subject");
 assert.ok(create.includes("existing:true"),"duplicate selections must reuse the existing workflow instead of creating another");
 assert.ok(create.includes("radar_item_id"),"automatic workflow must be bound to its selected radar subject");
});

test("automatic workflow stage progress has one canonical seven-stage calculation and separate stop reason",()=>{
 assert.ok(smart.includes("function automaticWorkflowState(activeIndex,status="));
 assert.ok(smart.includes("Math.round((Math.max(0,Math.min(activeIndex,AUTOMATIC_WORKFLOW_STEPS.length))/AUTOMATIC_WORKFLOW_STEPS.length)*100)"));
 assert.ok(drafts.includes("function automaticWorkflowProgress(activeIndex)"));
 assert.ok(drafts.includes("'$.stop_reason'"));
 assert.ok(drafts.includes("'$.stop_code','DAILY_DRAFT_LIMIT'"));
 assert.ok(drafts.includes("current_step='بررسی منابع مکمل',progress=?"),"daily-limit status must retain the actual stage instead of replacing it with the reason");
});

test("automatic subject selection records stage one once and hands its workflow ID to drafting",()=>{
 const view=panel.slice(panel.indexOf("function automaticWorkflowView(box,sharedControls)"),panel.indexOf("function workflowModeView"));
 const start=view.slice(view.indexOf("function startWorkflow(item,button)"),view.indexOf("search.addEventListener"));
 assert.ok(start.includes("selectSubject(item.id,workflowInput)"));
 assert.ok(panel.includes("workflow_id:selection.workflowId"));
 assert.ok(start.includes("out.selection.shouldStartDraft"));
 assert.ok(!start.includes("confirm("));
 assert.ok(!start.includes('"/api/publication-workflows","POST"'));
 assert.ok(!start.includes('"/promote"'));
 assert.ok(!start.includes('"PATCH"'));
 assert.ok(selection.includes("selection_stage: ARTICLE_WORKFLOW_STAGES.SELECT_SUBJECT"));
 assert.ok(selection.includes("selection_status: ARTICLE_WORKFLOW_STATUS.SELECTED"));
 assert.ok(selection.includes("selected_from: selectedFrom"));
 assert.ok(selection.includes("selected_at: selectedAt"));
 assert.ok(selection.includes("beginRadarSubjectDrafting"));
});

test("automatic verification and final review retain their actual stage and show a separate stop reason",()=>{
 assert.ok(drafts.includes("current_step='بازبینی نهایی',progress=?"));
 assert.ok(drafts.includes("current_step='راستی‌آزمایی ادعاها',progress=?"));
 assert.ok(drafts.includes("automaticWorkflowProgress(5)"));
 assert.ok(drafts.includes("automaticWorkflowProgress(4)"));
 assert.ok(smart.includes("w.input_json"));
 assert.ok(panel.includes("function workflowStopReason(w)"));
 assert.ok(panel.includes("\"علت توقف: \"+workflowStopReason(w)"));
});
