import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const api = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

test("senior manager exception is limited to manually uploaded articles they authored", () => {
  assert.match(api, /classifyManualUploadRisk\(\{title,lead,body,deskTitle:riskDesk\?\.title\|\|"",deskCode:riskDesk\?\.code\|\|""\},actor\)/);
  assert.match(api, /isSeniorManager\(actor\)&&old\.author_id===actor\.id\?actor:null/);
  assert.match(api, /isSeniorManager\(actor\)&&article\.author_id===actor\.id\?actor:null/);
  assert.match(api, /senior_manager_banned_topic_override:risk\.seniorManagerOverride/);
  assert.match(api, /actor\.panelAccess\.includes\(scopedSection\) && !isSeniorManager\(actor\)/);
  assert.match(api, /development_manager.*media_manager/);
});

test("senior manager override does not enable automatic or implicit publication", () => {
  assert.match(api, /انتشار فقط از مسیر نهایی صفحه ویرایش و با تأیید صریح کاربر مجاز است/);
  assert.match(api, /implicitEditorialApproval=currentRisk\.seniorManagerOverride===true\|\|editorialApprovalEligibility/);
  assert.match(api, /senior_manager_banned_topic_override:currentRisk\.seniorManagerOverride===true/);
  assert.match(api, /status===\"published\"&&old\.status!==\"published\"&&!isSeniorManager\(actor\)/);
});
