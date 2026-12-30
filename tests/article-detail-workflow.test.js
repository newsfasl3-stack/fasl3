import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateArticleWorkflowState } from "../src/workflow-core.js";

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
 assert.ok(index.includes("publicationReadiness(env.DB,id,article,{editorialApproval:editorialPath,manualSubjectLead:approvalContext.manualSubjectLead})"));
 assert.ok(panel.includes('["بررسی موانع انتشار"]'));
 assert.ok(panel.includes('api("/api/articles/"+encodeURIComponent(a.id)+"/readiness")'));
});

test("automatic drafting publishes immediately only with recorded authorization through the shared gate",()=>{
 assert.ok(drafts.includes("status='draft'"));
 assert.ok(drafts.includes("workflowInput.auto_publish === true"));
 assert.ok(drafts.includes("publishAutomaticArticle(env, { articleId: row.id, workflowId: workflow.id })"));
 assert.ok(!drafts.includes("runAutoPublication"));
 assert.ok(!drafts.includes("autoPublishVerifiedArticles"));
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
 assert.ok(panel.includes("function automaticWorkflowView(box,sharedControls)"));
 assert.ok(panel.includes('["انتخاب سوژه"]'));
 assert.ok(panel.includes('["ویرایش خبر"]'));
 assert.ok(panel.includes('["انتشار خبر"]'));
 assert.ok(panel.includes('if(mode!=="smart"){publicationWorkspaceView(box);return}'));
 assert.ok(panel.includes("بررسی منابع، تدوین، راستی‌آزمایی و کنترل تصویر خودکار انجام می‌شود. فقط ویرایش خبر و دستور انتشار اقدام انسانی هستند."));
});


test("radarView records selection through the shared starter and passes its workflow id to drafting",()=>{
 const legacy=panel.slice(panel.indexOf("function radarView(box)"),panel.indexOf("function telegramView(box)"));
 assert.ok(legacy.includes("selectSubject(item.id,draftOnlyPublicationInput(approveFormat.value()))"));
 assert.ok(panel.includes("workflow_id:selection.workflowId"));
 assert.ok(!legacy.includes('"/api/publication-workflows","POST"'));
 assert.ok(!legacy.includes('"/promote"'));
 assert.ok(panel.includes('api("/api/drafts/run","POST",{radar_item_id:id,workflow_id:selection.workflowId})'));
 assert.ok(legacy.includes("out.selection.shouldStartDraft"));
 assert.ok(!legacy.includes("این سوژه برای ورود به گردش"));
});


test("opening an empty linked article editor starts drafting and waits for persisted body text",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('if(!String(a.body||"").trim()&&a.story_idea_id'));
 assert.ok(editor.includes('api("/api/drafts/run","POST",{article_id:id,radar_item_id:a.radar_item_id})'));
 assert.ok(editor.includes("if(!a.radar_item_id)"));
 assert.ok(editor.includes("pollDraft(0)"));
 assert.ok(index.includes("a.story_idea_id,pw.radar_item_id,pw.status workflow_status"));
 assert.ok(editor.includes('if(result.queued||Number(result.created||0)>0){pollDraft(0);return}'));
 assert.ok(editor.includes('/\\/media\\//.test(a.image_url)'));
 assert.ok(editor.includes('setTimeout(function(){pollDraft(attempt+1)},5000)'));
 assert.ok(editor.includes("submit.disabled=true"));
 assert.ok(editor.includes("submit.disabled=false"));
 assert.ok(editor.includes("workflow_stop_code===\"MANUAL_SUBJECT_PRODUCTION_FAILED\""));
 assert.ok(editor.includes("startDraft(currentArticle,true)"));
 assert.ok(editor.includes("canRetryImage||canRetryDraft"));
 assert.ok(editor.includes("تولید متن در مهلت انتظار تکمیل نشد"));
});

test("editable in-progress card opens the editor below the word minimum too",()=>{
 // متن زیر حداقل (خبر ۲۵۰، گزارش ۸۰۰) منتشر نمی‌شود، اما ویرایشگر و
 // تولید مجدد باز است تا پرونده ناقص بن‌بست نشود.
 assert.ok(panel.includes("else if(canEdit&&!terminal)"));
 assert.ok(panel.includes("ویرایشگر باز است و تولید مجدد در دسترس است"));
 assert.ok(panel.includes('openPage("articles","edit",a.id)'));
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('if(!String(a.body||"").trim()&&a.story_idea_id'));
 assert.ok(editor.includes("startDraft(a)"));
 assert.ok(editor.includes("startImageAttach(a)"));
});


test("editor has an explicit bottom publish action gated by persisted text, approved stage and licensed image",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('["انتشار خبر"]'));
 assert.ok(editor.includes('var imageReady=!!a.image_url'));
 assert.ok(editor.includes('["editing","approved"].includes(a.status)'));
 assert.ok(editor.includes('{status:"published",explicit_publish:true}'));
});

test("editor waits for the automatic image attachment before marking an automatic draft ready",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('/\\/media\\//.test(a.image_url)'));
 assert.ok(editor.includes('action:"attach_image"'));
 assert.ok(editor.includes("startImageAttach(a)"));
});

test("automatic image retry is available without requiring a Gemini generation key",()=>{
 const handler=drafts.slice(drafts.lastIndexOf("export async function draftsFetch"));
 const aiGuard=handler.indexOf('if (!env.AI?.run && !env.GEMINI_API_KEY && !env.GROQ_API_KEY)');
 assert.ok(aiGuard > 0);
 assert.ok(handler.indexOf('if(body.action==="attach_image"&&articleId)') < aiGuard);
 assert.ok(handler.includes("attachRelevantImageWithResult(env,{...article"));assert.ok(handler.includes("draftImageQuerySteps(env,articleId)"));
});


test("workflow evaluator enables a fully checked editing article after the subject is already selected",()=>{
 const state=evaluateArticleWorkflowState({
  article:{id:"article-1",title:"عنوان خبر",lead:"لید خبر",body:"متن کامل خبر",status:"editing",image_url:"https://example.org/image.jpg",image_source_url:"https://example.org/source",image_license:"CC BY 4.0"},
  workflow:{status:"waiting_user",article_id:"article-1"},
  publicationReadiness:{ok:true}
 });
 assert.equal(state.status,"ready_to_publish");
 assert.equal(state.canPublish,true);
 assert.deepEqual(state.blockers,[]);
});

test("workflow evaluator blocks manager-review articles until an authorized decision is recorded",()=>{
 const state=evaluateArticleWorkflowState({
  article:{id:"article-2",title:"عنوان خبر",lead:"لید خبر",body:"متن خبر",status:"editing",image_url:"https://example.org/image.jpg",image_source_url:"https://example.org/source",image_license:"CC BY 4.0"},
  managerReview:{classification:"manager_review",status:"manager_review",reason:"نیازمند تصمیم مدیر"},
  publicationReadiness:{ok:true}
 });
 assert.equal(state.status,"waiting_manager");
 assert.equal(state.canPublish,false);
 assert.equal(state.blockers[0].code,"MANAGER_APPROVAL_REQUIRED");
});

test("workflow evaluator returns the exact hard-block reason and distinguishes image failure",()=>{
 const blocked=evaluateArticleWorkflowState({article:{id:"article-3",status:"editing",title:"خبر",lead:"لید",body:"متن"},hardBlockers:["مغایر با سیاست تحریریه"]});
 assert.equal(blocked.status,"blocked");
 assert.equal(blocked.blockers[0].message,"مغایر با سیاست تحریریه");
 const image=evaluateArticleWorkflowState({article:{id:"article-4",status:"editing",title:"خبر",lead:"لید",body:"متن",image_status:"failed",image_error:"مجوز تصویر احراز نشد"}});
 assert.equal(image.status,"image_blocked");
 assert.match(image.blockers[0].message,/مجوز تصویر احراز نشد/);
});

test("all final publication entry points converge on the backend explicit flag",()=>{
 const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
 const workflows=readFileSync(new URL("../src/publication-workflows.js",import.meta.url),"utf8");
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 const automatic=panel.slice(panel.indexOf("function automaticWorkflowView(box,sharedControls)"),panel.indexOf("function workflowModeView(box,mode)"));
 const finalApproval=panel.slice(panel.indexOf("function finalApprovalView(box)"),panel.indexOf("function sourcesView(box)"));
 assert.ok(index.includes('status==="published"&&old.status!=="published"&&b.explicit_publish!==true'));
 assert.ok(index.includes('if (path === "/api/articles/bulk-publish" && method === "POST")'));
 assert.ok(index.includes("EXPLICIT_PUBLISH_REQUIRED"));
 assert.ok(editor.includes("explicit_publish:true"));
 assert.ok(!automatic.includes('["انتشار"]'));
 assert.ok(panel.includes('["تأیید نهایی و انتشار"]'));
 assert.ok(finalApproval.includes('openPage("articles","edit",a.id)'));
 assert.ok(finalApproval.includes('{status:"published",explicit_publish:true}'));
 assert.ok(workflows.includes("autoPublish=b.auto_publish===undefined?Number(old.auto_publish||0)"));
 assert.ok(workflows.includes("b.auto_publish===true?1:0"));
 assert.ok(!workflows.includes("UPDATE articles SET status='published'"));
});

test("publication checks use only columns present in publication_workflows schema",()=>{
 const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
 assert.ok(index.includes("json_extract(input_json,'$.stop_reason')"));
 assert.ok(index.includes("json_extract(input_json,'$.image_error')"));
 assert.ok(!index.includes("SELECT status,stop_reason,image_error,requires_manager_approval FROM publication_workflows"));
});

test("article cards display a non-interactive three-step path and a single edit action",()=>{
 const list=panel.slice(panel.indexOf("function articlesView(box)"),panel.indexOf("function articleEditorView(box,id)"));
 const progress=panel.slice(panel.indexOf("function unifiedEditorialProgress"),panel.indexOf("function articleThreeStageProgressView"));
 assert.ok(progress.includes("این سه خانه نشانگر وضعیت‌اند، دکمه نیستند"));
 assert.ok(progress.includes('"aria-disabled":"true"'));
 assert.ok(progress.includes('"aria-label":"سه مرحله غیرقابل کلیک"'));
 assert.ok(progress.includes('["انتخاب سوژه","ویرایش خبر","انتشار"]'));
 assert.ok(panel.includes(".workflow-progress{grid-template-columns:repeat(3,minmax(0,1fr))"));
 assert.ok(panel.includes(".workflow-progress-step{cursor:default;pointer-events:none;user-select:none"));
 assert.ok(list.includes("card.appendChild(articleThreeStageProgressView(a,w))"));
 assert.equal((list.match(/"ویرایش خبر"/g)||[]).length,2);
});

test("editor shows the current image preview and its source/license validity",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.includes('class:"article-image-panel"'));
 assert.ok(editor.includes('class:"article-image-preview"'));
 assert.ok(editor.includes("تصویر معتبر پیوست شده است"));
 assert.ok(editor.includes("عکس پیوست‌شده توسط دبیر پذیرفته شده است"));
 assert.ok(!editor.includes("برای انتشار معتبر محسوب نمی‌شود"));
 assert.ok(editor.includes("پیش‌نمایش در دسترس نیست"));
 assert.ok(editor.includes('action:"attach_image"'));
});

test("publish button follows save and remains visible with a precise adjacent blocker and remedy",()=>{
 const editor=panel.slice(panel.indexOf("function articleEditorView(box,id)"),panel.indexOf("function articleBodyPlainText(value)"));
 assert.ok(editor.indexOf('id?"ذخیره ویرایش"')>=0);
 assert.ok(editor.indexOf('["انتشار خبر"]')>editor.indexOf('id?"ذخیره ویرایش"'));
 assert.ok(editor.indexOf("publishHint")>editor.indexOf('["انتشار خبر"]'));
 assert.ok(editor.includes('state.status==="waiting_manager"'));
 assert.ok(editor.includes('state.status==="image_blocked"'));
 assert.ok(editor.includes('state.status==="blocked"'));
 assert.ok(editor.includes("state.reason"));
 assert.ok(editor.includes("state.next_action"));
 assert.ok(editor.includes("انتظار تأیید مدیر یا سردبیر"));
 assert.ok(editor.includes("تصویر معتبر در پرونده وجود ندارد"));
 assert.ok(editor.includes('explicit_publish:true'));
 assert.ok(editor.includes("publishBtn.hidden=!id"));
});
