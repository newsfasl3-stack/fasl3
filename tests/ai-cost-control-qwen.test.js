import test from "node:test";
import assert from "node:assert/strict";
import {
  runEditorialJson,
  runVisionJson,
  withAiContext,
  qwenRates,
  qwenDailyCapUsd,
  QWEN_DEFAULT_BASE_URL
} from "../src/ai-provider.js";
import { aiPathsDownFromRows, AI_PATHS_DOWN_THRESHOLD } from "../src/drafts.js";

// پایگاه داده ساختگی: ردیف‌های حسابرسی را نگه می‌دارد و جمع هزینه ۲۴
// ساعته Qwen را از مقدار داده‌شده برمی‌گرداند؛ هیچ فراخوان واقعی و هیچ
// هزینه‌ای در این آزمون‌ها ساخته نمی‌شود.
function fakeDb({ qwenSpent = 0 } = {}) {
  const audits = [];
  return {
    audits,
    prepare(sql) {
      const statement = {
        args: [],
        bind(...args) { statement.args = args; return statement; },
        async first() {
          if (/provider'\)='qwen'/.test(sql)) return { cost: qwenSpent };
          if (/FROM ai_provider_settings/.test(sql)) return { gemini_enabled: 1, claude_enabled: 1, groq_enabled: 1 };
          if (/FROM ai_provider_alerts/.test(sql)) return null;
          if (/COUNT\(\*\) AS calls/.test(sql)) return { calls: 0 };
          return { cost: 0 };
        },
        async all() { return { results: [] }; },
        async run() {
          if (/INSERT INTO audit_logs/.test(sql)) {
            const action = (sql.match(/NULL, \?, \?, \?, \?/) ? statement.args[1] : null);
            audits.push({ action, details: JSON.parse(statement.args[statement.args.length - 1]) });
          }
          return { meta: { changes: 1 } };
        }
      };
      return statement;
    }
  };
}
const workersAi = (calls) => ({ run: async (model) => { calls.push(model); return { response: JSON.stringify({ title: "نمونه" }) }; } });

async function withFetch(handler, body) {
  const original = globalThis.fetch;
  globalThis.fetch = handler;
  try { return await body(); } finally { globalThis.fetch = original; }
}

test("بررسی تصویر حتی با انتخاب دستی Claude به مسیر پولی نمی‌رود", async () => {
  const aiCalls = [], fetched = [];
  const env = { FABLEAI_API_KEY: "test-key", AI: workersAi(aiCalls), DB: fakeDb() };
  const result = await withFetch(async (url) => { fetched.push(String(url)); throw new Error("no network in test"); }, () =>
    runVisionJson(env, "system", "user", { mime: "image/jpeg", data: "AAAA" }, { provider: "claude", manual: true }));
  assert.equal(result.provider, "cloudflare");
  assert.equal(fetched.length, 0, "هیچ درخواست شبکه‌ای به درگاه پولی ارسال نشود");
  assert.equal(aiCalls.length, 1);
});

test("بدون کلید علی‌بابا، Qwen وارد زنجیره نمی‌شود", async () => {
  const aiCalls = [], fetched = [];
  const env = { AI: workersAi(aiCalls), DB: fakeDb() };
  const result = await withFetch(async (url) => { fetched.push(String(url)); throw new Error("no network in test"); }, () =>
    runEditorialJson(env, "system", "user", { task: "writing" }));
  assert.equal(result.provider, "cloudflare");
  assert.equal(fetched.length, 0);
});

test("با کلید علی‌بابا، خبرنویسی به Qwen می‌رود و هزینه با نرخ جدا ثبت می‌شود", async () => {
  const aiCalls = [], fetched = [], db = fakeDb();
  const env = withAiContext({ DASHSCOPE_API_KEY: "test-key", AI: workersAi(aiCalls), DB: db },
    { radar_item_id: "radar-1", article_id: "article-1", operation: "news_draft" });
  const result = await withFetch(async (url, init) => {
    fetched.push({ url: String(url), body: JSON.parse(init.body) });
    return new Response(JSON.stringify({ model: "qwen-plus", choices: [{ message: { content: "{\"title\":\"خبر\"}" }, finish_reason: "stop" }],
      usage: { prompt_tokens: 10000, completion_tokens: 2000 } }), { status: 200, headers: { "content-type": "application/json" } });
  }, () => runEditorialJson(env, "system", "user", { task: "writing", context: { reason: "first_draft", attempt: 1 } }));
  assert.equal(result.provider, "qwen");
  assert.equal(aiCalls.length, 0);
  assert.equal(fetched.length, 1);
  assert.equal(fetched[0].url, QWEN_DEFAULT_BASE_URL + "/chat/completions");
  assert.equal(fetched[0].body.model, "qwen-plus");
  assert.equal(fetched[0].body.enable_thinking, false);
  const recorded = db.audits.find((row) => row.details.provider === "qwen" && row.details.input_tokens === 10000);
  assert.ok(recorded, "مصرف Qwen باید ثبت شود");
  // ۱۰۰۰۰ توکن ورودی با ۰٫۴۰ و ۲۰۰۰ توکن خروجی با ۱٫۲۰ دلار در میلیون = ۰٫۰۰۶۴ دلار
  assert.ok(Math.abs(recorded.details.estimated_cost_usd - 0.0064) < 1e-9);
  assert.equal(recorded.details.radar_item_id, "radar-1");
  assert.equal(recorded.details.article_id, "article-1");
  assert.equal(recorded.details.operation, "news_draft");
  assert.equal(recorded.details.reason, "first_draft");
  assert.equal(recorded.details.attempt, 1);
  assert.ok(Number.isFinite(recorded.details.duration_ms));
});

test("با رسیدن به سقف روزانه Qwen، این مسیر کنار می‌رود و مسیر رایگان کار می‌کند", async () => {
  const aiCalls = [], fetched = [];
  const env = { DASHSCOPE_API_KEY: "test-key", QWEN_DAILY_CAP_USD: "1", AI: workersAi(aiCalls), DB: fakeDb({ qwenSpent: 1.2 }) };
  const result = await withFetch(async (url) => { fetched.push(String(url)); throw new Error("no network in test"); }, () =>
    runEditorialJson(env, "system", "user", { task: "writing" }));
  assert.equal(result.provider, "cloudflare");
  assert.equal(fetched.length, 0, "پس از سقف روزانه هیچ درخواستی به Qwen نرود");
});

test("رادار و ترجمه هرگز به Qwen پولی نمی‌روند", async () => {
  for (const task of ["radar", "translation"]) {
    const aiCalls = [], fetched = [];
    const env = { DASHSCOPE_API_KEY: "test-key", AI: workersAi(aiCalls), DB: fakeDb() };
    const result = await withFetch(async (url) => { fetched.push(String(url)); throw new Error("no network in test"); }, () =>
      runEditorialJson(env, "system", "user", { task }));
    assert.equal(result.provider, "cloudflare", task);
    assert.equal(fetched.length, 0, task);
  }
});

test("نرخ و سقف Qwen از متغیرها قابل تنظیم است و پیش‌فرض محافظه‌کارانه دارد", () => {
  assert.deepEqual(qwenRates({}, "qwen3.8-flash"), { input: 0.15, output: 0.47 });
  assert.deepEqual(qwenRates({ QWEN_PRICE_INPUT_PER_M: "0.5", QWEN_PRICE_OUTPUT_PER_M: "2" }, "qwen-plus"), { input: 0.5, output: 2 });
  assert.equal(qwenDailyCapUsd({}), 1);
  assert.equal(qwenDailyCapUsd({ QWEN_DAILY_CAP_USD: "3" }), 3);
});

test("ترمز تولید: سه شکست «همه مسیرها ناموفق» بدون موفقیت، چرخه خودکار را نگه می‌دارد", () => {
  const down = { action: "ai_draft_failed", details_json: JSON.stringify({ error: "همه مسیرهای هوش مصنوعی ناموفق بودند. fableai: FableAI پاسخ 403 داد" }) };
  const legal = { action: "ai_draft_failed", details_json: JSON.stringify({ error: "نگاه حقوقی فصل سوم در متن ساخته نشد" }) };
  const created = { action: "ai_draft_created", details_json: "{}" };
  assert.equal(AI_PATHS_DOWN_THRESHOLD, 3);
  assert.equal(aiPathsDownFromRows([down, down, down]), true);
  assert.equal(aiPathsDownFromRows([down, down]), false);
  // شکست کیفیت (نه خرابی مسیر) ترمز را فعال نمی‌کند.
  assert.equal(aiPathsDownFromRows([legal, legal, legal, down]), false);
  // تازه‌ترین ردیف اول است: اگر پس از شکست‌ها تدوینی موفق شده، مسیر سالم است.
  assert.equal(aiPathsDownFromRows([created, down, down, down]), false);
  assert.equal(aiPathsDownFromRows([{ action: "ai_draft_failed", details_json: "خراب" }, down, down, down]), true);
});

// ---- مسیرهای رایگان Mistral و OpenRouter ----
import { isKeyedRouteConfigError, OPENROUTER_DEFAULT_FREE_MODEL, openRouterFreeModel, openRouterConfigured, freeRouteDailyCallCap, MISTRAL_BASE_URL, OPENROUTER_BASE_URL } from "../src/ai-provider.js";

const okCompletion = (model) => new Response(JSON.stringify({ model, choices: [{ message: { content: "{\"title\":\"خبر\"}" }, finish_reason: "stop" }],
  usage: { prompt_tokens: 9000, completion_tokens: 800 } }), { status: 200, headers: { "content-type": "application/json" } });

test("با کلید Mistral، خبرنویسی پیش از هر مسیر پولی به Mistral رایگان می‌رود و هزینه‌ای ثبت نمی‌شود", async () => {
  const aiCalls = [], fetched = [], db = fakeDb();
  const env = { MISTRAL_API_KEY: "test-key", DASHSCOPE_API_KEY: "test-key", AI: workersAi(aiCalls), DB: db };
  const result = await withFetch(async (url, init) => { fetched.push({ url: String(url), body: JSON.parse(init.body) }); return okCompletion("mistral-large-latest"); },
    () => runEditorialJson(env, "system", "user", { task: "writing" }));
  assert.equal(result.provider, "mistral");
  assert.equal(fetched.length, 1);
  assert.equal(fetched[0].url, MISTRAL_BASE_URL + "/chat/completions");
  assert.equal(fetched[0].body.model, "mistral-large-latest");
  const recorded = db.audits.find((row) => row.details.provider === "mistral");
  assert.ok(recorded);
  assert.equal(recorded.details.estimated_cost_usd, null);
});

test("خطای Mistral تولید را نمی‌کشد و زنجیره به مسیر بعدی می‌رسد", async () => {
  const aiCalls = [], urls = [];
  const env = { MISTRAL_API_KEY: "test-key", AI: workersAi(aiCalls), DB: fakeDb() };
  const result = await withFetch(async (url) => { urls.push(String(url)); return new Response("server error", { status: 500 }); },
    () => runEditorialJson(env, "system", "user", { task: "writing" }));
  assert.equal(result.provider, "cloudflare");
  assert.equal(urls.length, 1, "مسیر رایگان در همان فراخوان دوباره تلاش نمی‌شود");
});

test("OpenRouter فقط با مدل «:free» فعال می‌شود و هرگز مدل پولی را صدا نمی‌زند", async () => {
  assert.equal(openRouterFreeModel({ OPENROUTER_MODEL: "vendor/model:free" }), "vendor/model:free");
  assert.equal(openRouterFreeModel({ OPENROUTER_MODEL: "vendor/model" }), "");
  assert.equal(openRouterConfigured({ OPENROUTER_API_KEY: "k", OPENROUTER_MODEL: "vendor/model" }), false);
  // بدون متغیر، مدل رایگان پیش‌فرض به کار می‌رود؛ مسیریاب رایگان هم پذیرفته است.
  assert.equal(openRouterFreeModel({}), OPENROUTER_DEFAULT_FREE_MODEL);
  assert.match(OPENROUTER_DEFAULT_FREE_MODEL, /:free$/);
  assert.equal(openRouterFreeModel({ OPENROUTER_MODEL: "openrouter/free" }), "openrouter/free");
  assert.equal(openRouterConfigured({ OPENROUTER_API_KEY: "k" }), true);
  assert.equal(openRouterConfigured({ OPENROUTER_MODEL: "vendor/model:free" }), false);
  const aiCalls = [], fetched = [];
  const paid = { OPENROUTER_API_KEY: "test-key", OPENROUTER_MODEL: "vendor/paid-model", AI: workersAi(aiCalls), DB: fakeDb() };
  const viaFallback = await withFetch(async (url) => { fetched.push(String(url)); throw new Error("no network in test"); },
    () => runEditorialJson(paid, "system", "user", { task: "writing" }));
  assert.equal(viaFallback.provider, "cloudflare");
  assert.equal(fetched.length, 0);
  const free = { OPENROUTER_API_KEY: "test-key", OPENROUTER_MODEL: "vendor/model:free", AI: workersAi([]), DB: fakeDb() };
  const bodies = [];
  const result = await withFetch(async (url, init) => { bodies.push({ url: String(url), body: JSON.parse(init.body) }); return okCompletion("vendor/model:free"); },
    () => runEditorialJson(free, "system", "user", { task: "default" }));
  assert.equal(result.provider, "openrouter");
  assert.equal(bodies[0].url, OPENROUTER_BASE_URL + "/chat/completions");
  assert.equal(bodies[0].body.model, "vendor/model:free");
  assert.equal(bodies[0].body.response_format, undefined);
});

test("سقف فراخوان روزانه مسیرهای رایگان زیر سهمیه می‌ماند و قابل تنظیم است", () => {
  assert.equal(freeRouteDailyCallCap({}, "mistral"), 400);
  assert.equal(freeRouteDailyCallCap({}, "openrouter"), 45);
  assert.equal(freeRouteDailyCallCap({ OPENROUTER_DAILY_CALL_CAP: "900" }, "openrouter"), 900);
});

test("خطای کلید یا مدل حذف‌شده مسیر کلیددار را خنک می‌کند، خطای موقت سرور نه", () => {
  assert.equal(isKeyedRouteConfigError("openrouter", new Error("OpenRouter پاسخ 404 داد: model not found")), true);
  assert.equal(isKeyedRouteConfigError("mistral", new Error("Mistral پاسخ 401 داد: unauthorized")), true);
  assert.equal(isKeyedRouteConfigError("qwen", new Error("Qwen پاسخ 402 داد: arrears")), true);
  assert.equal(isKeyedRouteConfigError("mistral", new Error("Mistral پاسخ 500 داد: server error")), false);
  assert.equal(isKeyedRouteConfigError("gemini", new Error("Gemini پاسخ 404 داد")), false);
});
