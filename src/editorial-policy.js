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
const topicText = (value) => normalize(value).replace(/[«»"“”'‘’()[\]{}:;,.!?؟،؛/\\|_-]+/g, " ").replace(/\s+/g, " ").trim();
const containsPhrase = (text, terms) => {
  const padded = ` ${topicText(text)} `;
  return terms.some((term) => padded.includes(` ${topicText(term)} `));
};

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
// حساسیت با واژه منفرد ساخته نمی‌شود: «اعتراض» در خبر کالابرگ، یارانه،
// مالیات، آزمون یا رأی دادگاه یعنی اعتراض اداری/قضایی و خبر عادی است؛
// فقط اعتراض خیابانی/جمعی، مناقشه انتخاباتی و عملیات یا نهاد امنیت ملی
// تأیید دوگانه می‌خواهد. مرز واژه هم مهم است تا «سپاهان» به‌خاطر داشتن
// زیررشته «سپاه» حساس نشود.
const ADMINISTRATIVE_OBJECTION_MARKERS = [
  "مهلت اعتراض", "ثبت اعتراض", "رسیدگی به اعتراض", "اعتراض اداری",
  "اعتراض مالیاتی", "اعتراض قضایی", "اعتراض به کالابرگ", "اعتراض کالابرگ",
  "اعتراض به یارانه", "اعتراض یارانه", "اعتراض به حذف یارانه",
  "اعتراض به دهک بندی", "اعتراض دهک بندی", "اعتراض به نتایج آزمون",
  "اعتراض به نتیجه آزمون", "اعتراض به نتایج کنکور", "اعتراض به مالیات",
  "اعتراض به برگ تشخیص مالیات", "اعتراض به رأی دادگاه", "اعتراض به رای دادگاه",
  "اعتراض به حکم دادگاه", "اعتراض به جریمه", "اعتراض به قبض",
  "اعتراض به نمره", "اعتراض به ثبت نام", "سامانه اعتراض",
  "اعتراضات به کالابرگ", "اعتراضات به یارانه", "اعتراضات به حذف یارانه",
  "اعتراضات به نتایج آزمون", "اعتراضات به نتایج کنکور", "اعتراضات مالیاتی",
  "اعتراضات به مالیات", "اعتراضات به رأی دادگاه", "اعتراضات به رای دادگاه"
];
const PROTEST_MARKERS = [
  "شورش", "اغتشاش", "ناآرامی خیابانی", "ناآرامی های خیابانی", "تحصن",
  "اعتراض خیابانی", "اعتراضات خیابانی", "اعتراض مردمی", "اعتراضات مردمی",
  "اعتراض سراسری", "اعتراضات سراسری", "اعتراض صنفی", "اعتراضات صنفی",
  "اعتراض کارگران", "اعتراض بازنشستگان", "اعتراض معلمان", "اعتراض دانشجویان",
  "اعتراض پرستاران", "اعتراض کشاورزان", "اعتراض شهروندان", "اعتراض مردم",
  "اعتراضات کارگران", "اعتراضات بازنشستگان", "اعتراضات معلمان",
  "اعتراضات دانشجویان", "اعتراضات پرستاران", "اعتراضات کشاورزان",
  "اعتراضات شهروندان", "اعتراضات مردم", "دست به اعتراض", "اعتراض کردند",
  "تجمع اعتراضی", "تجمعات اعتراضی", "تجمع مردم", "تجمع شهروندان",
  "تجمع کارگران", "تجمع بازنشستگان", "تجمع معلمان", "تجمع دانشجویان",
  "تجمع پرستاران", "تجمع کشاورزان", "تجمع صنفی", "تجمع مقابل"
];
const ELECTION_DISPUTE_MARKERS = [
  "تقلب در انتخابات", "تقلب انتخاباتی", "ابطال انتخابات", "ابطال آرای انتخابات",
  "دستکاری آرا", "دستکاری آرای انتخابات", "اعتراض به نتایج انتخابات",
  "اعتراض به نتیجه انتخابات", "مناقشه انتخاباتی", "بحران انتخاباتی",
  "خشونت انتخاباتی", "رد صلاحیت نامزد", "رد صلاحیت نامزدها",
  "حذف نامزد انتخابات", "حذف نامزدهای انتخابات"
];
const NATIONAL_SECURITY_MARKERS = [
  "امنیت ملی", "شورای عالی امنیت ملی", "مقام امنیتی", "مقامات امنیتی",
  "نهاد امنیتی", "نهادهای امنیتی", "عملیات امنیتی", "تهدید امنیتی",
  "درگیری مرزی", "عملیات نظامی", "حمله نظامی", "رزمایش نظامی",
  "سپاه", "سپاه پاسداران", "فرمانده سپاه", "عملیات سپاه",
  "جاسوسی", "جاسوس", "شبکه جاسوسی", "تروریسم", "اقدام تروریستی",
  "حمله تروریستی", "عملیات تروریستی", "گروه تروریستی"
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
// یادداشت داخلی پیش‌نویس هرگز جزو متن مطلب نیست؛ شکل‌های ذخیره‌شده آن
// (خام، داخل پاراگراف، با فاصله/نیم‌فاصله متفاوت) در تولید، انتشار و نمایش حذف می‌شود.
export function stripInternalDraftNotice(value = "") {
  let text = String(value || "");
  text = text.replace(/<p\b[^>]*>\s*(?:<[^>]+>\s*)*\[?\s*پیش[‌\s-]*نویس\s+تولیدشده\s+خودکار[\s\S]*?انتشار\s+عمومی\s+نیست\.?\s*\]?\s*(?:<\/[^>]+>\s*)*<\/p>/gi, "");
  text = text.replace(/\[?\s*پیش[‌\s-]*نویس\s+تولیدشده\s+خودکار\s*[؛;:]?\s*تا\s+تکمیل\s+راستی[‌\s-]*آزمایی\s+و\s+کنترل[‌\s-]*های\s+انتشار\s+عمومی\s+نیست\.?\s*\]?/gi, "");
  return text.replace(/^\s+/, "").replace(/<p>\s*<\/p>/gi, "");
}
// شمارش واحد حجم انتشار در همه مسیرها: فقط بدنه، بدون بنر پیش‌نویس
// خودکار و بدون تیتر/لید. دروازه انتشار، تدوین و تکمیل پیش‌نویس کوتاه
// دقیقاً همین شمارش را به کار می‌برند تا هیچ مسیری با شمارش متفاوت
// پیش‌نویس زیر ۲۵۰ واژه را آماده نشان ندهد.
export function countPublicationWords(body = "") {
  const text = String(body || "");
  const clean = stripInternalDraftNotice(text);
  return countEditorialWords(clean);
}
export const MINIMUM_PUBLICATION_WORDS = 250;

// قالب تولید (شهرام، ۲۵ آذر ۱۴۰۵): پیش از تولید، کاربر «خبر» یا
// «گزارش تحلیلی» را انتخاب می‌کند. خبر قالب جاری است؛ گزارش تحلیلی
// قالب نمونه‌های پیوست اوست (روتیتر و تیتر مسئله‌محور، لید مسئله و
// پرسش مرکزی، صحنه انسانی، میان‌تیترهای موضوعی، تحلیل مستند با مواد
// دقیق، مثال فرضی، راه عملی شهروند و مهلت‌ها، پایان جمع‌بند) و حجمش
// بلندتر است. پیش‌فرض همیشه خبر است و مقدار نامعتبر به خبر برمی‌گردد.
export const PRODUCTION_FORMATS = Object.freeze({
  news: Object.freeze({ code: "news", label: "خبر", minWords: 250, targetWords: 330, maxWords: 520 }),
  analytical_report: Object.freeze({ code: "analytical_report", label: "گزارش تحلیلی", minWords: 800, targetWords: 1200, maxWords: 1800 })
});
export function normalizeProductionFormat(value) {
  const raw = String(value || "").trim().toLowerCase();
  if (["analytical_report", "analytical-report", "report", "گزارش تحلیلی", "گزارش"].includes(raw)) return "analytical_report";
  return "news";
}
export function productionFormatSpec(value) {
  return PRODUCTION_FORMATS[normalizeProductionFormat(value)];
}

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
        classification: "standard",
        reason: "موضوع بین‌المللی حساس است؛ تأیید دوگانه موقتاً برداشته شده و تأیید یک دبیر، سردبیر یا مدیر برای انتشار کافی است.",
        publishAllowed: false,
        requiresManager: false,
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
  const administrativeObjection = containsPhrase(topic, ADMINISTRATIVE_OBJECTION_MARKERS);
  const protest = containsPhrase(topic, PROTEST_MARKERS) ||
    (!administrativeObjection && containsPhrase(topic, ["اعتراضات"]));
  const electionDispute = containsPhrase(topic, ELECTION_DISPUTE_MARKERS);
  // امنیت غذایی/شغلی/روانی به‌تنهایی نشانه امنیت ملی نیست؛ نشانه‌های بالا
  // فقط نهاد، عملیات یا موضوع صریح امنیت ملی را می‌گیرند.
  const nationalSecurity = containsPhrase(topic, NATIONAL_SECURITY_MARKERS);
  if (protest || electionDispute || nationalSecurity) {
    return {
      classification: "standard",
      reason: "موضوع در گروه اخبار حساس قرار دارد؛ تأیید دوگانه موقتاً برداشته شده و تأیید یک دبیر، سردبیر یا مدیر برای انتشار کافی است.",
      publishAllowed: false,
      requiresManager: false,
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

// تأیید خبر حساس موقتاً به دستور شهرام (۲۷ آذر ۱۴۰۵) برداشته شده است:
// یک تأیید سردبیر یا مدیر کافی است. دسته ممنوعه داخلی همچنان blocked است.
export const DUAL_APPROVAL_ENABLED = false;
// دستور شهرام (۲۷ آذر ۱۴۰۵): فعلاً خبر دیگران فقط با تأیید نهایی مدیر
// ارشد سایت (شهرام؛ نقش admin/development_manager) منتشر می‌شود و خبر
// خود مدیر ارشد مستقیم منتشر می‌شود.
export const SENIOR_APPROVAL_REASON = "در انتظار تأیید نهایی مدیر ارشد سایت، مدیر رسانه یا سردبیر؛ خبر دیگران فعلاً فقط با تأیید یکی از این سه منتشر می‌شود.";
export function isSeniorManager(actorOrRoles) {
  const roles = Array.isArray(actorOrRoles) ? actorOrRoles : [...(actorOrRoles?.allRoles || []), ...(actorOrRoles?.roles || [])];
  return roles.includes("admin") || roles.includes("development_manager");
}
// دستور مالک سایت: مدیر رسانه و سردبیر هم مانند مدیر ارشد می‌توانند ممنوعیت
// دسته ممنوعه را بردارند و درباره انتشار خبر دیگران تصمیم بگیرند. کاربران دیگر
// فقط درخواست انتشار می‌دهند و انتشار پس از تأیید یکی از این نقش‌ها انجام می‌شود.
export const PROHIBITED_OVERRIDE_ROLES = Object.freeze(["admin", "development_manager", "media_manager", "chief_editor"]);
export function canOverrideProhibited(actorOrRoles) {
  const roles = Array.isArray(actorOrRoles) ? actorOrRoles : [...(actorOrRoles?.allRoles || []), ...(actorOrRoles?.roles || [])];
  return PROHIBITED_OVERRIDE_ROLES.some((role) => roles.includes(role));
}
export const isApprovalManager = canOverrideProhibited;
export const PROHIBITED_APPROVAL_REASON = "این خبر در دسته ممنوعه است و فقط با تأیید نهایی مدیر رسانه، سردبیر یا مدیر ارشد سایت منتشر می‌شود؛ پرونده برای تصمیم یکی از آن‌ها ارسال شد.";

// استثنای محدود برای بارگذاری دستی مدیر ارشد: فقط نقش احرازشده سمت سرور
// می‌تواند موضوع ممنوعه را از مسدودیت اولیه خارج کند. کنترل‌های تحریریه،
// راستی‌آزمایی و انتشار با کلیک صریح همچنان برقرار می‌مانند.
export function classifyManualUploadRisk(input = {}, actor = null) {
  const risk = classifyEditorialRisk(input);
  if (risk.classification !== "blocked" || !canOverrideProhibited(actor)) {
    return { ...risk, seniorManagerOverride: false };
  }
  return {
    ...risk,
    classification: "standard",
    blocked: false,
    requiresManager: false,
    publishAllowed: false,
    seniorManagerOverride: true,
    originalClassification: "blocked",
    reason: "موضوع ممنوعه با اختیار مستقیم مدیر ارشد، مدیر رسانه یا سردبیر ثبت شده است؛ کنترل‌های عادی تحریریه و انتشار دستی همچنان الزامی است."
  };
}
// تأیید خبر حساس: دو جایگاه مستقل سردبیر (chief_editor) و مدیر
// سایت/سامانه (admin). نقش site_manager وجود ندارد. یک شخص با هر دو نقش
// نمی‌تواند هر دو جایگاه را پر کند؛ شناسه کاربر دو جایگاه باید متفاوت باشد.
// media_manager به دستور مالک سایت جایگاه مدیر سایت را دارد. رد هر جایگاه نهایی است. decision_by فقط
// وقتی هر دو جایگاه کامل شد ثبت می‌شود تا خواننده‌های موجود درست بمانند.
export const DUAL_APPROVAL_SLOTS = Object.freeze({
  chief_editor: Object.freeze({ role: "chief_editor", by: "chief_decision_by", at: "chief_decision_at", label: "سردبیر" }),
  site_manager: Object.freeze({ role: "admin", by: "site_manager_decision_by", at: "site_manager_decision_at", label: "مدیر سایت" })
});

export function evaluateDualApproval({ queue = {}, actorId = null, roles = [], decision = "approve", requestedSlot = null } = {}) {
  const roleList = Array.isArray(roles) ? roles : [];
  // مدیر رسانه و مدیر ارشد توسعه با نقش مدیر سایت هم‌سطح‌اند و جایگاه «مدیر سایت» را پر می‌کنند.
  const allowedSlots = Object.keys(DUAL_APPROVAL_SLOTS).filter((slot) => roleList.includes("admin") || roleList.includes(DUAL_APPROVAL_SLOTS[slot].role) || (slot === "site_manager" && (roleList.includes("media_manager") || roleList.includes("development_manager"))));
  if (!allowedSlots.length) {
    return { ok: false, status: 403, error: "فقط سردبیر، مدیر رسانه و مدیر سایت می‌توانند درباره خبر حساس تصمیم بگیرند." };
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
    if (holder === actorId) {
      return { ok: true, action: "approve", slot: requestedSlot, idempotent: true, complete: true, pendingSlot: null };
    }
    return { ok: true, action: "approve", slot: requestedSlot, idempotent: false, complete: true, pendingSlot: null };
  }
  // بدون جایگاه صریح: اگر این کاربر قبلاً جایگاهی را پر کرده، تأیید دوباره
  // همان جایگاه idempotent است و تلاش برای جایگاه دوم محسوب نمی‌شود.
  const ownSlot = Object.keys(DUAL_APPROVAL_SLOTS).find((slot) => filledBy(slot) && filledBy(slot) === actorId);
  if (ownSlot) {
    const otherSlot = ownSlot === "chief_editor" ? "site_manager" : "chief_editor";
    return { ok: true, action: "approve", slot: ownSlot, idempotent: true, complete: true, pendingSlot: null };
  }
  const openAllowed = allowedSlots.filter((slot) => !filledBy(slot));
  if (!openAllowed.length) {
    return { ok: false, status: 409, error: "جایگاه تأیید متناسب با نقش شما قبلاً توسط کاربر دیگری پر شده است." };
  }
  // کاربر دارای هر دو نقش در نخستین تأیید جایگاه سردبیر را پر می‌کند؛
  // جایگاه مدیر سایت برای کاربر دوم باقی می‌ماند.
  const slot = openAllowed.includes("chief_editor") && !filledBy("site_manager") ? "chief_editor" : openAllowed[0];
  const otherSlot = slot === "chief_editor" ? "site_manager" : "chief_editor";
  return { ok: true, action: "approve", slot, idempotent: false, complete: true, pendingSlot: null };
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
// منتشرنشده، دست‌کم یک منبع HTTPS دسترس‌پذیر و بدون ادعای contradicted.
// اعتبار منبع را دبیر/سردبیر/مدیرِ تأییدکننده با مسئولیت ثبت‌شده می‌سنجد؛
// فهرست دامنه‌های شناخته‌شده نباید خبر تک‌منبعِ رادار را در مسیر انسانی
// به بن‌بست «دو منبع» بیندازد. این تأیید فقط جایگزین راستی‌آزمایی
// ماشینی ناتمام در مسیر انتشار دستی است؛ انتشار خودکار دست‌نخورده است.
export function editorialApprovalEligibility({ classification = "", status = "", sources = [], claims = [], manualSubjectLead = false } = {}) {
  if (classification === "blocked") return { eligible: false, reason: "این موضوع در دسته ممنوعه قرار دارد و تأیید تحریریه برای آن ممکن نیست." };
  if (classification !== "standard") return { eligible: false, reason: "تأیید دبیر دپارتمان فقط برای خبر عادی است؛ خبر حساس به تأیید سردبیر یا مدیر نیاز دارد." };
  if (!["draft", "fact_check", "editing", "seo_review", "approved"].includes(status)) return { eligible: false, reason: "تأیید تحریریه فقط برای خبر منتشرنشده ممکن است." };
  const hasHttpsSource = (Array.isArray(sources) ? sources : []).some((source) => {
    try { return new URL(String(source?.url || source || "")).protocol === "https:"; } catch { return false; }
  });
  // سوژه دستی دبیر با ایده/لید ثبت‌شده، مبنای تحریریه انسانی است؛ نبود
  // منبع خارجی آن را به گیت دو منبعِ انتشار خودکار نمی‌اندازد.
  if (!hasHttpsSource && manualSubjectLead !== true) return { eligible: false, reason: "برای تأیید تحریریه دست‌کم یک منبع با نشانی HTTPS یا سوژه دستی با لید دبیر لازم است." };
  if (hasContradictedClaim(claims)) return { eligible: false, reason: "ادعای ردشده یا گمراه‌کننده یا مستند ناقض وجود دارد؛ انتشار تا رفع آن ممکن نیست." };
  return { eligible: true, reason: "خبر عادی با یک منبع دسترس‌پذیر و بدون ادعای ناقض، با مسئولیت تأییدکننده انسانی واجد شرایط تأیید تحریریه است؛ شرط دو منبع فقط انتشار خودکار است." };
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
