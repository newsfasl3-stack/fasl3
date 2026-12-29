import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { geminiJson, writingModel, analysisModel } from "../src/drafts.js";

// مدل‌ها مستقیماً از wrangler.toml خوانده می‌شوند تا همان تنظیم واقعی آزموده شود.
const vars = Object.fromEntries([...fs.readFileSync("wrangler.toml", "utf8").matchAll(/^(\w+) = "([^"]*)"/gm)].map((m) => [m[1], m[2]]));

test("automatic routing uses Gemini 3.6; manual Claude flag uses Sonnet/Opus", async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), model: JSON.parse(init.body).model || null });
    return Response.json({ content: [{ type: "text", text: "{}" }], candidates: [{ content: { parts: [{ text: "{}" }] } }] });
  };
  const env = { ...vars, FABLEAI_API_KEY: "test", GEMINI_API_KEY: "test" };
  await geminiJson(env, "s", "u");
  await geminiJson(env, "s", "u", { model: writingModel(env) });
  const manual = Object.assign(Object.create(env), { __manualClaude: true });
  await geminiJson(manual, "s", "u", { model: writingModel(env) });
  await geminiJson(manual, "s", "u", { model: analysisModel(env) });
  assert.ok(sent[0].url.includes("gemini-3.6-flash"));
  assert.ok(sent[1].url.includes("gemini-3.6-flash"), "automatic writing never calls Claude");
  assert.deepEqual(sent.slice(2).map((x) => x.model), ["claude-sonnet-5-6", "claude-opus-5-6"]);
  assert.ok(sent.slice(2).every((x) => x.url.startsWith("https://api.fableaiapi.com/")));
});
