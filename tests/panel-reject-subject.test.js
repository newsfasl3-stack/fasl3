import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

function between(source, start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.notEqual(a, -1, `missing ${start}`);
  assert.notEqual(b, -1, `missing ${end}`);
  return source.slice(a, b);
}

test("subject list cards carry a one-tap رد سوژه button for awaiting-decision subjects", () => {
  const ideas = between(panel, "function ideasView(box)", "function ideaCreateView(box)");
  assert.ok(ideas.includes('"رد سوژه"'));
  assert.ok(ideas.includes('class:"btn danger"'));
  // only while awaiting decision, and only for roles that can act on the subject
  assert.match(ideas, /item\.status==="new"\|\|item\.status==="reviewing"/);
  assert.match(ideas, /has\(\["admin","media_manager","chief_editor","desk_editor"\]\)/);
  // one tap PATCHes status to rejected and the card leaves the list immediately
  assert.match(ideas, /"PATCH",\{status:"rejected"\}/);
  assert.ok(ideas.includes("card.remove()"));
  assert.ok(ideas.includes("در فیلتر «ردشده» قابل مشاهده است"));
  // no confirmation modal on the card path
  assert.doesNotMatch(ideas, /confirm\(/);
});

test("subject-bank cards carry رد سوژه next to انتخاب سوژه, including blocked cards", () => {
  const bank = between(panel, "function automaticWorkflowView(box,sharedControls)", "function workflowModeView(box,mode)");
  assert.match(bank, /function rejectBankButton\(item\)/);
  // انتخاب فقط در دامنه دبیر دپارتمان/مدیران و رد فقط نقش مجاز؛ هر دو کنار هم روی کارت.
  assert.match(bank, /if\(canSelectSubject\(item\)\)\{var select=/);
  assert.match(bank, /bankBar\.appendChild\(select\)/);
  assert.match(bank, /if\(canDismissRadar\(item\)\)bankBar\.appendChild\(rejectBankButton\(item\)\)/);
  assert.match(bank, /if\(canDismissRadar\(item\)\)blockedBar\.appendChild\(rejectBankButton\(item\)\)/);
  assert.match(panel, /kind==="radar"\)call=api\("\/api\/radar\/items\/"\+encodeURIComponent\(opts\.id\)\+"\/dismiss","POST"/);
  assert.ok(bank.includes("deleteItemButton({kind:\"radar\",id:item.id"));
});

test("dismiss endpoint is role-checked, audited, and refuses promoted subjects", () => {
  const dismiss = between(radar, "const dismiss=path.match", 'return json({error:"مسیر رادار پیدا نشد."},404);');
  // رد سوژه: مدیر، دبیر همان دپارتمان در دامنه خودش، یا سازنده سوژه؛ بقیه ۴۰۳.
  assert.match(dismiss, /const canDismiss=canManage\(actor\)\|\|\(isDepartmentEditor\(actor\)&&item&&departmentScopeMatches\(actor,/);
  assert.match(dismiss, /item\.story_created_by===actor\.id&&canSelectSubject\(actor\)/);
  assert.match(dismiss, /if\(!canDismiss\)return json\(\{error:"اجازه رد کردن سوژه را ندارید\."\},403\)/);
  assert.ok(dismiss.includes("radar_item_dismissed"));
  assert.ok(dismiss.includes("audit_logs"));
  assert.match(dismiss, /item\.status==="promoted"/);
  assert.match(dismiss, /status='dismissed'/);
  // soft state change, never a hard delete
  assert.doesNotMatch(dismiss, /DELETE FROM radar_items/);
});

test("rejected story ideas cannot jump straight into production and rejection is audited", () => {
  assert.ok(index.includes('old.status === "rejected" && status === "approved"'));
  assert.ok(index.includes("نخست آن را به بررسی بازگردانید"));
  assert.ok(index.includes('"story_idea_rejected"'));
  // rejected subjects stay findable: the list filter still accepts status=rejected
  assert.ok(index.includes('else if(status){where.push("s.status=?")'));
});

test("danger button is a secondary destructive style with a mobile touch target", () => {
  assert.match(panel, /\.btn\.danger\{[^}]*min-height:44px/);
});
