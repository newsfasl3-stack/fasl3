import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

// اسکرین‌شات شهرام (۲۲ آذر ۱۴۰۵): سوژه بازداشت مهر با اولویت ۹۰ بالای
// «بانک سوژه‌ها و رادار خبری» با دکمه عادی انتخاب دیده می‌شد و سوژه‌های
// زیر آن ۲ تا ۳ روز قدیمی بودند. علت: فهرست بانک طبقه‌بندی تحریریه را
// اعمال نمی‌کرد، مرتب‌سازی فقط با امتیاز بود، فیلتر تازگی نداشت و
// پاک‌سازی ۲۴ ساعته هر سوژه دارای ردیف صف را برای همیشه نگه می‌داشت.

test("subject bank classifies every listed item at read time", () => {
  assert.ok(radar.includes("item.editorial_classification=risk.classification"));
  assert.ok(radar.includes("item.editorial_reason=risk.reason"));
  assert.ok(radar.includes("item.requires_dual_approval=risk.classification===\"manager_review\""));
});

test("blocked subjects sort last in the bank, never as top priority", () => {
  assert.ok(radar.includes("const classificationRank={standard:0,manager_review:1,blocked:2}"));
  assert.ok(radar.includes("classificationRank[a.editorial_classification]"));
});

test("active bank only shows fresh radar subjects (24-hour expiry in list)", () => {
  assert.ok(radar.includes("(i.status!='new' OR i.discovered_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-24 hours'))"));
  assert.ok(radar.includes("ORDER BY COALESCE(i.published_at,i.discovered_at) DESC,i.discovered_at DESC"));
});

test("panel marks blocked subjects with reason and no production selection", () => {
  assert.ok(panel.includes('item.editorial_classification==="blocked"'));
  assert.ok(panel.includes("مسدود — دسته ممنوعه"));
  assert.ok(panel.includes("قابل انتخاب نیست — دسته ممنوعه"));
  assert.ok(panel.includes("blockedButton.disabled=true"));
});

test("panel marks sensitive subjects as dual-approval, distinct from blocked", () => {
  assert.ok(panel.includes('item.editorial_classification==="manager_review"'));
  assert.ok(panel.includes("حساس — تأیید دوگانه سردبیر و مدیر سایت"));
});

test("24-hour cleanup expires stale raw subjects even with a queue row", () => {
  // فقط تصمیم گرفته‌شده یا گردش فعال سوژه را نگه می‌دارد؛ مسدود و حساس
  // بی‌تصمیم هم منقضی می‌شوند و ردیف صفشان پیش از خود سوژه حذف می‌شود.
  assert.ok(worker.includes("q.status IN ('approved','published')"));
  assert.ok(worker.includes("NOT EXISTS (SELECT 1 FROM publication_workflows w WHERE w.radar_item_id=radar_items.id)"));
  assert.ok(worker.includes("DELETE FROM editorial_review_queue WHERE radar_item_id IN"));
  assert.ok(worker.includes("story_idea_id IS NULL"));
  assert.doesNotMatch(worker, /DELETE\s+FROM\s+articles/i);
});

test("untriaged banned subjects are not suggested on Telegram", () => {
  const guards = radar.match(/classification==="blocked"\)continue/g) || [];
  assert.ok(guards.length >= 2, "telegram alert and digest both skip blocked subjects");
});

// اسکرین‌شات موبایل شهرام: رادیوهای «انتخاب انتشار» دایره‌های عظیم جدا از
// برچسب بودند، چون قاعده عمومی input عرض ۱۰۰٪ و ارتفاع ۴۲px را روی
// رادیو هم اعمال می‌کرد و برخلاف چک‌باکس استثنایی برای رادیو نبود.
test("publication-choice radios are normal size and aligned with labels", () => {
  assert.ok(panel.includes('input[type="radio"]{appearance:auto;-webkit-appearance:radio;width:20px;min-width:20px;height:20px;min-height:20px;padding:0;margin:0;flex:0 0 20px;accent-color:var(--accent);cursor:pointer}'));
  assert.ok(panel.includes('h("div",{class:"pub-choices"}'));
  assert.ok(panel.includes('h("label",{class:"pub-choice"},[draft,"فقط پیش‌نویس"])'));
  assert.ok(panel.includes(".pub-choice{display:flex;align-items:center;gap:10px;width:100%;min-height:48px"));
  assert.ok(panel.includes(".pub-choice:has(input:checked)"));
});

test("scheduled publish time sits full-width under its option", () => {
  assert.ok(panel.includes('h("div",{class:"pub-schedule"},[h("span",{},["زمان انتشار"]),scheduled])'));
  assert.ok(panel.includes(".pub-schedule input{width:100%}"));
  assert.ok(panel.includes("scheduled.disabled=!scheduledChoice.checked"));
});
