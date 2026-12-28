import test from "node:test";
import assert from "node:assert/strict";
import { PANEL_HTML } from "../src/panel.js";

// کمک‌تابع‌های سمت کاربر از خود پنل استخراج و با داده ساختگی اجرا می‌شوند
// تا منطق نقش، مجوز انتشار و حداقل واژه واقعاً آزموده شود، نه فقط متن.
function loadHelpers(user) {
  const start = PANEL_HTML.indexOf("var EDITORIAL_MANAGER_ROLES");
  const endMarker = "function serverEditorialMenu(){";
  const end = PANEL_HTML.indexOf(endMarker);
  assert.ok(start > 0 && end > start, "helpers segment");
  const segment = PANEL_HTML.slice(start, end);
  const S = { user };
  const has = (roles) => !!S.user && S.user.roles.some((x) => roles.includes(x));
  const fa = (n) => String(n);
  const factory = new Function(
    "S", "has", "fa", "h", "api", "toast", "fail",
    segment + "\nreturn { editorialMenuForClient, canFinalPublish, minimumWords, isBelowMinimum, canRejectFinal, canSelectSubject, canDismissRadar };"
  );
  return factory(S, has, fa, () => ({}), () => Promise.resolve({}), () => {}, () => {});
}
const menuHrefs = (menu) => menu.flatMap((g) => g.items.map((i) => i.href));
const menuLabels = (menu) => menu.flatMap((g) => g.items.map((i) => i.label));

test("۱) سربرگ‌ها از editorial_menu و منطق هم‌خوان نقش ساخته می‌شوند", () => {
  assert.match(PANEL_HTML, /serverEditorialMenu\(\)\|\|editorialMenuForClient\(S\.user\)/);
  assert.match(PANEL_HTML, /d\.editorial_menu/);
  // شاخه پیش‌فرض کامل حذف شده است
  assert.doesNotMatch(PANEL_HTML, /queueTabs/);
  assert.doesNotMatch(PANEL_HTML, /extraPanelTabs/);

  const employee = loadHelpers({ roles: ["employee"], panelAccess: [] });
  assert.deepEqual(employee.editorialMenuForClient({ roles: ["employee"], panelAccess: [] }), []);
  assert.deepEqual(employee.editorialMenuForClient({ roles: ["finance_manager"], panelAccess: [] }), []);
  assert.deepEqual(employee.editorialMenuForClient({ roles: ["technical_support"], panelAccess: [] }), []);

  // دسترسی اعطایی فقط همان بخش را اضافه می‌کند
  const granted = employee.editorialMenuForClient({ roles: ["employee"], panelAccess: ["telegram"] });
  assert.deepEqual(menuHrefs(granted), ["/panel/telegram"]);
  const grantedFinance = employee.editorialMenuForClient({ roles: ["finance_manager"], panelAccess: ["articles"] });
  assert.deepEqual(menuHrefs(grantedFinance), ["/panel/articles"]);
  const reporterGranted = employee.editorialMenuForClient({ roles: ["reporter"], panelAccess: ["telegram"] });
  assert.ok(menuHrefs(reporterGranted).includes("/panel/telegram"));
  assert.ok(!menuHrefs(reporterGranted).includes("/panel/instagram"));

  // دبیر دپارتمان محدود به دپارتمان + ثبت هزینه ایاب‌وذهاب
  const dept = employee.editorialMenuForClient({ roles: ["dept_society_editor"], panelAccess: [] });
  assert.ok(menuLabels(dept).includes("ثبت هزینه ایاب‌وذهاب و مأموریت"));
  assert.ok(menuLabels(dept).includes("پیشخوان دپارتمان"));
  assert.ok(!menuHrefs(dept).includes("/panel/telegram"));
  assert.ok(!menuHrefs(dept).includes("/panel/users"));
  assert.ok(!menuHrefs(dept).includes("/panel/editorialreview"));

  // همکار محدود: بدون راستی‌آزمایی و تأیید انتشار، با ثبت هزینه
  const reporter = employee.editorialMenuForClient({ roles: ["reporter"], panelAccess: [] });
  assert.ok(!menuHrefs(reporter).includes("/panel/factcheck"));
  assert.ok(!menuHrefs(reporter).includes("/panel/finalapproval"));
  assert.ok(menuLabels(reporter).includes("ثبت هزینه ایاب‌وذهاب و مأموریت"));

  // بازرس مشاهده؛ دسترسی اعطایی منویش را کامل نمی‌کند
  const auditor = employee.editorialMenuForClient({ roles: ["auditor"], panelAccess: ["telegram"] });
  assert.ok(menuHrefs(auditor).includes("/panel/articles"));
  assert.ok(!menuHrefs(auditor).includes("/panel/telegram"));
  assert.ok(!menuHrefs(auditor).includes("/panel/users"));

  // مدیران تحریریه پنج نقش
  for (const role of ["admin", "development_manager", "media_manager", "chief_editor", "managing_director"]) {
    const menu = employee.editorialMenuForClient({ roles: [role], panelAccess: [] });
    for (const href of ["/panel/editorialreview", "/panel/workflow/smart", "/panel/analytics", "/panel/organization"])
      assert.ok(menuHrefs(menu).includes(href), role + " " + href);
  }
  assert.ok(menuHrefs(employee.editorialMenuForClient({ roles: ["development_manager"], panelAccess: [] })).includes("/panel/users"));
  assert.ok(!menuHrefs(employee.editorialMenuForClient({ roles: ["chief_editor"], panelAccess: [] })).includes("/panel/users"));
});

test("۲) لینک مستقیم حساب کاربری و نمای کلی صفحه خودشان را باز می‌کنند", () => {
  assert.match(PANEL_HTML, /S\.accountExplicit=path==="\/panel\/account"/);
  assert.match(PANEL_HTML, /S\.menuHome=!S\.page&&\(path==="\/panel"\|\|path==="\/panel\/"\)/);
  assert.match(PANEL_HTML, /addEventListener\("popstate",function\(\)\{syncRouteState\(\)/);
  assert.match(PANEL_HTML, /syncRouteState\(\);/);
  assert.doesNotMatch(PANEL_HTML, /if\(S\.tab==="account"\)S\.tab="dashboard";S\.menuHome/);
});

test("۳) خطای ثبت تأیید تحریریه انتشار را متوقف می‌کند", () => {
  const stops = PANEL_HTML.match(/خطای ثبت تأیید تحریریه انتشار را متوقف می‌کند؛ doPublish صدا زده نمی‌شود/g) || [];
  assert.equal(stops.length, 2);
  assert.doesNotMatch(PANEL_HTML, /انتشار از دروازه مشترک بررسی می‌شود/);
  const catches = PANEL_HTML.match(/تأیید تحریریه ثبت نشد و انتشار انجام نشد؛ علت:[\s\S]{0,220}?resetPublish\(\);/g) || [];
  assert.equal(catches.length, 2);
});

test("۴) دکمه تأیید نهایی و انتشار فقط مدیر ارشد یا نویسنده خود شهرام", () => {
  const chief = loadHelpers({ id: "u1", roles: ["chief_editor"], roleOptions: [{ code: "chief_editor" }] });
  assert.equal(chief.canFinalPublish({ author_id: "u1" }), true);
  const admin = loadHelpers({ id: "u1", roles: ["admin"], roleOptions: [{ code: "admin" }] });
  assert.equal(admin.canFinalPublish({ author_id: "other" }), true);
  const dev = loadHelpers({ id: "u1", roles: ["development_manager"], roleOptions: [] });
  assert.equal(dev.canFinalPublish({ author_id: "other" }), true);
  // شهرام در نمای نقش دپارتمانی، خبر خودش را مستقیم منتشر می‌کند؛ خبر دیگران نه
  const shahramDeptView = loadHelpers({ id: "sh", roles: ["dept_citizenship_editor"], departmentDeskIds: ["desk-rights"], departmentDeskCodes: ["rights"], roleOptions: [{ code: "admin" }, { code: "dept_citizenship_editor" }] });
  assert.equal(shahramDeptView.canFinalPublish({ author_id: "other", desk_id: "desk-rights" }), true);
  assert.equal(shahramDeptView.canFinalPublish({ author_id: "sh", desk_id: "desk-society" }), false);
  assert.match(PANEL_HTML, /در انتظار تأیید نهایی مدیر ارشد/);
  assert.match(PANEL_HTML, /awaiting&&canFinalPublish\(a\)/);
  assert.match(PANEL_HTML, /var mayPublish=canFinalPublish\(a\)/);
});

test("۵) متن زیر حداقل ویرایشگر باز دارد و انتشار بسته است", () => {
  const h = loadHelpers({ roles: ["admin"] });
  assert.equal(h.minimumWords({ production_format: "news" }), 250);
  assert.equal(h.minimumWords({ production_format: "analytical_report" }), 800);
  assert.equal(h.isBelowMinimum({ status: "editing", word_count: 249, production_format: "news" }), true);
  assert.equal(h.isBelowMinimum({ status: "editing", word_count: 250, production_format: "news" }), false);
  assert.equal(h.isBelowMinimum({ status: "editing", word_count: 799, production_format: "analytical_report" }), true);
  assert.equal(h.isBelowMinimum({ status: "editing", word_count: 800, production_format: "analytical_report" }), false);
  assert.equal(h.isBelowMinimum({ status: "published", word_count: 10, production_format: "news" }), false);
  assert.match(PANEL_HTML, /ویرایشگر باز است و تولید مجدد در دسترس است/);
  assert.match(PANEL_HTML, /ویرایشگر باز است و تولید مجدد در دسترس است؛ انتشار تا رسیدن متن به حداقل بسته می‌ماند/);
  assert.match(PANEL_HTML, /canEdit&&!terminal\)actions\.appendChild/);
});

test("۶) رد سوژه یک‌لمسی در فهرست خبر، کارت گردش‌کار و مطلب هوشمند؛ دکمه فقط نقش مجاز", () => {
  assert.match(PANEL_HTML, /canRejectFinal\(a\.desk_id\)\)actions\.appendChild\(rejectSubjectButton/);
  assert.match(PANEL_HTML, /canRejectFinal\(w\.article_desk_id\)\)card\.appendChild\(deleteItemButton/);
  assert.match(PANEL_HTML, /x\.article_id&&!\[.published.,.rejected.\]\.includes\(x\.status\)&&canRejectFinal\(x\.desk_id\)/);
  assert.match(PANEL_HTML, /if\(canSelectSubject\(item\)\)\{var select=/);
  assert.match(PANEL_HTML, /if\(canDismissRadar\(item\)\)bankBar\.appendChild\(rejectBankButton/);
  assert.match(PANEL_HTML, /if\(canSelectSubject\(item\)\)detail\.appendChild\(approve\)/);
  assert.match(PANEL_HTML, /if\(canDismissRadar\(item\)\)\{/);
  const reporter = loadHelpers({ roles: ["reporter"], departmentDeskIds: [], departmentDeskCodes: [] });
  assert.equal(reporter.canSelectSubject({ source_desk_id: "d1", ai_desk_code: "society" }), false);
  assert.equal(reporter.canDismissRadar(), false);
  assert.equal(reporter.canRejectFinal("d1"), false);
  const dept = loadHelpers({ roles: ["dept_society_editor"], departmentDeskIds: ["d1"], departmentDeskCodes: ["society"] });
  assert.equal(dept.canSelectSubject({ source_desk_id: "d1", ai_desk_code: "society" }), true);
  assert.equal(dept.canRejectFinal("d1"), true);
  assert.equal(dept.canRejectFinal("d2"), false);
});

test("۷) سربرگ ثبت هزینه برای دبیر دپارتمان دیده می‌شود", () => {
  const h = loadHelpers({ roles: ["dept_citizenship_editor"], panelAccess: [] });
  assert.ok(menuHrefs(h.editorialMenuForClient({ roles: ["dept_citizenship_editor"], panelAccess: [] })).includes("/panel/finance#my-expense"));
  // حتی اگر دبیر دپارتمان نقش desk_editor هم داشته باشد حذف نمی‌شود
  assert.ok(menuHrefs(h.editorialMenuForClient({ roles: ["dept_citizenship_editor", "desk_editor"], panelAccess: [] })).includes("/panel/finance#my-expense"));
  assert.doesNotMatch(PANEL_HTML, /group\.id==="account"&&deptUser/);
});

test("۸) آمار دپارتمان‌ها فقط published_count و ستون دقیقاً متناسب", () => {
  assert.doesNotMatch(PANEL_HTML, /article_count/);
  assert.match(PANEL_HTML, /داده آماری ناقص است/);
  assert.match(PANEL_HTML, /x\.published_count===undefined\|\|x\.published_count===null/);
  assert.match(PANEL_HTML, /pct=n\/max\*100/);
  assert.doesNotMatch(PANEL_HTML, /Math\.max\(4,Math\.round\(n\/max\*100\)\)/);
  assert.match(PANEL_HTML, /جمع بخش‌ها: /);
  assert.match(PANEL_HTML, /با کل منتشرشده /);
});

test("۹) ارجاعات: منوی وضعیت ارجاع‌دهنده، گیرنده و دبیر دپارتمانِ ارجاع ورودی، نام به‌جای UUID، فارسی", () => {
  assert.match(PANEL_HTML, /var mine=a\.assigned_by===S\.user\.id\|\|a\.assigned_to===S\.user\.id/);
  assert.match(PANEL_HTML, /if\(mine\|\|incoming\)\{/);
  assert.doesNotMatch(PANEL_HTML, /a\.assignee_name\|\|a\.assigned_to/);
  assert.match(PANEL_HTML, /گیرنده نامشخص/);
  assert.match(PANEL_HTML, /وضعیت نامشخص/);
  assert.match(PANEL_HTML, /function matchedAssigneeType\(\)/);
  assert.match(PANEL_HTML, /assignee_type:matchedAssigneeType\(\)/);
});

test("۱۰) خوشامد، ورودی موبایل، هدر، کارت داشبورد و شمارنده سرور", () => {
  assert.match(PANEL_HTML, /if\(wn&&m\.greeting_name\)\{var hr2=/);
  assert.match(PANEL_HTML, /@media\(max-width:650px\)\{input,select,textarea\{font-size:16px\}\}/);
  assert.doesNotMatch(PANEL_HTML, /header\{[^}]*margin:0 -\d+px/);
  assert.match(PANEL_HTML, /mastheadTitle\.textContent=menuHome\?/);
  assert.match(PANEL_HTML, /openArticlesList\(String\(x\[2\]\)\.slice\(9\)\)/);
  assert.match(PANEL_HTML, /"articles:published_all"/);
  assert.match(PANEL_HTML, /"articles:draft"/);
  assert.match(PANEL_HTML, /"articles:in_review"/);
  assert.match(PANEL_HTML, /if\(!S\.awaitingPublishFromServer\)S\.awaitingPublishCount=rows\.length/);
  assert.match(PANEL_HTML, /S\.awaitingPublishFromServer=true/);
});
