import test from "node:test";
import assert from "node:assert/strict";
import { runEditorialJson, runVisionJson, GEMINI_QUOTA_COOLDOWN_MS } from "../src/ai-provider.js";

test("manual Claude selection routes to FableAI Haiku using Anthropic messages API", async () => {
  const originalFetch = globalThis.fetch; let request;
  globalThis.fetch = async (url, init) => {
    request = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ model: "claude-haiku-5-5", content: [{ type: "text", text: '{"status":"OK"}' }], stop_reason: "end_turn" }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const result = await runEditorialJson({ FABLEAI_API_KEY: "test-only", FABLEAI_DEFAULT_MODEL: "claude-haiku-5-5" }, "system prompt", "user prompt", { provider: "claude", manual: true });
    assert.equal(request.url, "https://api.fableaiapi.com/v1/messages");
    assert.equal(request.init.headers["x-api-key"], "test-only");
    assert.equal(request.body.model, "claude-haiku-5-5");
    assert.equal(result.provider, "fableai");
    assert.deepEqual(result.value, { status: "OK" });
  } finally { globalThis.fetch = originalFetch; }
});

test("manual Claude writing uses Sonnet and analytical uses Opus", async () => {
  const originalFetch = globalThis.fetch, models = [];
  globalThis.fetch = async (_url, init) => {
    models.push(JSON.parse(init.body).model);
    return new Response(JSON.stringify({ content: [{ type: "text", text: '{"status":"OK"}' }] }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const env = { AI_PROVIDER: "fableai", FABLEAI_API_KEY: "test-only", FABLEAI_DEFAULT_MODEL: "claude-haiku-5-5", FABLEAI_WRITING_MODEL: "claude-sonnet-5-6", FABLEAI_ANALYSIS_MODEL: "claude-opus-5-6" };
    await runEditorialJson(env, "system", "user", { task: "writing", provider: "claude", manual: true });
    await runEditorialJson(env, "system", "user", { task: "analysis", provider: "claude", manual: true });
    assert.deepEqual(models, ["claude-sonnet-5-6", "claude-opus-5-6"]);
  } finally { globalThis.fetch = originalFetch; }
});

test("automatic chain falls back to Cloudflare and never calls Claude", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("upstream unavailable", { status: 503 });
  try {
    const result = await runEditorialJson({ AI_PROVIDER: "fableai", AI_FALLBACK_PROVIDER: "cloudflare", FABLEAI_API_KEY: "test-only", AI_WRITING_MODEL: "@cf/zai-org/glm-4.7-flash", AI: { async run() { return { response: '{"status":"CF"}' }; } } }, "system", "user", { task: "writing" });
    assert.equal(result.provider, "cloudflare");
    assert.deepEqual(result.value, { status: "CF" });
  } finally { globalThis.fetch = originalFetch; }
});

test("default task tries Gemini, then Groq, then Cloudflare; never Claude", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response("unavailable", { status: 503 }); };
  try {
    await assert.rejects(runEditorialJson({ FABLEAI_API_KEY: "test-only", GEMINI_API_KEY: "test-only", GROQ_API_KEY: "test-only", AI: { async run() { throw new Error("simulated Cloudflare outage"); } } }, "system", "user"));
    assert.ok(urls[0].includes("generativelanguage.googleapis.com"));
    assert.ok(urls.some((url) => url.includes("api.groq.com")));
    assert.ok(!urls.some((url) => url.includes("fableaiapi.com")));
  } finally { globalThis.fetch = originalFetch; }
});

test("Cloudflare fallback disables GLM internal thinking so writing finishes in time", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("spend limit", { status: 403 });
  let seen;
  try {
    const result = await runEditorialJson({ FABLEAI_API_KEY: "test-only", AI_WRITING_MODEL: "@cf/zai-org/glm-4.7-flash", AI: { async run(model, opts) { seen = { model, opts }; return { choices: [{ message: { content: '{"status":"CF"}' } }] }; } } }, "system", "user", { task: "writing" });
    assert.equal(result.provider, "cloudflare");
    assert.deepEqual(seen.opts.chat_template_kwargs, { enable_thinking: false });
    assert.deepEqual(seen.opts.response_format, { type: "json_object" });
  } finally { globalThis.fetch = originalFetch; }
});

test("Gemini default model is 3.6 Flash and quota 429 is not retried", async () => {
  const originalFetch = globalThis.fetch; const urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response("quota exceeded", { status: 429 }); };
  try {
    const result = await runEditorialJson({ GEMINI_API_KEY: "test-only", AI: { async run() { return { response: '{"status":"CF"}' }; } } }, "system", "user");
    assert.equal(result.provider, "cloudflare");
    const geminiCalls = urls.filter((url) => url.includes("generativelanguage.googleapis.com"));
    assert.equal(geminiCalls.length, 1);
    assert.ok(geminiCalls[0].includes("gemini-3.6-flash"));
  } finally { globalThis.fetch = originalFetch; }
});

test("Gemini quota cooldown skips Gemini and uses fallback", async () => {
  const originalFetch = globalThis.fetch; const urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response("unavailable", { status: 503 }); };
  const DB = { prepare(sql) { return { bind() { return this; }, async first() {
    if (sql.includes("ai_provider_settings")) return { gemini_enabled: 1, claude_enabled: 1 };
    if (sql.includes("ai_provider_alerts")) return { last_seen_at: new Date().toISOString() };
    return null;
  }, async run() { return {}; } }; } };
  try {
    const result = await runEditorialJson({ DB, GEMINI_API_KEY: "test-only", AI: { async run() { return { response: '{"status":"CF"}' }; } } }, "system", "user");
    assert.equal(result.provider, "cloudflare");
    assert.equal(urls.filter((url) => url.includes("generativelanguage.googleapis.com")).length, 0);
  } finally { globalThis.fetch = originalFetch; }
});


test("vision verification falls back to Workers AI Qwen after Gemini and Groq rate limits", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response("rate limit", { status: 429 });
  };
  let seen;
  try {
    const result = await runVisionJson({
      GEMINI_API_KEY: "test-only",
      GROQ_API_KEY: "test-only",
      AI: { async run(model, options) {
        seen = { model, options };
        return { response: '{"ok":true,"description_fa":"تصویر مرتبط"}' };
      } }
    }, "فقط JSON", "این تصویر را بررسی کن", { mime: "image/jpeg", data: "/9j/test-base64" });
    assert.equal(result.provider, "cloudflare");
    assert.equal(result.model, "cloudflare:@cf/qwen/qwen3.8-27b");
    assert.deepEqual(result.value, { ok: true, description_fa: "تصویر مرتبط" });
    assert.equal(seen.model, "@cf/qwen/qwen3.8-27b");
    assert.equal(seen.options.image, "/9j/test-base64");
    assert.equal(urls.filter((url) => url.includes("generativelanguage.googleapis.com")).length, 1);
    assert.equal(urls.filter((url) => url.includes("api.groq.com")).length, 1);
  } finally { globalThis.fetch = originalFetch; }
});


test("Cloudflare retries once when first response is not valid JSON", async () => {
  let calls = 0;
  const result = await runEditorialJson({
    AI: { async run() {
      calls++;
      return { response: calls === 1 ? "پاسخ متنی نامعتبر" : '{"status":"RECOVERED"}' };
    } }
  }, "فقط JSON", "یک پیش‌نویس آزمایشی تولید کن");
  assert.equal(calls, 2);
  assert.equal(result.provider, "cloudflare");
  assert.deepEqual(result.value, { status: "RECOVERED" });
});


test("Cloudflare uses Qwen only after both GLM JSON attempts fail", async () => {
  const calls = [];
  const result = await runEditorialJson({
    AI: { async run(model, options) {
      calls.push({ model, options });
      if (model === "@cf/qwen/qwen3.8-27b") return { response: '{"status":"QWEN_RECOVERED"}' };
      return { response: "پاسخ متنی نامعتبر" };
    } }
  }, "فقط JSON", "درخواست آزمایشی");
  assert.deepEqual(calls.map(x => x.model), [
    "@cf/zai-org/glm-4.7-flash",
    "@cf/zai-org/glm-4.7-flash",
    "@cf/qwen/qwen3.8-27b"
  ]);
  assert.equal(result.provider, "cloudflare");
  assert.equal(result.model, "cloudflare:@cf/qwen/qwen3.8-27b");
  assert.deepEqual(result.value, { status: "QWEN_RECOVERED" });
});

test("Cloudflare writing fallback explicitly preserves the Persian minimum length", async () => {
  let systemPrompt = "";
  await runEditorialJson({
    AI: { async run(_model, input) {
      systemPrompt = input.messages[0].content;
      return { response: '{"status":"ok"}' };
    } }
  }, "editorial system", "news input", { task: "writing" });
  assert.match(systemPrompt, /حدود ۳۰۰ تا ۳۳۰ واژه فارسی/);
  assert.match(systemPrompt, /هرگز کمتر از ۲۵۰ واژه/);
});

test("Workers AI vision retries once when its first JSON response is malformed", async () => {
  let calls = 0, seen = [];
  const result = await runVisionJson({
    AI: { async run(model, options) {
      calls++;
      seen.push({ model, image: options.image, max_tokens: options.max_tokens });
      return { response: calls === 1 ? "پاسخ متنی نامعتبر" : '{"relevant":true,"recognizable_at_glance":true}' };
    } }
  }, "فقط JSON", "این تصویر را بررسی کن", { mime: "image/jpeg", data: "/9j/test-base64" });
  assert.equal(calls, 2);
  assert.equal(result.provider, "cloudflare");
  assert.equal(seen[0].model, "@cf/qwen/qwen3.8-27b");
  assert.equal(seen[0].max_tokens, 700);
  assert.equal(seen[1].image, "/9j/test-base64");
  assert.equal(seen[1].max_tokens, 875);
  assert.deepEqual(result.value, { relevant: true, recognizable_at_glance: true });
});


test("Gemini daily quota cooldown lasts a day while minute limits stay separate", () => {
  assert.equal(GEMINI_QUOTA_COOLDOWN_MS, 24 * 60 * 60 * 1000);
});

test("radar uses its configured Gemini model and bypasses Groq OTPM", async () => {
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    return new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: '{"items":[]}' }] } }],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 }
    }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const DB = { prepare(sql) { return {
    bind() { return this; },
    async first() {
      if (sql.includes("ai_provider_settings")) return { gemini_enabled: 1, groq_enabled: 1, claude_enabled: 1 };
      return null;
    },
    async run() { return { meta: { changes: 1 } }; }
  }; } };
  try {
    const result = await runEditorialJson({
      DB, GEMINI_API_KEY: "test-only", GEMINI_RADAR_MODEL: "gemini-radar-test",
      GROQ_API_KEY: "test-only", AI: { async run() { throw new Error("Cloudflare should not be used"); } }
    }, "system", "user", { task: "radar" });
    assert.equal(result.provider, "gemini");
    assert.ok(urls[0].includes("/models/gemini-radar-test:generateContent"));
    assert.equal(urls.some((url) => url.includes("api.groq.com")), false);
  } finally { globalThis.fetch = originalFetch; }
});

test("Cloudflare writing fallback does not force legal analysis onto every news item", async () => {
  let systemPrompt = "";
  const result = await runEditorialJson({
    AI: { async run(_model, input) {
      systemPrompt = input.messages[0].content;
      return { response: '{"status":"ok"}' };
    } }
  }, "editorial system", "short informational item", { task: "writing" });
  assert.equal(result.provider, "cloudflare");
  assert.match(systemPrompt, /اگر خبر صرفاً اطلاع‌رسانی است، تحلیل حقوقی یا استناد قانونی اضافه نکنید/);
  assert.doesNotMatch(systemPrompt, /متن پزشکی\/سازمانی\/خدماتیِ بدون این هسته رد می‌شود/);
});


test("Gemini daily call budget routes to fallback before the provider quota is exhausted", async () => {
  let geminiFetch = false;
  let cloudflareUsed = false;
  const DB = { prepare(sql) { return {
    bind() { return this; },
    async first() {
      if (sql.includes("COUNT(*) AS calls")) return { calls: 5 };
      if (sql.includes("ai_provider_settings")) return { gemini_enabled: 1, groq_enabled: 1, claude_enabled: 1 };
      return null;
    },
    async run() { return { meta: { changes: 1 } }; }
  }; } };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { geminiFetch = true; throw new Error("Gemini must be skipped at daily cap"); };
  try {
    const result = await runEditorialJson({
      DB, GEMINI_API_KEY: "test-only", GROQ_API_KEY: "test-only",
      AI: { async run() { cloudflareUsed = true; return { response: '{"items":[]}' }; } }
    }, "system", "user", { task: "radar" });
    assert.equal(result.provider, "cloudflare");
    assert.equal(geminiFetch, false);
    assert.equal(cloudflareUsed, true);
  } finally { globalThis.fetch = originalFetch; }
});


test("radar translation prefers Workers AI before consuming Gemini quota", async () => {
  let cloudflareUsed = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error("Gemini should not be the first translation provider"); };
  const DB = { prepare(sql) { return {
    bind() { return this; },
    async first() {
      if (sql.includes("ai_provider_settings")) return { gemini_enabled: 1, groq_enabled: 1, claude_enabled: 1 };
      return null;
    },
    async run() { return { meta: { changes: 1 } }; }
  }; } };
  try {
    const result = await runEditorialJson({
      DB, GEMINI_API_KEY: "test-only", GROQ_API_KEY: "test-only",
      AI: { async run() { cloudflareUsed = true; return { response: '{"items":[]}' }; } }
    }, "system", "user", { task: "translation" });
    assert.equal(result.provider, "cloudflare");
    assert.equal(cloudflareUsed, true);
  } finally { globalThis.fetch = originalFetch; }
});
