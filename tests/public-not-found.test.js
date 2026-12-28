import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

test("مسیر عمومی ناشناخته ۴۰۴ خوانا می‌گیرد، نه ۴۰۱ احراز هویت", async () => {
  const response = await worker.fetch(new Request("https://faslesevom.ir/no-such-page"), {}, { waitUntil() {} });
  assert.equal(response.status, 404);
  assert.match(response.headers.get("content-type"), /text\/html/);
  const body = await response.text();
  assert.match(body, /صفحه پیدا نشد/);
  assert.match(body, /href="\/"/);
});

test("نشانی /search به جست‌وجوی صفحه اصلی می‌رود", async () => {
  const response = await worker.fetch(
    new Request("https://faslesevom.ir/search?q=" + encodeURIComponent("قرارداد")),
    {},
    { waitUntil() {} }
  );
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("location"), "https://faslesevom.ir/?q=" + encodeURIComponent("قرارداد"));
});
