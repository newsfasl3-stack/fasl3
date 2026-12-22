import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  shareImagePath,
  shareImageVersion,
  coverSourceUrl,
  imageDimensions,
  handleShareImage,
  shareCardTextSvg
} from "../src/share-image.js";

// JPEG حداقلی با نشانگر SOF0 و ابعاد داده‌شده، برای آزمون تشخیص ابعاد.
function fakeJpeg(width, height) {
  return new Uint8Array([
    0xff, 0xd8,
    0xff, 0xc0, 0x00, 0x11, 0x08,
    (height >> 8) & 0xff, height & 0xff,
    (width >> 8) & 0xff, width & 0xff,
    0x03, 0x01, 0x22, 0x00, 0x02, 0x11, 0x01, 0x03, 0x11, 0x01,
    0xff, 0xd9
  ]);
}

const mockEnv = (article) => ({
  DB: {
    prepare: () => ({
      bind: () => ({ first: async () => article })
    })
  }
});

test("نشانی تصویر اشتراک از اسلاگ و نسخه عکس ساخته می‌شود و با تغییر عکس عوض می‌شود", () => {
  const a = { slug: "test-article", image_url: "https://faslesevom.ir/media/a.jpg", updated_at: "2026-12-14T10:00:00Z" };
  const b = { ...a, image_url: "https://faslesevom.ir/media/b.jpg" };
  assert.match(shareImagePath(a), /^\/share\/test-article\.jpg\?v=[a-z0-9]+$/);
  assert.notEqual(shareImagePath(a), shareImagePath(b));
  assert.equal(shareImageVersion(a.image_url, a.updated_at), shareImageVersion(a.image_url, a.updated_at));
});

test("خبر بی‌عکس یا با تصویر عمومی سایت تصویر اشتراک جدا ندارد", () => {
  assert.equal(shareImagePath({ slug: "x", image_url: "" }), null);
  assert.equal(shareImagePath({ slug: "x", image_url: "https://faslesevom.ir/og-image.jpg" }), null);
  assert.equal(shareImagePath({ slug: "x", image_url: "/og-image.jpg?v=6" }), null);
});

test("نشانی منبع جلد: نسبی به دامنه رسمی، بیرونی HTTPS همان", () => {
  assert.equal(coverSourceUrl("/media/a.jpg"), "https://faslesevom.ir/media/a.jpg");
  assert.equal(
    coverSourceUrl("https://upload.wikimedia.org/wikipedia/commons/a.jpg"),
    "https://upload.wikimedia.org/wikipedia/commons/a.jpg"
  );
  assert.equal(coverSourceUrl("http://example.com/a.jpg"), null);
  assert.equal(coverSourceUrl(""), null);
});

test("ابعاد JPEG و PNG از بایت‌ها خوانده می‌شود", () => {
  assert.deepEqual(imageDimensions(fakeJpeg(1200, 630)), { width: 1200, height: 630 });
  const png = new Uint8Array(24);
  png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0);
  new DataView(png.buffer).setUint32(16, 1200);
  new DataView(png.buffer).setUint32(20, 630);
  assert.deepEqual(imageDimensions(png), { width: 1200, height: 630 });
  assert.equal(imageDimensions(new Uint8Array([1, 2, 3])), null);
});

test("مسیر اشتراک با تبدیل موفق، خروجی برنددار ۱۲۰۰×۶۳۰ پیش‌نمایش بزرگ می‌دهد", async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return new Response(fakeJpeg(1200, 630), { headers: { "content-type": "image/jpeg" } });
  };
  const env = mockEnv({ slug: "test-article", image_url: "https://faslesevom.ir/media/a.jpg" });
  const response = await handleShareImage({ method: "GET" }, env, "test-article", fetchImpl);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-share-branded"), "1");
  assert.match(response.headers.get("cache-control"), /immutable/);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://faslesevom.ir/share-template-full.jpg?v=1");
  assert.equal(calls[0].options.cf.image.width, 1200);
  assert.equal(calls[0].options.cf.image.height, 630);
  // قاب ۱۲۰۰×۶۳۰ (۱٫۹۱:۱) پیش‌نمایش بزرگ واتس‌اپ را فعال می‌کند؛ قالب
  // تازه ۳:۱ تمام‌عرض وسط بوم است تا هدر و فوتر داخل برش مرکزی حدود ۳:۱
  // واتس‌اپ (ناحیه امن y=۱۱۵ تا ۵۱۵) بمانند و پس‌زمینه تا لبه‌ها ادامه دارد.
  const photo = calls[0].options.cf.image.draw[0];
  assert.deepEqual(
    { width: photo.width, height: photo.height, top: photo.top, left: photo.left },
    { width: 374, height: 263, top: 213, left: 38 }
  );
  assert.equal(calls[0].options.cf.image.draw[1].url, "https://faslesevom.ir/share-overlay-full.png?v=1");
  // طرح تمام‌عرض و لبه‌به‌لبه است: پوشش از x=۰ با عرض کامل ۱۲۰۰ می‌نشیند
  // و هیچ حاشیه جانبی/نوار خالی دو طرف ندارد.
  assert.deepEqual(
    { width: calls[0].options.cf.image.draw[1].width, left: calls[0].options.cf.image.draw[1].left },
    { width: 1200, left: 0 }
  );
  assert.match(calls[0].options.cf.image.draw[2].url, /share-text\/test-article\.png/);
});

test("اگر تبدیل اعمال نشود، عکس تمیز جلد با کش کوتاه برگردانده می‌شود", async () => {
  let call = 0;
  const fetchImpl = async () => {
    call++;
    // پاسخ نخست ابعاد اصلی را دارد (تبدیل اعمال نشده)، دوم عکس تمیز است.
    return new Response(fakeJpeg(800, 450), { headers: { "content-type": "image/jpeg" } });
  };
  const env = mockEnv({ slug: "test-article", image_url: "https://faslesevom.ir/media/a.jpg" });
  const response = await handleShareImage({ method: "GET" }, env, "test-article", fetchImpl);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-share-branded"), "0");
  assert.match(response.headers.get("cache-control"), /max-age=3600/);
  assert.equal(call, 3);
});

test("خبر ناموجود یا بی‌عکس ۴۰۴ می‌دهد", async () => {
  const fetchImpl = async () => { throw new Error("نباید صدا زده شود"); };
  assert.equal((await handleShareImage({ method: "GET" }, mockEnv(null), "nope", fetchImpl)).status, 404);
  assert.equal(
    (await handleShareImage({ method: "GET" }, mockEnv({ slug: "x", image_url: "" }), "x", fetchImpl)).status,
    404
  );
});

test("پوشش قالب بلند اشتراک در public هست و PNG شفاف ۱۲۰۰×۶۳۰ است", () => {
  const path = new URL("../public/share-overlay-full.png", import.meta.url);
  assert.ok(existsSync(path), "public/share-overlay-full.png باید وجود داشته باشد");
  const buf = readFileSync(path);
  assert.deepEqual(imageDimensions(new Uint8Array(buf)), { width: 1200, height: 630 });
  assert.ok(buf.length < 300 * 1024, `share-overlay-full.png باید زیر ۳۰۰ کیلوبایت باشد (الان ${buf.length} بایت)`);
});

test("قالب بلند اشتراک در public هست و ۱۲۰۰×۶۳۰ است", () => {
  const path = new URL("../public/share-template-full.jpg", import.meta.url);
  assert.ok(existsSync(path), "public/share-wide-template.jpg باید وجود داشته باشد");
  const buf = readFileSync(path);
  assert.deepEqual(imageDimensions(new Uint8Array(buf)), { width: 1200, height: 630 });
});

test("تیتر بلند داخل بخش سرمه‌ای و زیرتیتر نثر داخل باکس سفید می‌ماند", () => {
  const svg = shareCardTextSvg({
    title: "قانون تسهیل و وکالت؛ ۱۱۲ هزار پذیرفته در پنج سال، عدالت بیشتر شد یا بحران عمیق‌تر؟",
    lead: "پنج سال پس از قانون تسهیل صدور مجوزهای کسب‌وکار، فقط در دو مسیر کانون‌های وکلا و مرکز وکلای قوه قضاییه حدود ۱۱۲ هزار و ۲۶۷ نفر کارآموز وکالت پذیرفته شده‌اند؛ رقمی که قرار بود انحصار را بشکند.",
    production_format: "analytical_report"
  });
  assert.match(svg, /width="1200" height="630"/);
  assert.match(svg, /\.headline\{font-family:Lalezar/, "تیتر قاب اشتراک باید لاله‌زار باشد");
  assert.match(svg, /<text class="headline"/, "خط‌های تیتر باید کلاس لاله‌زار بگیرند");
  assert.match(svg, /text\{font-family:Vazirmatn/, "لید و برچسب باید خوانا و وزیرمتن بمانند");
  assert.doesNotMatch(svg, /scale\(0\.63\)/, "متن نباید با مقیاس کوچک قالب قبلی باشد");
  const texts = [...svg.matchAll(/<text(?: class="headline")? x="(\d+)" y="(\d+)"[^>]*>([^<]*)<\/text>/g)]
    .map((m) => ({ x: Number(m[1]), y: Number(m[2]), text: m[3] }));
  const headline = texts.filter((t) => t.x === 1145 && t.y < 340);
  const lead = texts.filter((t) => t.x === 1145 && t.y >= 340);
  assert.ok(headline.length >= 2 && headline.length <= 3);
  assert.ok(headline.every((t) => t.y >= 220 && t.y <= 335), "تیتر باید داخل بخش سرمه‌ای بماند");
  assert.match(headline.map((t) => t.text).join(" "), /عمیق‌تر؟/);
  assert.ok(lead.length >= 1 && lead.length <= 3);
  assert.ok(lead.every((t) => t.y >= 370 && t.y <= 465), "زیرتیتر باید داخل باکس سفید بماند");
  assert.doesNotMatch(svg, /@Faslsevom/, "نشانی‌ها در خود قالب‌اند و روی آن تکرار نمی‌شوند");
});

test("صفحه ثابت فراخوان از قاب اشتراک با تیتر و لید استفاده می‌کند، نه لوگو", async () => {
  const { STATIC_SHARE_PAGES, COOPERATION_SHARE_IMAGE_PATH } = await import("../src/share-image.js");
  assert.equal(STATIC_SHARE_PAGES.cooperation.image_url, "/cover-cooperation-call.jpg");
  assert.match(COOPERATION_SHARE_IMAGE_PATH, /^\/share\/cooperation\.jpg\?v=/);
  const svg = shareCardTextSvg(STATIC_SHARE_PAGES.cooperation);
  assert.match(svg, /فراخوان همکاری/);
  assert.match(svg, /وکلای جوان/);
  assert.match(svg, /<text class="headline"[^>]*>فراخوان همکاری/, "تیتر فراخوان هم باید لاله‌زار باشد");
  let requested = "";
  const fetchImpl = async (url, init) => {
    requested = String(url);
    assert.match(JSON.stringify(init?.cf?.image?.draw || []), /cover-cooperation-call\.jpg/);
    assert.match(JSON.stringify(init?.cf?.image?.draw || []), /share-text\/cooperation\.png/);
    return new Response(fakeJpeg(1200, 630), { headers: { "content-type": "image/jpeg" } });
  };
  const response = await handleShareImage({ method: "GET" }, { DB: { prepare() { throw new Error("static page must not need DB"); } } }, "cooperation", fetchImpl);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-share-variant"), "card-draw");
  assert.match(requested, /share-template-full\.jpg/);
});
