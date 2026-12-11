import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { attachRelevantImageWithResult } from "../src/images.js";
import { evaluateArticleWorkflowState, ARTICLE_WORKFLOW_STATUS, ARTICLE_WORKFLOW_STAGES } from "../src/workflow-core.js";
const images=readFileSync(new URL("../src/images.js",import.meta.url),"utf8");
const drafts=readFileSync(new URL("../src/drafts.js",import.meta.url),"utf8");
const core=readFileSync(new URL("../src/workflow-core.js",import.meta.url),"utf8");
const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");
function fakeDb(){return{prepare(){return{all:async()=>({results:[]}),bind(){return{all:async()=>({results:[]})}}}}}}
test("missing image queries produce an explicit block reason without a fallback",async()=>{
 const result=await attachRelevantImageWithResult({DB:fakeDb()},{id:"a",title:"خبر"},[],"");
 assert.equal(result.ok,false);assert.equal(result.code,"IMAGE_QUERY_MISSING");assert.match(result.reason,/عبارت جست‌وجوی تصویر/);
});
test("Commons search failure is returned as a precise image blocker",async(t)=>{
 const originalFetch=globalThis.fetch;t.after(()=>{globalThis.fetch=originalFetch});
 globalThis.fetch=async()=>({ok:false,status:503});
 const result=await attachRelevantImageWithResult({DB:fakeDb()},{id:"a",title:"خبر"},["court building"],"تصویر");
 assert.equal(result.ok,false);assert.equal(result.code,"IMAGE_SEARCH_FAILED");assert.match(result.reason,/Wikimedia Commons/);
});
test("draft text is persisted before image lookup and image failure halts the automatic workflow",()=>{
 const persistAt=drafts.indexOf("const articleId = await persist(env, item, draft, model)");
 const imageAt=drafts.indexOf("attachRelevantImageWithResult(env, article, draft.image_queries, draft.image_alt)");
 const blockAt=drafts.indexOf("status='image_blocked'");
 assert.ok(persistAt>=0&&imageAt>persistAt);assert.ok(blockAt>imageAt);assert.ok(drafts.includes("continue;"));
 assert.ok(drafts.includes("'$.stop_reason',?,'$.stop_code',?,'$.image_error',?,'$.image_status','blocked'"));
});
test("a successful automatic image attachment moves the article to editing",()=>{
 assert.ok(drafts.includes("UPDATE articles SET status='editing',updated_at=? WHERE id=? AND status='draft'"));assert.ok(drafts.includes("imagesAttached++"));
});
test("workflow-core maps image_blocked to stage two and surfaces the saved reason",()=>{
 const state=evaluateArticleWorkflowState({article:{title:"عنوان",body:"متن"},workflow:{status:ARTICLE_WORKFLOW_STATUS.IMAGE_BLOCKED,stop_reason:"مجوز تصویر احراز نشد"}});
 assert.equal(state.status,ARTICLE_WORKFLOW_STATUS.IMAGE_BLOCKED);assert.equal(state.stage,ARTICLE_WORKFLOW_STAGES.GENERATE_TEXT_AND_IMAGE);
 assert.match(state.blockers[0].message,/مجوز تصویر احراز نشد/);assert.ok(core.includes('lower(workflow?.status) === "image_blocked"'));
});
test("panel renders article HTML as readable text and keeps image blocker explanation visible",()=>{
 assert.ok(panel.includes('body.value=articleBodyPlainText(a.body||"")'));assert.ok(panel.includes('articleBodyPlainText(a.body)||"متن کامل خبر در دسترس نیست."'));
 assert.ok(panel.includes('if(workflow.status==="image_blocked")'));assert.ok(panel.includes("input.stop_reason"));
});
test("toast notices are deduplicated and moved away from navigation controls",()=>{
 assert.ok(panel.includes("tz.dataset.message===message"));assert.ok(panel.includes("bottom:calc(18px + env(safe-area-inset-bottom))"));assert.ok(panel.includes("pointer-events:none"));
});
test("rejected image candidates never count as successful attachments",()=>{
 assert.ok(images.includes('code: rejected.license || rejected.restrictions ? "IMAGE_LICENSE_NOT_VALID"'));assert.ok(images.includes("return result.ok ? result.image : null"));
});

test("image_blocked takes precedence over manager approval until the image gate passes",()=>{
 const state=evaluateArticleWorkflowState({
  article:{title:"عنوان",body:"متن"},
  workflow:{status:ARTICLE_WORKFLOW_STATUS.IMAGE_BLOCKED,stop_reason:"مجوز تصویر احراز نشد"},
  managerReview:{classification:"manager_review",status:"manager_review"}
 });
 assert.equal(state.status,ARTICLE_WORKFLOW_STATUS.IMAGE_BLOCKED);
 assert.equal(state.stage,ARTICLE_WORKFLOW_STAGES.GENERATE_TEXT_AND_IMAGE);
 assert.equal(state.requiresManagerApproval,true);
});
test("a licensed image moves an editing article to the editing stage while verification continues",()=>{
 const state=evaluateArticleWorkflowState({
  article:{status:"editing",title:"عنوان",body:"متن",image_url:"https://faslesevom.ir/media/a.jpg",image_source_url:"https://commons.wikimedia.org/wiki/File:A.jpg",image_license:"CC BY 4.0"},
  workflow:{status:"waiting_user"}
 });
 assert.equal(state.status,ARTICLE_WORKFLOW_STATUS.EDITING);
 assert.equal(state.stage,ARTICLE_WORKFLOW_STAGES.EDIT_ARTICLE);
});

test("the article list has no duplicate publish button; publication remains in the editor",()=>{
 const start=panel.indexOf("function articlesView(box)");
 const end=panel.indexOf("function ",start+20);
 const list=panel.slice(start,end);
 assert.ok(!list.includes("دستور انتشار از فهرست خبرها"));
 assert.ok(!list.includes('["انتشار"]'));
 assert.ok(panel.includes('["انتشار خبر"]'));
});
test("the article list labels an image-blocked workflow accurately",()=>{
 assert.ok(panel.includes('w&&w.status==="image_blocked"?"توقف کنترل تصویر"'));
});

test("editing article with completed publication preflight enters the fourth stage",()=>{
 const state=evaluateArticleWorkflowState({
  article:{status:"editing",title:"عنوان",lead:"لید",body:"متن",image_url:"https://faslesevom.ir/media/a.jpg",image_source_url:"https://commons.wikimedia.org/wiki/File:A.jpg",image_license:"CC BY 4.0"},
  workflow:{status:"in_progress"},
  publicationReadiness:{ok:true}
 });
 assert.equal(state.status,ARTICLE_WORKFLOW_STATUS.READY_TO_PUBLISH);
 assert.equal(state.stage,ARTICLE_WORKFLOW_STAGES.PUBLISH);
 assert.equal(state.canPublish,true);
});
