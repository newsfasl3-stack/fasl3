import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  attachRelevantImageWithResult,
  buildAiImagePrompt,
  AI_IMAGE_MODEL,
  AI_IMAGE_TEXT_MODEL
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
  let today = aiToday;
  let mine = aiMine;
  let textToday = 0;
  const stmt = (sql) => ({
    bind: (...args) => ({
      sql, args,
      all: async () => ({ results: [] }),
      first: async () => (sql.includes("article_image_ai_generation_attempt")
        ? { n: today, mine, text_n: textToday }
        : { n: 1 }),
      run: async () => {
        runs.push({ sql, args });
        if (sql.includes("article_image_ai_generation_attempt")) {
          today++; mine++;
          if (String(args.at(-1) || "").includes('"model_strategy":"text_accurate"')) textToday++;
        }
        return { meta: { changes: 1 } };
      }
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
  // بدون بررسی بصری موفق و عبارت فارسی دقیق، تولید پذیرفته نمی‌شود.
  assert.equal(result.ok, false);
  assert.equal(result.code, "IMAGE_HELD_NEEDS_PHOTO");
  const generationCalls = calls.filter((call) => [AI_IMAGE_MODEL, AI_IMAGE_TEXT_MODEL].includes(call.model));
  const visionCalls = calls.filter((call) => call.model === "@cf/qwen/qwen3.8-27b");
  assert.equal(generationCalls.length, 2, "two generation attempts, both held unverified");
  assert.equal(generationCalls[0].model, AI_IMAGE_MODEL, "first attempt uses the standard image model");
  assert.equal(generationCalls[1].model, AI_IMAGE_TEXT_MODEL, "retry uses the text-accurate model");
  assert.equal(visionCalls.length, 2, "each generated image receives an independent visual check");
  assert.ok(generationCalls[0].input.multipart, "klein uses multipart input");
  assert.equal(generationCalls[1].input.width, 1024);
  assert.equal(generationCalls[1].input.num_steps, 20);
  const audit = db.batches.flat().find((s) => s.sql.includes("article_image_ai_generation_attempt"));
  assert.equal(audit, undefined, "unverified generation is not attached or audited as cover");
});

test("text-accurate retry is accepted only when the exact Persian phrase passes visual verification", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ query: { pages: [] } }) });
  const db = fakeDb();
  const calls = [];
  let visionCount = 0;
  const env = {
    DB: db,
    AI: { run: async (model, input) => {
      calls.push({ model, input });
      if (model === "@cf/qwen/qwen3.8-27b") {
        visionCount++;
        const exact = visionCount === 2;
        return { response: JSON.stringify({
          description_fa: "تصویر خدمات عمومی و نمایشگر مرتبط را نشان می‌دهد",
          reason_fa: "موضوع خبر در نگاه اول قابل تشخیص است",
          relevant: true, recognizable_at_glance: true, persons_present: false,
          person_is_subject: false, child_face_present: false, unveiled_woman_present: false,
          watermark_or_logo_present: false, persian_phrase_exact: exact,
          visible_text_fa: exact ? "قیمت سکه چقدر" : "", flags_present: false,
          prominent_text_present: exact, screenshot_or_document: false, sensitive_content: false
        }) };
      }
      return { image: jpegBase64() };
    } }
  };
  const result = await attachRelevantImageWithResult(
    env,
    { id: "coin-text-1", title: "قیمت سکه چقدر شد؟", lead: "بازار طلا و سکه" },
    ["gold coins Tehran bazaar"],
    ""
  );
  assert.equal(result.ok, true);
  assert.equal(result.image?.fallbackKind, "ai_generated");
  assert.equal(visionCount, 2);
  const generationCalls = calls.filter((call) => [AI_IMAGE_MODEL, AI_IMAGE_TEXT_MODEL].includes(call.model));
  assert.deepEqual(generationCalls.map((call) => call.model), [AI_IMAGE_MODEL, AI_IMAGE_TEXT_MODEL]);
  const audit = db.batches.flat().find((statement) => statement.sql.includes("article_image_ai_generated"));
  assert.ok(audit, "accepted image is stored and audited");
  assert.equal(JSON.parse(audit.args.at(-1)).model, AI_IMAGE_TEXT_MODEL);
});

test("AI failure or exhausted daily budget falls back to branded generic, never stalls", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ query: { pages: [] } }) });

  const failing = await attachRelevantImageWithResult(
    { DB: fakeDb(), AI: { run: async () => { throw new Error("quota exhausted"); } } },
    { id: "a2", title: "خبر", lead: "" }, ["court building"], ""
  );
  assert.equal(failing.ok, false);
  assert.equal(failing.code, "IMAGE_HELD_NEEDS_PHOTO");

  let called = false;
  const capped = await attachRelevantImageWithResult(
    { DB: fakeDb({ aiToday: 20 }), AI: { run: async () => { called = true; return { image: jpegBase64() }; } } },
    { id: "a3", title: "قیمت سکه چقدر شد؟", lead: "" }, ["court building"], ""
  );
  assert.equal(capped.ok, false); assert.equal(capped.code, "IMAGE_HELD_NEEDS_PHOTO");
  assert.equal(called, false, "daily cap prevents generation");

  const once = await attachRelevantImageWithResult(
    { DB: fakeDb({ aiMine: 3 }), AI: { run: async () => { called = true; return { image: jpegBase64() }; } } },
    { id: "a4", title: "قیمت سکه چقدر شد؟", lead: "" }, ["court building"], ""
  );
  assert.equal(once.ok, false); assert.equal(once.code, "IMAGE_HELD_NEEDS_PHOTO");
  assert.equal(called, false, "three generations per article per day");
});

test("Workers AI binding is declared without any API key", () => {
  assert.match(wrangler, /\[ai\]\s*\nbinding = "AI"/);
  assert.match(wrangler, /AI_IMAGE_PER_DAY/);
  assert.match(wrangler, /AI_IMAGE_TEXT_PER_DAY/);
});
