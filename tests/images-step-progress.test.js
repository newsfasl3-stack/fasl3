import test from "node:test";
import assert from "node:assert/strict";
import { runImagePlan, draftImageQuerySteps } from "../src/images.js";

// جست‌وجوی جایگزین کوچک برای آزمون: یک گام، تا شمار گام‌ها قابل پیش‌بینی باشد.
// (FALLBACK یک تلاش تکی [alt, terms, queries] است، نه آرایه‌ای از تلاش‌ها.)
const FALLBACK = ["تصویر آرشیوی دادگاه", ["court"], ["scales of justice"]];

const articleRow = {
  id: "draft-1", title: "عنوان", slug: "slug", lead: "لید", body: "متن", status: "draft",
  seo_title: null, meta_description: null, image_url: null, image_alt: null,
  image_credit: null, image_license: null, image_source_url: null,
};

function fakeDb({ notFoundCount, draftDetails }) {
  const inserts = [];
  const dispatch = (sql, args) => {
    if (sql.startsWith("SELECT a.id,a.title")) {
      return { all: async () => ({ results: [{ ...articleRow }] }) };
    }
    if (sql.startsWith("SELECT image_source_url FROM articles")) {
      return { all: async () => ({ results: [] }) };
    }
    if (sql.includes("COUNT(*) n,MAX(created_at)")) {
      return { first: async () => ({ n: notFoundCount, last_at: "2026-01-01T00:00:00.000Z" }) };
    }
    if (sql.includes("MAX(version_number)")) {
      return { first: async () => ({ n: 1 }) };
    }
    if (sql.startsWith("INSERT INTO article_versions") || sql.startsWith("UPDATE articles SET image_url") || sql.startsWith("DELETE FROM article_images") || sql.startsWith("DELETE FROM article_image_chunks") || sql.startsWith("INSERT INTO article_image_chunks") || sql.startsWith("INSERT INTO article_images")) {
      return { run: async () => ({}) };
    }
    if (sql.includes("action='ai_draft_created'")) {
      return { first: async () => (draftDetails ? { details_json: JSON.stringify(draftDetails) } : null) };
    }
    if (sql.startsWith("INSERT INTO audit_logs")) {
      return { run: async () => { inserts.push({ sql, args }); return {}; } };
    }
    throw new Error("unexpected SQL: " + sql);
  };
  const stmt = (sql, args = []) => {
    const d = dispatch(sql, args);
    return {
      all: d.all || (async () => { throw new Error("all not supported for: " + sql); }),
      first: d.first || (async () => { throw new Error("first not supported for: " + sql); }),
      run: d.run || (async () => { throw new Error("run not supported for: " + sql); }),
      bind: (...bargs) => stmt(sql, bargs),
    };
  };
  return {
    inserts,
    prepare: (sql) => stmt(sql),
    async batch(list) { return list.map(() => ({})); },
  };
}

function mockEmptyCommons(t, searched) {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async (url) => {
    searched.push(new URL(String(url)).searchParams.get("gsrsearch"));
    return { ok: true, json: async () => ({ query: { pages: [] } }) };
  };
}

const DRAFT_DETAILS = { image_queries: ["supreme court building", "courthouse"], image_alt: "تصویر آرشیوی ساختمان دادگاه" };

test("draftImageQuerySteps: عبارت‌های جست‌وجوی پیش‌نویس را از گزارش ساخت آن می‌خواند", async () => {
  const db = fakeDb({ notFoundCount: 0, draftDetails: DRAFT_DETAILS });
  const steps = await draftImageQuerySteps({ DB: db }, "draft-1");
  assert.equal(steps.length, 2);
  assert.equal(steps[0].q, "supreme court building");
  assert.equal(steps[1].q, "courthouse");
  assert.equal(steps[0].alt, "تصویر آرشیوی ساختمان دادگاه");
});

test("draftImageQuerySteps: اگر گزارشی نبود، گامی نمی‌سازد", async () => {
  const db = fakeDb({ notFoundCount: 0, draftDetails: null });
  assert.deepEqual(await draftImageQuerySteps({ DB: db }, "draft-1"), []);
});

test("runImagePlan: کل زنجیره در یک اجرا آزموده می‌شود و خبر هرگز تمام‌شده نمی‌شود", async (t) => {
  const searched = [];
  mockEmptyCommons(t, searched);
  const db1 = fakeDb({ notFoundCount: 0, draftDetails: DRAFT_DETAILS });
  const first = await runImagePlan({ DB: db1 }, { plan: {}, fallback: FALLBACK, limit: 3 });
  assert.equal(first.attached, 1);
  assert.equal(first.generic, 1);
  assert.equal(first.not_found, 0);
  assert.equal(first.exhausted, 0);
  assert.ok(searched.some((q) => q.startsWith("supreme court building")));
  assert.ok(searched.some((q) => q.startsWith("empty courtroom bench")));
  assert.ok(searched.some((q) => q.startsWith("scales of justice illustration")));

  // حتی پس از دورهای ناموفق بسیار، نجات به بن‌بست دائمی نمی‌رسد.
  const db2 = fakeDb({ notFoundCount: 99, draftDetails: DRAFT_DETAILS });
  const second = await runImagePlan({ DB: db2 }, { plan: {}, fallback: FALLBACK, limit: 3 });
  assert.equal(second.attached, 1);
  assert.equal(second.exhausted, 0);
});
