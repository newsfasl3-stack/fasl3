import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateAutomaticPublication } from "../src/workflow-core.js";
const read=(path)=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const article={id:"auto-1",status:"editing",title:"عنوان خبر",lead:"لید خبر",body:"متن کامل خبر",image_url:"https://img.example/a.jpg",image_source_url:"https://source.example/a",image_license:"CC BY 4.0"};
const ready={ok:true};
test("authorized and fully ready scheduled article passes the shared gate",()=>{
 const result=evaluateAutomaticPublication({article,workflow:{status:"waiting_user"},risk:{classification:"standard"},publicationReadiness:ready,authorization:{approved:true,mode:"scheduled",scheduledAt:"2026-12-11T12:00:00.000Z"},now:"2026-12-11T12:01:00.000Z"});
 assert.equal(result.status,"ready_to_publish");assert.equal(result.shouldPublish,true);assert.equal(result.authorized,true);
});
test("manager, image and policy blockers always stop automatic publication",()=>{
 const manager=evaluateAutomaticPublication({article,workflow:{status:"waiting_user"},managerReview:{classification:"manager_review",status:"manager_review"},risk:{classification:"manager_review"},publicationReadiness:ready,authorization:{approved:true,mode:"smart"}});
 assert.equal(manager.status,"waiting_manager");assert.equal(manager.shouldPublish,false);
 const image=evaluateAutomaticPublication({article:{...article,image_url:null,image_source_url:null,image_license:null},workflow:{status:"image_blocked",image_error:"تصویر مجاز پیدا نشد."},authorization:{approved:true,mode:"telegram"}});
 assert.equal(image.status,"image_blocked");assert.equal(image.shouldPublish,false);
 const blocked=evaluateAutomaticPublication({article,workflow:{status:"blocked",stop_reason:"ممنوعیت تحریریه"},publicationReadiness:ready,authorization:{approved:true,mode:"automatic"}});
 assert.equal(blocked.status,"blocked");assert.equal(blocked.shouldPublish,false);
});
test("future schedule and missing permission do not authorize publication",()=>{
 const future=evaluateAutomaticPublication({article,workflow:{status:"waiting_user"},publicationReadiness:ready,authorization:{approved:true,mode:"scheduled",scheduledAt:"2026-12-12T00:00:00.000Z"},now:"2026-12-11T12:00:00.000Z"});
 assert.equal(future.shouldPublish,false);assert.match(future.authorizationReason,/فرا نرسیده/);
 const denied=evaluateAutomaticPublication({article,workflow:{status:"waiting_user"},publicationReadiness:ready,authorization:{approved:false,mode:"automatic"}});
 assert.equal(denied.shouldPublish,false);assert.match(denied.authorizationReason,/مجوز صریح/);
});
test("automatic fact-check evidence can satisfy the machine-verification stage without fabricating a human checker",()=>{
 const index=read("src/index.js");
 assert.ok(index.includes("const machineVerified = claim.status === \"verified\""));
 assert.ok(index.includes("Boolean(claim.checked_at)"));
 assert.ok(index.includes("(!claim.checked_by && !machineVerified)"));
});
test("automatic final gate preserves minimum length and approved department checks",()=>{
 const index=read("src/index.js");
 assert.ok(index.includes("countPublicationWords(article.body) < articleMinimumWords(article)"));
 assert.ok(index.includes("INVALID_NEWS_DEPARTMENT"));
});
test("scheduled, smart and Telegram paths share one final database publication gate",()=>{
 const index=read("src/index.js"),smart=read("src/publication-workflows.js"),delivery=read("src/telegram-publication.js");
 assert.ok(index.includes("evaluateAutomaticPublication({"));assert.ok(index.includes("UPDATE articles SET status='published',published_at=COALESCE"));
 assert.ok(index.includes("sendPublishedArticleToTelegram(env, article)"));assert.ok(smart.includes("publishAutomaticArticle(env"));
 assert.ok(smart.includes("resumeSmartAuthorizedPublications"));assert.ok(delivery.includes('publication?.status!=="published"||!publication?.published_at'));
});
test("Telegram delivery is at-most-once unless a manager explicitly resets delivery to pending",()=>{
 const delivery=read("src/telegram-publication.js");assert.ok(delivery.includes('if(prior&&prior.status!=="pending")'));
 assert.ok(delivery.includes("WHERE id=? AND status='pending'"));assert.ok(!delivery.includes("status IN ('pending','failed')"));assert.ok(!delivery.includes("updated_at<?"));
});
