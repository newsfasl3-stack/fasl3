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
};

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

export async function syncSourceBank(env) {
  const [articleSources, radarSources] = await Promise.all([
    env.DB.prepare("SELECT title,source_type,url FROM sources WHERE url IS NOT NULL AND url<>''").all(),
    env.DB.prepare("SELECT title,feed_url FROM radar_sources").all(),
  ]);
  const byDomain = new Map();
  const consider = (title, url, type, priority) => {
    const domain = sourceDomain(url);
    if (!domain || domain === "faslesevom.ir" || domain === "dlf.ir") return;
    const name = KNOWN_NAMES[domain] || usableName(title, domain);
    const current = byDomain.get(domain);
    if (!current || priority > current.priority || (priority === current.priority && name && !current.name)) {
      byDomain.set(domain, { domain, name: name || current?.name || domain, type: type || current?.type || "media", priority });
    }
  };
  for (const row of articleSources.results || []) consider(row.title, row.url, row.source_type, 1);
  for (const row of radarSources.results || []) consider(row.title, row.feed_url, "media", 2);

  let added = 0;
  for (const entry of byDomain.values()) {
    const result = await env.DB.prepare(
      "INSERT INTO source_bank (id,name,domain,homepage_url,source_type) VALUES (?,?,?,?,?) " +
      "ON CONFLICT(domain) DO UPDATE SET name=CASE WHEN source_bank.name=source_bank.domain AND excluded.name<>excluded.domain THEN excluded.name ELSE source_bank.name END, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')"
    ).bind(crypto.randomUUID(), entry.name, entry.domain, `https://${entry.domain}/`, entry.type).run();
    if (result?.meta?.changes) added += 1;
  }
  const total = await env.DB.prepare("SELECT COUNT(*) count FROM source_bank").first();
  return { domains: byDomain.size, total: total?.count || 0 };
}
