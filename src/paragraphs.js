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

// بدنه HTML ذخیره‌شده: هر <p> بلند در مرز جمله‌ها به چند <p> شکسته می‌شود
// و متن بدون <p> هم بندبندی می‌شود. واژه‌ها دست نمی‌خورند؛ فقط برچسب بند
// افزوده می‌شود. بند دارای پیوند شکسته نمی‌شود تا ساختار پیوند سالم بماند.
export function paragraphizeHtml(html = "") {
  const source = String(html || "").trim();
  if (!source) return source;
  if (!/<p\b/i.test(source)) {
    const plain = source.replace(/<[^>]*>/g, " ");
    return paragraphizeText(plain).map((p) => `<p>${p}</p>`).join("\n");
  }
  return source.replace(/<p\b[^>]*>([\s\S]*?)<\/p>/gi, (whole, inner) => {
    if (/<a\b/i.test(inner) || wordCount(inner) <= 68) return whole;
    const chunks = paragraphizeText(inner);
    if (chunks.length < 2) return whole;
    return chunks.map((c) => `<p>${c.trim()}</p>`).join("\n");
  });
}
