// فصل سوم: سیاست ایمنی و مسیر انتشار تحریریه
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
const PROHIBITED_MARKERS = [
  "بازداشت", "دستگیری", "دستگیر شد", "بازداشت شد", "بازداشتگاه",
  "حبس", "زندان", "زندانی", "توقیف روزنامه نگار", "توقیف فعال",
  "توقیف شخص", "امنیت داخلی", "امنیتی داخلی", "نهادهای امنیتی",
  "پرونده امنیتی", "اتهام امنیتی", "اقدام علیه امنیت"
];
const SENSITIVE_MARKERS = [
  "انتخابات", "انتخاباتی", "حزب سیاسی", "فعالیت سیاسی", "اعتراض",
  "تجمع", "تحصن", "مقام امنیتی", "نهاد امنیتی", "امنیت ملی",
  "سیاست خارجی", "تحریم", "مذاکره هسته ای", "سپاه", "نیروی نظامی",
  "درگیری مرزی", "عملیات نظامی", "جاسوسی", "تروریسم"
];

export function classifyEditorialRisk(input = {}) {
  const text = normalize([input.title, input.summary, input.lead, input.body, input.deskTitle].join(" "));
  const desk = normalize(input.deskTitle);
  const internationalDesk = containsAny(desk, ["بین الملل", "بین المللی", "جهان", "international", "world"]);
  // در میزهای داخلی، نبود نام صریح ایران نباید باعث عبور خبر حساس شود.
  const domestic = containsAny(text, DOMESTIC_MARKERS) || (!!desk && !internationalDesk);
  const prohibited = domestic && containsAny(text, PROHIBITED_MARKERS);
  if (prohibited) {
    return {
      classification: "blocked",
      reason: "موضوع با خط قرمز محتوایی فصل سوم درباره بازداشت، حبس، توقیف اشخاص یا امنیت داخلی در ایران تطبیق دارد.",
      publishAllowed: false,
      requiresManager: false
    };
  }
  if (containsAny(text, SENSITIVE_MARKERS) || (domestic && containsAny(text, ["وزیر", "رئیس جمهور", "مجلس شورای اسلامی", "دولت"]))) {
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

// انتشار خودکار فقط پس از تکمیل همه شروط مستقل مجاز است.
// وجود یک منبع، امتیاز هوش مصنوعی یا نبود واژه حساس به‌تنهایی کافی نیست.
export function canAutoPublish(input = {}) {
  const risk = classifyEditorialRisk(input);
  if (risk.classification !== "standard") return { allowed: false, reason: risk.reason };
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
