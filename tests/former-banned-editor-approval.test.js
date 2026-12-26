import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  classifyEditorialRisk, canAutoPublish, evaluateDualApproval,
  editorialApprovalEligibility, editorOrAdminApprovalSlot,
  isEditorOrAdminApprover, hasRecordedEditorOrAdminApproval,
  DEPARTMENT_EDITOR_APPROVAL_ROLES
} from "../src/editorial-policy.js";
import { evaluateAutomaticPublication } from "../src/workflow-core.js";

const arrest = { title: "بازداشت یک فعال در تهران", lead: "او بازداشت شد." };

test("former banned is sensitive, legal citation of imprisonment is ordinary", () => {
  const risk = classifyEditorialRisk(arrest);
  assert.equal(risk.classification, "manager_review");
  assert.equal(risk.formerBanned, true);
  assert.equal(risk.requiresEditorOrAdminApproval, true);
  assert.equal(risk.blocked, false);
  const legal = classifyEditorialRisk({
    title: "گزارش مؤسسات حقوقی",
    body: "ماده ۵۵ قانون وکالت برای متخلف حبس تأدیبی پیش‌بینی کرده است."
  });
  assert.equal(legal.classification, "standard");
  assert.equal(legal.formerBanned, false);
});

test("only chief editor, department editors and admin approve", () => {
  assert.equal(editorOrAdminApprovalSlot(["admin"]), "site_manager");
  assert.equal(editorOrAdminApprovalSlot(["chief_editor"]), "chief_editor");
  for (const role of DEPARTMENT_EDITOR_APPROVAL_ROLES) {
    assert.equal(editorOrAdminApprovalSlot([role]), "dept_editor", role);
  }
  for (const role of ["development_manager", "managing_director", "media_manager", "desk_editor", "reporter", "auditor", "finance_manager"]) {
    assert.equal(isEditorOrAdminApprover([role]), false, role);
    const result = evaluateDualApproval({ queue: {}, actorId: "u1", roles: [role], formerBanned: true });
    assert.equal(result.ok, false, role);
    assert.equal(result.status, 403, role);
  }
  for (const role of ["admin", "chief_editor", "dept_society_editor"]) {
    assert.equal(evaluateDualApproval({ queue: {}, actorId: "u1", roles: [role], formerBanned: true }).ok, true, role);
  }
});

test("recorded approval needs an approver slot, decision_by alone is not enough", () => {
  assert.equal(hasRecordedEditorOrAdminApproval({ decision_by: "dev-1" }), false);
  assert.equal(hasRecordedEditorOrAdminApproval({ chief_decision_by: "chief-1" }), true);
  assert.equal(hasRecordedEditorOrAdminApproval({ site_manager_decision_by: "admin-1" }), true);
  assert.equal(hasRecordedEditorOrAdminApproval({ dept_editor_approved_by: "dept-1" }), true);
  assert.equal(hasRecordedEditorOrAdminApproval({}), false);
});

test("editorial approval eligibility follows the approver rule", () => {
  const base = {
    classification: "manager_review", status: "editing", formerBanned: true,
    sources: [{ url: "https://www.irna.ir/news/1" }], claims: []
  };
  assert.equal(editorialApprovalEligibility({ ...base, actorRoles: ["development_manager"] }).eligible, false);
  assert.equal(editorialApprovalEligibility({ ...base, actorRoles: ["dept_society_editor"] }).eligible, true);
  assert.equal(editorialApprovalEligibility({ ...base, actorRoles: ["admin"] }).eligible, true);
  assert.equal(editorialApprovalEligibility({ ...base, approvalRecorded: true }).eligible, true);
  // ادعای ناقض همچنان مانع مطلق است.
  assert.equal(editorialApprovalEligibility({
    ...base, actorRoles: ["admin"], claims: [{ status: "false", evidence: [] }]
  }).eligible, false);
});

test("automatic publication is never allowed, even with recorded approval", () => {
  assert.equal(canAutoPublish({
    ...arrest,
    sources: [{ independent: true, trusted: true }, { independent: true, trusted: true }],
    claims: [{ status: "verified" }], editorialQualityPassed: true
  }).allowed, false);
  const state = evaluateAutomaticPublication({
    article: { id: "a1", ...arrest, body: "متن", status: "approved", image_url: "https://x.test/a.jpg", image_source_url: "https://x.test", image_license: "CC BY" },
    workflow: { status: "in_progress" },
    managerReview: { classification: "manager_review", status: "approved", chief_decision_by: "chief-1", decision_by: "admin-1" },
    risk: { classification: "manager_review", formerBanned: true, requiresEditorOrAdminApproval: true },
    publicationReadiness: { ok: true },
    authorization: { authorized: true, source: "telegram_explicit_automatic_selection" }
  });
  assert.equal(state.canPublish, false);
  assert.notEqual(state.status, "ready_to_publish");
});

test("migration 0244 reopens blocked rows into the approval queue without publishing", () => {
  const sql = readFileSync(new URL("../migrations/0244_former_banned_editor_admin_approval.sql", import.meta.url), "utf8");
  assert.match(sql, /UPDATE editorial_review_queue/);
  assert.match(sql, /classification='manager_review'/);
  assert.match(sql, /EDITORIAL_POLICY_BLOCKED/);
  assert.match(sql, /auto_publish/);
  assert.doesNotMatch(sql, /status='published'|DELETE FROM|DROP TABLE/);
  // موارد هوشمند مسدودِ نامرتبط (مغایرت سیاست مدیر) بازگشایی نمی‌شوند.
  assert.match(sql, /decision_reason LIKE '%دسته ممنوعه%'/);
});

test("panel names the editor or admin approval gate", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.ok(panel.includes("تأیید دبیر یا مدیر سامانه"));
  assert.ok(panel.includes("حساس — تأیید دبیر یا مدیر سامانه"));
});
