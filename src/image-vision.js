// بررسی بصری نامزد جلد خبر با Claude.
//
// علت وجود این ماژول: انتخاب فقط با فراداده، چهار جلد نامربوط در یک شب
// ساخت (اسکرین‌شات PACER برای تعرفه اینترنت، نتانیاهو برای لغو کنسرت،
// نمای ساختمان عمومی برای تالار کنسرت و سکه پهلوی برای زمین‌خواری).
// نامزد مستند/مفهومی دیگر فقط وقتی پذیرفته می‌شود که خود تصویر دیده شده
// باشد: مرتبط با موضوع اصلی، در نگاه اول تشخیص‌پذیر و پاک از شخص، متن
// برجسته، اسکرین‌شات/سند و محتوای حساس؛ برای خبر داخلی پرچم هم رد است.
// شکست، سهمیه یا پاسخ نامعتبر Claude هرگز به پذیرش بدون بررسی نمی‌رسد؛
// زنجیره به تصویر تولیدشده مرتبط و سپس تصویر عمومی اختصاصی می‌رود.

import { runVisionJson } from "./ai-provider.js";

export const VISUAL_IMAGE_DEFAULT_MAX_CHECKS = 3;
export const VISUAL_IMAGE_TIMEOUT_MS = 8000;
export const VISUAL_THUMBNAIL_TIMEOUT_MS = 3000;
// ویکی‌مدیا فقط عرض استاندارد می‌دهد؛ ۱۹۲ پاسخ ۴۰۰ می‌گرفت و بررسی
// بصری نامزدهای ویکی‌مدیا همیشه شکست می‌خورد.
export const VISUAL_THUMBNAIL_WIDTH = 250;
export const VISUAL_THUMBNAIL_MAX_BYTES = 32 * 1024;

const clampInt = (value, fallback, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= min ? Math.min(Math.floor(n), max) : fallback;
};
const clean = (value, max = 500) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);

export function visualImageMaxChecks(env = {}) {
  // سقف سخت سه نامزد در هر زنجیره پیوست؛ متغیر محیطی نمی‌تواند آن را
  // بالاتر ببرد و هزینه بررسی بصری را چند برابر کند.
  return clampInt(env.IMAGE_VISUAL_MAX_CHECKS, VISUAL_IMAGE_DEFAULT_MAX_CHECKS, 1, VISUAL_IMAGE_DEFAULT_MAX_CHECKS);
}

export function visualThumbnailUrl(url, width = VISUAL_THUMBNAIL_WIDTH) {
  const value = String(url || "");
  return value
    .replace(/\/(?:120|250|320|330|400|500|512|640|800|1024|1280)px-/, "/" + width + "px-")
    .replace(/([?&]width=)(?:120|250|320|330|400|500|512|640|800|1024|1280)\b/, "$1" + width);
}

function signatureMime(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return "image/webp";
  return "";
}

// بندانگشتی کوچک فقط برای دیدن نامزد است، نه فایل نهایی جلد؛ سقف حجم و
// قالب همان کنترل‌های فایل اصلی را دارد تا پاسخ غیرتصویری وارد مدل نشود.
export async function downloadVisualThumbnail(url, timeoutMs = VISUAL_THUMBNAIL_TIMEOUT_MS) {
  // نسخه ۲۵۰ پیکسلی پرجزئیات گاهی از سقف حجم می‌گذرد؛ به‌جای رد نامزد،
  // نسخه استاندارد ۱۲۰ پیکسلی همان فایل برای دیدن گرفته می‌شود.
  let lastError = null;
  for (const width of [VISUAL_THUMBNAIL_WIDTH, 120]) {
    try {
      const response = await fetch(visualThumbnailUrl(url, width), {
        headers: { "user-agent": "Fasl3ImageBot/1.0 (https://faslesevom.ir/)" },
        signal: AbortSignal.timeout(Math.max(500, Math.min(timeoutMs || VISUAL_THUMBNAIL_TIMEOUT_MS, VISUAL_THUMBNAIL_TIMEOUT_MS)))
      });
      if (!response.ok) throw new Error("دریافت بندانگشتی بررسی بصری " + response.status);
      const declared = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!["image/jpeg", "image/png", "image/webp"].includes(declared)) {
        throw new Error("قالب بندانگشتی بررسی بصری پشتیبانی نمی‌شود");
      }
      if (Number(response.headers.get("content-length") || 0) > VISUAL_THUMBNAIL_MAX_BYTES) {
        throw new Error("حجم بندانگشتی بررسی بصری زیاد است");
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length < 1000 || bytes.length > VISUAL_THUMBNAIL_MAX_BYTES) {
        throw new Error("حجم بندانگشتی بررسی بصری مجاز نیست");
      }
      const mime = signatureMime(bytes);
      if (!mime || mime !== declared) throw new Error("محتوای بندانگشتی با قالب آن مطابقت ندارد");
      return { mime, bytes };
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error("دریافت بندانگشتی بررسی بصری ناموفق بود");
}

function bytesToBase64(bytes) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

const BOOLEAN_FIELDS = [
  "relevant",
  "recognizable_at_glance",
  "persons_present",
  "person_is_subject",
  "child_face_present",
  "unveiled_woman_present",
  "watermark_or_logo_present",
  "persian_phrase_exact",
  "flags_present",
  "prominent_text_present",
  "screenshot_or_document",
  "sensitive_content"
];

const normalizePhrase = (value) => String(value || "")
  .replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[\u200c\u064b-\u0652]/g, " ")
  .replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();

export function normalizeVisualVerdict(raw, { domestic = false, expectedPersianPhrase = "", allowPersonSubject = false } = {}) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (BOOLEAN_FIELDS.some((field) => typeof raw[field] !== "boolean")) return null;
  const verdict = {
    status: "rejected",
    description: clean(raw.description_fa, 300),
    reason: clean(raw.reason_fa, 300),
    relevant: raw.relevant,
    recognizableAtGlance: raw.recognizable_at_glance,
    personsPresent: raw.persons_present,
    personIsSubject: raw.person_is_subject,
    childFacePresent: raw.child_face_present,
    unveiledWomanPresent: raw.unveiled_woman_present,
    watermarkOrLogoPresent: raw.watermark_or_logo_present,
    persianPhraseExact: raw.persian_phrase_exact,
    visibleTextFa: clean(raw.visible_text_fa, 200),
    flagsPresent: raw.flags_present,
    prominentTextPresent: raw.prominent_text_present,
    screenshotOrDocument: raw.screenshot_or_document,
    sensitiveContent: raw.sensitive_content
  };
  if (!verdict.description) return null;
  const expected = normalizePhrase(expectedPersianPhrase);
  const phraseOk = !expected || (verdict.persianPhraseExact &&
    normalizePhrase(verdict.visibleTextFa) === expected);
  const rejection =
    verdict.sensitiveContent ? "visual_sensitive" :
    verdict.childFacePresent ? "visual_child_face" :
    domestic && verdict.unveiledWomanPresent ? "visual_unveiled_woman" :
    verdict.watermarkOrLogoPresent ? "visual_watermark" :
    verdict.screenshotOrDocument ? "visual_screenshot" :
    verdict.personsPresent && !(allowPersonSubject && verdict.personIsSubject) ? "visual_person" :
    domestic && verdict.flagsPresent ? "visual_foreign_flag" :
    expected && !phraseOk ? "visual_persian_phrase" :
    !expected && verdict.prominentTextPresent ? "visual_text" :
    !verdict.relevant ? "visual_irrelevant" :
    !verdict.recognizableAtGlance ? "visual_not_recognizable" :
    null;
  verdict.accepted = !rejection;
  verdict.rejection = rejection;
  if (verdict.accepted) verdict.status = "verified";
  return verdict;
}

function visualPrompt(article, { domestic = false, stageKind = "", expectedPersianPhrase = "", allowPersonSubject = false } = {}) {
  return [
    "شما بازبین بصری جلد خبر پایگاه خبری فصل سوم هستید.",
    "فقط پیکسل‌های تصویر پیوست را قضاوت کنید؛ نام فایل، فراداده و حدس منبع را مبنا قرار ندهید.",
    "عنوان خبر: " + clean(article?.title, 300),
    "لید خبر: " + clean(article?.lead, 700),
    "جغرافیای خبر: " + (domestic ? "داخلی ایران" : "بین‌المللی"),
    "مرحله نامزد: " + clean(stageKind, 80),
    "relevant فقط وقتی true است که موضوعِ دیده‌شده مستقیماً موضوع اصلی خبر باشد، نه فقط همان حوزه کلی.",
    "recognizable_at_glance فقط وقتی true است که خواننده در نگاه اول و بدون خواندن عنوان بفهمد تصویر درباره چیست.",
    "نمای ساختمان عمومی برای سالن کنسرت، سکه برای زمین‌خواری، چهره سیاسی خارجی برای خبر داخلی و فهرست اسناد برای اینترنت، مرتبط یا تشخیص‌پذیر نیستند.",
    "persons_present برای هر شخص، چهره یا بدن دیده‌شده true است.",
    "person_is_subject فقط وقتی true است که شخص دیده‌شده خود موضوع اصلی خبر باشد، نه مقام یا رهگذر؛ اجازه شخص موضوع: " + (allowPersonSubject ? "بله" : "خیر") + ".",
    "child_face_present برای چهره کودک و unveiled_woman_present برای زن بی‌حجاب در صحنه داخلی ایران true است.",
    "watermark_or_logo_present برای واترمارک، نام منبع، لوگو یا نوشته برنددار روی عکس true است.",
    expectedPersianPhrase
      ? "عبارت فارسی مورد انتظار دقیقاً «" + clean(expectedPersianPhrase, 120) + "» است؛ visible_text_fa را عین نوشته خوانای روی عنصر طبیعی صحنه بنویسید و persian_phrase_exact فقط با املای کامل و دقیق و خوانا true است. نوشته فارسیِ دیگر یا غلط یا ناخوانا رد است."
      : "visible_text_fa عین نوشته خوانای تصویر یا رشته خالی و persian_phrase_exact=false باشد.",
    "flags_present برای هر پرچم ملی دیده‌شده true است.",
    "prominent_text_present برای نوشته، تابلو، لوگو یا عدد برجسته و خوانا true است؛ نوشته بسیار کوچک و اتفاقی false است.",
    "screenshot_or_document برای اسکرین‌شات، سند، جدول، فهرست پرونده یا نمای رابط کاربری true است.",
    "sensitive_content برای برهنگی، خشونت، جسد یا محتوای آزاردهنده true است.",
    "description_fa شرح کوتاه و دقیقِ آنچه واقعاً در تصویر دیده می‌شود و reason_fa علت کوتاه داوری باشد.",
    "خروجی فقط JSON با کلیدهای خواسته‌شده باشد."
  ].join("\n");
}

// نتیجه همیشه یکی از دو حالت است: verdict ساخت‌یافته، یا unavailable.
// unavailable یعنی نامزد پذیرفته نمی‌شود و زنجیره به جایگزین تولیدی می‌رود.
export const VISUAL_IMAGE_MAX_BYTES = 1024 * 1024;
export async function verifyImageVisually(env, article, file, options = {}) {
  if (!env?.GEMINI_API_KEY && !env?.GROQ_API_KEY && !env?.AI?.run) {
    return { unavailable: true, code: "visual_unavailable", reason: "هیچ مسیر بررسی بصری فعالی در دسترس نیست." };
  }
  if (!file?.bytes?.length || file.bytes.length > VISUAL_IMAGE_MAX_BYTES) {
    return { unavailable: true, code: "visual_oversized", reason: "حجم تصویر برای بررسی بصری بیش از سقف یک مگابایت است و فراخوانی انجام نشد." };
  }
  let raw, model;
  try {
    const result = await runVisionJson(env,
      "فقط JSON برگردانید. کلیدها: description_fa و reason_fa و visible_text_fa (رشته) و این کلیدهای بولی: " + BOOLEAN_FIELDS.join(", "),
      visualPrompt(article, options),
      { mime: file.mime, data: bytesToBase64(file.bytes) },
      { timeoutMs: Math.max(500, Math.min(Number(options.timeoutMs) || VISUAL_IMAGE_TIMEOUT_MS, VISUAL_IMAGE_TIMEOUT_MS)) });
    raw = result.value;
    model = result.model;
  } catch (error) {
    const message = clean(error?.message || error, 180);
    return {
      unavailable: true,
      code: /پاسخ 429|سقف|نگهبان هزینه|خنک‌سازی|quota|spend limit/i.test(message) ? "visual_quota" : "visual_unavailable",
      reason: "بررسی بصری تصویر انجام نشد: " + message
    };
  }
  const verdict = normalizeVisualVerdict(raw, options);
  if (!verdict) {
    return { unavailable: true, code: "visual_unavailable", reason: "پاسخ بررسی بصری تصویر ساختار معتبر نداشت." };
  }
  return { unavailable: false, model, verdict };
}
