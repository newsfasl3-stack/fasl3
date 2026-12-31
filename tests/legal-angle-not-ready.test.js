import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { needsProductionRegeneration } from "../src/drafts.js";
import { selectedNextStep } from "../src/selected-process.js";

const panel = fs.readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const drafts = fs.readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

test("legal-incomplete article is not awaiting/ready and has continue action", () => {
  assert.match(panel, /var awaiting=!terminal&&publishReady/);
  assert.match(panel, /articleLegalIncomplete\(a,w,q\)\?"تکمیل نگاه حقوقی"/);
  assert.match(panel, /ادامه پردازش و تکمیل نگاه حقوقی/);
  assert.match(panel, /else if\(legalBlock\)wrap\.appendChild/);
  assert.doesNotMatch(panel, /flow==="waiting_user"\)wrap\.appendChild\(h\("p",\{class:"mut"\},\["مراحل سیستمی کامل شده/);
  assert.match(panel, /max-width:min\(92vw,430px\)/);
});

test("production auto-completes legal angle instead of dead stop", () => {
  const body = "<p>" + "شهروند برای دریافت خدمت حضوری به کلانتری مراجعه می‌کند و سامانه هوشمند زمان مراجعه را کمتر می‌کند. ".repeat(20) + "</p>";
  assert.equal(needsProductionRegeneration({ title: "خدمات هوشمند پلیس", lead: "خدمات غیرحضوری پلیس اعلام شد", body, desk_id: "desk-rights" }), true);
  assert.match(drafts, /legalStillMissing \? "waiting_user"/);
  assert.match(selectedNextStep({}, { key: "legal_fix" }), /ادامه پردازش و تکمیل نگاه حقوقی/);
});
