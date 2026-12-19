// پاراگراف‌بندی خبر (شهرام، ۲۳ آذر ۱۴۰۵): «نحوه تنظیم خبرها خوب است لیکن
// پاراگراف‌بندی ندارد». مدل گاهی بدنه را یک بلوک پیوسته یا بندهای بسیار
// بلند می‌دهد و نمایش عمومی همان را یکپارچه نشان می‌داد. این ماژول متن را
// بدون تغییر حتی یک واژه، در مرز جمله‌ها به بندهای خوانا (حدود ۴۰ تا ۷۵
// واژه) می‌شکند؛ هم در تولید پیش‌نویس و هم هنگام نمایش خبرهای منتشرشده،
// تا آرشیو موجود هم بدون دست‌کاری متن ذخیره‌شده بندبندی شود.

const wordCount = (s) => String(s || "").replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;

export function splitSentences(text = "") {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  // نقطه میان دو رقم (۱.۵ یا 1.5) پایان جمله نیست.
  const guarded = clean.replace(/(\d)\.(\d)/g, "$1\u0001$2").replace(/([۰-۹])\.([۰-۹])/g, "$1\u0001$2");
  const parts = guarded.match(/[^.!؟…]+(?:[.!؟…]+["»”'）)]*)?/g) || [guarded];
  return parts.map((p) => p.replace(/\u0001/g, ".").trim()).filter(Boolean);
}

export function paragraphizeText(text = "", { minWords = 38, maxWords = 68 } = {}) {
  const blocks = String(text || "").split(/\n+/).map((b) => b.trim()).filter(Boolean);
  const paragraphs = [];
  for (const block of blocks) {
    if (wordCount(block) <= maxWords) { paragraphs.push(block.replace(/\s+/g, " ")); continue; }
    const sentences = splitSentences(block);
    let current = [];
    let currentWords = 0;
    sentences.forEach((sentence, index) => {
      const words = wordCount(sentence);
      const isClosingQuestion = index === sentences.length - 1 && sentence.endsWith("؟") && currentWords >= 25;
      if (current.length && (isClosingQuestion || (currentWords >= minWords && currentWords + words > maxWords))) {
        paragraphs.push(current.join(" "));
        current = [];
        currentWords = 0;
      }
      current.push(sentence);
      currentWords += words;
    });
    if (current.length) paragraphs.push(current.join(" "));
  }
  return paragraphs;
}

const escapeHtml = (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const markdownHeadingParagraph = (whole, attrs = "", inner = "") => {
  const plain = inner.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
  const heading = plain.match(/^#{2,6}\s+(.+)$/);
  return heading ? `<h2>${escapeHtml(heading[1].replace(/\*\*/g, "").trim())}</h2>` : whole;
};

// در گزارش‌های تحلیلی قدیمی، میان‌تیترها گاهی بدون ## و به شکل بند مستقل ذخیره شده‌اند.
// فقط بندهای کوتاه و عنوان‌مانند را در همین قالب به h2 تبدیل می‌کنیم.
export function promoteAnalyticalReportHeadings(html = "") {
  return String(html || "").replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (whole, inner) => {
    if (/<a\b/i.test(inner)) return whole;
    const plain = inner.replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/\s+/g, " ").trim();
    const words = plain.split(/\s+/).filter(Boolean);
    if (words.length < 2 || words.length > 14 || /[.!…]$/.test(plain)) return whole;
    return `<h2>${inner}</h2>`;
  });
}


// متن ساده ویرایشگر پنل (میان‌تیتر گزارش با «## ») به HTML ذخیره‌شونده
// تبدیل می‌شود تا ویرایش و ذخیره دوباره، میان‌تیترها را به بند عادی
// تبدیل نکند. بدنه‌ای که از پیش HTML است دست‌نخورده می‌ماند، مگر
// میان‌تیتری که به‌صورت <p>## …</p> ذخیره شده باشد.
export function normalizeBodyHtml(value = "") {
  const source = String(value || "").trim();
  if (!source) return source;
  if (/<(?:p|h2|h3|ul|ol|blockquote)\b/i.test(source)) {
    return source.replace(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi, markdownHeadingParagraph);
  }
  const html = [];
  for (const block of source.split(/\n+/).map((b) => b.trim()).filter(Boolean)) {
    const heading = block.match(/^#{2,6}\s+(.+)$/);
    if (heading) { html.push(`<h2>${escapeHtml(heading[1].replace(/\*\*/g, "").trim())}</h2>`); continue; }
    for (const p of paragraphizeText(block)) {
      const clean = p.replace(/^\s*#+\s*/, "").trim();
      if (clean) html.push(`<p>${escapeHtml(clean).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p>`);
    }
  }
  return html.join("\n");
}

// بدنه HTML ذخیره‌شده: هر <p> بلند در مرز جمله‌ها به چند <p> شکسته می‌شود
// و متن بدون <p> هم بندبندی می‌شود. واژه‌ها دست نمی‌خورند؛ فقط برچسب بند
// افزوده می‌شود. بند دارای پیوند شکسته نمی‌شود تا ساختار پیوند سالم بماند.
// میان‌تیترهای <h2>/<h3> و خط‌های «## » گزارش تحلیلی در هر دو حالت حفظ
// می‌شوند و هرگز به بند عادی تبدیل نمی‌شوند.
export function paragraphizeHtml(html = "") {
  const source = String(html || "").trim();
  if (!source) return source;
  if (!/<p\b/i.test(source)) {
    const blocks = source
      .replace(/<h([23])\b[^>]*>([\s\S]*?)<\/h\1>/gi, (whole, level, inner) => `\n## ${inner.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim()}\n`)
      .split(/\n+/).map((b) => b.trim()).filter(Boolean);
    const out = [];
    for (const block of blocks) {
      const heading = block.match(/^#{2,6}\s+(.+)$/);
      if (heading) { out.push(`<h2>${escapeHtml(heading[1].trim())}</h2>`); continue; }
      const plain = block.replace(/<[^>]*>/g, " ");
      for (const p of paragraphizeText(plain)) out.push(`<p>${escapeHtml(p)}</p>`);
    }
    return out.join("\n");
  }
  return source
    .replace(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi, markdownHeadingParagraph)
    .replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (whole, inner) => {
      if (/<a\b/i.test(inner) || wordCount(inner) <= 68) return whole;
      const chunks = paragraphizeText(inner);
      if (chunks.length < 2) return whole;
      return chunks.map((c) => `<p>${c.trim()}</p>`).join("\n");
    });
}
