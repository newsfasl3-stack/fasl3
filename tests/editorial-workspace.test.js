import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0036_editorial_review_comments.sql", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("all editorial production stages are composed in one workspace", () => {
  assert.match(panel, /function publicationWorkspaceView\(box\)/);
  for (const stage of ["radarView", "articlesView", "factCheckView", "finalApprovalView", "editorialReviewView"]) {
    assert.match(panel, new RegExp("section\\([\\s\\S]{0,260}" + stage));
  }
  assert.match(panel, /میز تولید و انتشار خبر/);
});

test("legacy production tabs redirect to the unified workspace", () => {
  assert.match(panel, /ideas","radar","articles","factcheck","finalapproval","editorialreview/);
  assert.match(panel, /tab="publication"/);
});

test("manager and article participants can exchange persistent editorial comments", () => {
  assert.match(radar, /editorial_review_comments/);
  assert.match(radar, /articleCommentsMatch=path\.match/);
  assert.match(radar, /queueCommentsMatch/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS editorial_review_comments/);
  assert.match(migration, /idx_editorial_review_comments_queue_created/);
});

test("manual news enters the same editorial queue", () => {
  assert.match(index, /INSERT INTO editorial_review_queue \(id,article_id,classification,status,reason\)/);
  assert.match(index, /q\.status editorial_status/);
  assert.match(index, /editorial_comment_count/);
  assert.match(panel, /Number\(a\.editorial_comment_count\)>0/);
});

test("manager approval invokes the existing guarded auto-publication pipeline", () => {
  assert.match(radar, /runAutoPublication\(env\)/);
  assert.match(drafts, /manager_approved_by/);
  assert.match(drafts, /risk\.classification === "blocked"/);
  assert.match(drafts, /article\.article_status !== "approved" && !article\.manager_approved_by/);
  assert.match(drafts, /autoPublishVerifiedArticles\(env\)/);
});

test("workspace shows seven-stage per-article progress and an actionable batch summary", () => {
  assert.match(panel, /function workflowStage\(article\)/);
  assert.match(panel, /function workflowProgressView\(article\)/);
  assert.match(panel, /workflow-progress-step/);
  assert.match(panel, /خلاصه وضعیت خبرها/);
  assert.match(panel, /نیازمند اقدام شما/);
  assert.match(panel, /workflow-article-/);
});
