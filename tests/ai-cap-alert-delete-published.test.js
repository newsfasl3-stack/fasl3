import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { classifyAiCapError, recordAiCapAlert, buildAiCapAlertEmail } from "../src/ai-alerts.js";
import { runEditorialJson } from "../src/ai-provider.js";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

function alertDb() {
  const rows = new Map();
  const claims = new Map();
  return {
    rows, claims,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (/FROM ai_provider_alerts/.test(sql)) return rows.get(args[0]) || null;
              if (/FROM ai_alert_email_claims/.test(sql)) return claims.get(args.join("|")) || null;
              return null;
            },
            async run() {
              if (/INSERT INTO ai_alert_email_claims/.test(sql)) {
                const k = args.slice(0, 3).join("|");
                if (claims.has(k)) return { success: true, meta: { changes: 0 } };
                claims.set(k, { claimed_at: args[3], email_sent_at: null, email_status: "pending" });
                return { success: true, meta: { changes: 1 } };
              }
              if (/UPDATE ai_alert_email_claims SET email_sent_at/.test(sql)) {
                const row = claims.get(args.slice(2).join("|"));
                if (row) { row.email_sent_at = args[0]; row.email_status = args[1]; }
                return { success: true, meta: { changes: row ? 1 : 0 } };
              }
              if (/UPDATE ai_alert_email_claims/.test(sql)) return { success: true, meta: { changes: 0 } };
              if (/INSERT INTO ai_provider_alerts/.test(sql)) {
                const [provider, kind, first, last, count, task, error, fallback, emailAt, emailStatus] = args;
                rows.set(provider, { provider, kind, first_seen_at: first, last_seen_at: last, error_count: count, last_task: task, last_error: error, fallback_state: fallback, email_sent_at: emailAt, email_status: emailStatus });
              }
              if (/DELETE FROM ai_provider_alerts/.test(sql)) rows.delete(args[0]);
              return { success: true, meta: { changes: 1 } };
            },
            async all() { return { results: [...rows.values()] }; }
          };
        }
      };
    }
  };
}

test("cap and quota errors are classified, ordinary failures are not", () => {
  assert.equal(classifyAiCapError(new Error("FableAI پاسخ 403 داد: This key reached its spend limit of $20.00")), true);
  assert.equal(classifyAiCapError(new Error("Gemini پاسخ 429 داد: RESOURCE_EXHAUSTED quota")), true);
  assert.equal(classifyAiCapError(new Error("upstream unavailable 503")), false);
  assert.equal(classifyAiCapError(new Error("خروجی هوش مصنوعی قالب JSON معتبر ندارد.")), false);
});

test("first cap error emails admin once; repeats only count, no email storm", async () => {
  const DB = alertDb();
  const sent = [];
  const fetchImpl = async (url, init) => { sent.push({ url, body: JSON.parse(init.body) }); return new Response("{}", { status: 200 }); };
  const env = { DB, RESEND_API_KEY: "test-only", EMAIL_FROM: "news@faslesevom.ir" };
  const args = { provider: "fableai", task: "writing", error: "FableAI پاسخ 403 داد: spend limit of $20.00", fallbackState: "تولید با مسیر جایگزین ادامه دارد." };
  const first = await recordAiCapAlert(env, args, fetchImpl);
  assert.equal(first.emailed, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].url, "https://api.resend.com/emails");
  assert.deepEqual(sent[0].body.to, ["mokhtari.sh@gmail.com"]);
  assert.match(sent[0].body.subject, /هشدار/);
  assert.match(sent[0].body.text, /خبرنویسی/);
  for (let i = 0; i < 5; i++) await recordAiCapAlert(env, args, fetchImpl);
  assert.equal(sent.length, 1, "173 cap errors must not send 173 emails");
  assert.equal(DB.rows.get("fableai").error_count, 6);
});

test("alert email names provider, task, fallback and Tehran time", () => {
  const message = buildAiCapAlertEmail({
    provider: "gemini", kind: "cap", task: "default", error: "429 quota",
    fallbackState: "امتیازدهی با جایگزین ادامه دارد.", firstSeenAt: "2026-12-28T19:00:00Z", errorCount: 3
  });
  assert.match(message.subject, /Gemini/);
  assert.match(message.text, /رادار و کار سبک/);
  assert.match(message.text, /امتیازدهی با جایگزین/);
});

test("provider cap failure in production records alert and still falls back", async () => {
  const originalFetch = globalThis.fetch;
  const DB = alertDb();
  const emails = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("api.resend.com")) { emails.push(JSON.parse(init.body)); return new Response("{}", { status: 200 }); }
    return new Response("This key reached its spend limit of $20.00", { status: 403 });
  };
  try {
    const env = {
      DB, GEMINI_API_KEY: "test-only", FABLEAI_API_KEY: "test-only", RESEND_API_KEY: "test-only", EMAIL_FROM: "news@faslesevom.ir",
      AI: { async run() { return { response: '{"status":"CF"}' }; } }
    };
    const result = await runEditorialJson(env, "system", "user", { task: "writing" });
    assert.equal(result.provider, "cloudflare");
    assert.equal(DB.rows.get("gemini")?.error_count, 1);
    assert.equal(emails.length, 1);
    assert.deepEqual(emails[0].to, ["mokhtari.sh@gmail.com"]);
  } finally { globalThis.fetch = originalFetch; }
});

test("published delete: authorised roles archive, others blocked, finance preserved", async () => {
  const index = await read("../src/index.js");
  assert.match(index, /PUBLISHED_DELETE_ROLES = \["admin", "development_manager", "chief_editor", "media_manager"\]/);
  assert.match(index, /async function deletePublishedArticle/);
  assert.match(index, /UPDATE articles SET status='archived'.*status IN \('published','corrected'\)/);
  assert.match(index, /DELETE FROM featured_articles WHERE article_id=\?/);
  assert.match(index, /article_published_deleted/);
  assert.match(index, /preserved_for_finance: true/);
  assert.match(index, /حذف خبر منتشرشده فقط در اختیار مدیر سامانه، مدیر ارشد، سردبیر یا مدیر رسانه است/);
  // هر دو مسیر تکی و گروهی از حذف منتشرشده می‌گذرند
  assert.equal((index.match(/deletePublishedArticle\(env/g) || []).length >= 2, true);
});

test("panel: delete button in editor, list and detail; small alert icons on dashboard", async () => {
  const panel = await read("../src/panel.js");
  assert.match(panel, /published-delete-action/);
  assert.match(panel, /حذف خبر منتشرشده/);
  assert.match(panel, /deletePublishedBtn\.hidden=!canDeleteArticleItem\(a\)/);
  // دستور شهرام ۸ دی: بنر بزرگ صفحه را به‌هم می‌ریزد؛ دو آیکن کوچک با نشان شمار
  assert.doesNotMatch(panel, /ai-cap-alert/);
  assert.match(panel, /class:"ai-alert-icon"/);
  assert.match(panel, /ai-alert-badge/);
  assert.match(panel, /actions\.appendChild\(alertIcons\)/);
  assert.match(panel, /هشدار سقف هوش مصنوعی/);
  assert.match(panel, /متن خطای ارائه‌دهنده/);
  assert.match(panel, /aiTaskLabels/);
  assert.match(panel, /canDeleteArticle\(a\)\{return \["published","corrected"\]\.includes\(a\.status\)\?has\(\["admin","development_manager","chief_editor","media_manager"\]\)/);
  // دکمه انتشار برای خبر منتشرشده دوباره نشان داده نمی‌شود
  assert.match(panel, /publishRole=!isPublished&&canFinalPublish\(a\)/);
});

test("dashboard summary carries ai alerts only for editorial managers", async () => {
  const index = await read("../src/index.js");
  assert.match(index, /const aiAlerts=isEditorialManager\(actor\)\?await listAiCapAlerts\(env\):\[\]/);
  assert.match(index, /ai_alerts:aiAlerts/);
});
