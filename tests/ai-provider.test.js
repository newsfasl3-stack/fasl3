import test from "node:test";
import assert from "node:assert/strict";
import { runEditorialJson } from "../src/ai-provider.js";

test("routes routine tasks to FableAI Haiku using Anthropic messages API", async () => {
  const originalFetch = globalThis.fetch; let request;
  globalThis.fetch = async (url, init) => {
    request = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ model: "claude-haiku-5-5", content: [{ type: "text", text: '{"status":"OK"}' }], stop_reason: "end_turn" }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const result = await runEditorialJson({ AI_PROVIDER: "fableai", FABLEAI_API_KEY: "test-only", FABLEAI_DEFAULT_MODEL: "claude-haiku-5-5" }, "system prompt", "user prompt");
    assert.equal(request.url, "https://api.fableaiapi.com/v1/messages");
    assert.equal(request.init.headers["x-api-key"], "test-only");
    assert.equal(request.body.model, "claude-haiku-5-5");
    assert.equal(result.provider, "fableai");
    assert.deepEqual(result.value, { status: "OK" });
  } finally { globalThis.fetch = originalFetch; }
});

test("routes writing tasks to Sonnet and analytical tasks to Opus", async () => {
  const originalFetch = globalThis.fetch, models = [];
  globalThis.fetch = async (_url, init) => {
    models.push(JSON.parse(init.body).model);
    return new Response(JSON.stringify({ content: [{ type: "text", text: '{"status":"OK"}' }] }), { status: 200, headers: { "content-type": "application/json" } });
  };
  try {
    const env = { AI_PROVIDER: "fableai", FABLEAI_API_KEY: "test-only", FABLEAI_DEFAULT_MODEL: "claude-haiku-5-5", FABLEAI_WRITING_MODEL: "claude-sonnet-5-6", FABLEAI_ANALYSIS_MODEL: "claude-opus-5-6" };
    await runEditorialJson(env, "system", "user", { task: "writing" });
    await runEditorialJson(env, "system", "user", { task: "analysis" });
    assert.deepEqual(models, ["claude-sonnet-5-6", "claude-opus-5-6"]);
  } finally { globalThis.fetch = originalFetch; }
});

test("falls back to Cloudflare when FableAI fails", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response("upstream unavailable", { status: 503 });
  try {
    const result = await runEditorialJson({ AI_PROVIDER: "fableai", AI_FALLBACK_PROVIDER: "cloudflare", FABLEAI_API_KEY: "test-only", AI_WRITING_MODEL: "@cf/zai-org/glm-4.7-flash", AI: { async run() { return { response: '{"status":"CF"}' }; } } }, "system", "user", { task: "writing" });
    assert.equal(result.provider, "cloudflare");
    assert.deepEqual(result.value, { status: "CF" });
  } finally { globalThis.fetch = originalFetch; }
});

test("falls back to Gemini if FableAI and Cloudflare both fail", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => String(url).includes("fableaiapi.com") ? new Response("unavailable", { status: 503 }) : new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"status":"GEMINI"}' }] } }] }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const result = await runEditorialJson({ AI_PROVIDER: "fableai", AI_FALLBACK_PROVIDER: "cloudflare", FABLEAI_API_KEY: "test-only", GEMINI_API_KEY: "test-only", GEMINI_MODEL: "gemini-test", AI: { async run() { throw new Error("simulated Cloudflare outage"); } } }, "system", "user");
    assert.equal(result.provider, "gemini");
    assert.deepEqual(result.value, { status: "GEMINI" });
  } finally { globalThis.fetch = originalFetch; }
});
