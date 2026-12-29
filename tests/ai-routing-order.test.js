import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { runEditorialJson, runVisionJson } from "../src/ai-provider.js";

test("automatic order is Gemini 3.6, Grok, Workers AI and Claude is never called", async () => {
  const original = globalThis.fetch, urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response("quota", { status: 429 }); };
  try {
    const result = await runEditorialJson(
      { GEMINI_API_KEY: "t", XAI_API_KEY: "t", FABLEAI_API_KEY: "t", AI: { async run() { return { response: '{"ok":true}' }; } } },
      "s", "u", { task: "writing" });
    assert.equal(result.provider, "cloudflare");
    assert.ok(urls[0].includes("gemini-3.6-flash"));
    assert.ok(urls[1].includes("api.x.ai"));
    assert.ok(!urls.some((u) => u.includes("fableaiapi.com")));
  } finally { globalThis.fetch = original; }
});

test("Grok backup succeeds when Gemini quota is exhausted", async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => String(url).includes("api.x.ai")
    ? Response.json({ model: "grok-4-fast-non-reasoning", choices: [{ message: { content: '{"ok":true}' } }], usage: { prompt_tokens: 10, completion_tokens: 5 } })
    : new Response("quota", { status: 429 });
  try {
    const result = await runEditorialJson({ GEMINI_API_KEY: "t", XAI_API_KEY: "t", FABLEAI_API_KEY: "t" }, "s", "u", { task: "analysis" });
    assert.equal(result.provider, "grok");
  } finally { globalThis.fetch = original; }
});

test("Claude requires explicit manual flag; provider alone is ignored", async () => {
  const original = globalThis.fetch, urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return Response.json({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }); };
  try {
    const result = await runEditorialJson({ GEMINI_API_KEY: "t", FABLEAI_API_KEY: "t" }, "s", "u", { provider: "claude" });
    assert.equal(result.provider, "gemini");
    assert.ok(!urls.some((u) => u.includes("fableaiapi.com")));
  } finally { globalThis.fetch = original; }
});

test("vision automatic order is Gemini then Grok, never Claude", async () => {
  const original = globalThis.fetch, urls = [];
  globalThis.fetch = async (url) => { urls.push(String(url)); return new Response("quota", { status: 429 }); };
  try {
    await assert.rejects(runVisionJson(
      { GEMINI_API_KEY: "t", XAI_API_KEY: "t", FABLEAI_API_KEY: "t" }, "s", "u", { mime: "image/jpeg", data: "AAAA" }));
    assert.ok(urls[0].includes("gemini-3.6-flash"));
    assert.ok(urls.some((u) => u.includes("api.x.ai")));
    assert.ok(!urls.some((u) => u.includes("fableaiapi.com")));
  } finally { globalThis.fetch = original; }
});

test("panel exposes routing order and manual Claude checkbox", () => {
  const panel = fs.readFileSync("src/panel.js", "utf8");
  assert.ok(panel.includes("مسیر خودکار: Gemini 3.6"));
  assert.ok(panel.includes("Claude پولی فقط انتخابی دستی"));
  assert.ok(panel.includes("regenerate-claude-manual"));
  const drafts = fs.readFileSync("src/drafts.js", "utf8");
  assert.ok(drafts.includes('body.ai_provider === "claude"'));
  assert.ok(drafts.includes('"admin", "media_manager"'));
});
