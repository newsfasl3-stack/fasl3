import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeBodyHtml, paragraphizeHtml } from "../src/paragraphs.js";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0121_restore_inflation_report_headings.sql", import.meta.url), "utf8");

test("میان‌تیتر گزارش در رندر بدنه h2 می‌ماند، نه بند عادی", () => {
  const html = paragraphizeHtml("<p>بند نخست گزارش است.</p>\n<h2>تورم ماهانه چه تفاوتی دارد؟</h2>\n<p>بند دوم گزارش است.</p>");
  assert.match(html, /<h2>تورم ماهانه چه تفاوتی دارد؟<\/h2>/);
  assert.doesNotMatch(html, /<p>تورم ماهانه/);
});

test("بدنه متن ساده با خط ## هم میان‌تیتر h2 می‌سازد", () => {
  const html = paragraphizeHtml("بند نخست گزارش است.\n\n## قانون چه می‌گوید؟\n\nبند دوم گزارش است.");
  assert.match(html, /<h2>قانون چه می‌گوید؟<\/h2>/);
  const stored = normalizeBodyHtml("بند نخست گزارش است.\n\n## قانون چه می‌گوید؟\n\nبند دوم گزارش است.");
  assert.match(stored, /<h2>قانون چه می‌گوید؟<\/h2>/);
  assert.match(stored, /<p>بند نخست گزارش است\.<\/p>/);
});

test("میان‌تیتر ذخیره‌شده به‌صورت بند ## هنگام نمایش و ذخیره اصلاح می‌شود", () => {
  assert.match(paragraphizeHtml("<p>بند.</p><p>## میان‌تیتر</p><p>بند دوم.</p>"), /<h2>میان‌تیتر<\/h2>/);
  assert.match(normalizeBodyHtml("<p>بند.</p><p>## میان‌تیتر</p>"), /<h2>میان‌تیتر<\/h2>/);
});

test("ویرایشگر پنل میان‌تیتر را با ## نگه می‌دارد و سرور هنگام ذخیره h2 می‌سازد", () => {
  assert.match(panel, /<\\s\*h\[23\]\\b\[\^>\]\*>\/gi,"\\n\\n## "/);
  assert.match(index, /normalizeBodyHtml\(text\(b\.body,50000\)\)/);
});

test("روتیتر، لید و میان‌تیتر گزارش سبک متمایز سرمه‌ای و طلایی دارند", () => {
  assert.match(home, /\.article\.analytical-report>\.report-type\{color:var\(--gold\)!important;font-weight:900/);
  assert.match(home, /\.article>\.kicker\{color:#013765/);
  assert.match(home, /\.article\.analytical-report \.lead\{font-size:15.5px;font-weight:500/);
  assert.match(home, /\.articlebody h2\{font-size:15px;font-weight:900;line-height:1\.9;color:#013765/);
  assert.match(home, /\.articlebody h2,\.articlebody h3\{color:#013765!important;font-weight:900!important\}/);
  assert.match(home, /\.articlebody p:has\(>strong:only-child\)/);
  assert.match(home, /border-right:4px solid var\(--gold\)/);
  assert.match(home, /analytical-report/);
  assert.match(home, /report-kicker/);
  assert.match(home, /report-lead/);
});

test("مهاجرت ۰۱۲۱ پنج میان‌تیتر گزارش تورم را برمی‌گرداند", () => {
  for (const heading of [
    "تورم ماهانه، نقطه‌به‌نقطه و سالانه چه تفاوتی دارند؟",
    "چرا افت نرخ تورم، سفره را ارزان نمی‌کند؟",
    "حقوق ملت در برابر آمار؛ شفافیت، تکلیف دولت است",
    "شهروند در برابر گرانی چه راه عملی دارد؟",
    "معیار داوری وعده کاهش تورم چیست؟"
  ]) assert.ok(migration.includes(`<h2>${heading}</h2>`), heading);
  assert.match(migration, /slug='inflation-rate-decline-living-costs'/);
});

test("نوع گزارش، روتیتر، تیتر و نویسنده در چهار جایگاه مستقل نمایش داده می‌شوند", async () => {
  const { renderArticle } = await import("../src/home.js");
  const article = {
    id: "report-1", desk_id: "daily-report", title: "کاهش نرخ تورم؛ چرا افت تورم به معنای ارزانی نیست؟",
    slug: "inflation-rate-decline-living-costs", lead: "لید گزارش", body: "<p>متن گزارش</p><p>این گزارش تحلیلی توسط تحریریه فصل سوم تهیه شده است.</p>",
    kicker: "معیشت و قدرت خرید خانوار", production_format: "analytical_report",
    published_at: "2026-12-16T20:00:00Z", desk_code: "daily-report", desk_title: "گزارش روز"
  };
  const env = { DB: { prepare: (sql) => ({ bind: () => ({
    first: async () => sql.includes("FROM articles a") ? article : sql.includes("view_count") ? { view_count: 3 } : null,
    all: async () => ({ results: sql.includes("article_sources") ? [{ title: "منبع", url: "https://example.com/source" }] : [] }),
    run: async () => ({})
  }) }) } };
  const html = await (await renderArticle({ url: "https://faslesevom.ir/news/inflation-rate-decline-living-costs", method: "GET" }, env, article.slug)).text();
  assert.match(html, /<span class="kicker report-type">گزارش تحلیلی فصل سوم<\/span><p class="report-rotiitr">معیشت و قدرت خرید خانوار<\/p><h1>/);
  assert.doesNotMatch(html, /byline report-byline/);
  assert.doesNotMatch(html, /نویسنده:/);
  assert.equal((html.match(/گزارش تحلیلی فصل سوم/g) || []).length, 1);
  assert.doesNotMatch(html, /این گزارش تحلیلی توسط تحریریه فصل سوم تهیه شده است/);
});

test("روتیتر گزارش تحلیلی تکراری نمی‌شود و نویسنده مشخص نمایش داده می‌شود", async () => {
  const { renderArticle } = await import("../src/home.js");
  for (const kicker of ["گزارش تحلیلی فصل سوم", "گزارش تحلیلی فصل سوم | گزارش تحلیلی فصل سوم", "گزارش تحلیلی فصل سوم | وکالت | گزارش تحلیلی فصل سوم"]) {
    const article = {
      id: "report-tashil", desk_id: "daily-report", title: "قانون تسهیل و وکالت", slug: "tashil-law-bar-admissions-crisis",
      lead: "لید گزارش", body: "<p>متن گزارش</p>", kicker, production_format: "analytical_report",
      author_name: "شهرام مختاری", author_title: "وکیل دادگستری",
      published_at: "2026-12-17T22:10:00Z", desk_code: "daily-report", desk_title: "گزارش روز"
    };
    const env = { DB: { prepare: (sql) => ({ bind: () => ({
      first: async () => sql.includes("FROM articles a") ? article : sql.includes("view_count") ? { view_count: 3 } : null,
      all: async () => ({ results: [] }), run: async () => ({})
    }) }) } };
    const html = await (await renderArticle({ url: "https://faslesevom.ir/news/tashil-law-bar-admissions-crisis", method: "GET" }, env, article.slug)).text();
    assert.doesNotMatch(html, /گزارش تحلیلی فصل سوم \| گزارش تحلیلی فصل سوم/);
    assert.equal((html.match(/<span class="kicker report-kicker">[^<]*گزارش تحلیلی فصل سوم/g) || []).length, 1);
    assert.match(html, /نویسنده: شهرام مختاری، وکیل دادگستری/);
  }
});

test("قالب تولید گزارش انتساب فصل سوم را در روتیتر و زیر تیتر می‌خواهد و جمله پایانی را ممنوع می‌کند", async () => {
  const { systemPromptForFormat } = await import("../src/drafts.js");
  const prompt = systemPromptForFormat("analytical_report");
  assert.match(prompt, /گزارش تحلیلی فصل سوم \|/);
  assert.doesNotMatch(prompt, /این گزارش تحلیلی توسط تحریریه فصل سوم تهیه شده است/);
  assert.match(prompt, /جمله انتساب پایانی در بدنه نیاید/);
  assert.match(prompt, /گزارش بی‌نویسنده فیلد نویسنده ندارد/);
  assert.match(prompt, /میان‌تیتر قالبی یکسان در گزارش‌ها ممنوع است/);
  assert.match(prompt, /استثنا و مرز حق کجاست؟/);
});

test("برچسب گزارش تحلیلی روی کارت و اسلایدر صفحه اصلی است و نام بخش گزارش روز می‌ماند", async () => {
  const { renderHome } = await import("../src/home.js");
  const report = {
    id: "report-2", title: "واکسن آنفلوآنزا کمبود نداشت، گران شد", slug: "vaccine-report",
    lead: "لید گزارش", image_url: "", image_alt: "", published_at: "2026-12-16T21:00:00Z",
    importance_score: 70, production_format: "analytical_report", desk_title: "گزارش روز", view_count: 5
  };
  const desk = { code: "daily-report", title: "گزارش روز", description: "", article_count: 1, latest_title: report.title, latest_slug: report.slug, latest_published_at: report.published_at };
  const env = { DB: { prepare: (sql) => {
    const stmt = { all: async () => ({ results: sql.includes("FROM desks d WHERE") ? [desk] : sql.includes("content_type='article'") ? [] : [report] }), first: async () => null, run: async () => ({}) };
    return { bind: () => stmt, ...stmt };
  } } };
  const html = await (await renderHome({ url: "https://faslesevom.ir/", method: "GET" }, env)).text();
  assert.match(html, /<span class="kicker">گزارش تحلیلی فصل سوم<\/span>/);
  assert.match(html, /<span class="tag">گزارش تحلیلی فصل سوم<\/span>/);
  assert.match(html, /popular-meta">۱ · گزارش تحلیلی فصل سوم ·/);
  assert.doesNotMatch(html, /<span class="(?:kicker|tag)">گزارش روز<\/span>/);
  assert.match(html, /href="\/desk\/daily-report" aria-label="گزارش روز">/);
  assert.match(html, /<small>گزارش روز<\/small>/);
  assert.match(html, /desk-card-title" href="\/desk\/daily-report"><strong>گزارش روز<\/strong>/);
});

test("فونت زیرتیتر یک سایز و متن مطلب دو سایز کوچک‌تر است", () => {
  assert.match(home, /\.article \.lead\{font-size:15\.5px/);
  assert.match(home, /\.article\.analytical-report \.lead\{font-size:15\.5px/);
  assert.match(home, /\.articlebody\{[^}]*font-size:14px/);
  assert.match(home, /@media\(max-width:600px\)\{\.articlebody h2\{font-size:14px[^}]*\}\.article\.analytical-report \.lead\{font-size:15px/);
  assert.match(home, /\.article h1\{font-size:18px\}\.article \.lead\{font-size:15px\}/);
});


test("میان‌تیترهای بدون نشانه در صفحه عمومی گزارش تحلیلی به h2 تبدیل می‌شوند", async () => {
  const { renderArticle } = await import("../src/home.js");
  const article = {
    id: "housing-report", desk_id: "daily-report", title: "زمین هست، متقاضی هست؛ پس چرا خانه‌ای در کار نیست؟",
    slug: "housing-report", lead: "لید گزارش",
    body: "<p>مقدمه گزارش که باید به شکل بند عادی باقی بماند.</p><p>تأیید نهایی متقاضی، پایان بررسی نیست؛ آغاز تعهد اجرایی است</p><p>قانون چه چیزی را از دولت خواسته است؟</p><p>زمین الحاق‌شده، هنوز خانه نیست</p>",
    kicker: "هشدار سازمان بازرسی", production_format: "analytical_report",
    author_name: "تحریریه فصل سوم", published_at: "2026-12-19T10:33:58Z",
    desk_code: "daily-report", desk_title: "گزارش روز"
  };
  const env = { DB: { prepare: (sql) => ({ bind: () => ({
    first: async () => sql.includes("FROM articles a") ? article : sql.includes("view_count") ? { view_count: 1 } : null,
    all: async () => ({ results: [] }), run: async () => ({})
  }) }) } };
  const html = await (await renderArticle({ url: "https://faslesevom.ir/news/housing-report", method: "GET" }, env, article.slug)).text();
  assert.ok(html.includes("<h2>تأیید نهایی متقاضی، پایان بررسی نیست؛ آغاز تعهد اجرایی است</h2>"));
  assert.ok(html.includes("<h2>قانون چه چیزی را از دولت خواسته است؟</h2>"));
  assert.ok(html.includes("<h2>زمین الحاق‌شده، هنوز خانه نیست</h2>"));
  assert.doesNotMatch(html, /نویسنده: تحریریه فصل سوم/);
});
