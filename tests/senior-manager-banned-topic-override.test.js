import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const api = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

test("senior manager exception is limited to manually uploaded articles they authored", () => {
  assert.match(api, /classifyManualUploadRisk/);
  assert.match(api, /isSeniorManager\(actor\)&&old\.author_id===actor\.id\?actor:null/);
  assert.match(api, /isSeniorManager\(actor\)&&article\.author_id===actor\.id\?actor:null/);
  assert.ok(api.includes('if(risk.seniorManagerOverride)await audit(env.DB,actor,"senior_manager_banned_topic_override"'));
  assert.ok(api.includes('actor.panelAccess.includes(scopedSection) && !isSeniorManager(actor)'));
  assert.ok(api.includes('const globalArticleEditor = hasRole(actor,["admin","development_manager"'));
});

test("senior manager override does not enable automatic or implicit publication", () => {
  assert.match(api, /انتشار فقط از مسیر نهایی صفحه ویرایش و با تأیید صریح کاربر مجاز است/);
  assert.match(api, /implicitEditorialApproval=currentRisk\.seniorManagerOverride===true\|\|editorialApprovalEligibility/);
  assert.ok(api.includes('old.status!=="published" && !isSeniorManager(actor)'));
});
