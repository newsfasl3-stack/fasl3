import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0036_editorial_review_comments.sql", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

function between(source, start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.notEqual(a, -1, `missing ${start}`);
  assert.notEqual(b, -1, `missing ${end}`);
  return source.slice(a, b);
}

test("the production workspace is one تولید خبر page with shared controls and two inputs", () => {
  const workspace = between(panel, "function publicationWorkspaceView(box)", "function appView()");
  for (const label of ["تولید خبر","ثبت خبر دستی","خبر دستی"]) assert.ok(workspace.includes(label), label);
  assert.match(workspace, /publicationAutomationControls\(\)/);
  assert.match(workspace, /automaticWorkflowView\(box,automation\)/);
  assert.doesNotMatch(workspace, /assignmentsView|گردش‌های دستی اخیر/);
});

test("news and story ideas have independent list, create, edit, and detail routes", () => {
  assert.match(panel, /function pageFromPath\(\)/);
  assert.ok(panel.includes("(articles|ideas)"), "article and idea routes are declared");
  assert.match(panel, /function openPage\(type,action,id\)/);
  assert.match(panel, /function articleEditorView\(box,id\)/);
  assert.match(panel, /function articleDetailView\(box,id\)/);
  assert.match(panel, /function ideaCreateView\(box\)/);
  assert.match(panel, /function ideaDetailView\(box,id\)/);
  assert.match(panel, /ورود به پرونده خبر/);
  assert.match(panel, /مشاهده سوژه و اقدامات/);
});

test("article list and idea list contain links rather than embedded forms or expanded details", () => {
  const articles = between(panel, "function articlesView(box)", "function articleEditorView(box,id)");
  const ideas = between(panel, "function ideasView(box)", "function ideaCreateView(box)");
  // تنها فرم مجاز فهرست، فرم جستجوی خبر است؛ ویرایش و متن کامل در صفحه پرونده‌اند.
  assert.match(articles, /class:"card article-search"/);
  assert.doesNotMatch(articles, /textarea|ویرایش متن خبر|مشاهده متن کامل خبر/);
  assert.doesNotMatch(ideas, /ideaForm\(|h\("form"|شرح کامل سوژه/);
});

test("queue tabs are real tabs and legacy workflow aliases render production", () => {
  assert.match(panel, /صف‌های تحریریه/);
  assert.match(panel, /if\(mode!=="smart"\)\{publicationWorkspaceView\(box\);return\}/);
  assert.doesNotMatch(panel, /\["ideas","radar","articles","factcheck","finalapproval","editorialreview"\]\.indexOf\(tab\)/);
});

test("manager and article participants can exchange persistent editorial comments", () => {
  assert.match(radar, /editorial_review_comments/);
  assert.match(radar, /articleCommentsMatch=path\.match/);
  assert.match(radar, /queueCommentsMatch/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS editorial_review_comments/);
  assert.match(migration, /idx_editorial_review_comments_queue_created/);
});

test("manual news enters the same editorial queue and has a permission-checked detail endpoint", () => {
  assert.match(index, /INSERT INTO editorial_review_queue \(id,article_id,classification,status,reason\)/);
  assert.match(index, /if \(artm && method === "GET"\)/);
  assert.match(index, /اجازه مشاهده این مطلب را ندارید/);
  assert.match(index, /if \(sm && method === "GET"\)/);
  assert.match(index, /اجازه مشاهده این سوژه را ندارید/);
  assert.match(index, /q\.status editorial_status/);
  assert.match(index, /editorial_comment_count/);
  assert.match(panel, /function articleDetailView\(box,id\)/);
});

test("sensitive news requires manager approval and immediate publication still passes the shared gate", () => {
  assert.match(radar, /publishAutomaticArticle\(env,\{articleId:item\.article_id\}\)/);
  assert.doesNotMatch(radar, /runAutoPublication/);
  assert.match(drafts, /finalClassification === "manager_review"/);
  assert.match(drafts, /priorManagerApproved/);
  assert.match(drafts, /q\.classification IN \('standard','manager_review'\)/);
  assert.match(drafts, /workflowInput\.auto_publish === true/);
  assert.match(drafts, /publishAutomaticArticle\(env, \{ articleId: row\.id, workflowId: workflow\.id \}\)/);
  assert.match(drafts, /preferredRadarItemId/);
  assert.match(drafts, /CASE WHEN i\.id=\? THEN 0 ELSE 1 END/);
  assert.match(drafts, /cleanBody = stripInternalDraftNotice\(row\.body\)/);
  assert.match(index, /stripInternalDraftNotice\(body\)/);
  assert.match(index, /publicationBody/);
  assert.match(index, /!hasRole\(actor,\["admin","development_manager","chief_editor"\]\) && !departmentEditor/);
  assert.match(index, /status==="approved" && departmentEditor && currentRisk\.classification === "manager_review" && !editorialQueue\?\.decision_by/);
  assert.match(index, /SELECT id,classification,status,decision_by,chief_decision_by,site_manager_decision_by,dept_editor_approved_by FROM editorial_review_queue WHERE article_id=\? ORDER BY updated_at DESC LIMIT 1/);
  assert.match(panel, /تأیید بازبینی دپارتمان/);
  assert.match(panel, /انتشار خبر/);
  assert.match(panel, /a\.manager_approved_by/);
  assert.doesNotMatch(index, /if \(departmentEditor\) return json\(\{error:"دستور انتشار خبرهای امنیتی/);
  assert.match(index, /editorialTextChanged && editorialQueue/);
  assert.match(index, /QUEUE_MANAGER_TRANSITION/);
  assert.match(index, /chief_decision_by=CASE WHEN classification<>'manager_review' THEN NULL ELSE chief_decision_by END/);
  assert.match(index, /q\.classification editorial_classification/);
  assert.doesNotMatch(drafts, /autoPublishVerifiedArticles|runAutoPublication/);
});

test("dead seven-stage model is removed and actions open their own pages", () => {
  assert.doesNotMatch(panel, /function workflowStage\(article\)/);
  assert.doesNotMatch(panel, /function workflowProgressView\(article\)/);
  assert.match(panel, /function publicationWorkspaceView\(box\)/);
  assert.match(panel, /openPage\("articles","detail"/);
  assert.match(panel, /openPage\("ideas","detail"/);
});


test("radar items already promoted but without a draft can resume drafting, and draft API path is correct", () => {
  assert.match(panel, /function radarView\(box\)/);
  assert.match(panel, /سوژه تأیید شده؛ آماده شروع تدوین/);
  assert.match(panel, /تأیید و شروع تدوین خبر/);
  assert.ok(panel.includes("workflow_id:selection.workflowId"));
  assert.doesNotMatch(panel, /api\("\/api\/radar\/drafts\/run"/);
  assert.match(panel, /ورود به پرونده خبر/);
  assert.match(panel, /\/dismiss/);
});
