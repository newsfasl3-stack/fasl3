import { classifyEditorialRisk, countEditorialWords, trustedSourceAssessment } from "./editorial-policy.js";
import { bytesToArrayBuffer, mediaStorageKey } from "./images.js";
import { sendPublishedArticleToTelegram } from "./telegram-publication.js";
import { evaluateArticlePublication } from "./workflow-core.js";
const HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { ...HEADERS, ...extra } });
const uid = () => crypto.randomUUID();
const stamp = () => new Date().toISOString();
const enc = new TextEncoder();
const b64 = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
const keyFor = (secret) => crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);

async function tokenFor(payload, secret) {
  const h = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const p = b64(enc.encode(JSON.stringify(payload)));
  const input = h + "." + p;
  const sig = await crypto.subtle.sign("HMAC", await keyFor(secret), enc.encode(input));
  return input + "." + b64(new Uint8Array(sig));
}
async function readToken(value, secret) {
  const parts = value.split(".");
  if (parts.length !== 3) return null;
  const valid = await crypto.subtle.verify("HMAC", await keyFor(secret), unb64(parts[2]), enc.encode(parts[0] + "." + parts[1]));
  if (!valid) return null;
  const p = JSON.parse(new TextDecoder().decode(unb64(parts[1])));
  return p.sub && p.exp > Math.floor(Date.now() / 1000) ? p : null;
}
async function passwordHash(password, onStage = () => {}) {
  onStage("hash_password_random_salt");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  onStage("hash_password_import_key");
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  onStage("hash_password_derive_bits");
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
  onStage("hash_password_encode");
  return "pbkdf2$100000$" + b64(salt) + "$" + b64(new Uint8Array(bits));
}
async function passwordMatches(password, stored) {
  if (!stored) return false;
  const parts = stored.split("$");
  const rounds = Number(parts[1]);
  if (parts[0] !== "pbkdf2" || !Number.isInteger(rounds) || rounds < 10000 || rounds > 500000) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: unb64(parts[2]), iterations: rounds, hash: "SHA-256" }, key, 256);
  const a = new Uint8Array(bits), b = unb64(parts[3]);
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
const text = (v, max = 500) => typeof v === "string" ? v.trim().slice(0, max) : "";
async function bodyOf(req) {
  const n = Number(req.headers.get("content-length") || 0);
  if (n > 65536) throw new Error("درخواست بیش از اندازه مجاز است.");
  const b = await req.json();
  if (!b || typeof b !== "object" || Array.isArray(b)) throw new Error("بدنه درخواست معتبر نیست.");
  return b;
}
const emailOK = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
async function digestKey(value) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}
async function loginLimit(db, key, limit, now, increment = false) {
  let row = await db.prepare("SELECT attempts,window_started_at,blocked_until FROM auth_login_limits WHERE bucket_key=?").bind(key).first();
  if (row && Number(row.blocked_until) > now) return Number(row.blocked_until) - now;
  if (!increment) return 0;
  const reset = now - 900;
  await db.prepare(`INSERT INTO auth_login_limits (bucket_key,attempts,window_started_at,blocked_until)
    VALUES (?,1,?,0)
    ON CONFLICT(bucket_key) DO UPDATE SET
      attempts=CASE WHEN window_started_at < ? THEN 1 ELSE attempts+1 END,
      window_started_at=CASE WHEN window_started_at < ? THEN ? ELSE window_started_at END,
      blocked_until=CASE WHEN (CASE WHEN window_started_at < ? THEN 1 ELSE attempts+1 END) >= ? THEN ? ELSE blocked_until END`)
    .bind(key, now, reset, reset, now, reset, limit, now + 900).run();
  row = await db.prepare("SELECT blocked_until FROM auth_login_limits WHERE bucket_key=?").bind(key).first();
  return row && Number(row.blocked_until) > now ? Number(row.blocked_until) - now : 0;
}
async function audit(db, actor, action, type, entity, details = {}) {
  await db.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(uid(), actor || null, action, type, entity || null, JSON.stringify(details)).run();
}
async function actorOf(req, env) {
  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ") || !env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return null;
  const p = await readToken(auth.slice(7), env.AUTH_SECRET);
  if (!p) return null;
  const user = await env.DB.prepare("SELECT id, display_name, email, status FROM users WHERE id = ?").bind(p.sub).first();
  if (!user || user.status !== "active") return null;
  const rs = await env.DB.prepare("SELECT r.code FROM roles r JOIN user_roles ur ON ur.role_id = r.id WHERE ur.user_id = ?").bind(user.id).all();
  const departments = await env.DB.prepare("SELECT DISTINCT o.linked_desk_id AS desk_id,d.code AS desk_code FROM org_unit_members m JOIN roles r ON r.id=m.role_id JOIN org_units o ON o.id=m.org_unit_id JOIN desks d ON d.id=o.linked_desk_id WHERE m.user_id=? AND o.is_active=1 AND o.unit_type='editorial' AND o.linked_desk_id IS NOT NULL AND ((r.code='dept_citizenship_editor' AND o.code='department-citizenship') OR (r.code='dept_society_editor' AND o.code='department-law-society') OR (r.code='dept_education_editor' AND o.code='department-public-education') OR (r.code='dept_business_editor' AND o.code='department-business-innovation-economy') OR (r.code='dept_multimedia_editor' AND o.code='department-multimedia-social') OR (r.code='dept_international_editor' AND o.code='department-international'))").bind(user.id).all();
  return { ...user, roles: (rs.results || []).map(x => x.code), departmentDeskIds: (departments.results || []).map(x => x.desk_id), departmentDeskCodes: (departments.results || []).map(x => x.desk_code) };
}
const hasRole = (a, roles) => a && a.roles.some(r => roles.includes(r));

// بررسی دسترس‌پذیری پیوند: پاسخ سرور کافی است. ۴۰۳/۴۰۱ یعنی سایت دسترسی
// خودکار را می‌بندد، نه اینکه پیوند خراب باشد (مثل ohchr.org که به
// درخواست خودکار ۴۰۳ می‌دهد ولی در مرورگر باز می‌شود).
export async function fetchReachable(rawUrl) {
  const headers = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36" };
  const isReachable = (r) => r.ok || r.status === 403 || r.status === 401;
  let response = await fetch(rawUrl, { method: "HEAD", headers, redirect: "follow", signal: AbortSignal.timeout(7000) });
  if (!isReachable(response)) {
    response = await fetch(rawUrl, { method: "GET", headers: { ...headers, Range: "bytes=0-0" }, redirect: "follow", signal: AbortSignal.timeout(7000) });
  }
  return isReachable(response) && String(response.url || rawUrl).startsWith("https://");
}

async function publicationReadiness(db, articleId, article) {
  const sourcesResult = await db.prepare(
    "SELECT s.id,s.title,s.url,s.reliability_note FROM article_sources x JOIN sources s ON s.id=x.source_id WHERE x.article_id=?"
  ).bind(articleId).all();
  const sources = sourcesResult.results || [];
  if (sources.length < 2) return { ok:false, reason:"برای انتشار، دست‌کم دو منبع مستقل لازم است." };
  const domains = new Set();
  for (const source of sources) {
    const sourceName = (source.title || source.url || "بدون عنوان").toString().trim().slice(0, 120) || "بدون عنوان";
    let parsed;
    try { parsed = new URL(source.url || ""); } catch { return { ok:false, reason:"منبع «"+sourceName+"» نشانی معتبر ندارد." }; }
    if (parsed.protocol !== "https:") {
      return { ok:false, reason:"منبع «"+sourceName+"» نشانی امن (HTTPS) ندارد؛ نشانی ثبت‌شده "+(source.url||"نامشخص")+" است. نشانی را به HTTPS اصلاح کنید." };
    }
    if (!parsed.hostname) {
      return { ok:false, reason:"منبع «"+sourceName+"» میزبان معتبر ندارد." };
    }
    if (!source.reliability_note?.trim()) {
      return { ok:false, reason:"برای منبع «"+sourceName+"» ارزیابی اعتبار ثبت نشده است؛ از بخش منابع، «ثبت/اصلاح ارزیابی اعتبار» را تکمیل کنید." };
    }
    const host = parsed.hostname.toLowerCase();
    domains.add(host.startsWith("www.") ? host.slice(4) : host);
    if (/not independently verified|unverified|تأیید نشده|بررسی نشده/i.test(source.reliability_note)) {
      return { ok:false, reason:"اعتبار منبع «"+sourceName+"» هنوز مستقلاً بررسی نشده است؛ ارزیابی اعتبار آن را به‌روزرسانی کنید." };
    }
    try {
      if (!(await fetchReachable(parsed.toString()))) {
        return { ok:false, reason:"پیوند منبع «"+sourceName+"» در دسترس نیست یا به نشانی امن هدایت نمی‌شود." };
      }
    } catch {
      return { ok:false, reason:"دسترسی خودکار به منبع «"+sourceName+"» ممکن نشد؛ بررسی دستی لازم است." };
    }
  }
  if (domains.size < 2) return { ok:false, reason:"دو منبع از یک دامنه، دو منبع مستقل محسوب نمی‌شوند." };
  const claimsResult = await db.prepare(
    "SELECT id,claim_text,status,assessment,checked_by,checked_at FROM article_claims WHERE article_id=?"
  ).bind(articleId).all();
  const claims = claimsResult.results || [];
  if (!claims.length) return { ok:false, reason:"ادعاهای اصلی خبر هنوز برای راستی‌آزمایی ثبت نشده‌اند؛ از بخش «ادعاها و راستی‌آزمایی» دست‌کم یک ادعای قابل بررسی ثبت کنید." };
  for (const claim of claims) {
    const claimName = (claim.claim_text || "ادعای بدون متن").toString().trim().slice(0, 120) || "ادعای بدون متن";
    if (claim.status !== "verified" || !claim.assessment?.trim() || !claim.checked_by || !claim.checked_at) {
      return { ok:false, reason:"ادعای «"+claimName+"» هنوز توسط راستی‌آزما بررسی و مستند نشده است؛ وضعیت آن «"+(claim.status||"نامشخص")+"» است." };
    }
    const evidence = await db.prepare(
      "SELECT id,source_id,evidence_url,relation FROM claim_evidence WHERE claim_id=?"
    ).bind(claim.id).all();
    const supporting = (evidence.results || []).filter(item =>
      item.relation === "supports" && item.evidence_url
    );
    if (!supporting.length) return { ok:false, reason:"برای ادعای «"+claimName+"» پیوند مستند پشتیبان ثبت نشده است." };
    for (const item of supporting) {
      let evidenceUrl;
      try { evidenceUrl = new URL(item.evidence_url); } catch { return { ok:false, reason:"نشانی یکی از مستندات پشتیبان ادعای «"+claimName+"» معتبر نیست." }; }
      if (evidenceUrl.protocol !== "https:") return { ok:false, reason:"پیوند مستند پشتیبان ادعای «"+claimName+"» باید HTTPS باشد." };
      try {
        if (!(await fetchReachable(evidenceUrl.toString()))) {
          return { ok:false, reason:"مستند پشتیبان ادعای «"+claimName+"» در دسترس نیست یا به نشانی امن هدایت نمی‌شود." };
        }
      } catch {
        return { ok:false, reason:"دسترسی خودکار به مستند پشتیبان ادعای «"+claimName+"» ممکن نشد؛ بررسی دستی لازم است." };
      }
    }
  }
  if (!article.image_url || !article.image_source_url || !article.image_license) {
    return { ok:false, reason:"تصویر خبر، منشأ تصویر و مجوز انتشار آن باید کامل باشد." };
  }
  if (!String(article.image_url).startsWith("https://") || !String(article.image_source_url).startsWith("https://")) {
    return { ok:false, reason:"نشانی تصویر و منبع تصویر باید امن و معتبر باشد." };
  }
  return { ok:true, sources:sources.length, independent_domains:domains.size, claims:claims.length };
}


async function evaluatePublicationCommand(db, articleId, article) {
  const [workflowRow, reviewRow, desk] = await Promise.all([
    db.prepare("SELECT id,status,current_step,input_json,mode FROM publication_workflows WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(articleId).first(),
    db.prepare("SELECT id,classification,status,decision_by,reason FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(articleId).first(),
    article.desk_id ? db.prepare("SELECT title FROM desks WHERE id=?").bind(article.desk_id).first() : Promise.resolve(null)
  ]);
  let workflowInput = {};
  try { workflowInput = JSON.parse(workflowRow?.input_json || "{}"); } catch {}
  const workflow = workflowRow ? { ...workflowRow, ...workflowInput,
    stop_reason: workflowInput.stop_reason || workflowInput.last_publish_error || "",
    stop_code: workflowInput.stop_code || "" } : {};
  const risk = classifyEditorialRisk({ title: article.title, lead: article.lead, body: article.body, deskTitle: desk?.title || "" });
  const updateWorkflow = async (status, currentStep, reason, code) => {
    if (!workflowRow?.id) return;
    await db.prepare(
      "UPDATE publication_workflows SET status=?,current_step=?,input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code',?),updated_at=? WHERE id=? AND status<>'completed'"
    ).bind(status,currentStep,reason,code,stamp(),workflowRow.id).run();
  };
  const saveReview = async (classification, status, reason) => {
    if (reviewRow?.id) {
      await db.prepare("UPDATE editorial_review_queue SET classification=?,status=?,decision_by=NULL,decision_at=NULL,decision_note=NULL,reason=?,updated_at=? WHERE id=?")
        .bind(classification,status,reason,stamp(),reviewRow.id).run();
      return { ...reviewRow, classification, status, decision_by: null, reason };
    }
    const id = uid();
    await db.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,?,?,?)")
      .bind(id,articleId,classification,status,reason).run();
    return { id, classification, status, decision_by: null, reason };
  };

  if (risk.classification === "blocked") {
    const reason = risk.reason || "این موضوع طبق خط‌مشی تحریریه از انتشار منع شده است.";
    await saveReview("blocked","blocked",reason);
    await updateWorkflow("blocked","مسدود بر اساس سیاست تحریریه",reason,"EDITORIAL_POLICY_BLOCKED");
    return { ok:false, status:"blocked", reason, code:"EDITORIAL_POLICY_BLOCKED" };
  }

  const imageReady = /^https:\/\//i.test(String(article.image_url || "")) &&
    /^https:\/\//i.test(String(article.image_source_url || "")) && Boolean(String(article.image_license || "").trim());
  if (!imageReady) {
    const reason = workflowInput.stop_reason || "تصویر مرتبط همراه با نشانی منبع و مجوز معتبر به همین پرونده پیوست نشده است؛ انتشار متوقف شد.";
    await updateWorkflow("image_blocked","کنترل تصویر",reason,"IMAGE_NOT_VALID");
    return { ok:false, status:"image_blocked", reason, code:"IMAGE_NOT_VALID" };
  }

  let review = reviewRow;
  if (risk.classification === "manager_review" && (!review || review.classification !== "manager_review")) {
    review = await saveReview("manager_review","manager_review",risk.reason || "تأیید مدیر یا سردبیر الزامی است.");
  }
  if (review?.classification === "manager_review" && review.status === "manager_review" && !review.decision_by) {
    const reason = review.reason || risk.reason || "این خبر نیازمند تصمیم مدیر یا سردبیر است.";
    await updateWorkflow("waiting_manager","در انتظار تأیید مدیر یا سردبیر",reason,"MANAGER_APPROVAL_REQUIRED");
    return { ok:false, status:"waiting_manager", reason, code:"MANAGER_APPROVAL_REQUIRED" };
  }
  if (review?.status === "blocked" || review?.status === "rejected" || review?.classification === "blocked") {
    const reason = review.reason || "پرونده در صف بازبینی تحریریه مسدود یا رد شده است.";
    await updateWorkflow("blocked","مسدود در بازبینی تحریریه",reason,"EDITORIAL_REVIEW_BLOCKED");
    return { ok:false, status:"blocked", reason, code:"EDITORIAL_REVIEW_BLOCKED" };
  }

  const readiness = await publicationReadiness(db,articleId,article);
  if (!readiness.ok) {
    const reason = readiness.reason || "یک یا چند شرط نهایی انتشار احراز نشده است.";
    await updateWorkflow("blocked","کنترل نهایی انتشار",reason,"PUBLICATION_PREFLIGHT_FAILED");
    return { ok:false, status:"blocked", reason, code:"PUBLICATION_PREFLIGHT_FAILED" };
  }

  // توقف‌های قبلیِ ناشی از کنترل نهایی، پس از رفع علت قابل بازیابی‌اند.
  const recoverable = ["PUBLICATION_PREFLIGHT_FAILED","MANAGER_APPROVAL_REQUIRED"].includes(workflow.stop_code);
  const effectiveWorkflow = workflowRow ? {
    ...workflow,
    status: recoverable || workflow.status === "image_blocked" ? "waiting_user" : workflow.status,
    stop_reason: "",
    stop_code: ""
  } : {};
  const decision = evaluateArticlePublication({
    article,
    workflow: effectiveWorkflow,
    managerReview: review || {},
    risk,
    publicationReadiness: readiness
  });
  if (!decision.ok) {
    if (decision.status === "waiting_manager") {
      await updateWorkflow("waiting_manager","در انتظار تأیید مدیر یا سردبیر",decision.reason,"MANAGER_APPROVAL_REQUIRED");
    } else if (decision.status === "image_blocked") {
      await updateWorkflow("image_blocked","کنترل تصویر",decision.reason,"IMAGE_NOT_VALID");
    } else if (decision.status === "blocked") {
      await updateWorkflow("blocked","کنترل نهایی انتشار",decision.reason,"PUBLICATION_BLOCKED");
    }
    return { ok:false, status:decision.status, reason:decision.reason, code:decision.blockers?.[0]?.code || "PUBLICATION_BLOCKED" };
  }
  if (workflowRow?.id && recoverable) {
    await db.prepare("UPDATE publication_workflows SET status='waiting_user',input_json=json_remove(COALESCE(input_json,'{}'),'$.stop_reason','$.stop_code','$.last_publish_error'),updated_at=? WHERE id=?")
      .bind(stamp(),workflowRow.id).run();
  }
  return { ok:true, status:"ready_to_publish", readiness, workflowId:workflowRow?.id || null };
}

async function issue(a, env) {
  const t = Math.floor(Date.now() / 1000);
  return tokenFor({ sub: a.id, iat: t, exp: t + 28800 }, env.AUTH_SECRET);
}
function cors(req) {
  const origin = req.headers.get("Origin") || "";
  const allowed = new Set(["https://dlf.ir", "https://www.dlf.ir", "https://faslesevom.ir", "https://www.faslesevom.ir"]);
  const headers = {
    "access-control-allow-methods": "GET,POST,PUT,PATCH,OPTIONS",
    "access-control-allow-headers": "Authorization,Content-Type,X-Bootstrap-Token",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
  if (allowed.has(origin)) headers["access-control-allow-origin"] = origin;
  return headers;
}
async function api(req, env) {
  if (!env.DB) return json({ error: "اتصال پایگاه داده تنظیم نشده است." }, 503);
  const url = new URL(req.url), path = url.pathname, method = req.method;

  if (path === "/api" && method === "GET") return json({
    service: "سامانه جامع هوشمند رسانه‌ای فصل سوم", status: "api-ready",
    endpoints: ["/api/health/db", "/api/auth/bootstrap", "/api/auth/login", "/api/auth/me", "/api/users", "/api/roles", "/api/desks", "/api/story-ideas"]
  });
  if (path === "/api/health/db" && method === "GET") {
    // Public uptime probes must never trigger full-table diagnostics.
    const actor = await actorOf(req, env);
    if (!hasRole(actor, ["admin", "chief_editor"])) {
      return json({ ok: true, database: "connected" });
    }
    const counts = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM users) users, (SELECT COUNT(*) FROM roles) roles, (SELECT COUNT(*) FROM desks) desks, (SELECT COUNT(*) FROM story_ideas) story_ideas, (SELECT COUNT(*) FROM radar_sources) radar_sources, (SELECT COUNT(*) FROM radar_items) radar_items, (SELECT COUNT(*) FROM article_claims) article_claims, (SELECT COUNT(*) FROM claim_evidence) claim_evidence, (SELECT COUNT(*) FROM radar_items WHERE ai_score IS NOT NULL) radar_ai_scored, (SELECT COUNT(*) FROM desk_telegram_channels) telegram_channels, (SELECT COUNT(*) FROM roles WHERE id='role-admin' AND code='admin') admin_role, (SELECT COUNT(*) FROM articles) articles_total, (SELECT COUNT(*) FROM articles WHERE status='draft') articles_draft, (SELECT COUNT(*) FROM articles WHERE status='fact_check') articles_fact_check, (SELECT COUNT(*) FROM articles WHERE status='editing') articles_editing, (SELECT COUNT(*) FROM articles WHERE status='seo_review') articles_seo_review, (SELECT COUNT(*) FROM articles WHERE status='approved') articles_approved, (SELECT COUNT(*) FROM articles WHERE status='published') articles_published, (SELECT COUNT(*) FROM articles WHERE status='archived') articles_archived, (SELECT COUNT(*) FROM articles a WHERE a.status='approved' AND NOT EXISTS (SELECT 1 FROM article_sources s WHERE s.article_id=a.id)) approved_missing_source, (SELECT COUNT(*) FROM articles WHERE status='approved' AND (COALESCE(TRIM(lead),'')='' OR COALESCE(TRIM(body),'')='')) approved_missing_content, (SELECT COUNT(*) FROM articles a WHERE a.status='approved' AND EXISTS (SELECT 1 FROM article_claims c WHERE c.article_id=a.id AND c.status<>'verified')) approved_pending_claims, (SELECT COUNT(*) FROM editorial_review_queue WHERE classification='manager_review' AND status='manager_review') manager_review_pending, (SELECT COUNT(*) FROM site_analytics_events) site_analytics_events").first();
    const adminCount = await env.DB.prepare("SELECT COUNT(*) count FROM user_roles WHERE role_id='role-admin'").first();
    const reviewStatuses = await env.DB.prepare("SELECT status,COUNT(*) count FROM editorial_review_queue WHERE classification='manager_review' GROUP BY status").all();
    return json({
      ok: true, database: "connected", counts,
      publication_diagnostics: { manager_review_queue_statuses: reviewStatuses.results || [] },
      bootstrap: {
        auth_secret_ready: typeof env.AUTH_SECRET === "string" && env.AUTH_SECRET.length >= 32,
        bootstrap_token_ready: typeof env.BOOTSTRAP_TOKEN === "string" && env.BOOTSTRAP_TOKEN.length >= 24,
        admin_role_ready: Number(counts.admin_role || 0) === 1,
        admin_exists: Number(adminCount.count || 0) > 0
      }
    });
  }

  if (path === "/api/auth/bootstrap" && method === "POST") {
    if (!env.BOOTSTRAP_TOKEN || env.BOOTSTRAP_TOKEN.length < 24) return json({ error: "توکن راه‌اندازی مدیر در تنظیمات Worker تعریف نشده است." }, 503);
    if ((req.headers.get("X-Bootstrap-Token") || "") !== env.BOOTSTRAP_TOKEN) return json({ error: "توکن راه‌اندازی معتبر نیست." }, 401);
    const count = await env.DB.prepare("SELECT COUNT(*) count FROM user_roles WHERE role_id = 'role-admin'").first();
    if (Number(count.count) > 0) return json({ error: "مدیر اولیه قبلاً ایجاد شده است." }, 409);
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return json({ error: "کلید احراز هویت باید حداقل ۳۲ نویسه باشد." }, 503);

    let stage = "read_request";
    try {
      const b = await bodyOf(req), name = text(b.display_name, 120), email = text(b.email, 254).toLowerCase(), password = typeof b.password === "string" ? b.password : "";
      if (!name || !emailOK(email) || password.length < 12) return json({ error: "نام، ایمیل معتبر و گذرواژه حداقل ۱۲ نویسه‌ای لازم است." }, 400);
      stage = "hash_password";
      const hash = await passwordHash(password, (substage) => { stage = substage; });
      const userId = uid();
      stage = "insert_user";
      await env.DB.prepare("INSERT INTO users (id,display_name,email,password_hash,status) VALUES (?,?,?,?,'active')").bind(userId, name, email, hash).run();
      stage = "assign_admin_role";
      await env.DB.prepare("INSERT INTO user_roles (user_id,role_id) VALUES (?,'role-admin')").bind(userId).run();
      stage = "write_audit";
      await audit(env.DB, userId, "bootstrap_admin_created", "user", userId);
      const a = { id: userId, display_name: name, email, roles: ["admin"] };
      stage = "issue_session";
      const sessionToken = await issue(a, env);
      return json({ ok: true, user: a, token: sessionToken }, 201);
    } catch (e) {
      console.error("bootstrap failed", { stage, error: String(e && e.message || "unknown").slice(0, 180) });
      return json({ error: "راه‌اندازی مدیر در مرحله «" + stage + "» ناموفق بود. لطفاً گزارش این مرحله را ارسال کنید.", code: "BOOTSTRAP_FAILED", stage }, 500);
    }
  }
  if (path === "/api/auth/login" && method === "POST") {
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return json({ error: "کلید احراز هویت تنظیم نشده است." }, 503);
    const b = await bodyOf(req), email = text(b.email, 254).toLowerCase(), password = typeof b.password === "string" ? b.password : "";
    if (!emailOK(email) || password.length > 200) return json({ error: "ایمیل یا گذرواژه نادرست است." }, 401);
    const now = Math.floor(Date.now() / 1000);
    const ip = text(req.headers.get("CF-Connecting-IP") || "unknown", 80);
    const pairKey = await digestKey("login:" + email + ":" + ip);
    const ipKey = await digestKey("ip:" + ip);
    const waitPair = await loginLimit(env.DB, pairKey, 8, now);
    const waitIp = await loginLimit(env.DB, ipKey, 30, now);
    const wait = Math.max(waitPair, waitIp);
    if (wait > 0) return json({ error: "تعداد تلاش‌های ورود بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید." }, 429, { "retry-after": String(wait) });
    const u = await env.DB.prepare("SELECT id,display_name,email,password_hash,status FROM users WHERE email = ?").bind(email).first();
    const matches = u && u.password_hash ? await passwordMatches(password, u.password_hash) : (await passwordHash(password), false);
    if (!u || u.status !== "active" || !matches) {
      await loginLimit(env.DB, pairKey, 8, now, true);
      await loginLimit(env.DB, ipKey, 30, now, true);
      await env.DB.prepare("DELETE FROM auth_login_limits WHERE window_started_at < ?").bind(now - 86400).run();
      return json({ error: "ایمیل یا گذرواژه نادرست است." }, 401);
    }
    await env.DB.prepare("DELETE FROM auth_login_limits WHERE bucket_key IN (?,?)").bind(pairKey, ipKey).run();
    const rs = await env.DB.prepare("SELECT r.code FROM roles r JOIN user_roles ur ON ur.role_id=r.id WHERE ur.user_id=?").bind(u.id).all();
    const a = { id: u.id, display_name: u.display_name, email: u.email, roles: (rs.results || []).map(x => x.code) };
    return json({ ok: true, user: a, token: await issue(a, env) });
  }

  // The session probe is intentionally public: an expired or missing session
  // must return a clean unauthenticated state so the panel can render its login form.
  if (path === "/api/auth/me" && method === "GET") {
    const currentActor = await actorOf(req, env);
    return json({ user: currentActor || null });
  }

  const actor = await actorOf(req, env);
  if (!actor) return json({ error: "برای دسترسی به این بخش باید وارد شوید." }, 401);
  if (path === "/api/analytics/summary" && method === "GET") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor","auditor"])) return json({ error: "گزارش تحلیل سایت فقط در اختیار مدیران مجاز است." }, 403);
    const requestedDays=Number(url.searchParams.get("days")||30);
    const days=Math.min(90,Math.max(1,Number.isFinite(requestedDays)?Math.floor(requestedDays):30));
    const since = new Date(Date.now() - days * 86400000).toISOString();
    const [totals,daily,countries,sources,referrers,devices,pages,articles,desks,content] = await Promise.all([
      env.DB.prepare("SELECT COUNT(*) views,COUNT(DISTINCT visitor_hash) visitors,COUNT(DISTINCT session_hash) sessions,COUNT(DISTINCT country) countries,COALESCE(SUM(CASE WHEN article_id IS NOT NULL THEN 1 ELSE 0 END),0) article_views FROM site_analytics_events WHERE occurred_at>=?").bind(since).first(),
      env.DB.prepare("SELECT event_date,COUNT(*) views,COUNT(DISTINCT visitor_hash) visitors FROM site_analytics_events WHERE occurred_at>=? GROUP BY event_date ORDER BY event_date").bind(since).all(),
      env.DB.prepare("SELECT COALESCE(country,'نامشخص') country,COUNT(*) views,COUNT(DISTINCT visitor_hash) visitors FROM site_analytics_events WHERE occurred_at>=? GROUP BY country ORDER BY views DESC LIMIT 20").bind(since).all(),
      env.DB.prepare("SELECT traffic_source,COUNT(*) views,COUNT(DISTINCT visitor_hash) visitors FROM site_analytics_events WHERE occurred_at>=? GROUP BY traffic_source ORDER BY views DESC").bind(since).all(),
      env.DB.prepare("SELECT COALESCE(referrer_host,'ورودی مستقیم') host,COUNT(*) views FROM site_analytics_events WHERE occurred_at>=? GROUP BY referrer_host ORDER BY views DESC LIMIT 15").bind(since).all(),
      env.DB.prepare("SELECT device_type,COUNT(*) views FROM site_analytics_events WHERE occurred_at>=? GROUP BY device_type ORDER BY views DESC").bind(since).all(),
      env.DB.prepare("SELECT path,COUNT(*) views,COUNT(DISTINCT visitor_hash) visitors FROM site_analytics_events WHERE occurred_at>=? GROUP BY path ORDER BY views DESC LIMIT 20").bind(since).all(),
      env.DB.prepare("SELECT a.id,a.title,a.slug,d.title desk_title,COUNT(e.id) views,COUNT(DISTINCT e.visitor_hash) visitors FROM site_analytics_events e JOIN articles a ON a.id=e.article_id LEFT JOIN desks d ON d.id=a.desk_id WHERE e.occurred_at>=? AND a.status='published' GROUP BY a.id ORDER BY views DESC LIMIT 20").bind(since).all(),
      env.DB.prepare("SELECT d.title,COUNT(e.id) views,COUNT(DISTINCT e.visitor_hash) visitors FROM site_analytics_events e JOIN articles a ON a.id=e.article_id JOIN desks d ON d.id=a.desk_id WHERE e.occurred_at>=? GROUP BY d.id ORDER BY views DESC").bind(since).all(),
      env.DB.prepare("SELECT COUNT(*) total,COALESCE(SUM(status='published'),0) published,COALESCE(SUM(status='draft'),0) drafts,COALESCE(SUM(status='fact_check'),0) fact_check,COALESCE(SUM(status='approved'),0) approved FROM articles").first()
    ]);
    return json({days,period:{from:since,to:stamp()},totals:totals||{views:0,visitors:0,sessions:0,countries:0,article_views:0},daily:daily.results||[],countries:countries.results||[],sources:sources.results||[],referrers:referrers.results||[],devices:devices.results||[],pages:pages.results||[],articles:articles.results||[],desks:desks.results||[],content:content||{}});
  }
  if (path === "/api/dashboard/summary" && method === "GET") {
    const ids=actor.departmentDeskIds||[],global=hasRole(actor,["admin","media_manager","chief_editor","desk_editor"]);
    if(ids.length&&!global){const q=ids.map(()=>"?").join(",");
      const aiMap={"rights":"citizenship","society":"society","education-public":"education","economy":"business","multimedia":"multimedia","world":"international"},aiCodes=(actor.departmentDeskCodes||[]).map(x=>aiMap[x]).filter(Boolean),aiMarks=aiCodes.map(()=>"?").join(",");
      const radarSql="SELECT COUNT(*) count FROM radar_items i JOIN radar_sources s ON s.id=i.source_id WHERE i.status IN ('new','promoted') AND (s.desk_id IN ("+q+")"+(aiMarks?" OR i.ai_desk_code IN ("+aiMarks+")":"")+")";
      const [p,d,r,i,ra,a,by]=await Promise.all([
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('published','corrected') AND desk_id IN ("+q+")").bind(...ids).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status='draft' AND desk_id IN ("+q+")").bind(...ids).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('fact_check','editing','seo_review','approved') AND desk_id IN ("+q+")").bind(...ids).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM story_ideas WHERE status IN ('new','reviewing','approved','assigned') AND desk_id IN ("+q+")").bind(...ids).first(),
        env.DB.prepare(radarSql).bind(...ids,...aiCodes).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM assignments WHERE desk_id IN ("+q+") AND status IN ('assigned','accepted','in_progress','submitted','revision_requested')").bind(...ids).first(),
        env.DB.prepare("SELECT d.id,d.title,COUNT(a.id) article_count FROM desks d LEFT JOIN articles a ON a.desk_id=d.id WHERE d.is_active=1 AND d.id IN ("+q+") GROUP BY d.id,d.title").bind(...ids).all()
      ]);
      return json({summary:{published:+p.count||0,drafts:+d.count||0,in_review:+r.count||0,open_ideas:+i.count||0,radar_new:+ra.count||0,my_assignments:+a.count||0,by_desk:by.results||[],department_only:true}});
    }
    const [published,drafts,review,ideas,radar,assignments,deskCounts]=await Promise.all([
      env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('published','corrected')").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status='draft'").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('fact_check','editing','seo_review','approved')").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM story_ideas WHERE status IN ('new','reviewing')").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM radar_items WHERE status='new'").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM assignments WHERE assigned_to=? AND status IN ('assigned','accepted','in_progress','submitted','revision_requested')").bind(actor.id).first(),
      env.DB.prepare("SELECT d.id,d.title,COUNT(a.id) article_count FROM desks d LEFT JOIN articles a ON a.desk_id=d.id WHERE d.is_active=1 AND d.code IN ('rights','society','education-public','economy','multimedia','world') GROUP BY d.id,d.title ORDER BY CASE d.code WHEN 'rights' THEN 1 WHEN 'society' THEN 2 WHEN 'education-public' THEN 3 WHEN 'economy' THEN 4 WHEN 'multimedia' THEN 5 WHEN 'world' THEN 6 END").all()
    ]);
    return json({summary:{published:+published.count||0,drafts:+drafts.count||0,in_review:+review.count||0,open_ideas:+ideas.count||0,radar_new:+radar.count||0,my_assignments:+assignments.count||0,by_desk:deskCounts.results||[]}});
  }
    if (path === "/api/auth/change-password" && method === "POST") {
    const b = await bodyOf(req), current = typeof b.current_password === "string" ? b.current_password : "", next = typeof b.new_password === "string" ? b.new_password : "";
    if (next.length < 12 || next.length > 200) return json({ error: "گذرواژه جدید باید دست‌کم ۱۲ نویسه داشته باشد." },400);
    const row = await env.DB.prepare("SELECT password_hash FROM users WHERE id=?").bind(actor.id).first();
    if (!row || !(await passwordMatches(current,row.password_hash))) return json({ error: "گذرواژه فعلی صحیح نیست." },401);
    await env.DB.prepare("UPDATE users SET password_hash=?,updated_at=? WHERE id=?").bind(await passwordHash(next),stamp(),actor.id).run();
    await audit(env.DB,actor.id,"password_changed","user",actor.id);
    return json({ok:true,message:"گذرواژه با موفقیت تغییر کرد."});
  }

  if(path==="/api/messages/contacts"&&method==="GET"){
    const ids=actor.departmentDeskIds||[],global=hasRole(actor,["admin","media_manager","chief_editor"]);let rows;
    if(global)rows=await env.DB.prepare("SELECT id,display_name,email FROM users WHERE status='active' AND id<>? ORDER BY display_name LIMIT 100").bind(actor.id).all();
    else if(ids.length)rows=await env.DB.prepare("SELECT DISTINCT u.id,u.display_name,u.email FROM users u WHERE u.status='active' AND u.id<>? AND (EXISTS(SELECT 1 FROM org_unit_members m JOIN org_units o ON o.id=m.org_unit_id WHERE m.user_id=u.id AND o.linked_desk_id IN ("+ids.map(()=>"?").join(",")+")) OR EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.code IN ('admin','media_manager','chief_editor'))) ORDER BY u.display_name LIMIT 100").bind(actor.id,...ids).all();
    else rows=await env.DB.prepare("SELECT id,display_name,email FROM users WHERE status='active' AND id IN (SELECT sender_id FROM editorial_messages WHERE recipient_id=? UNION SELECT recipient_id FROM editorial_messages WHERE sender_id=?) ORDER BY display_name LIMIT 100").bind(actor.id,actor.id).all();
    return json({contacts:rows.results||[]});
  }
  if(path==="/api/messages"&&(method==="GET"||method==="POST")){
    const ids=actor.departmentDeskIds||[],global=hasRole(actor,["admin","media_manager","chief_editor"]);
    if(method==="POST"){
      const b=await bodyOf(req),peer=text(b.recipient_id,80),body=text(b.body,4000);
      if(!peer||peer===actor.id||!body)return json({error:"مخاطب و متن پیام الزامی است."},400);
      const allowed=global?await env.DB.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(peer).first():ids.length?await env.DB.prepare("SELECT u.id FROM users u WHERE u.id=? AND u.status='active' AND (EXISTS(SELECT 1 FROM org_unit_members m JOIN org_units o ON o.id=m.org_unit_id WHERE m.user_id=u.id AND o.linked_desk_id IN ("+ids.map(()=>"?").join(",")+")) OR EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.code IN ('admin','media_manager','chief_editor')))").bind(peer,...ids).first():null;
      if(!allowed)return json({error:"این همکار در فهرست مجاز گفت‌وگوی شما نیست."},403);
      const id=uid(),created=stamp();await env.DB.prepare("INSERT INTO editorial_messages(id,sender_id,recipient_id,body,created_at) VALUES(?,?,?,?,?)").bind(id,actor.id,peer,body,created).run();
      await audit(env.DB,actor.id,"editorial_message_sent","message",id,{recipient_id:peer});return json({ok:true,message:{id,sender_id:actor.id,recipient_id:peer,body,created_at:created}},201);
    }
    const peer=text(url.searchParams.get("with"),80);if(!peer||peer===actor.id)return json({error:"مخاطب گفت‌وگو معتبر نیست."},400);
    const allowed=global?await env.DB.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(peer).first():ids.length?await env.DB.prepare("SELECT u.id FROM users u WHERE u.id=? AND u.status='active' AND (EXISTS(SELECT 1 FROM org_unit_members m JOIN org_units o ON o.id=m.org_unit_id WHERE m.user_id=u.id AND o.linked_desk_id IN ("+ids.map(()=>"?").join(",")+")) OR EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.code IN ('admin','media_manager','chief_editor')))").bind(peer,...ids).first():null;
    if(!allowed)return json({error:"این همکار در فهرست مجاز گفت‌وگوی شما نیست."},403);
    const rows=await env.DB.prepare("SELECT id,sender_id,recipient_id,body,created_at,read_at FROM editorial_messages WHERE (sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?) ORDER BY created_at DESC LIMIT 100").bind(actor.id,peer,peer,actor.id).all();
    await env.DB.prepare("UPDATE editorial_messages SET read_at=? WHERE sender_id=? AND recipient_id=? AND read_at IS NULL").bind(stamp(),peer,actor.id).run();
    return json({messages:(rows.results||[]).reverse()});
  }

  if (path === "/api/roles" && method === "GET") {
    if (!hasRole(actor, ["admin", "media_manager", "chief_editor", "desk_editor", "auditor"])) return json({ error: "اجازه دسترسی ندارید." }, 403);
    const rows = await env.DB.prepare("SELECT id,code,title FROM roles ORDER BY title").all();
    return json({ roles: rows.results || [] });
  }
  if (path === "/api/users" && method === "GET") {
    const globalViewer=hasRole(actor, ["admin", "media_manager", "auditor"]), departmentIds=actor.departmentDeskIds||[];
    if (!globalViewer && !departmentIds.length) return json({ error: "اجازه دسترسی ندارید." }, 403);
    const us = globalViewer
      ? await env.DB.prepare("SELECT id,display_name,email,status,created_at FROM users ORDER BY created_at DESC LIMIT 200").all()
      : await env.DB.prepare("SELECT DISTINCT u.id,u.display_name,u.email,u.status,u.created_at FROM users u JOIN org_unit_members m ON m.user_id=u.id JOIN org_units o ON o.id=m.org_unit_id WHERE u.status='active' AND o.is_active=1 AND o.unit_type='editorial' AND o.linked_desk_id IN ("+departmentIds.map(()=>"?").join(",")+") ORDER BY u.display_name LIMIT 200").bind(...departmentIds).all();
    const rs = await env.DB.prepare("SELECT ur.user_id,r.code,r.title FROM user_roles ur JOIN roles r ON r.id=ur.role_id").all();
    const map = new Map();
    for (const r of rs.results || []) { if (!map.has(r.user_id)) map.set(r.user_id, []); map.get(r.user_id).push({ code: r.code, title: r.title }); }
    return json({ users: (us.results || []).map(u => ({ ...u, roles: map.get(u.id) || [] })) });
  }
  if (path === "/api/users" && method === "POST") {
    if (!hasRole(actor, ["admin"])) return json({ error: "فقط مدیر سامانه می‌تواند کاربر ایجاد کند." }, 403);
    const b = await bodyOf(req), name = text(b.display_name, 120), email = text(b.email, 254).toLowerCase(), password = typeof b.password === "string" ? b.password : "";
    const codes = Array.isArray(b.roles) ? [...new Set(b.roles.map(x => text(x, 40)))] : [];
    if (!name || !emailOK(email) || password.length < 12 || !codes.length) return json({ error: "نام، ایمیل، گذرواژه حداقل ۱۲ نویسه‌ای و دست‌کم یک نقش لازم است." }, 400);
    const rs = await env.DB.prepare("SELECT id,code FROM roles WHERE code IN (" + codes.map(() => "?").join(",") + ")").bind(...codes).all();
    if ((rs.results || []).length !== codes.length) return json({ error: "یکی از نقش‌ها معتبر نیست." }, 400);
    const userId = uid();
    await env.DB.prepare("INSERT INTO users (id,display_name,email,password_hash,status) VALUES (?,?,?,?,'active')").bind(userId, name, email, await passwordHash(password)).run();
    for (const r of rs.results) await env.DB.prepare("INSERT INTO user_roles (user_id,role_id) VALUES (?,?)").bind(userId, r.id).run();
    await audit(env.DB, actor.id, "user_created", "user", userId, { roles: codes });
    return json({ ok: true, user: { id: userId, display_name: name, email, status: "active", roles: codes } }, 201);
  }
  const um = path.match(/^\/api\/users\/([^/]+)\/(roles|status)$/);
  if (um && method === "PATCH") {
    if (!hasRole(actor, ["admin"])) return json({ error: "فقط مدیر سامانه می‌تواند کاربران را تغییر دهد." }, 403);
    const userId = decodeURIComponent(um[1]), kind = um[2];
    const exists = await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(userId).first();
    if (!exists) return json({ error: "کاربر پیدا نشد." }, 404);
    const b = await bodyOf(req);
    if (kind === "status") {
      if (!["active","suspended","invited"].includes(b.status)) return json({ error: "وضعیت کاربر معتبر نیست." }, 400);
      if (userId === actor.id && b.status !== "active") return json({ error: "نمی‌توانید حساب خودتان را غیرفعال کنید." }, 400);
      await env.DB.prepare("UPDATE users SET status=?,updated_at=? WHERE id=?").bind(b.status, stamp(), userId).run();
      await audit(env.DB, actor.id, "user_status_changed", "user", userId, { status: b.status });
      return json({ ok: true });
    }
    const codes = Array.isArray(b.roles) ? [...new Set(b.roles.map(x => text(x, 40)))] : [];
    if (!codes.length || (userId === actor.id && !codes.includes("admin"))) return json({ error: "حداقل یک نقش لازم است و نمی‌توانید نقش مدیر خود را حذف کنید." }, 400);
    const rs = await env.DB.prepare("SELECT id,code FROM roles WHERE code IN (" + codes.map(() => "?").join(",") + ")").bind(...codes).all();
    if ((rs.results || []).length !== codes.length) return json({ error: "یکی از نقش‌ها معتبر نیست." }, 400);
    await env.DB.prepare("DELETE FROM user_roles WHERE user_id=?").bind(userId).run();
    for (const r of rs.results) await env.DB.prepare("INSERT INTO user_roles (user_id,role_id) VALUES (?,?)").bind(userId, r.id).run();
    await audit(env.DB, actor.id, "user_roles_changed", "user", userId, { roles: codes });
    return json({ ok: true, roles: codes });
  }

  if (path === "/api/desks" && method === "GET") {
    const rows = await env.DB.prepare("SELECT id,code,title,description,is_active,created_at FROM desks WHERE is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world') ORDER BY CASE code WHEN 'rights' THEN 1 WHEN 'society' THEN 2 WHEN 'education-public' THEN 3 WHEN 'economy' THEN 4 WHEN 'multimedia' THEN 5 WHEN 'world' THEN 6 END").all();
    return json({ desks: rows.results || [] });
  }
  if (path === "/api/desks" && method === "POST") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor"])) return json({ error: "اجازه ایجاد دپارتمان خبری ندارید." }, 403);
    return json({ error: "ساختار خبری فصل سوم فقط شامل شش دپارتمان مصوب است و افزودن دپارتمان جدید مجاز نیست." }, 409);
    const b = await bodyOf(req), code = text(b.code, 40).toLowerCase().replace(/[^a-z0-9_-]/g, ""), title = text(b.title, 120), desc = text(b.description, 500);
    if (!code || !title) return json({ error: "کد و عنوان بخش خبری الزامی است." }, 400);
    const deskId = uid();
    await env.DB.prepare("INSERT INTO desks (id,code,title,description) VALUES (?,?,?,?)").bind(deskId, code, title, desc || null).run();
    await audit(env.DB, actor.id, "desk_created", "desk", deskId, { code, title });
    return json({ ok: true, desk: { id: deskId, code, title, description: desc, is_active: 1 } }, 201);
  }
  const dm = path.match(/^\/api\/desks\/([^/]+)$/);
  if (dm && method === "PATCH") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor"])) return json({ error: "اجازه ویرایش بخش خبری ندارید." }, 403);
    const deskId = decodeURIComponent(dm[1]);
    const old = await env.DB.prepare("SELECT id,code,title,description,is_active FROM desks WHERE id=?").bind(deskId).first();
    if (!old) return json({ error: "دپارتمان خبری پیدا نشد." }, 404);
    if (!["rights","society","education-public","economy","multimedia","world"].includes(old.code)) return json({ error: "این دپارتمان خارج از ساختار شش‌گانه فصل سوم است." }, 409);
    const b = await bodyOf(req), title = b.title === undefined ? old.title : text(b.title, 120);
    const desc = b.description === undefined ? old.description : text(b.description, 500);
    const active = b.is_active === undefined ? old.is_active : ([true,1].includes(b.is_active) ? 1 : ([false,0].includes(b.is_active) ? 0 : -1));
    if (!title || active < 0) return json({ error: "عنوان یا وضعیت دپارتمان معتبر نیست." }, 400);
    if (active !== 1 || title !== old.title) return json({ error: "نام و وضعیت شش دپارتمان مصوب ثابت است." }, 409);
    await env.DB.prepare("UPDATE desks SET title=?,description=?,is_active=? WHERE id=?").bind(title, desc || null, active, deskId).run();
    await audit(env.DB, actor.id, "desk_updated", "desk", deskId, { title, is_active: active });
    return json({ ok: true });
  }

  if (path === "/api/story-ideas" && method === "GET") {
    const limit=Math.min(Math.max(Number(url.searchParams.get("limit")||50),1),100),status=text(url.searchParams.get("status"),30),desk=text(url.searchParams.get("desk_id"),80);
    let sql="SELECT s.id,s.title,s.summary,s.desk_id,d.title desk_title,s.status,s.priority,s.source_url,s.created_by,s.assigned_editor_id,s.created_at,s.updated_at FROM story_ideas s LEFT JOIN desks d ON d.id=s.desk_id AND d.is_active=1";
    const where=[],values=[],ids=actor.departmentDeskIds||[];
    if(status){where.push("s.status=?");values.push(status)}if(desk){where.push("s.desk_id=?");values.push(desk)}
    if(ids.length&&!hasRole(actor,["admin","media_manager","chief_editor","desk_editor"])){where.push("s.desk_id IN ("+ids.map(()=>"?").join(",")+")");values.push(...ids)}
    if(where.length)sql+=" WHERE "+where.join(" AND ");sql+=" ORDER BY s.created_at DESC LIMIT ?";values.push(limit);
    const rows=await env.DB.prepare(sql).bind(...values).all();return json({story_ideas:rows.results||[]});
  }
    if (path === "/api/story-ideas" && method === "POST") {
    const b = await bodyOf(req), title = text(b.title, 240), summary = text(b.summary, 3000), deskId = text(b.desk_id, 80);
    const priority = Number(b.priority ?? 3), sourceUrl = text(b.source_url, 1000);
    if (!title || !Number.isInteger(priority) || priority < 1 || priority > 5) return json({ error: "عنوان و اولویت معتبر الزامی است." }, 400);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world')").bind(deskId).first())) return json({ error: "فقط یکی از شش دپارتمان خبری فصل سوم قابل انتخاب است." }, 400);
    const deptIds=actor.departmentDeskIds||[];
    if(deptIds.length&&!hasRole(actor,["admin","media_manager","chief_editor","desk_editor"])&&(!deskId||!deptIds.includes(deskId)))return json({error:"دبیر فقط می‌تواند سوژه را به دپارتمان منصوب‌شده خود متصل کند."},403);
    const storyId = uid();
    await env.DB.prepare("INSERT INTO story_ideas (id,title,summary,desk_id,priority,source_url,created_by) VALUES (?,?,?,?,?,?,?)").bind(storyId, title, summary || null, deskId || null, priority, sourceUrl || null, actor.id).run();
    await audit(env.DB, actor.id, "story_idea_created", "story_idea", storyId, { title, desk_id: deskId || null });
    return json({ ok: true, story_idea: { id: storyId, title, summary, desk_id: deskId || null, priority, status: "new" } }, 201);
  }
  const sm = path.match(/^\/api\/story-ideas\/([^/]+)$/);
  if (sm && method === "GET") {
    const storyId=decodeURIComponent(sm[1]);
    const story=await env.DB.prepare("SELECT s.id,s.title,s.summary,s.desk_id,d.title desk_title,s.status,s.priority,s.source_url,s.created_by,s.assigned_editor_id,s.created_at,s.updated_at,(SELECT a.id FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_id,(SELECT a.title FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_title,(SELECT a.status FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_status FROM story_ideas s LEFT JOIN desks d ON d.id=s.desk_id AND d.is_active=1 WHERE s.id=?").bind(storyId).first();
    if(!story)return json({error:"سوژه پیدا نشد."},404);
    const ids=actor.departmentDeskIds||[],global=hasRole(actor,["admin","media_manager","chief_editor","desk_editor"]);
    if(!global&&!ids.includes(story.desk_id)&&story.created_by!==actor.id)return json({error:"اجازه مشاهده این سوژه را ندارید."},403);
    return json({story_idea:story});
  }
  if (sm && method === "PATCH") {
    const ids=actor.departmentDeskIds||[],global=hasRole(actor,["admin","media_manager","chief_editor","desk_editor"]);
    if(!global&&!ids.length)return json({error:"اجازه تغییر سوژه را ندارید."},403);
    const storyId=decodeURIComponent(sm[1]),old=await env.DB.prepare("SELECT id,status,priority,desk_id FROM story_ideas WHERE id=?").bind(storyId).first();
    if(!old)return json({error:"سوژه پیدا نشد."},404);
    if(!global&&!ids.includes(old.desk_id))return json({error:"این سوژه خارج از دپارتمان منصوب‌شده شماست."},403);
    const b = await bodyOf(req), allowed = ["new","reviewing","approved","assigned","rejected","published","archived"];
    const status = b.status === undefined ? old.status : b.status, priority = b.priority === undefined ? old.priority : Number(b.priority);
    const deskId = b.desk_id === undefined ? old.desk_id : (text(b.desk_id, 80) || null);
    if (!allowed.includes(status) || !Number.isInteger(priority) || priority < 1 || priority > 5) return json({ error: "وضعیت یا اولویت معتبر نیست." }, 400);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world')").bind(deskId).first())) return json({ error: "فقط یکی از شش دپارتمان خبری فصل سوم قابل انتخاب است." }, 400);
    await env.DB.prepare("UPDATE story_ideas SET status=?,priority=?,desk_id=?,updated_at=? WHERE id=?").bind(status, priority, deskId, stamp(), storyId).run();
    await audit(env.DB, actor.id, "story_idea_updated", "story_idea", storyId, { status, priority, desk_id: deskId });
    return json({ ok: true });
  }

  if (path === "/api/sources" && method === "GET") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor","desk_editor","reporter","researcher","fact_checker"]) && !(actor.departmentDeskIds||[]).length) return json({ error: "اجازه دسترسی ندارید." }, 403);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 50), 1), 100);
    const rows = await env.DB.prepare("SELECT id,title,source_type,url,reliability_note,created_by,created_at FROM sources ORDER BY created_at DESC LIMIT ?").bind(limit).all();
    return json({ sources: rows.results || [] });
  }
  if (path === "/api/sources" && method === "POST") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor","desk_editor","reporter","researcher","fact_checker"]) && !(actor.departmentDeskIds||[]).length) return json({ error: "اجازه ثبت منبع ندارید." }, 403);
    const b = await bodyOf(req), title = text(b.title, 240), type = text(b.source_type || "other", 20), sourceUrl = text(b.url, 1000);
    const note = text(b.reliability_note, 1000) || trustedSourceAssessment(sourceUrl) || "";
    if (!title || !["official","media","social","document","other"].includes(type)) return json({ error: "عنوان یا نوع منبع معتبر نیست." }, 400);
    if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) return json({ error: "نشانی منبع باید با http یا https آغاز شود." }, 400);
    const id = uid();
    await env.DB.prepare("INSERT INTO sources (id,title,source_type,url,reliability_note,created_by) VALUES (?,?,?,?,?,?)").bind(id,title,type,sourceUrl || null,note || null,actor.id).run();
    await audit(env.DB, actor.id, "source_created", "source", id, { source_type: type });
    return json({ ok: true, source: { id,title,source_type:type,url:sourceUrl || null,reliability_note:note || null } }, 201);
  }

  const sourceMatch = path.startsWith("/api/sources/") ? path.slice("/api/sources/".length) : "";
  if (sourceMatch && !sourceMatch.includes("/") && method === "PATCH") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor","fact_checker"])) return json({error:"ویرایش ارزیابی اعتبار منبع فقط در اختیار راستی‌آزما یا مدیر تحریریه است."},403);
    const sourceId = decodeURIComponent(sourceMatch);
    const oldSource = await env.DB.prepare("SELECT id,title,url,reliability_note FROM sources WHERE id=?").bind(sourceId).first();
    if (!oldSource) return json({error:"منبع پیدا نشد."},404);
    const b = await bodyOf(req);
    const title = b.title === undefined ? oldSource.title : text(b.title,240);
    const sourceUrl = b.url === undefined ? oldSource.url : text(b.url,1000);
    const note = b.reliability_note === undefined ? oldSource.reliability_note : text(b.reliability_note,1000);
    if (!title || !sourceUrl || !sourceUrl.startsWith("https://")) return json({error:"عنوان و نشانی HTTPS منبع الزامی است."},400);
    await env.DB.prepare("UPDATE sources SET title=?,url=?,reliability_note=? WHERE id=?").bind(title,sourceUrl,note || null,sourceId).run();
    await env.DB.prepare("UPDATE article_claims SET status='unverified',assessment=NULL,checked_by=NULL,checked_at=NULL,updated_at=? WHERE article_id IN (SELECT article_id FROM article_sources WHERE source_id=?)").bind(stamp(),sourceId).run();
    await audit(env.DB,actor.id,"source_verification_updated","source",sourceId,{url:sourceUrl});
    return json({ok:true,id:sourceId,reliability_note:note || null});
  }

  if (path === "/api/assignments" && method === "GET") {
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 50), 1), 100);
    const canSeeAll=hasRole(actor,["admin","media_manager","chief_editor","desk_editor"]),ids=actor.departmentDeskIds||[];
    const base="SELECT a.*,u.display_name assignee_name,d.title desk_title,s.title story_title FROM assignments a JOIN users u ON u.id=a.assigned_to LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 LEFT JOIN story_ideas s ON s.id=a.story_idea_id";
    const rows=canSeeAll?await env.DB.prepare(base+" ORDER BY a.created_at DESC LIMIT ?").bind(limit).all():ids.length?await env.DB.prepare(base+" WHERE a.desk_id IN ("+ids.map(()=>"?").join(",")+") ORDER BY a.created_at DESC LIMIT ?").bind(...ids,limit).all():await env.DB.prepare(base+" WHERE a.assigned_to=? ORDER BY a.created_at DESC LIMIT ?").bind(actor.id,limit).all();
    return json({ assignments: rows.results || [] });
  }
  if (path === "/api/assignments" && method === "POST") {
    const b = await bodyOf(req), assignedTo = text(b.assigned_to, 80), brief = text(b.brief, 4000), storyId = text(b.story_idea_id, 80), deskId = text(b.desk_id, 80), dueAt = text(b.due_at, 40);
    const globalAssigner=hasRole(actor, ["admin","media_manager","chief_editor","desk_editor"]), departmentIds=actor.departmentDeskIds||[];
    if (!globalAssigner && (!deskId || !departmentIds.includes(deskId))) return json({ error: "ارجاع مأموریت فقط در دپارتمان منصوب‌شده شما مجاز است." }, 403);
    if (!assignedTo || !brief) return json({ error: "انتخاب خبرنگار و شرح مأموریت الزامی است." }, 400);
    if (!(await env.DB.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(assignedTo).first())) return json({ error: "کاربر فعال پیدا نشد." }, 400);
    if(!globalAssigner){
      const member=await env.DB.prepare("SELECT m.user_id FROM org_unit_members m JOIN org_units o ON o.id=m.org_unit_id WHERE m.user_id=? AND o.is_active=1 AND o.unit_type='editorial' AND o.linked_desk_id=? LIMIT 1").bind(assignedTo,deskId).first();
      if(!member)return json({error:"خبرنگار انتخاب‌شده عضو دپارتمان شما نیست."},403);
    }
    const story = storyId ? await env.DB.prepare("SELECT id,desk_id FROM story_ideas WHERE id=?").bind(storyId).first() : null;
    if (storyId && !story) return json({ error: "سوژه پیدا نشد." }, 400);
    if (!globalAssigner && story && story.desk_id !== deskId) return json({ error: "سوژه خارج از دپارتمان منصوب‌شده شماست." }, 403);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world')").bind(deskId).first())) return json({ error: "فقط یکی از شش دپارتمان خبری فصل سوم قابل انتخاب است." }, 400);
    const id = uid();
    await env.DB.prepare("INSERT INTO assignments (id,story_idea_id,desk_id,assigned_to,assigned_by,brief,due_at) VALUES (?,?,?,?,?,?,?)").bind(id,storyId || null,deskId || null,assignedTo,actor.id,brief,dueAt || null).run();
    if (storyId) await env.DB.prepare("UPDATE story_ideas SET status='assigned',assigned_editor_id=?,updated_at=? WHERE id=?").bind(actor.id,stamp(),storyId).run();
    await audit(env.DB,actor.id,"assignment_created","assignment",id,{assigned_to:assignedTo,story_idea_id:storyId || null});
    return json({ ok:true, assignment:{id,story_idea_id:storyId || null,desk_id:deskId || null,assigned_to:assignedTo,brief,due_at:dueAt || null,status:"assigned"} },201);
  }
  const am = path.match(/^\/api\/assignments\/([^/]+)$/);
  if (am && method === "PATCH") {
    const id = decodeURIComponent(am[1]);
    const old = await env.DB.prepare("SELECT id,assigned_to,status FROM assignments WHERE id=?").bind(id).first();
    if (!old) return json({ error: "مأموریت پیدا نشد." },404);
    const editor=hasRole(actor,["admin","media_manager","chief_editor","desk_editor"]),deptEditor=(actor.departmentDeskIds||[]).includes(old.desk_id);
    if(!editor&&!deptEditor&&old.assigned_to!==actor.id)return json({error:"اجازه تغییر این مأموریت را ندارید."},403);
    const b = await bodyOf(req), allowedEditor = ["assigned","accepted","in_progress","submitted","revision_requested","completed","cancelled"], allowedReporter = ["accepted","in_progress","submitted"];
    const status = text(b.status,40);
    if (!status || !(editor ? allowedEditor : allowedReporter).includes(status)) return json({ error: "تغییر وضعیت مجاز نیست." },400);
    await env.DB.prepare("UPDATE assignments SET status=?,updated_at=? WHERE id=?").bind(status,stamp(),id).run();
    await audit(env.DB,actor.id,"assignment_status_changed","assignment",id,{status});
    return json({ok:true,status});
  }

  if (path === "/api/featured" && method === "GET") {
    const rows = await env.DB.prepare("SELECT a.id,a.title,a.slug,a.lead,a.image_url,a.image_alt,a.published_at,d.title desk_title,f.position FROM featured_articles f JOIN articles a ON a.id=f.article_id LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.status='published' ORDER BY f.position LIMIT 5").all();
    return json({articles:rows.results||[]});
  }
  if (path === "/api/featured" && method === "PUT") {
    if (!hasRole(actor,["admin","chief_editor"])) return json({error:"فقط مدیر یا سردبیر ارشد می‌تواند خبرهای ویژه را انتخاب کند."},403);
    const b = await bodyOf(req), ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(v=>text(v,80)).filter(Boolean))] : [];
    if (ids.length > 5) return json({error:"حداکثر پنج خبر ویژه قابل انتخاب است."},400);
    if (ids.length) {
      const marks=ids.map(()=>"?").join(",");
      const rows=await env.DB.prepare("SELECT id,image_url FROM articles WHERE status='published' AND id IN ("+marks+")").bind(...ids).all();
      if ((rows.results||[]).length!==ids.length) return json({error:"همه خبرهای انتخاب‌شده باید منتشرشده باشند."},400);
      if ((rows.results||[]).some(a=>!a.image_url)) return json({error:"برای نمایش در اسلایدر، هر پنج خبر باید تصویر داشته باشند."},400);
    }
    const statements=[env.DB.prepare("DELETE FROM featured_articles")];
    ids.forEach((articleId,position)=>statements.push(env.DB.prepare("INSERT INTO featured_articles (article_id,position,selected_by,updated_at) VALUES (?,?,?,?)").bind(articleId,position+1,actor.id,stamp())));
    await env.DB.batch(statements);
    await audit(env.DB,actor.id,"featured_news_updated","featured_news",null,{count:ids.length});
    return json({ok:true,count:ids.length});
  }
  if (path === "/api/articles" && method === "GET") {
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 50),1),100);
    const offset = Math.max(0, Math.min(Number(url.searchParams.get("offset") || 0),100000));
    const status = text(url.searchParams.get("status"),30);
    const requestedDeskId = text(url.searchParams.get("desk_id"),80);
    const globalArticleEditor = hasRole(actor,["admin","media_manager","chief_editor","desk_editor","seo_editor","fact_checker"]);
    const departmentDeskIds = actor.departmentDeskIds || [];
    const canSeeAll = globalArticleEditor;
    let sql = "SELECT a.id,a.title,a.slug,a.lead,a.body,a.status,a.seo_title,a.meta_description,a.image_url,a.image_alt,a.image_credit,a.image_license,a.image_source_url,a.desk_id,a.author_id,a.editor_id,a.published_at,a.created_at,a.updated_at,d.title desk_title,u.display_name author_name,q.status editorial_status,q.classification editorial_classification,q.reason editorial_reason,q.decision_note manager_decision_note,(SELECT COUNT(*) FROM editorial_review_comments ec WHERE ec.queue_id=q.id) editorial_comment_count FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 LEFT JOIN users u ON u.id=a.author_id LEFT JOIN editorial_review_queue q ON q.id=(SELECT q2.id FROM editorial_review_queue q2 WHERE q2.article_id=a.id ORDER BY q2.updated_at DESC LIMIT 1)";
    const where=[], values=[];
    if (status === "workflow") { where.push("a.status NOT IN ('published','corrected','archived')"); } else if (status) { where.push("a.status=?"); values.push(status); }
    if (requestedDeskId) { const allowed = canSeeAll || departmentDeskIds.includes(requestedDeskId); if (!allowed) return json({error:"اجازه مشاهده مطالب این دپارتمان را ندارید."},403); const desk = await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1").bind(requestedDeskId).first(); if (!desk) return json({error:"دپارتمان معتبر نیست."},404); where.push("a.desk_id=?"); values.push(requestedDeskId); }
    if (!canSeeAll && departmentDeskIds.length) { where.push("a.desk_id IN (" + departmentDeskIds.map(() => "?").join(",") + ")"); values.push(...departmentDeskIds); }
    else if (!canSeeAll) { where.push("a.author_id=?"); values.push(actor.id); }
    if (where.length) sql += " WHERE " + where.join(" AND ");
    sql += " ORDER BY a.updated_at DESC LIMIT ? OFFSET ?"; values.push(limit,offset);
    const rows = await env.DB.prepare(sql).bind(...values).all();
    return json({articles:rows.results || []});
  }
  if (path === "/api/articles" && method === "POST") {
    const departmentDeskIds = actor.departmentDeskIds || [];
    const globalArticleEditor = hasRole(actor,["admin","media_manager","chief_editor","desk_editor"]);
    const departmentEditor = !globalArticleEditor && departmentDeskIds.length > 0;
    if (!globalArticleEditor && !departmentEditor && !hasRole(actor,["reporter","researcher"])) return json({error:"اجازه ایجاد مطلب ندارید."},403);
    const b = await bodyOf(req), title=text(b.title,240), slug=text(b.slug,180).toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-").replace(/^-|-$/g,""), lead=text(b.lead,1200), body=text(b.body,50000), deskId=text(b.desk_id,80), seoTitle=text(b.seo_title,240), metaDescription=text(b.meta_description,320);
    if (!title || !slug) return json({error:"عنوان و نشانی یکتای مطلب الزامی است."},400);
    if (departmentEditor && (!deskId || !departmentDeskIds.includes(deskId))) return json({error:"هر دپارتمان فقط می‌تواند مطلب را در بخش خبری اختصاصی خود ثبت کند."},403);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world')").bind(deskId).first())) return json({error:"فقط یکی از شش دپارتمان خبری فصل سوم قابل انتخاب است."},400);
    const storyIdeaId=text(b.story_idea_id,80);
    if(storyIdeaId){
      const story=await env.DB.prepare("SELECT id,desk_id FROM story_ideas WHERE id=?").bind(storyIdeaId).first();
      if(!story)return json({error:"سوژه پیوندخورده پیدا نشد."},404);
      const linkedArticle=await env.DB.prepare("SELECT id FROM articles WHERE story_idea_id=? LIMIT 1").bind(storyIdeaId).first();
      if(linkedArticle)return json({error:"برای این سوژه قبلاً پرونده خبر ایجاد شده است."},409);
      if(story.desk_id&&story.desk_id!==deskId)return json({error:"دپارتمان خبر باید با دپارتمان سوژه یکسان باشد."},409);
      if(!globalArticleEditor&&departmentEditor&&!(departmentDeskIds||[]).includes(story.desk_id))return json({error:"سوژه خارج از دپارتمان منصوب‌شده شماست."},403);
    }
    const id=uid();
    await env.DB.prepare("INSERT INTO articles (id,desk_id,story_idea_id,author_id,title,slug,lead,body,seo_title,meta_description,status) VALUES (?,?,?,?,?,?,?,?,?,?,'fact_check')").bind(id,deskId || null,storyIdeaId || null,actor.id,title,slug,lead || null,body,seoTitle || null,metaDescription || null).run();
    await env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,1,?,?,?)").bind(uid(),id,JSON.stringify({title,slug,lead,body,seo_title:seoTitle || null,meta_description:metaDescription || null,status:"fact_check"}),actor.id,"نسخه نخست").run();
    await audit(env.DB,actor.id,"article_created","article",id,{slug});
    const riskDesk=deskId?await env.DB.prepare("SELECT title FROM desks WHERE id=?").bind(deskId).first():null;
    const risk=classifyEditorialRisk({title,lead,body,deskTitle:riskDesk?.title||""});
    const queueStatus=risk.classification==="blocked"?"blocked":risk.classification==="manager_review"?"manager_review":"awaiting_fact_check";
    await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,?,?,?)")
      .bind(uid(),id,risk.classification,queueStatus,risk.reason||"خبر دستی ثبت شد و در انتظار راستی‌آزمایی است.").run();
    return json({ok:true,article:{id,title,slug,lead,body,seo_title:seoTitle || null,meta_description:metaDescription || null,status:"fact_check",editorial_status:queueStatus}},201);
  }
  const imageUploadMatch = path.match(/^\/api\/articles\/([^/]+)\/image$/);
  if (imageUploadMatch && method === "POST") {
    if (!env.DB) return json({error:"پایگاه داده برای ذخیره تصویر در دسترس نیست."},503);
    const articleId = decodeURIComponent(imageUploadMatch[1]);
    const article = await env.DB.prepare("SELECT id,author_id,desk_id,status,image_url,title,slug,lead,body,seo_title,meta_description,image_alt,image_credit,image_license,image_source_url FROM articles WHERE id=?").bind(articleId).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    const globalEditor = hasRole(actor,["admin","media_manager","chief_editor","desk_editor"]);
    const departmentEditor = (actor.departmentDeskIds||[]).includes(article.desk_id);
    if (!globalEditor && !departmentEditor && article.author_id !== actor.id) return json({error:"اجازه بارگذاری تصویر برای این مطلب را ندارید."},403);
    if (["published","corrected","archived"].includes(article.status) && !hasRole(actor,["admin","media_manager","chief_editor","desk_editor"])) return json({error:"برای مطلب نهایی‌شده اجازه تغییر تصویر ندارید."},403);
    const form = await req.formData();
    const file = form.get("image");
    const alt = text(form.get("image_alt"),300);
    const credit = text(form.get("image_credit"),300);
    const license = text(form.get("image_license"),300);
    const sourceUrl = text(form.get("image_source_url"),2000);
    if (!file || typeof file.arrayBuffer !== "function") return json({error:"فایل تصویر انتخاب نشده است."},400);
    
    if (file.size < 1 || file.size > 1024 * 1024) return json({error:"حجم تصویر باید حداکثر ۱ مگابایت باشد."},413);
    const mime = String(file.type||"").toLowerCase();
    const extensions = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","image/avif":"avif"};
    if (!extensions[mime]) return json({error:"فقط تصویرهای JPEG، PNG، WebP، GIF و AVIF پذیرفته می‌شوند."},415);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const signatureOK =
      (mime==="image/jpeg" && bytes[0]===0xff && bytes[1]===0xd8 && bytes[2]===0xff) ||
      (mime==="image/png" && bytes[0]===0x89 && bytes[1]===0x50 && bytes[2]===0x4e && bytes[3]===0x47) ||
      (mime==="image/gif" && String.fromCharCode(...bytes.slice(0,6)).match(/^GIF8[79]a$/)) ||
      (mime==="image/webp" && String.fromCharCode(...bytes.slice(0,4))==="RIFF" && String.fromCharCode(...bytes.slice(8,12))==="WEBP") ||
      (mime==="image/avif" && String.fromCharCode(...bytes.slice(4,12)).includes("ftypavif"));
    if (!signatureOK) return json({error:"محتوای فایل با قالب تصویر اعلام‌شده مطابقت ندارد."},415);
    const key = "articles/"+articleId+"/"+uid()+"."+extensions[mime];
    const data = bytesToArrayBuffer(bytes);
    if (!data) return json({error:"داده تصویر خالی است."},400);
    await env.DB.prepare("INSERT INTO article_images (storage_key,article_id,mime_type,image_data,byte_size,created_at,created_by) VALUES (?,?,?,?,?,?,?)")
      .bind(key,articleId,mime,data,file.size,stamp(),actor.id).run();
    const imageUrl = "https://faslesevom.ir/media/"+key;
    await env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,?,?)")
      .bind(uid(),articleId,Number((await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(articleId).first()).n),JSON.stringify({title:article.title,slug:article.slug,lead:article.lead,body:article.body,status:article.status,seo_title:article.seo_title,meta_description:article.meta_description,image_url:article.image_url,image_alt:article.image_alt,image_credit:article.image_credit,image_license:article.image_license,image_source_url:article.image_source_url}),actor.id,"ثبت نسخه پیش از بارگذاری تصویر").run();
    await env.DB.prepare("UPDATE articles SET image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,editor_id=?,updated_at=? WHERE id=?")
      .bind(imageUrl,alt||null,credit||null,license||null,/^https:\/\//i.test(sourceUrl)?sourceUrl:null,globalEditor||departmentEditor?actor.id:null,stamp(),articleId).run();
    const previousKey = mediaStorageKey(article.image_url);
    if (previousKey && previousKey !== key) await env.DB.prepare("DELETE FROM article_images WHERE storage_key=?").bind(previousKey).run();
    await audit(env.DB,actor.id,"article_image_uploaded","article",articleId,{mime,size:file.size});
    return json({ok:true,image_url:imageUrl,image_alt:alt});
  }
  const qualityMatch = path.match(/^\/api\/articles\/([^/]+)\/quality$/);
  if (qualityMatch && method === "GET") {
    const id = decodeURIComponent(qualityMatch[1]);
    const article = await env.DB.prepare("SELECT id,author_id,desk_id,title,slug,lead,body,seo_title,meta_description,status FROM articles WHERE id=?").bind(id).first();
    if (!article) return json({ error: "مطلب پیدا نشد." }, 404);
    const canReview = hasRole(actor, ["admin","media_manager","chief_editor","desk_editor","seo_editor","fact_checker"]) || (actor.departmentDeskIds || []).includes(article.desk_id);
    if (!canReview && article.author_id !== actor.id) return json({ error: "اجازه بررسی این مطلب را ندارید." }, 403);
    const plain = String(article.body || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
    const words = plain ? plain.split(" ").length : 0;
    const titleLength = Array.from(article.seo_title || article.title || "").length;
    const descriptionLength = Array.from(article.meta_description || "").length;
    const leadLength = Array.from(article.lead || "").length;
    const headings = (String(article.body || "").match(/<h[2-3]\b|^#{2,3}\s/gim) || []).length;
    const images = String(article.body || "").match(/<img\b[^>]*>/gi) || [];
    const missingAlt = images.filter(tag => !/\balt\s*=\s*["'][^"']+["']/i.test(tag)).length;
    const issues = [];
    let score = 100;
    const add = (code, severity, message, penalty) => { issues.push({ code, severity, message }); score -= penalty; };
    if (titleLength < 30 || titleLength > 70) add("title_length", "warning", "عنوان سئو بهتر است حدود ۳۰ تا ۷۰ نویسه باشد.", 10);
    if (descriptionLength < 120 || descriptionLength > 160) add("meta_description", "warning", "توضیحات متا را به حدود ۱۲۰ تا ۱۶۰ نویسه برسانید.", 15);
    if (leadLength < 80) add("lead_length", "warning", "لید مطلب کوتاه است؛ زمینه و اصل خبر را روشن‌تر بیان کنید.", 10);
    if (words < 250) add("body_length", "warning", "متن کمتر از حداقل ۲۵۰ واژه است و برای انتشار عمومی باید تکمیل شود.", 15);
    if (!headings && words >= 300) add("structure", "warning", "برای متن بلند، میان‌تیترهای معنادار اضافه کنید.", 10);
    if (missingAlt) add("image_alt", "warning", "برای " + missingAlt + " تصویر، متن جایگزین توصیفی ثبت نشده است.", 10);
    if (!article.seo_title) add("seo_title", "info", "عنوان سئو جداگانه تنظیم نشده و عنوان اصلی استفاده می‌شود.", 5);
    if (!article.meta_description) add("meta_missing", "warning", "توضیحات متا ثبت نشده است.", 15);
    score = Math.max(0, score);
    return json({ quality: { score, grade: score >= 85 ? "خوب" : score >= 65 ? "نیازمند بهبود" : "ضعیف", words, title_length: titleLength, description_length: descriptionLength, lead_length: leadLength, headings, images: images.length, missing_alt: missingAlt, issues, note: "این ارزیابی ماشینی راهنماست و جایگزین داوری دبیر، راستی‌آزمایی یا سنجش کیفیت محتوایی نیست." } });
  }
  if (path === "/api/articles/bulk-publish" && method === "POST") {
    if (!hasRole(actor, ["admin", "chief_editor"])) return json({ error: "انتشار گروهی فقط در اختیار مدیر اصلی یا سردبیر کل است." },403);
    const b = await bodyOf(req);
    const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(x => text(x,80)).filter(Boolean))].slice(0,100) : [];
    if (!ids.length) return json({ error: "هیچ مطلبی برای انتشار انتخاب نشده است." },400);
    const results = [];
    for (const id of ids) {
      try {
        const old = await env.DB.prepare("SELECT * FROM articles WHERE id=?").bind(id).first();
        if (!old) { results.push({id,status:"failed",reason:"مطلب پیدا نشد."}); continue; }
        if (old.status === "published") { results.push({id,title:old.title,status:"already_published"}); continue; }
        if (old.status !== "approved") { results.push({id,title:old.title,status:"failed",reason:"مطلب در وضعیت آماده تأیید نهایی نیست."}); continue; }
        const desk = old.desk_id ? await env.DB.prepare("SELECT title FROM desks WHERE id=?").bind(old.desk_id).first() : null;
        const risk = classifyEditorialRisk({title:old.title,lead:old.lead,body:old.body,deskTitle:desk?.title||""});
        if (risk.classification === "blocked") {
          const existing = await env.DB.prepare("SELECT id FROM editorial_review_queue WHERE article_id=? AND classification='blocked' LIMIT 1").bind(id).first();
          if (!existing) await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'blocked','blocked',?)").bind(uid(),id,risk.reason).run();
          results.push({id,title:old.title,status:"blocked",reason:risk.reason}); continue;
        }
        if (risk.classification === "manager_review") {
          let review = await env.DB.prepare("SELECT id,status,decision_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first();
          if (!review) {
            await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),id,risk.reason).run();
            review = {status:"manager_review",decision_by:null};
          } else if (review.classification !== "manager_review") {
            await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',decision_by=NULL,decision_at=NULL,decision_note=NULL,reason=?,updated_at=? WHERE id=?").bind(risk.reason,stamp(),review.id).run();
            review = {...review,status:"manager_review",decision_by:null};
          }
          if (!review.decision_by || !["approved","awaiting_fact_check"].includes(review.status)) {
            results.push({id,title:old.title,status:"manager_review",reason:"برای انتشار، ابتدا تصمیم مدیر در پوشه بازبینی ثبت شود."}); continue;
          }
        }
        if (!old.title?.trim() || !old.slug?.trim() || !old.lead?.trim() || !old.body?.trim()) {
          results.push({id,title:old.title,status:"failed",reason:"عنوان، لید یا متن مطلب کامل نیست."}); continue;
        }
        if (countEditorialWords(old.body) < 250) {
          results.push({id,title:old.title,status:"failed",reason:"متن برای انتشار باید دست‌کم ۲۵۰ واژه داشته باشد."}); continue;
        }
        const readiness = await publicationReadiness(env.DB,id,old);
        if (!readiness.ok) { results.push({id,title:old.title,status:"fact_check_required",reason:readiness.reason}); continue; }
        const version = Number((await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(id).first()).n);
        await env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,?,?)")
          .bind(uid(),id,version,JSON.stringify({title:old.title,slug:old.slug,lead:old.lead,body:old.body,status:old.status,seo_title:old.seo_title,meta_description:old.meta_description,image_url:old.image_url,image_alt:old.image_alt,image_credit:old.image_credit,image_license:old.image_license,image_source_url:old.image_source_url}),actor.id,"ثبت نسخه پیش از انتشار گروهی").run();
        const publishedAt = old.published_at || stamp();
        await env.DB.prepare("UPDATE articles SET status='published',published_at=?,editor_id=?,updated_at=? WHERE id=? AND status='approved'").bind(publishedAt,actor.id,stamp(),id).run();
        await audit(env.DB,actor.id,"article_updated","article",id,{status:"published",bulk:true});
        const publishedArticle = await env.DB.prepare("SELECT a.id,a.desk_id,a.title,a.slug,a.lead,a.image_url,d.title desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.id=?").bind(id).first();
        const telegram = await sendPublishedArticleToTelegram(env,publishedArticle);
        results.push({id,title:old.title,status:"published",published_at:publishedAt,telegram});
      } catch (error) {
        console.error("Bulk article publication failed",id,error);
        results.push({id,status:"failed",reason:"خطای داخلی هنگام انتشار این مطلب؛ برای بررسی گزارش فنی ثبت شد."});
      }
    }
    const summary = results.reduce((out,item)=>{out[item.status]=(out[item.status]||0)+1;return out;},{});
    return json({ok:true,summary,results});
  }

  const telegramBackfillPath = "/api/telegram/published-backfill";
  if (path === telegramBackfillPath && (method === "GET" || method === "POST")) {
    if (!hasRole(actor, ["admin","chief_editor"])) return json({error:"فقط مدیر یا سردبیر ارشد می‌تواند ارسال گروهی خبرهای قبلی را اجرا کند."},403);
    if (!env.TELEGRAM_BOT_TOKEN) return json({error:"توکن ربات تلگرام در تنظیمات محرمانه سرور ثبت نشده است."},409);
    const stats = async () => env.DB.prepare(
      "SELECT " +
      "(SELECT COUNT(*) FROM articles WHERE status='published') AS published_total," +
      "(SELECT COUNT(DISTINCT a.id) FROM articles a JOIN desk_telegram_channels ch ON ch.desk_id=a.desk_id AND ch.is_active=1 WHERE a.status='published') AS eligible_total," +
      "(SELECT COUNT(DISTINCT a.id) FROM articles a WHERE a.status='published' AND EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1) AND EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1 AND NOT EXISTS (SELECT 1 FROM article_telegram_deliveries x WHERE x.article_id=a.id AND x.channel_id=ch.id AND x.status='sent'))) AS pending_total," +
      "(SELECT COUNT(*) FROM article_telegram_deliveries WHERE status='failed') AS failed_deliveries," +
      "(SELECT COUNT(*) FROM articles a WHERE a.status='published' AND NOT EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1)) AS no_destination"
    ).first();
    if (method === "GET") return json({ok:true,stats:await stats()});
    const resetRequested = url.searchParams.get("reset") === "1";
    if (resetRequested) {
      await env.DB.prepare(
        "UPDATE article_telegram_deliveries SET status='pending',telegram_message_id=NULL,sent_at=NULL,error=NULL,updated_at=? " +
        "WHERE article_id IN (SELECT id FROM articles WHERE status='published')"
      ).bind(new Date().toISOString()).run();
    }
    const rows = await env.DB.prepare(
      "SELECT a.id,a.desk_id,a.title,a.slug,a.lead,a.image_url,d.title AS desk_title " +
      "FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 " +
      "WHERE a.status='published' AND EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1) " +
      "AND EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1 AND NOT EXISTS (SELECT 1 FROM article_telegram_deliveries x WHERE x.article_id=a.id AND x.channel_id=ch.id AND x.status='sent')) " +
      "AND NOT EXISTS (SELECT 1 FROM desk_telegram_channels ch JOIN article_telegram_deliveries x ON x.article_id=a.id AND x.channel_id=ch.id WHERE ch.desk_id=a.desk_id AND ch.is_active=1 AND x.status='sending' AND x.updated_at>?) " +
      "ORDER BY COALESCE(a.published_at,a.created_at) ASC LIMIT 5"
    ).bind(new Date(Date.now()-10*60*1000).toISOString()).all();
    let processed=0,sent=0,errors=0;
    for (const article of rows.results||[]) {
      const result=await sendPublishedArticleToTelegram(env,article);
      sent+=Number(result.sent||0);errors+=Number(result.errors||0);
      if(Number(result.sent||0)+Number(result.errors||0)>0)processed++;
    }
    return json({ok:true,processed,sent,errors,stats:await stats()});
  }

  const readinessMatch = path.match(/^\/api\/articles\/([^/]+)\/readiness$/);
  if (readinessMatch && method === "GET") {
    const id=decodeURIComponent(readinessMatch[1]);
    const article=await env.DB.prepare("SELECT a.*,d.title desk_title,q.status editorial_status,q.classification editorial_classification,q.decision_by manager_approved_by FROM articles a LEFT JOIN desks d ON d.id=a.desk_id LEFT JOIN editorial_review_queue q ON q.id=(SELECT q2.id FROM editorial_review_queue q2 WHERE q2.article_id=a.id ORDER BY q2.updated_at DESC LIMIT 1) WHERE a.id=?").bind(id).first();
    if(!article)return json({error:"مطلب پیدا نشد."},404);
    const globalReader=hasRole(actor,["admin","media_manager","chief_editor","desk_editor","seo_editor","fact_checker"]);
    if(!globalReader&&!(actor.departmentDeskIds||[]).includes(article.desk_id)&&article.author_id!==actor.id)return json({error:"اجازه بررسی این مطلب را ندارید."},403);
    const risk=classifyEditorialRisk({title:article.title,lead:article.lead,body:article.body,deskTitle:article.desk_title||""});
    let reason=null;
    if(risk.classification==="blocked")reason=risk.reason||"این محتوا با سیاست تحریریه سازگار نیست و نباید منتشر شود.";
    else if(risk.classification==="manager_review"&&!article.manager_approved_by)reason="این خبر حساس است و پیش از ادامه، تصمیم مدیر یا سردبیر لازم دارد.";
    else if(article.status!=="approved")reason=article.status==="fact_check"?"خبر در مرحله راستی‌آزمایی است؛ ادعاها و مستندات باید بررسی شوند.":article.status==="editing"?"راستی‌آزمایی انجام شده یا در جریان است؛ بازبینی نهایی دبیر دپارتمان لازم است.":article.status==="seo_review"?"کنترل سئو هنوز تکمیل نشده است.":article.status==="draft"?"پیش‌نویس باید تکمیل و وارد گردش راستی‌آزمایی شود.":"خبر هنوز به مرحله آماده انتشار نرسیده است.";
    else if(!article.title?.trim()||!article.slug?.trim()||!article.lead?.trim()||!article.body?.trim())reason="عنوان، نشانی، لید و متن کامل خبر باید تکمیل شوند.";
    else if(countEditorialWords(article.body)<250)reason="متن خبر باید دست‌کم ۲۵۰ واژه داشته باشد.";
    else {const readiness=await publicationReadiness(env.DB,id,article);if(!readiness.ok)reason=readiness.reason;}
    return json({readiness:{ready:!reason,status:article.status,classification:risk.classification,reason:reason||"کنترل‌های انتشار کامل است؛ دستور انتشار باید توسط نقش مجاز صادر شود.",next_action:reason?"رفع مانع اعلام‌شده و تکمیل مرحله مربوط":"صدور دستور انتشار توسط مدیر، سردبیر یا دبیر مجاز"}});
  }

  const articleDetailMatch = path.match(/^\/api\/articles\/([^/]+)$/);
  if (articleDetailMatch && method === "GET") {
    const id=decodeURIComponent(articleDetailMatch[1]);
    const article=await env.DB.prepare("SELECT a.*,d.title desk_title,u.display_name author_name,q.status editorial_status,q.classification editorial_classification,q.reason editorial_reason,q.decision_by manager_approved_by,q.decision_note manager_decision_note,(SELECT COUNT(*) FROM editorial_review_comments ec WHERE ec.queue_id=q.id) editorial_comment_count FROM articles a LEFT JOIN desks d ON d.id=a.desk_id LEFT JOIN users u ON u.id=a.author_id LEFT JOIN editorial_review_queue q ON q.id=(SELECT q2.id FROM editorial_review_queue q2 WHERE q2.article_id=a.id ORDER BY q2.updated_at DESC LIMIT 1) WHERE a.id=?").bind(id).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    const globalReader=hasRole(actor,["admin","media_manager","chief_editor","desk_editor","seo_editor","fact_checker"]);
    const inDepartment=(actor.departmentDeskIds||[]).includes(article.desk_id);
    if (!globalReader && !inDepartment && article.author_id!==actor.id) return json({error:"اجازه مشاهده این مطلب را ندارید."},403);
    return json({article});
  }
  const artm = path.match(/^\/api\/articles\/([^/]+)$/);
  if (artm && method === "GET") {
    const id=decodeURIComponent(artm[1]);
    const article=await env.DB.prepare("SELECT a.id,a.title,a.slug,a.lead,a.body,a.status,a.seo_title,a.meta_description,a.image_url,a.image_alt,a.image_credit,a.image_license,a.image_source_url,a.desk_id,a.author_id,a.editor_id,a.published_at,a.created_at,a.updated_at,d.title desk_title,u.display_name author_name,q.status editorial_status,q.reason editorial_reason,q.decision_note manager_decision_note,(SELECT COUNT(*) FROM editorial_review_comments ec WHERE ec.queue_id=q.id) editorial_comment_count FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 LEFT JOIN users u ON u.id=a.author_id LEFT JOIN editorial_review_queue q ON q.id=(SELECT q2.id FROM editorial_review_queue q2 WHERE q2.article_id=a.id ORDER BY q2.updated_at DESC LIMIT 1) WHERE a.id=?").bind(id).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    const globalArticleEditor=hasRole(actor,["admin","media_manager","chief_editor","desk_editor","seo_editor","fact_checker"]);
    const departmentDeskIds=actor.departmentDeskIds||[];
    if (!globalArticleEditor && !departmentDeskIds.includes(article.desk_id) && article.author_id!==actor.id) return json({error:"اجازه مشاهده این مطلب را ندارید."},403);
    return json({article});
  }
  if (artm && method === "DELETE") {
    const id=decodeURIComponent(artm[1]);
    if (!hasRole(actor,["chief_editor"])) return json({error:"حذف دائمی خبر فقط در اختیار سردبیر است."},403);
    const article=await env.DB.prepare("SELECT id,title,slug,status FROM articles WHERE id=?").bind(id).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    await audit(env.DB,actor.id,"article_deleted","article",id,{title:article.title,slug:article.slug,status:article.status});
    await env.DB.prepare("DELETE FROM articles WHERE id=?").bind(id).run();
    return json({ok:true,deleted:true,id});
  }
  if (artm && method === "PATCH") {
    const id=decodeURIComponent(artm[1]);
    const old=await env.DB.prepare("SELECT * FROM articles WHERE id=?").bind(id).first();
    if (!old) return json({error:"مطلب پیدا نشد."},404);
    const globalEditor=hasRole(actor,["admin","media_manager","chief_editor","desk_editor"]);
    const departmentDeskIds=actor.departmentDeskIds||[];
    const departmentEditor=!globalEditor && departmentDeskIds.includes(old.desk_id);
    const editor=globalEditor||departmentEditor;
    const seo=hasRole(actor,["admin","media_manager","chief_editor","seo_editor"]);
    if (!editor && (old.author_id!==actor.id || ["published","corrected","archived"].includes(old.status))) return json({error:"اجازه ویرایش این مطلب را ندارید."},403);
    if (!globalEditor && departmentDeskIds.length && !departmentEditor) return json({error:"این مطلب به دپارتمان شما تعلق ندارد."},403);
    const b=await bodyOf(req), title=b.title===undefined?old.title:text(b.title,240), slug=b.slug===undefined?old.slug:text(b.slug,180).toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-").replace(/^-|-$/g,""), lead=b.lead===undefined?old.lead:text(b.lead,1200), body=b.body===undefined?old.body:text(b.body,50000), deskId=b.desk_id===undefined?old.desk_id:(text(b.desk_id,80)||null);
    const seoTitle=b.seo_title===undefined?old.seo_title:(seo?text(b.seo_title,240):old.seo_title), meta=b.meta_description===undefined?old.meta_description:(seo?text(b.meta_description,320):old.meta_description);
    const imageUrl=b.image_url===undefined?old.image_url:(text(b.image_url,2000)||null), imageAlt=b.image_alt===undefined?old.image_alt:(text(b.image_alt,300)||null), imageCredit=b.image_credit===undefined?old.image_credit:text(b.image_credit,300), imageLicense=b.image_license===undefined?old.image_license:(text(b.image_license,300)||null), imageSource=b.image_source_url===undefined?old.image_source_url:(text(b.image_source_url,2000)||null);
    if(imageUrl && !/^https:\/\//i.test(imageUrl)) return json({error:"نشانی تصویر باید HTTPS باشد."},400);
    const status=b.status===undefined?old.status:text(b.status,30);
    const statuses=["draft","fact_check","editing","seo_review","approved","published","corrected","archived"];
    if (!title || !slug || !statuses.includes(status)) return json({error:"عنوان، نشانی یا وضعیت مطلب معتبر نیست."},400);
    if (departmentEditor && (!deskId || !departmentDeskIds.includes(deskId))) return json({error:"مطلب باید در بخش اختصاصی دپارتمان باقی بماند."},403);
    if (departmentEditor && !["draft","fact_check","editing","approved","published"].includes(status)) return json({error:"این مرحله برای دپارتمان مجاز نیست."},403);
    if (b.status!==undefined && status!==old.status && !editor && !(status==="fact_check" && hasRole(actor,["fact_checker"])) && !(status==="seo_review" && hasRole(actor,["seo_editor"]))) return json({error:"اجازه تغییر مرحله مطلب را ندارید."},403);
    const riskDesk = deskId ? await env.DB.prepare("SELECT title FROM desks WHERE id=?").bind(deskId).first() : null;
    const currentRisk = classifyEditorialRisk({ title, lead, body, deskTitle: riskDesk?.title || "" });
    const editorialQueue = await env.DB.prepare("SELECT id,classification,status,decision_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first();
    const editorialTextChanged = title!==old.title || lead!==old.lead || body!==old.body;
    if (status==="published" && currentRisk.classification==="manager_review" && editorialTextChanged) {
      return json({error:"متن خبر حساس تغییر کرده است؛ ابتدا تغییرات را ذخیره کنید تا تصمیم مدیر یا سردبیر برای نسخه جدید ثبت شود."},409);
    }
    if (status==="approved" && departmentEditor && currentRisk.classification === "manager_review" && !editorialQueue?.decision_by) {
      return json({error:"دبیر دپارتمان اختیار تأیید یا انتشار خبرهای امنیتی و حساس را ندارد؛ تصمیم مدیر یا سردبیر الزامی است."},403);
    }
    if (status==="published" && !hasRole(actor,["admin","chief_editor"]) && !departmentEditor) return json({error:"دبیر فقط در دپارتمان منصوب‌شده خود و برای خبرهای عادی مجاز به دستور انتشار است."},403);
    if (title!==old.title || lead!==old.lead || body!==old.body) {
      await env.DB.prepare("UPDATE article_claims SET status='unverified',assessment=NULL,checked_by=NULL,checked_at=NULL,updated_at=? WHERE article_id=?").bind(stamp(),id).run();
    }
    if (status==="published") {
      const deskForRisk = deskId ? await env.DB.prepare("SELECT title FROM desks WHERE id=?").bind(deskId).first() : null;
      const risk = classifyEditorialRisk({ title, lead, body, deskTitle: deskForRisk?.title || "" });
      if (risk.classification === "manager_review") {
        let review = await env.DB.prepare("SELECT id,classification,status,decision_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first();
        if (!review) {
          const queueId=uid();
          await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(queueId,id,risk.reason).run();
          review={id:queueId,classification:"manager_review",status:"manager_review",decision_by:null};
        } else if (review.classification!=="manager_review") {
          await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',decision_by=NULL,decision_at=NULL,decision_note=NULL,reason=?,updated_at=? WHERE id=?").bind(risk.reason,stamp(),review.id).run();
          review={...review,classification:"manager_review",status:"manager_review",decision_by:null};
        }
        if (!review.decision_by || !["approved","awaiting_fact_check"].includes(review.status)) {
          return json({error:"این موضوع حساس به صف تصمیم مدیر یا سردبیر منتقل شد؛ پیش از انتشار باید تصمیم آن‌ها ثبت شود."},409);
        }
      }
    }
    const directWorkflowPublish=old.status==="editing"&&(hasRole(actor,["admin","chief_editor"])||departmentEditor)&&(currentRisk.classification==="standard"||(currentRisk.classification==="manager_review"&&hasRole(actor,["admin","chief_editor"])&&editorialQueue?.decision_by&&["approved","awaiting_fact_check"].includes(editorialQueue.status)));
    if (status==="published" && old.status!=="published" && old.status!=="approved" && !directWorkflowPublish) return json({error:"این خبر هنوز از مراحل الزامی تحریریه عبور نکرده یا مجوز انتشار مستقیم ندارد."},409);
    if (status==="published" && (!body.trim() || !lead.trim())) return json({error:"برای انتشار، متن و لید مطلب باید تکمیل باشد."},400);
    const autoDraftBanner = "[پیش‌نویس تولیدشده خودکار؛ تا تکمیل راستی‌آزمایی و کنترل‌های انتشار عمومی نیست.]";
    const publicationBody = status==="published" && body.startsWith(autoDraftBanner) ? body.slice(autoDraftBanner.length).replace(/^\s+/, "") : body;
    if (status==="published" && countEditorialWords(publicationBody) < 250) return json({error:"متن برای انتشار باید دست‌کم ۲۵۰ واژه داشته باشد."},409);
    if (status==="published") {
      const readiness = await publicationReadiness(env.DB,id,{...old,body:publicationBody,image_url:imageUrl,image_source_url:imageSource,image_license:imageLicense});
      if (!readiness.ok) return json({error:readiness.reason,code:"PUBLICATION_FACT_CHECK_REQUIRED"},409);
    }
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world')").bind(deskId).first())) return json({error:"مطلب باید به یکی از شش دپارتمان خبری فصل سوم متصل باشد."},400);
    const publishedAt=status==="published"?(old.published_at || stamp()):old.published_at;
    await env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,?,?)").bind(uid(),id,Number((await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(id).first()).n),JSON.stringify({title:old.title,slug:old.slug,lead:old.lead,body:old.body,status:old.status,seo_title:old.seo_title,meta_description:old.meta_description,image_url:old.image_url,image_alt:old.image_alt,image_credit:old.image_credit,image_license:old.image_license,image_source_url:old.image_source_url}),actor.id,text(b.change_note,300) || "ثبت نسخه پیش از ویرایش").run();
    await env.DB.prepare("UPDATE articles SET title=?,slug=?,lead=?,body=?,desk_id=?,seo_title=?,meta_description=?,image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,status=?,published_at=?,editor_id=?,updated_at=? WHERE id=?").bind(title,slug,lead || null,publicationBody,deskId,seoTitle || null,meta || null,imageUrl,imageAlt||null,imageCredit||null,imageLicense||null,imageSource,status,publishedAt,editor?actor.id:old.editor_id,stamp(),id).run();
    if(status==="published"){
      const finalSteps=["ثبت خبر","تدوین","راستی‌آزمایی","کنترل تحریریه","تصمیم مدیر","آماده انتشار","منتشرشده"].map((label,index)=>({key:String(index+1),label,status:"completed"}));
      await env.DB.prepare("UPDATE publication_workflows SET status='completed',current_step='منتشرشده',progress=100,steps_json=?,updated_at=? WHERE article_id=?")
        .bind(JSON.stringify(finalSteps),stamp(),id).run();
    }
    if (editorialTextChanged && editorialQueue) {
      if (currentRisk.classification === "manager_review") {
        await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',decision_by=NULL,decision_at=NULL,decision_note=NULL,reason=?,updated_at=? WHERE id=?")
          .bind(currentRisk.reason,stamp(),editorialQueue.id).run();
      } else if (editorialQueue.classification === "manager_review") {
        await env.DB.prepare("UPDATE editorial_review_queue SET classification='standard',status='awaiting_fact_check',decision_by=NULL,decision_at=NULL,decision_note=NULL,reason=?,updated_at=? WHERE id=?")
          .bind(currentRisk.reason,stamp(),editorialQueue.id).run();
      }
    }
    await audit(env.DB,actor.id,"article_updated","article",id,{status});
    if(status==="published"&&old.story_idea_id){
      await env.DB.prepare("UPDATE story_ideas SET status='published',updated_at=? WHERE id=?").bind(stamp(),old.story_idea_id).run();
    }
    let telegram = null;
    if (status === "published") {
      const publishedArticle = await env.DB.prepare("SELECT a.id,a.desk_id,a.title,a.slug,a.lead,a.image_url,d.title desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.id=?").bind(id).first();
      telegram = await sendPublishedArticleToTelegram(env, publishedArticle);
    }
    return json({ok:true,status,published_at:publishedAt,telegram});
  }
  const asrc = path.match(/^\/api\/articles\/([^/]+)\/sources$/);
  if (asrc && (method === "GET" || method === "POST")) {
    if (!hasRole(actor,["admin","media_manager","chief_editor","desk_editor","reporter","researcher","fact_checker"]) && !(actor.departmentDeskIds||[]).length) return json({error:"اجازه پیوند منبع ندارید."},403);
    const articleId=decodeURIComponent(asrc[1]), b=await bodyOf(req), sourceId=text(b.source_id,80), note=text(b.note,1000);
    const linkedArticle = await env.DB.prepare("SELECT id,author_id,status,desk_id FROM articles WHERE id=?").bind(articleId).first();
    if (!linkedArticle) return json({error:"مطلب پیدا نشد."},404);
    const sourceEditor=hasRole(actor,["admin","media_manager","chief_editor","desk_editor","fact_checker"]);
    const sourceDepartmentAccess=(actor.departmentDeskIds||[]).includes(linkedArticle.desk_id);
    if (!sourceEditor && !sourceDepartmentAccess && linkedArticle.author_id!==actor.id) return json({error:"اجازه دسترسی به منابع این مطلب را ندارید."},403);
    if (method === "GET") {
      const rows=await env.DB.prepare("SELECT s.id,s.title,s.source_type,s.url,s.reliability_note,asr.note FROM article_sources asr JOIN sources s ON s.id=asr.source_id WHERE asr.article_id=? ORDER BY s.title").bind(articleId).all();
      return json({sources:rows.results||[]});
    }
    if (!hasRole(actor,["admin","media_manager","chief_editor","desk_editor","reporter","researcher","fact_checker"]) && !sourceDepartmentAccess && linkedArticle.author_id!==actor.id) return json({error:"اجازه پیوند منبع به این مطلب را ندارید."},403);
    if (["published","corrected","archived"].includes(linkedArticle.status) && !hasRole(actor,["admin","media_manager","chief_editor","desk_editor"])) return json({error:"برای مطلب نهایی‌شده اجازه تغییر منبع ندارید."},403);
    if (!(await env.DB.prepare("SELECT id FROM sources WHERE id=?").bind(sourceId).first())) return json({error:"منبع پیدا نشد."},404);
    await env.DB.prepare("INSERT OR REPLACE INTO article_sources (article_id,source_id,note) VALUES (?,?,?)").bind(articleId,sourceId,note || null).run();
    await env.DB.prepare("UPDATE publication_workflows SET status='in_progress',current_step='راستی‌آزمایی ادعاها',progress=55,updated_at=? WHERE article_id=? AND mode='manual'").bind(stamp(),articleId).run();
    await env.DB.prepare("UPDATE article_claims SET status='unverified',assessment=NULL,checked_by=NULL,checked_at=NULL,updated_at=? WHERE article_id=?").bind(stamp(),articleId).run();
    await audit(env.DB,actor.id,"article_source_linked","article",articleId,{source_id:sourceId});
    return json({ok:true});
  }
  const claimsForArticle = path.match(/^\/api\/articles\/([^/]+)\/claims$/);
  if (claimsForArticle && (method === "GET" || method === "POST")) {
    const articleId = decodeURIComponent(claimsForArticle[1]);
    const article = await env.DB.prepare("SELECT id,author_id,desk_id FROM articles WHERE id=?").bind(articleId).first();
    if (!article) return json({ error: "مطلب پیدا نشد." }, 404);
    const editor = hasRole(actor, ["admin","media_manager","chief_editor","desk_editor","fact_checker"]) || (actor.departmentDeskIds||[]).includes(article.desk_id);
    if (!editor && article.author_id !== actor.id) return json({ error: "اجازه دسترسی به راستی‌آزمایی این مطلب را ندارید." }, 403);
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT c.*,u.display_name creator_name,v.display_name checker_name FROM article_claims c LEFT JOIN users u ON u.id=c.created_by LEFT JOIN users v ON v.id=c.checked_by WHERE c.article_id=? ORDER BY c.created_at DESC LIMIT 100").bind(articleId).all();
      return json({ claims: rows.results || [] });
    }
    const b = await bodyOf(req), claim = text(b.claim_text, 2000);
    if (!claim || claim.length < 12) return json({ error: "متن ادعا باید دست‌کم ۱۲ نویسه داشته باشد." }, 400);
    const claimId = uid();
    await env.DB.prepare("INSERT INTO article_claims (id,article_id,claim_text,created_by) VALUES (?,?,?,?)").bind(claimId,articleId,claim,actor.id).run();
    await env.DB.prepare("UPDATE publication_workflows SET status='in_progress',current_step='ثبت و بررسی ادعاها',progress=65,updated_at=? WHERE article_id=? AND mode='manual'").bind(stamp(),articleId).run();
    await audit(env.DB,actor.id,"claim_created","article_claim",claimId,{article_id:articleId});
    return json({ ok:true, claim:{id:claimId,article_id:articleId,claim_text:claim,status:"unverified"} },201);
  }
  const claimMatch = path.match(/^\/api\/claims\/([^/]+)$/);
  if (claimMatch && (method === "GET" || method === "PATCH")) {
    const claimId = decodeURIComponent(claimMatch[1]);
    const claim = await env.DB.prepare("SELECT c.*,a.author_id,a.desk_id FROM article_claims c JOIN articles a ON a.id=c.article_id WHERE c.id=?").bind(claimId).first();
    if (!claim) return json({ error: "ادعا پیدا نشد." }, 404);
    const editor = hasRole(actor, ["admin","media_manager","chief_editor","desk_editor","fact_checker"]) || (actor.departmentDeskIds||[]).includes(claim.desk_id);
    if (!editor && claim.author_id !== actor.id) return json({ error: "اجازه دسترسی به این ادعا را ندارید." }, 403);
    if (method === "GET") {
      const evidence = await env.DB.prepare("SELECT e.*,s.title source_title,u.display_name creator_name FROM claim_evidence e LEFT JOIN sources s ON s.id=e.source_id LEFT JOIN users u ON u.id=e.created_by WHERE e.claim_id=? ORDER BY e.created_at DESC LIMIT 50").bind(claimId).all();
      return json({ claim, evidence: evidence.results || [] });
    }
    if (!hasRole(actor, ["admin","media_manager","chief_editor","desk_editor","fact_checker"]) && !(actor.departmentDeskIds||[]).includes(claim.desk_id)) return json({ error: "ثبت نتیجه راستی‌آزمایی فقط در اختیار راستی‌آزما یا دبیر دپارتمان است." }, 403);
    const b = await bodyOf(req), status = text(b.status, 20), assessment = text(b.assessment, 3000);
    if (!["unverified","verified","false","misleading","unverifiable"].includes(status)) return json({ error: "نتیجه راستی‌آزمایی معتبر نیست." }, 400);
    const checkedAt = status === "unverified" ? null : stamp();
    await env.DB.prepare("UPDATE article_claims SET status=?,assessment=?,checked_by=?,checked_at=?,updated_at=? WHERE id=?").bind(status,assessment || null,status === "unverified" ? null : actor.id,checkedAt,stamp(),claimId).run();
    await audit(env.DB,actor.id,"claim_assessed","article_claim",claimId,{status});
    const pendingClaims=await env.DB.prepare("SELECT COUNT(*) AS count FROM article_claims WHERE article_id=? AND status<>'verified'").bind(claim.article_id).first();
    if(Number(pendingClaims?.count||0)===0){
      const manualSteps=["ثبت سوژه","تکمیل اطلاعات","بررسی منابع","راستی‌آزمایی","بررسی تصویر","تدوین و بازبینی","تأیید و انتشار"].map((label,index)=>({key:String(index+1),label,status:index<6?"completed": "waiting_user"}));
      await env.DB.prepare("UPDATE publication_workflows SET status='waiting_user',current_step='بازبینی نهایی کاربر',progress=85,steps_json=?,updated_at=? WHERE article_id=? AND mode='manual'").bind(JSON.stringify(manualSteps),stamp(),claim.article_id).run();
    }
    return json({ok:true,status,checked_at:checkedAt});
  }
  const evidenceMatch = path.match(/^\/api\/claims\/([^/]+)\/evidence$/);
  if (evidenceMatch && (method === "GET" || method === "POST")) {
    const claimId = decodeURIComponent(evidenceMatch[1]);
    const claim = await env.DB.prepare("SELECT c.id,a.author_id,a.desk_id FROM article_claims c JOIN articles a ON a.id=c.article_id WHERE c.id=?").bind(claimId).first();
    if (!claim) return json({ error: "ادعا پیدا نشد." }, 404);
    const editor = hasRole(actor, ["admin","media_manager","chief_editor","desk_editor","fact_checker"]) || (actor.departmentDeskIds||[]).includes(claim.desk_id);
    if (!editor && claim.author_id !== actor.id) return json({ error: "اجازه دسترسی به مستندات این ادعا را ندارید." }, 403);
    if (method === "GET") {
      const rows = await env.DB.prepare("SELECT e.*,s.title source_title,u.display_name creator_name FROM claim_evidence e LEFT JOIN sources s ON s.id=e.source_id LEFT JOIN users u ON u.id=e.created_by WHERE e.claim_id=? ORDER BY e.created_at DESC LIMIT 50").bind(claimId).all();
      return json({ evidence: rows.results || [] });
    }
    const b = await bodyOf(req), title = text(b.evidence_title, 240), urlValue = text(b.evidence_url, 1500), excerpt = text(b.excerpt, 3000), relation = text(b.relation, 20), sourceId = text(b.source_id, 80);
    if (!title || !["supports","contradicts","context"].includes(relation) || (urlValue && !/^https?:\/\//i.test(urlValue))) return json({ error: "عنوان، نوع ارتباط و نشانی معتبر مستند لازم است." }, 400);
    if (sourceId && !await env.DB.prepare("SELECT id FROM sources WHERE id=?").bind(sourceId).first()) return json({ error: "منبع ثبت‌شده پیدا نشد." }, 400);
    const evidenceId = uid();
    await env.DB.prepare("INSERT INTO claim_evidence (id,claim_id,source_id,evidence_title,evidence_url,excerpt,relation,created_by) VALUES (?,?,?,?,?,?,?,?)").bind(evidenceId,claimId,sourceId || null,title,urlValue || null,excerpt || null,relation,actor.id).run();
    await env.DB.prepare("UPDATE article_claims SET status='unverified',assessment=NULL,checked_by=NULL,checked_at=NULL,updated_at=? WHERE id=?").bind(stamp(),claimId).run();
    await audit(env.DB,actor.id,"claim_evidence_added","claim_evidence",evidenceId,{claim_id:claimId,relation});
    return json({ok:true,id:evidenceId},201);
  }
  return json({ error: "مسیر موردنظر پیدا نشد." }, 404);
}


// Publish only explicitly scheduled automatic workflows after every existing
// editorial gate has passed. This is deliberately separate from draft creation.
export async function runScheduledArticlePublication(env) {
  if (!env.DB) return { checked: 0, published: 0, held: 0, errors: 0 };
  const due = await env.DB.prepare(
    "SELECT w.id workflow_id,w.article_id,a.story_idea_id AS story_idea_id,w.input_json,a.id,a.title,a.slug,a.lead,a.body,a.status,a.desk_id,a.image_url,a.image_source_url,a.image_license,d.title desk_title " +
    "FROM publication_workflows w JOIN articles a ON a.id=w.article_id LEFT JOIN desks d ON d.id=a.desk_id " +
    "WHERE w.mode IN ('automatic','manual') AND w.status='waiting_user' AND a.published_at IS NULL " +
    "AND json_extract(w.input_json,'$.publish_mode') IN ('immediate','scheduled') " +
    "AND (json_extract(w.input_json,'$.publish_mode')='immediate' OR " +
    "(json_extract(w.input_json,'$.publish_mode')='scheduled' AND json_extract(w.input_json,'$.scheduled_publish_at') IS NOT NULL AND julianday(json_extract(w.input_json,'$.scheduled_publish_at'))<=julianday('now'))) " +
    "ORDER BY COALESCE(json_extract(w.input_json,'$.scheduled_publish_at'),w.updated_at) ASC LIMIT 10"
  ).all();
  let published = 0, held = 0, errors = 0;
  for (const row of due.results || []) {
    try {
      if (!["editing","approved"].includes(row.status)) {
        await env.DB.prepare("UPDATE publication_workflows SET status='blocked',input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=? AND status='waiting_user'")
          .bind("وضعیت پرونده برای انتشار خودکار مجاز نیست: " + row.status, stamp(), row.workflow_id).run();
        held++;
        continue;
      }
      const risk = classifyEditorialRisk({ title: row.title, lead: row.lead, body: row.body, deskTitle: row.desk_title || "" });
      if (risk.classification === "blocked") {
        await env.DB.prepare("UPDATE publication_workflows SET status='blocked',current_step='مسدود بر اساس سیاست تحریریه',input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=?")
          .bind(risk.reason || "این موضوع طبق سیاست تحریریه قابل انتشار نیست.", stamp(), row.workflow_id).run();
        held++;
        continue;
      }
      if (risk.classification === "manager_review") {
        let review = await env.DB.prepare("SELECT id,status,decision_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(row.id).first();
        if (!review) {
          const reviewId = uid();
          await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)")
            .bind(reviewId, row.id, risk.reason || "تأیید مدیر یا سردبیر الزامی است.").run();
          review = { id: reviewId, status: "manager_review", decision_by: null };
        }
        if (!review.decision_by || !["approved","awaiting_fact_check"].includes(review.status)) {
          await env.DB.prepare("UPDATE publication_workflows SET status='waiting_manager',current_step='در انتظار تأیید مدیر یا سردبیر',input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=?")
            .bind("انتشار تا ثبت تصمیم مدیر یا سردبیر متوقف است.", stamp(), row.workflow_id).run();
          held++;
          continue;
        }
      }
      if (!row.title?.trim() || !row.lead?.trim() || !row.body?.trim() || countEditorialWords(row.body) < 250) {
        await env.DB.prepare("UPDATE publication_workflows SET status='blocked',input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=?")
          .bind("عنوان، لید و متن کامل حداقل ۲۵۰ واژه‌ای برای انتشار لازم است.", stamp(), row.workflow_id).run();
        held++;
        continue;
      }
      const readiness = await publicationReadiness(env.DB, row.id, row);
      if (!readiness.ok) {
        await env.DB.prepare("UPDATE publication_workflows SET status='blocked',input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=?")
          .bind(readiness.reason, stamp(), row.workflow_id).run();
        held++;
        continue;
      }
      const publishedAt = stamp();
      const changed = await env.DB.prepare(
        "UPDATE articles SET status='published',published_at=?,updated_at=? WHERE id=? AND status IN ('editing','approved') AND published_at IS NULL"
      ).bind(publishedAt, publishedAt, row.id).run();
      if (!Number(changed.meta?.changes || 0)) continue;
      await env.DB.prepare(
        "UPDATE publication_workflows SET status='completed',current_step='منتشرشده',progress=100," +
        "steps_json=json_set(COALESCE(steps_json,'[]'),'$[6].status','completed')," +
        "input_json=json_set(COALESCE(input_json,'{}'),'$.published_at',?,'$.last_publish_error',''),updated_at=? WHERE id=?"
      ).bind(publishedAt, publishedAt, row.workflow_id).run();
      if (row.story_idea_id) {
        await env.DB.prepare("UPDATE story_ideas SET status='published',updated_at=? WHERE id=?").bind(publishedAt, row.story_idea_id).run();
      }
      await env.DB.prepare("INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,'article_auto_published','article',?,?)")
        .bind(uid(), row.id, JSON.stringify({ workflow_id: row.workflow_id, published_at: publishedAt, scheduled: true })).run();
      try { await sendPublishedArticleToTelegram(env, { id: row.id, desk_id: row.desk_id, title: row.title, slug: row.slug, lead: row.lead, image_url: row.image_url, desk_title: row.desk_title }); }
      catch (telegramError) { console.error("Published article Telegram delivery failed", row.id, String(telegramError?.message || telegramError).slice(0, 240)); }
      published++;
    } catch (error) {
      errors++;
      const reason = String(error?.message || error).slice(0, 500);
      console.error("Scheduled article publication failed", row.id, reason);
      await env.DB.prepare("UPDATE publication_workflows SET input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=?")
        .bind(reason, stamp(), row.workflow_id).run().catch(() => {});
    }
  }
  return { checked: (due.results || []).length, published, held, errors };
}

export default {
  async fetch(request, env) {
    const ch = cors(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });
    if (new URL(request.url).pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "fasl3", message: "هسته سامانه فصل سوم فعال است." }, 200, ch);
    }
    try {
      const response = await api(request, env), headers = new Headers(response.headers);
      for (const [k,v] of Object.entries(ch)) headers.set(k,v);
      return new Response(response.body, { status: response.status, headers });
    } catch (e) {
      console.error("API error", e);
      const msg = String(e && e.message || "");
      const error = msg.includes("UNIQUE constraint failed") ? "این ایمیل یا کد قبلاً ثبت شده است." :
        msg.includes("FOREIGN KEY constraint failed") ? "ارتباط داده‌های ارسالی معتبر نیست." : "خطای داخلی سامانه.";
      return json({ error }, 500, ch);
    }
  }
};
