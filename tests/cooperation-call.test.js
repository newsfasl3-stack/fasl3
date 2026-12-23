import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  COOPERATION_EMAIL, validateCooperationRequest, buildCooperationEmail,
  sendCooperationEmail, buildCooperationReceiptEmail, sendCooperationReceiptEmail, cooperationHonorific, handleCooperationSubmit, renderCooperation
} from "../src/cooperation.js";

const valid = {
  fullName: "سارا محمدی", gender: "زن", phone: "09121234567", email: "Sara@Example.com",
  bar: "کانون وکلای دادگستری مرکز", status: "کارآموز وکالت", licenseYear: "۱۴۰۳",
  areas: ["حقوقی و قضایی", "چندرسانه‌ای و ارتباطات دیجیتال"], format: "خبر و گزارش",
  sample: "نمونه مطلب پیشنهادی درباره حقوق ملت.", sampleLink: "", note: "سابقه نشریه دانشجویی دارم."
};

test("cooperation banner with special icon sits below the header on public pages", () => {
  const home = readFileSync(new URL("../src/home.js", import.meta.url), "utf8");
  assert.match(home, /class="coop-call" href="\/cooperation#form"/);
  assert.match(home, /فراخوان همکاری با پایگاه خبری «فصل سوم»/);
  assert.match(home, /coopPulse/);
  const headerAt = home.indexOf("</header>");
  const bannerAt = home.indexOf('class="coop-call"');
  assert.ok(bannerAt > headerAt, "banner must come after the header");
});

test("cooperation page carries the full call text and the form fields", async () => {
  const res = renderCooperation(new Request("https://faslesevom.ir/cooperation"));
  assert.equal(res.status, 200);
  const html = await res.text();
  for (const phrase of [
    "دعوت از وکلای جوان و کارآموزان وکالت",
    "رسانه وابسته به اتحادیه سراسری کانون‌های وکلای دادگستری ایران (اسکودا)",
    "حوزه‌های همکاری و تولید محتوا", "قالب‌های همکاری", "شرایط و مهارت‌های مورد نیاز",
    "مزایای همکاری با فصل سوم", "تا پایان دی‌ماه ۱۴۰۵", COOPERATION_EMAIL,
    "فصل سوم؛ روایت حقوق ملت، پیگیری مسائل جامعه",
    "فرم زیر را با دقت تکمیل و ارسال کنید. درخواست شما پس از دریافت، در تحریریه فصل سوم بررسی می‌شود و نتیجه بررسی از طریق نشانی ایمیلی که در فرم ثبت کرده‌اید به اطلاع شما خواهد رسید. لطفاً پیش از ارسال، از درستی شماره تماس و نشانی ایمیل خود مطمئن شوید.",
    'id="coopForm"', 'name="fullName"', 'name="gender"', 'جنسیت *', 'name="phone"', 'name="email"', 'name="bar"',
    'name="status"', 'name="licenseYear"', 'name="areas"', 'name="format"',
    'name="sample"', 'name="sampleLink"', 'name="note"', "/api/cooperation"
  ]) assert.ok(html.includes(phrase), "missing: " + phrase);
  assert.ok(!html.includes("ارسال مستقیم به ایمیل فصل سوم"), "direct-send button must be gone");
  assert.ok(!html.includes("coopMailto"), "direct-send mailto wiring must be gone");
  assert.ok(html.includes("https://faslesevom.ir/n/2qefi7"), "short link must be shown");
  assert.equal((html.match(/data-url="https:\/\/faslesevom\.ir\/n\/2qefi7"/g) || []).length, 2);
  assert.ok(html.includes('<figure class="coop-cover"><img src="/cover-cooperation-call.jpg"'), "cooperation cover image must be on the page");
  assert.ok(html.includes('<section class="article coop-form-card" id="form">'), "form section must carry the fixed #form anchor");
  assert.match(html, /\.coop-form-card\{[^}]*scroll-margin-top:/, "anchor must clear the page top");
  assert.match(html, /location\.hash==="#form"/, "page must land on the form when opened with #form");
  assert.ok(html.includes("اشتراک‌گذاری فراخوان"));
  assert.ok(html.includes("کپی پیوند فراخوان"));
  assert.ok(html.includes('<link rel="canonical" href="https://faslesevom.ir/cooperation">'));
  assert.match(html, /<meta property="og:image" content="https:\/\/faslesevom\.ir\/share\/cooperation\.jpg\?v=[^"]+">/);
  assert.match(html, /<meta name="twitter:image" content="https:\/\/faslesevom\.ir\/share\/cooperation\.jpg\?v=[^"]+">/);
  assert.ok(!html.includes('og:image" content="https://faslesevom.ir/og-image.jpg'), "share preview must use the approved frame, not the logo");
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
});

test("validation rejects incomplete requests with clear Persian errors", () => {
  const { errors } = validateCooperationRequest({ fullName: "س", email: "bad", areas: [] });
  assert.ok(errors.length >= 5);
  assert.ok(errors.every(e => /[؀-ۿ]/.test(e)));
  const ok = validateCooperationRequest(valid);
  assert.deepEqual(ok.errors, []);
  assert.equal(ok.data.email, "sara@example.com");
});

test("cooperation email goes to the Fasl mailbox with reply-to the applicant", async () => {
  const { data } = validateCooperationRequest(valid);
  const message = buildCooperationEmail(data);
  assert.match(message.subject, /درخواست همکاری با فصل سوم — سارا محمدی/);
  assert.match(message.text, /کانون وکلای دادگستری مرکز/);
  let sentBody = null;
  const fetchSpy = async (url, init) => { sentBody = JSON.parse(init.body); return { ok: true, status: 200 }; };
  const result = await sendCooperationEmail(
    { RESEND_API_KEY: "test-key", EMAIL_FROM: "invite@faslesevom.ir" }, data, fetchSpy);
  assert.deepEqual(result, { sent: true, status: "sent" });
  assert.deepEqual(sentBody.to, [COOPERATION_EMAIL]);
  assert.equal(sentBody.reply_to, "sara@example.com");
  const notConfigured = await sendCooperationEmail({}, data, fetchSpy);
  assert.deepEqual(notConfigured, { sent: false, status: "not_configured" });
});

function fakeDb() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        bind(...args) { this.args = args; return this; },
        async run() {
          if (/^INSERT INTO cooperation_requests/.test(sql)) rows.push({ args: this.args, emailStatus: this.args[13], receiptStatus: this.args[14] });
          if (/^UPDATE cooperation_requests/.test(sql) && rows.length) { rows[rows.length - 1].emailStatus = this.args[0]; rows[rows.length - 1].receiptStatus = this.args[1]; }
          return { meta: { changes: 1 } };
        }
      };
    }
  };
}

test("submit stores the request and answers clearly when email is not configured", async () => {
  const db = fakeDb();
  const res = await handleCooperationSubmit(new Request("https://faslesevom.ir/api/cooperation", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(valid)
  }), { DB: db });
  const body = await res.json();
  assert.equal(res.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.emailSent, false);
  assert.equal(body.message, "درخواست شما در فصل سوم ثبت شد و پس از بررسی نتیجه از طریق ایمیل به شما اعلام می‌گردد.");
  assert.equal(body.mailto, undefined);
  assert.equal(db.rows.length, 1);
  assert.equal(db.rows[0].emailStatus, "not_configured");
  assert.equal(db.rows[0].receiptStatus, "not_configured");
  assert.equal(body.receiptEmailSent, false);
});

test("submit rejects invalid data and ignores honeypot spam", async () => {
  const db = fakeDb();
  const bad = await handleCooperationSubmit(new Request("https://faslesevom.ir/api/cooperation", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ fullName: "x" })
  }), { DB: db });
  assert.equal(bad.status, 400);
  const spam = await handleCooperationSubmit(new Request("https://faslesevom.ir/api/cooperation", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...valid, website: "http://spam.example" })
  }), { DB: db });
  assert.equal(spam.status, 200);
  assert.equal(db.rows.length, 0);
});

test("worker routes the cooperation page and form endpoint", () => {
  const worker = readFileSync(new URL("../src/worker.js", import.meta.url), "utf8");
  assert.match(worker, /pathname === "\/cooperation"/);
  assert.match(worker, /pathname === "\/api\/cooperation" && request\.method === "POST"/);
  assert.match(worker, /\/cooperation<\/loc>/);
});

test("receipt email addresses the applicant respectfully by gender", async () => {
  const { data } = validateCooperationRequest(valid);
  assert.equal(cooperationHonorific(data), "سرکار خانم سارا محمدی");
  const receipt = buildCooperationReceiptEmail(data);
  assert.match(receipt.text, /سرکار خانم سارا محمدی گرامی/);
  assert.match(receipt.text, /رسیدن درخواست شما تأیید می‌شود/);
  assert.match(receipt.text, /نتیجه از طریق همین نشانی ایمیل/);
  const male = validateCooperationRequest({ ...valid, fullName: "علی رضایی", gender: "مرد" }).data;
  assert.equal(cooperationHonorific(male), "جناب آقای علی رضایی");
  let sentBody = null;
  const fetchSpy = async (url, init) => { sentBody = JSON.parse(init.body); return { ok: true, status: 200 }; };
  const result = await sendCooperationReceiptEmail({ RESEND_API_KEY: "test-key", EMAIL_FROM: "invite@faslesevom.ir" }, data, fetchSpy);
  assert.deepEqual(result, { sent: true, status: "sent" });
  assert.deepEqual(sentBody.to, ["sara@example.com"]);
  assert.equal(sentBody.reply_to, COOPERATION_EMAIL);
  assert.match(sentBody.subject, /رسید دریافت درخواست همکاری/);
});
