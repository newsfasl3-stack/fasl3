import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { publicationReadiness } from "../src/index.js";
import { editorialApprovalEligibility } from "../src/editorial-policy.js";
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

function fakeDb() {
  return {
    prepare(sql) {
      return {
        bind() { return this; },
        async all() {
          if (sql.includes("article_sources")) return { results: [{ id: "s1", title: "ایسنا", url: "https://www.isna.ir/news/1", reliability_note: "معتبر" }] };
          if (sql.includes("article_claims")) return { results: [{ id: "c1", claim_text: "ادعای اصلی خبر تأخیر پروازها", status: "unverified", assessment: null, checked_by: null, checked_at: null }] };
          return { results: [] };
        },
        async first() { return null; }
      };
    }
  };
}

// وضعیت اسکرین‌شات شهرام: یک منبع معتبر + عکس دستی دبیر؛ انتشار تحریریه
// باید ممکن باشد و همان خبر برای انتشار خودکار همچنان دو منبع بخواهد.
test("screenshot state: one source + manual photo publishes editorially, auto still needs two", async () => {
  const article = { image_url: "https://faslesevom.ir/media/articles/a1/airport.jpg", image_source_url: null, image_license: null };
  const editorial = await publicationReadiness(fakeDb(), "a1", article, { editorialApproval: true, live: false });
  assert.equal(editorial.ok, true);
  const automatic = await publicationReadiness(fakeDb(), "a1", article, { live: false });
  assert.equal(automatic.ok, false);
  assert.match(automatic.reason, /دو منبع مستقل/);
});

test("editor publish click itself is the editorial approval (no separate pre-approval dead end)", () => {
  assert.ok(index.includes("implicitEditorialApproval"));
  assert.ok(index.includes("actorCanApprove"));
  assert.ok(index.includes("انتشار با تأیید تحریریه از انتهای صفحه ویرایش خبر"));
  assert.ok(index.includes("implicit_publish_click"));
});

// رگرسیون فهرست «منتظر تأیید انتشار» (اسکرین‌شات دوم شهرام): همان خبر
// تک‌منبعِ بیرون از فهرست دامنه‌های شناخته‌شده، بدون ارزیابی اعتبار و
// بدون ادعای ثبت‌شده، با تأیید انسانی آماده انتشار است؛ خودکار نیست.
test("final-approval screenshot state: unlisted single source publishes editorially only", async () => {
  const db = {
    prepare(sql) {
      return {
        bind() { return this; },
        async all() {
          if (sql.includes("article_sources")) return { results: [{ id: "s1", title: "منبع خبری", url: "https://example-news.ir/flight-delays", reliability_note: null }] };
          return { results: [] };
        },
        async first() { return null; }
      };
    }
  };
  const article = { image_url: "https://faslesevom.ir/media/articles/a1/airport.jpg", image_source_url: null, image_license: null };
  assert.equal(editorialApprovalEligibility({
    classification: "standard", status: "editing",
    sources: [{ url: "https://example-news.ir/flight-delays" }], claims: []
  }).eligible, true);
  const editorial = await publicationReadiness(db, "a1", article, { editorialApproval: true, live: false });
  assert.equal(editorial.ok, true, editorial.reason);
  const automatic = await publicationReadiness(db, "a1", article, { live: false });
  assert.equal(automatic.ok, false);
  assert.match(automatic.reason, /دو منبع مستقل/);
});

test("contradicted claim still blocks editorial path", async () => {
  const db = {
    prepare(sql) {
      return {
        bind() { return this; },
        async all() {
          if (sql.includes("article_sources")) return { results: [{ id: "s1", title: "ایسنا", url: "https://www.isna.ir/news/1", reliability_note: "معتبر" }] };
          if (sql.includes("claim_evidence")) return { results: [{ claim_id: "c1", relation: "contradicts", evidence_url: "https://www.isna.ir/news/2" }] };
          if (sql.includes("article_claims")) return { results: [{ id: "c1", claim_text: "ادعای ناقض", status: "verified", assessment: "بررسی شد", checked_by: "u1", checked_at: "2026-12-14T00:00:00Z" }] };
          return { results: [] };
        },
        async first() { return null; }
      };
    }
  };
  const article = { image_url: "https://faslesevom.ir/media/articles/a1/airport.jpg" };
  const editorial = await publicationReadiness(db, "a1", article, { editorialApproval: true, live: false });
  assert.equal(editorial.ok, false);
  assert.match(editorial.reason, /ناقض|ردشده/);
});

test("every human publish path converges on explicit editorial publish; auto stays gated", () => {
  // فهرست منتظر تأیید، فهرست خبرها و ویرایشگر: تأیید تحریریه + PATCH صریح
  assert.ok(panel.includes('"/editorial-approval","POST",{})'));
  assert.equal(panel.split('{status:"published",explicit_publish:true}').length - 1, 3);
  assert.ok(panel.includes("آماده انتشار با تأیید تحریریه"));
  assert.ok(panel.includes("شرط دو منبع فقط برای انتشار خودکار است"));
  // ذخیره ویرایش هم آماده‌بودن را با مسیر تحریریه می‌سنجد
  assert.ok(index.includes("saveEditorialPath"));
  // انتشار خودکار/هوشمند/زمان‌بندی‌شده از publishAutomaticArticle بدون
  // editorialApproval می‌گذرد و گیت دو منبع را نگه می‌دارد
  assert.ok(index.includes("const readiness = await publicationReadiness(env.DB, articleId, article);"));
});

// اسکرین‌شات ۲۵ آذر: سوژه دستی «آزادی اراده قراردادهای وکالت» بدون منبع
// خارجی، آماده انتشار با تأیید تحریریه بود ولی خطای دو منبع گرفت.
test("manual subject with editor lead and zero sources publishes editorially only", async () => {
  const db = { prepare(sql) { return { bind() { return this; },
    async all() { return { results: [] }; }, async first() { return null; } }; } };
  const article = { image_url: "https://faslesevom.ir/media/articles/a1/lawyer.jpg" };
  assert.equal(editorialApprovalEligibility({
    classification: "standard", status: "editing", sources: [], claims: [], manualSubjectLead: true
  }).eligible, true);
  assert.equal(editorialApprovalEligibility({
    classification: "standard", status: "editing", sources: [], claims: []
  }).eligible, false);
  const editorial = await publicationReadiness(db, "a1", article, { editorialApproval: true, manualSubjectLead: true, live: false });
  assert.equal(editorial.ok, true, editorial.reason);
  const automatic = await publicationReadiness(db, "a1", article, { manualSubjectLead: true, live: false });
  assert.equal(automatic.ok, false);
  assert.match(automatic.reason, /دو منبع مستقل/);
  assert.ok(index.includes("si.created_by IS NOT NULL"));
  assert.ok(index.includes("manualSubjectLead:approvalContext.manualSubjectLead"));
});

// اسکرین‌شات ۲۵ آذر: خبر دستی نوشته‌شده توسط دبیر (بدون سوژه و بدون
// منبع) در ویرایشگر دکمه انتشارش غیرفعال بود؛ نویسنده انسانی نشانه
// خبر دستی است و انتشار با تأیید تحریریه مستقیم انجام می‌شود.
test("hand-written manual news is recognized in editor readiness", () => {
  assert.ok(index.includes("a.author_id IS NOT NULL"));
  assert.ok(index.includes("w.mode='manual'"));
  assert.ok(index.includes('"manual_news_created"'));
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  assert.ok(panel.includes("ثبت خبر دستی"));
  assert.ok(panel.includes("منبع خارجی و صف تولید لازم نیست"));
});


// انتشار دستی خبر یا گزارش بدون تصویر مجاز است؛ انتشار خودکار همچنان
// تصویر و دو منبع مستقل را الزامی می‌داند.
test("manual editorial publish may omit image while automatic publication remains blocked", async () => {
  const db = {
    prepare(sql) {
      return {
        bind() { return this; },
        async all() {
          if (sql.includes("article_sources")) return { results: [{ id: "s1", title: "ایرنا", url: "https://www.irna.ir/news/1", reliability_note: "معتبر" }] };
          return { results: [] };
        },
        async first() { return null; }
      };
    }
  };
  const article = { image_url: null };
  const manual = await publicationReadiness(db, "a1", article, { editorialApproval: true, live: false });
  assert.equal(manual.ok, true, manual.reason);
  const automatic = await publicationReadiness(db, "a1", article, { live: false });
  assert.equal(automatic.ok, false);
  assert.match(automatic.reason, /دو منبع مستقل/);
});
