import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  isApprovalManager, isSeniorManager, classifyManualUploadRisk, classifyEditorialRisk,
  evaluateDualApproval, SENIOR_APPROVAL_REASON
} from "../src/editorial-policy.js";

const read = (name) => fs.readFileSync(new URL("../src/" + name, import.meta.url), "utf8");
const api = read("index.js"), radar = read("radar.js"), policy = read("editorial-policy.js");
const banned = { title: "بازداشت یک فعال مدنی در تهران", geography: "domestic" };

// قاعده قطعی شهرام: دسته ممنوعه مطلق است؛ هیچ نقشی — حتی مدیر ارشد —
// override ندارد و خبر ممنوعه برای تأیید هیچ مدیری صف نمی‌شود.

test("no role downgrades the former banned category to standard", () => {
  assert.equal(classifyEditorialRisk(banned).classification, "manager_review");
  for (const role of ["media_manager", "chief_editor", "managing_director", "admin", "development_manager", "reporter", "desk_editor", "auditor"]) {
    const risk = classifyManualUploadRisk(banned, { roles: [role] });
    assert.equal(risk.classification, "manager_review", role);
    assert.equal(risk.blocked, false, role);
    assert.equal(risk.formerBanned, true, role);
    assert.equal(risk.seniorManagerOverride, false, role);
  }
  // جغرافیا و دپارتمان بین‌الملل هم ممنوعیت را تنزل نمی‌دهد.
  assert.equal(classifyEditorialRisk({ title: "حکم بازداشت یک مقام خارجی", deskCode: "world", geography: "international" }).classification, "manager_review");
  // نشانه ممنوعه پنهان در بدنه هم گرفته می‌شود.
  assert.equal(classifyEditorialRisk({ title: "نشست حقوقی", lead: "گفت‌وگو ادامه دارد.", body: "در حاشیه نشست یک نفر بازداشت شد." }).classification, "manager_review");
});

test("the override machinery is gone from the policy and the API", () => {
  for (const src of [policy, api, radar]) {
    assert.ok(!src.includes("canOverrideProhibited"));
    assert.ok(!src.includes("PROHIBITED_OVERRIDE_ROLES"));
    assert.ok(!src.includes("PROHIBITED_APPROVAL_REASON"));
    assert.ok(!src.includes("prohibited_topic_approval_requested"));
    assert.ok(!src.includes("senior_manager_banned_topic_override"));
  }
  assert.ok(!api.includes("seniorManagerOverride"));
});

test("approval manager is only the senior manager (active admin/development_manager)", () => {
  assert.equal(isApprovalManager({ roles: ["admin"] }), true);
  assert.equal(isApprovalManager({ roles: ["development_manager"] }), true);
  for (const role of ["media_manager", "chief_editor", "managing_director", "dept_society_editor", "reporter"]) {
    assert.equal(isApprovalManager({ roles: [role] }), false, role);
    assert.equal(isSeniorManager({ roles: [role] }), false, role);
  }
  // فقط نقش فعال سنجیده می‌شود، نه allRoles.
  assert.equal(isSeniorManager({ allRoles: ["admin"], roles: ["dept_citizenship_editor"] }), false);
  assert.match(SENIOR_APPROVAL_REASON, /مدیر ارشد/);
  assert.doesNotMatch(SENIOR_APPROVAL_REASON, /مدیر رسانه یا سردبیر/);
});

test("single sensitive approval by a non-senior manager does not complete", () => {
  for (const role of ["media_manager", "chief_editor", "managing_director", "dept_society_editor", "reporter"]) {
    const result = evaluateDualApproval({ queue: {}, actorId: "u-" + role, roles: [role] });
    assert.equal(result.ok, false, role);
    assert.equal(result.status, 403, role);
  }
  const senior = evaluateDualApproval({ queue: {}, actorId: "sh", roles: ["development_manager"] });
  assert.equal(senior.ok, true);
  assert.equal(senior.complete, true);
  // رد برای مدیران تحریریه آزاد است؛ خبرنگار رد هم نمی‌کند.
  assert.equal(evaluateDualApproval({ queue: {}, actorId: "c1", roles: ["chief_editor"], decision: "reject" }).ok, true);
  assert.equal(evaluateDualApproval({ queue: {}, actorId: "r1", roles: ["reporter"], decision: "reject" }).status, 403);
});

test("publish paths queue former banned for editor or admin approval and others for the senior manager", () => {
  // ذخیره/انتشار خبر ممنوعه با ۴۰۹ مسدود می‌شود، نه صف تأیید مدیر.
  assert.ok(api.includes("currentRisk.formerBanned"));
  assert.ok(api.includes('code:"EDITORIAL_POLICY_BLOCKED"'));
  // خبر دیگران فقط در انتظار تأیید نهایی مدیر ارشد می‌ماند.
  assert.ok(api.includes("!isSeniorManager(actor)"));
  assert.ok(api.includes('waiting_for:"senior_manager"'));
  assert.ok(api.includes("senior_manager_approval_requested"));
  assert.ok(radar.includes('decision==="approve"&&!isSeniorManager(actor)'));
});

test("automatic publication of others' news waits for the senior manager", () => {
  assert.ok(api.includes("دروازه مرکزی تأیید نهایی"));
  assert.ok(api.includes("const seniorFinalApproval"));
  assert.ok(api.includes('waiting_for: "senior_manager"'));
});

test("publication still needs the explicit publish command and the normal readiness controls", () => {
  assert.ok(api.includes("انتشار فقط از مسیر نهایی صفحه ویرایش و با تأیید صریح کاربر مجاز است"));
  assert.ok(api.includes("implicitEditorialApproval=editorialApprovalEligibility"));
});
