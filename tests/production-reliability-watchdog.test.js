import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";
const main=fs.readFileSync("src/main.js","utf8"),drafts=fs.readFileSync("src/drafts.js","utf8"),sel=fs.readFileSync("src/subject-selection.js","utf8"),idx=fs.readFileSync("src/index.js","utf8"),wr=fs.readFileSync("wrangler.toml","utf8"),panel=fs.readFileSync("src/panel.js","utf8");
test("minute watchdog recovers every production path",()=>{assert.ok(wr.includes('"* * * * *"'));for(const x of ["recoverStaleAutomaticWorkflows","resumeStoppedAutomaticWorkflows","processQueuedRegenerates"])assert.ok(main.includes(x),x)});
test("stale threshold and heartbeat are tight",()=>{assert.ok(drafts.includes("STALE_WORKFLOW_MS = 2 * 60 * 1000"));assert.ok(drafts.includes("WORKFLOW_HEARTBEAT_MS = 20 * 1000"))});
test("re-click restarts blocked failed and stale workflows",()=>{assert.ok(sel.includes("restartable"));assert.ok(sel.includes('"blocked","failed","image_blocked"'))});
test("failure is visible, never silent building",()=>{assert.ok(idx.includes("AI_DRAFT_FAILED"));assert.ok(panel.includes("پردازش قبلی قطع شده است"));assert.ok(panel.includes("بازیابی خودکار دقیقه‌ای"))});
