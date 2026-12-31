import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { evaluateArticleWorkflowState } from "../src/workflow-core.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

/* ---------- اجرای واقعی unifiedEditorialProgress با DOM ساختگی ---------- */
function makeNode(tag, attrs, children) {
  const node = { tag, attrs: attrs || {}, children: [], appendChild(child) { this.children.push(child); return child; } };
  for (const child of children || []) if (child != null) node.children.push(child);
  return node;
}
function walk(node, visit) {
  visit(node);
  for (const child of node.children || []) if (child && typeof child === "object") walk(child, visit);
}
const progressSource = panel.slice(
  panel.indexOf("function workflowInputOf"),
  panel.indexOf("function articleThreeStageProgressView")
);
const unifiedEditorialProgress = new Function("h", `${progressSource}; return unifiedEditorialProgress;`)(makeNode);

function panelStage(article, workflow = {}) {
  const tree = unifiedEditorialProgress(article, workflow, "article");
  const states = [];
  walk(tree, (node) => { if (node.attrs && node.attrs["data-step-state"]) states.push(node.attrs["data-step-state"]); });
  assert.equal(states.length, 3);
  if (states.every((state) => state === "completed")) return "complete";
  return states.indexOf("current") + 1;
}
// مرحله ۱ هسته (انتخاب سوژه) = ۱؛ تولید متن/تصویر و ویرایش = «ویرایش خبر» = ۲؛ آماده انتشار = ۳.
const coreToPanel = (stage) => (stage <= 1 ? 1 : stage === 4 ? 3 : 2);

const validImage = { image_url: "https://example.org/a.jpg", image_source_url: "https://example.org/src", image_license: "CC BY 4.0" };
const textReady = { id: "a1", title: "عنوان", lead: "لید", body: "متن کامل خبر" };

test("progress bar matches the real file state at every step from subject selection to publication", () => {
  const scenarios = [
    { name: "text still being generated", article: { id: "a1", status: "draft", title: "عنوان", body: "" }, workflow: { status: "in_progress" }, ready: undefined },
    { name: "text ready, image missing", article: { ...textReady, status: "editing" }, workflow: { status: "waiting_user" } },
    { name: "text and image ready, final checks pending", article: { ...textReady, ...validImage, status: "editing" }, workflow: { status: "waiting_user" } },
    { name: "sensitive news waiting for manager", article: { ...textReady, ...validImage, status: "editing" }, workflow: { status: "waiting_manager" }, managerReview: { classification: "manager_review", status: "manager_review" }, readiness: { ok: true } },
    { name: "manager decision recorded, all checks pass", article: { ...textReady, ...validImage, status: "approved", publish_ready: true }, workflow: { status: "waiting_user" }, readiness: { ok: true } },
    { name: "published", article: { ...textReady, ...validImage, status: "published", published_at: "2026-12-12T00:00:00Z" }, workflow: { status: "completed" } }
  ];
  for (const s of scenarios) {
    const core = evaluateArticleWorkflowState({ article: s.article, workflow: s.workflow, managerReview: s.managerReview, publicationReadiness: s.readiness });
    const shown = panelStage(s.article, s.workflow);
    if (s.article.status === "published") { assert.equal(shown, "complete", s.name); continue; }
    assert.equal(shown, coreToPanel(core.stage), `${s.name}: core=${core.status}`);
  }
});

test("a file that only waits for the user's edit never shows the publish step as current", () => {
  for (const workflow of [{ status: "waiting_user" }, { status: "waiting_manager" }]) {
    assert.equal(panelStage({ id: "a1", status: "editing" }, workflow), 2);
  }
  assert.equal(panelStage({ id: "a1", status: "approved", publish_ready: true }, { status: "waiting_user" }), 3);
});

/* ---------- ورود به پرونده و دکمه انتشار ---------- */
test("subject detail leads straight to the editor and the editor ends with a gated publish button", () => {
  assert.ok(panel.includes('function articleFileTarget(articleStatus)'));
  const editor = panel.slice(panel.indexOf("function articleEditorView(box,id)"), panel.indexOf("function articleBodyPlainText(value)"));
  // دکمه انتشار آخرین کنترل فرم است و پیش‌فرض غیرفعال است.
  assert.ok(editor.includes("photoOutside([imageAttachField(image),imagePanel]),mediaSection([videoAttachField(video)"));
  assert.ok(editor.includes("draftSaveBtn,submit,deletePublishedBtn,deptApprovalNote,deptApproveBtn,queueLinkBtn,legalStageBox,publishBtn,publishHint]"));
  assert.ok(editor.includes("publishBtn.hidden=!id;publishBtn.disabled=true;"));
  // فقط در یک شاخه فعال می‌شود: کنترل نهایی کامل، نقش مجاز، لید و متن موجود.
  const enables = editor.match(/publishBtn\.disabled=false/g) || [];
  assert.equal(enables.length, 2, "readiness branch and dirty-gate restore only; failed publish hides the button");
  assert.ok(editor.includes("انتشار انجام نشد و وضعیت تازه پرونده دریافت نشد"));
  const branch = editor.slice(editor.lastIndexOf("else if(!state.ready)"), editor.indexOf("readinessReady=true") + 30);
  assert.ok(branch.includes("else if(!publishRole)"));
  assert.ok(branch.includes('!String(a.body||"").trim()||!String(a.lead||"").trim()'));
  // انتشار فقط با دستور صریح کاربر.
  assert.ok(editor.includes('{status:"published",explicit_publish:true'));
  assert.ok(index.includes('status==="published"&&old.status!=="published"&&b.explicit_publish!==true'));
});

test("save re-runs verification: editing text moves the article back to the editing state", () => {
  assert.ok(index.includes('if(!saveAsDraft&&b.status===undefined&&contentChanged&& !["published","corrected","archived"].includes(old.status))status="editing"'));
  assert.ok(index.includes('if(b.status===undefined&&contentChanged&&status==="editing"){'));
});

/* ---------- یکسانی مسیر تلگرام و پنل ---------- */
test("Telegram selection no longer overwrites the shared workflow state and links to the edit stage", () => {
  const handler = radar.slice(radar.indexOf("const handoff=await beginRadarSubjectDrafting"), radar.indexOf("}catch(error){", radar.indexOf("const handoff=await beginRadarSubjectDrafting")));
  assert.ok(!/UPDATE publication_workflows SET status=/.test(handler));
  assert.ok(!handler.includes("wfSteps") && !handler.includes("wfStatus"));
  assert.ok(handler.includes("UPDATE publication_workflows SET article_id=COALESCE(article_id,?)"));
  assert.ok(handler.includes('article.status==="editing"&&queue?.status!=="manager_review"?"/edit":""'));
  // وضعیت گردش فقط در مسیر مشترک تدوین محاسبه می‌شود.
  assert.ok(drafts.includes('managerApprovalRequired?"waiting_manager":"waiting_user"'));
});

test("the ready-notification link opens the edit stage except for manager-review files", () => {
  assert.ok(drafts.includes('encodeURIComponent(article.id) + (reviewStatus === "manager_review" ? "" : "/edit")'));
});
