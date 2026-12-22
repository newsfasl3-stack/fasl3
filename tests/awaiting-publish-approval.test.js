import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

test("منتظر تأیید انتشار menu sits in editorial queues with count badge and icon", () => {
  assert.ok(panel.includes('label:"صف‌های تحریریه",items:["articles","ideas","radar","factcheck","finalapproval","editorialreview"]'));
  // برچسب منو شمار زنده صف را هم دارد و از منوی سرور روی همان قلم می‌نشیند.
  assert.ok(panel.includes('var awaitingPublishLabel="منتظر تأیید انتشار"+(S.awaitingPublishCount===null?"":" ("+fa(S.awaitingPublishCount)+")")'));
  assert.ok(panel.includes('if(id==="finalapproval")label=awaitingPublishLabel'));
  assert.ok(panel.includes("finalapproval:'<circle"));
});

test("dashboard card shows awaiting-publish count and links to the list", () => {
  assert.ok(panel.includes('data.push(["منتظر تأیید انتشار",s.awaiting_publish,"finalapproval"'));
  assert.ok(panel.includes('x[2]==="finalapproval")openPage(x[2],"view")'));
  assert.ok(index.includes("awaiting_publish:+awaitingPublish.count||0"));
  assert.ok(index.includes("awaiting_publish:+ap.count||0"));
  assert.ok(index.includes("w.status IN ('waiting_user','waiting_manager','ready_to_publish')"));
});

test("list is numbered, oldest waiting first, with approver and waiting-since", () => {
  assert.ok(panel.includes('"خبر "+fa(index+1)'));
  assert.ok(panel.includes("rows.sort(function(x,y){return String(x.waitingSince"));
  assert.ok(panel.includes('"در انتظار "+waitingFor'));
  assert.ok(panel.includes('"از "+fdateTime(it.waitingSince'));
  assert.ok(panel.includes("مطلبی منتظر تأیید انتشار نیست."));
});

test("one-tap final approve publishes through shared gate; sensitive records seat first", () => {
  assert.ok(panel.includes('"تأیید نهایی و انتشار"'));
  assert.ok(panel.includes('api("/api/articles/"+encodeURIComponent(a.id),"PATCH",{status:"published",explicit_publish:true})'));
  assert.ok(panel.includes('"/decision","POST",{decision:"approve",slot:slot'));
  assert.ok(panel.includes("d.complete===false"));
  assert.ok(panel.includes("https://faslesevom.ir/news/"));
});

test("incomplete items cannot publish and show regeneration instead", () => {
  assert.ok(panel.includes("ناقص — در انتظار تولید مجدد"));
  assert.ok(panel.includes('action:"complete_short_draft",article_id:a.id'));
});

test("every awaiting card has instant reject with no confirm modal", () => {
  assert.ok(panel.includes('"رد سوژه"'));
  assert.ok(panel.includes("awaiting-reject-action"));
  assert.ok(panel.includes('api("/api/final-approval/reject","POST",{article_id:a.id||null,queue_id:q?q.id:null,workflow_id:w?w.id:null})'));
  assert.ok(panel.includes("سوژه رد شد و از فهرست منتظر تأیید انتشار کنار رفت."));
  assert.ok(index.includes('path === "/api/final-approval/reject"'));
  assert.ok(index.includes("closeAwaitingApprovalItem"));
  const rejectBlock = panel.slice(panel.indexOf("awaiting-reject-action") - 200, panel.indexOf("awaiting-reject-action") + 700);
  assert.ok(!rejectBlock.includes("confirm("));
});
