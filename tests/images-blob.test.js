import test from "node:test";
import assert from "node:assert/strict";
import { bytesToArrayBuffer, storedImageToBytes, commonsFileUrl, mediaStorageKey } from "../src/images.js";

const JPEG_HEAD = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);

test("bytesToArrayBuffer: برش دقیق بافر Uint8Array را برمی‌گرداند", () => {
  const buf = bytesToArrayBuffer(JPEG_HEAD);
  assert.ok(buf instanceof ArrayBuffer);
  assert.equal(buf.byteLength, JPEG_HEAD.length);
  assert.deepEqual(new Uint8Array(buf), JPEG_HEAD);
});

test("bytesToArrayBuffer: نمای جزئی از بافر بزرگ‌تر را درست برش می‌زند", () => {
  const backing = new ArrayBuffer(20);
  new Uint8Array(backing).set(JPEG_HEAD, 5);
  const view = new Uint8Array(backing, 5, JPEG_HEAD.length);
  const buf = bytesToArrayBuffer(view);
  assert.equal(buf.byteLength, JPEG_HEAD.length);
  assert.deepEqual(new Uint8Array(buf), JPEG_HEAD);
});

test("bytesToArrayBuffer: ورودی خالی یا نامعتبر null می‌دهد", () => {
  assert.equal(bytesToArrayBuffer(null), null);
  assert.equal(bytesToArrayBuffer(undefined), null);
  assert.equal(bytesToArrayBuffer(new Uint8Array(0)), null);
  assert.equal(bytesToArrayBuffer(new ArrayBuffer(0)), null);
  assert.equal(bytesToArrayBuffer("255,216"), null);
});

test("storedImageToBytes: آرایه اعداد D1 را به بایت JPEG برمی‌گرداند", () => {
  const bytes = storedImageToBytes([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
  assert.ok(bytes instanceof Uint8Array);
  assert.deepEqual(bytes, JPEG_HEAD);
  assert.equal(bytes[0], 0xff);
  assert.equal(bytes[1], 0xd8);
  assert.equal(bytes[2], 0xff);
});

test("storedImageToBytes: ArrayBuffer و Uint8Array را بی‌تغییر نگه می‌دارد", () => {
  assert.deepEqual(storedImageToBytes(JPEG_HEAD.buffer.slice(0)), JPEG_HEAD);
  assert.deepEqual(storedImageToBytes(JPEG_HEAD), JPEG_HEAD);
});

test("storedImageToBytes: داده خالی یا نامعتبر null می‌دهد تا 404 برگردد", () => {
  assert.equal(storedImageToBytes(null), null);
  assert.equal(storedImageToBytes(undefined), null);
  assert.equal(storedImageToBytes([]), null);
  assert.equal(storedImageToBytes(new Uint8Array(0)), null);
  assert.equal(storedImageToBytes(new ArrayBuffer(0)), null);
});

test("commonsFileUrl: صفحه پرونده کامنز را به Special:FilePath با عرض ۱۲۸۰ تبدیل می‌کند", () => {
  assert.equal(
    commonsFileUrl("https://commons.wikimedia.org/wiki/File:Gavkhouni_wetland.jpg"),
    "https://commons.wikimedia.org/wiki/Special:FilePath/Gavkhouni_wetland.jpg?width=1280"
  );
  assert.equal(
    commonsFileUrl("https://commons.wikimedia.org/wiki/File:Example%20File.jpg"),
    "https://commons.wikimedia.org/wiki/Special:FilePath/Example%20File.jpg?width=1280"
  );
});

test("commonsFileUrl: نشانی غیرکامنی یا نامعتبر null می‌دهد", () => {
  assert.equal(commonsFileUrl(null), null);
  assert.equal(commonsFileUrl(""), null);
  assert.equal(commonsFileUrl("https://faslesevom.ir/media/articles/x.jpg"), null);
  assert.equal(commonsFileUrl("https://commons.wikimedia.org/wiki/Main_Page"), null);
});

test("mediaStorageKey: کلید را از نشانی دامنه تازه برمی‌گرداند", () => {
  assert.equal(mediaStorageKey("https://faslesevom.ir/media/articles/rights-01/a.jpg"), "articles/rights-01/a.jpg");
});

test("mediaStorageKey: نشانی دامنه پیشین (dlf.ir) را هم می‌پذیرد", () => {
  assert.equal(mediaStorageKey("https://dlf.ir/media/articles/rights-01/old.jpg"), "articles/rights-01/old.jpg");
});

test("mediaStorageKey: نشانی غیررسانه‌ای یا خالی null می‌دهد", () => {
  assert.equal(mediaStorageKey(null), null);
  assert.equal(mediaStorageKey(""), null);
  assert.equal(mediaStorageKey("https://commons.wikimedia.org/wiki/File:X.jpg"), null);
  assert.equal(mediaStorageKey("https://faslesevom.ir/news/slug"), null);
  assert.equal(mediaStorageKey("https://faslesevom.ir/media/"), null);
});
