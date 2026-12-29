import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freshFeedItems } from "../src/radar.js";
import { evaluate, selectImageTargets, usedImageSourceUrls } from "../src/images.js";
import {
  countEffectiveDraftFailures,
  isTransientDraftError,
  isVokalapressSource,
  reverifyBackoffMs,
} from "../src/drafts.js";
import { startRadarSubjectSelection } from "../src/subject-selection.js";
import {
  classifyBatch,
  cleanupExpiredSmartItems,
  sharedDailyDraftCapReached,
} from "../src/publication-workflows.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
const radar = readFileSync(new URL("../src/radar.js", import.meta.url), "utf8");
const smart = readFileSync(new URL("../src/publication-workflows.js", import.meta.url), "utf8");

function stmt(sql, handler, args = []) {
  return {
    bind: (...next) => stmt(sql, handler, next),
    first: () => handler(sql, args, "first"),
    all: () => handler(sql, args, "all"),
    run: () => handler(sql, args, "run"),
  };
}

test("freshFeedItems dedupes in-feed and against radar_items before translation, with a fresh cap", async () => {
  const queries = [];
  const env = {
    DB: {
      prepare: (sql) => stmt(sql, async (s, args) => {
        queries.push({ sql: s, args });
        return { results: [{ item_url: "https://example.com/old" }] };
      }),
    },
  };
  const items = [
    { url: "https://example.com/old", title: "old" },
    { url: "https://example.com/a", title: "a" },
    { url: "https://example.com/a", title: "a duplicate" },
    ...Array.from({ length: 30 }, (_, i) => ({ url: `https://example.com/${i}`, title: String(i) })),
  ];
  const fresh = await freshFeedItems(env, items, 20);
  assert.equal(fresh.length, 20);
  assert.equal(fresh[0].url, "https://example.com/a");
  assert.ok(!fresh.some((item) => item.url.endsWith("/old")));
  assert.equal(new Set(fresh.map((item) => item.url)).size, fresh.length);
  assert.ok(queries.every((q) => (q.sql.match(/\?/g) || []).length <= 50));
});

test("automatic image search rejects person metadata; human pins are exempt", () => {
  const page = (description, categories = "") => ({
    title: "File:Court building.jpg",
    imageinfo: [{
      mime: "image/jpeg", width: 1600, height: 1000,
      thumburl: "https://upload.wikimedia.org/court.jpg",
      descriptionurl: "https://commons.wikimedia.org/wiki/File:Court_building.jpg",
      extmetadata: {
        LicenseShortName: { value: "CC BY 4.0" },
        Artist: { value: "Photographer" },
        ObjectName: { value: "Court building" },
        ImageDescription: { value: description },
        Categories: { value: categories },
        Restrictions: { value: "" },
        DateTimeOriginal: { value: "2026-12-20 10:00:00" },
      },
    }],
  });
  const re = /\b(court)\b/i;
  assert.equal(evaluate(page("Court building exterior"), re, new Set()), null);
  assert.equal(evaluate(page("Women and children outside the court"), re, new Set()), "person");
  assert.equal(evaluate(page("Court building", "Category:People in Tehran"), re, new Set()), "person");
  assert.equal(evaluate(page("Women outside the court"), re, new Set(), { pinned: true }), null);
});

test("image cron targets include image_blocked articles and used-check is candidate-only", async () => {
  const targets = selectImageTargets([
    { id: "blocked-1", status: "editing", image_url: null, image_blocked: 1 },
    { id: "published-1", status: "published", image_url: "https://faslesevom.ir/media/x.jpg", image_blocked: 0 },
  ], {});
  assert.deepEqual(targets.map((x) => x.id), ["blocked-1"]);

  const seen = [];
  const env = { DB: { prepare: (sql) => stmt(sql, async (s, args) => {
    seen.push({ sql: s, args });
    return { results: [{ image_source_url: args[0] }] };
  }) } };
  const used = await usedImageSourceUrls(env, ["https://commons.wikimedia.org/wiki/File:A.jpg", "https://commons.wikimedia.org/wiki/File:A.jpg"]);
  assert.equal(used.size, 1);
  assert.match(seen[0].sql, /image_source_url IN \(\?\)/);
});

test("draft failure counting is timed for transient errors and permanent for content errors", () => {
  const now = Date.parse("2026-12-13T12:00:00.000Z");
  const row = (details, hoursAgo) => ({
    details_json: JSON.stringify(details),
    created_at: new Date(now - hoursAgo * 3600 * 1000).toISOString(),
  });
  assert.equal(isTransientDraftError("Gemini پاسخ 503 داد"), true);
  assert.equal(isTransientDraftError("خروجی خبر کمتر از حداقل ۲۵۰ واژه است"), false);
  assert.equal(countEffectiveDraftFailures([
    row({ error: "Gemini پاسخ 429 داد", transient: true }, 1),
    row({ error: "Gemini پاسخ 503 داد", transient: true }, 7),
    row({ error: "network timeout" }, 8),
    row({ error: "خروجی خبر کمتر از حداقل ۲۵۰ واژه است", transient: false }, 100),
  ], now), 1); // خروجی کوتاه پس از پنجره ۲۴ ساعته دیگر سقف بازتولید را نمی‌بندد
});

test("unverifiable retry is bounded with backoff and false claims never retry", () => {
  assert.equal(reverifyBackoffMs(0), 3600 * 1000);
  assert.equal(reverifyBackoffMs(1), 4 * 3600 * 1000);
  assert.equal(reverifyBackoffMs(2), 12 * 3600 * 1000);
  assert.match(drafts, /MAX_REVERIFY_ATTEMPTS_24H = 3/);
  assert.match(drafts, /action='claim_reverify_attempt'/);
  assert.match(drafts, /false_claim\.status='false'/);
  assert.match(drafts, /SET status='unverified',assessment=NULL,checked_by=NULL,checked_at=NULL,updated_at=\? WHERE article_id=\? AND status='unverifiable'/);
  assert.match(drafts, /hasPotentialNewCorroboratingHost/);
  assert.match(drafts, /storedEvidenceSources\(env, row\.id\)/);
});

test("Vokalapress is detected by host and by name for the hard gate", () => {
  assert.equal(isVokalapressSource({ item_url: "https://vakilpress.ir/news/1", source_title: "خبر" }), true);
  assert.equal(isVokalapressSource({ item_url: "https://example.com/1", source_title: "وکلاپرس" }), true);
  assert.equal(isVokalapressSource({ item_url: "https://isna.ir/news/1", source_title: "ایسنا" }), false);
  assert.match(drafts, /VOKALAPRESS_ORIGINAL_SOURCE_REQUIRED/);
  assert.match(drafts, /انتشار مستقیم از وکلاپرس ممنوع است/);
  assert.doesNotMatch(drafts, /مثلاً «بر اساس گزارش/);
});

function selectionEnv({ existingWorkflow = null } = {}) {
  const calls = [];
  const item = {
    id: "item-1", title: "سوژه", summary: "خلاصه", item_url: "https://example.com/1",
    status: existingWorkflow ? "promoted" : "new",
    story_idea_id: existingWorkflow ? "story-1" : null,
    ai_desk_code: "citizenship", translated_at: "2026-12-13T00:00:00.000Z",
    source_desk_id: "desk-rights",
  };
  const handler = async (sql, args, mode) => {
    calls.push({ sql, args, mode });
    if (sql.includes("FROM radar_items i LEFT JOIN radar_sources")) return item;
    if (sql.includes("FROM editorial_review_queue")) return null;
    if (sql.includes("FROM desks d WHERE d.code")) return { id: "desk-rights", title: "حقوق شهروندی", code: "rights" };
    if (sql.includes("FROM publication_workflows") && sql.includes("ORDER BY created_at DESC")) {
      return existingWorkflow || {
        id: "workflow-1", mode: "automatic", channel: "telegram", status: "selected",
        current_step: "انتخاب سوژه", progress: 25, article_id: null, story_idea_id: "story-1",
        input_json: "{}", created_at: "2026-12-13T00:00:00.000Z",
      };
    }
    if (sql.includes("SELECT i.status,i.story_idea_id")) return { status: "promoted", story_idea_id: "story-1", desk_id: "desk-rights" };
    if (sql.startsWith("SELECT id,status,input_json")) {
      return { id: existingWorkflow?.id || "workflow-1", status: "selected", input_json: "{}", created_at: "2026-12-13T00:00:00.000Z" };
    }
    if (sql.startsWith("SELECT id,status,current_step")) {
      return { id: "workflow-1", status: "selected", current_step: "انتخاب سوژه", progress: 25, article_id: null, story_idea_id: "story-1", input_json: "{}", created_at: "2026-12-13T00:00:00.000Z" };
    }
    return { meta: { changes: 1 } };
  };
  const env = {
    DB: {
      prepare: (sql) => stmt(sql, handler),
      batch: async (statements) => {
        for (const statement of statements) await statement.run();
        return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }, { meta: { changes: 1 } }];
      },
    },
  };
  return { env, calls };
}

test("Telegram plain take records no auto-publish authorization; explicit takeauto does", async () => {
  const plain = selectionEnv();
  await startRadarSubjectSelection(plain.env, {
    radarItemId: "item-1", selectedFrom: "telegram", channel: "telegram",
    telegramChatId: "-1001", telegramUser: { id: 7 },
  });
  const plainInsert = plain.calls.find((c) => c.sql.includes("INSERT INTO publication_workflows"));
  const plainInput = JSON.parse(plainInsert.args.find((a) => typeof a === "string" && a.includes("auto_publish")));
  assert.equal(plainInput.auto_publish, false);
  assert.equal(plainInput.authorization_source, null);

  const auto = selectionEnv();
  await startRadarSubjectSelection(auto.env, {
    radarItemId: "item-1", selectedFrom: "telegram", channel: "telegram",
    telegramChatId: "-1001", telegramUser: { id: 7 }, input: { auto_publish: true },
  });
  const autoInsert = auto.calls.find((c) => c.sql.includes("INSERT INTO publication_workflows"));
  const autoInput = JSON.parse(autoInsert.args.find((a) => typeof a === "string" && a.includes("auto_publish")));
  assert.equal(autoInput.auto_publish, true);
  assert.equal(autoInput.authorization_source, "telegram_explicit_automatic_selection");
});

test("explicit auto_publish upgrades an existing workflow; plain take never downgrades it", async () => {
  const existing = {
    id: "workflow-9", mode: "automatic", channel: "telegram", status: "in_progress",
    current_step: "تدوین خبر", progress: 50, article_id: null, story_idea_id: "story-1",
    input_json: JSON.stringify({ auto_publish: true }), created_at: "2026-12-13T00:00:00.000Z",
  };
  const plain = selectionEnv({ existingWorkflow: existing });
  await startRadarSubjectSelection(plain.env, {
    radarItemId: "item-1", selectedFrom: "telegram", channel: "telegram", telegramChatId: "-1001",
  });
  assert.ok(!plain.calls.some((c) => c.sql.includes("'$.auto_publish'")));

  const upgrade = selectionEnv({ existingWorkflow: { ...existing, input_json: JSON.stringify({ auto_publish: false }) } });
  await startRadarSubjectSelection(upgrade.env, {
    radarItemId: "item-1", selectedFrom: "telegram", channel: "telegram",
    telegramChatId: "-1001", input: { auto_publish: true },
  });
  assert.ok(upgrade.calls.some((c) => c.sql.includes("'$.auto_publish',json('true')")));
});

test("smart cleanup keeps protected statuses and the shared daily cap counts smart drafts", async () => {
  const calls = [];
  const env = {
    DRAFT_DAILY_LIMIT: 2,
    DB: { prepare: (sql) => stmt(sql, async (s, args) => {
      calls.push({ sql: s, args });
      if (s.startsWith("DELETE FROM smart_publication_items")) return { meta: { changes: 3 } };
      return { n: 2 };
    }) },
  };
  assert.equal(await cleanupExpiredSmartItems(env), 3);
  assert.match(calls[0].sql, /article_id IS NULL AND status IN \('rejected','error','eligible','discovered'\)/);
  assert.doesNotMatch(calls[0].sql, /blocked|manager_review|awaiting|published/);
  assert.equal(await sharedDailyDraftCapReached(env), true);
  assert.match(smart, /"ai_draft_created","article",articleId,JSON\.stringify\(\{trigger:"smart"/);
  assert.match(smart, /classificationCap/);
  assert.match(smart, /candidateCap/);
});

test("smart batch classification maps results by index and drops invalid rows", async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return {
      ok: true,
      json: async () => ({
        content: [{ type: "text", text: JSON.stringify({ items: [
          { index: 1, relevant: true, score: 80, geography: "domestic", reason: "مرتبط", matched_topic: "حقوق" },
          { index: 9, relevant: true, score: 99, geography: "domestic", reason: "نامعتبر", matched_topic: "" },
          { index: 0, relevant: false, score: 10, geography: "international", reason: "نامرتبط", matched_topic: "" },
        ] }) }], candidates: [{ content: { parts: [{ text: JSON.stringify({ items: [
          { index: 1, relevant: true, score: 80, geography: "domestic", reason: "مرتبط", matched_topic: "حقوق" },
          { index: 9, relevant: true, score: 99, geography: "domestic", reason: "نامعتبر", matched_topic: "" },
          { index: 0, relevant: false, score: 10, geography: "international", reason: "نامرتبط", matched_topic: "" },
        ] }) }] } }] 
      }),
    };
  };
  const policy = { topics_json: "[]", geographies_json: "[]", policy_text: "سیاست" };
  const results = await classifyBatch({ GEMINI_API_KEY: "test", FABLEAI_API_KEY: "test" }, policy, [
    { title: "a", summary: "", url: "https://example.com/a" },
    { title: "b", summary: "", url: "https://example.com/b" },
  ]);
  assert.equal(calls, 1);
  assert.equal(results.size, 2);
  assert.equal(results.get(1).relevant, true);
  assert.equal(results.get(0).score, 10);
});

test("runner prefilter, manual mode, article list and pending_total definitions", () => {
  assert.match(index, /w\.mode IN \('automatic','manual'\)/);
  assert.match(index, /a\.status IN \('editing','approved'\)/);
  assert.match(index, /scheduled_publish_at/);
  assert.match(smart, /JOIN articles a ON a\.id=i\.article_id WHERE p\.is_active=1 AND p\.auto_publish=1/);
  assert.match(index, /lead_excerpt/);
  const listSql = index.slice(index.indexOf('if (path === "/api/articles" && method === "GET")'));
  assert.doesNotMatch(listSql.slice(0, 600), /a\.body/);
  assert.match(index, /a\.published_at IS NOT NULL AND EXISTS \(SELECT 1 FROM desk_telegram_channels/);
  assert.match(index, /x\.status IN \('sent','failed','sending'\)/);
  assert.match(radar, /LEFT JOIN editorial_review_queue q ON q\.radar_item_id=i\.id/);
  assert.doesNotMatch(radar, /LIMIT 250/);
  assert.match(radar, /item\.radar_priority=scored\?Number\(item\.ai_score\|\|0\):null/);
});
