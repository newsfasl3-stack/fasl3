import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  attachRelevantImageWithResult,
  normalizeVisualVerdict,
  visualImageMaxChecks,
  visualThumbnailUrl
} from "../src/images.js";

const images = readFileSync(new URL("../src/images.js", import.meta.url), "utf8");
const vision = readFileSync(new URL("../src/image-vision.js", import.meta.url), "utf8");
const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const wrangler = readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0076_image_visual_audit_index.sql", import.meta.url), "utf8");

function jpegBytes() {
  const bytes = new Uint8Array(6000);
  bytes.set([0xff, 0xd8, 0xff]);
  return bytes;
}
function jpegBase64() {
  let binary = "";
  for (const byte of jpegBytes()) binary += String.fromCharCode(byte);
  return btoa(binary);
}
function fakeDb() {
  const batches = [];
  const statement = (sql) => ({
    sql,
    args: [],
    bind: (...args) => ({ sql, args, all: async () => ({ results: [] }), first: async () => ({ n: 1, mine: 0 }), run: async () => ({}) }),
    all: async () => ({ results: [] }),
    first: async () => ({ n: 1, mine: 0 }),
    run: async () => ({})
  });
  return {
    batches,
    prepare: (sql) => statement(sql),
    batch: async (list) => { batches.push(list); return list.map(() => ({})); }
  };
}
function page({ slug, title, description, categories = "Iran" }) {
  return {
    title: "File:" + title,
    imageinfo: [{
      width: 1600,
      height: 1000,
      mime: "image/jpeg",
      thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/" + slug + ".jpg/1024px-" + slug + ".jpg",
      descriptionurl: "https://commons.wikimedia.org/wiki/File:" + slug + ".jpg",
      extmetadata: {
        LicenseShortName: { value: "CC BY 4.0" },
        Artist: { value: "Example" },
        ObjectName: { value: title },
        ImageDescription: { value: description },
        Categories: { value: categories },
        Restrictions: { value: "" },
        DateTimeOriginal: { value: "2026-12-20 10:00:00" }
      }
    }]
  };
}
function verdict(overrides = {}) {
  return {
    description_fa: "تصویر مرتبط و تشخیص‌پذیر است",
    reason_fa: "موضوع اصلی خبر در تصویر دیده می‌شود",
    relevant: true,
    recognizable_at_glance: true,
    persons_present: false,
    person_is_subject: false,
    child_face_present: false,
    unveiled_woman_present: false,
    watermark_or_logo_present: false,
    persian_phrase_exact: false,
    visible_text_fa: "",
    flags_present: false,
    prominent_text_present: false,
    screenshot_or_document: false,
    sensitive_content: false,
    ...overrides
  };
}
function installFetch(t, { pages, verdicts = [], claudeStatus = 200, searchPages = null }) {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  const calls = { claude: [], visualThumbs: [], fullDownloads: [], searches: [] };
  let verdictIndex = 0;
  globalThis.fetch = async (url, options = {}) => {
    const value = String(url);
    if (value.includes("generativelanguage.googleapis.com")) {
      const body = JSON.parse(options.body);
      calls.claude.push(body);
      if (claudeStatus !== 200) return { ok: false, status: claudeStatus, text: async () => "quota", json: async () => ({}) };
      let current = typeof verdicts === "function" ? verdicts(verdictIndex, body) : (verdictIndex < verdicts.length ? verdicts[verdictIndex] : verdict());
      const promptText = JSON.stringify(body);
      const phraseMatch = promptText.match(/عبارت فارسی مورد انتظار دقیقاً «([^»]+)»/);
      if (phraseMatch && current.persian_phrase_exact === false && !current.visible_text_fa) {
        current = { ...current, persian_phrase_exact: true, visible_text_fa: phraseMatch[1], prominent_text_present: true };
      }
      verdictIndex++;
      return {
        ok: true,
        status: 200,
        json: async () => ({ content: [{ type: "text", text: JSON.stringify(current) }], candidates: [{ content: { parts: [{ text: JSON.stringify(current) }] } }] })
      };
    }
    if (value.includes("commons.wikimedia.org/w/api.php")) {
      const query = new URL(value).searchParams.get("gsrsearch") || "";
      calls.searches.push(query);
      const found = searchPages ? searchPages(query) : pages;
      return { ok: true, status: 200, json: async () => ({ query: { pages: found } }) };
    }
    if (value.includes("upload.wikimedia.org")) {
      if (value.includes("/250px-")) calls.visualThumbs.push(value);
      else calls.fullDownloads.push(value);
      const bytes = jpegBytes();
      return {
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "image/jpeg", "content-length": String(bytes.length) }),
        arrayBuffer: async () => bytes.buffer
      };
    }
    throw new Error("unexpected fetch " + value);
  };
  return calls;
}
function envWithAi(db, extra = {}) {
  return {
    DB: db,
    GEMINI_API_KEY: "test-key", FABLEAI_API_KEY: "test-key",
    AI: { run: async () => ({ image: jpegBase64() }) },
    ...extra
  };
}
function auditDetails(db, action) {
  const row = db.batches.flat().find((statement) => statement.sql.includes(action));
  return row ? JSON.parse(row.args.at(-1)) : null;
}

const CONCERT = {
  id: "concert-1",
  title: "لغو کنسرت‌ها چه تبعاتی دارد و موضع دولت چیست؟",
  lead: "لغو کنسرت‌های دارای مجوز قانونی در ایران مطرح شد",
  desk_title: "حقوق شهروندی"
};
const concertCandidate = () => page({
  slug: "Vahdat_concert_hall",
  title: "Vahdat Hall concert auditorium Iran.jpg",
  description: "Iran empty concert hall auditorium stage seats curtain"
});

test("visual verdict policy rejects persons, text, screenshots and domestic flags", () => {
  assert.equal(normalizeVisualVerdict(verdict(), { domestic: true }).accepted, true);
  assert.equal(normalizeVisualVerdict(verdict({ persons_present: true }), { domestic: true }).rejection, "visual_person");
  assert.equal(normalizeVisualVerdict(verdict({ flags_present: true }), { domestic: true }).rejection, "visual_foreign_flag");
  assert.equal(normalizeVisualVerdict(verdict({ flags_present: true }), { domestic: false }).accepted, true);
  assert.equal(normalizeVisualVerdict(verdict({ prominent_text_present: true })).rejection, "visual_text");
  assert.equal(normalizeVisualVerdict(verdict({ screenshot_or_document: true })).rejection, "visual_screenshot");
  assert.equal(normalizeVisualVerdict({ relevant: true }), null);
  assert.equal(visualImageMaxChecks({}), 3);
  assert.equal(visualImageMaxChecks({ IMAGE_VISUAL_MAX_CHECKS: "99" }), 3, "hard cap: env cannot raise vision checks above 3");
  assert.match(visualThumbnailUrl("https://upload.wikimedia.org/x/1024px-A.jpg"), /\/250px-A\.jpg$/);
});

const failures = [
  {
    name: "PACER screenshot is rejected for internet tariffs",
    article: { id: "internet-1", title: "تعرفه اینترنت چه زمانی کیفیت ارتباطات را بهتر می‌کند؟", lead: "تعرفه اینترنت همراه در ایران اعلام شد", desk_title: "حقوق شهروندی" },
    candidate: page({
      slug: "Iran_telecommunications",
      title: "Internet telecommunications infrastructure Iran.jpg",
      description: "Iran telecommunications internet antenna infrastructure"
    }),
    queries: ["telecommunications tower antenna"],
    visual: verdict({
      description_fa: "فهرست اسناد دادگاه PACER روی صفحه دیده می‌شود",
      reason_fa: "اسکرین‌شات سند است و زیرساخت اینترنت نیست",
      relevant: false,
      recognizable_at_glance: false,
      prominent_text_present: true,
      screenshot_or_document: true
    }),
    rejection: "visual_screenshot"
  },
  {
    name: "Netanyahu press conference is rejected for concert cancellation",
    article: CONCERT,
    candidate: concertCandidate(),
    queries: ["empty concert hall interior stage seats"],
    visual: verdict({
      description_fa: "نتانیاهو کنار پرچم اسرائیل و آمریکا در کنفرانس خبری ایستاده است",
      reason_fa: "چهره سیاسی خارجی و پرچم برای خبر داخلی کنسرت نامربوط است",
      relevant: false,
      recognizable_at_glance: false,
      persons_present: true,
      flags_present: true
    }),
    rejection: "visual_person"
  },
  {
    name: "generic building exterior is rejected for concert hall",
    article: CONCERT,
    candidate: concertCandidate(),
    queries: ["empty concert hall interior stage seats"],
    visual: verdict({
      description_fa: "نمای بیرونی یک ساختمان اداری عمومی دیده می‌شود",
      reason_fa: "سالن یا سن کنسرت در نگاه اول تشخیص‌پذیر نیست",
      relevant: false,
      recognizable_at_glance: false
    }),
    rejection: "visual_irrelevant"
  },
  {
    name: "Pahlavi coins are rejected for land-grabbing",
    article: { id: "land-1", title: "زمین‌خواری و مدیریت زمین چه راهکاری دارد؟", lead: "پنجره واحد مدیریت زمین در ایران راه‌اندازی شد", desk_title: "حقوق شهروندی" },
    candidate: page({
      slug: "Iran_land_management",
      title: "Iran land management aerial parcels.jpg",
      description: "Iran land management aerial agricultural parcels"
    }),
    queries: ["land management aerial parcels"],
    visual: verdict({
      description_fa: "دو سکه طلای پهلوی از نزدیک دیده می‌شود",
      reason_fa: "سکه موضوع مدیریت زمین و زمین‌خواری نیست",
      relevant: false,
      recognizable_at_glance: false
    }),
    rejection: "visual_irrelevant"
  }
];

for (const scenario of failures) {
  test(scenario.name + " and falls through to AI image", async (t) => {
    const calls = installFetch(t, { pages: [scenario.candidate], verdicts: [scenario.visual] });
    const db = fakeDb();
    const result = await attachRelevantImageWithResult(envWithAi(db), scenario.article, scenario.queries, "");
    assert.equal(result.ok, true);
    assert.equal(result.image.fallbackKind, "ai_generated");
    assert.equal(result.visualChecks, 1);
    assert.equal(result.rejected[scenario.rejection], 1);
    assert.equal(calls.claude.length, 2, "candidate + generated image check");
    assert.equal(calls.visualThumbs.length, 1);
    assert.match(calls.visualThumbs[0], /\/250px-/);
    assert.equal(calls.fullDownloads.length, 0, "rejected candidate is never downloaded as cover");
    assert.equal(auditDetails(db, "article_image_auto_attached"), null);
    assert.ok(auditDetails(db, "article_image_ai_generated"));
    const prompt = calls.claude[0].contents[0].parts[1].text;
    assert.ok(prompt.includes(scenario.article.title));
    assert.equal(calls.claude[0].contents[0].parts[0].inlineData.mimeType, "image/jpeg");
    assert.ok(calls.claude[0].contents[0].parts[0].inlineData.data.length > 1000);
  });
}

test("visually verified Iranian concert hall is accepted and audited", async (t) => {
  const calls = installFetch(t, {
    pages: [concertCandidate()],
    verdicts: [verdict({
      description_fa: "داخل سالن خالی کنسرت با صندلی‌های قرمز، سن و پرده دیده می‌شود",
      reason_fa: "سالن کنسرت در نگاه اول تشخیص‌پذیر است"
    })]
  });
  const db = fakeDb();
  const result = await attachRelevantImageWithResult(
    envWithAi(db), CONCERT, ["empty concert hall interior stage seats"], "سالن کنسرت"
  );
  assert.equal(result.ok, true);
  assert.equal(result.image.fallbackKind, "documentary-iranian");
  assert.equal(result.image.iranian, true);
  assert.equal(result.image.visual.status, "verified");
  assert.equal(result.visualChecks, 1);
  assert.equal(calls.fullDownloads.length, 1);
  const audit = auditDetails(db, "article_image_auto_attached");
  assert.equal(audit.visual.status, "verified");
  assert.match(audit.visual.description, /صندلی‌های قرمز/);
  assert.equal(audit.visual.stage, "documentary-iranian");
  assert.equal(audit.visual.checks, 1);
});

test("Iranian candidate is visually checked before a higher-scoring foreign candidate", async (t) => {
  const foreign = page({
    slug: "Foreign_concert_hall",
    title: "Concert hall auditorium stage seats curtain grand piano orchestra.jpg",
    description: "Concert hall auditorium stage seats curtain grand piano orchestra balcony",
    categories: "Concert halls"
  });
  const iranian = page({
    slug: "Iran_concert_hall",
    title: "Iran concert hall.jpg",
    description: "Iran concert auditorium stage seats"
  });
  const calls = installFetch(t, { pages: [foreign, iranian], verdicts: [verdict()] });
  const result = await attachRelevantImageWithResult(
    envWithAi(fakeDb()), CONCERT, ["empty concert hall interior stage seats"], ""
  );
  assert.equal(result.image.iranian, true);
  assert.match(result.image.file, /Iran concert hall/);
  assert.equal(calls.claude.length, 1);
  assert.match(calls.visualThumbs[0], /Iran_concert_hall/);
});

test("conceptual tier is also visually verified", async (t) => {
  const candidate = page({
    slug: "Football_stadium_illustration",
    title: "Football stadium illustration Iran.jpg",
    description: "Iran football stadium goal pitch illustration"
  });
  const calls = installFetch(t, {
    pages: [],
    searchPages: (query) => query.includes("illustration") ? [candidate] : [],
    verdicts: [verdict({
      description_fa: "تصویر مفهومی ساختمان اداری است",
      reason_fa: "ورزشگاه فوتبال دیده نمی‌شود",
      relevant: false,
      recognizable_at_glance: false
    })]
  });
  const result = await attachRelevantImageWithResult(
    envWithAi(fakeDb()),
    { id: "football-1", title: "بخشنامه فدراسیون فوتبال چه اثری دارد؟", lead: "باشگاه‌های فوتبال ایران", desk_title: "حقوق و جامعه" },
    ["empty football stadium seats pitch"],
    ""
  );
  assert.equal(result.image.fallbackKind, "ai_generated");
  assert.equal(result.visualVerdicts[0].stage, "conceptual");
  assert.equal(calls.claude.length, 2, "candidate + generated image check");
});

test("vision quota or missing key never accepts an unverified candidate", async (t) => {
  const calls = installFetch(t, { pages: [concertCandidate()], claudeStatus: 429 });
  const quotaDb = fakeDb();
  const quota = await attachRelevantImageWithResult(
    envWithAi(quotaDb), CONCERT, ["empty concert hall interior stage seats"], ""
  );
  assert.equal(quota.ok, false);
  assert.equal(quota.code, "IMAGE_HELD_NEEDS_PHOTO");
  assert.equal(quota.visualUnavailable.code, "visual_quota");
  assert.equal(calls.fullDownloads.length, 0);
  assert.equal(auditDetails(quotaDb, "article_image_auto_attached"), null);

  const noKeyDb = fakeDb();
  const noKey = await attachRelevantImageWithResult(
    { DB: noKeyDb, AI: { run: async () => ({ image: jpegBase64() }) } },
    CONCERT, ["empty concert hall interior stage seats"], ""
  );
  assert.equal(noKey.ok, false);
  assert.equal(noKey.code, "IMAGE_HELD_NEEDS_PHOTO");
  assert.equal(noKey.visualUnavailable.code, "visual_unavailable");
  assert.equal(calls.claude.length, 1, "quota candidate only; AI generation is skipped while vision quota is exhausted");
});

test("visual checks are bounded per article", async (t) => {
  const candidates = ["A", "B", "C"].map((suffix) => page({
    slug: "Iran_concert_" + suffix,
    title: "Iran concert hall auditorium stage seats " + suffix + ".jpg",
    description: "Iran concert hall auditorium stage seats curtain"
  }));
  const calls = installFetch(t, {
    pages: candidates,
    verdicts: (i) => i < 2 ? verdict({ relevant: false, recognizable_at_glance: false }) : verdict()
  });
  const result = await attachRelevantImageWithResult(
    envWithAi(fakeDb(), { IMAGE_VISUAL_MAX_CHECKS: "2" }),
    CONCERT, ["empty concert hall interior stage seats"], ""
  );
  assert.equal(result.image.fallbackKind, "ai_generated");
  assert.equal(result.visualChecks, 2);
  assert.equal(calls.claude.length, 3, "2 candidates + generated image check");
  assert.equal(calls.visualThumbs.length, 2);
  assert.equal(result.rejected.visual_budget_exhausted, 1);
});

test("visual rejection without AI generation ends at branded generic", async (t) => {
  installFetch(t, {
    pages: [concertCandidate()],
    verdicts: [verdict({ relevant: false, recognizable_at_glance: false })]
  });
  const result = await attachRelevantImageWithResult(
    { DB: fakeDb(), GEMINI_API_KEY: "test-key", FABLEAI_API_KEY: "test-key" },
    CONCERT, ["empty concert hall interior stage seats"], ""
  );
  assert.equal(result.ok, false);
  assert.equal(result.code, "IMAGE_HELD_NEEDS_PHOTO");
});

test("panel, API, archive path and bounds expose visual verification", () => {
  assert.ok(images.includes('stageKind: "archive-documentary"'));
  assert.ok(images.includes("پین دقیق، فایل ازپیش بررسی‌شده انسانی است"));
  assert.ok(vision.includes("VISUAL_IMAGE_TIMEOUT_MS = 8000"));
  assert.ok(vision.includes("VISUAL_THUMBNAIL_WIDTH = 250"));
  assert.ok(wrangler.includes('IMAGE_VISUAL_MAX_CHECKS = "3"'));
  assert.ok(index.includes("image_visual_status"));
  assert.ok(index.includes("image_visual_description"));
  assert.ok(panel.includes("عکس بررسی بصری شد"));
  assert.ok(panel.includes("imageVisualMeta(a)"));
  assert.match(migration, /idx_audit_logs_entity_action_created/);
});
