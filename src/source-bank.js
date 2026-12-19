// بانک منابع: فقط نام منبع و نشانی صفحه اصلی، یک ردیف برای هر دامنه.
// پیوند منبع هر خبر زیر همان خبر می‌ماند و در بانک تکرار نمی‌شود؛
// جدول sources (پیوندهای خبرها) دست‌نخورده است و بانک از روی آن و
// منابع رادار، روزانه تکمیل و بدون تکرار نگه داشته می‌شود.

const KNOWN_NAMES = {
  "isna.ir": "خبرگزاری ایسنا", "irna.ir": "خبرگزاری ایرنا",
  "tasnimnews.com": "خبرگزاری تسنیم", "mehrnews.com": "خبرگزاری مهر",
  "farsnews.ir": "خبرگزاری فارس", "ilna.ir": "خبرگزاری ایلنا",
  "mizanonline.ir": "خبرگزاری میزان", "khabaronline.ir": "خبرآنلاین",
  "entekhab.ir": "انتخاب", "asriran.com": "عصر ایران",
  "tabnak.ir": "تابناک", "fararu.com": "فرارو",
  "donya-e-eqtesad.com": "دنیای اقتصاد", "eghtesadonline.com": "اقتصادآنلاین",
  "hamshahrionline.ir": "همشهری آنلاین", "noyabpress.ir": "نویاب‌پرس",
  "rrk.ir": "روزنامه رسمی جمهوری اسلامی ایران",
  "qavanin.ir": "سامانه ملی قوانین و مقررات",
  "dotic.ir": "پایگاه ملی اطلاع‌رسانی قوانین و مقررات کشور",
  "dolat.ir": "پایگاه اطلاع‌رسانی دولت",
  "sccr.ir": "شورای عالی انقلاب فرهنگی",
  "intamedia.ir": "سازمان امور مالیاتی کشور", "tax.gov.ir": "سازمان امور مالیاتی کشور",
  "cbi.ir": "بانک مرکزی جمهوری اسلامی ایران",
  "ibanet.org": "کانون وکلای بین‌المللی",
  "vokalapress.ir": "وکلاپرس",
  "scoda.org": "اسکودا — اتحادیه سراسری کانون‌های وکلای دادگستری ایران",
  "icbar.ir": "کانون وکلای دادگستری مرکز",
  "bazresi.ir": "سازمان بازرسی کل کشور",
  "tamin.ir": "سازمان تأمین اجتماعی",
  "lvp.ir": "معاونت حقوقی رئیس‌جمهور",
  "judiciary.ir": "قوه قضاییه جمهوری اسلامی ایران",
};

// دسته‌های بانک منابع برای تحریریه حقوقی؛ ترتیب نمایش در پنل همین است.
export const SOURCE_CATEGORIES = [
  { key: "official_regulations", label: "رسمی و مقررات" },
  { key: "judiciary", label: "قوه قضاییه و دادگستری" },
  { key: "advocacy", label: "وکالت و داوری" },
  { key: "government_parliament", label: "دولت و مجلس" },
  { key: "agencies", label: "خبرگزاری‌ها" },
  { key: "economic", label: "اقتصادی و مالی" },
  { key: "international", label: "بین‌المللی" },
  { key: "provincial", label: "استانی" },
  { key: "other", label: "سایر" },
];
export const SOURCE_CATEGORY_KEYS = SOURCE_CATEGORIES.map((c) => c.key);

const KNOWN_CATEGORIES = {
  "rrk.ir": "official_regulations", "qavanin.ir": "official_regulations",
  "dotic.ir": "official_regulations", "foia.iran.gov.ir": "official_regulations",
  "bazresi.ir": "judiciary", "tamin.ir": "judiciary", "judiciary.ir": "judiciary",
  "lvp.ir": "government_parliament",
  "mizanonline.ir": "judiciary", "adliran.ir": "judiciary",
  "divan-edalat.ir": "judiciary", "dadrahnama.ir": "judiciary",
  "ssaa.ir": "judiciary", "lmo.ir": "judiciary", "prisons.ir": "judiciary",
  "vokalapress.ir": "advocacy", "ibanet.org": "advocacy",
  "icbar.ir": "advocacy", "scoda.org": "advocacy", "haghparvar.ir": "advocacy",
  "dolat.ir": "government_parliament", "sccr.ir": "government_parliament",
  "majlis.ir": "government_parliament", "rc.majlis.ir": "government_parliament",
  "icana.ir": "government_parliament", "president.ir": "government_parliament",
  "leader.ir": "government_parliament", "maslahat.ir": "government_parliament",
  "shora-gc.ir": "government_parliament", "mporg.ir": "government_parliament",
  "isna.ir": "agencies", "irna.ir": "agencies", "tasnimnews.com": "agencies",
  "tasnimnews.ir": "agencies", "mehrnews.com": "agencies", "farsnews.ir": "agencies",
  "ilna.ir": "agencies", "khabaronline.ir": "agencies", "entekhab.ir": "agencies",
  "asriran.com": "agencies", "tabnak.ir": "agencies", "fararu.com": "agencies",
  "hamshahrionline.ir": "agencies", "noyabpress.ir": "agencies",
  "ana.ir": "agencies", "snn.ir": "agencies", "iqna.ir": "agencies",
  "shabestan.ir": "agencies", "nournews.ir": "agencies", "alef.ir": "agencies",
  "baztab.ir": "agencies", "iribnews.ir": "agencies", "pana.ir": "agencies",
  "intamedia.ir": "economic", "tax.gov.ir": "economic", "cbi.ir": "economic",
  "donya-e-eqtesad.com": "economic", "eghtesadonline.com": "economic",
  "ecoiran.com": "economic", "econews.ir": "economic", "banker.ir": "economic",
  "bloomberg.com": "economic", "ft.com": "economic",
  "bbc.com": "international", "dw.com": "international", "france24.com": "international",
  "theguardian.com": "international", "aljazeera.com": "international",
  "reuters.com": "international", "apnews.com": "international", "afp.com": "international",
  "economist.com": "international", "nytimes.com": "international",
  "washingtonpost.com": "international", "middleeasteye.net": "international",
  "al-monitor.com": "international", "euronews.com": "international",
  "ungeneva.org": "international", "un.org": "international",
  "hudoc.echr.coe.int": "international", "coe.int": "international",
  "icj-cij.org": "international", "ilo.org": "international",
  "ohchr.org": "international", "worldbank.org": "international",
};

export function sourceCategory(domain, name, type) {
  const d = String(domain || "").toLowerCase().replace(/^www\./, "");
  if (KNOWN_CATEGORIES[d]) return KNOWN_CATEGORIES[d];
  const n = String(name || "");
  if (/روزنامه رسمی|قوانین و مقررات|سامانه ملی قوانین/.test(n)) return "official_regulations";
  if (/قوه قضاییه|دادگستری|دیوان عدالت|دیوان عالی|ثبت اسناد|پزشکی قانونی|سازمان زندان|دادگاه/.test(n)) return "judiciary";
  if (/وکلا|وکالت|داوری|کانون وکلای|مرکز وکلا/.test(n)) return "advocacy";
  if (/مجلس شورای اسلامی|پایگاه اطلاع‌رسانی دولت|ریاست‌جمهوری|ریاست جمهوری|شورای نگهبان|مجمع تشخیص|شورای عالی انقلاب فرهنگی|وزارت/.test(n)) return "government_parliament";
  if (/بانک مرکزی|امور مالیاتی|بورس|اقتصاد|گمرک|بیمه مرکزی|صندوق توسعه/.test(n)) return "economic";
  if (/بین‌المللی|بین المللی|سازمان ملل|دادگاه اروپایی/.test(n)) return "international";
  if (/استان|استانی/.test(n)) return "provincial";
  if (/خبرگزاری|خبرآنلاین|پایگاه خبری|روزنامه/.test(n)) return "agencies";
  if (type === "official") return "official_regulations";
  return "other";
}

export function sourceDomain(value) {
  try {
    const host = new URL(String(value || "")).hostname.toLowerCase();
    return host.replace(/^www\./, "") || null;
  } catch { return null; }
}

export function homepageUrl(value) {
  const domain = sourceDomain(value);
  return domain ? `https://${domain}/` : null;
}

const GENERIC_TITLES = new Set(["منبع پیوندخورده", "منبع", "source"]);
function usableName(title, domain) {
  const name = String(title || "").trim();
  if (!name || GENERIC_TITLES.has(name)) return null;
  // تیتر خبر (جمله بلند) نام منبع نیست.
  if (name.length > 40) return null;
  return name;
}

// منابع رسمی و اولویت‌دار رصد حقوقی و قضایی؛ مستقل از اینکه قبلاً در خبرها
// یا خوراک‌های رادار استفاده شده باشند، در بانک منابع ثبت می‌شوند.
const CURATED_LEGAL_SOURCES = [
  ["روزنامه رسمی جمهوری اسلامی ایران", "https://rrk.ir/"],
  ["سامانه ملی قوانین و مقررات کشور", "https://qavanin.ir/"],
  ["پایگاه ملی اطلاع‌رسانی قوانین و مقررات کشور", "https://dotic.ir/"],
  ["خبرگزاری میزان — رسانه رسمی قوه قضاییه", "https://mizanonline.ir/"],
  ["دیوان عدالت اداری", "https://divan-edalat.ir/"],
  ["مجلس شورای اسلامی", "https://majlis.ir/"],
  ["شورای نگهبان", "https://shora-gc.ir/"],
  ["معاونت حقوقی رئیس‌جمهور", "https://lvp.ir/"],
  ["سازمان ثبت اسناد و املاک کشور", "https://ssaa.ir/"],
  ["سازمان بازرسی کل کشور", "https://bazresi.ir/"],
  ["سازمان تأمین اجتماعی", "https://tamin.ir/"],
  ["مرکز پژوهش‌های مجلس شورای اسلامی", "https://rc.majlis.ir/"],
];

export async function syncSourceBank(env) {
  const [articleSources, radarSources] = await Promise.all([
    env.DB.prepare("SELECT title,source_type,url FROM sources WHERE url IS NOT NULL AND url<>''").all(),
    env.DB.prepare("SELECT title,feed_url FROM radar_sources").all(),
  ]);
  const byDomain = new Map();
  const consider = (title, url, type, priority) => {
    let domain = sourceDomain(url);
    // خوراک گوگل‌نیوز رادار دامنه منبع واقعی را در پارامتر site: دارد.
    if (domain === "news.google.com") {
      const m = decodeURIComponent(String(url || "")).match(/site:([a-z0-9.-]+\.[a-z]{2,})/i);
      if (m) domain = m[1].toLowerCase().replace(/^www\./, "");
    }
    if (!domain || domain === "faslesevom.ir" || domain === "dlf.ir") return;
    const name = KNOWN_NAMES[domain] || usableName(title, domain);
    const current = byDomain.get(domain);
    if (!current || priority > current.priority || (priority === current.priority && name && !current.name)) {
      const resolvedName = name || current?.name || domain;
      byDomain.set(domain, { domain, name: resolvedName, type: type || current?.type || "media", category: sourceCategory(domain, resolvedName, type), priority });
    }
  };
  for (const [name, url] of CURATED_LEGAL_SOURCES) consider(name, url, "official", 3);
  for (const row of articleSources.results || []) consider(row.title, row.url, row.source_type, 1);
  for (const row of radarSources.results || []) consider(row.title, row.feed_url, "media", 2);

  let added = 0;
  for (const entry of byDomain.values()) {
    const result = await env.DB.prepare(
      "INSERT INTO source_bank (id,name,domain,homepage_url,source_type,category) VALUES (?,?,?,?,?,?) " +
      "ON CONFLICT(domain) DO UPDATE SET name=CASE WHEN source_bank.name=source_bank.domain AND excluded.name<>excluded.domain THEN excluded.name ELSE source_bank.name END, " +
      "category=CASE WHEN source_bank.category_manual=1 THEN source_bank.category WHEN source_bank.category='other' AND excluded.category<>'other' THEN excluded.category ELSE source_bank.category END, " +
      "updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')"
    ).bind(crypto.randomUUID(), entry.name, entry.domain, `https://${entry.domain}/`, entry.type, entry.category).run();
    if (result?.meta?.changes) added += 1;
  }
  const total = await env.DB.prepare("SELECT COUNT(*) count FROM source_bank").first();
  return { domains: byDomain.size, total: total?.count || 0 };
}
