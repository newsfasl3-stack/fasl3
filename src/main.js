import base from "./worker.js";
import { runDrafts, draftsFetch } from "./drafts.js";
import { runImagePlan, imagesFetch } from "./images.js";
import { refreshPublicSite } from "./site-shell.js";

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api/radar/drafts/run") return draftsFetch(request, env);
    if (pathname === "/api/articles/images/auto") return imagesFetch(request, env);
    const response = await base.fetch(request, env, ctx);
    return refreshPublicSite(response, request, env);
  },
  async scheduled(controller, env, ctx) {
    await base.scheduled(controller, env, ctx);
    ctx.waitUntil(
      runDrafts(env)
        .then((result) => console.log("موتور پیش‌نویس فصل سوم:", JSON.stringify(result)))
        .catch((error) => console.error("Draft engine failed", error))
    );
    ctx.waitUntil(
      runImagePlan(env)
        .then((result) => console.log("تصویر خبرها:", JSON.stringify(result)))
        .catch((error) => console.error("Image plan failed", error))
    );
  }
};
