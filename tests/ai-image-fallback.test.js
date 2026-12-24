import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  attachRelevantImageWithResult,
  buildAiImagePrompt,
  AI_IMAGE_MODEL
} from "../src/images.js";

const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");

function jpegBase64() {
  const bytes = new Uint8Array(6000);
  bytes.set([0xff, 0xd8, 0xff]);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fakeDb({ aiToday = 0, aiMine = 0 } = {}) {
  const batches = [];
  const runs = [];
  const stmt = (sql) => ({
    bind: (...args) => ({
      sql, args,
      all: async () => ({ results: [] }),
      first: async () => (sql.includes("article_image_ai_generated")
        ? { n: aiToday, mine: aiMine }
        : { n: 1 }),
      run: async () => { runs.push({ sql, args }); return { meta: { changes: 1 } }; }
    }),
    all: async () => ({ results: [] }),
    first: async () => ({ n: 1 }),
    run: async () => ({})
  });
  return {
    batches, runs,
    prepare: (sql) => stmt(sql),
    batch: async (list) => { batches.push(list); return list.map(() => ({})); }
  };
}

test("AI prompt carries the news keyword phrase as the only readable text on a natural scene element", () => {
  const prompt = buildAiImagePrompt(
    { title: "استعلام الکترونیکی اساسنامه شرکت‌ها در سکوی کاتب راه‌اندازی شد", lead: "ثبت شرکت‌ها" },
    ["company registration office monitor"]
  );
  assert.match(prompt, /company registration office monitor/);
  assert.match(prompt, /no people/);
  assert.match(prompt, /«استعلام الکترونیکی اساسنامه شرکت‌ها»/);
  assert.match(prompt, /only readable text/);
  assert.match(prompt, /no other text/);
  assert.match(prompt, /no logos/);
  assert.match(prompt, /wide landscape/);
});

test("no relevant licensed image falls through to AI generation before generic", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ query: { pages: [] } }) });
  const db = fakeDb();
  const calls = [];
  const env = {
    DB: db,
    AI: { run: async (model, input) => { calls.push({ model, input }); return { image: jpegBase64() }; } }
  };
  const result = await attachRelevantImageWithResult(
    env,
    { id: "coin-1", title: "قیمت سکه چقدر شد؟", lead: "بازار طلا و سکه" },
    ["gold coins Tehran bazaar"],
    ""
  );
  assert.equal(result.ok, true);
  assert.equal(result.image.fallbackKind, "ai_generated");
  assert.match(result.image.imageUrl, /^https:\/\/faslesevom\.ir\/media\/articles\/coin-1\//);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].model, AI_IMAGE_MODEL);
  assert.ok(calls[0].input.multipart, "klein uses multipart input");
  const audit = db.batches.flat().find((s) => s.sql.includes("article_image_ai_generated"));
  assert.ok(audit, "internal audit records AI generation");
  const update = db.runs.find((s) => s.sql.startsWith("UPDATE articles SET image_url"));
  assert.ok(update);
  assert.ok(!update.args.some((a) => String(a).includes("تصویر مفهومی")), "no visible conceptual label");
});

test("AI failure or exhausted daily budget falls back to branded generic, never stalls", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ query: { pages: [] } }) });

  const failing = await attachRelevantImageWithResult(
    { DB: fakeDb(), AI: { run: async () => { throw new Error("quota exhausted"); } } },
    { id: "a2", title: "خبر", lead: "" }, ["court building"], ""
  );
  assert.equal(failing.ok, true);
  assert.equal(failing.image.fallbackKind, "generic_branded");

  let called = false;
  const capped = await attachRelevantImageWithResult(
    { DB: fakeDb({ aiToday: 20 }), AI: { run: async () => { called = true; return { image: jpegBase64() }; } } },
    { id: "a3", title: "خبر", lead: "" }, ["court building"], ""
  );
  assert.equal(capped.image.fallbackKind, "generic_branded");
  assert.equal(called, false, "daily cap prevents generation");

  const once = await attachRelevantImageWithResult(
    { DB: fakeDb({ aiMine: 3 }), AI: { run: async () => { called = true; return { image: jpegBase64() }; } } },
    { id: "a4", title: "خبر", lead: "" }, ["court building"], ""
  );
  assert.equal(once.image.fallbackKind, "generic_branded");
  assert.equal(called, false, "three generations per article per day");
});

test("Workers AI binding is declared without any API key", () => {
  assert.match(wrangler, /\[ai\]\s*\nbinding = "AI"/);
  assert.match(wrangler, /AI_IMAGE_PER_DAY/);
});
