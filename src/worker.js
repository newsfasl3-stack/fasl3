import app from "./index.js";
import { PANEL_HTML } from "./panel.js";

const PANEL_HEADERS = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "content-security-policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if ((pathname === "/" || pathname === "/panel") && (request.method === "GET" || request.method === "HEAD")) {
      return new Response(request.method === "HEAD" ? null : PANEL_HTML, { headers: PANEL_HEADERS });
    }
    return app.fetch(request, env, ctx);
  }
};
