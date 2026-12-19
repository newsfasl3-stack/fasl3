import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const api = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

test("senior manager exception is limited to manually uploaded articles they authored", () => {
  assert.match(api, /classifyManualUploadRisk/);
  assert.match(api, /isSeniorManager\(actor\)&&old\.author_id===actor\.id\?actor:null/);
  assert.match(api, /isSeniorManager\(actor\)&&article\.author_id===actor\.id\?actor:null/);
  // صفحه آمادگی انتشار و مسیر تأیید تحریریه نیز باید همان استثنای خبر دستی مدیر را اعمال کنند.
  assert.match(api, /risk=classifyManualUploadRisk\(\{title:article\.title,lead:article\.lead,body:article\.body/);
  assert.ok(api.includes('risk.seniorManagerOverride&&workflow.status==="blocked"&&workflow.stop_code==="EDITORIAL_POLICY_BLOCKED"?"waiting_user"'));
  assert.ok(api.includes('risk.seniorManagerOverride&&article.editorial_status==="blocked"&&article.editorial_classification==="blocked"'));
  assert.ok(api.includes('if(risk.seniorManagerOverride&&queue?.status==="blocked"&&queue?.classification==="blocked")'));
  assert.ok(api.includes('if(risk.seniorManagerOverride)await audit(env.DB,actor,"senior_manager_banned_topic_override"'));
  assert.ok(api.includes('actor.panelAccess.includes(scopedSection) && !isSeniorManager(actor)'));
  assert.ok(api.includes('const globalArticleEditor = hasRole(actor,["admin","development_manager"'));
});

test("senior manager override does not enable automatic or implicit publication", () => {
  assert.match(api, /انتشار فقط از مسیر نهایی صفحه ویرایش و با تأیید صریح کاربر مجاز است/);
  assert.match(api, /implicitEditorialApproval=currentRisk\.seniorManagerOverride===true\|\|editorialApprovalEligibility/);
  assert.ok(api.includes('old.status!=="published" && !isSeniorManager(actor)'));
});
