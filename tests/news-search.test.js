import test from "node:test";
import assert from "node:assert/strict";
import { parseNewsRss, parseSearchHtml, cleanSearchQuery, searchNews, searchManualSubject, describeSearchFailure, NEWS_SEARCH_PROVIDERS } from "../src/news-search.js";

const rss = (title = "خبر آزمایشی", link = "https://example.com/news/1") =>
  `<?xml version="1.0"?><rss version="2.0"><channel><item><title>${title}</title><link>${link}</link><description>شرح خبر</description><pubDate>Mon, 14 Dec 2026 10:00:00 GMT</pubDate><source url="https://example.com">ناشر نمونه</source></item></channel></rss>`;

function response(status, body) {
  return { status, ok: status >= 200 && status < 300, async text() { return body; } };
}

test("RSS parser decodes entities and extracts source metadata", () => {
  const [item] = parseNewsRss(rss("خبر &amp; گزارش"));
  assert.equal(item.title, "خبر & گزارش");
  assert.equal(item.url, "https://example.com/news/1");
  assert.equal(item.source_title, "ناشر نمونه");
  assert.equal(item.source_url, "https://example.com");
});

test("incomplete XML is classified as a parse failure", async () => {
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async (url) => url.includes("news.google.com")
      ? response(200, "<rss><channel><item><title>خبر")
      : response(200, rss())
  });
  assert.equal(result.items.length, 1);
  assert.equal(result.diagnostics.find((x) => x.provider === "google-news").kind, "parse");
});

test("Iranian providers run first and Google/Bing are fallbacks and Bing is used when Google is forbidden", async () => {
  const calls = [];
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async (url) => {
      calls.push(url);
      return url.includes("news.google.com") ? response(403, "") : response(200, rss());
    }
  });
  assert.ok(result.items.length >= 1);
  assert.match(calls[0], /mizanonline\.ir/);
  assert.match(calls[1], /khabaronline\.ir/);
  assert.equal(result.diagnostics.find((x) => x.provider === "google-news").kind, "http");
});

test("empty HTTP 200 and malformed XML fall through to the next provider without retry", async () => {
  let googleCalls = 0;
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async (url) => {
      if (url.includes("news.google.com")) {
        googleCalls++;
        return response(200, "<html>blocked</html>");
      }
      return response(200, rss());
    }
  });
  assert.equal(googleCalls, 1);
  assert.ok(result.items.length >= 1);
  assert.equal(result.diagnostics.find((x) => x.provider === "google-news").kind, "parse");
});

test("429 and 5xx on Iranian provider retry once; Google does not retry", async () => {
  let googleCalls = 0;
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async (url) => {
      if (url.includes("news.google.com")) {
        googleCalls++;
        return response(503, "");
      }
      if (url.includes("mizanonline")) return response(503, "");
      return response(200, rss());
    }
  });
  assert.equal(googleCalls, 1);
  assert.ok(result.items.length >= 1);
  assert.equal(result.diagnostics.filter((x) => x.provider === "mizan" && x.kind === "http").length, 2);
});

test("network failure retries once and reports both providers if no source responds", async () => {
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async () => { throw new TypeError("fetch failed"); }
  });
  assert.equal(result.items.length, 0);
  assert.ok(result.diagnostics.length >= 4);
  const reason = describeSearchFailure(result.diagnostics);
  assert.match(reason, /خبرگزاری میزان/);
  assert.doesNotMatch(reason, /timeout|network|google-news|bing-news|HTTP/);
});

test("timeout retries once and succeeds when the provider recovers", async () => {
  let calls = 0;
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async () => {
      calls++;
      if (calls === 1) {
        const error = new Error("The operation timed out");
        error.name = "TimeoutError";
        throw error;
      }
      return response(200, rss("آزمون خبر", "https://example.com/news/9"));
    }
  });
  assert.ok(calls >= 2);
  assert.ok(result.items.length >= 1);
  assert.equal(result.diagnostics.find((x) => x.provider === "mizan").kind, "timeout");
});

test("each request emits structured diagnostics without database writes", async () => {
  const logs = [];
  await searchNews("آزمون", {
    logger: (line) => logs.push(JSON.parse(line)),
    fetchImpl: async () => response(403, "")
  });
  assert.equal(logs.length, 4);
  assert.equal(logs[0].component, "manual-news-search");
  assert.equal(logs[0].provider, "mizan");
  assert.equal(logs[0].kind, "http");
  assert.equal(logs[0].status, 403);
  assert.equal(typeof logs[0].duration_ms, "number");
});

test("manual current and history searches are independent", async () => {
  const result = await searchManualSubject("خبر تازه", "سوابق", {
    logger: () => {},
    fetchImpl: async (url) => url.includes(encodeURIComponent("خبر تازه"))
      ? response(200, rss())
      : response(403, "")
  });
  assert.equal(result.current.items.length, 1);
  assert.equal(result.history.items.length, 0);
  assert.ok(result.history.diagnostics.length);
});

test("HTTP 200 with a valid feed and no items is classified as empty", async () => {
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async () => response(200, "<rss><channel></channel></rss>")
  });
  assert.equal(result.items.length, 0);
  assert.equal(result.diagnostics.at(-1).kind, "empty");
});

test("provider order is Iranian first, Google/Bing fallback", () => {
  assert.deepEqual(NEWS_SEARCH_PROVIDERS, ["mizan", "khabaronline", "google-news", "bing-news"]);
});

test("Mizan search HTML yields the exact unauthorized legal institutes results", () => {
  const html = `<a href="/fa/services/16">مجله حقوقی</a>
    <a href="/fa/news/4929509/x">عبدلیان‌پور: مؤسسات حقوقی فاقد مجوز باید تعیین تکلیف شوند</a>
    <a href="/fa/news/4915717/y">رئیس کل دادگستری البرز: موسسات حقوقی غیرمجاز باید تعطیل شود</a>
    <a href="/fa/news/123/z">خبر ورزشی نامرتبط درباره فوتبال</a>`;
  const items = parseSearchHtml(html, "https://www.mizanonline.ir", "موسسات حقوقی غیر مجاز");
  assert.equal(items.length, 2);
  assert.match(items[0].url, /mizanonline\.ir\/fa\/news\/49/);
});

test("cleanSearchQuery strips Google-only operators for Iranian search", () => {
  assert.equal(cleanSearchQuery("موسسات حقوقی (پیشینه OR سابقه) when:5y site:mizanonline.ir"), "موسسات حقوقی پیشینه سابقه");
});

test("screenshot failure case: Google timeout + Bing empty still returns Mizan results", async () => {
  const mizanHtml = `<a href="/fa/news/4915717/y">موسسات حقوقی غیرمجاز باید تعطیل و با متخلفان برخورد شود</a>`;
  const result = await searchNews("موسسات حقوقی غیر مجاز", {
    logger: () => {},
    fetchImpl: async (url) => {
      if (url.includes("mizanonline")) return response(200, mizanHtml);
      if (url.includes("news.google.com")) { const e = new Error("aborted due to timeout"); e.name = "TimeoutError"; throw e; }
      if (url.includes("bing.com")) return response(200, `<?xml version="1.0"?><rss version="2.0"><channel></channel></rss>`);
      return response(200, "<html></html>");
    }
  });
  assert.equal(result.items.length, 1);
  assert.match(result.items[0].title, /موسسات حقوقی غیرمجاز/);
});
