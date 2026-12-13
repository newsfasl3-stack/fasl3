import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { generate, assessDraftQuality } from "../src/drafts.js";

// رگرسیون وضعیت گیرکرده ۲۳ آذر: گردش در مرحله «تدوین خبر» ناموفق
// می‌شد و هیچ پیش‌نویسی ساخته نمی‌شد، چون شکست چک‌لیست کیفیت پس از
// بازنویسی‌ها کل تولید را می‌کشت. پیش‌نویس کامل (دست‌کم ۲۵۰ واژه) با
// موارد نرم کیفیت باید با یادداشت کیفیت به دبیر برسد، نه بن‌بست شود.

const IMPERFECT_BODY = Array.from({ length: 6 }, () =>
  Array.from({ length: 50 }, () => "واژه").join(" ")
).join("\n\n") + "\n\nاین رویداد بر زندگی روزمره مردم اثر می‌گذارد و پیگیری آن ادامه دارد.";

function mockGemini(out) {
  const original = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes("generativelanguage.googleapis.com")) {
      return new Response(JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] }, finishReason: "STOP" }]
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("<html><body><article>" + "متن منبع خبر برای تدوین پیش‌نویس تحریریه فصل سوم. ".repeat(20) + "</article></body></html>", { status: 200 });
  };
  return () => { globalThis.fetch = original; };
}

test("complete draft with soft quality issues is produced with notes, not killed", async () => {
  const out = {
    title: "مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود",
    lead: "به گزارش فصل سوم، سازمان هدفمندی یارانه‌ها اعلام کرد مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود.",
    body: IMPERFECT_BODY,
    seo_title: "کالابرگ الکترونیکی",
    meta_description: "مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود.",
    image_queries: ["electronic voucher"],
    image_alt: "کالابرگ الکترونیکی",
    claims: ["مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود."]
  };
  const item = {
    item_id: "radar-1", title: "لقمانی: مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود",
    summary: "مهلت اعتراض تمدید نمی‌شود.", item_url: "https://www.mehrnews.com/news/1",
    source_title: "خبرگزاری مهر", desk_id: "desk-society", desk_title: "حقوق و جامعه"
  };
  assert.equal(assessDraftQuality(out, item).ok, false);
  const restore = mockGemini(out);
  try {
    const draft = await generate({ GEMINI_API_KEY: "test-key", GEMINI_MODEL: "gemini-3.5-flash-lite" }, item, "gemini-3.5-flash-lite", []);
    assert.ok(draft.title);
    assert.ok(Array.isArray(draft.quality_issues) && draft.quality_issues.length > 0);
    assert.ok(draft.claims.length >= 1);
  } finally { restore(); }
});

test("failed drafting workflows retry in the 15-minute cycle and panel shows exact stop reason", () => {
  const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
  const index = readFileSync(new URL("../src/index.js", import.meta.url), "utf8");
  assert.match(drafts, /export async function resumeStoppedAutomaticWorkflows/);
  assert.match(main, /resumeStoppedAutomaticWorkflows/);
  assert.match(index, /workflow_stop_reason/);
  assert.match(panel, /productionStatusText/);
  assert.match(panel, /ادامه پردازش/);
  assert.doesNotMatch(panel, /تولید خبر شروع شده است"\+/);
});
