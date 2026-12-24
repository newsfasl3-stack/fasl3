import test from "node:test";
import assert from "node:assert/strict";
import { runEditorialJson } from "../src/ai-provider.js";

function usageDb() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      assert.match(sql, /INSERT INTO audit_logs/);
      return { bind(...args) { return { async run() { rows.push(args); return { success: true }; } }; } };
    }
  };
}

test("records FableAI model, task, tokens and estimated token cost", async () => {
  const originalFetch = globalThis.fetch, DB = usageDb();
  globalThis.fetch = async () => new Response(JSON.stringify({
    model: "claude-haiku-5-5",
    content: [{ type: "text", text: '{"ok":true}' }],
    usage: { input_tokens: 1000, output_tokens: 2000, cache_creation_input_tokens: 100, cache_read_input_tokens: 50 }
  }), { status: 200, headers: { "content-type": "application/json" } });
  try {
    await runEditorialJson({ DB, AI_PROVIDER: "fableai", FABLEAI_API_KEY: "test-only" }, "system", "user", { task: "default" });
    assert.equal(DB.rows.length, 1);
    const details = JSON.parse(DB.rows[0][5]);
    assert.equal(DB.rows[0][1], "ai_usage_recorded");
    assert.equal(DB.rows[0][2], "ai_request");
    assert.equal(details.provider, "fableai");
    assert.equal(details.model, "claude-haiku-5-5");
    assert.equal(details.task, "default");
    assert.equal(details.input_tokens, 1000);
    assert.equal(details.output_tokens, 2000);
    assert.equal(details.total_tokens, 3150);
    assert.equal(details.fallback_used, false);
    assert.ok(Math.abs(details.estimated_cost_usd - 0.0419895) < 1e-10);
  } finally { globalThis.fetch = originalFetch; }
});

test("records successful fallback without inventing token counts or cost", async () => {
  const originalFetch = globalThis.fetch, DB = usageDb();
  globalThis.fetch = async () => new Response("upstream unavailable", { status: 503 });
  try {
    await runEditorialJson({
      DB, AI_PROVIDER: "fableai", AI_FALLBACK_PROVIDER: "cloudflare", FABLEAI_API_KEY: "test-only",
      AI: { async run() { return { response: '{"ok":true}' }; } }
    }, "system", "user", { task: "writing" });
    assert.equal(DB.rows.length, 1);
    const details = JSON.parse(DB.rows[0][5]);
    assert.equal(details.provider, "cloudflare");
    assert.equal(details.fallback_used, true);
    assert.equal(details.input_tokens, null);
    assert.equal(details.output_tokens, null);
    assert.equal(details.estimated_cost_usd, null);
  } finally { globalThis.fetch = originalFetch; }
});
