import app from "./index.js";
import { PANEL_HTML } from "./panel.js";
import { renderHome, renderArticle, renderDesk } from "./home.js";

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
    const url = new URL(request.url);
    if (url.hostname === "www.dlf.ir") {
      url.hostname = "dlf.ir";
      return Response.redirect(url.toString(), 301);
    }
    const { pathname } = url;
    if (pathname === "/" && (request.method === "GET" || request.method === "HEAD")) {
      const response = await renderHome(request, env);
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname === "/panel" && (request.method === "GET" || request.method === "HEAD")) {
      return new Response(request.method === "HEAD" ? null : PANEL_HTML, { headers: PANEL_HEADERS });
    }
    if (pathname.startsWith("/desk/") && (request.method === "GET" || request.method === "HEAD")) {
      const code = decodeURIComponent(pathname.slice("/desk/".length));
      const response = await renderDesk(request, env, code);
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    if (pathname.startsWith("/news/") && (request.method === "GET" || request.method === "HEAD")) {
      const slug = decodeURIComponent(pathname.slice("/news/".length));
      const response = await renderArticle(request, env, slug);
      return request.method === "HEAD" ? new Response(null, response) : response;
    }
    return app.fetch(request, env, ctx);
  }
};
