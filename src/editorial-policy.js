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

// دسته پیش‌تر ممنوعه (دستور شهرام، ۲۶ دسامبر ۲۰۲۶ و اصلاحیه همان روز:
// «فقط تایید سردبیر و مدیر سامانه و کس دیگری این امکان را نداشته
// باشد»): بازداشت، دستگیری، حبس/زندان غیرتقنینی، توقیف اشخاص و امنیت
// داخلی دیگر blocked مطلق نیستند؛ خبر حساس‌اند (manager_review) و فقط
// با تأیید ثبت‌شده سردبیر (chief_editor) یا مدیر سامانه (admin) قابل
// انتشارند. بدون آن
// تأیید انتشار بسته است و انتشار خودکار برای این دسته هرگز مجاز نیست.
// جغرافیا یا دپارتمان (از جمله بین‌الملل) این شرط را تنزل نمی‌دهد.
// استثنای تقنینی فقط برای نشانه‌های مجازات
// (حبس/زندان/زندانی) است: طرح/لایحه/مصوبه اصلاح مجازات خبر تقنینی است،
// نه خبر بازداشت؛ ولی رویداد واقعی بازداشت حتی با ذکر طرح در متن مسدود است.
const PENALTY_MARKERS = ["حبس", "زندان", "زندانی"];
const BANNED_EVENT_MARKERS = [
  "بازداشت", "دستگیری", "دستگیر شد", "بازداشت شد", "بازداشتگاه"
];
const STRONG_BANNED_MARKERS = [
  "توقیف روزنامه نگار", "توقیف فعال", "توقیف شخص", "توقیف اشخاص", "توقیف افراد",
  "امنیت داخلی", "امنیتی داخلی",
  "پرونده امنیتی", "اتهام امنیتی", "اقدام علیه امنیت"
];
const LEGISLATIVE_MARKERS = ["طرح", "لایحه", "مصوبه", "تصویب"];
// طبقه‌بندی معنایی است، نه کلیدواژه‌ای: ذکر «حبس/مجازات» در استناد به
// ماده قانون یا تحلیل حقوقی (مثل ماده ۵۵ قانون وکالت و حبس تأدیبی در
// گزارش تحلیلی مؤسسات حقوقی) خبر بازداشت نیست و مسدود نمی‌شود. ممنوع،
// موضوعِ خبر بازداشت/دستگیری/حبس اشخاص و امنیت داخلی است؛ رویداد عینی
// (بازداشت شد، به حبس محکوم شد، روانه زندان شد) در هر بافتی مسدود است.
const LEGAL_CITATION_MARKERS = [
  "ماده", "قانون", "مقرر می کند", "مقرر کرده", "پیش بینی شده", "پیش بینی کرده",
  "ضمانت اجرا", "شیوه نامه", "آیین نامه", "بخشنامه", "قانونگذار", "قانون گذار",
  "قانون اساسی", "رأی هیأت عمومی", "رای هیات عمومی", "آیین دادرسی"
];
const LEGAL_ANALYSIS_MARKERS = [
  ...LEGAL_CITATION_MARKERS, ...LEGISLATIVE_MARKERS,
  "مجازات", "تأدیبی", "تادیبی", "تحلیل حقوقی", "گزارش تحلیلی",
  "وکالت", "وکیل", "کانون وکلا", "استقلال وکیل", "جایگزین حبس", "جایگزین های حبس"
];
const CONCRETE_BANNED_PATTERNS = [
  /(?:بازداشت|دستگیر) (?:شد|شده|هستند|است|کرد|کردند)/,
  /در بازداشت (?:است|هستند|به سر)/,
  /به حبس محکوم/, /حبس (?:یک|دو|سه|چند) /,
  /روانه زندان/, /به زندان (?:رفت|افتاد|محکوم|منتقل)/,
  /زندانی (?:شد|شده|است)/
];
const hasConcreteBannedEvent = (text) => CONCRETE_BANNED_PATTERNS.some((pattern) => pattern.test(normalize(text)));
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

// قاعده شهرام (۲ دی ۱۴۰۵): خبر صرفاً اطلاع‌رسانی، به‌ویژه معرفی کتاب و
// فراخوان همکاری، لازم نیست مستند به قانون شود و به حداقل واژه خبرهای
// معمولی هم مجبور نیست. صفحه ثابت سایت (مثل فراخوان همکاری در
// /cooperation) اصلاً سوژه تولید خبر نیست.
export const INFORMATIONAL_NEWS_PATTERN = /(?:معرفی|رونمایی|انتشار|منتشر شدن|منتشر شد|به بازار آمدن|در دسترس قرار گرفتن)[^.؟!]{0,80}(?:کتاب|جلد|نشریه|مجله|ماهنامه|فصلنامه)|(?:کتاب|جلد|نشریه|مجله)[^.؟!]{0,80}(?:منتشر شد|رونمایی شد|معرفی شد|به بازار آمد)|(?:برگزاری|برگزار می‌شود|برگزار شد)[^.؟!]{0,60}(?:نشست|همایش|وبینار|جشنواره|نمایشگاه|مراسم)|فراخوان[^.؟!]{0,80}(?:همکاری|مقاله|همایش|جشنواره|ثبت‌نام|ثبت نام|جذب)|دعوت به همکاری/;
export function isInformationalNews(...parts) {
  return INFORMATIONAL_NEWS_PATTERN.test(parts.flat(Infinity).map((part) => String(part || "")).join(" "));
}
export function isFixedPageSubject(row = {}) {
  const slug = String(row.slug || "").trim().toLowerCase();
  const url = String(row.item_url || row.url || row.source_url || "").trim().toLowerCase();
  const title = normalize(row.title || row.article_title || "");
  return slug === "cooperation" || /(?:^|\/)cooperation(?:[/?#]|$)/.test(url) ||
    title === normalize("فراخوان همکاری با پایگاه خبری «فصل سوم»") ||
    title === normalize("فراخوان همکاری با پایگاه خبری فصل سوم");
}
export function isInformationalArticle(row = {}) {
  return isFixedPageSubject(row) || isInformationalNews(row.title, row.article_title, row.kicker, row.lead, row.summary);
}
// دستور شهرام (۲ دی ۱۴۰۵): در بخش چندرسانه‌ای محدودیت ۲۵۰ تا ۴۰۰ واژه
// برداشته شود؛ متن کلیپ می‌تواند کوتاه یا بلند باشد و با شمار واژه گیر
// نکند. این معافیت فقط به بخش چندرسانه‌ای است و خبرهای دیگر سر جایشان‌اند.
export function isMultimediaArticle(row = {}) {
  const code = String(row.desk_code || row.deskCode || row.ai_desk_code || "").trim().toLowerCase();
  const deskId = String(row.desk_id || row.deskId || "").trim().toLowerCase();
  const deskTitle = normalize(row.desk_title || row.deskTitle || "");
  return code === "multimedia" || deskId === "desk-multimedia" || deskTitle === normalize("چندرسانه‌ای");
}
export function articleMinimumWords(row = {}) {
  if (isMultimediaArticle(row)) return 0;
  if (normalizeProductionFormat(row.production_format || row.article_production_format || row.format) !== "analytical_report" && isInformationalArticle(row)) return 0;
  return productionFormatSpec(row.production_format || row.article_production_format || row.format).minWords;
}
export function articleMaximumWords(row = {}) {
  if (isMultimediaArticle(row)) return null;
  return productionFormatSpec(row.production_format || row.article_production_format || row.format).maxWords;
}

export function validateEditorialLength(input = {}) {
  const type = normalize(input.contentType || input.articleType || input.kind || "");
  const format = normalizeProductionFormat(input.productionFormat || input.production_format || input.format || "");
  const isReport = format === "analytical_report" || ["analytical_report", "گزارش تحلیلی", "گزارش"].includes(type);
  const isNews = ["news", "خبر", "خبر روز"].includes(type);
  if (!isNews && !isReport) {
    return { passed: true, wordCount: countEditorialWords(input.body || input.content || ""), minimum: null };
  }
  const wordCount = countPublicationWords(input.body || input.content || "");
  const minimum = isReport ? PRODUCTION_FORMATS.analytical_report.minWords : articleMinimumWords(input);
  const label = isReport ? "گزارش تحلیلی" : "خبر";
  return {
    passed: wordCount >= minimum,
    wordCount,
    minimum,
    reason: wordCount >= minimum
      ? `حداقل حجم ${label} رعایت شده است.`
      : `متن ${label} ${wordCount} واژه دارد و برای انتشار باید دست‌کم ${minimum} واژه باشد.`
  };
}

// ── تأیید مدیر رسانه یا سردبیر برای دسته پیش‌تر ممنوعه ───────────────
// دستور اصلاحی شهرام (۵ دی ۱۴۰۵): «فقط تایید سردبیر و مدیر سامانه و
// کس دیگری این امکان را نداشته باشد». مدیر سامانه فقط admin و سردبیر
// فقط chief_editor است؛ دبیران دپارتمان و هیچ نقش دیگری تأییدکننده
// این دسته نیستند. مدیر ارشد/مدیر سایت برای انتشار نهایی خبر دیگران
// سر جایش است، اما development_manager به‌تنهایی تأییدکننده نیست.
export const FORMER_BANNED_APPROVAL_REASON = "موضوع در دسته پیش‌تر ممنوعه بازداشت، دستگیری، حبس اشخاص، توقیف اشخاص یا امنیت داخلی قرار دارد؛ انتشار آن فقط با تأیید ثبت‌شده مدیر رسانه یا سردبیر ممکن است و کس دیگری این امکان را ندارد و انتشار خودکار آن هرگز مجاز نیست.";
export const DEPARTMENT_EDITOR_APPROVAL_ROLES = Object.freeze([
  "dept_citizenship_editor", "dept_society_editor", "dept_education_editor",
  "dept_business_editor", "dept_multimedia_editor", "dept_international_editor",
  "dept_other_editor"
]);
export const EDITOR_OR_ADMIN_APPROVAL_ROLES = Object.freeze([
  "media_manager", "chief_editor", "admin"
]);
export function editorOrAdminApprovalSlot(actorOrRoles) {
  const roles = Array.isArray(actorOrRoles) ? actorOrRoles : (actorOrRoles?.roles || []);
  if (roles.includes("media_manager") || roles.includes("admin")) return "site_manager";
  if (roles.includes("chief_editor")) return "chief_editor";
  return null;
}
export function isEditorOrAdminApprover(actorOrRoles) {
  return editorOrAdminApprovalSlot(actorOrRoles) !== null;
}
// تأیید ثبت‌شده روی ردیف صف: فقط ستون مدیر رسانه یا سردبیر. تأیید
// دبیر دپارتمان برای این دسته معتبر نیست و هرگز شمرده نمی‌شود.
// decision_by به‌تنهایی کافی نیست، چون تأیید نهایی مدیر ارشد است و
// ممکن است بدون تأیید دبیر/مدیر سامانه ثبت شده باشد.
export function hasRecordedEditorOrAdminApproval(queue = {}) {
  return Boolean(queue?.chief_decision_by || queue?.site_manager_decision_by);
}

export function classifyEditorialRisk(input = {}) {
  // اسکن موضوعی تیتر/خلاصه/لید و بدنه کامل را می‌خواند؛ نشانه ممنوعه
  // پنهان در بدنه هم گرفته می‌شود.
  const bodyText = String(input.body || input.content || "").replace(/<[^>]*>/g, " ");
  const subjectText = normalize([input.title, input.summary, input.lead].join(" "));
  const topic = normalize([input.title, input.summary, input.lead, input.deskTitle, bodyText].join(" "));
  // معنایی: نشانه قوی و رویداد عینی همیشه مسدود است. نشانه مجازات در
  // بافت استناد قانونی/تحلیل حقوقی و نشانه رویداد در جمله استنادیِ قانون
  // (بدون رویداد عینی) موضوع ممنوعه نیست؛ ولی موضوعِ تیتر/لیدِ بازداشت
  // یا حبس شخص، با ذکر قانون در بدنه هم مسدود می‌ماند.
  const isAnalyticalReport = normalizeProductionFormat(input.production_format || input.format) === "analytical_report" ||
    containsAny(normalize([input.kicker, input.title].join(" ")), ["گزارش تحلیلی"]);
  const subjectLegalContext = containsAny(subjectText, LEGAL_ANALYSIS_MARKERS);
  const subjectBanned =
    containsAny(subjectText, BANNED_EVENT_MARKERS) ||
    (containsAny(subjectText, PENALTY_MARKERS) && !subjectLegalContext && !isAnalyticalReport);
  const bodySentences = bodyText.split(/[.!؟\n]+/).map((sentence) => sentence.trim()).filter(Boolean);
  const bodyBanned = bodySentences.some((sentence) => {
    const text = normalize(sentence);
    if (hasConcreteBannedEvent(text)) return true;
    if (containsAny(text, BANNED_EVENT_MARKERS)) return !containsAny(text, LEGAL_CITATION_MARKERS);
    if (containsAny(text, PENALTY_MARKERS)) return !containsAny(text, LEGAL_ANALYSIS_MARKERS) && !isAnalyticalReport;
    return false;
  });
  if (containsAny(topic, STRONG_BANNED_MARKERS) || hasConcreteBannedEvent(topic) || subjectBanned || bodyBanned) {
    return {
      classification: "manager_review",
      reason: FORMER_BANNED_APPROVAL_REASON,
      publishAllowed: false,
      requiresManager: true,
      blocked: false,
      formerBanned: true,
      requiresEditorOrAdminApproval: true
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
      blocked: false,
      formerBanned: false,
      requiresEditorOrAdminApproval: false
    };
  }
  return {
    classification: "standard",
    reason: "موضوع در گروه خبرهای عادی قرار دارد؛ پس از تکمیل کنترل‌های تحریریه، دستور انتشار دبیر دپارتمان کافی است.",
    publishAllowed: false,
    requiresManager: false,
    blocked: false,
    formerBanned: false,
    requiresEditorOrAdminApproval: false
  };
}

// تأیید دوگانه خبر حساس موقتاً به دستور شهرام (۲۷ آذر ۱۴۰۵) برداشته شده
// است: تأیید نهایی خبر دیگران با مدیر ارشد است. دسته پیش‌تر ممنوعه از
// ۲۶ دسامبر ۲۰۲۶ حساس است و تأیید ثبت‌شده مدیر رسانه یا سردبیر می‌خواهد.
export const DUAL_APPROVAL_ENABLED = false;
// دستور شهرام (۲۷ آذر ۱۴۰۵): فعلاً خبر دیگران فقط با تأیید نهایی مدیر
// ارشد سایت (شهرام؛ نقش admin/development_manager) منتشر می‌شود و خبر
// خود مدیر ارشد مستقیم منتشر می‌شود.
export const SENIOR_APPROVAL_REASON = "در انتظار تأیید نهایی؛ انتشار با مدیر رسانه، سردبیر، مدیر سامانه یا دبیر همان دپارتمان است.";
export function isSeniorManager(actorOrRoles) {
  // فقط نقش فعال: شهرام وقتی با نقش دیگری وارد شده، اختیار مدیر ارشد ندارد.
  const roles = Array.isArray(actorOrRoles) ? actorOrRoles : (actorOrRoles?.roles || []);
  return roles.includes("admin") || roles.includes("development_manager") || roles.includes("media_manager");
}
// دسته پیش‌تر ممنوعه override بی‌تأیید ندارد: انتشارش فقط با تأیید
// ثبت‌شده مدیر رسانه یا سردبیر و تأیید نهایی انتشار خبر دیگران با مدیر ارشد است.
export const isApprovalManager = isSeniorManager;
// مدیر ارشد = مدیر سایت (دستور ۳ دی ۱۴۰۵)؛ جایگاه site_manager در صف
// تصمیم با نقش فعال admin یا development_manager پر می‌شود.
export const isSiteManager = isSeniorManager;

// بارگذاری دستی هم از شرط تأیید دسته پیش‌تر ممنوعه مستثنا نیست؛
// طبقه‌بندی manager_review می‌ماند و هیچ نقشی آن را به standard تبدیل نمی‌کند.
export function classifyManualUploadRisk(input = {}, _actor = null) {
  return { ...classifyEditorialRisk(input), seniorManagerOverride: false };
}
// تأیید خبر حساس: دو جایگاه مستقل سردبیر (chief_editor) و مدیر
// سایت/سامانه (admin). نقش site_manager وجود ندارد. یک شخص با هر دو نقش
// نمی‌تواند هر دو جایگاه را پر کند؛ شناسه کاربر دو جایگاه باید متفاوت باشد.
// media_manager به دستور مالک سایت جایگاه مدیر سایت را دارد. رد هر جایگاه نهایی است. decision_by فقط
// وقتی هر دو جایگاه کامل شد ثبت می‌شود تا خواننده‌های موجود درست بمانند.
export const DUAL_APPROVAL_SLOTS = Object.freeze({
  chief_editor: Object.freeze({ role: "chief_editor", by: "chief_decision_by", at: "chief_decision_at", label: "سردبیر" }),
  site_manager: Object.freeze({ role: "admin", roles: Object.freeze(["admin", "development_manager"]), by: "site_manager_decision_by", at: "site_manager_decision_at", label: "مدیر رسانه" }),
  dept_editor: Object.freeze({ role: "dept_editor", roles: DEPARTMENT_EDITOR_APPROVAL_ROLES, by: "dept_editor_approved_by", at: "dept_editor_approved_at", label: "دبیر دپارتمان" })
});

export function evaluateDualApproval({ queue = {}, actorId = null, roles = [], decision = "approve", requestedSlot = null, formerBanned = false } = {}) {
  const roleList = Array.isArray(roles) ? roles : [];
  if (formerBanned) {
    // دسته پیش‌تر ممنوعه: فقط یک تأیید ثبت‌شده سردبیر (chief_editor)
    // یا مدیر سامانه (admin) کافی است و کس دیگری این امکان را ندارد؛
    // دبیران دپارتمان، development_manager، مدیرمسئول و مدیر رسانه
    // تأییدکننده این دسته نیستند. رد برای مدیران تحریریه آزاد است.
    const approverSlot = editorOrAdminApprovalSlot(roleList);
    const manager = roleList.some((role) => ["admin", "development_manager", "media_manager", "chief_editor", "managing_director"].includes(role));
    if (decision === "reject") {
      const deptEditor = roleList.some((role) => DEPARTMENT_EDITOR_APPROVAL_ROLES.includes(role));
      if (!manager && !approverSlot && !deptEditor) return { ok: false, status: 403, error: "فقط مدیران تحریریه یا دبیر دپارتمان می‌توانند این مورد را رد کنند." };
      // رد، تأیید نیست: تصمیم رد دبیر دپارتمان فقط در ستون خودش ثبت
      // می‌شود و هرگز ستون سردبیر/مدیر سامانه را پر نمی‌کند.
      return { ok: true, action: "reject", slot: approverSlot || (deptEditor ? "dept_editor" : null), complete: true, pendingSlot: null };
    }
    if (decision !== "approve") return { ok: false, status: 400, error: "تصمیم معتبر نیست." };
    if (!approverSlot) {
      return { ok: false, status: 403, error: "انتشار این خبر فقط با تأیید ثبت‌شده مدیر رسانه یا سردبیر ممکن است و کس دیگری این امکان را ندارد." };
    }
    if (requestedSlot && requestedSlot !== approverSlot && !(approverSlot === "site_manager" && requestedSlot === "chief_editor")) {
      return { ok: false, status: 403, error: "نقش شما اجازه تأیید در جایگاه درخواستی را نمی‌دهد؛ جایگاه شما «" + DUAL_APPROVAL_SLOTS[approverSlot].label + "» است." };
    }
    const holder = queue[DUAL_APPROVAL_SLOTS[approverSlot].by] || null;
    return { ok: true, action: "approve", slot: approverSlot, idempotent: Boolean(holder) && holder === actorId, complete: true, pendingSlot: null, formerBanned: true };
  }
  // تأیید دوگانه حساس فعلاً برداشته شده و تأیید نهایی فقط مدیر ارشد است؛
  // رد کردن برای مدیران تحریریه آزاد است. جایگاه ثبت‌شده همان مدیر سایت است.
  const senior = roleList.includes("admin") || roleList.includes("development_manager") || roleList.includes("media_manager") || roleList.includes("chief_editor");
  const manager = senior || roleList.some((role) => ["media_manager", "chief_editor", "managing_director"].includes(role));
  if (decision === "approve" && !senior) {
    return { ok: false, status: 403, error: SENIOR_APPROVAL_REASON };
  }
  const allowedSlots = manager ? ["site_manager"] : [];
  if (!allowedSlots.length) {
    return { ok: false, status: 403, error: "فقط مدیران تحریریه می‌توانند درباره این خبر تصمیم بگیرند و تأیید نهایی فقط با مدیر ارشد است." };
  }
  if (decision === "reject") {
    return { ok: true, action: "reject", slot: allowedSlots[0], complete: true, pendingSlot: null };
  }
  if (decision !== "approve") return { ok: false, status: 400, error: "تصمیم معتبر نیست." };
  const filledBy = (slot) => queue[DUAL_APPROVAL_SLOTS[slot].by] || null;
  if (requestedSlot) {
    if (!DUAL_APPROVAL_SLOTS[requestedSlot]) return { ok: false, status: 400, error: "جایگاه تأیید معتبر نیست." };
    // پنل ممکن است جایگاه قدیمی سردبیر را بفرستد؛ تأیید نهایی مدیر ارشد
    // در جایگاه مدیر سایت ثبت می‌شود تا رابط کاربری نشکند.
    if (senior && requestedSlot === "chief_editor") requestedSlot = "site_manager";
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
  const ownSlot = allowedSlots.find((slot) => filledBy(slot) && filledBy(slot) === actorId);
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
  const slot = openAllowed[0];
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
export function editorialApprovalEligibility({ classification = "", status = "", sources = [], claims = [], manualSubjectLead = false, formerBanned = false, actorRoles = null, approvalRecorded = false } = {}) {
  if (classification === "blocked") return { eligible: false, reason: "این پرونده با طبقه‌بندی قدیمی مسدود ثبت شده است؛ نخست باید به صف تأیید مدیر رسانه یا سردبیر منتقل شود." };
  if (classification !== "standard") {
    // دسته پیش‌تر ممنوعه: تأیید تحریریه فقط وقتی واجد شرایط است که
    // تأییدکننده سردبیر/مدیر سامانه باشد یا تأییدش از پیش ثبت شده باشد.
    const approver = approvalRecorded === true || (Array.isArray(actorRoles) && isEditorOrAdminApprover(actorRoles));
    if (!(formerBanned === true && classification === "manager_review" && approver)) {
      return { eligible: false, reason: formerBanned === true ? FORMER_BANNED_APPROVAL_REASON : "تأیید دبیر دپارتمان فقط برای خبر عادی است؛ خبر حساس به تأیید سردبیر یا مدیر نیاز دارد." };
    }
  }
  if (!["draft", "fact_check", "editing", "seo_review", "approved"].includes(status)) return { eligible: false, reason: "تأیید تحریریه فقط برای خبر منتشرنشده ممکن است." };
  const hasHttpsSource = (Array.isArray(sources) ? sources : []).some((source) => {
    try { return new URL(String(source?.url || source || "")).protocol === "https:"; } catch { return false; }
  });
  // سوژه دستی دبیر با ایده/لید ثبت‌شده، مبنای تحریریه انسانی است؛ نبود
  // منبع خارجی آن را به گیت دو منبعِ انتشار خودکار نمی‌اندازد.
  if (!hasHttpsSource && manualSubjectLead !== true) return { eligible: false, reason: "برای تأیید تحریریه دست‌کم یک منبع با نشانی HTTPS یا سوژه دستی با لید دبیر لازم است." };
  if (hasContradictedClaim(claims)) return { eligible: false, reason: "ادعای ردشده یا گمراه‌کننده یا مستند ناقض وجود دارد؛ انتشار تا رفع آن ممکن نیست." };
  return { eligible: true, reason: formerBanned === true
    ? "خبر حساس دسته پیش‌تر ممنوعه با تأیید ثبت‌شده مدیر رسانه یا سردبیر و یک منبع دسترس‌پذیر و بدون ادعای ناقض واجد شرایط ادامه مسیر انسانی است؛ انتشار خودکار آن هرگز مجاز نیست."
    : "خبر عادی با یک منبع دسترس‌پذیر و بدون ادعای ناقض، با مسئولیت تأییدکننده انسانی واجد شرایط تأیید تحریریه است؛ شرط دو منبع فقط انتشار خودکار است." };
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
