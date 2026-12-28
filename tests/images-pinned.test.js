import test from "node:test";
import assert from "node:assert/strict";
import { evaluate, fetchCommonsFile, buildImageSteps, selectImageTargets, attach, isEditorManualCover, GENERIC_BRANDED_IMAGE } from "../src/images.js";
import { FALLBACK, IMAGE_PLAN } from "../src/image-plan.js";

const makePage = (thumburl) => ({
  title: "File:Courthouse building.jpg",
  imageinfo: [{
    url: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Courthouse_building.jpg",
    thumburl,
    descriptionurl: "https://commons.wikimedia.org/wiki/File:Courthouse_building.jpg",
    size: 500000, width: 2000, height: 1200, mime: "image/jpeg",
    extmetadata: {
      LicenseShortName: { value: "CC BY 4.0" },
      Artist: { value: "Photographer" },
      ImageDescription: { value: "A courthouse building" },
      Categories: { value: "Courthouses" },
      DateTimeOriginal: { value: "2026-12-20 10:00:00" },
    },
  }],
});

const THUMB_HOST = "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Courthouse_building.jpg/1280px-Courthouse_building.jpg";
const UPLOAD_HOST = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Courthouse_building.jpg/1280px-Courthouse_building.jpg";

test("evaluate: بندانگشتی روی thumb.wikimedia.org پذیرفته می‌شود", () => {
  assert.equal(evaluate(makePage(THUMB_HOST), /(?:)/, new Set()), null);
});

test("evaluate: بندانگشتی روی upload.wikimedia.org همچنان پذیرفته می‌شود", () => {
  assert.equal(evaluate(makePage(UPLOAD_HOST), /(?:)/, new Set()), null);
});

test("evaluate: بندانگشتی روی میزبان دیگر رد می‌شود", () => {
  assert.equal(evaluate(makePage("https://example.com/thumb.jpg"), /(?:)/, new Set()), "no_thumb");
  assert.equal(evaluate(makePage(null), /(?:)/, new Set()), "no_thumb");
});

test("fetchCommonsFile: فایل دقیق را با عنوان صفحه برمی‌گرداند", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let seenUrl = null;
  globalThis.fetch = async (url) => {
    seenUrl = String(url);
    return { ok: true, json: async () => ({ query: { pages: [makePage(THUMB_HOST)] } }) };
  };
  const page = await fetchCommonsFile("https://commons.wikimedia.org/wiki/File:Courthouse_building.jpg");
  assert.equal(page.title, "File:Courthouse building.jpg");
  assert.equal(new URL(seenUrl).searchParams.get("titles"), "File:Courthouse_building.jpg");
});

test("fetchCommonsFile: نشانی غیرکامنی یا فایل ناموجود null می‌دهد", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  assert.equal(await fetchCommonsFile("https://example.com/wiki/File:X.jpg"), null);
  assert.equal(await fetchCommonsFile("not a url"), null);
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ query: { pages: [{ missing: true }] } }) });
  assert.equal(await fetchCommonsFile("https://commons.wikimedia.org/wiki/File:Missing.jpg"), null);
});

test("fetchCommonsFile: پاسخ ناموفق Commons خطا می‌دهد", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => ({ ok: false, status: 503 });
  await assert.rejects(fetchCommonsFile("https://commons.wikimedia.org/wiki/File:X.jpg"), /503/);
});

const SEARCH_ENTRY = [["alt search", ["court"], ["courthouse"]]];
const PIN = "https://commons.wikimedia.org/wiki/File:Pinned.jpg";

test("buildImageSteps: ورودی پین‌شده فقط یک گام پین می‌سازد و FALLBACK ندارد", () => {
  const steps = buildImageSteps([{ pin: PIN, alt: "تصویر آرشیوی دادگاه" }], FALLBACK);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].pin, PIN);
  assert.equal(steps[0].alt, "تصویر آرشیوی دادگاه");
  assert.equal(steps[0].re, undefined);
});

test("buildImageSteps: ورودی جست‌وجویی گام‌های جست‌وجو به‌علاوه FALLBACK می‌سازد", () => {
  const steps = buildImageSteps(SEARCH_ENTRY, FALLBACK);
  assert.ok(steps.length > 1);
  assert.ok(steps.every((s) => !s.pin));
  assert.ok(steps.some((s) => s.q === "courthouse"));
});

test("buildImageSteps: ورودی مخلوط، پین را اول می‌آورد و FALLBACK ندارد", () => {
  const steps = buildImageSteps([{ pin: PIN, alt: "پین" }, ...SEARCH_ENTRY], FALLBACK);
  assert.equal(steps.length, 2);
  assert.equal(steps[0].pin, PIN);
  assert.equal(steps[1].q, "courthouse");
});

const planFor = (entries) => entries;
const row = (id, image_url, image_source_url) => ({
  id, title: "t", slug: "s", lead: "l", body: "b", status: "published",
  seo_title: null, meta_description: null, image_url, image_alt: null,
  image_credit: null, image_license: null, image_source_url,
});

test("selectImageTargets: بی‌عکس داخل برنامه می‌آید، بی‌برنامه نمی‌آید", () => {
  const plan = planFor({ "a": SEARCH_ENTRY, "b": SEARCH_ENTRY });
  const targets = selectImageTargets([row("a", null, null), row("c", null, null)], plan);
  assert.deepEqual(targets.map((r) => r.id), ["a"]);
});

test("selectImageTargets: عکس موجود هرگز با پین قدیمی جایگزین نمی‌شود", () => {
  const plan = planFor({
    "a": SEARCH_ENTRY,
    "b": [{ pin: PIN, alt: "x" }],
    "c": [{ pin: PIN, alt: "x" }],
  });
  const targets = selectImageTargets([
    row("a", "https://faslesevom.ir/media/x.jpg", "https://commons.wikimedia.org/wiki/File:Old.jpg"),
    row("b", "https://faslesevom.ir/media/x.jpg", PIN),
    row("c", "https://faslesevom.ir/media/x.jpg", "https://commons.wikimedia.org/wiki/File:Old.jpg"),
  ], plan);
  assert.deepEqual(targets, []);
});

test("تغییر عکس دستی دبیر روی خبر پین‌شده از چرخه تصویر جان سالم می‌برد", () => {
  const manual = {
    ...row("restored-education-02", "https://faslesevom.ir/media/articles/restored-education-02/editor.jpg", "https://faslesevom.ir/media/articles/restored-education-02/editor.jpg"),
    image_license: "عکس پیوست‌شده توسط دبیر",
    image_credit: "شهرام مختاری",
  };
  assert.equal(isEditorManualCover(manual), true);
  // پین قدیمی همین خبر در IMAGE_PLAN هست؛ بااین‌حال هدف چرخه نمی‌شود.
  assert.ok(IMAGE_PLAN["restored-education-02"].some((x) => x.pin));
  assert.deepEqual(selectImageTargets([manual], IMAGE_PLAN), []);
});

test("selectImageTargets: پین فقط جای‌نگهدار عمومی را پر می‌کند، نه عکس واقعی را", () => {
  const plan = planFor({ "g": [{ pin: PIN, alt: "x" }] });
  const generic = row("g", GENERIC_BRANDED_IMAGE.imageUrl, GENERIC_BRANDED_IMAGE.sourceUrl);
  assert.deepEqual(selectImageTargets([generic], plan).map((r) => r.id), ["g"]);
  const real = row("g", "https://faslesevom.ir/media/real.jpg", "https://example.com/real.jpg");
  assert.deepEqual(selectImageTargets([real], plan), []);
});

test("selectImageTargets: خبر منتشرشده با جلد لوگو و بی‌پین هم هدف نجات است", () => {
  // رگرسیون بندر بیروت/کالابرگ: منتشرشده + og-image + بدون پین = هدف.
  const logo = row("beirut", GENERIC_BRANDED_IMAGE.imageUrl, GENERIC_BRANDED_IMAGE.sourceUrl);
  const logoRelative = row("kalabarg", "/og-image.jpg", "/og-image.jpg");
  assert.deepEqual(selectImageTargets([logo, logoRelative], {}).map((r) => r.id), ["beirut", "kalabarg"]);
});

test("اظهارنامه رسمی: پین پاکت روسی حذف شده و جلد مرتبط با مهاجرت برنمی‌گردد", () => {
  assert.equal(IMAGE_PLAN["restored-education-08"], undefined);
  const targets = selectImageTargets([
    row("restored-education-08", "https://a.storyblok.com/f/252228/1920x1080/7df77aa030/what-you-should-say-in-your-resignation-letter.jpg", "https://a.storyblok.com/f/252228/1920x1080/7df77aa030/what-you-should-say-in-your-resignation-letter.jpg"),
  ], IMAGE_PLAN);
  assert.deepEqual(targets, []);
});

function fakeDb() {
  const stmts = [];
  return {
    stmts,
    prepare(sql) {
      return {
        bind(...args) {
          const stmt = { sql, args };
          stmt.first = async () => ({ n: 3 });
          stmt.run = async () => ({});
          return stmt;
        },
      };
    },
    async batch(list) { stmts.push(...list); return list.map(() => ({})); },
  };
}

const candidate = {
  title: "File:Courthouse building.jpg",
  imageinfo: [{
    url: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Courthouse_building.jpg",
    thumburl: THUMB_HOST,
    descriptionurl: "https://commons.wikimedia.org/wiki/File:Courthouse_building.jpg",
    size: 500000, width: 2000, height: 1200, mime: "image/jpeg",
    extmetadata: {
      LicenseShortName: { value: "CC BY 4.0" },
      Artist: { value: "Photographer" },
    },
  }],
};
const file = { mime: "image/jpeg", bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]) };
const baseArticle = {
  id: "rights-01", title: "عنوان", slug: "slug", lead: "لید", body: "متن",
  status: "published", seo_title: null, meta_description: null,
  image_url: null, image_alt: null, image_credit: null, image_license: null, image_source_url: null,
};

test("attach: خبر بی‌عکس فقط ردیف خودکار قدیمی را پاک می‌کند، نه دستی را", async () => {
  const db = fakeDb();
  const result = await attach({ DB: db }, { ...baseArticle }, candidate, file, "تصویر آرشیوی دادگاه");
  assert.match(result.imageUrl, /^https:\/\/faslesevom\.ir\/media\/articles\/rights-01\//);
  assert.equal(result.file, "File:Courthouse building.jpg");
  assert.equal(result.license, "CC BY 4.0");
  assert.ok(db.stmts.some((s) => s.sql === "DELETE FROM article_images WHERE article_id=? AND created_by IS NULL"));
  assert.ok(db.stmts.some((s) => s.sql.startsWith("INSERT INTO article_images")));
  const audit = db.stmts.find((s) => s.sql.includes("audit_logs"));
  assert.equal(JSON.parse(audit.args[2]).replaced, undefined);
});

test("attach: جایگزینی عکس، ردیف قدیمی را حذف می‌کند و replaced را ثبت می‌کند", async () => {
  const db = fakeDb();
  const article = { ...baseArticle, image_url: "https://faslesevom.ir/media/articles/rights-01/old.jpg", image_source_url: "https://commons.wikimedia.org/wiki/File:Old.jpg" };
  const result = await attach({ DB: db }, article, candidate, file, "تصویر آرشیوی دادگاه");
  assert.match(result.imageUrl, /^https:\/\/faslesevom\.ir\/media\/articles\/rights-01\//);
  assert.ok(db.stmts[0].sql.startsWith("DELETE FROM article_image_chunks"));
  assert.equal(db.stmts[1].sql, "DELETE FROM article_images WHERE article_id=? AND created_by IS NULL");
  assert.deepEqual(db.stmts[1].args, ["rights-01"]);
  const audit = db.stmts.find((s) => s.sql.includes("audit_logs"));
  assert.equal(JSON.parse(audit.args[2]).replaced, true);
});
