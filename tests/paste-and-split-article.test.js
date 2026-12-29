import test from "node:test";
import assert from "node:assert/strict";
import { splitPastedArticle, heuristicSplit, bodyPreserved } from "../src/article-split.js";
import { PANEL_HTML } from "../src/panel.js";

const TITLE = "ابلاغ بخشنامه جدید بانک مرکزی درباره انتقال وجه";
const LEAD = "بانک مرکزی با ابلاغ بخشنامه تازه، ثبت علت انتقال را برای مبالغ بالا الزامی کرد.";
const P1 = "بر اساس این بخشنامه، در انتقال وجه بیش از آستانه تعیین‌شده تکمیل فیلد بابت و ارائه سند الزامی است و بانک‌ها موظف‌اند مدرک را بگیرند.";
const P2 = "شهروندان در صورت اشتباه می‌توانند برای اصلاح علت انتقال به شعبه مراجعه کنند و بانک باید مسیر اصلاح را روشن اعلام کند.";
const PASTED = [TITLE, LEAD, P1, P2].join("\n\n");

const mockGemini = (payload, ok = true) => { globalThis.fetch = async () => ({
  ok, status: ok ? 200 : 503, text: async () => "err",
  json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] }, finishReason: "STOP" }] })
}); };
const env = { GEMINI_API_KEY: "test" };

test("نگهبان امانت‌داری متن بازنویسی‌شده را رد و متن عیناً حفظ‌شده را می‌پذیرد", () => {
  assert.equal(bodyPreserved(PASTED, P1 + "\n\n" + P2), true);
  assert.equal(bodyPreserved(PASTED, "متنی کاملاً متفاوت که مدل خودش ساخته و هیچ بخشی از آن در ورودی نیست و بلند است"), false);
});

test("تفکیک ساده: تیتر، لید و متن", () => {
  const f = heuristicSplit(PASTED);
  assert.equal(f.title, TITLE);
  assert.equal(f.lead, LEAD);
  assert.ok(f.body.includes(P1) && f.body.includes(P2));
  assert.ok(f.seo_title.length <= 60 && f.meta_description.length <= 155);
});

test("تفکیک هوشمند فیلدها را پر می‌کند و سقف سئو و متا رعایت می‌شود", async () => {
  mockGemini({ kicker: "بانک و شهروند", title: TITLE, lead: LEAD, body: P1 + "\n\n" + P2, seo_title: "ع".repeat(90), meta_description: "م".repeat(300), author_name: "", author_title: "", references_text: "", image_queries: ["bank transfer receipt", "شعبه بانک"], image_alt: "شعبه بانک" });
  const r = await splitPastedArticle(env, PASTED);
  assert.equal(r.ok, true);
  assert.equal(r.fields.method, "ai");
  assert.equal(r.fields.kicker, "بانک و شهروند");
  assert.ok(r.fields.seo_title.length <= 60);
  assert.ok(r.fields.meta_description.length <= 155);
  assert.equal(r.fields.image_queries.length, 2);
});

test("اگر مدل متن را بازنویسی کند رد می‌شود و تفکیک ساده با یادداشت برمی‌گردد", async () => {
  mockGemini({ kicker: "ک", title: TITLE, lead: LEAD, body: "این متن را مدل از خودش نوشته است و در ورودی نبود و باید رد شود چون امانت متن را نگه نمی‌دارد", seo_title: "s", meta_description: "m", image_queries: [] });
  const r = await splitPastedArticle(env, PASTED);
  assert.equal(r.ok, true);
  assert.equal(r.fields.method, "heuristic");
  assert.match(r.note, /همخوان نبود/);
  assert.ok(r.fields.body.includes(P1));
});

test("خطای مدل تفکیک ساده را با یادداشت می‌دهد و متن کوتاه خطا می‌دهد", async () => {
  mockGemini({}, false);
  const r = await splitPastedArticle(env, PASTED);
  assert.equal(r.ok, true);
  assert.match(r.note, /تفکیک هوشمند در دسترس نبود/);
  assert.equal((await splitPastedArticle(env, "کوتاه")).ok, false);
});

test("کادر چسباندن و فراخوانی مسیر تفکیک در فرم ثبت دستی خبر هست", () => {
  assert.match(PANEL_HTML, /راه اول — چسباندن مطلب و تفکیک خودکار فیلدها/);
  assert.match(PANEL_HTML, /راه دوم — ثبت دستی فیلد به فیلد/);
  assert.match(PANEL_HTML, /دو راه برای ثبت دستی خبر/);
  assert.match(PANEL_HTML, /\/api\/articles\/split-fields/);
  assert.match(PANEL_HTML, /action:"attach_image",article_id:articleId/);
});
