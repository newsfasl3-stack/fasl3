import test from "node:test";
import assert from "node:assert/strict";
import { recordAiCapAlert, clearAiCapAlert, checkAiSpendThreshold } from "../src/ai-alerts.js";

// پایگاه داده واقعی‌نما: تصاحب ایمیل با کلید (مسیر، نوع، روز) اتمیک است؛
// درج دوم روی همان کلید تغییر صفر می‌دهد، مثل ON CONFLICT DO NOTHING در D1.
function alertDb() {
  const banners = new Map();
  const claims = new Map();
  const key = (provider, kind, day) => provider + "|" + kind + "|" + day;
  return {
    banners, claims,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (/FROM ai_provider_alerts/.test(sql)) return banners.get(args[0]) || null;
              if (/FROM ai_alert_email_claims/.test(sql)) return claims.get(key(args[0], args[1], args[2])) || null;
              if (/FROM audit_logs/.test(sql)) return { cost: 45 };
              return null;
            },
            async run() {
              if (/INSERT INTO ai_alert_email_claims/.test(sql)) {
                const [provider, kind, day, claimedAt] = args;
                const k = key(provider, kind, day);
                if (claims.has(k)) return { success: true, meta: { changes: 0 } };
                claims.set(k, { provider, kind, claim_day: day, claimed_at: claimedAt, email_sent_at: null, email_status: "pending" });
                return { success: true, meta: { changes: 1 } };
              }
              if (/UPDATE ai_alert_email_claims SET claimed_at/.test(sql)) {
                const [now, provider, kind, day, retryAfter] = args;
                const row = claims.get(key(provider, kind, day));
                if (row && !row.email_sent_at && !["sent", "pending"].includes(row.email_status) && row.claimed_at < retryAfter) {
                  row.claimed_at = now; row.email_status = "pending";
                  return { success: true, meta: { changes: 1 } };
                }
                return { success: true, meta: { changes: 0 } };
              }
              if (/UPDATE ai_alert_email_claims SET email_sent_at/.test(sql)) {
                const [sentAt, status, provider, kind, day] = args;
                const row = claims.get(key(provider, kind, day));
                if (row) { row.email_sent_at = sentAt; row.email_status = status; }
                return { success: true, meta: { changes: row ? 1 : 0 } };
              }
              if (/INSERT INTO ai_provider_alerts/.test(sql)) {
                const [provider, kind, first, last, count, task, error, fallback, emailAt, emailStatus] = args;
                banners.set(provider, { provider, kind, first_seen_at: first, last_seen_at: last, error_count: count, last_task: task, last_error: error, fallback_state: fallback, email_sent_at: emailAt, email_status: emailStatus });
                return { success: true, meta: { changes: 1 } };
              }
              if (/DELETE FROM ai_provider_alerts/.test(sql)) {
                banners.delete(args[0]);
                return { success: true, meta: { changes: 1 } };
              }
              return { success: true, meta: { changes: 0 } };
            },
            async all() { return { results: [...banners.values()] }; }
          };
        }
      };
    }
  };
}

const envFor = (DB) => ({ DB, RESEND_API_KEY: "test-only", EMAIL_FROM: "news@faslesevom.ir", FABLEAI_SPEND_CAP_USD: "50" });
const okFetch = (sent) => async (url, init) => { sent.push(JSON.parse(init.body)); return new Response("{}", { status: 200 }); };

test("success-clear cycle above threshold sends one email per day, not one per success", async () => {
  const DB = alertDb();
  const sent = [];
  const env = envFor(DB);
  // چرخه حادثه ۸ دی: هشدار آستانه، موفقیت مدل بنر را پاک می‌کند،
  // مصرف هنوز بالای ۸۰٪ سقف است و هشدار از صفر ثبت می‌شود.
  for (let i = 0; i < 77; i++) {
    await checkAiSpendThreshold(env, okFetch(sent));
    await clearAiCapAlert(env, "fableai");
  }
  assert.equal(sent.length, 1, "77 success/threshold cycles must send exactly one email");
  assert.equal(DB.claims.size, 1);
  assert.equal(DB.banners.has("fableai"), false, "icon still auto-clears on success");
});

test("concurrent cap errors claim the day's email once", async () => {
  const DB = alertDb();
  const sent = [];
  const env = envFor(DB);
  const args = { provider: "fableai", kind: "cap", task: "writing", error: "403 spend limit of $50.00", fallbackState: "جایگزین ادامه دارد." };
  const results = await Promise.all(Array.from({ length: 20 }, () => recordAiCapAlert(env, args, okFetch(sent))));
  assert.equal(sent.length, 1, "20 concurrent triggers must send one email");
  assert.equal(results.filter((r) => r.emailed).length, 1);
});

test("repeated cap errors after success-clear still one email; threshold is its own claim", async () => {
  const DB = alertDb();
  const sent = [];
  const env = envFor(DB);
  const cap = { provider: "gemini", kind: "cap", task: "default", error: "429 quota", fallbackState: "جایگزین ادامه دارد." };
  for (let i = 0; i < 10; i++) {
    await recordAiCapAlert(env, cap, okFetch(sent));
    await clearAiCapAlert(env, "gemini");
  }
  assert.equal(sent.length, 1);
  await recordAiCapAlert(env, { ...cap, provider: "fableai", kind: "threshold", error: "above 80% cap" }, okFetch(sent));
  assert.equal(sent.length, 2, "threshold warning still fires once for its own route/kind");
  await clearAiCapAlert(env, "fableai");
  await recordAiCapAlert(env, { ...cap, provider: "fableai", kind: "threshold", error: "above 80% cap" }, okFetch(sent));
  assert.equal(sent.length, 2);
});

test("failed email is not retried within the hour, even across success-clear", async () => {
  const DB = alertDb();
  const attempts = [];
  const env = envFor(DB);
  const failFetch = async () => { attempts.push(1); return new Response("quota", { status: 429 }); };
  const args = { provider: "fableai", kind: "threshold", task: "writing", error: "above 80% cap", fallbackState: "بررسی شود." };
  await recordAiCapAlert(env, args, failFetch);
  await clearAiCapAlert(env, "fableai");
  await recordAiCapAlert(env, args, failFetch);
  await recordAiCapAlert(env, args, failFetch);
  assert.equal(attempts.length, 1, "failed alert email must not loop");
});
