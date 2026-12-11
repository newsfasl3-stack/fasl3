import test from "node:test";
import assert from "node:assert/strict";
import { evaluateArticlePublication, ARTICLE_WORKFLOW_STATUS, ARTICLE_WORKFLOW_STAGES } from "../src/workflow-core.js";

const article={
 status:"editing",title:"عنوان خبر",slug:"news-title",lead:"لید خبر",
 body:"متن کامل خبر",image_url:"https://faslesevom.ir/media/news.jpg",
 image_source_url:"https://commons.wikimedia.org/wiki/File:News.jpg",image_license:"CC BY 4.0"
};
const ready={ok:true,sources:2,independent_domains:2,claims:1};

test("shared publication gate allows only an editing article that passed the complete preflight",()=>{
 const result=evaluateArticlePublication({article,workflow:{status:"waiting_user"},publicationReadiness:ready});
 assert.equal(result.ok,true);
 assert.equal(result.status,ARTICLE_WORKFLOW_STATUS.READY_TO_PUBLISH);
 assert.equal(result.stage,ARTICLE_WORKFLOW_STAGES.PUBLISH);
});

test("manager-review queue takes precedence over readiness and requires manager approval",()=>{
 const result=evaluateArticlePublication({
  article,workflow:{status:"waiting_user"},
  managerReview:{classification:"manager_review",status:"manager_review",reason:"موضوع حساس است."},
  risk:{classification:"manager_review",reason:"موضوع حساس است."},
  publicationReadiness:ready
 });
 assert.equal(result.ok,false);
 assert.equal(result.status,ARTICLE_WORKFLOW_STATUS.WAITING_MANAGER);
 assert.match(result.reason,/موضوع حساس است/);
});

test("hard editorial blocks cannot be overridden by a successful technical preflight",()=>{
 const result=evaluateArticlePublication({
  article,workflow:{status:"waiting_user"},
  risk:{classification:"blocked",blocked:true,reason:"موضوع ممنوع است."},
  publicationReadiness:ready
 });
 assert.equal(result.ok,false);
 assert.equal(result.status,ARTICLE_WORKFLOW_STATUS.BLOCKED);
 assert.match(result.reason,/موضوع ممنوع است/);
});

test("image_blocked stops at stage two even when a manager decision is also pending",()=>{
 const result=evaluateArticlePublication({
  article:{...article,image_url:null,image_source_url:null,image_license:null},
  workflow:{status:"image_blocked",stop_reason:"مجوز معتبر پیدا نشد."},
  managerReview:{classification:"manager_review",status:"manager_review"},
  publicationReadiness:ready
 });
 assert.equal(result.ok,false);
 assert.equal(result.status,ARTICLE_WORKFLOW_STATUS.IMAGE_BLOCKED);
 assert.equal(result.stage,ARTICLE_WORKFLOW_STAGES.GENERATE_TEXT_AND_IMAGE);
});

test("an already published article cannot be published a second time",()=>{
 const result=evaluateArticlePublication({article:{...article,status:"published",published_at:"2026-12-11T10:00:00Z"},publicationReadiness:ready});
 assert.equal(result.ok,false);
 assert.equal(result.status,ARTICLE_WORKFLOW_STATUS.PUBLISHED);
});
