import app from "./index.js";
import { PANEL_HTML } from "./panel.js";
import { renderHome } from "./site.js";

const SECURITY = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin"
};
const PANEL_HEADERS = {
  ...SECURITY,
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store",
  "x-frame-options": "DENY",
  "x-robots-tag": "noindex, nofollow",
  "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
const SITE_HEADERS = {
  ...SECURITY,
  "content-type": "text/html; charset=utf-8",
  "cache-control": "public, max-age=60",
  "x-frame-options": "DENY",
  "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
const ROBOTS = "User-agent: *\nAllow: /\nDisallow: /panel\nDisallow: /api/\n";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const read = request.method === "GET" || request.method === "HEAD";
    const body = (s) => (request.method === "HEAD" ? null : s);

    if (read && url.pathname === "/panel") return new Response(body(PANEL_HTML), { headers: PANEL_HEADERS });
    if (read && url.pathname === "/robots.txt") return new Response(body(ROBOTS), { headers: { ...SECURITY, "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
    if (read && url.pathname === "/") {
      const html = await renderHome(env, url.searchParams.get("desk") || "");
      return new Response(body(html), { headers: SITE_HEADERS });
    }
    return app.fetch(request, env, ctx);
  }
};
