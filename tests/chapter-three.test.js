import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { renderChapterThree } from "../src/home.js";

const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");

const request = { url: "https://faslesevom.ir/chapter-three" };

test("«بیشتر بخوانید» در نوار بالای صفحه به صفحه مستقل فصل سوم می‌رود، نه به آرشیو بخش", () => {
  assert.match(home, /فصل سوم قانون اساسی؛ حقوق ملت <a href="\/chapter-three">بیشتر بخوانید<\/a>/);
  assert.doesNotMatch(home, /فصل سوم قانون اساسی؛ حقوق ملت <a href="\/desk\/rights">بیشتر بخوانید<\/a>/);
});

test("منوی «بیشتر» در ناوبری پایین به صفحه فصل سوم پیوند دارد", () => {
  assert.match(home, /<a href="\/chapter-three">فصل سوم قانون اساسی<\/a>/);
});

test("مسیر /chapter-three در ورکر ثبت شده است", () => {
  assert.match(worker, /renderChapterThree/);
  assert.match(worker, /pathname === "\/chapter-three"/);
});

test("صفحه فصل سوم همه ۲۴ اصل (۱۹ تا ۴۲) را نشان می‌دهد", async () => {
  const response = renderChapterThree(request);
  assert.equal(response.status, 200);
  const html = await response.text();
  for (const n of ["۱۹", "۲۰", "۲۱", "۲۲", "۲۳", "۲۴", "۲۵", "۲۶", "۲۷", "۲۸", "۲۹", "۳۰", "۳۱", "۳۲", "۳۳", "۳۴", "۳۵", "۳۶", "۳۷", "۳۸", "۳۹", "۴۰", "۴۱", "۴۲"]) {
    assert.match(html, new RegExp("اصل " + n + " —"));
  }
  assert.match(html, /فصل سوم قانون اساسی؛ حقوق ملت/);
});

test("متن رسمی اصول دقیق است (اصل ۲۳ با «قرار داد»، اصل ۳۴ دادخواهی، اصل ۳۷ برائت)", async () => {
  const html = await renderChapterThree(request).text();
  assert.match(html, /تفتیش عقاید ممنوع است و هیچ‌کس را نمی‌توان به صرف داشتن عقیده‌ای مورد تعرض و مواخذه قرار داد\./);
  assert.match(html, /دادخواهی حق مسلم هر فرد است/);
  assert.match(html, /اصل، برائت است و هیچ‌کس از نظر قانون مجرم شناخته نمی‌شود/);
  assert.match(html, /دولت موظف است وسایل آموزش و پرورش رایگان را برای همه ملت تا پایان دوره متوسطه فراهم سازد/);
});

test("هر اصل یک توضیح ساده به زبان مردم دارد و منبع متن اصول ذکر شده است", async () => {
  const html = await renderChapterThree(request).text();
  assert.equal((html.match(/به زبان ساده:/g) || []).length, 24);
  assert.match(html, /منبع متن اصول:/);
  assert.match(html, /قانون اساسی جمهوری اسلامی ایران، فصل سوم \(حقوق ملت\)، اصول ۱۹ تا ۴۲/);
});
