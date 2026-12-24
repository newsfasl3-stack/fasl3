import test from "node:test";
import assert from "node:assert/strict";
import { runEditorialJson } from "../src/ai-provider.js";

test("uses Cloudflare Workers AI as the primary provider", async () => {
  let calledModel = "";
  const result = await runEditorialJson({
    AI_PROVIDER: "cloudflare",
    AI_TEXT_MODEL: "@cf/zai-org/glm-4.7-flash",
    AI: {
      async run(model, input) {
        calledModel = model;
        assert.equal(input.messages[0].role, "system");
        return { response: '{"status":"OK"}' };
      }
    }
  }, "system", "user");
  assert.equal(calledModel, "@cf/zai-org/glm-4.7-flash");
  assert.equal(result.provider, "cloudflare");
  assert.deepEqual(result.value, { status: "OK" });
});

test("falls back to Gemini when Cloudflare fails", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: '{"status":"GEMINI"}' }] } }]
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const result = await runEditorialJson({
      AI_PROVIDER: "cloudflare",
      AI_FALLBACK_PROVIDER: "gemini",
      GEMINI_API_KEY: "test-only",
      GEMINI_MODEL: "gemini-test",
      AI: { async run() { throw new Error("simulated Cloudflare outage"); } }
    }, "system", "user");
    assert.equal(result.provider, "gemini");
    assert.deepEqual(result.value, { status: "GEMINI" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("supports Gemini-only routing when explicitly selected", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    candidates: [{ content: { parts: [{ text: '{"status":"OK"}' }] } }]
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    const result = await runEditorialJson({
      AI_PROVIDER: "gemini",
      GEMINI_API_KEY: "test-only",
      GEMINI_MODEL: "gemini-test"
    }, "system", "user");
    assert.equal(result.provider, "gemini");
    assert.deepEqual(result.value, { status: "OK" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
