import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { geminiJson, writingModel, analysisModel } from "../src/drafts.js";

// مدل‌ها مستقیماً از wrangler.toml خوانده می‌شوند تا همان تنظیم واقعی آزموده شود.
const vars = Object.fromEntries([...fs.readFileSync("wrangler.toml", "utf8").matchAll(/^(\w+) = "([^"]*)"/gm)].map((m) => [m[1], m[2]]));

test("radar and news use Sonnet, legal analytical reports use Opus", async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), model: JSON.parse(init.body).model });
    return Response.json({ content: [{ type: "text", text: "{}" }] });
  };
  const env = { ...vars, FABLEAI_API_KEY: "test" };
  await geminiJson(env, "s", "u");
  await geminiJson(env, "s", "u", { model: writingModel(env) });
  await geminiJson(env, "s", "u", { model: analysisModel(env) });
  assert.deepEqual(sent.map((x) => x.model), ["claude-sonnet-5-6", "claude-sonnet-5-6", "claude-opus-5-6"]);
  assert.ok(sent.every((x) => x.url.startsWith("https://api.fableaiapi.com/")));
});
