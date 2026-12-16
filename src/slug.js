// اسلاگ معنادار از تیتر فارسی؛ انتشار با اسلاگ پیش‌نویس ممنوع است.
const MAP = {"ا":"a","آ":"a","أ":"a","إ":"e","ب":"b","پ":"p","ت":"t","ث":"s","ج":"j","چ":"ch","ح":"h","خ":"kh","د":"d","ذ":"z","ر":"r","ز":"z","ژ":"zh","س":"s","ش":"sh","ص":"s","ض":"z","ط":"t","ظ":"z","ع":"a","غ":"gh","ف":"f","ق":"gh","ک":"k","ك":"k","گ":"g","ل":"l","م":"m","ن":"n","و":"v","ه":"h","ۀ":"e","ة":"h","ی":"y","ي":"y","ئ":"y","ؤ":"v","ء":""," ":"-","۰":"0","۱":"1","۲":"2","۳":"3","۴":"4","۵":"5","۶":"6","۷":"7","۸":"8","۹":"9"};
export function isDraftSlug(slug) {
  return /^(editorial-)?draft-/.test(String(slug || ""));
}
export function meaningfulSlug(title, suffix = "") {
  const slug = Array.from(String(title || "").toLowerCase()).map((ch) => MAP[ch] === undefined ? ch : MAP[ch]).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 90).replace(/-+$/g, "");
  const base = slug && slug.length >= 8 ? slug : "khabar-fasl-sevom";
  return suffix ? `${base}-${suffix}` : base;
}
// اگر اسلاگ پیش‌نویس‌مانند است، پیش از انتشار با اسلاگ معنادار جایگزین و
// ریدایرکت دائمی از نشانی قدیمی ثبت می‌شود؛ یکتا بودن هم بررسی می‌شود.
export async function ensureMeaningfulSlug(db, article) {
  if (!article || !isDraftSlug(article.slug)) return article?.slug;
  let candidate = meaningfulSlug(article.title);
  for (let i = 2; ; i++) {
    const clash = await db.prepare("SELECT id FROM articles WHERE slug=? AND id<>? LIMIT 1").bind(candidate, article.id).first().catch(() => null);
    if (!clash) break;
    candidate = meaningfulSlug(article.title, String(i));
  }
  try {
    await db.prepare("CREATE TABLE IF NOT EXISTS slug_redirects (old_slug TEXT PRIMARY KEY, new_slug TEXT NOT NULL, content_type TEXT NOT NULL DEFAULT 'news', created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
    await db.prepare("INSERT OR REPLACE INTO slug_redirects (old_slug,new_slug,content_type) VALUES (?,?,?)")
      .bind(article.slug, candidate, article.content_type === "article" ? "article" : "news").run();
  } catch {}
  await db.prepare("UPDATE articles SET slug=? WHERE id=?").bind(candidate, article.id).run();
  article.slug = candidate;
  return candidate;
}
