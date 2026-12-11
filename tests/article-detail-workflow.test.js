import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
const drafts=readFileSync(new URL("../src/drafts.js",import.meta.url),"utf8");
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
const worker=readFileSync(new URL("../src/worker.js",import.meta.url),"utf8");

test("empty linked article exposes a clear automatic drafting action",()=>{
 assert.ok(panel.includes('!String(a.body||"").trim()&&![\"published\",\"corrected\",\"archived\"].includes(a.status)'));
 assert.ok(panel.includes('if(a.story_idea_id){'));
 assert.ok(panel.includes('["تولید خودکار خبر از این سوژه"]'));
 assert.ok(panel.includes('api("/api/drafts/run","POST",{article_id:a.id})'));
});

test("automatic drafting fills the existing empty article instead of creating a duplicate",()=>{
 assert.ok(drafts.includes("const articleId = item.target_article_id || uid()"));
 assert.ok(drafts.includes("UPDATE articles SET title=?,slug=?,lead=?,body=?,status='draft'"));
 assert.ok(drafts.includes("target_article.id AS target_article_id"));
 assert.ok(drafts.includes("COALESCE(TRIM(target_article.body),'')=''"));
 assert.ok(drafts.includes("const articleId = line(body.article_id,100) || null"));
 assert.ok(drafts.includes("runDrafts(env, options)"));
 assert.ok(drafts.includes("ctx.waitUntil(task)"));
 assert.ok(worker.includes('draftsFetch(request, env, ctx)'));
 assert.ok(panel.includes("articleBodyPlainText(a.body)"));
});

test("article detail exposes an explicit publication-readiness explanation",()=>{
 assert.ok(index.includes('path.match(/^\\/api\\/articles\\/([^/]+)\\/readiness$/)'));
 assert.ok(index.includes("publicationReadiness(env.DB,id,article)"));
 assert.ok(panel.includes('["بررسی موانع انتشار"]'));
 assert.ok(panel.includes('api("/api/articles/"+encodeURIComponent(a.id)+"/readiness")'));
});

test("automatic drafting never publishes the generated article",()=>{
 assert.ok(drafts.includes("status='draft'"));
 assert.ok(drafts.includes("انتشار نهایی فقط پس از تأیید انسانی"));
});

test("web drafting continues verification in the Worker background instead of skipping it",()=>{
 assert.ok(drafts.includes("const task = runDrafts(env, options)"));
 assert.ok(drafts.includes("const verification = skipBackground ? noBackground : await retryPendingVerifications"));
 assert.ok(drafts.includes("status='failed',current_step=?"));
});

test("article detail converts stored HTML paragraphs to readable plain text",()=>{
 assert.ok(panel.includes("function articleBodyPlainText(value)"));
 assert.ok(panel.includes("articleBodyPlainText(a.body)"));
});

test("automatic publishing workspace exposes only subject selection, article editing, and publication actions",()=>{
 assert.ok(panel.includes("function automaticWorkflowView(box)"));
 assert.ok(panel.includes('["انتخاب سوژه"]'));
 assert.ok(panel.includes('["ویرایش خبر"]'));
 assert.ok(panel.includes('["انتشار خبر"]'));
  assert.ok(!panel.includes("publishWorkflow("));
 assert.ok(panel.includes('if(mode==="automatic"){automaticWorkflowView(box);return;}'));
 assert.ok(panel.includes("بررسی منابع، تدوین، راستی‌آزمایی و کنترل تصویر خودکار انجام می‌شود. فقط ویرایش خبر و دستور انتشار اقدام انسانی هستند."));
});


test("radarView records selection through the shared starter and passes its workflow id to drafting",()=>{
 const legacy=panel.slice(panel.indexOf("function radarView(box)"),panel.indexOf("function automaticWorkflowView(box)"));
 assert.ok(legacy.includes('"/select","POST"'));
 assert.ok(legacy.includes("workflow_id:selection.workflowId"));
 assert.ok(!legacy.includes('"/api/publication-workflows","POST"'));
 assert.ok(!legacy.includes('"/promote"'));
 assert.ok(legacy.includes('api("/api/drafts/run","POST",{radar_item_id:item.id,workflow_id:selection.workflowId})'));
 assert.ok(legacy.includes("selection.shouldStartDraft"));
});


test("opening an empty linked article editor starts drafting and waits for persisted body text",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('if(!String(a.body||"").trim()&&a.story_idea_id'));
 assert.ok(editor.includes('api("/api/drafts/run","POST",{article_id:id})'));
 assert.ok(editor.includes('if(result.queued||Number(result.created||0)>0){pollDraft(0);return}'));
 assert.ok(editor.includes('if(String(a.body||"").trim()&&a.image_url&&a.image_source_url&&a.image_license)'));
 assert.ok(editor.includes('setTimeout(function(){pollDraft(attempt+1)},5000)'));
 assert.ok(editor.includes("submit.disabled=true"));
 assert.ok(editor.includes("submit.disabled=false"));
 assert.ok(editor.includes("تولید متن در مهلت انتظار تکمیل نشد"));
});

test("empty article body never exposes the edit action in list or detail views",()=>{
 assert.ok(panel.includes('if(canEdit&&String(a.body||"").trim()&&a.status!=="published"'));
 assert.ok(panel.includes('if(mayEdit){if(String(a.body||"").trim()&&a.image_url&&a.image_source_url&&a.image_license)card.appendChild'));
});


test("editor has an explicit bottom publish action gated by persisted text, approved stage and licensed image",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('["انتشار خبر"]'));
 assert.ok(editor.includes('a.image_url&&a.image_source_url&&a.image_license'));
 assert.ok(editor.includes('["editing","approved"].includes(a.status)'));
 assert.ok(editor.includes('{status:"published",change_note:"دستور انتشار از انتهای صفحه ویرایش خبر"}'));
});

test("editor waits for the automatic image attachment before marking an automatic draft ready",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('if(String(a.body||"").trim()&&a.image_url&&a.image_source_url&&a.image_license)'));
 assert.ok(editor.includes('action:"attach_image"'));
 assert.ok(editor.includes("startImageAttach(a)"));
});

test("automatic image retry is available without requiring a Gemini generation key",()=>{
 const handler=drafts.slice(drafts.lastIndexOf("export async function draftsFetch"));
 assert.ok(handler.indexOf('if(body.action==="attach_image"&&articleId)') < handler.indexOf('if (!env.GEMINI_API_KEY)'));
 assert.ok(handler.includes("attachRelevantImageWithResult(env,article"));
});

test("manual publication delegates to the shared workflow gate and queues manager approval instead of publishing",()=>{
 assert.ok(index.includes('import { evaluateArticlePublication } from "./workflow-core.js"'));
 assert.ok(index.includes("async function evaluatePublicationCommand(db, articleId, article, options = {})"));
 assert.ok(index.includes('return json({ok:true,status:gate.status,message,reason:gate.reason},202)'));
 assert.ok(index.includes('return json({ok:false,status:gate.status,error:message,code:gate.code},409)'));
 assert.ok(index.includes('updateWorkflow("waiting_manager","در انتظار تأیید مدیر یا سردبیر"'));
});
test("manual and bulk publish both use the same gate; Telegram failure cannot undo site publication",()=>{
 assert.ok(index.includes("const gate = await evaluatePublicationCommand(env.DB,id,{...old,title,slug,lead,body:publicationBody"));
 assert.ok(index.includes("const gate = await evaluatePublicationCommand(env.DB,id,old)"));
 assert.ok(index.includes("Published article Telegram delivery failed"));
});
test("only the article editor retains the individual publish action",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('["انتشار خبر"]'));
 assert.ok(editor.includes('result.status==="waiting_manager"'));
 assert.ok(!panel.includes('change_note:"دستور انتشار از صفحه اختصاصی خبر"'));
 assert.ok(!panel.includes('change_note:"تأیید نهایی و انتشار توسط سردبیر کل"'));
 assert.ok(!panel.includes("publishWorkflow(w,publish)"));
});

test("publication blockers remain visible in article detail and after a failed editor publish attempt",()=>{
 assert.ok(panel.includes('if(workflow.status==="blocked")'));
 assert.ok(panel.includes('if(workflow.status==="waiting_manager")'));
 assert.ok(panel.includes('generationStatus.textContent=error.message||"کنترل انتشار ناموفق بود؛ علت خطا را بررسی کنید."'));
});
