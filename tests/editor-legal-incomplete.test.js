import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";
const panel=fs.readFileSync("src/panel.js","utf8"),index=fs.readFileSync("src/index.js","utf8");
test("readiness includes legal angle",()=>{assert.ok(index.includes('code:"LEGAL_ANGLE_MISSING"'));assert.ok(index.includes("legalAnglePublishBlock(article)"))});
test("editor hides publish and shows inline continue",()=>{assert.ok(panel.includes("legalStageBox"));assert.ok(panel.includes("publishBtn.hidden=!id||!publishRole||legalIncomplete||a.publish_ready===false"));assert.ok(panel.includes("ادامه پردازش و تکمیل نگاه حقوقی"))});
test("no raw approval UUID or bottom toast overlay",()=>{assert.ok(index.includes("dept_editor_approved_name"));assert.ok(panel.includes("^[0-9a-f]{8}"));assert.ok(panel.includes("#toast{position:fixed;top:calc(10px"));assert.ok(!panel.includes("#toast{position:fixed;top:auto;bottom:"))});
