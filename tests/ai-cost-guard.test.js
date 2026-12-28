import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  estimateFableAiCostUsd,
  fableAiHourlyBudgetExceeded,
  runEditorialJson,
  runVisionJson
} from "../src/ai-provider.js";
import { manusDailyBudgetAvailable, MANUS_JOBS_PER_USER_PER_DAY } from "../src/manus-budget.js";

const read = (name) => readFileSync(new URL("../src/" + name, import.meta.url), "utf8");
const drafts = read("drafts.js");
const vision = read("image-vision.js");
const provider = read("ai-provider.js");
const radar = read("radar.js");
const images = read("images.js");
const smart = read("publication-workflows.js");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

function envWithCost(cost, cap) {
  return {
    FABLEAI_HOURLY_ESTIMATED_CAP_USD: cap,
    DB: { prepare: () => ({ bind: () => ({ first: async () => ({ cost }) }) }) }
  };
}

// پایگاه داده ساختگی مسیر مدل: تنظیمات، هشدارها، جمع هزینه نگهبان و
// ثبت‌های حسابرسی را نگه می‌دارد تا رفتار نگهبان بدون خرج واقعی سنجیده شود.
function providerDb({ cost = 0, capAlertAt = null } = {}) {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (sql.includes("ai_provider_settings")) return { gemini_enabled: 1, claude_enabled: 1 };
              if (sql.includes("ai_provider_alerts")) return capAlertAt ? { last_seen_at: capAlertAt } : null;
              if (sql.includes("SUM(")) return { cost };
              return null;
            },
            async run() {
              if (sql.startsWith("INSERT INTO audit_logs")) rows.push(args);
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
}

test("hourly FableAI budget guard trips at the cap and not below", async () => {
  assert.equal(await fableAiHourlyBudgetExceeded(envWithCost(2.99)), false);
  assert.equal(await fableAiHourlyBudgetExceeded(envWithCost(3)), true);
  assert.equal(await fableAiHourlyBudgetExceeded(envWithCost(58.62)), true);
  assert.equal(await fableAiHourlyBudgetExceeded(envWithCost(4, "5")), false);
  assert.equal(await fableAiHourlyBudgetExceeded({}), false);
});

test("hourly guard counts failures and reservations and fails closed on DB error", async () => {
  assert.ok(provider.includes("action IN ('ai_usage_recorded','ai_usage_failed','ai_usage_reserved')"));
  const broken = { DB: { prepare: () => ({ bind: () => ({ first: async () => { throw new Error("db down"); } }) }) } };
  assert.equal(await fableAiHourlyBudgetExceeded(broken), true, "unreadable spend blocks the paid route");
  assert.ok(estimateFableAiCostUsd({ system: "x".repeat(2000), user: "y".repeat(2000), maxOutputTokens: 4000, model: "claude-sonnet-5-6" }) > 0.05);
});

test("hourly guard blocks FableAI even when it is the only candidate", async () => {
  const originalFetch = globalThis.fetch;
  let fetched = 0;
  globalThis.fetch = async () => { fetched++; return new Response("{}", { status: 200 }); };
  try {
    const env = { DB: providerDb({ cost: 3.5 }), FABLEAI_API_KEY: "test-only" };
    await assert.rejects(runEditorialJson(env, "system", "user", { task: "writing" }), /نگهبان هزینه ساعتی/);
    await assert.rejects(
      runVisionJson(env, "system", "user", { mime: "image/jpeg", data: "AAAA" }),
      /نگهبان هزینه ساعتی/
    );
    assert.equal(fetched, 0, "no paid request is sent while the guard is tripped");
  } finally { globalThis.fetch = originalFetch; }
});

test("FableAI cap error cools the paid route down and 429 is never retried", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response("spend limit", { status: 429 }); };
  try {
    // بدون هشدار قبلی: یک درخواست، بدون تکرار، و شکست در نگهبان ثبت می‌شود.
    const db = providerDb();
    await assert.rejects(runEditorialJson(
      { DB: db, FABLEAI_API_KEY: "test-only", AI: { async run() { throw new Error("cf down"); } } },
      "system", "user", { task: "writing" }
    ));
    assert.equal(urls.filter((url) => url.includes("fableaiapi.com")).length, 1);
    assert.equal(db.rows.filter((row) => row[1] === "ai_usage_failed").length, 1);
    // با هشدار سقف تازه: مسیر پولی اصلاً زده نمی‌شود و جایگزین کار می‌کند.
    urls.length = 0;
    const result = await runEditorialJson(
      { DB: providerDb({ capAlertAt: new Date().toISOString() }), FABLEAI_API_KEY: "test-only",
        AI: { async run() { return { response: '{"ok":true}' }; } } },
      "system", "user", { task: "writing" }
    );
    assert.equal(result.provider, "cloudflare");
    assert.equal(urls.filter((url) => url.includes("fableaiapi.com")).length, 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("draft failures count toward per-run and daily production limits", () => {
  assert.ok(drafts.includes("action IN ('ai_draft_created','ai_draft_failed')"));
  assert.ok(drafts.includes("if (created + failed >= Math.min(perRun, room)) break;"));
  assert.ok(drafts.includes("expansion < 2"));
  // سوژه دستی: بودجه مشترک سه بازنویسی و توقف بی‌پیشرفتی.
  assert.ok(drafts.includes("manualRewrites < 3"));
  // کار سبک و راستی‌آزمایی روی مسیر Gemini است، نه Sonnet.
  assert.ok((drafts.match(/task: ?"default"/g) || []).length >= 4);
  // راستی‌آزمایی خودکار سقف تلاش دارد.
  assert.ok(drafts.includes("attempts.length >= MAX_REVERIFY_ATTEMPTS_24H"));
});

test("vision checks are cost-bounded", () => {
  assert.ok(vision.includes("VISUAL_IMAGE_DEFAULT_MAX_CHECKS = 3"));
  assert.ok(vision.includes("VISUAL_THUMBNAIL_WIDTH = 250"));
  assert.ok(vision.includes("VISUAL_THUMBNAIL_MAX_BYTES = 32 * 1024"));
  assert.ok(vision.includes("VISUAL_IMAGE_MAX_BYTES = 1024 * 1024"));
  // تلاش تولید تصویر، نه فقط موفقیت، در سقف روزانه شمرده می‌شود و
  // نجات تصویر پس از شکست backoff دارد.
  assert.ok(images.includes("article_image_ai_generation_attempt"));
  assert.ok(images.includes("imageRetryBackoffMinutes(runs)"));
  assert.ok(!images.includes('lastFailureCode === "IMAGE_FALLBACK_SAVE_FAILED" && runs > 0'));
});

test("radar and smart loops have numeric AI budgets", () => {
  assert.ok(radar.includes("ingestionTranslationBudget={remaining:16}"));
  assert.ok(radar.includes("for(let batch=0;batch<4;batch++)"));
  assert.ok(smart.includes("smart_verify_attempt"));
  assert.ok(smart.includes("smart_match_attempt"));
  assert.ok(smart.includes("action IN ('ai_draft_created','ai_draft_failed')"));
});

test("spend cap stays at 50 dollars with a 3 dollar hourly guard", () => {
  assert.ok(wrangler.includes('FABLEAI_SPEND_CAP_USD = "50"'));
  assert.ok(wrangler.includes('FABLEAI_HOURLY_ESTIMATED_CAP_USD = "3"'));
  assert.ok(wrangler.includes('GEMINI_RADAR_MODEL = "gemini-3.6-flash"'));
  assert.ok(wrangler.includes('GEMINI_MODEL = "gemini-3.6-flash"'));
});

test("Manus jobs have a daily per-user bound and fail closed", async () => {
  const dbWith = (n) => ({ DB: { prepare: () => ({ bind: () => ({ first: async () => ({ n }) }) }) } });
  assert.equal(await manusDailyBudgetAvailable(dbWith(MANUS_JOBS_PER_USER_PER_DAY - 1), "u1"), true);
  assert.equal(await manusDailyBudgetAvailable(dbWith(MANUS_JOBS_PER_USER_PER_DAY), "u1"), false);
  assert.equal(await manusDailyBudgetAvailable({}, "u1"), false);
});
