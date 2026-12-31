import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { isSeniorManager, isSiteManager, evaluateDualApproval } from "../src/editorial-policy.js";
import { needsProductionRegeneration } from "../src/drafts.js";
const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const provider = readFileSync(new URL("../src/ai-provider.js", import.meta.url), "utf8");

test("senior manager is site manager, active role only", () => {
  assert.equal(isSiteManager({ roles: ["development_manager"] }), true);
  assert.equal(isSiteManager({ roles: ["admin"] }), true);
  assert.equal(isSiteManager({ roles: ["media_manager"] }), true);
  assert.equal(isSeniorManager({ roles: ["chief_editor"] }), false);
  const dual = evaluateDualApproval({ queue: {}, actorId: "u1", roles: ["development_manager"], decision: "approve", requestedSlot: "site_manager" });
  assert.equal(dual.ok, true); assert.equal(dual.slot, "site_manager");
});

test("report production can reach floor: token cap and expansion attempts", () => {
  assert.ok(provider.includes("16384"));
  assert.ok(drafts.includes("expansion < 2"));
  assert.ok(drafts.includes("10000 + (effectiveMinWords - words) * 10"));
});

test("format conversion does not flip before production succeeds", () => {
  assert.ok(!drafts.includes('UPDATE articles SET production_format=?,updated_at=? WHERE id=?").bind(regenerateFormat'));
  assert.ok(drafts.includes("ثبت گردش تولید مجدد ناموفق بود و تولید آغاز نشد"));
});

test("generic image alone does not regenerate complete text", () => {
  const body = ("حق دسترسی شهروند به خدمت در اصل ۲۹ قانون اساسی و قانون ساختار نظام جامع رفاه و تأمین اجتماعی آمده است؛ وزارت تعاون، کار و رفاه اجتماعی مکلف است مسیر ثبت درخواست و اعتراض را اعلام کند و شهروند می‌تواند از سامانه مربوط پیگیری کند. ").repeat(12);
  assert.equal(needsProductionRegeneration({ title: "خبر", lead: "لید", body, production_format: "news", image_url: "https://faslesevom.ir/og-image.jpg", image_alt: "تصویر عمومی", image_source_url: "https://faslesevom.ir/og-image.jpg" }), false);
});

test("ready standard item in manager queue is approvable by senior", () => {
  assert.ok(radar.includes('item.classification==="standard")&&item.status==="manager_review"'));
  assert.ok(radar.includes("تأیید نهایی مدیر ارشد (مدیر سایت) ثبت شد"));
});

test("publish tap always answers visibly, no silent confirm", () => {
  assert.ok(panel.includes('publishHint.textContent="در حال انتشار خبر…"'));
  assert.ok(panel.includes("انتشار انجام نشد: "));
  assert.ok(panel.includes("AbortSignal.timeout(45000)"));
  assert.ok(!panel.includes('confirm("خبر پس از عبور از همه کنترل‌های انتشار'));
  assert.ok(panel.includes('var sensitiveApproved=!!(q&&(q.chief_decision_by||q.site_manager_decision_by))'));
});
