import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

// اسکرین‌شات شهرام (۲۲ آذر ۱۴۰۵): فهرست شماره‌دار سوژه‌های رادار فقط
// برچسب جغرافیا/اهمیت/منابع مشابه داشت و تاریخ خبر فقط داخل جزئیات
// پنهان بود. دستور: «زیر هر خبر ساعت و تاریخ شمسی خبر هم درج شود».

test("radar headline card shows Shamsi date and time under the badges", () => {
  assert.ok(panel.includes('var when=item.published_at?("انتشار منبع: "+fdateTime(item.published_at)):(item.discovered_at?("ورود به رادار: "+fdateTime(item.discovered_at)):"")'));
  assert.ok(panel.includes('if(when)card.appendChild(h("div",{class:"meta",style:"margin-top:8px"},[when]))'));
});

test("source time is preferred and radar-entry time is labelled honestly", () => {
  // زمان منبع با برچسب «انتشار منبع» و نبود آن با «ورود به رادار»؛
  // زمان ورود هرگز به‌جای زمان انتشار منبع جا زده نمی‌شود.
  assert.ok(panel.includes('"انتشار منبع: "+fdateTime(item.published_at)'));
  assert.ok(panel.includes('"ورود به رادار: "+fdateTime(item.discovered_at)'));
  assert.ok(!panel.includes('"انتشار منبع: "+fdate('));
  assert.ok(!panel.includes('"ورود به رادار: "+fdate('));
});

test("sibling subject and article lists show date with time, not date alone", () => {
  assert.ok(panel.includes('"ثبت: "+fdateTime(item.created_at)'));
  assert.ok(panel.includes('"ثبت: "+fdateTime(a.created_at)'));
  assert.ok(panel.includes('"از "+fdateTime(it.waitingSince||a.updated_at||a.created_at)'));
  assert.ok(!panel.includes('"ثبت: "+fdate('));
});

test("fdateTime renders Jalali date and Tehran time with Persian digits", () => {
  assert.ok(panel.includes('function fdateTime(s){try{return new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext",{calendar:"persian",numberingSystem:"arabext",timeZone:"Asia/Tehran",dateStyle:"long",timeStyle:"short"})'));
  const fmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext", {
    calendar: "persian",
    numberingSystem: "arabext",
    timeZone: "Asia/Tehran",
    dateStyle: "long",
    timeStyle: "short",
  });
  // 2026-12-13T11:46:00Z = 15:16 Asia/Tehran = ۲۲ آذر ۱۴۰۵
  assert.equal(fmt.format(new Date("2026-12-13T11:46:00Z")), "۲۲ آذر ۱۴۰۵ ساعت ۱۵:۱۶");
});
