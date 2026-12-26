import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const index=readFileSync(new URL("../src/index.js",import.meta.url),"utf8");
const radar=readFileSync(new URL("../src/radar.js",import.meta.url),"utf8");
const panel=readFileSync(new URL("../src/panel.js",import.meta.url),"utf8");

test("manager queue counter excludes stale rows of published/archived articles",()=>{
  const dash=index.slice(index.indexOf('path === "/api/dashboard/summary"'),index.indexOf('path === "/api/auth/change-password"',index.indexOf('path === "/api/dashboard/summary"')));
  assert.equal((dash.match(/qq\.status='manager_review' AND \(aa\.id IS NULL OR aa\.status NOT IN \('published','corrected','archived'\)\)/g)||[]).length,2);
  assert.ok(radar.includes("q.status='manager_review' AND (a.id IS NULL OR a.status NOT IN ('published','corrected','archived'))"));
  assert.ok(!radar.includes('GROUP BY q.status").all()'));
  assert.ok(panel.includes("فقط موارد قابل اقدامِ در انتظار تصمیم مدیر"));
  assert.ok(panel.includes("سابقه ردشده و منتشرشده در این صف حساب نمی‌شود"));
});

test("ideas list returns total and paginates with same filters",()=>{
  assert.ok(index.includes('SELECT COUNT(*) total FROM story_ideas s'));
  assert.ok(index.includes("total:Number(countRow?.total||0),limit,offset"));
  assert.ok(panel.includes("در مجموع "));
  assert.ok(panel.includes("بارگذاری ۱۰۰ پرونده بعدی"));
});

test("dashboard cards carry exact definitions and scope",()=>{
  for(const t of ["منتشرشده و اصلاح‌شده","فقط وضعیت پیش‌نویس","راستی‌آزمایی، تدوین، سئو و آماده انتشار","ثبت‌شده یا تریاژشده؛ پیش از تأیید تولید","مطلب آماده یا در گردشِ منتظر تأیید نهایی"])assert.ok(panel.includes(t),t);
});
