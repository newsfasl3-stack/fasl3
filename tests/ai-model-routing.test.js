import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { geminiJson, writingModel, analysisModel } from "../src/drafts.js";

// مدل‌ها و اولویت موتور مستقیماً از تنظیم واقعی Worker خوانده می‌شوند.
const vars = Object.fromEntries([...fs.readFileSync("wrangler.toml", "utf8").matchAll(/^(\w+) = "([^"]*)"/gm)].map((m) => [m[1], m[2]]));

test("FableAI routing: radar uses Haiku, news uses Sonnet, analytical reports use Opus", async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), model: JSON.parse(init.body).model });
    return Response.json({ content: [{ type: "text", text: "{}" }] });
  };
  // هر دو کلید موجودند؛ AI_PROVIDER=fableai باید اولویت را واقعاً تعیین کند.
  const env = { ...vars, FABLEAI_API_KEY: "test", GEMINI_API_KEY: "test" };
  await geminiJson(env, "s", "u");
  await geminiJson(env, "s", "u", { model: writingModel(env) });
  await geminiJson(env, "s", "u", { model: analysisModel(env) });
  assert.deepEqual(sent.map((x) => x.model), [
    "claude-haiku-5-5",
    "claude-sonnet-5-6",
    "claude-opus-5-6"
  ]);
  assert.ok(sent.every((x) => x.url === "https://api.fableaiapi.com/v1/messages"));
});


test("FableAI falls back to configured Cloudflare before Gemini", async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url).includes("fableaiapi.com") ? "fableai" : "gemini");
    return new Response("upstream unavailable", { status: 503 });
  };
  const env = {
    ...vars,
    FABLEAI_API_KEY: "test",
    GEMINI_API_KEY: "test",
    AI: { run: async () => { calls.push("cloudflare"); return { response: "{}" }; } }
  };
  const result = await geminiJson(env, "s", "u");
  assert.equal(result.provider, "cloudflare");
  assert.deepEqual(calls, ["fableai", "cloudflare"]);
});
