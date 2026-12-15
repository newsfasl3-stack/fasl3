import test from "node:test";
import assert from "node:assert/strict";
import { parseNewsRss, searchNews, searchManualSubject, describeSearchFailure } from "../src/news-search.js";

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
  assert.equal(result.diagnostics[0].kind, "parse");
});

test("Google News is preferred and Bing is used when Google is forbidden", async () => {
  const calls = [];
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async (url) => {
      calls.push(url);
      return url.includes("news.google.com") ? response(403, "") : response(200, rss());
    }
  });
  assert.equal(result.items.length, 1);
  assert.match(calls[0], /news\.google\.com/);
  assert.match(calls[1], /bing\.com\/news/);
  assert.equal(result.diagnostics[0].kind, "http");
  assert.equal(result.diagnostics[1].kind, "success");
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
  assert.equal(result.items.length, 1);
  assert.equal(result.diagnostics[0].kind, "parse");
});

test("429 and 5xx retry once, then fall back to Bing", async () => {
  let googleCalls = 0;
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async (url) => {
      if (url.includes("news.google.com")) {
        googleCalls++;
        return response(503, "");
      }
      return response(200, rss());
    }
  });
  assert.equal(googleCalls, 2);
  assert.equal(result.items.length, 1);
  assert.equal(result.diagnostics.filter((x) => x.kind === "http").length, 2);
});

test("network failure retries once and reports both providers if no source responds", async () => {
  const result = await searchNews("آزمون", {
    logger: () => {},
    fetchImpl: async () => { throw new TypeError("fetch failed"); }
  });
  assert.equal(result.items.length, 0);
  assert.equal(result.diagnostics.length, 4);
  const reason = describeSearchFailure(result.diagnostics);
  assert.match(reason, /google-news: network/);
  assert.match(reason, /bing-news: network/);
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
      return response(200, rss());
    }
  });
  assert.equal(calls, 2);
  assert.equal(result.items.length, 1);
  assert.equal(result.diagnostics[0].kind, "timeout");
  assert.equal(result.diagnostics[1].kind, "success");
});

test("each request emits structured diagnostics without database writes", async () => {
  const logs = [];
  await searchNews("آزمون", {
    logger: (line) => logs.push(JSON.parse(line)),
    fetchImpl: async () => response(403, "")
  });
  assert.equal(logs.length, 2);
  assert.equal(logs[0].component, "manual-news-search");
  assert.equal(logs[0].provider, "google-news");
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
