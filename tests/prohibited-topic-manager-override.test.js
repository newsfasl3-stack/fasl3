import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  canOverrideProhibited, isApprovalManager, classifyManualUploadRisk, classifyEditorialRisk,
  evaluateDualApproval, PROHIBITED_APPROVAL_REASON, SENIOR_APPROVAL_REASON
} from "../src/editorial-policy.js";

const read = (name) => fs.readFileSync(new URL("../src/" + name, import.meta.url), "utf8");
const api = read("index.js"), radar = read("radar.js"), panel = read("panel.js");
const banned = { title: "بازداشت یک فعال مدنی در تهران", geography: "domestic" };

test("media manager and chief editor lift the banned-category block on any article", () => {
  assert.equal(classifyEditorialRisk(banned).classification, "blocked");
  for (const role of ["media_manager", "chief_editor", "admin", "development_manager"]) {
    assert.equal(canOverrideProhibited({ roles: [role] }), true, role);
    assert.equal(isApprovalManager({ roles: [role] }), true, role);
    const risk = classifyManualUploadRisk(banned, { roles: [role] });
    assert.equal(risk.classification, "standard");
    assert.equal(risk.blocked, false);
    assert.equal(risk.originalClassification, "blocked");
  }
});

test("other roles stay blocked and cannot approve", () => {
  for (const roles of [[], ["reporter"], ["desk_editor"], ["seo_editor"], ["fact_checker"], ["dept_society_editor"]]) {
    assert.equal(canOverrideProhibited({ roles }), false, roles.join());
    const risk = classifyManualUploadRisk(banned, { roles });
    assert.equal(risk.classification, "blocked");
    assert.equal(risk.seniorManagerOverride, false);
  }
  assert.equal(evaluateDualApproval({ queue: {}, actorId: "u", roles: ["dept_society_editor"] }).status, 403);
});

test("media manager can take the manager slot in the approval decision", () => {
  const result = evaluateDualApproval({ queue: {}, actorId: "m1", roles: ["media_manager"] });
  assert.equal(result.ok, true);
  assert.equal(result.complete, true);
});

test("other users' publish click on a banned-category article is queued for manager approval instead of dead-ending", () => {
  assert.ok(api.includes("PROHIBITED_APPROVAL_REASON"));
  assert.ok(api.includes('prohibited_topic_approval_requested'));
  assert.ok(api.includes('waiting_for:"media_manager_or_chief_editor"'));
  assert.ok(api.includes('currentRisk.classification === "blocked" && status === "published" && !publishedEdit && !contentChanged'));
  assert.match(PROHIBITED_APPROVAL_REASON, /مدیر رسانه، سردبیر یا مدیر ارشد/);
  assert.match(SENIOR_APPROVAL_REASON, /مدیر رسانه/);
});

test("a manager override frees a previously blocked queue row and is audited", () => {
  assert.ok(api.includes('currentRisk.seniorManagerOverride === true && editorialQueue?.classification === "blocked"'));
  assert.ok(api.includes('"senior_manager_banned_topic_override","article",id,{source:"article_save_or_publish"'));
});

test("media manager can publish, approve and decide in the API, queue route and panel", () => {
  assert.ok(api.includes('hasRole(actor,["admin","development_manager","media_manager","chief_editor"]) && !departmentEditor'));
  assert.ok(api.includes('hasRole(actor,["chief_editor","admin","media_manager","development_manager"])'));
  assert.ok(radar.includes('["admin","development_manager","media_manager","chief_editor"].includes(x)'));
  assert.ok(radar.includes("canOverrideProhibited(actor)"));
  assert.ok(panel.includes('has(["admin","development_manager","media_manager","chief_editor"])||deptIds.includes(a.desk_id)'));
});

test("publication still needs the explicit publish command and the normal readiness controls", () => {
  assert.ok(api.includes("انتشار فقط از مسیر نهایی صفحه ویرایش و با تأیید صریح کاربر مجاز است"));
  assert.ok(api.includes("implicitEditorialApproval=currentRisk.seniorManagerOverride===true||editorialApprovalEligibility"));
});
