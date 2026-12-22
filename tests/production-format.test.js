import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { normalizeProductionFormat, productionFormatSpec } from "../src/editorial-policy.js";
import { assessDraftQuality, draftBodyToHtml, systemPromptForFormat, ANALYTICAL_REPORT_PROMPT, countReportSubheadings, extractReportSubheadings } from "../src/drafts.js";
import { startRadarSubjectSelection } from "../src/subject-selection.js";

// شهرام، ۲۵ آذر ۱۴۰۵: پیش از تولید، گزینه کشویی «خبر» یا «گزارش تحلیلی»
// باشد و قالب گزارش مانند فایل‌های پیوست او (کالابرگ و گذرنامه زنان) شود.

test("production format defaults to news and only accepts the report value", () => {
  assert.equal(normalizeProductionFormat(undefined), "news");
  assert.equal(normalizeProductionFormat(""), "news");
  assert.equal(normalizeProductionFormat("whatever"), "news");
  assert.equal(normalizeProductionFormat("analytical_report"), "analytical_report");
  assert.equal(normalizeProductionFormat("گزارش تحلیلی"), "analytical_report");
  assert.equal(productionFormatSpec("news").minWords, 250);
  assert.equal(productionFormatSpec("analytical_report").minWords, 800);
});

test("report prompt carries the attached-sample template, news prompt does not", () => {
  const report = systemPromptForFormat("analytical_report");
  assert.equal(report, ANALYTICAL_REPORT_PROMPT);
  for (const marker of ["روتیتر", "لید", "صحنه", "میان‌تیتر", "مثال فرضی", "مسیر عملی شهروند", "۱۰۰۰ تا ۱۵۰۰ واژه", "منبع گزارش‌دهنده"]) {
    assert.ok(report.includes(marker), marker);
  }
  const news = systemPromptForFormat("news");
  assert.ok(news.includes("به گزارش فصل سوم"));
  assert.ok(!news.includes("روتیتر"));
});

// شهرام، ۲۷ آذر ۱۴۰۵: قالب گزارش اجتماعی بازنشستگان ذخیره شود و برای
// مطالب و گزارش‌های اجتماعی به‌کار رود.
test("report prompt adapts its sections to the subject instead of imposing one outline", () => {
  const report = systemPromptForFormat("analytical_report");
  for (const marker of ["قالب اجتماعی", "حق قانونی مردم", "کرامت", "کمک مقطعی", "تعداد، ترتیب و کارکرد بخش‌ها ثابت نیست", "۳ تا ۷ میان‌تیتر", "ساختار گزارش را از نو", "عنوان‌های گزارش‌های قبلی", "مسیر عملی شهروند"]) {
    assert.ok(report.includes(marker), marker);
  }
  assert.ok(!report.includes("دقیقاً همین ترتیب بخش‌ها"));
});

const reportSentences = [
  "خانواده حذف‌شده برای پیگیری حق خود باید مهلت قانونی و مرجع صالح را بشناسد و رسید درخواست را نگه دارد.",
  "اعتراض زمانی نتیجه می‌دهد که اطلاعات خانوار درست ثبت شده باشد و پاسخ دستگاه در مهلت روشن به متقاضی برسد.",
  "حذف کالابرگ فقط یک تصمیم اداری نیست و سفره خانواده کم‌درآمد را در همان ماه نخست کوچک‌تر می‌کند.",
  "دستگاه مسئول باید علت حذف را روشن بنویسد تا شهروند بداند کدام داده یا شرط، مبنای تصمیم قرار گرفته است.",
  "رسید اعتراض، سندی ساده اما مهم است و در پیگیری بعدی نشان می‌دهد درخواست در چه تاریخی ثبت شده است.",
  "اگر پاسخ اعتراض منفی باشد، مسیر دادخواهی باید با نام مرجع و مهلت آن برای خانواده روشن شود."
];
function reportBody(words) {
  const perRound = reportSentences.join(" ").trim().split(/\s+/).length;
  const rounds = Math.ceil(words / perRound / 3);
  const section = Array.from({ length: rounds }, (_, round) =>
    reportSentences.map((sentence) => sentence.replace("خانواده", "خانواده " + (round + 1))).join(" ")).join(" ");
  return ["## شش روز برای اعتراض خانواده‌های حذف‌شده", "## مبنای قانونی حذف و پاسخ‌گویی دستگاه", "## راه پیگیری پس از پاسخ منفی"]
    .map((heading) => heading + "\n\n" + section).join("\n\n");
}

test("report quality requires kicker, subheadings and the higher word floor", () => {
  const item = { title: "کالابرگ و مهلت اعتراض", production_format: "analytical_report" };
  const good = {
    kicker: "زمینه‌ها و پیامدهای مهلت اعتراض",
    title: "شش روز برای اعتراض به حذف کالابرگ؛ حقوق جاماندگان چه می‌شود؟",
    lead: "جاماندگان کالابرگ تنها شش روز فرصت اعتراض دارند؛ این ناهماهنگی چه پیامدی برای حقوق خانواده‌های حذف‌شده دارد؟",
    body: reportBody(900) + "\n\nاصل ۲۹ قانون اساسی برخورداری از تأمین اجتماعی را حق همگانی شناخته و وزارت رفاه مکلف است پاسخ اعتراض را اعلام کند تا شهروند بتواند شکایت خود را در دیوان عدالت اداری پیگیری کند."
  };
  const quality = assessDraftQuality(good, item);
  assert.ok(!quality.issues.includes("report_too_short"), quality.issues.join(","));
  assert.ok(!quality.issues.includes("report_missing_subheadings"));
  assert.ok(!quality.issues.includes("report_missing_kicker"));
  assert.ok(!quality.issues.includes("lead_missing_lead_in"), "report lead needs no news lead-in");

  const short = assessDraftQuality({ ...good, kicker: "", body: "متن کوتاه گزارش بدون میان‌تیتر است." }, item);
  assert.ok(short.issues.includes("report_too_short"));
  assert.ok(short.issues.includes("report_missing_subheadings"));
  assert.ok(short.issues.includes("report_missing_kicker"));
});

test("report quality rejects duplicate headings and headings reused from recent reports", () => {
  const item = { title: "کالابرگ و مهلت اعتراض", production_format: "analytical_report" };
  const good = {
    kicker: "مهلت اعتراض و حق خانواده‌های حذف‌شده",
    title: "شش روز برای اعتراض به حذف کالابرگ؛ حقوق جاماندگان چه می‌شود؟",
    lead: "جاماندگان کالابرگ تنها شش روز فرصت اعتراض دارند؛ این ناهماهنگی چه پیامدی برای حقوق خانواده‌های حذف‌شده دارد؟",
    body: reportBody(900) + "\n\nاصل ۲۹ قانون اساسی برخورداری از تأمین اجتماعی را حق همگانی شناخته و وزارت رفاه مکلف است پاسخ اعتراض را اعلام کند تا شهروند بتواند شکایت خود را در دیوان عدالت اداری پیگیری کند."
  };
  const repeated = { ...good, body: good.body.replace("## مبنای قانونی حذف و پاسخ‌گویی دستگاه", "## شش روز برای اعتراض خانواده‌های حذف‌شده") };
  assert.ok(assessDraftQuality(repeated, item).issues.includes("report_duplicate_subheadings"));
  const reused = assessDraftQuality(good, {
    ...item,
    recent_report_titles: [good.title],
    recent_report_headings: ["مبنای قانونی حذف و پاسخ‌گویی دستگاه"]
  });
  assert.ok(reused.issues.includes("report_reused_title"));
  assert.ok(reused.issues.includes("report_reused_subheading"));
});

test("report heading extraction works for Markdown and rendered HTML", () => {
  assert.deepEqual(extractReportSubheadings("## مهلت اعتراض تا چه روزی است؟\n\n<h2>حق خانواده پس از اصلاح اطلاعات</h2>"), [
    "مهلت اعتراض تا چه روزی است؟",
    "حق خانواده پس از اصلاح اطلاعات"
  ]);
});

test("news quality is unchanged by the format selector", () => {
  const quality = assessDraftQuality(
    { title: "تیتر خبری مشخص و روان برای آزمون قالب تولید", lead: "متن لید بدون آغاز خبری و بدون گوینده است.", body: "بدنه کوتاه است." },
    { title: "تیتر خبری", production_format: "news" }
  );
  assert.ok(quality.issues.includes("too_short"));
  assert.ok(quality.issues.includes("lead_missing_lead_in"));
  assert.ok(!quality.issues.includes("report_too_short"));
});

test("report subheadings render as h2 and are counted", () => {
  const html = draftBodyToHtml("بند نخست گزارش است.\n\n## مبنای قانونی حذف کالابرگ\n\nبند دوم گزارش است.");
  assert.ok(html.includes("<h2>مبنای قانونی حذف کالابرگ</h2>"));
  assert.equal(countReportSubheadings("## یک\n\nمتن\n\n## دو"), 2);
  assert.equal(countReportSubheadings(html), 1);
});

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch { /* داده‌ای */ }
  }
  db.exec("PRAGMA foreign_keys=ON");
  const DB = {
    prepare(sql) {
      return {
        _v: [],
        bind(...v) { this._v = v; return this; },
        async all() { return { results: db.prepare(sql).all(...this._v) }; },
        async first() { return db.prepare(sql).get(...this._v) || null; },
        async run() { const i = db.prepare(sql).run(...this._v); return { meta: { changes: Number(i.changes) } }; }
      };
    },
    async batch(stmts) { const out = []; for (const s of stmts) out.push(await s.run()); return out; }
  };
  return { db, env: { DB } };
}

test("selecting a radar subject as analytical report persists format on idea and workflow", async () => {
  const { db, env } = makeEnv();
  db.exec("INSERT INTO users (id,display_name,email,password_hash,status) VALUES ('admin-1','مدیر','a@example.com','x','active')");
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO radar_items (id,source_id,title,summary,item_url,published_at,discovered_at,status,ai_score,ai_desk_code,ai_geography,translated_at) VALUES ('r-report','radar-mehr','سوژه گزارش','شرح','https://www.mehrnews.com/news/r-report',?,?, 'new',90,'citizenship','domestic',?)"
  ).run(now, now, now);
  const actor = { id: "admin-1", roles: ["admin"], departmentDeskIds: [], departmentDeskCodes: [] };
  const sel = await startRadarSubjectSelection(env, {
    radarItemId: "r-report", selectedFrom: "panel", channel: "site", actor,
    productionFormat: "analytical_report",
    input: { auto_publish: false, production_format: "analytical_report" }
  });
  assert.equal(sel.productionFormat, "analytical_report");
  assert.equal(db.prepare("SELECT production_format FROM story_ideas WHERE id=?").get(sel.storyIdeaId).production_format, "analytical_report");
  const workflow = db.prepare("SELECT input_json FROM publication_workflows WHERE id=?").get(sel.workflowId);
  assert.equal(JSON.parse(workflow.input_json).production_format, "analytical_report");
});

test("panel exposes the format dropdown before production everywhere it starts", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.ok(panel.includes('productionFormatField("news")'), "manual subject / production page default");
  assert.ok(panel.includes("گزارش تحلیلی"));
  assert.ok(panel.includes("production_format:formatField.value()"), "manual subject + regenerate send the choice");
  assert.ok(panel.includes("draftOnlyPublicationInput(approveFormat.value())"), "radar card sends the choice");
  assert.ok(panel.includes("draftOnlyPublicationInput(batchFormat.value())"), "radar batch sends the choice");
});

test("subject file save enables on any select change, including production format", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  // علت اسکرین‌شات شهرام: h() مقدار disabled=false را به‌صورت ویژگی
  // disabled="false" می‌نوشت و مرورگر دکمه را همچنان غیرفعال می‌خواند.
  assert.ok(panel.includes("a[n]===false||a[n]===null||a[n]===undefined)continue"), "false boolean attributes are omitted");
  assert.ok(panel.includes("formatField.value()!==initialIdea.production_format"), "format is part of dirty detection");
  assert.ok(panel.includes("status.value!==initialIdea.status"), "status is part of dirty detection");
  assert.ok(panel.includes("priority.value!==initialIdea.priority"), "priority is part of dirty detection");
  assert.ok(panel.includes("desk.value!==initialIdea.desk_id"), "desk is part of dirty detection");
  assert.ok(panel.includes("[status,priority,desk,formatField.select]"), "all selects refresh the save button");
  assert.ok(panel.includes('el.addEventListener("change",refreshIdeaSave)'));
  assert.ok(panel.includes('save.textContent=!canChange?"اجازه ویرایش این پرونده را ندارید":(dirty?"ذخیره تغییرات"'), "enabled state is visible in the label");
});

test("format selector with save-to-convert is on every internal page", () => {
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  // مؤلفه یکسان: کشویی با مقدار فعلی، ذخیره فقط پس از تغییر فعال و
  // ذخیره همان تبدیل قالب و تولید متن تازه است.
  assert.ok(panel.includes('var formatField=productionFormatField(current)'), "selector shows current format");
  assert.ok(panel.includes('"ذخیره قالب و "+targetLabel()'), "save button enables on change");
  assert.ok(panel.includes('btn.disabled=submitting||!dirty'), "save disabled until changed");
  assert.ok(panel.includes('production_format:target,convert_format:true'), "save triggers conversion production");
  // صفحات: تولید خبر و سوژه دستی و پرونده سوژه از پیش؛ فهرست سوژه‌ها،
  // کارت‌های فهرست خبرها (نه فقط منتشرشده)، ویرایش خبر، پرونده خبر،
  // منتظر تأیید و مقالات تازه افزوده شدند.
  assert.ok((panel.match(/convertFormatControl\(\{/g) || []).length >= 5, "list/editor/detail/awaiting cards");
  assert.ok(panel.includes('a.content_type!=="article"&&a.status!=="archived")actions.appendChild(convertFormatControl'), "unpublished list cards too");
  assert.ok(panel.includes('if(mayEdit&&a.content_type!=="article"'), "article file");
  // زیر حداقل قالب، تبدیل قالب هم روی کارت منتظر تأیید نمی‌آید.
  assert.ok(panel.includes('canFinalApprove&&a.id&&!isBelowMinimum(a)&&a.content_type!=="article")bar.appendChild(convertFormatControl'), "awaiting approval");
  assert.ok(panel.includes('id?null:formatField.node'), "new manual news editor");
  assert.ok(panel.includes('production_format:formatField.value()}))'), "manual news stores format");
  assert.ok(panel.includes('mFormat.node') && panel.includes('aFormat.node'), "essay manual+auto forms");
  assert.ok(panel.includes('production_format:mFormat.value()') && panel.includes('production_format:aFormat.value()'), "essay payloads");
  assert.ok(panel.includes('ideaFormat.node'), "ideas list cards");
  assert.ok(index.includes("production_format,productionFormat") || index.includes("content_type,production_format"), "server stores format");
});
