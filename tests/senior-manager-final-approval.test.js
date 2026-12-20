import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isSeniorManager, SENIOR_APPROVAL_REASON } from "../src/editorial-policy.js";

test("senior manager is admin/development manager, not chief or dept editor", () => {
  assert.equal(isSeniorManager({ roles: ["admin"] }), true);
  assert.equal(isSeniorManager({ roles: ["development_manager"] }), true);
  assert.equal(isSeniorManager({ allRoles: ["admin", "dept_citizenship_editor"], roles: ["dept_citizenship_editor"] }), true);
  assert.equal(isSeniorManager({ roles: ["chief_editor"] }), false);
  assert.equal(isSeniorManager({ roles: ["dept_society_editor"] }), false);
  assert.match(SENIOR_APPROVAL_REASON, /مدیر ارشد/);
});

test("publish paths queue others for senior approval", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.ok(index.includes('!isApprovalManager(actor)'));
  assert.ok(index.includes('waiting_for:"senior_manager"'));
  assert.ok(index.includes("senior_manager_approval_requested"));
  assert.ok(radar.includes('decision==="approve"&&!isApprovalManager(actor)'));
  assert.ok(panel.includes("در انتظار تأیید مدیر ارشد"));
  assert.ok(panel.includes("خبر دیگران فعلاً فقط با تأیید نهایی مدیر ارشد، مدیر رسانه یا سردبیر منتشر می‌شود"));
});
