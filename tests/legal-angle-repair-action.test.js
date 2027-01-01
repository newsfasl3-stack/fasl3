import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");

test("explicit legal-angle repair bypasses the short-draft-only gate", () => {
  assert.match(drafts, /explicitLegalRepair=legalWorkflow\?\.stop_code==="LEGAL_ANGLE_MISSING"\|\|\/نگاه حقوقی متن کامل نیست\//);
  assert.match(drafts, /articleLegalIssues=legalAngleCoreIssues\(assessLegalAnalysisRelevance/);
  assert.match(drafts, /force:true,legalRepair:true/);
  assert.match(drafts, /existingArticleContext: options\.legalRepair === true/);
  assert.match(drafts, /ترمیم هدفمند نگاه حقوقی آغاز شد/);
  assert.match(drafts, /article\.manual_draft\)return json\(\{error:/);
});

test("explicit legal repair overrides informational exemption only for that action", () => {
  assert.match(drafts, /forceLegalAnalysis: options\.legalRepair === true/);
  assert.match(drafts, /informational: !options\.forceLegalAnalysis && !isReport/);
  assert.match(drafts, /options\.forceLegalAnalysis === true \|\| isReport/);
  assert.match(drafts, /شماره ماده، مهلت، ضمانت اجرا یا اختیار قانونی را حدس نزن/);
});

test("article editor renders one legal repair action and avoids duplicate blocker copy", () => {
  assert.doesNotMatch(panel, /generationStatus\.appendChild\(legalContinueButton/);
  assert.match(panel, /legalStageBox\.appendChild\(legalContinueButton/);
  assert.match(panel, /تکمیل نگاه حقوقی پیش‌نیاز تأیید نهایی است/);
});

test("editorial workspace uses restrained navy-gold styling and compact layout", () => {
  assert.match(panel, /--bg:#f4f6fa;--surface:#fff;--surface2:#f1f4f8/);
  assert.match(panel, /--accent:#173a5e;--accent-soft:#f3e4bc/);
  assert.match(panel, /\.workspace\{grid-template-columns:210px minmax\(0,1fr\);gap:16px\}/);
});


test("legal repair button reaches the authenticated draft action and the production route is mounted", () => {
  assert.match(panel, /api\("\/api\/drafts\/run","POST",\{action:"complete_short_draft",article_id:articleId\}\)/);
  assert.match(main, /pathname === "\/api\/drafts\/run" \|\| pathname === "\/api\/radar\/drafts\/run"/);
  assert.match(drafts, /DRAFT_ACTIONS = \["", "attach_image", "complete_short_draft"/);
  assert.match(drafts, /if\(body\.action==="complete_short_draft"&&articleId\)/);
  assert.match(drafts, /legal_repair:true/);
  assert.match(drafts, /json_extract\(w\.input_json,'\$\.legal_repair_status'\)='queued'/);
  assert.match(drafts, /input\.legal_repair_status === "queued" \|\| input\.legal_repair_status === "running"/);
  assert.match(drafts, /'\$\.legal_repair_status','completed'/);
  assert.match(drafts, /'\$\.legal_repair_status','failed'/);
});
