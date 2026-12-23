// فراخوان همکاری با پایگاه خبری «فصل سوم» و فرم درخواست همکاری.
//
// دستور شهرام (۱ دی ۱۴۰۵): آیکون خاص و جلب‌توجه‌کننده پایین هدر در همه
// صفحه‌ها به صفحه فراخوان پیوند شود؛ متقاضی فرم همکاری را پر کند و درخواست
// به ایمیل news.fasl3@gmail.com برسد و پیام نتیجه روشن بگیرد.
//
// ارسال ایمیل خودکار از مسیر Resend انجام می‌شود، به شرط آنکه سرّهای
// RESEND_API_KEY و EMAIL_FROM روی Worker ثبت و دامنه فرستنده تأیید شده
// باشد (src/email.js). تا آن زمان درخواست در پایگاه داده ثبت می‌شود و
// پیام نتیجه فقط ثبت درخواست و اعلام نتیجه پس از بررسی را می‌گوید؛
// موفقیت ایمیلیِ انجام‌نشده ادعا نمی‌شود.

import { pageShell } from "./home.js";
import { emailConfigured } from "./email.js";
import { COOPERATION_SHORT_URL } from "./slug.js";
import { COOPERATION_SHARE_IMAGE_PATH } from "./share-image.js";

export const COOPERATION_EMAIL = "news.fasl3@gmail.com";
export const COOPERATION_PATH = "/cooperation";

const esc = (v = "") => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const COOPERATION_AREAS = [
  "حقوقی و قضایی",
  "حقوق شهروندی و مسائل اجتماعی",
  "اقتصاد، کسب‌وکار و حقوق تجارت",
  "فرهنگ، هنر و اندیشه",
  "بین‌الملل و تحولات حقوقی جهان",
  "چندرسانه‌ای و ارتباطات دیجیتال"
];
export const COOPERATION_FORMATS = ["خبر و گزارش", "مصاحبه و گفت‌وگو", "یادداشت و مقاله", "تولید محتوای چندرسانه‌ای"];

const clean = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const cleanBlock = (v, max) => String(v ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);

export function validateCooperationRequest(input = {}) {
  const errors = [];
  const data = {
    fullName: clean(input.fullName, 120),
    gender: clean(input.gender, 20),
    phone: clean(input.phone, 40),
    email: clean(input.email, 160).toLowerCase(),
    bar: clean(input.bar, 160),
    status: clean(input.status, 60),
    licenseYear: clean(input.licenseYear, 20),
    areas: (Array.isArray(input.areas) ? input.areas : [input.areas]).map(a => clean(a, 80)).filter(a => COOPERATION_AREAS.includes(a)),
    format: clean(input.format, 60),
    sample: cleanBlock(input.sample, 12000),
    sampleLink: clean(input.sampleLink, 500),
    note: cleanBlock(input.note, 4000)
  };
  if (data.fullName.length < 3) errors.push("نام و نام خانوادگی را کامل بنویسید.");
  if (!["مرد", "زن"].includes(data.gender)) errors.push("جنسیت را انتخاب کنید.");
  if (!/^[0-9۰-۹+\-() ]{7,}$/.test(data.phone)) errors.push("شماره تماس معتبر وارد کنید.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) errors.push("ایمیل معتبر وارد کنید.");
  if (!data.bar) errors.push("نام کانون وکلای دادگستری محل عضویت را بنویسید.");
  if (!["وکیل", "کارآموز وکالت"].includes(data.status)) errors.push("وضعیت حرفه‌ای را انتخاب کنید: وکیل یا کارآموز وکالت.");
  if (!data.areas.length) errors.push("دست‌کم یک حوزه همکاری انتخاب کنید.");
  if (data.format && !COOPERATION_FORMATS.includes(data.format)) errors.push("قالب فعالیت را از فهرست انتخاب کنید.");
  if (data.sampleLink && !/^https?:\/\/\S+$/.test(data.sampleLink)) errors.push("پیوند نمونه آثار باید نشانی کامل اینترنتی باشد.");
  if (!data.sample && !data.sampleLink) errors.push("نمونه مطلب را بنویسید یا پیوند نمونه آثار را بگذارید.");
  return { data, errors };
}

export function buildCooperationEmail(data) {
  const subject = "درخواست همکاری با فصل سوم — " + data.fullName;
  const lines = [
    "درخواست همکاری با پایگاه خبری «فصل سوم»",
    "",
    "نام و نام خانوادگی: " + data.fullName,
    "جنسیت: " + data.gender,
    "شماره تماس: " + data.phone,
    "ایمیل: " + data.email,
    "کانون وکلای دادگستری محل عضویت: " + data.bar,
    "وضعیت حرفه‌ای: " + data.status + (data.licenseYear ? " — سال دریافت پروانه: " + data.licenseYear : ""),
    "حوزه‌های مورد علاقه: " + data.areas.join("، "),
    "قالب پیشنهادی فعالیت: " + (data.format || "—"),
    data.sampleLink ? "پیوند نمونه آثار: " + data.sampleLink : "",
    "",
    "نمونه مطلب / توضیح نمونه آثار:",
    data.sample || "—",
    "",
    "توضیحات متقاضی:",
    data.note || "—"
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "");
  const text = lines.join("\n");
  const html = "<div dir=\"rtl\" lang=\"fa\" style=\"font-family:Tahoma,Arial,sans-serif;line-height:2;color:#17263d;max-width:640px;margin:0 auto;padding:24px\">"
    + "<h1 style=\"font-size:19px;color:#013765\">درخواست همکاری با پایگاه خبری «فصل سوم»</h1>"
    + text.split("\n").slice(2).map(l => l ? "<p style=\"margin:4px 0\">" + esc(l) + "</p>" : "").join("")
    + "</div>";
  return { subject, text, html };
}

export function cooperationHonorific(data) {
  return (data.gender === "زن" ? "سرکار خانم " : "جناب آقای ") + data.fullName;
}

export function buildCooperationReceiptEmail(data) {
  const honorific = cooperationHonorific(data);
  const subject = "رسید دریافت درخواست همکاری با فصل سوم";
  const lines = [
    honorific + " گرامی،",
    "",
    "با سلام و احترام،",
    "از علاقه‌مندی و ارسال درخواست همکاری با پایگاه خبری «فصل سوم» صمیمانه سپاسگزاریم. بدین‌وسیله رسیدن درخواست شما تأیید می‌شود و درخواستتان برای بررسی در تحریریه فصل سوم ثبت گردید.",
    "پس از بررسی، نتیجه از طریق همین نشانی ایمیل به اطلاع شما خواهد رسید. لطفاً تا اعلام نتیجه، از ارسال دوباره درخواست خودداری فرمایید.",
    "",
    "با احترام و آرزوی موفقیت،",
    "مدیریت توسعه و برنامه‌ریزی پایگاه خبری فصل سوم",
    "https://faslesevom.ir"
  ];
  const text = lines.join("\n");
  const html = "<div dir=\"rtl\" lang=\"fa\" style=\"font-family:Tahoma,Arial,sans-serif;line-height:2;color:#17263d;max-width:640px;margin:0 auto;padding:24px\">"
    + "<h1 style=\"font-size:19px;color:#013765\">رسید دریافت درخواست همکاری با فصل سوم</h1>"
    + lines.map(l => l ? "<p style=\"margin:4px 0\">" + esc(l) + "</p>" : "").join("")
    + "</div>";
  return { subject, text, html };
}

async function sendResend(env, payload, fetchImpl) {
  if (!emailConfigured(env)) return { sent: false, status: "not_configured" };
  const fromRaw = String(env.EMAIL_FROM).trim();
  const from = fromRaw.includes("<") ? fromRaw : "فصل سوم <" + fromRaw + ">";
  let response;
  try {
    response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { "authorization": "Bearer " + String(env.RESEND_API_KEY).trim(), "content-type": "application/json" },
      body: JSON.stringify({ from, ...payload })
    });
  } catch { return { sent: false, status: "failed" }; }
  if (!response || !response.ok) return { sent: false, status: "failed" };
  return { sent: true, status: "sent" };
}

export async function sendCooperationReceiptEmail(env, data, fetchImpl = fetch) {
  const message = buildCooperationReceiptEmail(data);
  return sendResend(env, { to: [data.email], reply_to: COOPERATION_EMAIL, subject: message.subject, text: message.text, html: message.html }, fetchImpl);
}

export async function sendCooperationEmail(env, data, fetchImpl = fetch) {
  const message = buildCooperationEmail(data);
  return sendResend(env, { to: [COOPERATION_EMAIL], reply_to: data.email, subject: message.subject, text: message.text, html: message.html }, fetchImpl);
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});

export async function handleCooperationSubmit(request, env) {
  let input = {};
  try {
    const type = request.headers.get("content-type") || "";
    if (type.includes("application/json")) input = await request.json();
    else {
      const form = await request.formData();
      input = Object.fromEntries(form.entries());
      input.areas = form.getAll("areas");
    }
  } catch {
    return json({ ok: false, message: "فرم خوانده نشد؛ دوباره تلاش کنید." }, 400);
  }
  // دام عسل ضد هرزنامه: انسان این فیلد پنهان را پر نمی‌کند.
  if (clean(input.website, 200)) return json({ ok: true, message: "درخواست شما در فصل سوم ثبت شد و پس از بررسی نتیجه از طریق ایمیل به شما اعلام می‌گردد." });
  const { data, errors } = validateCooperationRequest(input);
  if (errors.length) return json({ ok: false, message: errors.join(" ") }, 400);

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  let stored = false;
  try {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS cooperation_requests (
      id TEXT PRIMARY KEY, full_name TEXT NOT NULL, gender TEXT, phone TEXT NOT NULL, email TEXT NOT NULL,
      bar_name TEXT NOT NULL, professional_status TEXT NOT NULL, license_year TEXT,
      areas_json TEXT NOT NULL, format TEXT, sample_text TEXT, sample_link TEXT, note TEXT,
      email_status TEXT NOT NULL DEFAULT 'pending', receipt_email_status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL)`)
      .run();
    try { await env.DB.prepare("ALTER TABLE cooperation_requests ADD COLUMN gender TEXT").run(); } catch {}
    try { await env.DB.prepare("ALTER TABLE cooperation_requests ADD COLUMN receipt_email_status TEXT NOT NULL DEFAULT 'pending'").run(); } catch {}
    await env.DB.prepare(`INSERT INTO cooperation_requests
      (id,full_name,gender,phone,email,bar_name,professional_status,license_year,areas_json,format,sample_text,sample_link,note,email_status,receipt_email_status,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .bind(id, data.fullName, data.gender, data.phone, data.email, data.bar, data.status, data.licenseYear || null,
        JSON.stringify(data.areas), data.format || null, data.sample || null, data.sampleLink || null,
        data.note || null, "pending", "pending", now)
      .run();
    stored = true;
  } catch (error) {
    console.error("Cooperation request store failed", String(error && error.message).slice(0, 200));
  }

  const email = await sendCooperationEmail(env, data);
  const receipt = (stored || email.sent) ? await sendCooperationReceiptEmail(env, data) : { sent: false, status: "failed" };
  if (stored) {
    try {
      await env.DB.prepare("UPDATE cooperation_requests SET email_status=?, receipt_email_status=? WHERE id=?")
        .bind(email.sent ? "sent" : email.status, receipt.sent ? "sent" : receipt.status, id).run();
    } catch {}
  }
  if (stored || email.sent) {
    return json({
      ok: true, emailSent: email.sent, receiptEmailSent: receipt.sent,
      message: "درخواست شما در فصل سوم ثبت شد و پس از بررسی نتیجه از طریق ایمیل به شما اعلام می‌گردد."
    });
  }
  return json({
    ok: false, emailSent: false,
    message: "ثبت درخواست انجام نشد؛ دوباره تلاش کنید."
  }, 503);
}

const callText = `
<article class="article coop-article">
<span class="kicker">فراخوان همکاری</span>
<h1>فراخوان همکاری با پایگاه خبری «فصل سوم»</h1>
<p class="lead">دعوت از وکلای جوان و کارآموزان وکالت برای پیوستن به خانواده رسانه‌ای نهاد وکالت</p>
<figure class="coop-cover"><img src="/cover-cooperation-call.jpg" alt="فراخوان همکاری با پایگاه خبری فصل سوم" width="2048" height="1152" loading="eager" decoding="async"></figure>
<p>پایگاه خبری «فصل سوم»، رسانه وابسته به اتحادیه سراسری کانون‌های وکلای دادگستری ایران (اسکودا)، در راستای تقویت صدای مستقل نهاد وکالت، گسترش آگاهی‌های حقوقی جامعه و توسعه روزنامه‌نگاری تخصصی در حوزه حقوق و مسائل اجتماعی، از وکلای جوان و کارآموزان وکالت علاقه‌مند و مستعد در سراسر کشور برای همکاری در بخش‌های مختلف تحریریه دعوت می‌کند.</p>
<p>اگر به نوشتن، روایت واقعیت‌های اجتماعی، پیگیری مسائل حرفه‌ای و کلان نهاد وکالت و تحلیل رویدادهای حقوقی علاقه‌مندید و مایل هستید دانش و تجربه حقوقی خود را در مسیر اطلاع‌رسانی عمومی به کار بگیرید، «فصل سوم» فرصت مناسبی برای حضور و نقش‌آفرینی شماست.</p>
<p>ما به دنبال افرادی هستیم که علاوه بر دانش حقوقی، از نگاه نقادانه، قلم توانمند، دقت حرفه‌ای و انگیزه یادگیری برخوردار باشند و بخواهند در شکل‌گیری و توسعه یک رسانه تخصصی و اثرگذار مشارکت کنند.</p>
<h2>حوزه‌های همکاری و تولید محتوا</h2>
<p>همکاران تحریریه می‌توانند متناسب با علاقه، تخصص و توانمندی خود در یک یا چند حوزه زیر فعالیت کنند:</p>
<h3>۱. حقوقی و قضایی</h3>
<ul><li>بررسی و تحلیل قوانین، مقررات و تحولات حقوقی و قضایی؛</li><li>انعکاس دیدگاه‌های حقوقدانان، وکلا و صاحب‌نظران؛</li><li>تهیه گزارش از نشست‌ها، همایش‌ها و رویدادهای تخصصی؛</li><li>بررسی چالش‌ها و مسائل حرفه‌ای نهاد وکالت.</li></ul>
<h3>۲. حقوق شهروندی و مسائل اجتماعی</h3>
<ul><li>بررسی مسائل و آسیب‌های اجتماعی از منظر حقوقی؛</li><li>پرداختن به حقوق شهروندی و حقوق گروه‌های آسیب‌پذیر؛</li><li>موضوعات مرتبط با محیط زیست، مسئولیت اجتماعی و حقوق عمومی؛</li><li>تهیه گزارش‌های میدانی و روایت مسائل و مطالبات جامعه.</li></ul>
<h3>۳. اقتصاد، کسب‌وکار و حقوق تجارت</h3>
<ul><li>تحلیل تحولات حقوقی و اقتصادی مؤثر بر کسب‌وکارها؛</li><li>بررسی مسائل حقوق تجارت، شرکت‌ها، استارتاپ‌ها و اقتصاد دیجیتال؛</li><li>پوشش موضوعات مرتبط با مالیات، بازار سرمایه و نظام بانکی؛</li><li>بررسی تأثیر قوانین و سیاست‌های اقتصادی بر فعالیت‌های حرفه‌ای و معیشت مردم.</li></ul>
<h3>۴. فرهنگ، هنر و اندیشه</h3>
<ul><li>پوشش رویدادهای فرهنگی و هنری؛</li><li>معرفی و نقد کتاب‌های حقوقی و آثار مرتبط با علوم انسانی؛</li><li>بررسی پیوند حقوق با سینما، ادبیات، هنر و فرهنگ؛</li><li>گفت‌وگو با چهره‌های علمی، فرهنگی و اجتماعی.</li></ul>
<h3>۵. بین‌الملل و تحولات حقوقی جهان</h3>
<ul><li>پوشش تحولات حقوقی و قضایی در سایر کشورها؛</li><li>بررسی تجربه نظام‌های حقوقی و نهادهای حرفه‌ای وکالت؛</li><li>معرفی دستاوردها، ابتکارات و تجربیات نوین در حوزه وکالت و عدالت.</li></ul>
<h3>۶. چندرسانه‌ای و ارتباطات دیجیتال</h3>
<ul><li>عکاسی و تصویربرداری خبری؛</li><li>تولید و تدوین ویدئوهای کوتاه و محتوای تصویری؛</li><li>تهیه پادکست و گفت‌وگوهای صوتی؛</li><li>طراحی اینفوگرافیک و محتوای بصری برای شبکه‌های اجتماعی.</li></ul>
<h2>قالب‌های همکاری</h2>
<p>امکان همکاری در قالب‌های مختلف رسانه‌ای فراهم است:</p>
<ul>
<li><strong>خبر و گزارش:</strong> تنظیم و انتشار اخبار، گزارش‌های خبری، توصیفی، تحلیلی و میدانی.</li>
<li><strong>مصاحبه و گفت‌وگو:</strong> انجام مصاحبه‌های تخصصی با وکلا، اساتید دانشگاه، پیشکسوتان، مدیران نهاد وکالت و فعالان اجتماعی.</li>
<li><strong>یادداشت و مقاله:</strong> نگارش یادداشت‌های تحلیلی، مقالات کوتاه و مطالب تخصصی درباره مسائل روز.</li>
<li><strong>تولید محتوای چندرسانه‌ای:</strong> مشارکت در تولید محتوای تصویری، صوتی و ویدئویی متناسب با نیازهای رسانه.</li>
</ul>
<h2>شرایط و مهارت‌های مورد نیاز</h2>
<ul>
<li>داشتن پروانه معتبر وکالت یا کارآموزی از یکی از کانون‌های وکلای دادگستری کشور؛</li>
<li>علاقه‌مندی جدی به فعالیت رسانه‌ای و آشنایی با اصول اولیه خبرنویسی و نگارش فارسی؛</li>
<li>برخورداری از دقت، امانت‌داری و حساسیت نسبت به صحت اطلاعات و منابع خبری؛</li>
<li>پایبندی به اخلاق حرفه‌ای وکالت و اصول اخلاق رسانه‌ای؛</li>
<li>مسئولیت‌پذیری، روحیه کار گروهی و رعایت زمان‌بندی‌های تحریریه؛</li>
<li>آمادگی برای یادگیری و ارتقای مهارت‌های حرفه‌ای در حوزه رسانه.</li>
</ul>
<p><strong>امتیاز ویژه:</strong> سابقه فعالیت در نشریات، رسانه‌های دانشجویی، وب‌سایت‌ها، وبلاگ‌نویسی، شرکت در دوره‌های خبرنویسی یا آشنایی با ابزارهای تولید محتوای دیجیتال.</p>
<h2>مزایای همکاری با فصل سوم</h2>
<ul>
<li>انتشار آثار پذیرفته‌شده با نام نویسنده در پایگاه خبری فصل سوم، به‌عنوان رسانه وابسته به نهاد سراسری وکالت؛</li>
<li>بهره‌مندی از فرصت آموزش و ارتقای مهارت در زمینه روزنامه‌نگاری حقوقی، گزارش‌نویسی و تولید محتوای چندرسانه‌ای؛</li>
<li>امکان حضور و مشارکت در نشست‌ها، گفت‌وگوها و برنامه‌های رسانه‌ای؛</li>
<li>صدور گواهی همکاری رسانه‌ای برای همکارانی که استمرار و کیفیت فعالیت آن‌ها احراز شود؛</li>
<li>ایجاد ارتباط حرفه‌ای با وکلا، اساتید، مدیران و فعالان نهاد وکالت در سراسر کشور؛</li>
<li>فراهم شدن زمینه فعالیت و کسب تجربه در یک رسانه تخصصی با گستره فعالیت ملی.</li>
</ul>
<h2>نحوه ارسال درخواست همکاری</h2>
<p>وکلای جوان و کارآموزان علاقه‌مند می‌توانند درخواست همکاری خود را تا پایان دی‌ماه ۱۴۰۵ از طریق فرم همین صفحه یا ایمیل <a href="mailto:${COOPERATION_EMAIL}" dir="ltr">${COOPERATION_EMAIL}</a> ارسال کنند. درخواست باید شامل نام و نام خانوادگی و شماره تماس، نام کانون محل عضویت، وضعیت حرفه‌ای و سال دریافت پروانه، حوزه‌های مورد علاقه، قالب پیشنهادی فعالیت و نمونه‌ای از آثار پیشین یا یک نمونه مطلب پیشنهادی در حدود ۴۰۰ تا ۶۰۰ کلمه باشد. متقاضیان همکاری در بخش چندرسانه‌ای نیز می‌توانند نمونه آثار تصویری، ویدئویی، صوتی یا طراحی‌های خود را به‌صورت پیوند ارسال کنند.</p>
<p>همکاری با فصل سوم صرفاً به معنای ارسال مطلب نیست؛ هدف، شکل‌گیری یک شبکه حرفه‌ای از وکلای علاقه‌مند به رسانه و روزنامه‌نگاری حقوقی است که بتوانند در کنار فعالیت حرفه‌ای خود، در ارتقای آگاهی عمومی و انعکاس مسائل نهاد وکالت نقش‌آفرینی کنند.</p>
<p><strong>فصل سوم؛ روایت حقوق ملت، پیگیری مسائل جامعه</strong></p>
<p>مدیریت توسعه و برنامه‌ریزی پایگاه خبری فصل سوم</p>
</article>`;

const formHtml = `
<section class="article coop-form-card" id="form">
<h2>فرم درخواست همکاری</h2>
<p>فرم زیر را با دقت تکمیل و ارسال کنید. درخواست شما پس از دریافت، در تحریریه فصل سوم بررسی می‌شود و نتیجه بررسی از طریق نشانی ایمیلی که در فرم ثبت کرده‌اید به اطلاع شما خواهد رسید. لطفاً پیش از ارسال، از درستی شماره تماس و نشانی ایمیل خود مطمئن شوید.</p>
<form id="coopForm" novalidate>
<div class="coop-grid">
<label>نام و نام خانوادگی *<input name="fullName" required autocomplete="name" maxlength="120"></label>
<label>جنسیت *<select name="gender" required><option value="">انتخاب کنید</option><option value="مرد">مرد</option><option value="زن">زن</option></select></label>
</div>
<label>شماره تماس *<input name="phone" required inputmode="tel" autocomplete="tel" maxlength="40" placeholder="۰۹۱۲…"></label>
<label>ایمیل *<input name="email" required type="email" dir="ltr" autocomplete="email" maxlength="160"></label>
<label>کانون وکلای دادگستری محل عضویت *<input name="bar" required maxlength="160" placeholder="مثلاً کانون وکلای دادگستری مرکز"></label>
<div class="coop-grid">
<label>وضعیت حرفه‌ای *<select name="status" required><option value="">انتخاب کنید</option><option>وکیل</option><option>کارآموز وکالت</option></select></label>
<label>سال دریافت پروانه<input name="licenseYear" inputmode="numeric" maxlength="20" placeholder="مثلاً ۱۴۰۲"></label>
</div>
<fieldset><legend>حوزه‌های مورد علاقه برای همکاری *</legend>
${COOPERATION_AREAS.map(a => `<label class="coop-check"><input type="checkbox" name="areas" value="${esc(a)}"> ${esc(a)}</label>`).join("")}
</fieldset>
<label>قالب پیشنهادی فعالیت<select name="format"><option value="">انتخاب کنید</option>${COOPERATION_FORMATS.map(f => `<option>${esc(f)}</option>`).join("")}</select></label>
<label>نمونه مطلب پیشنهادی (حدود ۴۰۰ تا ۶۰۰ کلمه)<textarea name="sample" rows="9" maxlength="12000" placeholder="متن نمونه مطلب خود را اینجا بنویسید…"></textarea></label>
<label>پیوند نمونه آثار (برای چندرسانه‌ای یا آثار پیشین)<input name="sampleLink" type="url" dir="ltr" maxlength="500" placeholder="https://…"></label>
<label>توضیحات<textarea name="note" rows="4" maxlength="4000" placeholder="سابقه رسانه‌ای، مهارت‌ها و هر نکته دیگری که لازم می‌دانید…"></textarea></label>
<label class="coop-honeypot" aria-hidden="true">وب‌سایت<input name="website" tabindex="-1" autocomplete="off"></label>
<button type="submit" class="coop-submit">ارسال درخواست همکاری</button>
<p class="coop-result" id="coopResult" role="status" aria-live="polite"></p>
</form>
</section>
<style>
.coop-article ul{margin:0 0 22px;padding-right:22px;line-height:2.2;font-size:14px;text-align:justify}
.coop-cover{margin:18px 0 24px;border-radius:14px;overflow:hidden;border:2px solid var(--gold);box-shadow:0 10px 28px rgba(1,55,101,.18);background:#013765}
.coop-cover img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover}
@media(max-width:600px){.coop-cover{margin:14px 0 20px;border-radius:10px}}
.coop-form-card{margin-top:0;scroll-margin-top:16px}
.coop-form-card form{display:grid;gap:14px}
.coop-form-card label{display:grid;gap:6px;font-size:13px;font-weight:700;color:#013765}
.coop-form-card input,.coop-form-card select,.coop-form-card textarea{width:100%;border:1px solid #c9d4dd;border-radius:8px;padding:11px 13px;font:14px/1.9 "Vazirmatn",Tahoma,sans-serif;color:#172633;background:#fff}
.coop-form-card input:focus,.coop-form-card select:focus,.coop-form-card textarea:focus{outline:2px solid var(--gold);outline-offset:1px;border-color:var(--gold)}
.coop-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.coop-form-card fieldset{border:1px solid #dfe6ea;border-radius:8px;padding:12px 16px;display:grid;gap:8px;margin:0}
.coop-form-card legend{font-size:13px;font-weight:800;color:#013765;padding:0 6px}
.coop-check{display:flex!important;align-items:center;gap:9px;font-weight:500!important;color:#172633!important}
.coop-check input{width:19px;height:19px;flex:0 0 auto;accent-color:#013765}
.coop-honeypot{position:absolute!important;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden}
.coop-submit{background:#013765;color:#fff;border:2px solid var(--gold);border-radius:999px;padding:13px 22px;font:900 15px "Vazirmatn",Tahoma,sans-serif;cursor:pointer}
.coop-submit:hover,.coop-submit:focus-visible{background:#0a4a82;color:#f5d98b}
.coop-submit:disabled{opacity:.6;cursor:wait}
.coop-result{margin:0;font-size:13.5px;line-height:2;border-radius:8px;padding:0}
.coop-result.ok{background:#eef7ee;border:1px solid #9ccc9c;color:#1d5c1d;padding:12px 16px}
.coop-result.err{background:#fdf0ef;border:1px solid #e0a49f;color:#7c241d;padding:12px 16px}
@media(max-width:600px){.coop-grid{grid-template-columns:1fr}.coop-form-card input,.coop-form-card select,.coop-form-card textarea{font-size:16px}.coop-submit{width:100%}}
</style>
<script>
(function(){
var form=document.getElementById("coopForm"),result=document.getElementById("coopResult");
if(location.hash==="#form"){var goForm=function(){var el=document.getElementById("form");if(el)el.scrollIntoView({block:"start"})};if(document.readyState==="complete")goForm();else addEventListener("load",goForm);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(goForm);}
form.addEventListener("submit",function(ev){
ev.preventDefault();
var btn=form.querySelector(".coop-submit");btn.disabled=true;btn.textContent="در حال ارسال…";
result.className="coop-result";result.textContent="";
var fd=new FormData(form);
var payload={fullName:fd.get("fullName"),gender:fd.get("gender"),phone:fd.get("phone"),email:fd.get("email"),bar:fd.get("bar"),status:fd.get("status"),licenseYear:fd.get("licenseYear"),areas:fd.getAll("areas"),format:fd.get("format"),sample:fd.get("sample"),sampleLink:fd.get("sampleLink"),note:fd.get("note"),website:fd.get("website")};
fetch("/api/cooperation",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)})
.then(function(r){return r.json().then(function(j){return{status:r.status,j:j}})})
.then(function(out){
result.textContent=out.j.message||"نتیجه ارسال روشن نشد؛ دوباره تلاش کنید.";
result.className="coop-result "+(out.j.ok?"ok":"err");
if(out.j.ok)form.reset();
})
.catch(function(){result.textContent="اتصال برقرار نشد؛ اینترنت خود را بررسی و دوباره تلاش کنید.";result.className="coop-result err"})
.finally(function(){btn.disabled=false;btn.textContent="ارسال درخواست همکاری"});
});
})();
</script>`;

const shareHtml = `
<section class="article coop-share" aria-label="اشتراک‌گذاری فراخوان">
<p>لینک کوتاه فراخوان همکاری: <a href="${COOPERATION_SHORT_URL}" dir="ltr">${COOPERATION_SHORT_URL}</a></p>
<div class="article-actions">
<button type="button" class="share-article" data-title="فراخوان همکاری با پایگاه خبری فصل سوم" data-url="${COOPERATION_SHORT_URL}">اشتراک‌گذاری فراخوان</button>
<button type="button" class="copy-article-link" data-url="${COOPERATION_SHORT_URL}">کپی پیوند فراخوان</button>
</div>
</section>
<style>.coop-share{margin-top:0}.coop-share p{font-size:13.5px;line-height:2}.coop-share a{font-weight:800;color:#013765;word-break:break-all}</style>
<script>(function(){var s=document.querySelector(".coop-share .share-article"),c=document.querySelector(".coop-share .copy-article-link");if(s)s.addEventListener("click",async function(){var data={title:s.dataset.title,text:"فراخوان همکاری با پایگاه خبری فصل سوم؛ دعوت از وکلای جوان و کارآموزان وکالت",url:s.dataset.url};try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.url);s.textContent="پیوند کپی شد";}}catch(e){}});if(c)c.addEventListener("click",async function(){try{await navigator.clipboard.writeText(c.dataset.url);c.textContent="پیوند کپی شد";}catch(e){c.textContent="کپی پیوند ممکن نشد";}});})();</script>`;

export function renderCooperation(request) {
  const url = new URL(request.url);
  const canonical = url.origin + COOPERATION_PATH;
  const body = `<main class="wrap"><nav class="article-topline"><a class="back" href="/" data-home-link>← بازگشت به صفحه اصلی</a></nav>${callText}${shareHtml}${formHtml}</main>`;
  return new Response(pageShell(
    "فراخوان همکاری با پایگاه خبری فصل سوم | فصل سوم",
    "فراخوان همکاری فصل سوم از وکلای جوان و کارآموزان وکالت سراسر کشور؛ فرم درخواست همکاری را پر کنید تا به ایمیل فصل سوم برسد.",
    body, canonical,
    { "@context": "https://schema.org", "@type": "WebPage", name: "فراخوان همکاری با پایگاه خبری فصل سوم", url: canonical, image: url.origin + COOPERATION_SHARE_IMAGE_PATH },
    { label: "فراخوان همکاری", text: "دعوت از وکلای جوان و کارآموزان وکالت برای پیوستن به خانواده رسانه‌ای نهاد وکالت" },
    "", false, COOPERATION_SHARE_IMAGE_PATH, "فراخوان همکاری با پایگاه خبری «فصل سوم»"
  ), {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate", "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" }
  });
}
