import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  attachRelevantImageWithResult,
  buildImageSearchPlan,
  downloadImageFile,
  evaluate,
  GENERIC_BRANDED_IMAGE,
  imageRetryBackoffMinutes,
  thumbnailUrlVariants
} from "../src/images.js";

const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");

function page({ title, width = 1600, height = 1000, license = "CC BY 4.0", artist = "Example", description = "", categories = "" }) {
  return {
    title: "File:" + title,
    imageinfo: [{
      width, height, mime: "image/jpeg",
      thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Example.jpg/1024px-Example.jpg",
      descriptionurl: "https://commons.wikimedia.org/wiki/File:" + title.replaceAll(" ", "_"),
      extmetadata: {
        LicenseShortName: { value: license },
        Artist: { value: artist },
        ObjectName: { value: title },
        ImageDescription: { value: description },
        Categories: { value: categories },
        Restrictions: { value: "" },
        DateTimeOriginal: { value: "2026-12-20 10:00:00" }
      }
    }]
  };
}

test("football no-person candidate passes and sub-1280px image fails quality floor", () => {
  const goal = page({
    title: "Small soccer goal on a foggy field (Unsplash).jpg",
    width: 3264, height: 2448, license: "CC0", artist: "Glen Carrie",
    description: "A small soccer goal on a foggy grass field"
  });
  assert.equal(evaluate(goal, /\b(soccer|goal|field)\b/i, new Set()), null);

  const stadium = page({ title: "Azadi Stadium 2013 (3).jpg", width: 922, height: 692, license: "CC BY 3.0" });
  assert.equal(evaluate(stadium, /\b(stadium)\b/i, new Set()), "small");
  assert.equal(evaluate(stadium, /\b(stadium)\b/i, new Set(), { pinned: true }), null);
});

test("conceptual illustration is not rejected by filename alone, but text and people are", () => {
  const illustration = page({ title: "Football stadium illustration.jpg", description: "Conceptual stadium artwork" });
  assert.equal(evaluate(illustration, /\b(football|stadium)\b/i, new Set()), "conceptual");
  assert.equal(evaluate(illustration, /\b(football|stadium)\b/i, new Set(), { allowConceptual: true }), null);

  const textArt = page({ title: "Football stadium illustration.jpg", description: "Poster with text and typography" });
  assert.equal(evaluate(textArt, /\b(football|stadium)\b/i, new Set(), { allowConceptual: true }), "conceptual_text");

  const players = page({ title: "Football stadium.jpg", categories: "Category:Association football players" });
  assert.equal(evaluate(players, /\b(football|stadium)\b/i, new Set()), "person");
});

test("Persian football article expands to English no-person documentary and conceptual queries", () => {
  const plan = buildImageSearchPlan(
    { title: "بخشنامه فدراسیون فوتبال؛ منع مراجعه باشگاه‌ها به دادگاه؟", lead: "باشگاه‌های عضو" },
    ["بخشنامه فدراسیون فوتبال"]
  );
  assert.deepEqual(plan.map((stage) => stage.kind), ["documentary-iranian", "documentary-broad", "conceptual"]);
  assert.ok(plan[1].queries.includes("soccer goal empty field"));
  assert.ok(plan[1].queries.includes("empty football stadium seats pitch"));
  assert.equal(plan[2].allowConceptual, true);
});

test("oversized thumbnail retries at smaller widths instead of rejecting the candidate", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const seen = [];
  const jpeg = new Uint8Array(6000);
  jpeg.set([0xff, 0xd8, 0xff]);
  globalThis.fetch = async (url) => {
    seen.push(String(url));
    if (String(url).includes("/1280px-")) {
      return { ok: true, headers: new Headers({ "content-type": "image/jpeg", "content-length": String(2 * 1024 * 1024) }), arrayBuffer: async () => new ArrayBuffer(0) };
    }
    return { ok: true, headers: new Headers({ "content-type": "image/jpeg", "content-length": String(jpeg.length) }), arrayBuffer: async () => jpeg.buffer };
  };
  const file = await downloadImageFile("https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Example.jpg/1280px-Example.jpg");
  assert.equal(file.mime, "image/jpeg");
  // ویکی‌مدیا فقط عرض استاندارد می‌دهد؛ نسخه بعدی ۵۰۰ است، نه ۸۰۰.
  assert.ok(seen[1].includes("/500px-"));
  assert.equal(thumbnailUrlVariants(seen[0]).length, 3);
});

test("generic fallback is honest and never presented as an event photo", () => {
  assert.match(GENERIC_BRANDED_IMAGE.alt, /نیازمند عکس/);
  assert.match(GENERIC_BRANDED_IMAGE.alt, /تصویر خبر نیست/);
  assert.match(GENERIC_BRANDED_IMAGE.credit, /عکس خبر نیست/);
  assert.equal(GENERIC_BRANDED_IMAGE.license, "تصویر اختصاصی فصل سوم");
});

test("former banned article may enter the image chain for human publication", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let fetched = false;
  globalThis.fetch = async () => { fetched = true; throw new Error("must not fetch"); };
  const result = await attachRelevantImageWithResult(
    { DB: {} },
    { id: "blocked-1", title: "بازداشت یک فعال در تهران", lead: "خبر بازداشت", desk_title: "حقوق شهروندی" },
    ["empty football stadium seats"],
    ""
  );
  // تولید و عکس مجازند؛ گیت انتشار انسانی با تأیید دبیر/مدیر سامانه است.
  assert.notEqual(result.code, "EDITORIAL_POLICY_BLOCKED");
});

test("retry backoff is bounded and rescue runs every 15 minutes with a panel next action", () => {
  assert.equal(imageRetryBackoffMinutes(1), 15);
  assert.equal(imageRetryBackoffMinutes(99), 720);
  assert.ok(main.includes('controller.cron === "*/15 * * * *"'));
  assert.ok(main.includes("onlyBlocked: true"));
  assert.ok(panel.includes("تلاش دوباره برای پیوست تصویر"));
  assert.ok(panel.includes("image-retry-action"));
  assert.ok(index.includes("زنجیره تصویر با سقف زمانی مشخص همین حالا اجرا می‌شود"));
});

test("vision timeout falls through to generic fallback inside the stage budget, never parking", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const jpeg = new Uint8Array(6000);
  jpeg.set([0xff, 0xd8, 0xff]);
  const candidate = page({
    title: "Airport terminal empty seats.jpg",
    description: "Airport terminal empty seats and departure board area"
  });
  let visionCalls = 0;
  globalThis.fetch = async (url, options = {}) => {
    const href = String(url);
    if (href.includes("commons.wikimedia.org/w/api.php")) {
      return { ok: true, json: async () => ({ query: { pages: [{ ...candidate, index: 1 }] } }) };
    }
    if (href.includes("upload.wikimedia.org")) {
      return { ok: true, headers: new Headers({ "content-type": "image/jpeg", "content-length": String(jpeg.length) }), arrayBuffer: async () => jpeg.buffer };
    }
    if (href.includes("generativelanguage.googleapis.com")) {
      visionCalls++;
      // مدل بصری پاسخ نمی‌دهد؛ مهلت بودجه باید آن را قطع کند.
      return new Promise((_, reject) => {
        const keepAlive = setInterval(() => {}, 1000);
        options.signal.addEventListener("abort", () => { clearInterval(keepAlive); reject(new Error("aborted")); }, { once: true });
      });
    }
    throw new Error("unexpected fetch " + href);
  };
  const DB = {
    prepare() {
      return {
        bind() { return this; },
        async all() { return { results: [] }; },
        async first() { return { n: 1 }; },
        async run() { return { meta: { changes: 1 } }; }
      };
    },
    async batch(statements) { return statements.map(() => ({ meta: { changes: 1 } })); }
  };
  const started = Date.now();
  const result = await attachRelevantImageWithResult(
    { DB, GEMINI_API_KEY: "test-key", FABLEAI_API_KEY: "test-key" },
    { id: "flight-1", title: "Airport terminal delays", lead: "Passengers wait in the airport terminal", desk_title: "بین‌الملل", desk_code: "world", geography: "international" },
    ["airport terminal empty seats"],
    "",
    { budgetMs: 5500, allowAiFallback: false }
  );
  const elapsed = Date.now() - started;
  assert.equal(result.ok, false);
  assert.equal(result.code, "IMAGE_HELD_NEEDS_PHOTO");
  assert.ok(visionCalls >= 1);
  assert.ok(elapsed < 6500, "image stage exceeded budget: " + elapsed + "ms");
});
