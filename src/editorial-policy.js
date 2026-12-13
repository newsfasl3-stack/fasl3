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

// دسته‌های ممنوعه (تصمیم ۱ بررسی گردش، ۲۲ آذر ۱۴۰۵): بازداشت، دستگیری،
// حبس/زندان غیرتقنینی، توقیف اشخاص و امنیت داخلی در داخل کشور «blocked»
// واقعی‌اند و حتی با تأیید سردبیر و مدیر سایت هم منتشر نمی‌شوند. استثنای
// بین‌المللی: اگر جغرافیا بین‌المللی یا دپارتمان بین‌الملل/جهان باشد، همین
// نشانه‌ها به manager_review (تأیید دوگانه) تنزل می‌یابند تا پوشش خبری
// خارجی (مثل حکم بازداشت خارجی) مطلقاً مسدود نشود؛ جغرافیای داخلی یا
// نامشخص همچنان blocked است. استثنای تقنینی فقط برای نشانه‌های مجازات
// (حبس/زندان/زندانی) است: طرح/لایحه/مصوبه اصلاح مجازات خبر تقنینی است،
// نه خبر بازداشت؛ ولی رویداد واقعی بازداشت حتی با ذکر طرح در متن مسدود است.
const PENALTY_MARKERS = ["حبس", "زندان", "زندانی"];
const BANNED_EVENT_MARKERS = [
  "بازداشت", "دستگیری", "دستگیر شد", "بازداشت شد", "بازداشتگاه",
  "توقیف روزنامه نگار", "توقیف فعال", "توقیف شخص", "توقیف اشخاص", "توقیف افراد",
  "امنیت داخلی", "امنیتی داخلی",
  "پرونده امنیتی", "اتهام امنیتی", "اقدام علیه امنیت"
];
const LEGISLATIVE_MARKERS = ["طرح", "لایحه", "مصوبه", "تصویب"];
const SENSITIVE_MARKERS = [
  "شورش", "اغتشاش", "ناآرامی", "اعتراض", "اعتراضات", "تجمع", "تحصن",
  "انتخابات", "انتخاباتی",
  "امنیت ملی", "مقام امنیتی", "نهاد امنیتی", "نهادهای امنیتی", "عملیات امنیتی",
  "درگیری مرزی", "عملیات نظامی", "نیروی نظامی", "سپاه",
  "جاسوسی", "تروریسم", "اقدام تروریستی"
];
const INTERNATIONAL_DESK_MARKERS = ["بین الملل", "بین‌الملل", "جهان", "world", "international"];

function isInternationalScope(input = {}) {
  const geography = normalize(input.geography || input.ai_geography || "");
  if (geography === "international") return true;
  const deskCode = normalize(input.deskCode || input.desk_code || "");
  if (deskCode === "world" || deskCode === "international") return true;
  const deskTitle = normalize(input.deskTitle || input.desk_title || "");
  return INTERNATIONAL_DESK_MARKERS.some((marker) => deskTitle.includes(normalize(marker)));
}

export function countEditorialWords(value = "") {
  const text = normalize(String(value).replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " "));
  return text ? text.split(" ").filter(Boolean).length : 0;
}

export const AUTO_DRAFT_BANNER = "[پیش‌نویس تولیدشده خودکار؛ تا تکمیل راستی‌آزمایی و کنترل‌های انتشار عمومی نیست.]";
// شمارش واحد حجم انتشار در همه مسیرها: فقط بدنه، بدون بنر پیش‌نویس
// خودکار و بدون تیتر/لید. دروازه انتشار، تدوین و تکمیل پیش‌نویس کوتاه
// دقیقاً همین شمارش را به کار می‌برند تا هیچ مسیری با شمارش متفاوت
// پیش‌نویس زیر ۲۵۰ واژه را آماده نشان ندهد.
export function countPublicationWords(body = "") {
  const text = String(body || "");
  const clean = text.startsWith(AUTO_DRAFT_BANNER) ? text.slice(AUTO_DRAFT_BANNER.length).replace(/^\s+/, "") : text;
  return countEditorialWords(clean);
}
export const MINIMUM_PUBLICATION_WORDS = 250;

export function validateEditorialLength(input = {}) {
  const type = normalize(input.contentType || input.articleType || input.kind || "");
  const isNews = ["news", "خبر", "خبر روز"].includes(type);
  if (!isNews) {
    return { passed: true, wordCount: countEditorialWords(input.body || input.content || ""), minimum: null };
  }
  const wordCount = countPublicationWords(input.body || input.content || "");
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
  // اسکن موضوعی: فقط تیتر/خلاصه/لید/عنوان دپارتمان؛ اشاره صرف در بدنه
  // طبقه‌بندی را عوض نمی‌کند (رفتار قبلی حفظ شده است).
  const topic = normalize([input.title, input.summary, input.lead, input.deskTitle].join(" "));
  const isLegislative = containsAny(topic, LEGISLATIVE_MARKERS);
  const bannedMarkers = [
    ...BANNED_EVENT_MARKERS,
    ...(isLegislative ? [] : PENALTY_MARKERS)
  ];
  if (containsAny(topic, bannedMarkers)) {
    if (isInternationalScope(input)) {
      return {
        classification: "manager_review",
        reason: "موضوع بین‌المللی در گروه بازداشت، حبس یا امنیت قرار دارد؛ انتشار آن فقط با تأیید جداگانه سردبیر و مدیر سایت ممکن است.",
        publishAllowed: false,
        requiresManager: true,
        blocked: false
      };
    }
    return {
      classification: "blocked",
      reason: "موضوع در دسته ممنوعه بازداشت، دستگیری، حبس، توقیف اشخاص یا امنیت داخلی قرار دارد و طبق خط‌مشی تحریریه قابل تولید و انتشار نیست؛ تأیید مدیر یا سردبیر این ممنوعیت را برنمی‌دارد.",
      publishAllowed: false,
      requiresManager: false,
      blocked: true
    };
  }
  if (containsAny(topic, SENSITIVE_MARKERS)) {
    return {
      classification: "manager_review",
      reason: "موضوع در گروه اخبار حساس (شورش، اعتراض، تجمع، امنیت ملی، سپاه، جاسوسی، تروریسم، انتخابات یا موارد مشابه) قرار دارد؛ انتشار آن به تأیید جداگانه سردبیر و مدیر سایت نیاز دارد.",
      publishAllowed: false,
      requiresManager: true,
      blocked: false
    };
  }
  return {
    classification: "standard",
    reason: "موضوع در گروه خبرهای عادی قرار دارد؛ پس از تکمیل کنترل‌های تحریریه، دستور انتشار دبیر دپارتمان کافی است.",
    publishAllowed: false,
    requiresManager: false,
    blocked: false
  };
}

// تأیید دوگانه خبر حساس: دو جایگاه مستقل سردبیر (chief_editor) و مدیر
// سایت/سامانه (admin). نقش site_manager وجود ندارد. یک شخص با هر دو نقش
// نمی‌تواند هر دو جایگاه را پر کند؛ شناسه کاربر دو جایگاه باید متفاوت باشد.
// media_manager حق تصمیم ندارد. رد هر جایگاه نهایی است. decision_by فقط
// وقتی هر دو جایگاه کامل شد ثبت می‌شود تا خواننده‌های موجود درست بمانند.
export const DUAL_APPROVAL_SLOTS = Object.freeze({
  chief_editor: Object.freeze({ role: "chief_editor", by: "chief_decision_by", at: "chief_decision_at", label: "سردبیر" }),
  site_manager: Object.freeze({ role: "admin", by: "site_manager_decision_by", at: "site_manager_decision_at", label: "مدیر سایت" })
});

export function evaluateDualApproval({ queue = {}, actorId = null, roles = [], decision = "approve", requestedSlot = null } = {}) {
  const roleList = Array.isArray(roles) ? roles : [];
  const allowedSlots = Object.keys(DUAL_APPROVAL_SLOTS).filter((slot) => roleList.includes(DUAL_APPROVAL_SLOTS[slot].role));
  if (!allowedSlots.length) {
    return { ok: false, status: 403, error: "فقط سردبیر و مدیر سایت می‌توانند درباره خبر حساس تصمیم بگیرند؛ تأیید دوگانه هر دو لازم است." };
  }
  if (decision === "reject") {
    return { ok: true, action: "reject", slot: allowedSlots[0], complete: true, pendingSlot: null };
  }
  if (decision !== "approve") return { ok: false, status: 400, error: "تصمیم معتبر نیست." };
  const filledBy = (slot) => queue[DUAL_APPROVAL_SLOTS[slot].by] || null;
  if (requestedSlot) {
    if (!DUAL_APPROVAL_SLOTS[requestedSlot]) return { ok: false, status: 400, error: "جایگاه تأیید معتبر نیست." };
    if (!allowedSlots.includes(requestedSlot)) {
      return { ok: false, status: 403, error: "نقش شما اجازه تأیید در جایگاه «" + DUAL_APPROVAL_SLOTS[requestedSlot].label + "» را نمی‌دهد." };
    }
    const holder = filledBy(requestedSlot);
    if (holder && holder !== actorId) {
      return { ok: false, status: 409, error: "جایگاه «" + DUAL_APPROVAL_SLOTS[requestedSlot].label + "» قبلاً توسط کاربر دیگری تأیید شده است." };
    }
    const otherSlot = requestedSlot === "chief_editor" ? "site_manager" : "chief_editor";
    if (filledBy(otherSlot) && filledBy(otherSlot) === actorId) {
      return { ok: false, status: 409, error: "یک کاربر نمی‌تواند هر دو جایگاه تأیید دوگانه را پر کند؛ تأیید کاربر دوم با نقش دیگر لازم است." };
    }
    if (holder === actorId) {
      return { ok: true, action: "approve", slot: requestedSlot, idempotent: true, complete: Boolean(filledBy(otherSlot)), pendingSlot: filledBy(otherSlot) ? null : otherSlot };
    }
    return { ok: true, action: "approve", slot: requestedSlot, idempotent: false, complete: Boolean(filledBy(otherSlot)), pendingSlot: filledBy(otherSlot) ? null : otherSlot };
  }
  // بدون جایگاه صریح: اگر این کاربر قبلاً جایگاهی را پر کرده، تأیید دوباره
  // همان جایگاه idempotent است و تلاش برای جایگاه دوم محسوب نمی‌شود.
  const ownSlot = Object.keys(DUAL_APPROVAL_SLOTS).find((slot) => filledBy(slot) && filledBy(slot) === actorId);
  if (ownSlot) {
    const otherSlot = ownSlot === "chief_editor" ? "site_manager" : "chief_editor";
    return { ok: true, action: "approve", slot: ownSlot, idempotent: true, complete: Boolean(filledBy(otherSlot)), pendingSlot: filledBy(otherSlot) ? null : otherSlot };
  }
  const openAllowed = allowedSlots.filter((slot) => !filledBy(slot));
  if (!openAllowed.length) {
    return { ok: false, status: 409, error: "جایگاه تأیید متناسب با نقش شما قبلاً توسط کاربر دیگری پر شده است." };
  }
  // کاربر دارای هر دو نقش در نخستین تأیید جایگاه سردبیر را پر می‌کند؛
  // جایگاه مدیر سایت برای کاربر دوم باقی می‌ماند.
  const slot = openAllowed.includes("chief_editor") && !filledBy("site_manager") ? "chief_editor" : openAllowed[0];
  const otherSlot = slot === "chief_editor" ? "site_manager" : "chief_editor";
  return { ok: true, action: "approve", slot, idempotent: false, complete: Boolean(filledBy(otherSlot)), pendingSlot: filledBy(otherSlot) ? null : otherSlot };
}

// ادعای contradicted مانع مطلق انتشار است؛ تأیید دبیر دپارتمان هم آن را
// برنمی‌دارد. وضعیت false/misleading یا هر مستند با رابطه contradicts.
export function hasContradictedClaim(claims = []) {
  return (Array.isArray(claims) ? claims : []).some((claim) =>
    ["false", "misleading"].includes(String(claim?.status || "").toLowerCase()) ||
    claim?.contradicted === true ||
    (Array.isArray(claim?.evidence) && claim.evidence.some((item) => item?.relation === "contradicts"))
  );
}

// واجد شرایط بودن تأیید تحریریه دبیر دپارتمان (تصمیم ۲): فقط خبر عادی
// در وضعیت editing/approved، دست‌کم یک منبع معتبر شناخته‌شده (رسمی یا
// خبرگزاری معتبر) و بدون ادعای contradicted. این تأیید فقط جایگزین
// راستی‌آزمایی ماشینی ناتمام در مسیر انتشار دستی است.
export function editorialApprovalEligibility({ classification = "", status = "", sources = [], claims = [] } = {}) {
  if (classification === "blocked") return { eligible: false, reason: "این موضوع در دسته ممنوعه قرار دارد و تأیید تحریریه برای آن ممکن نیست." };
  if (classification !== "standard") return { eligible: false, reason: "تأیید دبیر دپارتمان فقط برای خبر عادی است؛ خبر حساس به تأیید دوگانه سردبیر و مدیر سایت نیاز دارد." };
  if (!["editing", "approved"].includes(status)) return { eligible: false, reason: "تأیید تحریریه فقط برای خبر در وضعیت تدوین یا تأییدشده ممکن است." };
  const trusted = (Array.isArray(sources) ? sources : []).some((source) => trustedSourceAssessment(source?.url || source || "") != null);
  if (!trusted) return { eligible: false, reason: "برای تأیید تحریریه دست‌کم یک منبع رسمی یا خبرگزاری معتبر شناخته‌شده لازم است." };
  if (hasContradictedClaim(claims)) return { eligible: false, reason: "ادعای ردشده یا گمراه‌کننده یا مستند ناقض وجود دارد؛ انتشار تا رفع آن ممکن نیست." };
  return { eligible: true, reason: "خبر عادی با منبع معتبر و بدون ادعای ناقض، واجد شرایط تأیید تحریریه دبیر دپارتمان است." };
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
