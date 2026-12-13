import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

// اسکرین‌شات شهرام (۲۲ آذر ۱۴۰۵): لمس «زمان انتشار» انتخابگر بومی iOS را
// میلادی/انگلیسی باز می‌کرد. دستور: «کلیه تقویم‌ها و زمان‌ها شمسی گردد».

function loadHelpers() {
  const start = panel.indexOf("var JALALI_MONTHS=");
  const end = panel.indexOf("function jalaliDateTimePicker");
  assert.ok(start > 0 && end > start, "jalali helpers present");
  const faText = (v) => String(v == null ? "" : v).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  const fa = (n) => faText(n);
  const factory = new Function("fa", "faText",
    panel.slice(start, end) +
    ";return {jalaliPartsFromMs,jalaliToGregorianMs,jalaliMonthDays,tehranOffsetMs,jalaliDateTimeToIso,jalaliDateToIsoDate,jalaliLabel,JALALI_MONTHS};");
  return factory(fa, faText);
}

test("no native Gregorian date/time inputs remain in the panel", () => {
  assert.ok(!panel.includes('type:"datetime-local"'));
  assert.ok(!panel.includes('type:"date"'));
  assert.ok(!panel.includes('type:"time"'));
  assert.ok(panel.includes('scheduled=jalaliDateTimePicker({withTime:true,requireFuture:true'));
  assert.ok(panel.includes('due=jalaliDateTimePicker({withTime:false'));
});

test("Jalali to ISO uses Tehran wall time", () => {
  const j = loadHelpers();
  // ۲۲ آذر ۱۴۰۵ ساعت ۱۵:۱۶ تهران = 2026-12-13T11:46:00Z
  assert.equal(j.jalaliDateTimeToIso(1405, 9, 22, 15, 16), "2026-12-13T11:46:00.000Z");
  assert.equal(j.jalaliDateToIsoDate(1405, 9, 22), "2026-12-13");
  assert.equal(j.tehranOffsetMs(Date.parse("2026-12-13T11:46:00Z")), 3.5 * 3600000);
});

test("ISO back to Jalali parts round-trips a scheduled time", () => {
  const j = loadHelpers();
  const iso = j.jalaliDateTimeToIso(1405, 10, 5, 8, 30);
  const p = j.jalaliPartsFromMs(Date.parse(iso));
  assert.deepEqual(p, { jy: 1405, jm: 10, jd: 5, hh: 8, mm: 30 });
  assert.equal(j.jalaliLabel(p.jy, p.jm, p.jd, p.hh, p.mm, true), "۵ دی ۱۴۰۵ ساعت ۰۸:۳۰");
});

test("month lengths and leap-year Esfand are correct; impossible dates rejected", () => {
  const j = loadHelpers();
  assert.equal(j.jalaliMonthDays(1405, 1), 31);
  assert.equal(j.jalaliMonthDays(1405, 7), 30);
  // ۱۴۰۳ کبیسه است (اسفند ۳۰ روز)، ۱۴۰۵ کبیسه نیست (اسفند ۲۹ روز)
  assert.equal(j.jalaliMonthDays(1403, 12), 30);
  assert.equal(j.jalaliMonthDays(1405, 12), 29);
  assert.notEqual(j.jalaliDateTimeToIso(1403, 12, 30, 9, 0), "");
  assert.equal(j.jalaliDateTimeToIso(1405, 12, 30, 9, 0), "");
  assert.equal(j.jalaliDateTimeToIso(1405, 13, 1, 9, 0), "");
  assert.equal(j.jalaliDateTimeToIso(1405, 9, 22, 24, 0), "");
});

test("picker is a Shamsi calendar: Saturday-first, Persian labels, confirm/clear", () => {
  assert.ok(panel.includes('var JALALI_WEEKDAYS=["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"]'));
  assert.ok(panel.includes('"فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"'));
  assert.ok(panel.includes('class:"jdt-day"+(isToday?" today":"")'));
  assert.ok(panel.includes('["امروز"]') && panel.includes('["پاک‌کردن"]') && panel.includes('["تأیید"]'));
  assert.ok(panel.includes('err.textContent="زمان انتشار باید در آینده باشد."'));
  assert.ok(panel.includes('"زمان انتشار (شمسی، ساعت تهران)"'));
});
