import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const workflows=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");

test("bulk cleanup endpoint remains manager-only and targets only failed automatic workflows",()=>{
 const route=workflows.slice(workflows.indexOf('/api/publication-workflows/failed-automatic'),workflows.indexOf('if(path==="/api/publication-workflows"&&method==="POST")'));
 assert.ok(route.includes('method==="DELETE"'));
 assert.ok(route.includes("if(!manager(actor))"));
 assert.ok(route.includes("mode='automatic' AND status='failed'"));
 assert.ok(route.includes("'published','corrected','archived'"));
 assert.ok(route.includes("deleted:Number(result.meta?.changes||0)"));
});

test("automatic workflow panel omits cleanup controls and run card shows one next action",()=>{
 const view=panel.slice(panel.indexOf("function automaticWorkflowView(box,sharedControls)"),panel.indexOf("function workflowModeView"));
 const card=panel.slice(panel.indexOf("function workflowRunCard(w)"),panel.indexOf("function draftOnlyPublicationInput"));
 assert.ok(!view.includes("پاک‌سازی گردش‌های ناموفق"));
 assert.ok(!view.includes('/api/publication-workflows/failed-automatic'));
 assert.ok(card.includes('["waiting_user","ready_to_publish","approved"].includes(w.status)'));
 assert.ok(card.includes('["تأیید نهایی و انتشار"]'));
 assert.ok(!view.includes('["ویرایش و انتشار"]'));
});

test("stopped article-list cards retain the three-stage indicator and one edit action",()=>{
 const list=panel.slice(panel.indexOf("function articlesView(box)"),panel.indexOf("function articleEditorView(box,id)"));
 assert.ok(list.includes("stopped=workflowIsStopped(w)"));
 assert.ok(list.includes('else if(stopped&&!(awaiting&&!sensitive&&workflowStopReason(w).indexOf("دو منبع")>=0))'));
 assert.ok(list.includes('["علت توقف: "+workflowStopReason(w)]'));
 assert.ok(list.includes("شرط دو منبع فقط برای انتشار خودکار است"));
 assert.ok(list.includes("card.appendChild(articleThreeStageProgressView(a,w))"));
 // متن زیر حداقل ویرایشگر باز نمی‌کند؛ فقط تولید مجدد دارد.
 assert.ok(list.includes("else if(canEdit&&!terminal&&!isBelowMinimum(a))"));
 assert.equal((list.match(/\[\"ویرایش خبر\"\]/g)||[]).length,2); // منتشرشده/منتشرنشده، متقابلاً انحصاری
 assert.ok(!list.includes('[\"انتشار\"]'));
});

test("stopped workflow cards show reason and next action, without progress",()=>{
 const card=panel.slice(panel.indexOf("function workflowRunCard(w)"),panel.indexOf("function publicationAutomationControls()"));
 assert.ok(card.includes("if(workflowIsStopped(w))"));
 assert.ok(card.includes('["علت توقف: "+workflowStopReason(w)]'));
 assert.ok(card.includes("return card;"));
 assert.ok(card.includes('["رفتن به صف مدیر"]'));
 assert.ok(card.indexOf("return card;")<card.indexOf("unifiedEditorialProgress"));
});

test("article detail does not duplicate the edit action with a second edit-and-publish button",()=>{
 const detail=panel.slice(panel.indexOf("function articleDetailView(box,id)"),panel.indexOf("function factCheckView(box)"));
 assert.ok(detail.includes('["ویرایش خبر"]'));
 assert.ok(!detail.includes('["ویرایش و انتشار"]'));
});
