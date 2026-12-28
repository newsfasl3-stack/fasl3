import { geminiJson } from "./drafts.js";

// تفکیک خودکار مطلب چسبانده‌شده به فیلدهای سایت (روتیتر، تیتر، لید، متن، عنوان سئو، توضیحات متا،
// نویسنده و منابع). متن مطلب بازنویسی نمی‌شود؛ مدل فقط آن را به فیلدها تقسیم می‌کند و
// برای فیلدهای غایب (روتیتر، سئو، متا، لید) فقط از خود متن فشرده می‌سازد.

const norm = (v) => String(v || "").replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
const clean = (v, n) => String(v ?? "").replace(/<[^>]*>/g, "").replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").trim().slice(0, n);
const oneLine = (v, n) => clean(v, n).replace(/\s+/g, " ");

function shingles(value, size = 3) {
  const tokens = norm(value).split(" ").filter(Boolean);
  if (tokens.length < size) return new Set(tokens.length ? [tokens.join(" ")] : []);
  const set = new Set();
  for (let i = 0; i <= tokens.length - size; i++) set.add(tokens.slice(i, i + size).join(" "));
  return set;
}

// نگهبان امانت‌داری: بخش بزرگی از متن خروجی باید عیناً در متن چسبانده‌شده باشد.
export function bodyPreserved(input, body) {
  const b = shingles(body), i = shingles(input);
  if (!b.size) return false;
  let hit = 0;
  for (const s of b) if (i.has(s)) hit++;
  return hit / b.size >= 0.85;
}

function cut(value, n) {
  const s = oneLine(value, 2000);
  if (s.length <= n) return s;
  const slice = s.slice(0, n - 1);
  return slice.slice(0, Math.max(slice.lastIndexOf(" "), Math.floor(n * 0.6))).trim() + "…";
}

// تفکیک بدون مدل: نخستین بند تیتر، بند کوتاه بعدی لید، بقیه متن.
export function heuristicSplit(raw) {
  const blocks = clean(raw, 60000).split(/\n\s*\n|\n/).map((b) => b.trim()).filter(Boolean);
  if (!blocks.length) return null;
  const title = oneLine(blocks[0].replace(/^#+\s*/, ""), 240);
  let rest = blocks.slice(1), lead = "";
  if (rest.length >= 2 && rest[0].length <= 400) lead = oneLine(rest.shift(), 1200);
  const body = rest.join("\n\n") || (lead ? lead : "");
  const first = (rest[0] || lead || title);
  return {
    kicker: "", title, lead, body,
    seo_title: cut(title, 60), meta_description: cut(lead || first, 155),
    author_name: "", author_title: "", references_text: "",
    image_queries: [], image_alt: cut(title, 120), method: "heuristic"
  };
}

const SYSTEM = [
  "شما دستیار تحریریه پایگاه خبری حقوقی «فصل سوم» هستید. دبیر یک مطلب کامل را چسبانده است؛ آن را به فیلدهای سایت تفکیک کنید.",
  "قاعده اصلی: متن مطلب را بازنویسی، خلاصه یا ویرایش نکنید. فیلد body باید همان متن چسبانده‌شده باشد (بندها با یک خط خالی)، بدون تیتر، روتیتر و لید تکراری. فقط تیتر، روتیتر، لید، نویسنده و منابع را از آن جدا کنید.",
  "اگر تیتر در متن هست عیناً همان را در title بگذارید؛ در غیر این صورت از متن یک تیتر خبری روشن بسازید. اگر روتیتر (خط کوتاه بالای تیتر) هست همان را بگذارید و اگر نیست، یک روتیتر موضوعی ۲ تا ۵ واژه‌ای بسازید.",
  "اگر لید جداگانه در متن هست همان را در lead بگذارید و از body حذف کنید؛ وگرنه لید را از یک تا دو جمله آغازین مطلب بسازید و بند آغازین را در body نگه دارید.",
  "seo_title حداکثر ۶۰ نویسه و meta_description حداکثر ۱۵۵ نویسه، هر دو فقط از محتوای همین مطلب و بدون ادعای تازه. نام نویسنده، سمت و منابع یا مراجع را فقط اگر در متن آمده‌اند جدا کنید.",
  "image_queries دو تا سه عبارت جست‌وجوی تصویر مرتبط، کوتاه و تصویری (فارسی یا انگلیسی) بدهد؛ از نام اشخاص حقیقی و موضوعات ممنوعه پرهیز کنید. image_alt یک توضیح کوتاه برای تصویر است.",
  "هیچ واقعیت، رقم، ماده قانونی یا نقل‌قولی که در متن نیست اضافه نکنید.",
  "خروجی فقط JSON با کلیدهای: kicker, title, lead, body, seo_title, meta_description, author_name, author_title, references_text, image_queries (آرایه), image_alt."
].join("\n");

export async function splitPastedArticle(env, raw, { model } = {}) {
  const input = clean(raw, 60000);
  if (input.length < 80) return { ok: false, error: "متن چسبانده‌شده برای تفکیک خیلی کوتاه است؛ تیتر و متن کامل مطلب را بچسبانید." };
  let out = null, method = "ai", note = "";
  try {
    const result = await geminiJson(env, SYSTEM, JSON.stringify({ pasted_text: input }), { temperature: 0.1, maxOutputTokens: 8192, model, task: "default" });
    out = result.out || null;
  } catch (error) {
    note = "تفکیک هوشمند در دسترس نبود (" + oneLine(error && error.message, 120) + ")؛ تفکیک ساده انجام شد. فیلدها را بازبینی کنید.";
  }
  let fields = null;
  if (out && oneLine(out.title, 240) && clean(out.body, 60000)) {
    const body = clean(out.body, 60000);
    if (bodyPreserved(input, body)) {
      const queries = (Array.isArray(out.image_queries) ? out.image_queries : []).map((q) => oneLine(q, 120)).filter(Boolean).slice(0, 3);
      fields = {
        kicker: oneLine(out.kicker, 240), title: oneLine(out.title, 240), lead: oneLine(out.lead, 1200), body,
        seo_title: cut(out.seo_title || out.title, 60), meta_description: cut(out.meta_description || out.lead || body, 155),
        author_name: oneLine(out.author_name, 120), author_title: oneLine(out.author_title, 120), references_text: clean(out.references_text, 4000),
        image_queries: queries, image_alt: oneLine(out.image_alt, 240) || cut(out.title, 120), method
      };
    } else {
      note = "خروجی مدل با متن شما همخوان نبود و رد شد (برای حفظ امانت متن)؛ تفکیک ساده انجام شد. فیلدها را بازبینی کنید.";
    }
  }
  if (!fields) {
    fields = heuristicSplit(input);
    if (!fields) return { ok: false, error: "تفکیک انجام نشد؛ تیتر و متن را دستی وارد کنید." };
  }
  return { ok: true, fields, note };
}
