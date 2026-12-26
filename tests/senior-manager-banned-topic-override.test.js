import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { classifyManualUploadRisk, classifyEditorialRisk } from "../src/editorial-policy.js";

const api = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const banned = { title: "بازداشت یک فعال مدنی در تهران", geography: "domestic" };

// دسته ممنوعه مطلق است: مدیر ارشد هم override ندارد؛ نه روی خبر خودش،
// نه روی خبر دیگران، نه در بارگذاری دستی و نه در صفحه آمادگی انتشار.

test("former banned category stays sensitive for the senior manager on any article", () => {
  for (const role of ["admin", "development_manager", "media_manager", "chief_editor"]) {
    const risk = classifyManualUploadRisk(banned, { roles: [role] });
    assert.equal(risk.classification, "manager_review", role);
    assert.equal(risk.seniorManagerOverride, false, role);
  }
  assert.equal(classifyEditorialRisk(banned).blocked, false);
  assert.equal(classifyEditorialRisk(banned).formerBanned, true);
  // هیچ مسیر override در API نمانده است.
  assert.doesNotMatch(api, /classifyManualUploadRisk/);
  assert.doesNotMatch(api, /canOverrideProhibited/);
  assert.doesNotMatch(api, /seniorManagerOverride/);
  assert.doesNotMatch(api, /senior_manager_banned_topic_override/);
  // آمادگی انتشار و ذخیره/انتشار، ممنوعه را مسدود می‌کنند و آزاد نمی‌کنند.
  assert.ok(api.includes("currentRisk.formerBanned"));
  assert.ok(api.includes("markArticleEditorialBlocked"));
  assert.ok(api.includes('code:"EDITORIAL_POLICY_BLOCKED"'));
});

test("senior manager has no implicit or automatic publication bypass", () => {
  assert.match(api, /انتشار فقط از مسیر نهایی صفحه ویرایش و با تأیید صریح کاربر مجاز است/);
  // تأیید ضمنی فقط از واجدشرایط‌بودن تحریریه می‌آید، نه از override ممنوعه.
  assert.ok(api.includes("implicitEditorialApproval=editorialApprovalEligibility"));
  assert.doesNotMatch(api, /implicitEditorialApproval=currentRisk\.seniorManagerOverride/);
  // انتشار خودکار خبر دیگران در دروازه مرکزی در انتظار مدیر ارشد می‌ماند.
  assert.ok(api.includes("دروازه مرکزی تأیید نهایی"));
  assert.ok(api.includes("if (!seniorFinalApproval)"));
  assert.ok(api.includes('waiting_for: "senior_manager"'));
  // خبر دیگران با کلیک غیرمدیر ارشد منتشر نمی‌شود و به صف او می‌رود.
  assert.ok(api.includes("!publishedEdit && status===\"published\" && old.status!==\"published\" && !isSeniorManager(actor)"));
});
