import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("publish success shows a dismissible card with headline and view button, no raw URL", () => {
  assert.ok(panel.includes("function publishSuccessCard(title,slug)"));
  assert.ok(panel.includes('"خبر منتشر شد"'));
  assert.ok(panel.includes('"مشاهده خبر منتشرشده"'));
  assert.ok(panel.includes("publish-success-dismiss"));
  // هیچ نشانی خامی به‌عنوان متن پیوند نمایش داده نمی‌شود
  assert.ok(!panel.includes('["https://faslesevom.ir/news/"+slug]'));
  assert.ok(!panel.includes('showFeedback("خبر با موفقیت منتشر شد: https://'));
  // هر دو فهرست (خبرها و منتظر تأیید انتشار) از کارت موفقیت استفاده می‌کنند
  assert.equal(panel.split("appendChild(publishSuccessCard(title,slug))").length - 1, 2);
  assert.ok(panel.includes('setNotice("خبر منتشر شد",slug,a.title)'));
});

test("faText keeps Latin digits inside URLs and converts digits elsewhere", () => {
  const match = panel.match(/function faText\(v\)\{.*?\}\n/);
  assert.ok(match, "faText definition found");
  const faText = new Function(`${match[0]}; return faText;`)();
  assert.equal(
    faText("خبر 12 منتشر شد: https://faslesevom.ir/news/draft-7906e25e-bafc"),
    "خبر ۱۲ منتشر شد: https://faslesevom.ir/news/draft-7906e25e-bafc",
  );
  assert.equal(faText("250 واژه"), "۲۵۰ واژه");
});
