import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0036_editorial_review_comments.sql", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const confirmationMigration = readFileSync(new URL("../migrations/0037_editorial_user_confirmation.sql", import.meta.url), "utf8");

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

test("manager approval re-runs HTTPS, source credibility, evidence, image-license, and policy gates", () => {
  assert.ok(drafts.includes("const host = evidenceHost(source.url)"));
  assert.ok(drafts.includes("evidenceHost(article.image_url)"));
  assert.ok(drafts.includes("evidenceHost(article.image_source_url)"));
  assert.match(drafts, /imageLicenseAllowed/);
  assert.match(drafts, /پس از تأیید مدیر، کنترل انتشار کامل نشد/);
  assert.match(drafts, /پس از ارزیابی دوباره خط‌مشی، انتشار مجاز نیست/);
});

test("the article list exposes one server-computed workflow stage", () => {
  assert.match(index, /workflow_stage/);
  assert.ok(index.includes("q.decision_by IS NOT NULL AND q.status='awaiting_fact_check'"));
  assert.match(panel, /function appendWorkflowStepper/);
  assert.match(panel, /نیازمند اقدام شما/);
  assert.match(panel, /خبرهای تازه در گردش/);
});

test("standard news requires the submitter's final confirmation before auto-publication", () => {
  assert.match(index, /articleConfirmId/);
  assert.match(index, /article_user_confirmed/);
  assert.match(index, /user_confirmed_by/);
  assert.match(drafts, /!article\.manager_approved_by && !article\.user_confirmed_by/);
  assert.match(confirmationMigration, /ADD COLUMN user_confirmed_by TEXT/);
  assert.match(confirmationMigration, /ADD COLUMN user_confirmed_at TEXT/);
  assert.match(panel, /تأیید خبر و ادامه انتشار/);
  assert.match(panel, /Promise\.all\(ids\.map/);
});

test("already confirmed news is removed from the waiting-for-user-confirmation list", () => {
  assert.match(index, /q\.user_confirmed_by IS NULL/);
  assert.match(panel, /خبرهای آماده را اینجا می‌بینید و تأیید می‌کنید/);
});

test("direct publish endpoints cannot bypass the confirmation workflow", () => {
  assert.match(index, /انتشار مستقیم از مسیر ویرایش غیرفعال است/);
  assert.match(index, /انتشار مستقیم گروهی غیرفعال است/);
  assert.match(index, /انتشار بدون تأیید نهایی کاربر یا تصمیم مدیر مجاز نیست/);
  assert.match(panel, /تأیید خبر و ادامه انتشار/);
  assert.match(panel, /کنترل‌های انتشار را اجرا می‌کند/);
});

test("manager review cards show a preview and the required publication checklist", () => {
  assert.match(panel, /function managerGateChecklist/);
  assert.match(panel, /منابع مستقل HTTPS و ارزیابی اعتبار/);
  assert.match(panel, /ادعاهای تأییدشده و مستند/);
  assert.match(panel, /تصویر، منشأ و مجوز انتشار/);
  assert.match(panel, /نیازمند تصمیم مدیر/);
});
