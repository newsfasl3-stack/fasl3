import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const ideas = panel.slice(panel.indexOf("function ideasView(box)"), panel.indexOf("function ideaCreateView(box)"));

test("subjects list explains what subject files are and how production starts", () => {
  assert.ok(ideas.includes("این فهرست پرونده سوژه‌هاست"));
  assert.ok(ideas.includes("دستی ثبت یا از رادار تریاژ شده‌اند"));
  assert.ok(ideas.includes("تأیید سوژه و شروع تولید خبر"));
  assert.ok(ideas.includes("ویرایش خبر و انتشار پس از آماده‌شدن پیش‌نویس"));
});

test("subjects list defaults to awaiting-decision with glossed status labels, values unchanged", () => {
  assert.ok(ideas.includes('st.value=(S.page&&S.page.status)||"open"'));
  assert.ok(ideas.includes("در انتظار تصمیم (بدون تصمیم و در حال بررسی)"));
  assert.ok(ideas.includes("همه وضعیت‌ها (نمایش همه پرونده‌ها)"));
  for (const gloss of ["در انتظار تصمیم — هنوز تصمیمی گرفته نشده", "پذیرفته‌شده — تولید خبر شروع شده است", "ردشده — تولید نمی‌شود"]) {
    assert.ok(ideas.includes(gloss), gloss);
  }
  // option values still come from ST keys / "open" / "" — API contract untouched
  assert.match(ideas, /Object\.keys\(ST\)\.map\(function\(k\)\{return h\("option",\{value:k\}/);
});

test("workflow steps read as a status indicator, not buttons, with the next action named", () => {
  assert.ok(panel.includes("این سه خانه نشانگر وضعیت‌اند، دکمه نیستند"));
  assert.ok(panel.includes("تولید خبر شروع نشده و ویرایش و انتشار هنوز ممکن نیست"));
});
