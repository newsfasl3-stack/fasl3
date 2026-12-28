import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

// اسکرین‌شات شهرام (۲۲ آذر ۱۴۰۵): انتخاب «حقوق و جامعه» یا «آموزش حقوقی»
// در بانک سوژه‌ها فقط «با این فیلتر سوژه‌ای پیدا نشد» نشان می‌داد و
// دکمه‌ای برای جست‌وجوی خبر همان دپارتمان نبود. علت: گزینه‌ها از
// سوژه‌های بارگذاری‌شده ساخته می‌شدند و فیلتر سمت کاربر روی ۱۰۰ قلم
// نخست اعمال می‌شد؛ سوژه promoted یا صفحه‌های بعدی فهرست را خالی
// نشان می‌داد.

test("department filter is server-side, before pagination, selectable subjects only", () => {
  assert.ok(radar.includes('const requestedDesk=clean(url.searchParams.get("desk"),60),department=requestedDesk?normalizeRadarDepartment(requestedDesk):null'));
  assert.ok(radar.includes('if(department){where.push("(i.ai_desk_code=? OR (i.ai_desk_code IS NULL AND s.desk_id=?))");values.push(department.ai,department.deskId)}'));
  assert.ok(panel.includes('"/api/radar/items?active=1&limit=100&offset="+offset+(desk.value?"&desk="+encodeURIComponent(desk.value):"")'));
  assert.ok(!panel.includes("fillDeskOptions"), "options must not be derived from loaded items");
});

test("department identifiers normalize across desk code, AI code and desk id", () => {
  assert.ok(radar.includes('society:{code:"society",ai:"society",deskId:"desk-society",title:"حقوق و جامعه"'));
  assert.ok(radar.includes('"education-public":{code:"education-public",ai:"education",deskId:"desk-education-public",title:"آموزش حقوقی"'));
  assert.ok(radar.includes("Object.values(RADAR_DEPARTMENTS).find(d=>d.ai===key||d.deskId===key)"));
  assert.ok(panel.includes('{value:"education",code:"education-public",title:"آموزش حقوقی"}'));
});

test("empty department state reports real reason counts", () => {
  for (const field of ["eligible_new","unscored_recent","below_score_recent","untranslated_recent","outside_window_new","promoted_in_production"]) {
    assert.ok(radar.includes(field), field);
    assert.ok(panel.includes("dg."+field) || field==="eligible_new", field);
  }
  assert.ok(panel.includes("سوژه زیر امتیاز ۷۵"));
  assert.ok(panel.includes("سوژه در انتظار ارزیابی"));
  assert.ok(panel.includes("خارج از بازه ۴۸ ساعته"));
  assert.ok(panel.includes("جستجوی خبر برای این دپارتمان"));
});

test("department search button triggers scoped intake and triage with progress", () => {
  assert.ok(panel.includes('departmentSearch.textContent=d&&d.code!=="other"?"جستجوی خبر برای این دپارتمان":"جستجوی خبر برای همه دپارتمان‌ها"'));
  assert.ok(panel.includes('api("/api/radar/search","POST",{desk:scoped?scoped.value:null})'));
  assert.ok(panel.includes("در حال جستجوی خبر برای این دپارتمان…"));
  assert.ok(panel.includes("loadMore(true)"));
  assert.ok(radar.includes('if(path==="/api/radar/search"&&method==="POST")'));
  assert.ok(radar.includes("ensureDepartmentSearchSource(env,department)"));
  assert.ok(radar.includes("scoreRadarItems(env,department?{sourceIds:sourceRows.map(x=>x.id)}:{})"));
  assert.ok(radar.includes("triageRadarItems(env,department?{deskCode:department.ai}:{})"));
});

test("department search keeps editorial controls, lock and rate limit", () => {
  assert.ok(radar.includes("canSearchRadarDepartment(actor,department)"));
  assert.ok(radar.includes("RADAR_SEARCH_RATE_LIMIT"));
  assert.ok(radar.includes("suppressTelegram:true"));
  assert.ok(radar.includes('execution_type=\'manual_department_search\''));
  assert.ok(radar.includes("freshFeedItems(env,ordered,20)"), "dedupe and per-feed cap stay in the shared cycle");
  assert.ok(radar.includes('classification==="blocked"'), "banned-category triage stays in the shared cycle");
});

test("football workflow card keeps a panel recovery path without publishing", () => {
  // کارت «ناموفق» گردش بیش از ۲۰ دقیقه، دکمه ویرایش خبر دارد و در
  // ویرایشگر تلاش دوباره تصویر/متن در دسترس است؛ انتشار خودکار نمی‌شود.
  assert.ok(panel.includes('if(w.article_id)return h("button",{class:"btn workflow-primary-action",type:"button",onclick:function(){mem("returnWorkflowMode","automatic");openPage("articles","edit",w.article_id)}},["ویرایش خبر"])'));
  assert.ok(panel.includes("تلاش دوباره برای پیوست تصویر"));
});
