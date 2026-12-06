import base from "./worker.js";
import { runDrafts, draftsFetch } from "./drafts.js";

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/radar/drafts/run") return draftsFetch(request, env);
    return base.fetch(request, env, ctx);
  },
  async scheduled(controller, env, ctx) {
    await base.scheduled(controller, env, ctx);
    ctx.waitUntil(
      runDrafts(env)
        .then((result) => console.log("موتور پیش‌نویس فصل سوم:", JSON.stringify(result)))
        .catch((error) => console.error("Draft engine failed", error))
    );
  }
};
