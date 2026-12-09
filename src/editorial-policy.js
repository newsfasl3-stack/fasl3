// دامنه‌های رسمی شناخته‌شده: ارزیابی اعتبار به‌صورت خودکار ثبت می‌شود تا منبع
// شناخته‌شده جلوی انتشار را نگیرد؛ منابع ناشناخته همچنان بررسی دستی می‌خواهند.
const TRUSTED_OFFICIAL_DOMAINS = [
  "un.org", "treaties.un.org", "ohchr.org", "documents.un.org", "digitallibrary.un.org", "ilo.org",
  "rrk.ir", "qavanin.ir", "dotic.ir",
  "rc.majlis.ir", "majlis.ir", "icana.ir",
  "dolat.ir", "president.ir",
  "mizanonline.ir", "divan-edalat.ir", "shora-gc.ir", "eadl.ir", "dadgostari.ir",
];
const TRUSTED_NEWS_DOMAINS = [
  "irna.ir", "isna.ir", "tasnimnews.com", "mehrnews.com", "farsnews.ir", "ilna.ir", "yjc.ir", "iribnews.ir",
  "reuters.com", "apnews.com", "ap.org", "afp.com",
  "bbc.com", "bbc.co.uk", "aljazeera.com", "aljazeera.net", "cnn.com",
  "dw.com", "france24.com", "euronews.com", "aa.com.tr", "yonhapnews.co.kr", "xinhuanet.com",
];
const OFFICIAL_ASSESSMENT = "منبع رسمی اولیه؛ منتشرشده در تارنمای رسمی. سند معتبر، دست‌اول و قابل استناد است.";
const NEWS_ASSESSMENT = "خبرگزاری معتبر و شناخته‌شده؛ منبع خبری با سابقه انتشار. اصالت گزارش پیش از استناد بررسی شده است.";

export function trustedSourceAssessment(rawUrl = "") {
  let host = "";
  try { host = new URL(String(rawUrl)).hostname.toLowerCase(); } catch { return null; }
  if (!host) return null;
  host = host.replace(/^www\./, "");
  const match = (list) => list.some((d) => host === d || host.endsWith("." + d));
  if (match(TRUSTED_OFFICIAL_DOMAINS)) return OFFICIAL_ASSESSMENT;
  if (match(TRUSTED_NEWS_DOMAINS)) return NEWS_ASSESSMENT;
  return null;
}

// فصل سوم: سیاست ایمنی و مسیر انتشار تحریریه
// حداقل امتیاز ورود سوژه به رادار فعال
export const RADAR_MIN_SCORE = 65;
const normalize = (value) => String(value || "")
  .normalize("NFKC")
  .replace(/[يى]/g, "ی").replace(/ك/g, "ک")
  .replace(/[\u064B-\u065F\u0670]/g, "")
  .replace(/\u200c/g, " ")
  .replace(/\s+/g, " ").trim().toLowerCase();

const containsAny = (text, terms) => terms.some((term) => text.includes(normalize(term)));

const DOMESTIC_MARKERS = [
  "ایران", "ایرانی", "تهران", "استان", "شهروندان کشور", "در داخل کشور",
  "دولت ایران", "قوه قضاییه ایران", "نیروی انتظامی", "پلیس ایران"
];
const PENALTY_MARKERS = ["حبس", "زندان", "زندانی"];
const EVENT_MARKERS = [
  "بازداشت", "دستگیری", "دستگیر شد", "بازداشت شد", "بازداشتگاه",
  "توقیف روزنامه نگار", "توقیف فعال", "توقیف شخص",
  "امنیت داخلی", "امنیتی داخلی", "نهادهای امنیتی",
  "پرونده امنیتی", "اتهام امنیتی", "اقدام علیه امنیت"
];
const PROHIBITED_MARKERS = [...EVENT_MARKERS, ...PENALTY_MARKERS];
const LEGISLATIVE_MARKERS = ["طرح", "لایحه", "مصوبه", "تصویب"];
const SENSITIVE_MARKERS = [
  "انتخابات", "انتخاباتی", "حزب سیاسی", "فعالیت سیاسی", "اعتراض",
  "تجمع", "تحصن", "مقام امنیتی", "نهاد امنیتی", "امنیت ملی",
  "سیاست خارجی", "تحریم", "مذاکره هسته ای", "سپاه", "نیروی نظامی",
  "درگیری مرزی", "عملیات نظامی", "جاسوسی", "تروریسم"
];

export function countEditorialWords(value = "") {
  const text = normalize(String(value).replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " "));
  return text ? text.split(" ").filter(Boolean).length : 0;
}

export function validateEditorialLength(input = {}) {
  const type = normalize(input.contentType || input.articleType || input.kind || "");
  const isNews = ["news", "خبر", "خبر روز"].includes(type);
  if (!isNews) {
    return { passed: true, wordCount: countEditorialWords(input.body || input.content || ""), minimum: null };
  }
  const wordCount = countEditorialWords([input.title, input.lead || input.summary, input.body || input.content].join(" "));
  const minimum = 250;
  return {
    passed: wordCount >= minimum,
    wordCount,
    minimum,
    reason: wordCount >= minimum
      ? "حداقل حجم خبر رعایت شده است."
      : `متن خبر ${wordCount} واژه دارد و برای انتشار باید دست‌کم ${minimum} واژه باشد.`
  };
}

export function classifyEditorialRisk(input = {}) {
  // ریسک را بر اساس موضوع خبر (تیتر، خلاصه، لید و میز) قضاوت می‌کنیم، نه بر اساس
  // یک واژه در هر جای متن. متن کامل خبر (body) اسکن نمی‌شود تا واژه‌ای که فقط در
  // جزئیات یا زمینه آمده، موضوع خبر را تغییر ندهد. ممنوعیت بازداشت/حبس/امنیت داخلی
  // همچنان پابرجاست؛ فقط تطبیق واژه‌ای آن دقیق‌تر شده است.
  const topic = normalize([input.title, input.summary, input.lead, input.deskTitle].join(" "));
  const desk = normalize(input.deskTitle);
  const internationalDesk = containsAny(desk, ["بین الملل", "بین المللی", "جهان", "international", "world"]);
  const domestic = containsAny(topic, DOMESTIC_MARKERS) || (!!desk && !internationalDesk);
  const isLegislative = containsAny(topic, LEGISLATIVE_MARKERS);
  // رویداد واقعی بازداشت یا امنیت داخلی در موضوع خبر: همیشه مسدود است؛ حتی اگر
  // خبر به یک طرح یا لایحه هم اشاره کند.
  if (domestic && containsAny(topic, EVENT_MARKERS)) {
    return {
      classification: "blocked",
      reason: "موضوع با خط قرمز محتوایی فصل سوم درباره بازداشت، حبس، توقیف اشخاص یا امنیت داخلی در ایران تطبیق دارد.",
      publishAllowed: false,
      requiresManager: false
    };
  }
  // حبس و زندان به‌عنوان ماده مجازات در خبر تقنینی (طرح، لایحه، مصوبه، تصویب)،
  // خبر بازداشت نیست؛ اما اگر موضوع خبر تقنینی نباشد، همچنان مسدود است.
  if (domestic && !isLegislative && containsAny(topic, PENALTY_MARKERS)) {
    return {
      classification: "blocked",
      reason: "موضوع با خط قرمز محتوایی فصل سوم درباره بازداشت، حبس، توقیف اشخاص یا امنیت داخلی در ایران تطبیق دارد.",
      publishAllowed: false,
      requiresManager: false
    };
  }
  const sensitiveTopic = containsAny(topic, SENSITIVE_MARKERS);
  const govActor = domestic && containsAny(topic, ["وزیر", "رئیس جمهور", "مجلس شورای اسلامی", "دولت"]);
  // خبر تقنینی صرفاً به‌این‌علت که مجلس یا دولت بازیگر آن است «حساس» نیست؛ اما
  // نشانگرهای حساس دیگر (انتخابات، اعتراض، امنیت ملی...) همچنان به بازبینی مدیر می‌رود.
  if (sensitiveTopic || (govActor && !isLegislative)) {
    return {
      classification: "manager_review",
      reason: "موضوع دارای نشانه‌های حساسیت سیاسی یا امنیتی است و باید پیش از هرگونه انتشار به بازبینی مدیر برسد.",
      publishAllowed: false,
      requiresManager: true
    };
  }
  return {
    classification: "standard",
    reason: "در بررسی واژگانی اولیه نشانه آشکار از موضوعات ممنوع یا حساس پیدا نشد؛ این نتیجه به‌تنهایی تأیید صحت یا مجوز انتشار نیست.",
    publishAllowed: false,
    requiresManager: false
  };
}

export function canAutoPublish(input = {}) {
  const risk = classifyEditorialRisk(input);
  if (risk.classification !== "standard") return { allowed: false, reason: risk.reason };
  const length = validateEditorialLength(input);
  if (!length.passed) return { allowed: false, reason: length.reason, wordCount: length.wordCount, minimum: length.minimum };
  const sources = Array.isArray(input.sources) ? input.sources : [];
  const claims = Array.isArray(input.claims) ? input.claims : [];
  if (sources.length < 2) return { allowed: false, reason: "حداقل دو منبع مستقل برای انتشار خودکار لازم است." };
  if (sources.some((source) => source.independent !== true || source.trusted !== true)) {
    return { allowed: false, reason: "استقلال و اعتبار همه منابع هنوز احراز نشده است." };
  }
  if (claims.some((claim) => claim.status !== "verified")) {
    return { allowed: false, reason: "همه ادعاهای factual باید با شواهد مستقل راستی‌آزمایی شده باشند." };
  }
  if (input.imageUrl && input.imageLicenseVerified !== true) {
    return { allowed: false, reason: "مجوز و اعتبار تصویر هنوز تأیید نشده است." };
  }
  if (input.editorialQualityPassed !== true) {
    return { allowed: false, reason: "کنترل کیفیت تحریریه تکمیل نشده است." };
  }
  return { allowed: true, reason: "تمام کنترل‌های انتشار خودکار با موفقیت عبور کرده‌اند." };
}
