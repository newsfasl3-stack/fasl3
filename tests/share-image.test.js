import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  shareImagePath,
  shareImageVersion,
  coverSourceUrl,
  imageDimensions,
  handleShareImage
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

test("نشانی منبع جلد: نسبی و دامنه قدیمی به دامنه رسمی، بیرونی HTTPS همان", () => {
  assert.equal(coverSourceUrl("/media/a.jpg"), "https://faslesevom.ir/media/a.jpg");
  assert.equal(coverSourceUrl("https://dlf.ir/media/a.jpg"), "https://faslesevom.ir/media/a.jpg");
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

test("مسیر اشتراک با تبدیل موفق، خروجی برنددار ۱۲۰۰×۶۳۰ می‌دهد و طرح داخل برش مرکزی واتس‌اپ است", async () => {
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
  assert.equal(calls[0].url, "https://faslesevom.ir/share-canvas.jpg?v=2");
  assert.equal(calls[0].options.cf.image.width, 1200);
  assert.equal(calls[0].options.cf.image.height, 630);
  // طرح کوچک‌شده وسط بوم ۱۲۰۰×۶۳۰: نوار پیش‌نمایش واتس‌اپ حدود ۳٫۶:۱
  // از مرکز برش می‌زند (ارتفاع برش ۳۳۳، از ۱۴۸ تا ۴۸۲) و کل طرح باید
  // داخل همین ناحیه امن بماند تا لوگو و نکته‌ها بریده نشوند.
  const design = calls[0].options.cf.image.draw[0];
  assert.deepEqual(
    { width: design.width, height: design.height, top: design.top, left: design.left },
    { width: 620, height: 326, top: 152, left: 290 }
  );
  const cropHeight = 1200 / 3.6;
  const cropTop = (630 - cropHeight) / 2;
  assert.ok(design.top >= cropTop && design.top + design.height <= cropTop + cropHeight,
    "طرح باید داخل برش مرکزی ۳٫۶:۱ واتس‌اپ بماند");
  assert.equal(calls[0].options.cf.image.draw[2].url, "https://faslesevom.ir/share-frame-overlay.png?v=4");
  assert.match(calls[0].options.cf.image.draw[3].url, /share-text\/test-article\.png/);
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

test("پوشش قالب اشتراک در public هست و PNG شفاف ۱۲۰۰×۶۳۰ است", () => {
  const path = new URL("../public/share-frame-overlay.png", import.meta.url);
  assert.ok(existsSync(path), "public/share-frame-overlay.png باید وجود داشته باشد");
  const buf = readFileSync(path);
  assert.deepEqual(imageDimensions(new Uint8Array(buf)), { width: 1200, height: 630 });
  assert.ok(buf.length < 300 * 1024, `share-overlay.png باید زیر ۳۰۰ کیلوبایت باشد (الان ${buf.length} بایت)`);
});

test("بوم اشتراک در public هست و ۱۲۰۰×۶۳۰ است", () => {
  const path = new URL("../public/share-canvas.jpg", import.meta.url);
  assert.ok(existsSync(path), "public/share-canvas.jpg باید وجود داشته باشد");
  const buf = readFileSync(path);
  assert.deepEqual(imageDimensions(new Uint8Array(buf)), { width: 1200, height: 630 });
});
