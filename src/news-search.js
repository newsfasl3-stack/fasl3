const SEARCH_TIMEOUT_MS = 7000;
const MAX_ATTEMPTS = 2; // one initial request plus one retry
const RETRYABLE_STATUS = (status) => status === 429 || status >= 500;
// منابع ایرانی اول‌اند: جست‌وجوی داخلی میزان و خبرآنلاین از Worker دسترس‌پذیر
// و برای موضوعات حقوقی فارسی نتیجه واقعی می‌دهد؛ گوگل‌نیوز/بینگ پشتیبان‌اند
// (گوگل از IP کلادفلر مرتب timeout می‌شود و بینگ نتیجه خالی برمی‌گرداند).
const DEFAULT_PROVIDERS = [
  { id: "mizan", label: "خبرگزاری میزان", kind: "html", base: "https://www.mizanonline.ir",
    url: (query) => "https://www.mizanonline.ir/fa/search?query=" + encodeURIComponent(cleanSearchQuery(query)) },
  { id: "khabaronline", label: "خبرآنلاین", kind: "html", base: "https://www.khabaronline.ir",
    url: (query) => "https://www.khabaronline.ir/search?q=" + encodeURIComponent(cleanSearchQuery(query)) },
  { id: "google-news", label: "گوگل‌نیوز", kind: "rss", maxAttempts: 1,
    url: (query) => "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=fa&gl=IR&ceid=IR:fa" },
  { id: "bing-news", label: "بینگ", kind: "rss", maxAttempts: 1,
    url: (query) => "https://www.bing.com/news/search?q=" + encodeURIComponent(query) + "&format=RSS&setlang=fa-IR" }
];

export function cleanSearchQuery(query) {
  return String(query || "")
    .replace(/\bwhen:\S+/gi, " ").replace(/\bsite:\S+/gi, " ")
    .replace(/\b(OR|AND)\b/g, " ").replace(/[()"]/g, " ")
    .replace(/غیر\s+مجاز/g, "غیرمجاز").replace(/مؤسسات/g, "موسسات")
    .replace(/\s+/g, " ").trim();
}

function normalizeFa(value) {
  return String(value || "").replace(/ي/g, "ی").replace(/ك/g, "ک")
    .replace(/ؤ/g, "و").replace(/[\u200c\u0640]/g, " ").replace(/\s+/g, " ").trim();
}

export function parseSearchHtml(html, base, query) {
  const terms = normalizeFa(cleanSearchQuery(query)).split(" ")
    .filter((term) => term.length >= 3 && !["برای","این","آن","های","ها","در","از","به","با","که","است","شد","می"].includes(term));
  const items = [];
  const seen = new Set();
  const anchorRe = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;
  while ((match = anchorRe.exec(String(html || ""))) && items.length < 20) {
    let url;
    try { url = new URL(decodeEntities(match[1]), base); } catch { continue; }
    if (!/^https:$/.test(url.protocol)) continue;
    if (!/\/news\//.test(url.pathname)) continue;
    const title = cleanXmlText(match[2]);
    if (title.length < 15) continue;
    const normalizedTitle = normalizeFa(title);
    const hits = terms.filter((term) => normalizedTitle.includes(term)).length;
    if (terms.length && hits === 0) continue;
    const key = url.origin + url.pathname;
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ title, url: url.toString(), summary: "", date: "", source_title: "", source_url: base, hits });
  }
  return items.sort((a, b) => b.hits - a.hits).map(({ hits, ...item }) => item);
}

function decodeEntities(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, code) => {
      const n = code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : parseInt(code, 10);
      try { return Number.isFinite(n) ? String.fromCodePoint(n) : ""; } catch { return ""; }
    })
    .replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&apos;/gi, "'").replace(/&#39;/gi, "'").replace(/&nbsp;/gi, " ").replace(/&zwnj;/gi, "\u200c");
}

function cleanXmlText(value) {
  return decodeEntities(String(value || "").replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

function xmlTag(block, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = String(block || "").match(new RegExp("<" + escaped + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + escaped + "\\s*>", "i"));
  return match ? cleanXmlText(match[1]) : "";
}

function xmlLink(block) {
  const textLink = xmlTag(block, "link");
  if (/^https?:\/\//i.test(textLink)) return textLink;
  const atomLink = String(block || "").match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?\s*>/i);
  return atomLink ? decodeEntities(atomLink[1]).trim() : "";
}

export function parseNewsRss(xml) {
  const source = String(xml || "").trim();
  const rootMatch = source.match(/<(rss|feed|rdf:RDF)\b/i);
  if (!rootMatch) throw new Error("پاسخ XML ساختار RSS/Atom معتبر ندارد.");
  const rootName = rootMatch[1];
  if (!new RegExp("<\\/" + rootName + "\\s*>", "i").test(source)) throw new Error("ساختار XML ناقص است.");
  if (/<(?:item|entry)\b/i.test(source) && !/<\/(?:item|entry)\s*>/i.test(source)) throw new Error("ساختار خبر در XML ناقص است.");
  const blocks = source.match(/<(?:item|entry)(?:\s[^>]*)?>[\s\S]*?<\/(?:item|entry)\s*>/gi) || [];
  const items = blocks.slice(0, 40).map((block) => {
    const sourceMatch = block.match(/<source\b([^>]*)>([\s\S]*?)<\/source\s*>/i);
    const sourceUrlMatch = sourceMatch && sourceMatch[1].match(/\burl=["']([^"']+)["']/i);
    const link = xmlLink(block);
    return {
      title: xmlTag(block, "title"),
      url: link,
      summary: xmlTag(block, "description") || xmlTag(block, "summary"),
      date: xmlTag(block, "pubDate") || xmlTag(block, "published") || xmlTag(block, "updated"),
      source_title: sourceMatch ? cleanXmlText(sourceMatch[2]) : "",
      source_url: sourceUrlMatch ? decodeEntities(sourceUrlMatch[1]) : ""
    };
  }).filter((item) => item.title && /^https?:\/\//i.test(item.url));
  return items;
}

function classifyFailure(error) {
  const message = String(error?.message || error || "");
  if (error?.name === "TimeoutError" || error?.name === "AbortError" || /timeout|timed out|aborted/i.test(message)) return "timeout";
  if (/^HTTP (\d+)/i.test(message)) return "http";
  if (/XML|RSS|parse|ساختار/i.test(message)) return "parse";
  return "network";
}

function emitLog(logger, entry) {
  try {
    const line = JSON.stringify({ component: "manual-news-search", at: new Date().toISOString(), ...entry });
    if (typeof logger === "function") logger(line);
    else if (logger && typeof logger.info === "function") logger.info(line);
  } catch { /* diagnostics must never break editorial work */ }
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function requestProvider(provider, query, options) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const logger = options.logger === undefined ? console : options.logger;
  const timeoutMs = options.timeoutMs || SEARCH_TIMEOUT_MS;
  const maxAttempts = Math.max(1, Math.min(2, options.maxAttempts || provider.maxAttempts || MAX_ATTEMPTS));
  const diagnostics = [];
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const started = Date.now();
    let kind = "network";
    let status = null;
    let count = 0;
    let message = "";
    try {
      const response = await fetchImpl(provider.url(query), {
        headers: { accept: provider.kind === "html" ? "text/html" : "application/rss+xml, application/xml, text/xml;q=0.9", "user-agent": "Mozilla/5.0 (compatible; Fasl3EditorialResearch/1.0)" },
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs)
      });
      status = Number(response.status) || null;
      if (!response.ok) {
        kind = "http";
        message = "HTTP " + status;
        const retry = RETRYABLE_STATUS(status);
        diagnostics.push({ provider: provider.id, attempt, kind, status, count: 0, duration_ms: Date.now() - started, message });
        emitLog(logger, diagnostics[diagnostics.length - 1]);
        if (retry && attempt < maxAttempts) { await delay(250 * attempt); continue; }
        return { items: [], diagnostics };
      }
      const xml = await response.text();
      if (xml.length > 900000) throw Object.assign(new Error("response exceeds size limit"), { failureKind: "parse" });
      const items = provider.kind === "html" ? parseSearchHtml(xml, provider.base, query) : parseNewsRss(xml);
      count = items.length;
      kind = count ? "success" : "empty";
      message = count ? "" : "HTTP 200 با صفر نتیجه";
      const entry = { provider: provider.id, attempt, kind, status, count, duration_ms: Date.now() - started, message };
      diagnostics.push(entry);
      emitLog(logger, entry);
      if (count) return { items, diagnostics };
      return { items: [], diagnostics };
    } catch (error) {
      kind = error?.failureKind || classifyFailure(error);
      message = String(error?.message || error).slice(0, 240);
      const entry = { provider: provider.id, attempt, kind, status, count: 0, duration_ms: Date.now() - started, message };
      diagnostics.push(entry);
      emitLog(logger, entry);
      const retryable = kind === "timeout" || kind === "network" || (kind === "http" && RETRYABLE_STATUS(status));
      if (retryable && attempt < maxAttempts) { await delay(250 * attempt); continue; }
      return { items: [], diagnostics };
    }
  }
  return { items: [], diagnostics };
}

export async function searchNews(query, options = {}) {
  const providers = options.providers || DEFAULT_PROVIDERS;
  // همه منابع هم‌زمان: timeout یک منبع، بقیه را پشت سرش نگه نمی‌دارد.
  const results = await Promise.all(providers.map((provider) => requestProvider(provider, query, options)));
  const diagnostics = results.flatMap((result) => result.diagnostics);
  const items = [];
  const seen = new Set();
  for (const result of results) {
    for (const item of result.items) {
      const key = item.url.split("?")[0];
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(item);
    }
  }
  return { items: items.slice(0, 24), diagnostics };
}

export async function searchManualSubject(currentQuery, historyQuery, options = {}) {
  const [current, history] = await Promise.all([
    searchNews(currentQuery, options),
    searchNews(historyQuery, options)
  ]);
  return { current, history };
}

export function describeSearchFailure(diagnostics = []) {
  if (!diagnostics.length) return "منبع جست‌وجویی در دسترس نبود.";
  const labels = Object.fromEntries(DEFAULT_PROVIDERS.map((provider) => [provider.id, provider.label || provider.id]));
  const reasons = { timeout: "پاسخ نداد", network: "در دسترس نبود", http: "پاسخ خطا داد", parse: "پاسخ خوانا نبود", empty: "نتیجه‌ای نداشت" };
  const latest = new Map();
  for (const item of diagnostics) latest.set(item.provider, item);
  return [...latest.values()]
    .map((item) => (labels[item.provider] || "منبع جست‌وجو") + " " + (reasons[item.kind] || "نتیجه‌ای نداشت"))
    .join("؛ ") + ".";
}

export const NEWS_SEARCH_PROVIDERS = Object.freeze(DEFAULT_PROVIDERS.map(({ id }) => id));
