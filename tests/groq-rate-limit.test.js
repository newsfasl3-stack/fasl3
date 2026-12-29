import test from "node:test";
import assert from "node:assert/strict";
import { groqMaxOutputTokens, runEditorialJson } from "../src/ai-provider.js";
import { isPerMinuteRateLimit } from "../src/ai-alerts.js";

const OTPM = "Groq پاسخ 429 داد: Rate limit reached for model `qwen/qwen3.8-27b` on output tokens per minute (OTPM): Limit 1000, Used 997, Requested 246. Please try again in 14.58s.";

test("per-minute OTPM is distinguished from daily quota", () => {
  assert.equal(isPerMinuteRateLimit(new Error(OTPM)), true);
  assert.equal(isPerMinuteRateLimit(new Error("429 quota tokens per day TPD exceeded")), false);
  assert.equal(isPerMinuteRateLimit(new Error("RESOURCE_EXHAUSTED quota")), false);
});

test("Groq output caps stay under the 1000 OTPM ceiling per route", () => {
  assert.equal(groqMaxOutputTokens("default", 3000), 700);
  assert.equal(groqMaxOutputTokens("writing", 4000), 900);
  assert.equal(groqMaxOutputTokens("vision", 500), 400);
  assert.equal(groqMaxOutputTokens("default", 500), 500);
});

test("Groq call sends capped max_tokens and reasoning_effort none for qwen", async () => {
  const original = globalThis.fetch; let body = null;
  globalThis.fetch = async (url, init) => {
    if (String(url).includes("api.groq.com")) {
      body = JSON.parse(init.body);
      return Response.json({ model: "qwen/qwen3.8-27b", choices: [{ message: { content: '{"ok":true}' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } });
    }
    return new Response("quota", { status: 429 });
  };
  try {
    const result = await runEditorialJson({ GEMINI_API_KEY: "t", GROQ_API_KEY: "t" }, "s", "u", { task: "writing", maxOutputTokens: 4000 });
    assert.equal(result.provider, "groq");
    assert.equal(body.max_tokens, 900);
    assert.equal(body.reasoning_effort, "none");
  } finally { globalThis.fetch = original; }
});

test("analysis never routes to Groq", async () => {
  const original = globalThis.fetch, urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response("quota", { status: 429 }); };
  try {
    const result = await runEditorialJson(
      { GEMINI_API_KEY: "t", GROQ_API_KEY: "t", AI: { async run() { return { response: '{"ok":true}' }; } } },
      "s", "u", { task: "analysis" });
    assert.equal(result.provider, "cloudflare");
    assert.ok(!urls.some((u) => u.includes("api.groq.com")));
  } finally { globalThis.fetch = original; }
});
