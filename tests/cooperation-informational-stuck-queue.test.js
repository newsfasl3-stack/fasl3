import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { articleMinimumWords, isFixedPageSubject, isInformationalArticle, isInformationalNews } from "../src/editorial-policy.js";
import { assessDraftQuality, needsProductionRegeneration } from "../src/drafts.js";
import { releaseStuckProcessingWorkflows, STUCK_PROCESSING_MS } from "../src/workflow-watchdog.js";

const panel = fs.readFileSync("src/panel.js", "utf8");
const index = fs.readFileSync("src/index.js", "utf8");
const selection = fs.readFileSync("src/subject-selection.js", "utf8");
const migration = fs.readFileSync("migrations/0214_release_cooperation_informational_queue.sql", "utf8");

test("فراخوان همکاری صفحه ثابت و خبر اطلاع‌رسانی است و حداقل واژه ندارد", () => {
  const row = { title: "فراخوان همکاری با پایگاه خبری «فصل سوم»", lead: "دعوت به همکاری از وکلای جوان", body: "متن کوتاه اطلاع‌رسانی", production_format: "news" };
  assert.equal(isFixedPageSubject(row), true);
  assert.equal(isInformationalNews(row.title), true);
  assert.equal(isInformationalArticle(row), true);
  assert.equal(articleMinimumWords(row), 0);
  assert.equal(needsProductionRegeneration(row), false);
  const q = assessDraftQuality(
    { title: row.title, lead: "به گزارش فصل سوم، " + row.lead, body: row.body },
    { title: row.title, production_format: "news" }
  );
  assert.ok(!q.issues.includes("too_short"));
  assert.ok(!q.issues.includes("missing_named_law"));
});

test("خبر معمولی همچنان حداقل ۲۵۰ واژه و تولید مجدد دارد", () => {
  const row = { title: "نصاب صلاحیت مالی دادگاه‌های صلح به ۳۵۰ میلیون تومان رسید", body: "متن کوتاه", production_format: "news" };
  assert.equal(isInformationalArticle(row), false);
  assert.equal(articleMinimumWords(row), 250);
  assert.equal(needsProductionRegeneration(row), true);
});

test("پرونده دستی گیرکرده خودکار از در حال پردازش بیرون می‌آید", async () => {
  const calls = [];
  const now = Date.parse("2026-12-23T12:20:00.000Z");
  const stuck = {
    id: "wf-1", mode: "manual", status: "in_progress", current_step: "بررسی منابع",
    article_id: "a320f032-52ad-436c-99cf-4fd1f96d853c", radar_item_id: null,
    created_at: "2026-12-23T11:37:20.915Z", updated_at: "2026-12-23T12:15:48.266Z",
    article_title: "فراخوان همکاری با پایگاه خبری «فصل سوم»",
    article_lead: "دعوت به همکاری", article_kicker: null,
    article_slug: "frakhvan-hmkary", article_status: "fact_check",
    radar_title: null, radar_summary: null, radar_url: null
  };
  const env = { DB: { prepare(sql) {
    return {
      bind(...args) {
        calls.push({ sql, args });
        return {
          async all() { return { results: sql.includes("FROM publication_workflows") ? [stuck] : [] }; },
          async run() { return { meta: { changes: 1 } }; },
          async first() { return null; }
        };
      }
    };
  } } };
  assert.equal(STUCK_PROCESSING_MS, 15 * 60 * 1000);
  const result = await releaseStuckProcessingWorkflows(env, { now });
  assert.deepEqual(result, { checked: 1, released: 1 });
  const joined = calls.map((c) => c.sql).join("\n");
  assert.match(joined, /UPDATE articles SET status='draft',manual_draft=1/);
  assert.match(joined, /DELETE FROM editorial_review_queue/);
  assert.match(joined, /UPDATE publication_workflows SET status=\?/);
  assert.ok(calls.some((c) => c.args.includes("waiting_user")));
  assert.ok(calls.some((c) => c.args.includes("INFORMATIONAL_MANUAL")));
});

test("صفحه ثابت و خبر اطلاع‌رسانی وارد تولید خودکار نمی‌شود", () => {
  assert.ok(selection.includes("isInformationalArticle(item)"));
  assert.ok(selection.includes("shouldStartDraft: informational ? false"));
  assert.ok(selection.includes("تدوین دستی خبر اطلاع‌رسانی"));
  assert.ok(index.includes("informationalManual"));
  assert.ok(index.includes("وارد چرخه تولید و راستی‌آزمایی خودکار نمی‌شود"));
});

test("پنل پیام متناقض و پردازش بی‌پایان نشان نمی‌دهد", () => {
  assert.ok(panel.includes("function isInformationalArticle(a)"));
  assert.ok(panel.includes('isInformationalArticle(a)?0:250'));
  assert.ok(panel.includes("LIVE_MAX_MS=15*60*1000"));
  assert.ok(panel.includes("پردازش از سقف معقول گذشت"));
  assert.ok(panel.includes("خبر اطلاع‌رسانی ثبت شد؛ وارد چرخه تولید نمی‌شود"));
});

test("مهاجرت پرونده فراخوان را بدون حذف متن و ویدیو از صف بیرون می‌آورد", () => {
  assert.ok(migration.includes("a320f032-52ad-436c-99cf-4fd1f96d853c"));
  assert.ok(migration.includes("status='draft', manual_draft=1"));
  assert.ok(migration.includes("DELETE FROM editorial_review_queue"));
  assert.ok(migration.includes("status='waiting_user'"));
  assert.ok(!/DELETE FROM articles/.test(migration));
  assert.ok(!/video_url\s*=/.test(migration));
});
