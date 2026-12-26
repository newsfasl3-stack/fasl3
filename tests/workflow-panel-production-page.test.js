import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
const workflows=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");
const radar=readFileSync(new URL("../src/radar.js",import.meta.url),"utf8");
const between=(src,a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)+a.length));

test("one production page: shared controls, radar bank and manual input, no four-card hub",()=>{
 const workspace=between(panel,"function publicationWorkspaceView(box)","function appView()");
 assert.ok(workspace.includes('"تولید خبر"'));
 assert.ok(workspace.includes("var automation=publicationAutomationControls()"));
 assert.ok(workspace.includes("automaticWorkflowView(box,automation)"));
 assert.ok(workspace.includes('["ثبت خبر دستی"]'));
 assert.ok(workspace.includes('mode:"manual",channel:mem("workflowChannel")||"site",input:workflowInput'));
 assert.ok(!workspace.includes("assignmentsView"));
 assert.ok(!workspace.includes("گردش‌های دستی اخیر"));
 assert.ok(!panel.includes("بازگشت به انتخاب روش"));
 assert.ok(!panel.includes("مرکز تولید و انتشار خبر"));
});

test("three publish choices with required future schedule and preserved permission label",()=>{
 const controls=between(panel,"function publicationAutomationControls()","function workflowPublicationNote");
 for(const label of ["فقط پیش‌نویس","انتشار خودکار پس از کنترل‌ها","اجازه انتشار خودکار پس از عبور از کنترل نهایی","انتشار در زمان مشخص"])assert.ok(controls.includes(label),label);
 assert.ok(controls.includes('type:"radio"'));
 assert.ok(controls.includes("زمان انتشار الزامی است"));
 assert.ok(controls.includes("زمان انتشار باید در آینده باشد"));
 assert.ok(controls.includes('return {auto_publish:true,publication_mode:"scheduled",scheduled_publish_at:target.toISOString(),production_format:formatField.value()}'));
 assert.ok(controls.includes('return {auto_publish:true,publication_mode:"automatic",scheduled_publish_at:null,production_format:formatField.value()}'));
 assert.ok(panel.includes('return {auto_publish:false,publication_mode:"after_verification",scheduled_publish_at:null,production_format:format==="analytical_report"?"analytical_report":"news"}'));
});

test("queue nav group, no tab collapse, gated manager queue and smart settings",()=>{
 assert.ok(panel.includes('label:"صف‌های تحریریه",items:["articles","ideas","radar","factcheck","finalapproval","editorialreview"]'));
 // صف مدیر فقط برای مدیران تحریریه (پنج نقش) در منوی هم‌خوان سرور است.
 assert.ok(panel.includes('if(hasRole(EDITORIAL_MANAGER_ROLES))queue.push(["editorialreview","صف مدیر"])'));
 assert.ok(panel.includes('var EDITORIAL_MANAGER_ROLES=["admin","development_manager","media_manager","chief_editor","managing_director"]'));
 assert.ok(panel.includes('items:["analytics","ai-usage","organization","smart"]'));
 assert.ok(panel.includes('["smart","تنظیمات انتشار هوشمند"]'));
 assert.ok(!panel.includes('["ideas","radar","articles","factcheck","finalapproval","editorialreview"].indexOf(tab)'));
 assert.ok(!panel.includes('["ideas","radar","articles","factcheck","finalapproval","editorialreview"].indexOf(t)'));
 assert.ok(panel.includes('if(page.type==="workflow")return page.mode==="smart"?"smart":"publication"'));
});

test("manager counter in dashboard summary both branches, badge cache and metric link",()=>{
 assert.equal((index.match(/manager_review:\+m/g)||[]).length,2);
 assert.ok(index.includes("qq.status='manager_review' AND (aa.id IS NULL OR aa.status NOT IN ('published','corrected','archived'))"));
 assert.ok(panel.includes("S.managerReviewCount"));
 assert.ok(panel.includes('"صف مدیر",s.manager_review,"editorialreview"'));
});

test("unified selectSubject, explicit draft-only default, no selection confirms",()=>{
 assert.equal((panel.match(/function selectSubject\(id,input\)/g)||[]).length,1);
 assert.ok(panel.includes("selectSubject(item.id,workflowInput)"));
 assert.equal((panel.match(/selectSubject\(item\.id,draftOnlyPublicationInput\((?:approveFormat|resumeFormat)\.value\(\)\)\)/g)||[]).length,2);
 assert.ok(panel.includes("await selectSubject(id,draftOnlyPublicationInput(batchFormat.value()))"));
 for(const gone of ["این سوژه انتخاب شود؟","گردش ثبت‌شده این سوژه ادامه یابد؟","این سوژه برای ورود به گردش خبر فصل سوم انتخاب شود؟","مرحله اول برای ","این مورد رد و از مسیر تولید مطلب خارج شود؟","این سوژه رد شود؟"])assert.ok(!panel.includes(gone),gone);
 // publish/archive/delete/backfill confirms remain; reject is instant, no confirm
 for(const kept of ["در حال انتشار خبر…","این خبر از انتشار خارج و به بایگانی منتقل شود؟","حذف دائمی این خبر انجام شود؟","فقط خبرهای منتشرشده‌ای که هنوز به تلگرام فرستاده نشده‌اند"])assert.ok(panel.includes(kept),kept);
});

test("batch checkbox counter redraws without full rerender",()=>{
 assert.ok(panel.includes("batchButtonRef=batchButton"));
 assert.ok(panel.includes('batchButtonRef.textContent="تدوین خبرهای انتخاب‌شده ("+fa(n)+") و مشاهده متن"'));
});

test("polling timer stored in state, cleared on render, backoff, only while in progress",()=>{
 assert.ok(panel.includes("workflowTimer:null"));
 assert.ok(panel.includes("if(S.workflowTimer){clearTimeout(S.workflowTimer);S.workflowTimer=null}"));
 assert.ok(!panel.includes("setInterval(loadRuns"));
 assert.ok(panel.includes('rows.some(function(w){return w.status==="in_progress"})'));
 assert.ok(panel.includes("pollDelay=pollDelay<15000?15000:30000"));
 assert.ok(workflows.includes("a.status AS article_status"));
 assert.ok(!workflows.includes("w.steps_json,w.input_json,w.actor_user_id,w.telegram_chat_id"));
});

test("stuck workflow cards expose the right next action",()=>{
 const card=between(panel,"function workflowRunCard(w)","function draftOnlyPublicationInput");
 assert.ok(card.includes('w.status==="waiting_manager"'));
 assert.ok(card.includes('openPage("editorialreview","view")'));
 assert.ok(card.includes('["image_blocked","blocked","failed","cancelled"].includes(w.status)'));
 assert.ok(card.includes('["ویرایش خبر"]'));
 assert.ok(card.includes('["تأیید نهایی و انتشار"]'));
 assert.ok(card.includes('["بازتولید خبر"]'));
 assert.ok(card.includes('"علت توقف: "+workflowStopReason(w)'));
});

test("single-PATCH publish and dirty lock until save plus reverify",()=>{
 const editor=between(panel,"function articleEditorView(box,id)","function articleBodyPlainText");
 assert.ok(editor.includes('api("/api/articles/"+encodeURIComponent(id),"PATCH",{status:"published",explicit_publish:true})'));
 assert.ok(!editor.includes("ذخیره ویرایش پیش از دستور انتشار"));
 assert.ok(editor.includes("function editorDirty()"));
 assert.ok(editor.includes("انتشار تا ذخیره ویرایش و راستی‌آزمایی دوباره غیرفعال است"));
 assert.ok(editor.includes("var textChanged="));
 assert.ok(editor.includes('action:"reverify_article"'));
 assert.ok(!editor.includes('mem("returnWorkflowMode")==="automatic"&&(title.value'));
});

test("dual approval slots UI, per-actor label, media view-only, no global drafts run",()=>{
 const queue=between(panel,"function editorialReviewView(box)","function publicationWorkspaceView");
 assert.ok(queue.includes("x.chief_decision_name"));
 assert.ok(queue.includes("x.site_manager_decision_name"));
 assert.ok(queue.includes('"تأیید سردبیر"'));
 assert.ok(queue.includes('"تأیید مدیر ارشد (مدیر سایت)"'));
 assert.ok(queue.includes("disabled:!actorSlot"));
 assert.ok(queue.includes("مدیر رسانه صف را می‌بیند"));
 assert.ok(queue.includes("d.pending_slot"));
 assert.ok(!queue.includes('api("/api/drafts/run"'));
});

test("department approval button from readiness with contradicted warning",()=>{
 const editor=between(panel,"function articleEditorView(box,id)","function articleBodyPlainText");
 assert.ok(editor.includes('["تأیید تحریریه دبیر دپارتمان"]'));
 assert.ok(editor.includes("ea.eligible&&!state.ready"));
 assert.ok(editor.includes('"/editorial-approval","POST",{}'));
 assert.ok(editor.includes("ea.approved_by"));
 assert.ok(editor.includes("contradicted"));
 assert.ok(editor.includes('queueLinkBtn.dataset.target="editorialreview"'));
 assert.ok(editor.includes('queueLinkBtn.dataset.target="factcheck"'));
});

test("telegram labels follow new structure and old menu text still works",()=>{
 assert.ok(radar.includes('text:"📰 تولید خبر"'));
 assert.ok(radar.includes('text:"🧠 تنظیمات انتشار هوشمند"'));
 assert.ok(radar.includes('menuText==="📰 مرکز تولید و انتشار خبر"'));
 assert.ok(!radar.includes("رادار زمان‌بندی‌شده"));
});
