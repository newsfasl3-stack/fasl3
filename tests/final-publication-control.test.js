import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateArticleWorkflowState } from "../src/workflow-core.js";

const read=(path)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const index=read("src/index.js");
const panel=read("src/panel.js");
const smart=read("src/publication-workflows.js");
const telegram=read("src/telegram-publication.js");

const article={id:"a1",status:"editing",title:"عنوان",lead:"لید",body:"متن کامل",image_url:"https://img.example/a.jpg",image_source_url:"https://source.example/a",image_license:"CC BY 4.0"};
const ready={ok:true};

test("an edited article reaches publish-ready only after the full preflight succeeds",()=>{
 const state=evaluateArticleWorkflowState({article,workflow:{status:"waiting_user"},risk:{classification:"standard"},publicationReadiness:ready});
 assert.equal(state.status,"ready_to_publish");
 assert.equal(state.canPublish,true);
});

test("manager-sensitive articles enter the manager queue instead of publishing",()=>{
 const state=evaluateArticleWorkflowState({article,workflow:{status:"waiting_user"},managerReview:{classification:"manager_review",status:"manager_review",reason:"تأیید مدیر لازم است."},risk:{classification:"manager_review"},publicationReadiness:ready});
 assert.equal(state.status,"waiting_manager");
 assert.equal(state.canPublish,false);
 assert.match(state.blockers[0].message,/تأیید مدیر/);
});

test("blocked workflow and invalid image expose explicit blockers",()=>{
 const blocked=evaluateArticleWorkflowState({article,workflow:{status:"blocked",stop_reason:"ممنوعیت تحریریه"},publicationReadiness:ready});
 assert.equal(blocked.status,"blocked");
 assert.match(blocked.blockers[0].message,/ممنوعیت تحریریه/);
 const image=evaluateArticleWorkflowState({article:{...article,image_url:null,image_source_url:null,image_license:null},workflow:{status:"image_blocked",image_error:"تصویر دارای مجوز پیدا نشد."}});
 assert.equal(image.status,"image_blocked");
 assert.match(image.blockers[0].message,/تصویر دارای مجوز/);
});

test("the server requires an explicit user publication request and calls the shared evaluator",()=>{
 assert.ok(index.includes('import { evaluateArticleWorkflowState, evaluateAutomaticPublication } from "./workflow-core.js"'));
 assert.ok(index.includes('b.explicit_publish!==true'));
 assert.ok(index.includes("evaluateArticleWorkflowState({"));
 assert.ok(index.includes("savedWorkflowState=evaluateArticleWorkflowState({"));
 assert.ok(index.includes('can_publish:savedWorkflowState?.canPublish===true'));
 assert.ok(index.includes('status:"waiting_manager"'));
 assert.ok(index.includes('code:workflowState.status==="image_blocked"?"IMAGE_BLOCKED":"PUBLICATION_BLOCKED"'));
 assert.ok(panel.includes('explicit_publish:true'));
});

test("saving edits returns to the editor and moves changed drafts to editing",()=>{
 assert.ok(index.includes('if(!saveAsDraft&&b.status===undefined&&contentChanged&& !["published","corrected","archived"].includes(old.status))status="editing"'));
 assert.ok(panel.includes("fillArticle(latest.article||{})"));
 assert.ok(panel.includes("اطلاعات ذخیره شد؛ وضعیت پرونده به‌روز است."));
 assert.ok(panel.includes('["انتشار خبر"]'));
});

test("scheduled Worker publication delegates all candidates to the shared gate",()=>{
 const runner=index.slice(index.indexOf("export async function runScheduledArticlePublication"),index.indexOf("export default {"));
 assert.ok(runner.includes("publishAutomaticArticle(env"));
 assert.ok(runner.includes("json_extract(w.input_json,'$.auto_publish')=1"));
 assert.ok(!runner.includes("UPDATE articles SET status='published'"));
});

test("smart workflows require recorded policy permission and use the shared gate",()=>{
 const candidate=smart.slice(smart.indexOf("async function processSmartCandidate"),smart.indexOf("async function verifySmartPendingItems"));
 const verify=smart.slice(smart.indexOf("async function verifySmartPendingItems"),smart.indexOf("async function resumeSmartAuthorizedPublications"));
 assert.ok(candidate.includes('else finalStatus="approved"'));
 assert.ok(candidate.includes("Number(policy.auto_publish||0)===1"));
 assert.ok(candidate.includes("publishAutomaticArticle(env"));
 assert.ok(verify.includes("publishAutomaticArticle(env"));
 assert.ok(smart.includes("p.auto_publish=1"));
 assert.ok(!candidate.includes("UPDATE articles SET status='published'"));
 assert.ok(!verify.includes("UPDATE articles SET status='published'"));
});

test("panel publish actions use the shared explicit gate, incl. awaiting-approval list",()=>{
 assert.ok(!panel.includes("function publishWorkflow(w,button)"));
 assert.ok(!panel.includes('api("/api/articles/bulk-publish"'));
 assert.ok(panel.includes('"تأیید نهایی و انتشار"'));
 assert.ok(panel.includes('{status:"published",explicit_publish:true}'));
 assert.ok(!panel.includes("[\"ویرایش و انتشار\"]"));
});

test("Telegram delivery refuses any article not already published in the database",()=>{
 assert.ok(telegram.includes('SELECT status,published_at FROM articles WHERE id=?'));
 assert.ok(telegram.includes('publication?.status!=="published"||!publication?.published_at'));
});
