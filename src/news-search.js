const SEARCH_TIMEOUT_MS = 6000;
const MAX_ATTEMPTS = 2; // one initial request plus one retry
const RETRYABLE_STATUS = (status) => status === 429 || status >= 500;
const DEFAULT_PROVIDERS = [
  {
    id: "google-news",
    url: (query) => "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=fa&gl=IR&ceid=IR:fa"
  },
  {
    id: "bing-news",
    url: (query) => "https://www.bing.com/news/search?q=" + encodeURIComponent(query) + "&format=RSS&setlang=fa-IR"
  }
];

function decodeEntities(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, code) => {
      const n = code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : parseInt(code, 10);
      try { return Number.isFinite(n) ? String.fromCodePoint(n) : ""; } catch { return ""; }
    })
    .replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"').replace(/&apos;/gi, "'").replace(/&#39;/gi, "'").replace(/&nbsp;/gi, " ");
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
  const rootMatch = source.match(/<(rss|feed|rdf:RDF)\\b/i);
  if (!rootMatch) throw new Error("پاسخ XML ساختار RSS/Atom معتبر ندارد.");
  const rootName = rootMatch[1];
  if (!new RegExp("<\\\\/" + rootName + "\\\\s*>", "i").test(source)) throw new Error("ساختار XML ناقص است.");
  if (/<(?:item|entry)\\b/i.test(source) && !/<\\/(?:item|entry)\\s*>/i.test(source)) throw new Error("ساختار خبر در XML ناقص است.");
  const blocks = source.match(/<(?:item|entry)(?:\\s[^>]*)?>[\\s\\S]*?<\\/(?:item|entry)\\s*>/gi) || [];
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
  const maxAttempts = Math.max(1, Math.min(2, options.maxAttempts || MAX_ATTEMPTS));
  const diagnostics = [];
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const started = Date.now();
    let kind = "network";
    let status = null;
    let count = 0;
    let message = "";
    try {
      const response = await fetchImpl(provider.url(query), {
        headers: { accept: "application/rss+xml, application/xml, text/xml;q=0.9", "user-agent": "Fasl3EditorialResearch/1.0" },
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
      if (xml.length > 700000) throw Object.assign(new Error("RSS response exceeds size limit"), { failureKind: "parse" });
      const items = parseNewsRss(xml);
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
  const diagnostics = [];
  for (const provider of providers) {
    const result = await requestProvider(provider, query, options);
    diagnostics.push(...result.diagnostics);
    if (result.items.length) return { items: result.items, diagnostics };
  }
  return { items: [], diagnostics };
}

export async function searchManualSubject(currentQuery, historyQuery, options = {}) {
  const [current, history] = await Promise.all([
    searchNews(currentQuery, options),
    searchNews(historyQuery, options)
  ]);
  return { current, history };
}

export function describeSearchFailure(diagnostics = []) {
  if (!diagnostics.length) return "هیچ منبع جست‌وجویی پیکربندی نشده است.";
  const latest = new Map();
  for (const item of diagnostics) latest.set(item.provider, item);
  return [...latest.values()].map((item) =>
    item.provider + ": " + item.kind + (item.status ? " " + item.status : "") + (item.message ? " (" + item.message + ")" : "")
  ).join(" | ");
}

export const NEWS_SEARCH_PROVIDERS = Object.freeze(DEFAULT_PROVIDERS.map(({ id }) => id));
