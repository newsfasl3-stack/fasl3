import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isSeniorManager, SENIOR_APPROVAL_REASON } from "../src/editorial-policy.js";

test("senior manager is admin/development manager, not chief or dept editor", () => {
  assert.equal(isSeniorManager({ roles: ["admin"] }), true);
  assert.equal(isSeniorManager({ roles: ["development_manager"] }), true);
  // فقط نقش فعال: ورود با نقش دبیر، اختیار مدیر ارشد نمی‌دهد.
  assert.equal(isSeniorManager({ allRoles: ["admin", "dept_citizenship_editor"], roles: ["dept_citizenship_editor"] }), false);
  assert.equal(isSeniorManager({ roles: ["chief_editor"] }), false);
  assert.equal(isSeniorManager({ roles: ["media_manager"] }), false);
  assert.equal(isSeniorManager({ roles: ["managing_director"] }), false);
  assert.equal(isSeniorManager({ roles: ["dept_society_editor"] }), false);
  assert.match(SENIOR_APPROVAL_REASON, /مدیر ارشد/);
});

test("publish paths queue others for senior approval", () => {
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.ok(index.includes("!isSeniorManager(actor)"));
  assert.ok(index.includes('waiting_for:"senior_manager"'));
  assert.ok(index.includes("senior_manager_approval_requested"));
  // انتشار خودکار خبر دیگران هم در دروازه مرکزی در انتظار او می‌ماند.
  assert.ok(index.includes("دروازه مرکزی تأیید نهایی"));
  assert.ok(index.includes("if (!seniorFinalApproval)"));
  assert.ok(radar.includes('decision==="approve"&&!isSeniorManager(actor)'));
  assert.ok(panel.includes("در انتظار تأیید نهایی مدیر ارشد"));
  assert.ok(panel.includes("خبر دیگران فقط با تأیید نهایی مدیر ارشد منتشر می‌شود و خبر خود مدیر ارشد مستقیم منتشر می‌شود"));
  assert.ok(!panel.includes("خبر دیگران فعلاً فقط با تأیید نهایی مدیر ارشد، مدیر رسانه یا سردبیر منتشر می‌شود"));
});
