import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  EDITORIAL_MANAGER_ROLES, DEPARTMENT_EDITOR_ROLES, EDITORIAL_CONTRIBUTOR_ROLES,
  EDITORIAL_PRODUCTION_ROLES, EDITORIAL_MENU_ROLES, NON_EDITORIAL_ROLES,
  DESK_AI_CODE, AI_DESK_CODE, DEPT_ROLE_DESK,
  canReadEditorial, canUseWorkflows, canSelectSubject, canRunDrafts,
  canManageDrafts, canManageRadar, isPersonalFinancePath
} from "../src/role-view.js";
import {
  classifyEditorialRisk, classifyManualUploadRisk, isSeniorManager,
  isApprovalManager, evaluateDualApproval
} from "../src/editorial-policy.js";

const src = (name) => readFileSync(new URL("../src/" + name, import.meta.url), "utf8");
const actor = (role, extra = {}) => ({ id: "u-" + role, roles: [role], ...extra });

test("ماتریس نقش‌ها: ۲۴ نقش منو، ۲۳ نقش تولیدی، بازرس مشاهده‌ای", () => {
  assert.equal(EDITORIAL_MANAGER_ROLES.length, 5);
  assert.equal(DEPARTMENT_EDITOR_ROLES.length, 7);
  assert.equal(EDITORIAL_CONTRIBUTOR_ROLES.length, 11);
  assert.equal(EDITORIAL_PRODUCTION_ROLES.length, 23);
  assert.equal(EDITORIAL_MENU_ROLES.length, 24);
  assert.ok(DEPARTMENT_EDITOR_ROLES.includes("dept_other_editor"));
  assert.equal(DESK_AI_CODE.other, "other");
  assert.equal(AI_DESK_CODE.other, "other");
});

test("هر ۲۳ نقش تولیدی گردش و انتخاب سوژه دارد؛ دبیر فقط دامنه خودش", () => {
  for (const role of EDITORIAL_PRODUCTION_ROLES) {
    const a = actor(role);
    assert.equal(canReadEditorial(a), true, role);
    assert.equal(canUseWorkflows(a), true, role);
    assert.equal(canRunDrafts(a), true, role);
    if (DEPARTMENT_EDITOR_ROLES.includes(role)) {
      const ownDesk = DEPT_ROLE_DESK[role];
      assert.equal(canSelectSubject(a, { deskCode: ownDesk }), true, role + " own desk");
      assert.equal(canSelectSubject(a, { aiDeskCode: DESK_AI_CODE[ownDesk] }), true, role + " own ai desk");
      const otherDesk = ownDesk === "rights" ? "society" : "rights";
      assert.equal(canSelectSubject(a, { deskCode: otherDesk }), false, role + " other desk");
      assert.equal(canRunDrafts(a, { deskCode: otherDesk, authorId: "someone-else" }), false, role + " drafts other");
    } else {
      assert.equal(canSelectSubject(a, { deskCode: "rights" }), true, role);
    }
  }
  // همکار تحریریه پرونده دیگران را تدوین نمی‌کند، پرونده خودش را می‌کند.
  const reporter = actor("reporter");
  assert.equal(canRunDrafts(reporter, { authorId: reporter.id }), true);
  assert.equal(canRunDrafts(reporter, { authorId: "other", deskCode: "rights" }), false);
  assert.equal(canManageDrafts(actor("desk_editor")), true);
  assert.equal(canManageRadar(actor("desk_editor")), false);
  assert.equal(canManageRadar(actor("development_manager")), true);
});

test("بازرس: مشاهده تحریریه و هزینه خودش باز، انتخاب/گردش/تدوین بسته", () => {
  const auditor = actor("auditor");
  assert.equal(canReadEditorial(auditor), true);
  assert.equal(canUseWorkflows(auditor), false);
  assert.equal(canSelectSubject(auditor), false);
  assert.equal(canRunDrafts(auditor), false);
  assert.equal(isPersonalFinancePath("/api/finance/my/expenses", "GET"), true);
  assert.equal(isPersonalFinancePath("/api/finance/my/expenses", "POST"), true);
  assert.equal(isPersonalFinancePath("/api/finance/documents", "POST"), true);
  assert.equal(isPersonalFinancePath("/api/finance/me", "GET"), true);
  assert.equal(isPersonalFinancePath("/api/finance/payroll", "GET"), false);
  assert.equal(isPersonalFinancePath("/api/finance/members", "GET"), false);
  assert.equal(isPersonalFinancePath("/api/finance/documents", "DELETE"), false);
});

test("نقش مالی/فنی/کارمند از تحریریه رد است؛ مدیر مالی فقط مالی", () => {
  for (const role of NON_EDITORIAL_ROLES) {
    const a = actor(role);
    assert.equal(canReadEditorial(a), false, role);
    assert.equal(canUseWorkflows(a), false, role);
    assert.equal(canSelectSubject(a), false, role);
    assert.equal(canRunDrafts(a), false, role);
  }
});

test("فقط نقش فعال سنجیده می‌شود، نه allRoles", () => {
  const shahramAsDept = { id: "sh", roles: ["dept_citizenship_editor"], allRoles: ["admin", "development_manager", "dept_citizenship_editor"] };
  assert.equal(isSeniorManager(shahramAsDept), false);
  assert.equal(isApprovalManager(shahramAsDept), false);
  assert.equal(isSeniorManager(actor("admin")), true);
  assert.equal(isSeniorManager(actor("development_manager")), true);
  assert.equal(isSeniorManager(actor("chief_editor")), false);
  assert.equal(isSeniorManager(actor("media_manager")), false);
});

test("دسته ممنوعه برای admin و مدیر توسعه هم blocked است و override ندارد", () => {
  const banned = { title: "بازداشت یک فعال مدنی در تهران", lead: "او بازداشت شد." };
  assert.equal(classifyEditorialRisk(banned).classification, "manager_review");
  for (const role of ["admin", "development_manager", "media_manager", "chief_editor"]) {
    const risk = classifyManualUploadRisk(banned, actor(role));
    assert.equal(risk.classification, "manager_review", role);
    assert.equal(risk.seniorManagerOverride, false, role);
  }
  const policy = src("editorial-policy.js");
  assert.ok(!policy.includes("PROHIBITED_OVERRIDE_ROLES"));
  assert.ok(!policy.includes("canOverrideProhibited"));
});

test("نشانه ممنوعه فقط در بدنه گرفته می‌شود و جغرافیا/دپارتمان تنزل نمی‌دهد", () => {
  const bodyOnly = classifyEditorialRisk({
    title: "نشست حقوقی در بروکسل", lead: "گفت‌وگو درباره همکاری قضایی ادامه دارد.",
    body: "<p>در حاشیه نشست گفته شد یک نفر بازداشت شد و پرونده او بررسی می‌شود.</p>",
    deskTitle: "حقوق بین‌الملل", deskCode: "world", geography: "international"
  });
  assert.equal(bodyOnly.classification, "manager_review");
  const prisonBody = classifyEditorialRisk({
    title: "گزارش وضعیت یک مرکز نگهداری", lead: "بازدید رسمی انجام شد.",
    body: "این مصوبه پیش‌تر تصویب شده بود و فرد به حبس محکوم شد."
  });
  assert.equal(prisonBody.classification, "manager_review");
});

test("خبر تقنینی واقعی اصلاح مجازات حبس blocked نیست", () => {
  const legislative = classifyEditorialRisk({
    title: "طرح اصلاح مجازات حبس در مجلس بررسی شد",
    lead: "لایحه اصلاح مجازات حبس برای بررسی به کمیسیون ارجاع شد.",
    body: "نمایندگان درباره کاهش مجازات حبس و جایگزین‌های آن گفت‌وگو کردند."
  });
  assert.notEqual(legislative.classification, "manager_review");
});

test("تأیید نهایی: approve فقط مدیر ارشد، reject برای مدیران تحریریه", () => {
  assert.equal(evaluateDualApproval({ actorId: "1", roles: ["chief_editor"], decision: "approve" }).ok, false);
  assert.equal(evaluateDualApproval({ actorId: "1", roles: ["media_manager"], decision: "approve" }).ok, false);
  assert.equal(evaluateDualApproval({ actorId: "1", roles: ["managing_director"], decision: "approve" }).ok, false);
  const senior = evaluateDualApproval({ actorId: "1", roles: ["development_manager"], decision: "approve", requestedSlot: "chief_editor" });
  assert.equal(senior.ok, true);
  assert.equal(senior.slot, "site_manager");
  assert.equal(evaluateDualApproval({ actorId: "1", roles: ["admin"], decision: "approve" }).ok, true);
  assert.equal(evaluateDualApproval({ actorId: "1", roles: ["chief_editor"], decision: "reject" }).ok, true);
  assert.equal(evaluateDualApproval({ actorId: "1", roles: ["reporter"], decision: "reject" }).ok, false);
});

test("گیت‌های سرور در index هم‌خوان با منو و دروازه تأیید نهایی خودکار", () => {
  const index = src("index.js");
  assert.ok(index.includes('path === "/api/dashboard/summary"'));
  assert.ok(index.includes("canReadEditorial(actor)"));
  assert.ok(index.includes("ساخت سوژه برای غیرتحریریه و بازرس بسته است"));
  assert.ok(index.includes("وضعیت اینستاگرام فقط در اختیار مدیران تحریریه است"));
  assert.ok(index.includes("isPersonalFinancePath(path, method)"));
  assert.ok(index.includes("دروازه مرکزی تأیید نهایی"));
  assert.ok(index.includes("seniorFinalApproval"));
  assert.ok(index.includes("waiting_for: \"senior_manager\""));
  assert.ok(!index.includes("canOverrideProhibited"));
  assert.ok(!index.includes("PROHIBITED_APPROVAL_REASON"));
  // مدیر توسعه در خواندن سراسری جزئیات/بررسی مطلب (از راه مدیران تحریریه)
  assert.ok(index.includes("const globalReader=isEditorialManager(actor)"));
});

test("رادار: مالی/فنی در canRead نیست و dept_other در aiMap و drafts هست", () => {
  const radar = src("radar.js");
  assert.ok(!radar.includes("finance_support_manager"));
  assert.ok(!radar.includes("technical_support"));
  assert.ok(radar.includes("DESK_AI_CODE"));
  const drafts = src("drafts.js");
  assert.ok(drafts.includes("dept_other_editor"));
  assert.ok(drafts.includes("UNKNOWN_DRAFT_ACTION"));
});

test("انتخاب دوباره سوژه گردش selected/failed را ادامه می‌دهد", () => {
  const selection = src("subject-selection.js");
  assert.ok(selection.includes("shouldStartDraft"));
  assert.ok(/selected/.test(selection) && /failed/.test(selection));
});

test("watchdog موارد حساس قدیمی را خودکار آزاد نمی‌کند", () => {
  const watchdog = src("workflow-watchdog.js");
  assert.ok(watchdog.includes("releaseFalsePositiveSensitiveItems"));
  assert.ok(watchdog.includes("return 0;"));
  assert.ok(!watchdog.includes("classifyEditorialRisk"));
});
