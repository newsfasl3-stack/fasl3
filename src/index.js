import { panelActionForRequest, panelPermissionGranted } from "./panel-permissions.js";
import { classifyEditorialRisk, countEditorialWords, countPublicationWords, trustedSourceAssessment, editorialApprovalEligibility, hasContradictedClaim, isSeniorManager, SENIOR_APPROVAL_REASON, normalizeProductionFormat, stripInternalDraftNotice, articleMinimumWords, isInformationalArticle, isMultimediaArticle, isEditorOrAdminApprover, editorOrAdminApprovalSlot, hasRecordedEditorOrAdminApproval, FORMER_BANNED_APPROVAL_REASON, DUAL_APPROVAL_SLOTS } from "./editorial-policy.js";
import { bytesToArrayBuffer, mediaStorageKey, articleImageInsertStatements, articleImageDeleteStatements } from "./images.js";
import { VIDEO_MAX_BYTES, VIDEO_TYPES, VIDEO_UPLOAD_CHUNK_BYTES, VIDEO_UPLOAD_PARALLEL, VIDEO_CHUNK_BYTES, detectVideoMime, videoStorageKey, videoUploadPlan, videoChunkStorageRange, articleVideoInsertStatements, articleVideoDeleteStatements } from "./video-upload.js";
import { normalizeVideoImportUrl, videoImportProgress, processPendingVideoImports } from "./video-import.js";
import { parseVideoEmbedUrl } from "./video-embed.js";
import { sendPublishedArticleToTelegram, sendPendingPublishedArticlesToTelegram, deleteArticleFromTelegram } from "./telegram-publication.js";
import { evaluateArticleWorkflowState, evaluateAutomaticPublication } from "./workflow-core.js";
import { startRadarSubjectSelection, beginRadarSubjectDrafting } from "./subject-selection.js";
import { closeAwaitingApprovalItem } from "./workflow-watchdog.js";
import { acceptInvitation, createInvitation, listInvitations, markInviteEmailResult, previewInvitation, resendInvitation, revokeInvitation } from "./invitations.js";
import { emailConfigured, inviteEmailSendingEnabled, sendInviteEmail } from "./email.js";
import { listAiCapAlerts, listAiProviderStatus } from "./ai-alerts.js";
import { listSelectedProcess, selectedProcessTotals } from "./selected-process.js";
import { publishReadyAssessment } from "./publish-ready.js";
import { applyRoleView, requestedActiveRole, DEPT_ROLE_DESK, EDITORIAL_MANAGER_ROLES, canReadEditorial, canUseWorkflows, canSelectSubject, isEditorialManager, isDepartmentEditor, isEditorialContributor, isInspector, isPersonalFinancePath, assignmentScopeOf, assignmentRecipientRoles, isAssignmentRecipient } from "./role-view.js";
import { syncSourceBank, sourceDomain, homepageUrl, sourceCategory, SOURCE_CATEGORIES, SOURCE_CATEGORY_KEYS } from "./source-bank.js";
import { ensureMeaningfulSlug } from "./slug.js";
import { financeFetch, financeWebhookFetch, recordFinancePublishEvent } from "./finance.js";
import { memberFetch } from "./member-panel.js";
import { MAIN_ROLE_CODES, MAIN_ROLE_SET, sortMainRoles } from "./main-roles.js";
import { ticketsFetch } from "./tickets.js";
import { normalizeBodyHtml } from "./paragraphs.js";
import { timingSafeEqualStr } from "./security.js";
import { sessionTokenOf, sessionCookieHeader, clearSessionCookieHeader } from "./session.js";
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
// سقف سخت Cloudflare Workers برای PBKDF2 صد هزار دور است؛ بیشتر از آن در
// Production با NotSupportedError رد می‌شود، هرچند در Node محلی کار کند.
const PBKDF2_ITERATIONS = 100000;
async function passwordHash(password, onStage = () => {}) {
  onStage("hash_password_random_salt");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  onStage("hash_password_import_key");
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  onStage("hash_password_derive_bits");
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, key, 256);
  onStage("hash_password_encode");
  return "pbkdf2$" + PBKDF2_ITERATIONS + "$" + b64(salt) + "$" + b64(new Uint8Array(bits));
}
async function passwordMatches(password, stored) {
  if (!stored) return false;
  const parts = stored.split("$");
  const rounds = Number(parts[1]);
  if (parts[0] !== "pbkdf2" || !Number.isInteger(rounds) || rounds < 10000 || rounds > PBKDF2_ITERATIONS) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: unb64(parts[2]), iterations: rounds, hash: "SHA-256" }, key, 256);
  const a = new Uint8Array(bits), b = unb64(parts[3]);
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
const text = (v, max = 500) => typeof v === "string" ? v.trim().slice(0, max) : "";
// نشانی عکس خود سایت ممکن است نسبی ذخیره شده باشد (مثل جلدهای تولیدشده
// ‎/cover-….jpg‎ یا ‎/media/…‎). چنین نشانی‌ای معتبر و امن است و نباید
// ذخیره ویرایش خبر را با خطای «نشانی تصویر باید HTTPS باشد» متوقف کند؛
// به نشانی کامل دامنه اصلی تبدیل می‌شود. نشانی خارجی فقط HTTPS پذیرفته است.
const normalizeImageUrl = (value) => {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) return null;
  if (/^https:\/\//i.test(v)) return v;
  if (/^\/(?!\/)/.test(v)) return "https://faslesevom.ir" + v;
  const own = /^http:\/\/(?:www\.)?faslesevom\.ir(\/.*)?$/i.exec(v);
  if (own) return "https://faslesevom.ir" + (own[1] || "/");
  return v;
};
// جستجوی خبر در پنل: نویسه‌های عربی/فارسی و رقم‌های فارسی، عربی و لاتین
// یکسان‌سازی می‌شوند تا «وكالت» و «وکالت» و «۱۴۰۵» و «1405» یک نتیجه بدهند.
const SEARCH_CHAR_MAP = [["ي","ی"],["ى","ی"],["ك","ک"],["ة","ه"],["ؤ","و"],["إ","ا"],["أ","ا"],["آ","ا"],["‌"," "],
  ["۰","0"],["۱","1"],["۲","2"],["۳","3"],["۴","4"],["۵","5"],["۶","6"],["۷","7"],["۸","8"],["۹","9"],
  ["٠","0"],["١","1"],["٢","2"],["٣","3"],["٤","4"],["٥","5"],["٦","6"],["٧","7"],["٨","8"],["٩","9"]];
const normalizeSearchText = (value) => SEARCH_CHAR_MAP.reduce((acc,[from,to])=>acc.split(from).join(to), String(value||"")).toLowerCase().replace(/\s+/g," ").trim();
const sqlNormalized = (expr) => SEARCH_CHAR_MAP.reduce((acc,[from,to])=>`replace(${acc},'${from}','${to}')`, `lower(COALESCE(${expr},''))`);
const escapeLike = (value) => value.replace(/[\\%_]/g, (ch)=>"\\"+ch);
// نتیجه بررسی بصری جلد از سند حسابرسی خوانده می‌شود و فقط وقتی معتبر است
// که منشأ ثبت‌شده همان منشأ فعلی عکس باشد؛ عکس جایگزین‌شده وضعیت کهنه نمی‌گیرد.
const imageVisualSql = (field) =>
  "(SELECT json_extract(al.details_json,'$.visual." + field + "') FROM audit_logs al " +
  "WHERE al.entity_type='article' AND al.entity_id=a.id AND al.action IN ('article_image_auto_attached','article_image_same_news_attached') " +
  "AND json_valid(al.details_json) AND ((al.action='article_image_auto_attached' AND json_extract(al.details_json,'$.source')=a.image_source_url) " +
  "OR (al.action='article_image_same_news_attached' AND json_extract(al.details_json,'$.source_page')=a.image_source_url)) " +
  "ORDER BY al.created_at DESC LIMIT 1)";
const IMAGE_VISUAL_COLUMNS =
  imageVisualSql("status") + " AS image_visual_status," +
  imageVisualSql("description") + " AS image_visual_description," +
  imageVisualSql("reason") + " AS image_visual_reason";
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
  const actorId = actor && typeof actor === "object" ? actor.id : actor;
  const activeRole = actor && typeof actor === "object" ? actor.activeRole : null;
  await db.prepare("INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(uid(), actorId || null, action, type, entity || null, JSON.stringify(activeRole ? { ...details, active_role: activeRole } : details)).run();
}
// حذف پیش‌نویس/بایگانی از فهرست خبرها (دستور شهرام): تکی و گروهی از
// همین مسیر می‌گذرند. خبر منتشرشده/اصلاح‌شده هرگز حذف نمی‌شود؛ گردش
// فعال پیش از حذف لغو می‌شود تا تولید پس‌زمینه خبر حذف‌شده را برنگرداند.
async function deleteUnpublishedArticle(env, actor, id, options = {}) {
  const article = await env.DB.prepare(
    "SELECT id,title,slug,status,desk_id,story_idea_id,author_id FROM articles WHERE id=?"
  ).bind(id).first();
  if (!article) return { ok: false, id, status: 404, error: "مطلب پیدا نشد." };
  if (["published", "corrected"].includes(article.status)) {
    return { ok: false, id, status: 409, error: "خبر منتشرشده از فهرست پیش‌نویس‌ها حذف نمی‌شود." };
  }
  const global = isEditorialManager(actor) || hasRole(actor, ["desk_editor"]);
  const departmentEditor = (actor.departmentDeskIds || []).includes(article.desk_id);
  const ownDraft = article.author_id === actor.id && !isInspector(actor) && !(isDepartmentEditor(actor) && !departmentEditor);
  if (!global && !departmentEditor && !ownDraft) {
    return { ok: false, id, status: 403, error: "حذف این پیش‌نویس در اختیار مدیران تحریریه، دبیر دپارتمان خودش یا نویسنده آن است." };
  }
  const nowIso = stamp();
  const reason = "پیش‌نویس از فهرست خبرها حذف شد.";
  const workflows = await env.DB.prepare(
    "UPDATE publication_workflows SET status='cancelled',current_step='حذف پیش‌نویس از فهرست خبرها',input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code','DRAFT_DELETED'),updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')"
  ).bind(reason, nowIso, id).run();
  await env.DB.prepare(
    "UPDATE editorial_review_queue SET status='rejected',reason=?,decision_at=?,decision_note=?,updated_at=? WHERE article_id=? AND status IN ('awaiting_fact_check','manager_review','approved','blocked')"
  ).bind(reason, nowIso, reason, nowIso, id).run();
  if (article.story_idea_id) {
    await env.DB.prepare(
      "UPDATE story_ideas SET status='rejected',updated_at=? WHERE id=? AND status NOT IN ('published','archived','rejected')"
    ).bind(nowIso, article.story_idea_id).run();
    await env.DB.prepare(
      "UPDATE radar_items SET status='dismissed' WHERE story_idea_id=? AND status IN ('new','reviewing','promoted')"
    ).bind(article.story_idea_id).run();
  }
  try {
    await env.DB.prepare("DELETE FROM smart_publication_items WHERE article_id=?").bind(id).run();
  } catch { /* جدول انتشار هوشمند در همه محیط‌ها نیست */ }
  const deleted = await env.DB.prepare(
    "DELETE FROM articles WHERE id=? AND status NOT IN ('published','corrected')"
  ).bind(id).run();
  if (!Number(deleted.meta?.changes || 0)) {
    return { ok: false, id, status: 409, error: "حذف انجام نشد؛ وضعیت خبر هم‌زمان تغییر کرده است. فهرست را تازه کنید." };
  }
  await audit(env.DB, actor, "article_draft_deleted", "article", id, {
    title: article.title, slug: article.slug, status: article.status,
    desk_id: article.desk_id, bulk: Boolean(options.bulk),
    workflows_cancelled: Number(workflows.meta?.changes || 0)
  });
  return { ok: true, id, title: article.title, workflows_cancelled: Number(workflows.meta?.changes || 0) };
}

// حذف خبر منتشرشده (دستور شهرام، ۷ دی ۱۴۰۵): پیش‌تر سرور حذف منتشرشده
// را با ۴۰۹ رد می‌کرد و در ویرایشگر هم دکمه‌ای نبود. حذف منتشرشده یعنی
// خروج فوری از سایت با بایگانی ردیف: صفحه عمومی، خانه، نقشه سایت، جست‌وجو
// و لینک کوتاه فقط status='published' را نشان می‌دهند، پس بایگانی همه را
// می‌بندد؛ ردیف و سابقه مالی خبرنگار حفظ می‌شود (الگوی کلیپ‌های برداشته‌شده).
const PUBLISHED_DELETE_ROLES = ["admin", "development_manager", "chief_editor", "media_manager"];
async function deletePublishedArticle(env, actor, id, options = {}) {
  const article = await env.DB.prepare(
    "SELECT id,title,slug,status,desk_id,story_idea_id,author_id,published_at FROM articles WHERE id=?"
  ).bind(id).first();
  if (!article) return { ok: false, id, status: 404, error: "مطلب پیدا نشد." };
  if (!["published", "corrected"].includes(article.status)) {
    return deleteUnpublishedArticle(env, actor, id, options);
  }
  if (!hasRole(actor, PUBLISHED_DELETE_ROLES)) {
    return { ok: false, id, status: 403, error: "حذف خبر منتشرشده فقط در اختیار مدیر سامانه، مدیر ارشد، سردبیر یا مدیر رسانه است." };
  }
  const nowIso = stamp();
  const reason = "خبر منتشرشده به دستور مدیر از سایت حذف و بایگانی شد.";
  const workflows = await env.DB.prepare(
    "UPDATE publication_workflows SET status='cancelled',current_step='حذف خبر منتشرشده',input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code','PUBLISHED_DELETED'),updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')"
  ).bind(reason, nowIso, id).run();
  try { await env.DB.prepare("DELETE FROM featured_articles WHERE article_id=?").bind(id).run(); } catch { /* جدول تیتر اصلی در همه محیط‌ها نیست */ }
  const archived = await env.DB.prepare(
    "UPDATE articles SET status='archived',updated_at=? WHERE id=? AND status IN ('published','corrected')"
  ).bind(nowIso, id).run();
  if (!Number(archived.meta?.changes || 0)) {
    return { ok: false, id, status: 409, error: "حذف انجام نشد؛ وضعیت خبر هم‌زمان تغییر کرده است. فهرست را تازه کنید." };
  }
  await audit(env.DB, actor, "article_published_deleted", "article", id, {
    title: article.title, slug: article.slug, previous_status: article.status,
    desk_id: article.desk_id, published_at: article.published_at,
    bulk: Boolean(options.bulk), preserved_for_finance: true,
    workflows_cancelled: Number(workflows.meta?.changes || 0)
  });
  return { ok: true, id, title: article.title, archived: true, workflows_cancelled: Number(workflows.meta?.changes || 0) };
}
const RESPECTFUL_ROLE_TITLES = {
  admin: "مدیر سامانه محترم",
  auditor: "بازرس محترم",
  chief_editor: "سردبیر محترم",
  dept_business_editor: "دبیر محترم دپارتمان حقوق کسب‌وکار، نوآوری و اقتصاد",
  dept_citizenship_editor: "دبیر محترم دپارتمان حقوق شهروندی",
  dept_education_editor: "دبیر محترم دپارتمان آموزش و مشاوره حقوقی عمومی",
  dept_international_editor: "دبیر محترم دپارتمان بین‌الملل",
  dept_multimedia_editor: "دبیر محترم دپارتمان چندرسانه‌ای و شبکه‌های اجتماعی",
  dept_other_editor: "دبیر محترم دپارتمان سایر",
  dept_society_editor: "دبیر محترم دپارتمان حقوق و جامعه",
  desk_editor: "دبیر محترم میز",
  development_manager: "مدیر محترم توسعه و برنامه‌ریزی",
  fact_checker: "راستی‌آزمای محترم",
  managing_director: "مدیرمسئول محترم",
  media_manager: "مدیر محترم رسانه",
  multimedia_producer: "تهیه‌کننده محترم چندرسانه‌ای",
  provincial_coordinator: "رابط محترم استانی",
  provincial_reporter: "خبرنگار محترم استانی",
  reporter: "خبرنگار محترم",
  research_evaluation_manager: "مدیر محترم پژوهش و ارزیابی",
  researcher: "پژوهشگر محترم",
  scientific_collaborator: "همکار محترم علمی و پژوهشی",
  seo_editor: "کارشناس محترم سئو",
  volunteer_writer: "نویسنده و همکار افتخاری محترم",
  finance_manager: "مدیر محترم مالی",
  employee: "کارکنان محترم فصل سوم",
  finance_officer: "کارشناس محترم مالی و تسویه",
  finance_support_manager: "مدیر محترم مالی و پشتیبانی",
  technical_support: "پشتیبان محترم فنی و زیرساخت"
};
function respectfulRoleTitle(code, title) {
  if (RESPECTFUL_ROLE_TITLES[code]) return RESPECTFUL_ROLE_TITLES[code];
  const clean = String(title || code || "").trim();
  if (!clean || clean.includes("محترم")) return clean;
  const parts = clean.split(/\s+/);
  return parts.length > 1 ? parts[0] + " محترم " + parts.slice(1).join(" ") : clean + " محترم";
}
export async function actorOf(req, env) {
  const sessionToken = sessionTokenOf(req);
  if (!sessionToken || !env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return null;
  const p = await readToken(sessionToken, env.AUTH_SECRET);
  if (!p) return null;
  const user = await env.DB.prepare("SELECT u.id, u.display_name, u.email, u.username, u.status, m.gender FROM users u LEFT JOIN member_profiles m ON m.user_id=u.id WHERE u.id = ?").bind(p.sub).first();
  if (!user || user.status !== "active") return null;
  const rs = await env.DB.prepare("SELECT r.code,r.title FROM roles r JOIN user_roles ur ON ur.role_id = r.id WHERE ur.user_id = ? ORDER BY r.title").bind(user.id).all();
  const departments = await env.DB.prepare("SELECT DISTINCT o.linked_desk_id AS desk_id,d.code AS desk_code FROM org_unit_members m JOIN roles r ON r.id=m.role_id JOIN org_units o ON o.id=m.org_unit_id JOIN desks d ON d.id=o.linked_desk_id WHERE m.user_id=? AND o.is_active=1 AND o.unit_type='editorial' AND o.linked_desk_id IS NOT NULL AND ((r.code='dept_citizenship_editor' AND o.code='department-citizenship') OR (r.code='dept_society_editor' AND o.code='department-law-society') OR (r.code='dept_education_editor' AND o.code='department-public-education') OR (r.code='dept_business_editor' AND o.code='department-business-innovation-economy') OR (r.code='dept_multimedia_editor' AND o.code='department-multimedia-social') OR (r.code='dept_international_editor' AND o.code='department-international') OR (r.code='dept_other_editor' AND o.code='department-other'))").bind(user.id).all();
  const roleRows = rs.results || [];
  const deskCodes = (departments.results || []).map(x => x.desk_code);
  const accessRows = await env.DB.prepare("SELECT section_code,access_level,actions_json FROM user_panel_access WHERE user_id=? AND can_view=1").bind(user.id).all();
  const panelAccessLevels = Object.fromEntries((accessRows.results || []).map(x => [x.section_code, x.access_level === "manager" ? "manager" : "standard"]));
  const panelAccessPermissions = Object.fromEntries((accessRows.results || []).map(x => { let actions={}; try { actions=JSON.parse(x.actions_json||"{}"); } catch {} return [x.section_code, actions]; }));
  const panelAccess = Object.keys(panelAccessLevels);
  const actor = { ...user, greeting_name: (user.gender === "male" ? "جناب آقای " : user.gender === "female" ? "سرکار خانم " : "") + user.display_name, roles: roleRows.map(x => x.code), departmentDeskIds: (departments.results || []).map(x => x.desk_id), departmentDeskCodes: deskCodes,
    panelAccess, allPanelAccess: panelAccess, panelAccessLevels, panelAccessPermissions,
    roleOptions: roleRows.map(x => ({ code: x.code, title: respectfulRoleTitle(x.code, x.title), desk_code: DEPT_ROLE_DESK[x.code] && deskCodes.includes(DEPT_ROLE_DESK[x.code]) ? DEPT_ROLE_DESK[x.code] : null })) };
  return applyRoleView(actor, requestedActiveRole(req));
}
const panelSectionForPath = (path) => {
  if (path.startsWith("/api/dashboard")) return "dashboard";
  if (path.startsWith("/api/drafts") || path.startsWith("/api/publication-workflows")) return "publication";
  if (path.startsWith("/api/story-ideas")) return "ideas";
  if (path.startsWith("/api/radar/telegram") || path.startsWith("/api/telegram")) return "telegram";
  if (path.startsWith("/api/radar/organization")) return "organization";
  if (path.startsWith("/api/radar/editorial-review")) return "editorialreview";
  if (path.startsWith("/api/radar")) return "radar";
  if (/^\/api\/articles\/[^/]+\/claims/.test(path) || path.startsWith("/api/fact-check") || path.startsWith("/api/claims")) return "factcheck";
  if (path.startsWith("/api/articles") || path.startsWith("/api/essays")) return "articles";
  if (path.startsWith("/api/final-approval")) return "finalapproval";
  if (path.startsWith("/api/editorial-review")) return "editorialreview";
  if (path.startsWith("/api/instagram")) return "instagram";
  if (path.startsWith("/api/assignments")) return "assignments";
  if (path.startsWith("/api/sources")) return "sources";
  if (path.startsWith("/api/desks")) return "desks";
  if (path.startsWith("/api/analytics")) return "analytics";
  if (path.startsWith("/api/messages") || path.startsWith("/api/editorial-messages")) return "chat";
  return null;
};
// مجوز مشاهده پنل هرگز نقش یا مجوز عملیاتی ایجاد نمی‌کند.
const hasRole = (a, roles) => Boolean(a && Array.isArray(a.roles) && a.roles.some(r => roles.includes(r)));
// مدل اختیار شهرام (۷ دی ۱۴۰۵): مدیر رسانه همه اختیارات سایت، سردبیر همه
// اختیارات تحریریه، دبیر دپارتمان فقط انتشار مطالب دپارتمان خودش.
const canPublishDirectly = async (env, actor, deskId) => {
  if (isSeniorManager(actor) || hasRole(actor, ["chief_editor"])) return true;
  if (!deskId) return false;
  if ((actor.departmentDeskIds || []).includes(deskId)) return true;
  const desk = await env.DB.prepare("SELECT code FROM desks WHERE id=?").bind(deskId).first();
  return Boolean(desk && (actor.roles || []).some(r => DEPT_ROLE_DESK[r] === desk.code));
};
// بازنشانی کامل تصمیم‌ها: هرجا decision_by پاک می‌شود، جایگاه‌های تأیید
// دوگانه و تأیید دبیر دپارتمان هم پاک می‌شوند تا تأیید کهنه باقی نماند.
const QUEUE_DECISION_RESET = "decision_by=NULL,decision_at=NULL,decision_note=NULL,chief_decision_by=NULL,chief_decision_at=NULL,site_manager_decision_by=NULL,site_manager_decision_at=NULL,dept_editor_approved_by=NULL,dept_editor_approved_at=NULL,dept_editor_approval_note=NULL";
// انتقال به صف حساس بدون نابودکردن جایگاه پرشده: اگر ردیف از قبل
// manager_review بوده، تأیید نخست حفظ می‌شود؛ وگرنه همه تصمیم‌ها پاک‌اند.
const QUEUE_MANAGER_TRANSITION = "decision_by=CASE WHEN classification<>'manager_review' THEN NULL ELSE decision_by END,decision_at=CASE WHEN classification<>'manager_review' THEN NULL ELSE decision_at END,decision_note=CASE WHEN classification<>'manager_review' THEN NULL ELSE decision_note END,chief_decision_by=CASE WHEN classification<>'manager_review' THEN NULL ELSE chief_decision_by END,chief_decision_at=CASE WHEN classification<>'manager_review' THEN NULL ELSE chief_decision_at END,site_manager_decision_by=CASE WHEN classification<>'manager_review' THEN NULL ELSE site_manager_decision_by END,site_manager_decision_at=CASE WHEN classification<>'manager_review' THEN NULL ELSE site_manager_decision_at END,dept_editor_approved_by=CASE WHEN classification<>'manager_review' THEN NULL ELSE dept_editor_approved_by END,dept_editor_approved_at=CASE WHEN classification<>'manager_review' THEN NULL ELSE dept_editor_approved_at END,dept_editor_approval_note=CASE WHEN classification<>'manager_review' THEN NULL ELSE dept_editor_approval_note END,classification='manager_review',status='manager_review'";

async function markArticleEditorialBlocked(env, articleId, reason) {
  const existing = await env.DB.prepare("SELECT id FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(articleId).first();
  if (existing) {
    await env.DB.prepare("UPDATE editorial_review_queue SET classification='blocked',status='blocked',reason=?," + QUEUE_DECISION_RESET + ",updated_at=? WHERE id=?")
      .bind(reason, stamp(), existing.id).run();
  } else {
    await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'blocked','blocked',?)")
      .bind(uid(), articleId, reason).run();
  }
  await env.DB.prepare("UPDATE publication_workflows SET status='blocked',current_step='مسدود بر اساس سیاست تحریریه',input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code','EDITORIAL_POLICY_BLOCKED'),updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')")
    .bind(reason, stamp(), articleId).run();
  await env.DB.prepare("UPDATE smart_publication_items SET status='blocked',decision_reason=?,processed_at=? WHERE article_id=?")
    .bind(reason, stamp(), articleId).run();
}

async function editorialApprovalContext(db, articleId) {
  const sources = (await db.prepare(
    "SELECT s.id,s.title,s.url,s.reliability_note FROM article_sources x JOIN sources s ON s.id=x.source_id WHERE x.article_id=?"
  ).bind(articleId).all()).results || [];
  const claims = (await db.prepare(
    "SELECT id,claim_text,status,assessment,checked_by,checked_at FROM article_claims WHERE article_id=?"
  ).bind(articleId).all()).results || [];
  const evidence = claims.length ? (await db.prepare(
    "SELECT e.claim_id,e.relation FROM claim_evidence e JOIN article_claims c ON c.id=e.claim_id WHERE c.article_id=?"
  ).bind(articleId).all()).results || [] : [];
  const byClaim = new Map();
  for (const item of evidence) {
    if (!byClaim.has(item.claim_id)) byClaim.set(item.claim_id, []);
    byClaim.get(item.claim_id).push(item);
  }
  // خبر دستی: نویسنده انسانی دارد (تولید خودکار author_id ندارد)، یا به
  // سوژه دستی/گردش دستی پیوند است. چنین خبری با لید و متن دبیر و تأیید
  // تحریریه مستقیم منتشر می‌شود و منبع خارجی نمی‌خواهد.
  const manual = await db.prepare(
    "SELECT a.id FROM articles a LEFT JOIN story_ideas si ON si.id=a.story_idea_id WHERE a.id=? AND ((a.author_id IS NOT NULL AND TRIM(COALESCE(a.lead,''))<>'' AND TRIM(COALESCE(a.body,''))<>'') OR (si.created_by IS NOT NULL AND (TRIM(COALESCE(si.summary,''))<>'' OR TRIM(COALESCE(si.title,''))<>'')) OR EXISTS (SELECT 1 FROM publication_workflows w WHERE w.article_id=a.id AND w.mode='manual') OR EXISTS (SELECT 1 FROM publication_workflows w JOIN story_ideas wsi ON wsi.id=w.story_idea_id WHERE w.article_id=a.id AND wsi.created_by IS NOT NULL) OR EXISTS (SELECT 1 FROM audit_logs al WHERE al.action IN ('manual_subject_needs_source_draft','manual_news_created') AND al.entity_id=a.id)) LIMIT 1"
  ).bind(articleId).first().catch(() => null);
  return { sources, manualSubjectLead: Boolean(manual), claims: claims.map((claim) => ({ ...claim, evidence: byClaim.get(claim.id) || [] })) };
}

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

// کش کوتاه‌مدت درون isolate برای بررسی زنده پیوندها: موفقیت ۵ دقیقه، شکست
// ۶۰ ثانیه؛ درخواست‌های هم‌زمان یک URL هم یکی می‌شوند (dedupe).
const reachableCache = new Map();
export function reachableCached(rawUrl) {
  const now = Date.now();
  const hit = reachableCache.get(rawUrl);
  if (hit && hit.expiresAt > now) return hit.promise;
  const promise = (async () => {
    try { return { reachable: await fetchReachable(rawUrl), threw: false }; }
    catch { return { reachable: false, threw: true }; }
  })();
  const entry = { promise, expiresAt: now + 60 * 1000 };
  reachableCache.set(rawUrl, entry);
  promise.then((result) => { entry.expiresAt = Date.now() + (result.reachable ? 5 * 60 * 1000 : 60 * 1000); });
  if (reachableCache.size > 500) {
    for (const [key, value] of reachableCache) if (value.expiresAt <= now) reachableCache.delete(key);
  }
  return promise;
}


// دروازه نگاه حقوقی در انتشار دستی/مقاله هم اجرا می‌شود، نه فقط تولید
// خودکار؛ اطلاع‌رسانی صرف و چندرسانه‌ای مستثنایند.
async function legalAnglePublishBlock(article) {
  if (isMultimediaArticle(article) || isInformationalArticle(article)) return null;
  const { assessLegalAnalysisRelevance, legalAngleCoreIssues } = await import("./drafts.js");
  const issues = legalAngleCoreIssues(assessLegalAnalysisRelevance(article.body || "", { evidenceHasArticle: false }).issues);
  if (!issues.length) return null;
  const labels = { missing_named_law:"نام کامل قانون حاکم", missing_exact_article:"اصل یا ماده دقیق", missing_specific_right:"حق مشخص", missing_responsible_authority:"نهاد مسئول", missing_citizen_route:"مسیر عملی شهروند", missing_concrete_duty:"تکلیف معین", generic_filler:"حذف تحلیل کلی و پرکننده" };
  return "نگاه حقوقی متن کامل نیست؛ این موارد باید در متن یکپارچه بیاید: " + issues.map((x) => labels[x] || x).join("، ") + ".";
}
export async function publicationReadiness(db, articleId, article, opts = {}) {
  // opts.live=false یعنی کنترل ساختاری صرف (مسیر ذخیره) بدون fetch زنده؛
  // مسیر انتشار همیشه کنترل کامل زنده را اجرا می‌کند. fetchهای زنده موازی و
  // با dedupe/کش انجام می‌شوند ولی ترتیب اولین شکست دقیقاً حفظ می‌شود.
  const live = opts.live !== false;
  // تأیید تحریریه دبیر دپارتمان فقط در مسیر انتشار دستی و فقط برای خبر
  // عادی اعمال می‌شود؛ انتشار خودکار/هوشمند این گزینه را هرگز نمی‌گیرد و
  // گیت دو منبع و همه ادعاهای verified برای آن دست‌نخورده می‌ماند.
  const editorialApproval = opts.editorialApproval === true;
  const manualSubjectLead = editorialApproval && opts.manualSubjectLead === true;
  const legalBlock = String(article.body||"").trim() ? await legalAnglePublishBlock(article) : null;
  if (legalBlock) return { ok:false, code:"LEGAL_ANGLE_MISSING", reason:legalBlock, next_action:"ادامه پردازش و تکمیل نگاه حقوقی" };
  const sourcesResult = await db.prepare(
    "SELECT s.id,s.title,s.url,s.reliability_note FROM article_sources x JOIN sources s ON s.id=x.source_id WHERE x.article_id=?"
  ).bind(articleId).all();
  const sources = sourcesResult.results || [];
  if (sources.length < (editorialApproval ? (manualSubjectLead ? 0 : 1) : 2)) {
    return { ok:false, reason: editorialApproval
      ? "برای انتشار با تأیید تحریریه، دست‌کم یک منبع معتبر یا سوژه دستی با لید دبیر لازم است."
      : "برای انتشار، دست‌کم دو منبع مستقل لازم است." };
  }
  // مسیر انسانی: یک منبع HTTPS دسترس‌پذیر کافی است و اعتبار آن را
  // تأییدکننده انسانی با مسئولیت ثبت‌شده سنجیده است؛ فهرست دامنه‌های
  // شناخته‌شده (trusted) فقط امتیاز بررسی زنده است، نه گیت انتشار دستی.
  const domains = new Set();
  const sourceChecks = sources.map((source) => {
    const sourceName = (source.title || source.url || "بدون عنوان").toString().trim().slice(0, 120) || "بدون عنوان";
    let parsed;
    try { parsed = new URL(source.url || ""); } catch { return { sourceName, failure:"منبع «"+sourceName+"» نشانی معتبر ندارد." }; }
    if (parsed.protocol !== "https:") {
      return { sourceName, failure:"منبع «"+sourceName+"» نشانی امن (HTTPS) ندارد؛ نشانی ثبت‌شده "+(source.url||"نامشخص")+" است. نشانی را به HTTPS اصلاح کنید." };
    }
    if (!parsed.hostname) return { sourceName, failure:"منبع «"+sourceName+"» میزبان معتبر ندارد." };
    const trusted = trustedSourceAssessment(source.url) != null;
    if (!source.reliability_note?.trim() && !editorialApproval) {
      return { sourceName, failure:"برای منبع «"+sourceName+"» ارزیابی اعتبار ثبت نشده است؛ از بخش منابع، «ثبت/اصلاح ارزیابی اعتبار» را تکمیل کنید." };
    }
    const host = parsed.hostname.toLowerCase();
    domains.add(host.startsWith("www.") ? host.slice(4) : host);
    if (/not independently verified|unverified|تأیید نشده|بررسی نشده/i.test(source.reliability_note || "") && !editorialApproval) {
      return { sourceName, failure:"اعتبار منبع «"+sourceName+"» هنوز مستقلاً بررسی نشده است؛ ارزیابی اعتبار آن را به‌روزرسانی کنید." };
    }
    return { sourceName, url: parsed.toString(), trusted };
  });
  const sourceLive = live
    ? await Promise.all(sourceChecks.map((check) => check.url ? reachableCached(check.url) : null))
    : sourceChecks.map(() => null);
  for (let i = 0; i < sourceChecks.length; i++) {
    const check = sourceChecks[i];
    if (check.failure) return { ok:false, reason:check.failure };
    if (live && sourceLive[i] && !sourceLive[i].reachable && !(editorialApproval && check.trusted)) {
      return { ok:false, reason: sourceLive[i].threw
        ? "دسترسی خودکار به منبع «"+check.sourceName+"» ممکن نشد؛ بررسی دستی لازم است."
        : "پیوند منبع «"+check.sourceName+"» در دسترس نیست یا به نشانی امن هدایت نمی‌شود." };
    }
  }
  if (domains.size < (editorialApproval ? (manualSubjectLead ? 0 : 1) : 2)) return { ok:false, reason:"دو منبع از یک دامنه، دو منبع مستقل محسوب نمی‌شوند." };
  const claimsResult = await db.prepare(
    "SELECT id,claim_text,status,assessment,checked_by,checked_at FROM article_claims WHERE article_id=?"
  ).bind(articleId).all();
  const claims = claimsResult.results || [];
  if (!claims.length && !editorialApproval) return { ok:false, reason:"ادعاهای اصلی خبر هنوز برای راستی‌آزمایی ثبت نشده‌اند؛ از بخش «ادعاها و راستی‌آزمایی» دست‌کم یک ادعای قابل بررسی ثبت کنید." };
  const evidenceRows = await Promise.all(claims.map((claim) =>
    db.prepare("SELECT id,source_id,evidence_url,relation FROM claim_evidence WHERE claim_id=?").bind(claim.id).all()
  ));
  // ادعای ردشده/گمراه‌کننده یا مستند ناقض در هر دو مسیر مانع مطلق است؛
  // تأیید دبیر دپارتمان و تأیید دوگانه هم آن را برنمی‌دارند.
  const contradictedIndex = claims.findIndex((claim, index) =>
    hasContradictedClaim([{ ...claim, evidence: evidenceRows[index].results || [] }]));
  if (contradictedIndex >= 0) {
    const claimName = (claims[contradictedIndex].claim_text || "ادعای بدون متن").toString().trim().slice(0, 120) || "ادعای بدون متن";
    return { ok:false, reason:"ادعای «"+claimName+"» ردشده یا گمراه‌کننده است یا مستند ناقض دارد؛ انتشار تا رفع تناقض ممکن نیست." };
  }
  const evidenceChecks = claims.map((claim, index) => {
    const supporting = (evidenceRows[index].results || []).filter(item =>
      item.relation === "supports" && item.evidence_url
    );
    return supporting.map((item) => {
      let evidenceUrl;
      try { evidenceUrl = new URL(item.evidence_url); } catch { return { failure:"invalid" }; }
      if (evidenceUrl.protocol !== "https:") return { failure:"https" };
      return { url: evidenceUrl.toString() };
    });
  });
  const evidenceLive = live
    ? await Promise.all(evidenceChecks.map((checks) =>
        Promise.all(checks.map((check) => check.url ? reachableCached(check.url) : null))))
    : evidenceChecks.map((checks) => checks.map(() => null));
  for (let i = 0; i < claims.length; i++) {
    const claim = claims[i];
    const claimName = (claim.claim_text || "ادعای بدون متن").toString().trim().slice(0, 120) || "ادعای بدون متن";
    const machineVerified = claim.status === "verified" &&
      /^تطبیق ماشینی با دو یا چند خوراک مستقل/.test(String(claim.assessment || "")) &&
      Boolean(claim.checked_at);
    if (editorialApproval) {
      // تأیید تحریریه انسانی جایگزین راستی‌آزمایی ماشینی ناتمام است؛
      // مسئولیت با تأییدکننده نام‌برده است. ادعای ناقض بالاتر مانع
      // مطلق ماند و این مسیر آن را برنمی‌دارد.
      continue;
    }
    if (claim.status !== "verified" || !claim.assessment?.trim() || (!claim.checked_by && !machineVerified) || !claim.checked_at) {
      return { ok:false, reason:"ادعای «"+claimName+"» هنوز توسط راستی‌آزما بررسی و مستند نشده است؛ وضعیت آن «"+(claim.status||"نامشخص")+"» است." };
    }
    const checks = evidenceChecks[i];
    if (!checks.length) return { ok:false, reason:"برای ادعای «"+claimName+"» پیوند مستند پشتیبان ثبت نشده است." };
    for (let j = 0; j < checks.length; j++) {
      const check = checks[j];
      if (check.failure === "invalid") return { ok:false, reason:"نشانی یکی از مستندات پشتیبان ادعای «"+claimName+"» معتبر نیست." };
      if (check.failure === "https") return { ok:false, reason:"پیوند مستند پشتیبان ادعای «"+claimName+"» باید HTTPS باشد." };
      if (live && evidenceLive[i][j] && !evidenceLive[i][j].reachable) {
        return { ok:false, reason: evidenceLive[i][j].threw
          ? "دسترسی خودکار به مستند پشتیبان ادعای «"+claimName+"» ممکن نشد؛ بررسی دستی لازم است."
          : "مستند پشتیبان ادعای «"+claimName+"» در دسترس نیست یا به نشانی امن هدایت نمی‌شود." };
      }
    }
  }
  // قاعده شهرام: عکسی که هیچ نوشته‌ای آن را منتسب به منبع خاصی نمی‌کند
  // (بدون واترمارک/لوگو/اعتبار منبع در خود عکس) قابل انتشار است؛ ناقص‌بودن
  // فراداده منشأ/مجوز مانع انتشار نیست. زنجیره تصویر و بررسی بصری، عکس
  // دارای نوشته انتسابی، شخص، اسکرین‌شات و سند را رد می‌کنند و منشأ
  // شناخته‌شده صادقانه در فراداده ثبت می‌شود.
  // تصویر برای انتشار خودکار الزامی است؛ در انتشار دستی با تأیید صریح
  // تحریریه، ثبت خبر بدون تصویر مجاز است و تصویر می‌تواند بعداً افزوده شود.
  if (!article.image_url && !isInformationalArticle(article) && !isMultimediaArticle(article)) {
    return { ok:false, reason:"عکس پذیرفته‌شده خبر پیوست نشده است؛ انتشار بدون عکس انجام نمی‌شود." };
  }
  if (article.image_url && !String(normalizeImageUrl(article.image_url)||"").startsWith("https://")) {
    return { ok:false, reason:"نشانی تصویر باید امن و معتبر باشد." };
  }
  return { ok:true, sources:sources.length, independent_domains:domains.size, claims:claims.length, editorial_approval:editorialApproval, manual_subject_lead:manualSubjectLead };
}

async function issue(a, env) {
  const t = Math.floor(Date.now() / 1000);
  return tokenFor({ sub: a.id, iat: t, exp: t + 28800 }, env.AUTH_SECRET);
}
function cors(req) {
  const origin = req.headers.get("Origin") || "";
  const allowed = new Set(["https://faslesevom.ir", "https://www.faslesevom.ir"]);
  const headers = {
    "access-control-allow-methods": "GET,POST,PUT,PATCH,OPTIONS",
    "access-control-allow-headers": "Authorization,Content-Type,X-Bootstrap-Token",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
  if (allowed.has(origin)) headers["access-control-allow-origin"] = origin;
  return headers;
}
async function api(req, env, ctx) {
  if (!env.DB) return json({ error: "اتصال پایگاه داده تنظیم نشده است." }, 503);
  const url = new URL(req.url), path = url.pathname, method = req.method;

  if (path === "/api" && method === "GET") return json({ ok: true, service: "فصل سوم" });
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
    const bootstrapNow = Math.floor(Date.now() / 1000);
    const bootstrapKey = await digestKey("bootstrap:" + text(req.headers.get("CF-Connecting-IP") || "unknown", 80));
    const bootstrapWait = await loginLimit(env.DB, bootstrapKey, 8, bootstrapNow);
    if (bootstrapWait > 0) return json({ error: "تعداد تلاش‌ها بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید." }, 429, { "retry-after": String(bootstrapWait) });
    if (!(await timingSafeEqualStr(req.headers.get("X-Bootstrap-Token") || "", env.BOOTSTRAP_TOKEN))) {
      await loginLimit(env.DB, bootstrapKey, 8, bootstrapNow, true);
      return json({ error: "توکن راه‌اندازی معتبر نیست." }, 401);
    }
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
      return json({ ok: true, user: a, token: sessionToken }, 201, { "set-cookie": sessionCookieHeader(sessionToken) });
    } catch (e) {
      console.error("bootstrap failed", { stage, error: String(e && e.message || "unknown").slice(0, 180) });
      return json({ error: "راه‌اندازی مدیر در مرحله «" + stage + "» ناموفق بود. لطفاً گزارش این مرحله را ارسال کنید.", code: "BOOTSTRAP_FAILED", stage }, 500);
    }
  }
  if (path === "/api/auth/login" && method === "POST") {
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return json({ error: "کلید احراز هویت تنظیم نشده است." }, 503);
    const b = await bodyOf(req), email = text(b.email || b.username || b.identifier, 254).toLowerCase(), password = typeof b.password === "string" ? b.password : "";
    if (!email || password.length > 200) return json({ error: "نام کاربری/ایمیل یا گذرواژه نادرست است." }, 401);
    const now = Math.floor(Date.now() / 1000);
    const ip = text(req.headers.get("CF-Connecting-IP") || "unknown", 80);
    const pairKey = await digestKey("login:" + email + ":" + ip);
    const ipKey = await digestKey("ip:" + ip);
    const waitPair = await loginLimit(env.DB, pairKey, 8, now);
    const waitIp = await loginLimit(env.DB, ipKey, 30, now);
    const wait = Math.max(waitPair, waitIp);
    if (wait > 0) return json({ error: "تعداد تلاش‌های ورود بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید." }, 429, { "retry-after": String(wait) });
    const u = await env.DB.prepare("SELECT id,display_name,email,username,password_hash,status FROM users WHERE lower(email) = ? OR lower(username) = ?").bind(email, email).first();
    const matches = u && u.password_hash ? await passwordMatches(password, u.password_hash) : (await passwordHash(password), false);
    if (!u || u.status !== "active" || !matches) {
      await loginLimit(env.DB, pairKey, 8, now, true);
      await loginLimit(env.DB, ipKey, 30, now, true);
      await env.DB.prepare("DELETE FROM auth_login_limits WHERE window_started_at < ?").bind(now - 86400).run();
      return json({ error: "نام کاربری/ایمیل یا گذرواژه نادرست است." }, 401);
    }
    await env.DB.prepare("DELETE FROM auth_login_limits WHERE bucket_key IN (?,?)").bind(pairKey, ipKey).run();
    // مهاجرت تدریجی هش: گذرواژه درست با دور کمتر، همان لحظه با سقف مجاز Workers بازهش می‌شود.
    const storedRounds = Number(String(u.password_hash || "").split("$")[1] || 0);
    if (storedRounds > 0 && storedRounds < PBKDF2_ITERATIONS) {
      try { await env.DB.prepare("UPDATE users SET password_hash=? WHERE id=?").bind(await passwordHash(password), u.id).run(); } catch {}
    }
    const token = await issue(u, env);
    const currentActor = await actorOf(new Request(req.url, { headers: { Authorization: "Bearer " + token } }), env);
    return json({ ok: true, user: currentActor || { id: u.id, display_name: u.display_name, email: u.email, username: u.username || null, roles: [] }, token }, 200, { "set-cookie": sessionCookieHeader(token) });
  }

  // The session probe is intentionally public: an expired or missing session
  // must return a clean unauthenticated state so the panel can render its login form.
  if (path === "/api/auth/me" && method === "GET") {
    const currentActor = await actorOf(req, env);
    const bearer = (req.headers.get("Authorization") || "").startsWith("Bearer ")
      ? sessionTokenOf(req) : "";
    // نشست قدیمی پنل که فقط در حافظه زبانه بود با همین بررسی به کوکی
    // مشترک منتقل می‌شود تا تیکتینگ و بخش‌های خواهر آن را بشناسند.
    return json({ user: currentActor || null }, 200,
      currentActor && bearer ? { "set-cookie": sessionCookieHeader(bearer) } : {});
  }
  if (path === "/api/auth/logout" && method === "POST") {
    return json({ ok: true }, 200, { "set-cookie": clearSessionCookieHeader() });
  }

  // دعوت‌نامه دبیر دپارتمان: پیش‌نمایش و پذیرش با توکن یک‌بارمصرف پیوند
  // ایمیل انجام می‌شود و نیازمند ورود قبلی نیست؛ توکن در بدنه درخواست
  // می‌آید، نه در نشانی API. گذرواژه فقط در همین درخواست و به‌صورت هش
  // PBKDF2 ذخیره می‌شود و هرگز در ایمیل یا لاگ نمی‌نشیند.
  if (path === "/api/invitations/preview" && method === "POST") {
    const b = await bodyOf(req);
    const result = await previewInvitation(env.DB, text(b.token, 200));
    if (!result.ok) return json({ error: result.error }, result.status);
    return json({ ok: true, invite: result.invite });
  }
  if (path === "/api/invitations/accept" && method === "POST") {
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return json({ error: "کلید احراز هویت تنظیم نشده است." }, 503);
    const b = await bodyOf(req);
    const password = typeof b.password === "string" ? b.password : "";
    if (password.length < 12 || password.length > 200) return json({ error: "گذرواژه باید دست‌کم ۱۲ نویسه داشته باشد." }, 400);
    const result = await acceptInvitation(env.DB, {
      token: text(b.token, 200),
      username: text(b.username, 64),
      passwordHash: await passwordHash(password)
    });
    if (!result.ok) return json({ error: result.error }, result.status);
    await audit(env.DB, result.user.id, "department_editor_invite_accepted", "user", result.user.id, {
      department: result.invite.department_code, role: result.invite.role_code, username: result.user.username
    });
    const currentActor = await actorOf(new Request(req.url, { headers: { Authorization: "Bearer " + await issue(result.user, env) } }), env);
    const sessionUser = currentActor || result.user;
    const inviteSessionToken = await issue(sessionUser, env);
    return json({ ok: true, user: sessionUser, token: inviteSessionToken, invite: result.invite }, 201, { "set-cookie": sessionCookieHeader(inviteSessionToken) });
  }

  // وضعیت انتشار اینستاگرام @faslsevom برای صفحه «اینستاگرام» در
  // ارتباطات و کانال‌ها. خواندن برای کاربر واردشده پنل است؛ به‌روزرسانی
  // یا با نشست مدیر/سردبیر ارشد انجام می‌شود یا با توکن همگام‌سازی
  // خط لوله انتشار (سرّ INSTAGRAM_SYNC_TOKEN در تنظیمات Worker) تا
  // اجرای بعدی انتشار گروهی بتواند شمارش و وضعیت را تازه کند.
  if (path === "/api/instagram/state" && (method === "GET" || method === "POST")) {
    const instagramState = async () => {
      const account = await env.DB.prepare("SELECT username,status,restricted_since,last_attempt_at,last_attempt_result,last_attempt_slug,note,updated_at FROM instagram_account_state WHERE id=1").first();
      const items = await env.DB.prepare("SELECT ip.slug,ip.title,ip.desk,ip.article_url,ip.status,ip.media_id,ip.published_at,ip.caption_len,ip.last_error,ip.sort_order,ip.updated_at,a.id article_id,a.status article_status,a.desk_id article_desk_id FROM instagram_publications ip LEFT JOIN articles a ON a.slug=ip.slug ORDER BY ip.sort_order ASC, ip.slug ASC").all();
      const rows = items.results || [];
      const counts = { total: rows.length, published: 0, pending: 0, failed: 0 };
      for (const row of rows) if (counts[row.status] !== undefined) counts[row.status]++;
      return { account: account || null, counts, items: rows };
    };
    if (method === "GET") {
      const reader = await actorOf(req, env);
      if (!reader) return json({ error: "برای دسترسی به این بخش باید وارد شوید." }, 401);
      // وضعیت اینستاگرام هم‌خوان با منو: فقط مدیران تحریریه یا دسترسی اعطایی این بخش.
      if (!isEditorialManager(reader) && !(reader.panelAccess || []).includes("instagram")) {
        return json({ error: "وضعیت اینستاگرام فقط در اختیار مدیران تحریریه است." }, 403);
      }
      return json({ ok: true, instagram: await instagramState() });
    }
    const syncToken = req.headers.get("X-Instagram-Sync-Token") || "";
    const syncAuthorized = typeof env.INSTAGRAM_SYNC_TOKEN === "string" && env.INSTAGRAM_SYNC_TOKEN.length >= 24 && await timingSafeEqualStr(syncToken, env.INSTAGRAM_SYNC_TOKEN);
    const writer = syncAuthorized ? null : await actorOf(req, env);
    if (!syncAuthorized && !isEditorialManager(writer)) {
      return json({ error: "به‌روزرسانی وضعیت اینستاگرام فقط با نشست مدیر یا سردبیر ارشد، یا توکن همگام‌سازی خط لوله انتشار ممکن است." }, 403);
    }
    const b = await bodyOf(req);
    const now = stamp();
    const accountIn = b.account && typeof b.account === "object" && !Array.isArray(b.account) ? b.account : null;
    if (accountIn) {
      const status = ["active", "restricted", "unknown"].includes(accountIn.status) ? accountIn.status : "unknown";
      await env.DB.prepare(
        "INSERT INTO instagram_account_state (id,username,status,restricted_since,last_attempt_at,last_attempt_result,last_attempt_slug,note,updated_at) VALUES (1,?,?,?,?,?,?,?,?) " +
        "ON CONFLICT(id) DO UPDATE SET username=excluded.username,status=excluded.status,restricted_since=excluded.restricted_since,last_attempt_at=excluded.last_attempt_at,last_attempt_result=excluded.last_attempt_result,last_attempt_slug=excluded.last_attempt_slug,note=excluded.note,updated_at=excluded.updated_at"
      ).bind(
        text(accountIn.username, 80) || "faslsevom", status,
        text(accountIn.restricted_since, 40) || null,
        text(accountIn.last_attempt_at, 40) || null,
        text(accountIn.last_attempt_result, 500) || null,
        text(accountIn.last_attempt_slug, 200) || null,
        text(accountIn.note, 500) || null, now
      ).run();
    }
    const itemsIn = Array.isArray(b.items) ? b.items.slice(0, 200) : [];
    let upserted = 0;
    for (const item of itemsIn) {
      if (!item || typeof item !== "object") continue;
      const slug = text(item.slug, 200);
      const title = text(item.title, 500);
      const status = ["published", "pending", "failed"].includes(item.status) ? item.status : null;
      if (!slug || !title || !status) continue;
      const captionLen = Number.isInteger(item.caption_len) && item.caption_len >= 0 ? item.caption_len : null;
      const sortOrder = Number.isInteger(item.sort_order) ? item.sort_order : 0;
      await env.DB.prepare(
        "INSERT INTO instagram_publications (slug,title,desk,article_url,status,media_id,published_at,caption_len,last_error,sort_order,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?) " +
        "ON CONFLICT(slug) DO UPDATE SET title=excluded.title,desk=excluded.desk,article_url=excluded.article_url,status=excluded.status,media_id=excluded.media_id,published_at=excluded.published_at,caption_len=excluded.caption_len,last_error=excluded.last_error,sort_order=excluded.sort_order,updated_at=excluded.updated_at"
      ).bind(
        slug, title, text(item.desk, 80) || null, text(item.article_url, 500) || null, status,
        text(item.media_id, 80) || null, text(item.published_at, 40) || null,
        captionLen, text(item.last_error, 500) || null, sortOrder, now
      ).run();
      upserted++;
    }
    if (writer) await audit(env.DB, writer.id, "instagram_state_updated", "instagram", "faslsevom", { items: upserted, account: Boolean(accountIn) });
    return json({ ok: true, upserted, instagram: await instagramState() });
  }

  const attachmentDownloadMatch = path.match(/^\/api\/articles\/([^/]+)\/attachments\/([^/]+)\/download$/);
  if (attachmentDownloadMatch && (method === "GET" || method === "HEAD")) {
    const articleId = decodeURIComponent(attachmentDownloadMatch[1]);
    const attachmentId = decodeURIComponent(attachmentDownloadMatch[2]);
    const att = await env.DB.prepare("SELECT att.id,att.file_name,att.mime_type,att.byte_size,a.status AS article_status,a.author_id,a.desk_id FROM article_attachments att JOIN articles a ON a.id=att.article_id WHERE att.id=? AND att.article_id=?").bind(attachmentId,articleId).first().catch(()=>null);
    if (!att) return json({error:"فایل پیوست پیدا نشد."},404);
    if (!["published","corrected"].includes(att.article_status)) {
      const reader = await actorOf(req, env);
      const allowed = reader && (isSeniorManager(reader) || isEditorialManager(reader) || hasRole(reader,["desk_editor"]) || (reader.departmentDeskIds||[]).includes(att.desk_id) || att.author_id===reader.id);
      if (!allowed) return json({error:"این فایل پیوست هنوز منتشر نشده است."},403);
    }
    const chunks = await env.DB.prepare("SELECT file_data FROM article_attachment_chunks WHERE attachment_id=? ORDER BY chunk_index").bind(attachmentId).all();
    const parts=(chunks.results||[]).map(r=>r.file_data instanceof ArrayBuffer?new Uint8Array(r.file_data):new Uint8Array(r.file_data||[]));
    const total=parts.reduce((n,x)=>n+x.length,0);
    const bytes=new Uint8Array(total); let off=0; for(const part of parts){bytes.set(part,off);off+=part.length}
    const safeName=String(att.file_name||"attachment").replace(/["\r\n]/g,"_");
    return new Response(method==="HEAD"?null:bytes,{status:200,headers:{"content-type":att.mime_type||"application/octet-stream","content-length":String(total),"content-disposition":"attachment; filename*=UTF-8''"+encodeURIComponent(safeName),"cache-control":"private, no-store","x-content-type-options":"nosniff"}});
  }
  const webhookResponse = await financeWebhookFetch(req, env);
  if (webhookResponse) return webhookResponse;

  const actor = await actorOf(req, env);
  if (!actor) return json({ error: "برای دسترسی به این بخش باید وارد شوید." }, 401);
  if (actor.roleSelectionRequired && path !== "/api/auth/me" && path !== "/api/auth/logout") {
    return json({ error: "با کدام نقش وارد می‌شوید؟ نخست نقش ورود را انتخاب کنید.", code: "ROLE_SELECTION_REQUIRED", role_options: actor.roleOptions || [] }, 409);
  }
  // بازرس فقط پنل تحریریه را می‌بیند و خبر خودش را ارسال می‌کند؛
  // بخش‌های مدیریتی و فنی (کاربران، تنظیمات، مالی، تیکت مدیریتی،
  // کانال‌ها، منابع، تحلیل و ساختار سازمانی) برای او بسته است.
  const auditorRestricted = isInspector(actor) && !isEditorialManager(actor);
  // مدیر مالی به‌تنهایی فقط مالی، پیشخوان و تیکت خودش را دارد؛ بخش افزوده فقط با
  // دسترسی بخشی یا نقش دیگری که مدیر ارشد اعطا کند باز می‌شود.
  const financeOnly = (actor.roles || []).length === 1 && hasRole(actor, ["finance_manager"]);
  if (financeOnly) {
    const grantedSection = panelSectionForPath(path);
    const allowed = path.startsWith("/api/finance") || path.startsWith("/api/members") || path.startsWith("/api/tickets") ||
      path === "/api/auth/me" || path === "/api/auth/logout" || path === "/api/auth/change-password" ||
      (grantedSection && (actor.panelAccess || []).includes(grantedSection));
    if (!allowed) return json({ error: "دسترسی مدیر مالی به بخش‌های مالی محدود است؛ دسترسی بیشتر را مدیر ارشد اعطا می‌کند." }, 403);
  }
  if (auditorRestricted) {
    // مسیرهای شخصی مالی (مطالب و هزینه خودش) از گیت بازرس مستثناست؛ بقیه مالی بسته است.
    const personalFinance = isPersonalFinancePath(path, method);
    const blockedPrefixes = [...(hasRole(actor, ["finance_manager"]) || personalFinance ? [] : ["/api/finance"]), "/api/tickets/admin", "/api/users", "/api/invitations", "/api/roles", "/api/analytics", "/api/instagram", "/api/telegram", "/api/sources", "/api/assignments", "/api/editorial-review", "/api/members/export"];
    if (blockedPrefixes.some(prefix => path.startsWith(prefix)) || (path === "/api/members" && method === "GET") || (path.startsWith("/api/desks") && method !== "GET")) {
      return json({ error: "این بخش مدیریتی یا فنی برای بازرس بسته است." }, 403);
    }
  }
  if (path.startsWith("/api/members")) return memberFetch(req, env, actor);
  if (path.startsWith("/api/finance")) return financeFetch(req, env, actor);
  if (path.startsWith("/api/tickets")) return ticketsFetch(req, env, actor);
  // دسترسی هر بخش، مجوز اقدام را نیز در سمت سرور کنترل می‌کند.
  // مدیر ارشد از این محدودیت‌های بخشی مستثناست؛ نقش‌های دیگر همچنان تابع مجوزهای صریح‌اند.
  const scopedSection = panelSectionForPath(path);
  if (scopedSection && actor.panelAccess.includes(scopedSection) && !isSeniorManager(actor)) {
    const scopedAction = await panelActionForRequest(req, path, scopedSection);
    if (!panelPermissionGranted(actor, scopedSection, scopedAction)) {
      return json({ error: "برای انجام این اقدام در این بخش مجوز ندارید.", section: scopedSection, action: scopedAction }, 403);
    }
  }
  // دسترسی بخشی و مجوز هر اقدام در این لایه کنترل می‌شود؛ نقش‌ها همچنان مستقل‌اند.
  if (path === "/api/final-approval/reject" && method === "POST") {
    // رد آنی از فهرست «منتظر تأیید انتشار» (دستور شهرام): یک لمس،
    // بدون پنجره تأیید؛ مورد همان لحظه از فهرست کنار می‌رود.
    const global = isEditorialManager(actor) || hasRole(actor, ["desk_editor"]);
    const deptIds = actor.departmentDeskIds || [];
    if (!canUseWorkflows(actor)) return json({ error: "اجازه رد سوژه را ندارید." }, 403);
    const b = await bodyOf(req);
    const articleId = text(b.article_id, 80) || null;
    const queueId = text(b.queue_id, 80) || null;
    const workflowId = text(b.workflow_id, 80) || null;
    if (!articleId && !queueId && !workflowId) return json({ error: "مورد منتظر تأیید انتشار مشخص نیست." }, 400);
    if (!global) {
      if (!articleId) return json({ error: "رد این مورد فقط در اختیار سردبیر یا مدیر است." }, 403);
      const row = await env.DB.prepare("SELECT a.desk_id,a.author_id,si.created_by AS story_created_by FROM articles a LEFT JOIN story_ideas si ON si.id=a.story_idea_id WHERE a.id=?").bind(articleId).first();
      if (!row) return json({ error: "مورد منتظر تأیید انتشار پیدا نشد." }, 404);
      if (!deptIds.includes(row.desk_id) && row.author_id !== actor.id && row.story_created_by !== actor.id) return json({ error: "این خبر خارج از دپارتمان یا پرونده‌های شماست." }, 403);
    }
    const result = await closeAwaitingApprovalItem(env, {
      articleId, queueId, workflowId, actorId: actor.id,
      reason: "سوژه در فهرست منتظر تأیید انتشار رد شد."
    });
    if (!result.ok) return json({ error: result.error }, result.status || 409);
    return json({ ok: true, status: "rejected", message: "سوژه رد شد و از فهرست منتظر تأیید انتشار کنار رفت.", closed: result.closed });
  }
  if (path === "/api/admin/ai-usage" && method === "GET") {
    if (!hasRole(actor, ["admin","media_manager"])) return json({ error: "این گزارش فقط در اختیار مدیر سامانه یا مدیر رسانه است." }, 403);
    const tehranParts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tehran", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(new Date()).reduce((out, part) => { if (part.type !== "literal") out[part.type] = part.value; return out; }, {});
    const offset = 210 * 60 * 1000;
    const todayStart = new Date(Date.UTC(Number(tehranParts.year), Number(tehranParts.month)-1, Number(tehranParts.day))-offset).toISOString();
    const monthStart = new Date(Date.UTC(Number(tehranParts.year), Number(tehranParts.month)-1, 1)-offset).toISOString();
    const usageRows = await env.DB.prepare(
      "SELECT COALESCE(json_extract(details_json,'$.provider'),'unknown') provider, COALESCE(json_extract(details_json,'$.model'),'unknown') model, COALESCE(json_extract(details_json,'$.task'),'default') task, COUNT(*) calls, SUM(CASE WHEN created_at>=? THEN 1 ELSE 0 END) today_calls, SUM(CASE WHEN created_at>=? THEN 1 ELSE 0 END) month_calls, SUM(CASE WHEN json_extract(details_json,'$.input_tokens') IS NOT NULL THEN CAST(json_extract(details_json,'$.input_tokens') AS INTEGER) ELSE 0 END) input_tokens, SUM(CASE WHEN json_extract(details_json,'$.output_tokens') IS NOT NULL THEN CAST(json_extract(details_json,'$.output_tokens') AS INTEGER) ELSE 0 END) output_tokens, SUM(CASE WHEN created_at>=? THEN COALESCE(CAST(json_extract(details_json,'$.estimated_cost_usd') AS REAL),0) ELSE 0 END) today_cost, SUM(CASE WHEN created_at>=? THEN COALESCE(CAST(json_extract(details_json,'$.estimated_cost_usd') AS REAL),0) ELSE 0 END) month_cost, SUM(COALESCE(CAST(json_extract(details_json,'$.estimated_cost_usd') AS REAL),0)) total_cost, SUM(CASE WHEN json_extract(details_json,'$.fallback_used')=1 THEN 1 ELSE 0 END) fallback_calls, SUM(CASE WHEN json_extract(details_json,'$.estimated_cost_usd') IS NULL THEN 1 ELSE 0 END) unpriced_calls, MIN(created_at) first_seen FROM audit_logs WHERE action='ai_usage_recorded' AND entity_type='ai_request' GROUP BY provider,model,task ORDER BY total_cost DESC,calls DESC LIMIT 100"
    ).bind(todayStart,monthStart,todayStart,monthStart).all();
    const rows = usageRows.results || [];
    const aiSettings = await env.DB.prepare("SELECT gemini_enabled, claude_enabled, groq_enabled FROM ai_provider_settings WHERE id=1").first()
      .catch(() => env.DB.prepare("SELECT gemini_enabled, claude_enabled FROM ai_provider_settings WHERE id=1").first().catch(() => null));
    const totals = rows.reduce((out,row) => {
      for (const key of ["calls","today_calls","month_calls","input_tokens","output_tokens","today_cost","month_cost","total_cost","fallback_calls","unpriced_calls"]) out[key] += Number(row[key] || 0);
      if (row.first_seen && (!out.first_seen || row.first_seen < out.first_seen)) out.first_seen = row.first_seen;
      return out;
    }, {calls:0,today_calls:0,month_calls:0,input_tokens:0,output_tokens:0,today_cost:0,month_cost:0,total_cost:0,fallback_calls:0,unpriced_calls:0,first_seen:null});
    return json({ok:true,period:{today_start:todayStart,month_start:monthStart,timezone:"Asia/Tehran"},config:{
      provider:"gemini",
      fallback_provider:"groq",
      routing_order:["gemini","groq","cloudflare"],
      claude_manual_only:true,
      groq_configured:Boolean(env.GROQ_API_KEY),
      gemini_enabled:aiSettings ? Number(aiSettings.gemini_enabled)===1 : true,
      groq_enabled:aiSettings && aiSettings.groq_enabled!==undefined && aiSettings.groq_enabled!==null ? Number(aiSettings.groq_enabled)===1 : true,
      claude_enabled:aiSettings ? Number(aiSettings.claude_enabled)===1 : true,
      default_model:"gemini-3.6-flash",
      groq_model:text(env.GROQ_MODEL,100)||"qwen/qwen3.8-27b",
      writing_model:text(env.FABLEAI_WRITING_MODEL,100)||"claude-sonnet-5-6",
      analysis_model:text(env.FABLEAI_ANALYSIS_MODEL,100)||"claude-opus-5-6",spend_limit_usd:Number(env.FABLEAI_SPEND_CAP_USD)>0?Number(env.FABLEAI_SPEND_CAP_USD):50,hourly_guard_usd:Number(env.FABLEAI_HOURLY_ESTIMATED_CAP_USD)>0?Number(env.FABLEAI_HOURLY_ESTIMATED_CAP_USD):3
    },totals,breakdown:rows});
  }
  if (path === "/api/admin/technical-restore/export" && method === "GET") {
    if (!hasRole(actor, ["admin"])) return json({ error: "دریافت نسخه پشتیبان فنی فقط در اختیار مدیر سامانه است." }, 403);
    const rows = await env.DB.prepare("SELECT id,category,config_json,source,created_at,created_by FROM technical_config_snapshots WHERE category='ai_provider_settings' ORDER BY created_at DESC LIMIT 500").all();
    const current = await env.DB.prepare("SELECT gemini_enabled,claude_enabled,groq_enabled,updated_at FROM ai_provider_settings WHERE id=1").first();
    return json({ok:true,format:"fasl3-technical-settings-backup",version:1,exported_at:new Date().toISOString(),scope:"ai_provider_settings",current:current?{gemini_enabled:Number(current.gemini_enabled)===1,claude_enabled:Number(current.claude_enabled)===1,groq_enabled:Number(current.groq_enabled)===1,updated_at:current.updated_at}:null,snapshots:(rows.results||[]).map(x=>({...x,config:(()=>{try{return JSON.parse(x.config_json)}catch{return null}})()}))});
  }
  if (path === "/api/admin/technical-restore" && method === "GET") {
    if (!hasRole(actor, ["admin"])) return json({ error: "بازگردانی تنظیمات فنی فقط در اختیار مدیر سامانه است." }, 403);
    const tehranToday = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const requestedDate = String(url.searchParams.get("date") || tehranToday);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate) || Number.isNaN(Date.parse(requestedDate + "T00:00:00Z"))) return json({ error: "تاریخ انتخاب‌شده معتبر نیست." }, 400);
    const current = await env.DB.prepare("SELECT gemini_enabled, claude_enabled, groq_enabled FROM ai_provider_settings WHERE id=1").first()
      .catch(() => null);
    if (!current) return json({ error: "تنظیمات موتورهای هوش مصنوعی هنوز در پایگاه داده ثبت نشده است." }, 404);
    // Fallback checkpoint: opening the recovery center also guarantees one
    // technical snapshot for the current Tehran day if cron delivery is delayed.
    const todayTehran = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    const todaySnapshot = await env.DB.prepare("SELECT id FROM technical_config_snapshots WHERE category='ai_provider_settings' AND source='daily-snapshot' AND substr(datetime(created_at,'+3 hours','+30 minutes'),1,10)=? LIMIT 1").bind(todayTehran).first();
    if (!todaySnapshot) await env.DB.prepare("INSERT INTO technical_config_snapshots (id,category,config_json,source,created_at,created_by) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(),"ai_provider_settings",JSON.stringify({gemini_enabled:Number(current.gemini_enabled)===1,claude_enabled:Number(current.claude_enabled)===1,groq_enabled:Number(current.groq_enabled)===1}),"daily-snapshot",new Date().toISOString(),actor.id).run();
    const existing = await env.DB.prepare("SELECT id FROM technical_config_snapshots WHERE category='ai_provider_settings' LIMIT 1").first().catch(() => null);
    if (!existing) {
      await env.DB.prepare("INSERT INTO technical_config_snapshots (id,category,config_json,source,created_at,created_by) VALUES (?,?,?,?,?,?)")
        .bind(crypto.randomUUID(),"ai_provider_settings",JSON.stringify({gemini_enabled:Number(current.gemini_enabled)===1,claude_enabled:Number(current.claude_enabled)===1,groq_enabled:Number(current.groq_enabled)===1}),"initial-baseline",new Date().toISOString(),actor.id).run();
    }
    // تاریخ انتخابی در تقویم پنل، روز تهران است؛ پایان روز تهران برابر 20:29:59.999 UTC است.
    const endOfDay = new Date(Date.parse(requestedDate + "T00:00:00Z") + 20*60*60*1000 + 29*60*1000 + 59999).toISOString();
    const history = await env.DB.prepare("SELECT id,source,created_at,created_by FROM technical_config_snapshots WHERE category='ai_provider_settings' AND created_at<=? ORDER BY created_at DESC LIMIT 100")
      .bind(endOfDay).all();
    const selected = history.results?.[0] || null;
    let selectedConfig = null;
    if (selected) {
      const row = await env.DB.prepare("SELECT config_json FROM technical_config_snapshots WHERE id=?").bind(selected.id).first();
      try { selectedConfig = JSON.parse(row?.config_json || "null"); } catch {}
    }
    return json({ ok:true, date:requestedDate, scope:"ai_provider_settings", history:history.results||[], selected:selected?{...selected,config:selectedConfig}:null,
      current:{gemini_enabled:Number(current.gemini_enabled)===1,claude_enabled:Number(current.claude_enabled)===1,groq_enabled:Number(current.groq_enabled)===1},
      limitations:["فقط وضعیت روشن/خاموش موتورهای هوش مصنوعی قابل بازگردانی است.","کلیدهای محرمانه، نسخه کد Worker، طرح پایگاه داده و محتوای خبری تغییر نمی‌کنند.","برای تاریخ‌های پیش از فعال‌شدن ثبت نسخه‌ها، سابقه قابل بازیابی وجود ندارد."] });
  }
  if (path === "/api/admin/technical-restore" && method === "POST") {
    if (!hasRole(actor, ["admin"])) return json({ error: "بازگردانی تنظیمات فنی فقط در اختیار مدیر سامانه است." }, 403);
    const body = await req.json().catch(() => ({}));
    if (!body.snapshot_id || body.confirm !== "بازگردانی تنظیمات فنی") return json({ error: "برای اجرای بازگردانی، نسخه و عبارت تأیید باید ارسال شود." }, 400);
    const target = await env.DB.prepare("SELECT config_json,created_at FROM technical_config_snapshots WHERE id=? AND category='ai_provider_settings'").bind(String(body.snapshot_id)).first();
    if (!target) return json({ error: "نسخه انتخاب‌شده پیدا نشد." }, 404);
    let config;
    try { config=JSON.parse(target.config_json); } catch { return json({ error: "اطلاعات نسخه انتخاب‌شده سالم نیست." }, 422); }
    const validFlag = value => value===true || value===false || value===0 || value===1 || value==="0" || value==="1";
    if (![config?.gemini_enabled,config?.claude_enabled,config?.groq_enabled].every(validFlag)) return json({ error: "ساختار نسخه انتخاب‌شده معتبر نیست." }, 422);
    config = {gemini_enabled:config.gemini_enabled===true || Number(config.gemini_enabled)===1,claude_enabled:config.claude_enabled===true || Number(config.claude_enabled)===1,groq_enabled:config.groq_enabled===true || Number(config.groq_enabled)===1};
    const current = await env.DB.prepare("SELECT gemini_enabled, claude_enabled, groq_enabled FROM ai_provider_settings WHERE id=1").first();
    if (!current) return json({ error: "تنظیمات فعلی پیدا نشد." }, 404);
    const now = new Date().toISOString();
    await env.DB.prepare("INSERT INTO technical_config_snapshots (id,category,config_json,source,created_at,created_by) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(),"ai_provider_settings",JSON.stringify({gemini_enabled:Number(current.gemini_enabled)===1,claude_enabled:Number(current.claude_enabled)===1,groq_enabled:Number(current.groq_enabled)===1}),"pre-restore-safety",now,actor.id).run();
    await env.DB.prepare("UPDATE ai_provider_settings SET gemini_enabled=?,claude_enabled=?,groq_enabled=?,updated_at=?,updated_by=? WHERE id=1")
      .bind(config.gemini_enabled?1:0,config.claude_enabled?1:0,config.groq_enabled?1:0,now,actor.id).run();
    await env.DB.prepare("INSERT INTO technical_config_snapshots (id,category,config_json,source,created_at,created_by) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(),"ai_provider_settings",JSON.stringify(config),"restored-from:"+String(body.snapshot_id),now,actor.id).run();
    return json({ok:true,message:"تنظیمات فنی انتخاب‌شده بازگردانی شد. نسخه قبلی نیز برای بازگشت اضطراری نگهداری شد.",restored_at:target.created_at,settings:config});
  }
  if (path === "/api/admin/ai-provider-settings" && method === "POST") {
    if (!hasRole(actor, ["admin"])) return json({ error: "تغییر موتورهای هوش مصنوعی فقط در اختیار مدیر سامانه است." }, 403);
    const body = await req.json().catch(() => ({}));
    if (typeof body.gemini_enabled !== "boolean" || typeof body.claude_enabled !== "boolean") return json({ error: "وضعیت موتورها باید مشخص شود." }, 400);
    const groqEnabled = typeof body.groq_enabled === "boolean" ? body.groq_enabled : true;
    // Claude انتخابی دستی است و خاموش‌کردن Gemini/Groq هرگز آن را
    // خودکار نمی‌کند؛ جایگزین خودکار پایانی Workers AI می‌ماند.
    const settingsNow = new Date().toISOString();
    const previousSettings = await env.DB.prepare("SELECT gemini_enabled, claude_enabled, groq_enabled FROM ai_provider_settings WHERE id=1").first().catch(() => null);
    if (previousSettings) await env.DB.prepare("INSERT INTO technical_config_snapshots (id,category,config_json,source,created_at,created_by) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(),"ai_provider_settings",JSON.stringify({gemini_enabled:Number(previousSettings.gemini_enabled)===1,claude_enabled:Number(previousSettings.claude_enabled)===1,groq_enabled:Number(previousSettings.groq_enabled)===1}),"settings-change-before",settingsNow,actor.id).run();
    await env.DB.prepare("INSERT INTO ai_provider_settings (id, gemini_enabled, claude_enabled, groq_enabled, updated_at, updated_by) VALUES (1, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET gemini_enabled=excluded.gemini_enabled, claude_enabled=excluded.claude_enabled, groq_enabled=excluded.groq_enabled, updated_at=excluded.updated_at, updated_by=excluded.updated_by")
      .bind(body.gemini_enabled ? 1 : 0, body.claude_enabled ? 1 : 0, groqEnabled ? 1 : 0, settingsNow, actor.id).run();
    await env.DB.prepare("INSERT INTO technical_config_snapshots (id,category,config_json,source,created_at,created_by) VALUES (?,?,?,?,?,?)")
      .bind(crypto.randomUUID(),"ai_provider_settings",JSON.stringify({gemini_enabled:body.gemini_enabled,claude_enabled:body.claude_enabled,groq_enabled:groqEnabled}),"settings-change-after",settingsNow,actor.id).run();
    return json({ ok: true, settings: { gemini_enabled: body.gemini_enabled, groq_enabled: groqEnabled, claude_enabled: body.claude_enabled, claude_manual_only: true, routing_order: ["gemini", "groq", "cloudflare"] } });
  }
  if (path === "/api/analytics/summary" && method === "GET") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor"])) return json({ error: "گزارش تحلیل سایت فقط در اختیار مدیران مجاز است." }, 403);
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
  if (path === "/api/dashboard/selected-process" && method === "GET") {
    if (!canReadEditorial(actor) && !(actor.panelAccess || []).includes("dashboard")) return json({ error: "اجازه دسترسی به پیشخوان تحریریه را ندارید." }, 403);
    const ids=actor.departmentDeskIds||[],global=isEditorialManager(actor)||hasRole(actor,["desk_editor","auditor"]);
    const scope=(ids.length&&!global)?{kind:"desks",ids}:(isEditorialContributor(actor)&&!global)?{kind:"own",userId:actor.id}:{kind:"all"};
    const items=await listSelectedProcess(env,actor,scope);
    const totals=await selectedProcessTotals(env,scope);
    return json({items,active_count:totals.active_count,total_count:totals.total_count,shown_count:items.length,truncated:totals.total_count>items.length});
  }
  if (path === "/api/dashboard/summary" && method === "GET") {
    // هم‌خوان با منو: ۲۴ نقش تحریریه یا دسترسی اعطایی پیشخوان؛ مالی/فنی/کارمند رد.
    if (!canReadEditorial(actor) && !(actor.panelAccess || []).includes("dashboard")) return json({ error: "اجازه دسترسی به پیشخوان تحریریه را ندارید." }, 403);
    const ids=actor.departmentDeskIds||[],global=isEditorialManager(actor)||hasRole(actor,["desk_editor","auditor"]);
    // شمارنده رادار باید دقیقاً همان فهرست فعال بانک سوژه باشد
    // (/api/radar/items?active=1): تازه‌های ۴۸ ساعت اخیرِ واجد شرایط
    // (امتیاز دست‌کم ۷۵، دپارتمان و ترجمه آماده) و انتخاب‌شده‌های
    // منتشرنشده. شمارش همه ردیف‌های status='new' عددی کهنه و گمراه‌کننده
    // می‌داد (۱٬۴۵۵) که با فهرست مقصد نمی‌خواند.
    // آمار منتشرشده همه بخش‌ها و دپارتمان‌ها برای همه نقش‌های تحریریه یکسان
    // است؛ محدودیت دپارتمان فقط روی شمارنده‌های کاری خود کاربر می‌ماند.
    const publishedByDeskSql="SELECT id,code,title,published_count FROM (SELECT d.id,d.code,d.title,COUNT(a.id) published_count,CASE d.code WHEN 'rights' THEN 1 WHEN 'society' THEN 2 WHEN 'education-public' THEN 3 WHEN 'economy' THEN 4 WHEN 'multimedia' THEN 5 WHEN 'world' THEN 6 WHEN 'daily-report' THEN 7 WHEN 'other' THEN 8 ELSE 9 END sort_order FROM desks d LEFT JOIN articles a ON a.desk_id=d.id AND a.status IN ('published','corrected') AND COALESCE(a.content_type,'news')='news' WHERE d.is_active=1 AND d.code IN ('rights','society','education-public','economy','multimedia','world','daily-report','other') GROUP BY d.id,d.code,d.title UNION ALL SELECT '__articles__','articles','مقالات',COUNT(*),9 FROM articles WHERE status IN ('published','corrected') AND content_type='article') ORDER BY sort_order,title";
    const radarActiveWhere="(i.status='new' OR (i.status='promoted' AND i.story_idea_id IS NOT NULL AND EXISTS (SELECT 1 FROM story_ideas six WHERE six.id=i.story_idea_id AND six.status IN ('new','reviewing')) AND NOT EXISTS (SELECT 1 FROM articles ax WHERE ax.story_idea_id=i.story_idea_id) AND NOT EXISTS (SELECT 1 FROM publication_workflows wx WHERE wx.radar_item_id=i.id AND wx.mode='automatic') AND NOT EXISTS (SELECT 1 FROM editorial_review_queue qx WHERE qx.radar_item_id=i.id AND qx.status IN ('published','rejected')))) AND COALESCE(NULLIF(i.published_at,''),i.discovered_at) >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-48 hours')";
        // شمارنده «منتظر تأیید انتشار» فقط مطلب آماده انتشار است؛ مورد
    // ناقص/صفر واژه/بدون پرونده در پروسه تولید می‌ماند و شمرده نمی‌شود.
    const awaitingReadyCount=async(scopeSql,binds)=>{
      const rows=(await env.DB.prepare("SELECT a.*,qq.reason AS queue_reason FROM articles a LEFT JOIN editorial_review_queue qq ON qq.article_id=a.id AND (qq.status='manager_review' OR (qq.status='awaiting_fact_check' AND qq.classification='standard')) WHERE a.status NOT IN ('published','corrected','archived') AND (a.status='approved' OR EXISTS (SELECT 1 FROM publication_workflows w WHERE w.article_id=a.id AND w.status IN ('waiting_user','waiting_manager','ready_to_publish')) OR qq.id IS NOT NULL)"+scopeSql).bind(...binds).all()).results||[];
      const seen=new Set();let count=0;
      for(const row of rows){if(seen.has(row.id))continue;seen.add(row.id);
        if(publishReadyAssessment(row,{legalBlock:await legalAnglePublishBlock(row),queueReason:row.queue_reason}).ready)count++;}
      return {count};
    };
if(ids.length&&!global){const q=ids.map(()=>"?").join(",");
      const aiMap={"rights":"citizenship","society":"society","education-public":"education","economy":"business","multimedia":"multimedia","world":"international","other":"other"},aiCodes=(actor.departmentDeskCodes||[]).map(x=>aiMap[x]).filter(Boolean),aiMarks=aiCodes.map(()=>"?").join(",");
      const radarSql="SELECT COUNT(*) count FROM radar_items i JOIN radar_sources s ON s.id=i.source_id WHERE "+radarActiveWhere+" AND (s.desk_id IN ("+q+")"+(aiMarks?" OR i.ai_desk_code IN ("+aiMarks+")":"")+")";
      const [p,d,r,i,ra,a,by,mr,ap]=await Promise.all([
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('published','corrected') AND desk_id IN ("+q+")").bind(...ids).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status='draft' AND desk_id IN ("+q+")").bind(...ids).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('fact_check','editing','seo_review','approved') AND desk_id IN ("+q+")").bind(...ids).first(),
        // پرونده سوژه در انتظار تصمیم: فقط تازه و در حال بررسی؛ تأییدشده و
        // ارجاع‌شده در مسیر تولیدند و نباید با این کارت قاطی شوند.
        env.DB.prepare("SELECT COUNT(*) count FROM story_ideas WHERE status IN ('new','reviewing') AND desk_id IN ("+q+")").bind(...ids).first(),
        env.DB.prepare(radarSql).bind(...ids,...aiCodes).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM assignments WHERE desk_id IN ("+q+") AND status IN ('assigned','accepted','in_progress','submitted','revision_requested')").bind(...ids).first(),
        env.DB.prepare(publishedByDeskSql).all(),
        env.DB.prepare("SELECT COUNT(*) count FROM editorial_review_queue qq LEFT JOIN articles aa ON aa.id=qq.article_id LEFT JOIN radar_items ri ON ri.id=qq.radar_item_id LEFT JOIN radar_sources rs ON rs.id=ri.source_id WHERE qq.status='manager_review' AND (aa.id IS NULL OR aa.status NOT IN ('published','corrected','archived')) AND (aa.desk_id IN ("+q+") OR rs.desk_id IN ("+q+"))").bind(...ids,...ids).first(),
        awaitingReadyCount(" AND a.desk_id IN ("+q+")",ids)
      ]);
      return json({summary:{published:+p.count||0,drafts:+d.count||0,in_review:+r.count||0,open_ideas:+i.count||0,radar_new:+ra.count||0,my_assignments:+a.count||0,manager_review:+mr.count||0,awaiting_publish:+ap.count||0,by_desk:by.results||[],department_only:true}});
    }
    if (isEditorialContributor(actor) && !global) {
      const [p,d,r,i,ra,a,by,ap,mr]=await Promise.all([
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('published','corrected') AND author_id=?").bind(actor.id).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status='draft' AND author_id=?").bind(actor.id).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('fact_check','editing','seo_review','approved') AND author_id=?").bind(actor.id).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM story_ideas WHERE status IN ('new','reviewing') AND (created_by=? OR assigned_editor_id=?)").bind(actor.id,actor.id).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM radar_items i JOIN radar_sources s ON s.id=i.source_id WHERE "+radarActiveWhere).first(),
        env.DB.prepare("SELECT COUNT(*) count FROM assignments WHERE assigned_to=? AND status IN ('assigned','accepted','in_progress','submitted','revision_requested')").bind(actor.id).first(),
        env.DB.prepare(publishedByDeskSql).all(),
        awaitingReadyCount(" AND a.author_id=?",[actor.id]),
        env.DB.prepare("SELECT COUNT(*) count FROM editorial_review_queue qq JOIN articles aa ON aa.id=qq.article_id WHERE qq.status='manager_review' AND aa.author_id=? AND aa.status NOT IN ('published','corrected','archived')").bind(actor.id).first()
      ]);
      return json({summary:{published:+p.count||0,drafts:+d.count||0,in_review:+r.count||0,open_ideas:+i.count||0,radar_new:+ra.count||0,my_assignments:+a.count||0,manager_review:+mr.count||0,awaiting_publish:+ap.count||0,by_desk:by.results||[],own_only:true}});
    }
    const [published,drafts,review,ideas,radar,assignments,deskCounts,managerReview,awaitingPublish]=await Promise.all([
      env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('published','corrected')").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status='draft'").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM articles WHERE status IN ('fact_check','editing','seo_review','approved')").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM story_ideas WHERE status IN ('new','reviewing')").first(),
      env.DB.prepare("SELECT COUNT(*) count FROM radar_items i JOIN radar_sources s ON s.id=i.source_id WHERE "+radarActiveWhere).first(),
      env.DB.prepare("SELECT COUNT(*) count FROM assignments WHERE assigned_to=? AND status IN ('assigned','accepted','in_progress','submitted','revision_requested')").bind(actor.id).first(),
      env.DB.prepare(publishedByDeskSql).all(),
      env.DB.prepare("SELECT COUNT(*) count FROM editorial_review_queue qq LEFT JOIN articles aa ON aa.id=qq.article_id WHERE qq.status='manager_review' AND (aa.id IS NULL OR aa.status NOT IN ('published','corrected','archived'))").first(),
      awaitingReadyCount("",[])
    ]);
    const aiAlerts=isEditorialManager(actor)?await listAiCapAlerts(env):[];
    const aiProviderStatus=isEditorialManager(actor)?await listAiProviderStatus(env):[];
    return json({summary:{published:+published.count||0,drafts:+drafts.count||0,in_review:+review.count||0,open_ideas:+ideas.count||0,radar_new:+radar.count||0,my_assignments:+assignments.count||0,manager_review:+managerReview.count||0,awaiting_publish:+awaitingPublish.count||0,by_desk:deskCounts.results||[],ai_alerts:aiAlerts,ai_provider_status:aiProviderStatus}});
  }
    if (path === "/api/auth/change-password" && method === "POST") {
    const b = await bodyOf(req), current = typeof b.current_password === "string" ? b.current_password : "", next = typeof b.new_password === "string" ? b.new_password : "";
    if (next.length < 12 || next.length > 200) return json({ error: "گذرواژه جدید باید دست‌کم ۱۲ نویسه داشته باشد." },400);
    const row = await env.DB.prepare("SELECT password_hash FROM users WHERE id=?").bind(actor.id).first();
    if (!row || !(await passwordMatches(current,row.password_hash))) return json({ error: "گذرواژه فعلی صحیح نیست." },401);
    await env.DB.prepare("UPDATE users SET password_hash=?,updated_at=? WHERE id=?").bind(await passwordHash(next),stamp(),actor.id).run();
    await audit(env.DB,actor,"password_changed","user",actor.id);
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
      await audit(env.DB,actor,"editorial_message_sent","message",id,{recipient_id:peer});return json({ok:true,message:{id,sender_id:actor.id,recipient_id:peer,body,created_at:created}},201);
    }
    const peer=text(url.searchParams.get("with"),80);if(!peer||peer===actor.id)return json({error:"مخاطب گفت‌وگو معتبر نیست."},400);
    const allowed=global?await env.DB.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(peer).first():ids.length?await env.DB.prepare("SELECT u.id FROM users u WHERE u.id=? AND u.status='active' AND (EXISTS(SELECT 1 FROM org_unit_members m JOIN org_units o ON o.id=m.org_unit_id WHERE m.user_id=u.id AND o.linked_desk_id IN ("+ids.map(()=>"?").join(",")+")) OR EXISTS(SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.code IN ('admin','media_manager','chief_editor')))").bind(peer,...ids).first():null;
    if(!allowed)return json({error:"این همکار در فهرست مجاز گفت‌وگوی شما نیست."},403);
    const rows=await env.DB.prepare("SELECT id,sender_id,recipient_id,body,created_at,read_at FROM editorial_messages WHERE (sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?) ORDER BY created_at DESC LIMIT 100").bind(actor.id,peer,peer,actor.id).all();
    await env.DB.prepare("UPDATE editorial_messages SET read_at=? WHERE sender_id=? AND recipient_id=? AND read_at IS NULL").bind(stamp(),peer,actor.id).run();
    return json({messages:(rows.results||[]).reverse()});
  }

  if (path === "/api/roles" && method === "GET") {
    if (!hasRole(actor, ["admin", "media_manager", "chief_editor", "desk_editor"])) return json({ error: "اجازه دسترسی ندارید." }, 403);
    const rows = await env.DB.prepare("SELECT id,code,title FROM roles WHERE code IN (" +
      MAIN_ROLE_CODES.map(() => "?").join(",") + ")").bind(...MAIN_ROLE_CODES).all();
    return json({ roles: sortMainRoles(rows.results || []) });
  }
  // مدیریت دعوت‌نامه دبیران و مدیران: فقط مدیر ارشد.
  // دستور مدیر سایت (۲۳ آذر ۱۴۰۵): تا دستور صریح او هیچ ایمیلی ارسال
  // نمی‌شود. ساخت دعوت و ساخت پیوند تازه هرگز ایمیل نمی‌فرستد و فقط
  // پیوند قابل‌کپی می‌دهد. ارسال ایمیل اقدام جداگانه «send-email» است و
  // تا وقتی پرچم INVITE_EMAIL_SENDING_ENABLED روی Worker دقیقاً "true"
  // نشده، در سرور هم قفل است (نه فقط در رابط پنل).
  if (path === "/api/invitations" && (method === "GET" || method === "POST")) {
    if (!hasRole(actor, ["admin","media_manager"])) return json({ error: "فقط مدیر سامانه یا مدیر رسانه می‌تواند دعوت‌نامه را مدیریت کند." }, 403);
    if (method === "GET") {
      return json({
        ok: true, invitations: await listInvitations(env.DB),
        email_configured: emailConfigured(env),
        email_sending_enabled: inviteEmailSendingEnabled(env)
      });
    }
    const b = await bodyOf(req);
    const displayName = text(b.display_name, 120), email = text(b.email, 254).toLowerCase();
    const departmentCode = text(b.department_code || b.unit_code, 80), roleCode = text(b.role_code, 80);
    if (!displayName || !emailOK(email) || !departmentCode) {
      return json({ error: "نام، ایمیل معتبر و سمت/دپارتمان لازم است." }, 400);
    }
    if (["managing-director","auditor-office"].includes(departmentCode) && !hasRole(actor, ["media_manager"]))
      return json({ error: "تعیین نقش مدیران فقط با مدیر رسانه است." }, 403);
    const created = await createInvitation(env.DB, {
      displayName, email, departmentCode, roleCode: roleCode || null, invitedBy: actor.id
    });
    if (!created.ok) return json({ error: created.error }, created.status);
    const inviteUrl = (text(env.PUBLIC_SITE_URL, 200) || "https://faslesevom.ir").replace(/\/+$/, "") + "/panel/invite/" + created.token;
    await audit(env.DB, actor, "department_editor_invite_created", "user_invitation", created.invite.id, {
      email, department: departmentCode, role: created.invite.role_code, email_status: created.invite.email_status
    });
    return json({
      ok: true, invite: created.invite, invite_url: inviteUrl,
      email_sent: false, email_sending_enabled: inviteEmailSendingEnabled(env),
      message: "دعوت ساخته شد و هیچ ایمیلی ارسال نشد؛ ارسال ایمیل تا دستور مدیر سایت غیرفعال است. پیوند دعوت را نگه دارید و فقط وقتی مدیر سایت دستور داد برای گیرنده بفرستید."
    }, 201);
  }
  const inviteAction = path.match(/^\/api\/invitations\/([^/]+)\/(resend|revoke|send-email)$/);
  if (inviteAction && method === "POST") {
    if (!hasRole(actor, ["admin","media_manager"])) return json({ error: "فقط مدیر سامانه یا مدیر رسانه می‌تواند دعوت‌نامه را مدیریت کند." }, 403);
    const inviteId = decodeURIComponent(inviteAction[1]);
    if (inviteAction[2] === "revoke") {
      const revoked = await revokeInvitation(env.DB, inviteId);
      if (!revoked.ok) return json({ error: revoked.error }, revoked.status);
      await audit(env.DB, actor, "department_editor_invite_revoked", "user_invitation", inviteId, {
        email: revoked.invite.email, department: revoked.invite.department_code
      });
      return json({ ok: true, invite: revoked.invite, message: "دعوت لغو شد و پیوند آن دیگر کار نمی‌کند." });
    }
    if (inviteAction[2] === "send-email") {
      // اقدام صریح و جداگانه ارسال ایمیل؛ پیش از دستور مدیر سایت قفل است.
      if (!inviteEmailSendingEnabled(env)) {
        return json({ error: "ارسال ایمیل دعوت تا دستور مدیر سایت غیرفعال است؛ هیچ ایمیلی ارسال نشد." }, 409);
      }
      if (!emailConfigured(env)) {
        return json({ error: "سرویس ایمیل (Resend) هنوز پیکربندی نشده است؛ هیچ ایمیلی ارسال نشد." }, 409);
      }
      // توکن خام ذخیره نمی‌شود، پس برای ایمیل پیوند تازه ساخته می‌شود و
      // پیوند قبلی بی‌اعتبار است.
      const rotated = await resendInvitation(env.DB, inviteId);
      if (!rotated.ok) return json({ error: rotated.error }, rotated.status);
      const inviteUrl = (text(env.PUBLIC_SITE_URL, 200) || "https://faslesevom.ir").replace(/\/+$/, "") + "/panel/invite/" + rotated.token;
      const emailResult = await sendInviteEmail(env, {
        email: rotated.invite.email, displayName: rotated.invite.display_name,
        departmentTitle: rotated.invite.department_title, roleTitle: rotated.invite.role_title,
        inviteUrl, expiresAt: rotated.invite.expires_at
      });
      const invite = await markInviteEmailResult(env.DB, inviteId, emailResult);
      await audit(env.DB, actor, "department_editor_invite_email_sent", "user_invitation", inviteId, {
        email: invite.email, department: invite.department_code, email_status: invite.email_status
      });
      return json({
        ok: emailResult.sent, invite, invite_url: inviteUrl, email_sent: emailResult.sent,
        message: emailResult.sent
          ? "دعوت‌نامه به ایمیل گیرنده ارسال شد و پیوند قبلی بی‌اعتبار است."
          : "ارسال ایمیل ناموفق بود؛ پیوند تازه را کپی و دستی برای گیرنده بفرستید. پیوند قبلی بی‌اعتبار است."
      }, emailResult.sent ? 200 : 502);
    }
    // resend = ساخت پیوند تازه بدون ارسال ایمیل.
    const resent = await resendInvitation(env.DB, inviteId);
    if (!resent.ok) return json({ error: resent.error }, resent.status);
    const inviteUrl = (text(env.PUBLIC_SITE_URL, 200) || "https://faslesevom.ir").replace(/\/+$/, "") + "/panel/invite/" + resent.token;
    await audit(env.DB, actor, "department_editor_invite_link_rotated", "user_invitation", inviteId, {
      email: resent.invite.email, department: resent.invite.department_code
    });
    return json({
      ok: true, invite: resent.invite, invite_url: inviteUrl,
      email_sent: false, email_sending_enabled: inviteEmailSendingEnabled(env),
      message: "پیوند تازه ساخته شد و هیچ ایمیلی ارسال نشد؛ پیوند قبلی بی‌اعتبار است."
    });
  }

  if (path === "/api/users" && method === "GET") {
    if (!hasRole(actor, ["admin","media_manager"])) return json({ error: "فقط مدیر سامانه یا مدیر رسانه به فهرست اعضا و کاربران دسترسی دارد." }, 403);
    const us = await env.DB.prepare("SELECT id,display_name,email,username,status,created_at FROM users ORDER BY created_at DESC LIMIT 200").all();
    const rs = await env.DB.prepare("SELECT ur.user_id,r.code,r.title FROM user_roles ur JOIN roles r ON r.id=ur.role_id").all();
    const accessRows = await env.DB.prepare("SELECT user_id,section_code,access_level,actions_json FROM user_panel_access WHERE can_view=1").all();
    const map = new Map(), accessMap = new Map(), accessLevelMap = new Map(), accessPermissionsMap = new Map();
    for (const r of rs.results || []) { if (!map.has(r.user_id)) map.set(r.user_id, []); map.get(r.user_id).push({ code: r.code, title: r.title }); }
    for (const r of accessRows.results || []) {
      if (!accessMap.has(r.user_id)) accessMap.set(r.user_id, []);
      if (!accessLevelMap.has(r.user_id)) accessLevelMap.set(r.user_id, {});
      if (!accessPermissionsMap.has(r.user_id)) accessPermissionsMap.set(r.user_id, {});
      accessMap.get(r.user_id).push(r.section_code);
      accessLevelMap.get(r.user_id)[r.section_code] = r.access_level === "manager" ? "manager" : "standard";
      try { accessPermissionsMap.get(r.user_id)[r.section_code] = JSON.parse(r.actions_json || "{}"); } catch { accessPermissionsMap.get(r.user_id)[r.section_code] = {}; }
    }
    return json({ users: (us.results || []).map(u => ({ ...u, roles: map.get(u.id) || [], panel_access: accessMap.get(u.id) || [], panel_access_levels: accessLevelMap.get(u.id) || {}, panel_access_permissions: accessPermissionsMap.get(u.id) || {} })) });
  }
  const assignRolesMatch = path.match(/^\/api\/users\/([^/]+)\/roles\/assign$/);
  if (assignRolesMatch && method === "POST") {
    if (!hasRole(actor, ["admin","media_manager"])) return json({ error: "فقط مدیر سامانه یا مدیر رسانه می‌تواند نقش اعضا را تغییر دهد." }, 403);
    const userId = decodeURIComponent(assignRolesMatch[1]);
    if (!(await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(userId).first())) return json({ error: "کاربر پیدا نشد." }, 404);
    const b = await bodyOf(req);
    const codes = Array.isArray(b.roles) ? [...new Set(b.roles.map(x => text(x, 40)))] : [text(b.role_code, 40)].filter(Boolean);
    if (!codes.length) return json({ error: "نقش موجود را انتخاب کنید." }, 400);
    if (codes.some(c => !MAIN_ROLE_SET.has(c)))
      return json({ error: "فقط نقش‌های اصلی و مهم قابل تخصیص‌اند." }, 400);
    const MANAGER_CODES = ["admin","managing_director","chief_editor","media_manager","finance_manager","auditor"];
    if (codes.some(c => MANAGER_CODES.includes(c)) && !hasRole(actor, ["media_manager"]))
      return json({ error: "تعیین و افزودن نقش مدیران فقط با مدیر رسانه است." }, 403);
    const rs = await env.DB.prepare("SELECT id,code,title FROM roles WHERE code IN (" + codes.map(() => "?").join(",") + ")").bind(...codes).all();
    if ((rs.results || []).length !== codes.length) return json({ error: "یکی از نقش‌ها معتبر نیست." }, 400);
    for (const role of rs.results) await env.DB.prepare("INSERT OR IGNORE INTO user_roles (user_id,role_id) VALUES (?,?)").bind(userId, role.id).run();
    await audit(env.DB, actor, "user_roles_assigned", "user", userId, { roles: codes });
    const current = await env.DB.prepare("SELECT r.code,r.title FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=? ORDER BY r.title").bind(userId).all();
    const targetUser = await env.DB.prepare("SELECT display_name FROM users WHERE id=?").bind(userId).first();
    return json({ ok: true, roles: current.results || [],
      message: "نقش ثبت شد: " + (targetUser?.display_name || "") + " ـ " +
        (rs.results || []).map(r => r.title).join("، ") });
  }
  const userAccessMatch = path.match(/^\/api\/users\/([^/]+)\/access$/);
  if (userAccessMatch && method === "PATCH") {
    if (!hasRole(actor, ["admin","media_manager"])) return json({ error: "فقط مدیر سامانه یا مدیر رسانه می‌تواند دسترسی پنل اعضا را تغییر دهد." }, 403);
    const userId = decodeURIComponent(userAccessMatch[1]);
    if (!(await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(userId).first())) return json({ error: "کاربر پیدا نشد." }, 404);
    const b = await bodyOf(req);
    const allowedSections = ["dashboard","publication","ideas","radar","articles","factcheck","finalapproval","editorialreview","telegram","instagram","assignments","sources","desks","analytics","organization","chat","members"];
    const accessInput = b.access && typeof b.access === "object" && !Array.isArray(b.access)
      ? b.access
      : Array.isArray(b.sections) ? Object.fromEntries(b.sections.map(section => [section, "standard"])) : null;
    const actionNames = ["view","create","edit","approve","publish","delete","manage"];
    if (!accessInput || Object.entries(accessInput).some(([section, value]) => !allowedSections.includes(section) || !(typeof value === "string" ? ["standard","manager"].includes(value) : value && typeof value === "object" && ["standard","manager"].includes(value.level) && value.actions && typeof value.actions === "object" && !Array.isArray(value.actions) && Object.keys(value.actions).every(k => actionNames.includes(k) && typeof value.actions[k] === "boolean")))) {
      return json({ error: "سطح یا مجوزهای دسترسی بخش‌های انتخاب‌شده معتبر نیست." }, 400);
    }
    const access = Object.fromEntries(Object.entries(accessInput).map(([section,value]) => [section, typeof value === "string" ? { level:value, actions: value === "manager" ? {view:true,create:true,edit:true,approve:true,publish:true,delete:true,manage:true} : {view:true,create:true,edit:true,approve:false,publish:false,delete:false,manage:false} } : {level:value.level,actions:Object.fromEntries(actionNames.map(k=>[k,value.actions[k]===true]))}]));
    const now = stamp(), statements = [env.DB.prepare("DELETE FROM user_panel_access WHERE user_id=?").bind(userId)];
    for (const [section, value] of Object.entries(access)) statements.push(env.DB.prepare("INSERT INTO user_panel_access (user_id,section_code,can_view,access_level,actions_json,updated_by,updated_at) VALUES (?,?,1,?,?,?,?)").bind(userId, section, value.level, JSON.stringify(value.actions), actor.id, now));
    await env.DB.batch(statements);
    await audit(env.DB, actor, "user_panel_access_changed", "user", userId, { access });
    return json({ ok: true, access });
  }
  if (path === "/api/users" && method === "POST") {
    if (!hasRole(actor, ["admin","media_manager"])) return json({ error: "فقط مدیر سامانه یا مدیر رسانه می‌تواند کاربر ایجاد کند." }, 403);
    const b = await bodyOf(req), name = text(b.display_name, 120), email = text(b.email, 254).toLowerCase(), password = typeof b.password === "string" ? b.password : "";
    const codes = Array.isArray(b.roles) ? [...new Set(b.roles.map(x => text(x, 40)))] : [];
    if (!name || !emailOK(email) || password.length < 12 || !codes.length) return json({ error: "نام، ایمیل، گذرواژه حداقل ۱۲ نویسه‌ای و دست‌کم یک نقش لازم است." }, 400);
    if (codes.some(c => !MAIN_ROLE_SET.has(c))) return json({ error: "فقط نقش‌های اصلی و مهم قابل تخصیص‌اند." }, 400);
    if (codes.some(c => ["admin","managing_director","chief_editor","media_manager","finance_manager","auditor"].includes(c)) && !hasRole(actor, ["media_manager"]))
      return json({ error: "تعیین نقش مدیران فقط با مدیر رسانه است." }, 403);
    const rs = await env.DB.prepare("SELECT id,code,title FROM roles WHERE code IN (" + codes.map(() => "?").join(",") + ")").bind(...codes).all();
    if ((rs.results || []).length !== codes.length) return json({ error: "یکی از نقش‌ها معتبر نیست." }, 400);
    const userId = uid();
    await env.DB.prepare("INSERT INTO users (id,display_name,email,password_hash,status) VALUES (?,?,?,?,'active')").bind(userId, name, email, await passwordHash(password)).run();
    for (const r of rs.results) await env.DB.prepare("INSERT INTO user_roles (user_id,role_id) VALUES (?,?)").bind(userId, r.id).run();
    await audit(env.DB, actor, "user_created", "user", userId, { roles: codes });
    return json({ ok: true, user: { id: userId, display_name: name, email, status: "active", roles: codes }, message: "نقش ثبت شد: " + name + " ـ " + rs.results.map(r => r.title).join("، ") }, 201);
  }
  const um = path.match(/^\/api\/users\/([^/]+)\/(roles|status)$/);
  if (um && method === "PATCH") {
    if (!hasRole(actor, ["admin","media_manager"])) return json({ error: "فقط مدیر سامانه یا مدیر رسانه می‌تواند کاربران را تغییر دهد." }, 403);
    const userId = decodeURIComponent(um[1]), kind = um[2];
    const exists = await env.DB.prepare("SELECT id FROM users WHERE id=?").bind(userId).first();
    if (!exists) return json({ error: "کاربر پیدا نشد." }, 404);
    const b = await bodyOf(req);
    if (kind === "status") {
      if (!["active","suspended","invited"].includes(b.status)) return json({ error: "وضعیت کاربر معتبر نیست." }, 400);
      if (userId === actor.id && b.status !== "active") return json({ error: "نمی‌توانید حساب خودتان را غیرفعال کنید." }, 400);
      await env.DB.prepare("UPDATE users SET status=?,updated_at=? WHERE id=?").bind(b.status, stamp(), userId).run();
      await audit(env.DB, actor, "user_status_changed", "user", userId, { status: b.status });
      return json({ ok: true });
    }
    const codes = Array.isArray(b.roles) ? [...new Set(b.roles.map(x => text(x, 40)))] : [];
    if (!codes.length || (userId === actor.id && hasRole(actor,["admin"]) && !codes.includes("admin")) || (userId === actor.id && hasRole(actor,["media_manager"]) && !codes.includes("media_manager"))) return json({ error: "حداقل یک نقش لازم است و نمی‌توانید نقش مدیر خود را حذف کنید." }, 400);
    if (codes.some(c => !MAIN_ROLE_SET.has(c))) return json({ error: "فقط نقش‌های اصلی و مهم قابل تخصیص‌اند." }, 400);
    const beforeRows = await env.DB.prepare("SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=?").bind(userId).all();
    const beforeCodes = (beforeRows.results || []).map(r => r.code);
    const managerCodes = ["admin","managing_director","chief_editor","media_manager","finance_manager","auditor"];
    if (managerCodes.some(c => codes.includes(c) !== beforeCodes.includes(c)) && !hasRole(actor, ["media_manager"]))
      return json({ error: "تعیین نقش مدیران فقط با مدیر رسانه است." }, 403);
    const rs = await env.DB.prepare("SELECT id,code,title FROM roles WHERE code IN (" + codes.map(() => "?").join(",") + ")").bind(...codes).all();
    if ((rs.results || []).length !== codes.length) return json({ error: "یکی از نقش‌ها معتبر نیست." }, 400);
    await env.DB.prepare("DELETE FROM user_roles WHERE user_id=? AND role_id IN (SELECT id FROM roles WHERE code IN (" + MAIN_ROLE_CODES.map(() => "?").join(",") + "))").bind(userId, ...MAIN_ROLE_CODES).run();
    for (const r of rs.results) await env.DB.prepare("INSERT OR IGNORE INTO user_roles (user_id,role_id) VALUES (?,?)").bind(userId, r.id).run();
    await audit(env.DB, actor, "user_roles_changed", "user", userId, { roles: codes });
    const targetUser = await env.DB.prepare("SELECT display_name FROM users WHERE id=?").bind(userId).first();
    return json({ ok: true, roles: codes, message: "نقش ثبت شد: " + (targetUser?.display_name || "") + " ـ " + rs.results.map(r => r.title).join("، ") });
  }

  if (path === "/api/desks" && method === "GET") {
    const rows = await env.DB.prepare("SELECT id,code,title,description,is_active,created_at FROM desks WHERE is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world','daily-report') ORDER BY CASE code WHEN 'rights' THEN 1 WHEN 'society' THEN 2 WHEN 'education-public' THEN 3 WHEN 'economy' THEN 4 WHEN 'multimedia' THEN 5 WHEN 'world' THEN 6 WHEN 'daily-report' THEN 7 WHEN 'daily-report' THEN 7 END").all();
    return json({ desks: rows.results || [] });
  }
  if (path === "/api/desks" && method === "POST") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor"])) return json({ error: "اجازه ایجاد دپارتمان خبری ندارید." }, 403);
    return json({ error: "ساختار خبری فصل سوم فقط شامل هفت دپارتمان مصوب است و افزودن دپارتمان جدید مجاز نیست." }, 409);
    const b = await bodyOf(req), code = text(b.code, 40).toLowerCase().replace(/[^a-z0-9_-]/g, ""), title = text(b.title, 120), desc = text(b.description, 500);
    if (!code || !title) return json({ error: "کد و عنوان بخش خبری الزامی است." }, 400);
    const deskId = uid();
    await env.DB.prepare("INSERT INTO desks (id,code,title,description) VALUES (?,?,?,?)").bind(deskId, code, title, desc || null).run();
    await audit(env.DB, actor, "desk_created", "desk", deskId, { code, title });
    return json({ ok: true, desk: { id: deskId, code, title, description: desc, is_active: 1 } }, 201);
  }
  const dm = path.match(/^\/api\/desks\/([^/]+)$/);
  if (dm && method === "PATCH") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor"])) return json({ error: "اجازه ویرایش بخش خبری ندارید." }, 403);
    const deskId = decodeURIComponent(dm[1]);
    const old = await env.DB.prepare("SELECT id,code,title,description,is_active FROM desks WHERE id=?").bind(deskId).first();
    if (!old) return json({ error: "دپارتمان خبری پیدا نشد." }, 404);
    if (!["rights","society","education-public","economy","multimedia","world","daily-report"].includes(old.code)) return json({ error: "این دپارتمان خارج از ساختار هفت‌گانه فصل سوم است." }, 409);
    const b = await bodyOf(req), title = b.title === undefined ? old.title : text(b.title, 120);
    const desc = b.description === undefined ? old.description : text(b.description, 500);
    const active = b.is_active === undefined ? old.is_active : ([true,1].includes(b.is_active) ? 1 : ([false,0].includes(b.is_active) ? 0 : -1));
    if (!title || active < 0) return json({ error: "عنوان یا وضعیت دپارتمان معتبر نیست." }, 400);
    if (active !== 1 || title !== old.title) return json({ error: "نام و وضعیت هفت دپارتمان مصوب ثابت است." }, 409);
    await env.DB.prepare("UPDATE desks SET title=?,description=?,is_active=? WHERE id=?").bind(title, desc || null, active, deskId).run();
    await audit(env.DB, actor, "desk_updated", "desk", deskId, { title, is_active: active });
    return json({ ok: true });
  }

  if (path === "/api/story-ideas" && method === "GET") {
    if (!canReadEditorial(actor) && !(actor.panelAccess || []).includes("ideas")) return json({ error: "اجازه دسترسی به سوژه‌ها را ندارید." }, 403);
    const limit=Math.min(Math.max(Number(url.searchParams.get("limit")||50),1),100),offset=Math.max(0,Math.min(Number(url.searchParams.get("offset")||0),100000)),status=text(url.searchParams.get("status"),30),desk=text(url.searchParams.get("desk_id"),80);
    let sql="SELECT s.id,s.title,s.summary,s.desk_id,s.target_type,s.production_format,d.title desk_title,s.status,s.priority,s.source_url,s.created_by,s.assigned_editor_id,s.created_at,s.updated_at,(SELECT a.id FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_id,(SELECT a.status FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_status,(SELECT a.author_id FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_author_id FROM story_ideas s LEFT JOIN desks d ON d.id=s.desk_id AND d.is_active=1";
    const where=[],values=[],ids=actor.departmentDeskIds||[];
    // status=open یعنی پرونده‌های در انتظار تصمیم (تازه و در حال بررسی)؛
    // همان تعریف کارت نمای کلی تحریریه.
    if(status==="open")where.push("s.status IN ('new','reviewing')");else if(status){where.push("s.status=?");values.push(status)}else where.push("s.status NOT IN ('rejected','archived')");if(desk==="__articles__")where.push("s.target_type='article'");else if(desk){where.push("s.desk_id=?");values.push(desk)}
    if(ids.length&&!isEditorialManager(actor)&&!hasRole(actor,["desk_editor","auditor"])){where.push("s.desk_id IN ("+ids.map(()=>"?").join(",")+")");values.push(...ids)}
    else if(isEditorialContributor(actor)&&!hasRole(actor,["desk_editor"])){where.push("(s.created_by=? OR s.assigned_editor_id=?)");values.push(actor.id,actor.id)}
    const whereSql=where.length?" WHERE "+where.join(" AND "):"";const countRow=await env.DB.prepare("SELECT COUNT(*) total FROM story_ideas s"+whereSql).bind(...values).first();sql+=whereSql+" ORDER BY s.created_at DESC LIMIT ? OFFSET ?";values.push(limit,offset);
    const rows=await env.DB.prepare(sql).bind(...values).all();return json({story_ideas:rows.results||[],total:Number(countRow?.total||0),limit,offset});
  }
    if (path === "/api/story-ideas" && method === "POST") {
    // ساخت سوژه برای غیرتحریریه و بازرس بسته است؛ ۲۳ نقش تولیدی آزادند.
    if (!canSelectSubject(actor)) return json({ error: "اجازه ساخت سوژه را ندارید." }, 403);
    const b = await bodyOf(req), title = text(b.title, 240), summary = text(b.summary, 3000), rawDeskId = text(b.desk_id, 80), targetType = rawDeskId==="__articles__" ? "article" : "news", deskId = targetType==="article" ? "" : rawDeskId;
    const priority = Number(b.priority ?? 3), sourceUrl = text(b.source_url, 1000);
    if (!title || !Number.isInteger(priority) || priority < 1 || priority > 5) return json({ error: "عنوان و اولویت معتبر الزامی است." }, 400);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world','daily-report')") .bind(deskId).first())) return json({ error: "فقط یکی از هفت دپارتمان خبری فصل سوم قابل انتخاب است." }, 400);
    const deptIds=actor.departmentDeskIds||[];
    if(isDepartmentEditor(actor)&&!isEditorialManager(actor)&&(!deskId||!deptIds.includes(deskId)))return json({error:"دبیر فقط می‌تواند سوژه را به دپارتمان منصوب‌شده خود متصل کند."},403);
    const storyId = uid();
    const productionFormat = normalizeProductionFormat(b.production_format);
    await env.DB.prepare("INSERT INTO story_ideas (id,title,summary,desk_id,target_type,priority,source_url,created_by,production_format) VALUES (?,?,?,?,?,?,?,?,?)").bind(storyId, title, summary || null, deskId || null, targetType, priority, sourceUrl || null, actor.id, productionFormat).run();
    await audit(env.DB, actor, "story_idea_created", "story_idea", storyId, { title, desk_id: deskId || null, production_format: productionFormat });
    return json({ ok: true, story_idea: { id: storyId, title, summary, desk_id: deskId || null, target_type: targetType, production_format: productionFormat, priority, status: "new" } }, 201);
  }
  const sm = path.match(/^\/api\/story-ideas\/([^/]+)$/);
  if (sm && method === "GET") {
    const storyId=decodeURIComponent(sm[1]);
    const story=await env.DB.prepare("SELECT s.id,s.title,s.summary,s.desk_id,s.target_type,s.production_format,d.title desk_title,s.status,s.priority,s.source_url,s.created_by,s.assigned_editor_id,s.created_at,s.updated_at,(SELECT a.id FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_id,(SELECT a.title FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_title,(SELECT a.status FROM articles a WHERE a.story_idea_id=s.id ORDER BY a.updated_at DESC LIMIT 1) article_status,(SELECT i.id FROM radar_items i WHERE i.story_idea_id=s.id ORDER BY i.discovered_at DESC LIMIT 1) radar_item_id,(SELECT w.status FROM publication_workflows w WHERE w.story_idea_id=s.id AND w.mode='automatic' ORDER BY w.created_at DESC LIMIT 1) workflow_status,(SELECT w.current_step FROM publication_workflows w WHERE w.story_idea_id=s.id AND w.mode='automatic' ORDER BY w.created_at DESC LIMIT 1) workflow_step,(SELECT w.id FROM publication_workflows w WHERE w.story_idea_id=s.id AND w.mode='automatic' ORDER BY w.created_at DESC LIMIT 1) workflow_id,(SELECT json_extract(w.input_json,'$.stop_reason') FROM publication_workflows w WHERE w.story_idea_id=s.id AND w.mode='automatic' ORDER BY w.created_at DESC LIMIT 1) workflow_stop_reason,(SELECT json_extract(w.input_json,'$.stop_code') FROM publication_workflows w WHERE w.story_idea_id=s.id AND w.mode='automatic' ORDER BY w.created_at DESC LIMIT 1) workflow_stop_code,(SELECT w.created_at FROM publication_workflows w WHERE w.story_idea_id=s.id AND w.mode='automatic' ORDER BY w.created_at DESC LIMIT 1) workflow_created_at,(SELECT w.updated_at FROM publication_workflows w WHERE w.story_idea_id=s.id AND w.mode='automatic' ORDER BY w.created_at DESC LIMIT 1) workflow_updated_at FROM story_ideas s LEFT JOIN desks d ON d.id=s.desk_id AND d.is_active=1 WHERE s.id=?").bind(storyId).first();
    if(!story)return json({error:"سوژه پیدا نشد."},404);
    const ids=actor.departmentDeskIds||[],global=isEditorialManager(actor)||hasRole(actor,["desk_editor","auditor"]);
    if(!canReadEditorial(actor))return json({error:"اجازه مشاهده این سوژه را ندارید."},403);
    if(!global&&!ids.includes(story.desk_id)&&story.created_by!==actor.id&&story.assigned_editor_id!==actor.id)return json({error:"اجازه مشاهده این سوژه را ندارید."},403);
    return json({story_idea:story});
  }
  if (sm && method === "DELETE") {
    // حذف سوژه از هر صفحه (دستور شهرام): پرونده، گردش، صف و قلم رادار
    // بسته می‌شوند و خبر پیوندخورده از مسیر حذف خبر می‌رود تا منتشرشده
    // از سایت خارج و برای سابقه مالی بایگانی شود؛ مجوز در سرور است.
    const ids=actor.departmentDeskIds||[],global=isEditorialManager(actor)||hasRole(actor,["desk_editor"]);
    if(!canSelectSubject(actor))return json({error:"اجازه حذف سوژه را ندارید."},403);
    const storyId=decodeURIComponent(sm[1]);
    const old=await env.DB.prepare("SELECT id,title,status,desk_id,created_by,assigned_editor_id FROM story_ideas WHERE id=?").bind(storyId).first();
    if(!old)return json({error:"سوژه پیدا نشد."},404);
    if(!global&&!ids.includes(old.desk_id)&&old.created_by!==actor.id&&old.assigned_editor_id!==actor.id)return json({error:"این سوژه خارج از دپارتمان یا پرونده‌های شماست."},403);
    const linked=await env.DB.prepare("SELECT id,status FROM articles WHERE story_idea_id=? ORDER BY updated_at DESC LIMIT 1").bind(storyId).first();
    if(linked){
      const result=await deletePublishedArticle(env,actor,linked.id);
      if(!result.ok)return json({error:result.error},result.status||409);
    }
    const nowIso=stamp(),reason="سوژه به دستور کاربر از پنل حذف شد.";
    await env.DB.prepare("UPDATE publication_workflows SET status='cancelled',current_step='حذف سوژه',input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code','SUBJECT_DELETED'),updated_at=? WHERE story_idea_id=? AND status NOT IN ('completed','cancelled')").bind(reason,nowIso,storyId).run();
    await env.DB.prepare("UPDATE editorial_review_queue SET status='rejected',reason=?,decision_at=?,decision_note=?,updated_at=? WHERE radar_item_id IN (SELECT id FROM radar_items WHERE story_idea_id=?) AND status IN ('awaiting_fact_check','manager_review','approved','blocked')").bind(reason,nowIso,reason,nowIso,storyId).run();
    await env.DB.prepare("UPDATE radar_items SET status='dismissed' WHERE story_idea_id=? AND status IN ('new','reviewing','promoted')").bind(storyId).run();
    const closedIdea=await env.DB.prepare("UPDATE story_ideas SET status='archived',updated_at=? WHERE id=? AND status<>'published'").bind(nowIso,storyId).run();
    if(Number(closedIdea.meta?.changes||0)===0&&old.status!=="archived")return json({error:"حذف سوژه در سرور ثبت نشد؛ دوباره تلاش کنید."},409);
    await audit(env.DB,actor,"story_idea_deleted","story_idea",storyId,{title:old.title,previous_status:old.status,desk_id:old.desk_id,article_id:linked?.id||null});
    return json({ok:true,deleted:true,id:storyId,status:"archived"});
  }
  if (sm && method === "PATCH") {
    const ids=actor.departmentDeskIds||[],global=isEditorialManager(actor)||hasRole(actor,["desk_editor"]);
    if(!canSelectSubject(actor))return json({error:"اجازه تغییر سوژه را ندارید."},403);
    const storyId=decodeURIComponent(sm[1]),old=await env.DB.prepare("SELECT id,status,priority,desk_id,target_type,production_format,created_by,assigned_editor_id FROM story_ideas WHERE id=?").bind(storyId).first();
    if(!old)return json({error:"سوژه پیدا نشد."},404);
    if(!global&&!ids.includes(old.desk_id)&&old.created_by!==actor.id&&old.assigned_editor_id!==actor.id)return json({error:"این سوژه خارج از دپارتمان یا پرونده‌های شماست."},403);
    const b = await bodyOf(req), allowed = ["new","reviewing","approved","assigned","rejected","published","archived"];
    const status = b.status === undefined ? old.status : b.status, priority = b.priority === undefined ? old.priority : Number(b.priority);
    const rawDeskId = b.desk_id === undefined ? (old.target_type==="article" ? "__articles__" : old.desk_id) : text(b.desk_id, 80); const targetType = rawDeskId==="__articles__" ? "article" : "news"; const deskId = targetType==="article" ? (old.desk_id || null) : (rawDeskId || null);
    if (!allowed.includes(status) || !Number.isInteger(priority) || priority < 1 || priority > 5) return json({ error: "وضعیت یا اولویت معتبر نیست." }, 400);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world','daily-report')") .bind(deskId).first())) return json({ error: "فقط یکی از هفت دپارتمان خبری فصل سوم قابل انتخاب است." }, 400);
    // سوژه ردشده مستقیم وارد تولید نمی‌شود؛ نخست باید به بررسی بازگردانده شود.
    if (old.status === "rejected" && status === "approved") return json({ error: "این سوژه رد شده است؛ برای تولید، نخست آن را به بررسی بازگردانید." }, 409);
    const productionFormat = normalizeProductionFormat(b.production_format || old.production_format);
    // انتخاب قالب تولید در پرونده سوژه خودِ دستور تولید است: اگر دبیر قالب را
    // عوض کند (مثلاً خبر به گزارش تحلیلی) تولید همان لحظه شروع می‌شود و
    // منتظر تغییر جداگانه وضعیت به «تأییدشده» نمی‌ماند؛ وگرنه سوژه در
    // «در حال بررسی» می‌ماند و هیچ گزارشی ساخته نمی‌شود.
    const formatChanged = productionFormat !== normalizeProductionFormat(old.production_format);
    const effectiveStatus = formatChanged && ["new","reviewing"].includes(status) ? "approved" : status;
    await env.DB.prepare("UPDATE story_ideas SET status=?,priority=?,desk_id=?,target_type=?,production_format=?,updated_at=? WHERE id=?").bind(effectiveStatus, priority, deskId, targetType, productionFormat, stamp(), storyId).run();
    await audit(env.DB, actor, status === "rejected" && old.status !== "rejected" ? "story_idea_rejected" : "story_idea_updated", "story_idea", storyId, { status, previous_status: old.status, priority, desk_id: deskId, production_format: productionFormat });
    // تأیید سوژه در پرونده سوژه باید همان لحظه تولید خبر را شروع کند؛
    // پیش‌تر فقط وضعیت عوض می‌شد و هیچ تولیدی آغاز نمی‌شد و کاربر پیامی نمی‌دید.
    let production = null;
    if (effectiveStatus === "approved") {
      const linked = await env.DB.prepare("SELECT id FROM radar_items WHERE story_idea_id=? ORDER BY discovered_at DESC LIMIT 1").bind(storyId).first();
      if (linked) {
        try {
          const selection = await startRadarSubjectSelection(env, {
            radarItemId: linked.id, selectedFrom: "panel", channel: "site", actor,
            productionFormat,
            input: { auto_publish: false, publication_mode: "after_verification", scheduled_publish_at: null, production_format: productionFormat }
          });
          if (selection.shouldStartDraft) {
            const task = (async () => {
              const handoff = await beginRadarSubjectDrafting(env, { workflowId: selection.workflowId, radarItemId: selection.radarItemId });
              if (handoff.started) {
                const { runDrafts } = await import("./drafts.js");
                await runDrafts(env, { radarItemId: selection.radarItemId, workflowId: selection.workflowId });
              }
            })().catch(async error => {
              console.error("Story-idea approval drafting failed", selection.radarItemId, String(error?.message || error).slice(0, 220));
              await env.DB.prepare("UPDATE publication_workflows SET status='failed',current_step='تدوین خبر',input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code','AI_DRAFT_FAILED'),updated_at=? WHERE id=? AND status='in_progress'")
                .bind("تولید خبر با خطا متوقف شد: " + String(error?.message || error).slice(0, 220) + "؛ بازیابی خودکار دقیقه‌ای دوباره تلاش می‌کند.", stamp(), selection.workflowId).run().catch(() => {});
            });
            if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
          }
          production = { started: selection.shouldStartDraft || ["in_progress","waiting_user","waiting_manager","completed"].includes(selection.status), status: selection.status, workflow_id: selection.workflowId, radar_item_id: selection.radarItemId, production_format: productionFormat, already_selected: !selection.shouldStartDraft };
        } catch (error) {
          // دسته ممنوعه یا خطای انتخاب: سوژه تأییدشده نمی‌ماند و علت به کاربر می‌رسد.
          await env.DB.prepare("UPDATE story_ideas SET status=?,updated_at=? WHERE id=?").bind(old.status, stamp(), storyId).run();
          return json({ error: String(error?.message || "شروع تولید خبر انجام نشد.").slice(0, 300), production: { started: false, blocked: true } }, 409);
        }
      } else {
        // سوژه دستی بدون قلم رادار: پرونده تدوین خبر همان لحظه ساخته می‌شود.
        // دسته پیش‌تر ممنوعه وارد تولید می‌شود و انتشارش تأیید مدیر رسانه یا سردبیر می‌خواهد.
        const idea = await env.DB.prepare("SELECT s.title,s.summary,s.desk_id,d.title desk_title,d.code desk_code FROM story_ideas s LEFT JOIN desks d ON d.id=s.desk_id WHERE s.id=?").bind(storyId).first();
        const risk = classifyEditorialRisk({ title: idea?.title || "", summary: idea?.summary || "", deskTitle: idea?.desk_title || "", deskCode: idea?.desk_code || null });
        if (risk.classification === "blocked") {
          await env.DB.prepare("UPDATE story_ideas SET status=?,updated_at=? WHERE id=?").bind(old.status, stamp(), storyId).run();
          return json({ error: risk.reason, production: { started: false, blocked: true } }, 409);
        }
        const existing = await env.DB.prepare("SELECT id,body,status FROM articles WHERE story_idea_id=? ORDER BY updated_at DESC LIMIT 1").bind(storyId).first();
        let manualArticleId = existing?.id || null;
        if (existing) {
          await env.DB.prepare("UPDATE articles SET content_type=?,production_format=?,desk_id=COALESCE(?,desk_id),updated_at=? WHERE id=?").bind(targetType,productionFormat,deskId || idea?.desk_id || null,stamp(),existing.id).run();
        } else {
          manualArticleId = uid();
          const slug = "khabar-" + Date.now().toString(36) + "-" + manualArticleId.slice(0, 6);
          await env.DB.prepare("INSERT INTO articles (id,desk_id,author_id,story_idea_id,title,slug,lead,body,status,content_type,production_format,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
            .bind(manualArticleId, deskId || idea?.desk_id || null, actor.id, storyId, idea?.title || "", slug, idea?.summary || "", "", "draft", targetType, productionFormat, stamp(), stamp()).run();
          await audit(env.DB, actor, "article_created_from_story_idea", "article", manualArticleId, { story_idea_id: storyId });
        }
        // تولید سوژه دستی همان لحظه در سرور آغاز می‌شود و به فراخوان دوم
        // پنل وابسته نیست؛ پژوهش یا پیش‌نویس از ایده دبیر، متن کامل را در
        // همین پرونده می‌سازد و شکست هم با علت و قدم بعدی ثبت می‌شود.
        const manualTask = (async () => {
          const { produceManualSubjectArticle, markManualSubjectWaiting } = await import("./drafts.js");
          try { return await produceManualSubjectArticle(env, manualArticleId); }
          catch (error) {
            const reason = "تولید خودکار سوژه دستی با خطا متوقف شد: " + String(error?.message || error).slice(0, 220) + "؛ قدم بعدی تولید مجدد از همین پرونده یا تکمیل دستی متن است.";
            await markManualSubjectWaiting(env, manualArticleId, reason);
            return { ok: false, error: reason };
          }
        })();
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(manualTask);
        else await manualTask;
        production = { started: true, manual: true, article_id: manualArticleId, production_format: productionFormat, already_selected: Boolean(existing) };
      }
    }
    return json({ ok: true, production });
  }

  if (path === "/api/sources" && method === "GET") {
    if (!canUseWorkflows(actor)) return json({ error: "اجازه دسترسی ندارید." }, 403);
    // بانک منابع فقط نام و صفحه اصلی هر منبع است؛ پیش از نمایش با
    // منابع خبرها و رادار همگام می‌شود تا فهرست همیشه کامل و بی‌تکرار باشد.
    await syncSourceBank(env).catch(() => null);
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 200), 1), 500);
    const rows = await env.DB.prepare("SELECT id,name AS title,source_type,category,homepage_url AS url,domain,created_at FROM source_bank ORDER BY name LIMIT ?").bind(limit).all();
    const countRows = await env.DB.prepare("SELECT category,COUNT(*) count FROM source_bank GROUP BY category").all();
    const counts = Object.fromEntries((countRows.results || []).map((r) => [r.category, r.count]));
    const categories = SOURCE_CATEGORIES.map((c) => ({ ...c, count: counts[c.key] || 0 }));
    return json({ sources: rows.results || [], categories, total: categories.reduce((sum, c) => sum + c.count, 0) });
  }
  if (path === "/api/sources" && method === "POST") {
    if (!canUseWorkflows(actor)) return json({ error: "اجازه ثبت منبع ندارید." }, 403);
    const b = await bodyOf(req), title = text(b.title, 240), type = text(b.source_type || "media", 20), sourceUrl = text(b.url, 1000);
    const requestedCategory = text(b.category || "", 40);
    if (!title || !["official","media","social","document","other"].includes(type)) return json({ error: "نام یا نوع منبع معتبر نیست." }, 400);
    if (requestedCategory && !SOURCE_CATEGORY_KEYS.includes(requestedCategory)) return json({ error: "دسته منبع معتبر نیست." }, 400);
    const domain = sourceDomain(sourceUrl), homepage = homepageUrl(sourceUrl);
    if (!domain || !homepage) return json({ error: "نشانی صفحه اصلی منبع را وارد کنید؛ مثلاً https://example.ir" }, 400);
    const existing = await env.DB.prepare("SELECT id,name,homepage_url FROM source_bank WHERE domain=?").bind(domain).first();
    if (existing) return json({ error: `این منبع قبلاً در بانک منابع ثبت شده است: ${existing.name} (${existing.homepage_url})` }, 409);
    const id = uid();
    const category = requestedCategory || sourceCategory(domain, title, type);
    await env.DB.prepare("INSERT INTO source_bank (id,name,domain,homepage_url,source_type,category,category_manual) VALUES (?,?,?,?,?,?,?)").bind(id,title,domain,homepage,type,category,requestedCategory ? 1 : 0).run();
    await audit(env.DB, actor, "source_bank_created", "source", id, { domain, category });
    return json({ ok: true, source: { id,title,source_type:type,category,url:homepage,domain } }, 201);
  }

  const sourceMatch = path.startsWith("/api/sources/") ? path.slice("/api/sources/".length) : "";
  if (sourceMatch && !sourceMatch.includes("/") && method === "PATCH") {
    if (!isEditorialManager(actor) && !hasRole(actor, ["fact_checker"])) return json({error:"ویرایش ارزیابی اعتبار منبع فقط در اختیار راستی‌آزما یا مدیران تحریریه است."},403);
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
    await env.DB.prepare("UPDATE editorial_review_queue SET status=CASE WHEN classification='manager_review' THEN 'manager_review' ELSE 'awaiting_fact_check' END," + QUEUE_DECISION_RESET + ",updated_at=? WHERE article_id IN (SELECT article_id FROM article_sources WHERE source_id=?) AND status NOT IN ('published','rejected','blocked')").bind(stamp(),sourceId).run();
    await audit(env.DB,actor,"source_verification_updated","source",sourceId,{url:sourceUrl});
    return json({ok:true,id:sourceId,reliability_note:note || null});
  }

  if (sourceMatch && !sourceMatch.includes("/") && method === "DELETE") {
    if (!isEditorialManager(actor)) return json({error:"حذف منبع از بانک منابع فقط در اختیار مدیران تحریریه است."},403);
    const sourceId = decodeURIComponent(sourceMatch);
    const deleted = await env.DB.prepare("DELETE FROM source_bank WHERE id=?").bind(sourceId).run();
    if (!Number(deleted.meta?.changes || 0)) return json({error:"منبع در بانک منابع پیدا نشد."},404);
    await audit(env.DB,actor,"source_bank_deleted","source",sourceId,{});
    return json({ok:true,id:sourceId});
  }
  if (path === "/api/assignments/assignees" && method === "GET") {
    // دستور شهرام (۶ دی ۱۴۰۵): دبیر دپارتمان فقط به خبرنگاران و رابطین
    // استانی سفارش کار می‌دهد و نام خودش و دبیران و مدیران در فهرست
    // گیرندگان او نمی‌آید؛ هیچ‌کس به خودش سفارش کار نمی‌دهد.
    const scope=assignmentScopeOf(actor);
    if (!scope) return json({ error: "فهرست گیرندگان مأموریت فقط برای سردبیر و دبیران است." },403);
    const recipientRoles=assignmentRecipientRoles(actor);
    const rows=await env.DB.prepare(`SELECT u.id,u.display_name,
      GROUP_CONCAT(DISTINCT r.code) role_codes,GROUP_CONCAT(DISTINCT r.code||'='||r.title) role_pairs,
      COALESCE(p.employment_status,'honorary') employment_status,COALESCE(p.is_employee,0) is_employee
      FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id
      LEFT JOIN fin_contributor_profiles p ON p.user_id=u.id
      WHERE u.status='active' AND u.id<>?
      GROUP BY u.id ORDER BY u.display_name`).bind(actor.id).all();
    const assignees=(rows.results||[])
      .map(u=>({...u,roles:String(u.role_codes||"").split(",").filter(Boolean)}))
      .filter(u=>isAssignmentRecipient(actor,u))
      .map(u=>{
        const pairs=String(u.role_pairs||"").split(",").map(x=>{const i=x.indexOf("=");return [x.slice(0,i),x.slice(i+1)]});
        const relevant=pairs.filter(([code])=>recipientRoles.includes(code));
        const provincial=u.roles.some(r=>["provincial_reporter","provincial_coordinator"].includes(r))&&!u.roles.includes("reporter");
        const {role_pairs,roles,...rest}=u;
        return {...rest,
          role_codes:relevant.map(([code])=>code).join(","),
          role_titles:relevant.map(([,title])=>title).join("، "),
          cooperation_type:(u.employment_status==="paid"||u.is_employee)?"professional":"honorary",
          cooperation_label:provincial?"رابط استانی":(u.employment_status==="paid"||u.is_employee)?"خبرنگار حرفه‌ای":"خبرنگار افتخاری"};
      });
    return json({assignees,scope});
  }
  if (path === "/api/assignments" && method === "GET") {
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 50), 1), 100);
    // ارجاع ورودی سردبیر به دپارتمان برای دبیر همان دپارتمان قابل
    // مشاهده است (دستور شهرام، ۶ دی ۱۴۰۵): دبیر ارجاع‌های دپارتمان
    // خودش و سفارش‌های فرستاده/گرفته خودش را می‌بیند، نه دپارتمان دیگر.
    const canSeeAll=(isEditorialManager(actor)||hasRole(actor,["desk_editor"])),ids=actor.departmentDeskIds||[],deptEditor=ids.length>0;
    const base="SELECT a.*,COALESCE(u.display_name,a.assignee_name) assignee_name,b.display_name assigned_by_name,d.title desk_title,s.title story_title FROM assignments a LEFT JOIN users u ON u.id=a.assigned_to LEFT JOIN users b ON b.id=a.assigned_by LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 LEFT JOIN story_ideas s ON s.id=a.story_idea_id";
    const rows=canSeeAll?await env.DB.prepare(base+" ORDER BY a.created_at DESC LIMIT ?").bind(limit).all():deptEditor?await env.DB.prepare(base+" WHERE a.desk_id IN ("+ids.map(()=>"?").join(",")+") OR a.assigned_by=? OR a.assigned_to=? ORDER BY a.created_at DESC LIMIT ?").bind(...ids,actor.id,actor.id,limit).all():await env.DB.prepare(base+" WHERE a.assigned_to=? ORDER BY a.created_at DESC LIMIT ?").bind(actor.id,limit).all();
    return json({ assignments: rows.results || [] });
  }
  if (path === "/api/assignments" && method === "POST") {
    const b = await bodyOf(req), assignedTo = text(b.assigned_to, 80), assigneeName = text(b.assignee_name, 120), brief = text(b.brief, 4000), storyId = text(b.story_idea_id, 80), deskId = text(b.desk_id, 80), dueAt = text(b.due_at, 40);
    const title = text(b.title, 300), province = text(b.province, 80);
    const assigneeType = ["desk_editor","provincial_liaison","reporter","professional_reporter","honorary_reporter"].includes(text(b.assignee_type,40)) ? text(b.assignee_type,40) : "reporter";
    const priority = ["low","normal","high","urgent"].includes(text(b.priority,20)) ? text(b.priority,20) : "normal";
    const globalAssigner=(isEditorialManager(actor)||hasRole(actor,["desk_editor"])), departmentIds=actor.departmentDeskIds||[];
    if (!globalAssigner && (!deskId || !departmentIds.includes(deskId))) return json({ error: "ارجاع مأموریت فقط در دپارتمان منصوب‌شده شما مجاز است." }, 403);
    if ((!assignedTo && !assigneeName) || !brief) return json({ error: "گیرنده مأموریت (کاربر پنل یا نام گیرنده) و شرح مأموریت الزامی است." }, 400);
    if (assigneeType === "provincial_liaison" && !province) return json({ error: "برای رابط استانی، انتخاب استان الزامی است." }, 400);
    if (assignedTo && assignedTo===actor.id) return json({ error: "به خودتان نمی‌توانید سفارش کار بدهید." }, 403);
    if (!globalAssigner && assigneeType==="desk_editor") return json({ error: "دبیر دپارتمان فقط به خبرنگاران و رابطین استانی سفارش کار می‌دهد." }, 403);
    if (assignedTo) {
      const recipientRows=await env.DB.prepare("SELECT r.code FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id WHERE u.id=? AND u.status='active'").bind(assignedTo).all();
      const recipientRoles=(recipientRows.results||[]).map(x=>x.code);
      if (!recipientRoles.length && !(await env.DB.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(assignedTo).first())) return json({ error: "کاربر فعال پیدا نشد." }, 400);
      if (!isAssignmentRecipient(actor,{id:assignedTo,roles:recipientRoles}))
        return json({ error: globalAssigner ? "گیرنده انتخاب‌شده در فهرست گیرندگان مأموریت نیست." : "دبیر دپارتمان فقط به خبرنگاران و رابطین استانی سفارش کار می‌دهد." }, 403);
    }
    if(assignedTo && !globalAssigner){
      const member=await env.DB.prepare("SELECT m.user_id FROM org_unit_members m JOIN org_units o ON o.id=m.org_unit_id WHERE m.user_id=? AND o.is_active=1 AND o.unit_type='editorial' AND o.linked_desk_id=? LIMIT 1").bind(assignedTo,deskId).first();
      if(!member)return json({error:"خبرنگار انتخاب‌شده عضو دپارتمان شما نیست."},403);
    }
    // ارجاع سردبیر به دبیر دپارتمان بدون انتخاب دپارتمان هم به
    // دپارتمان گیرنده می‌نشیند تا دبیر آن را در ارجاع‌های ورودی ببیند.
    let effectiveDeskId = deskId;
    if (!effectiveDeskId && assigneeType === "desk_editor" && assignedTo) {
      const unit = await env.DB.prepare("SELECT o.linked_desk_id FROM org_unit_members m JOIN org_units o ON o.id=m.org_unit_id WHERE m.user_id=? AND o.is_active=1 AND o.unit_type='editorial' AND o.linked_desk_id IS NOT NULL LIMIT 1").bind(assignedTo).first();
      if (unit?.linked_desk_id) effectiveDeskId = unit.linked_desk_id;
    }
    const story = storyId ? await env.DB.prepare("SELECT id,desk_id FROM story_ideas WHERE id=?").bind(storyId).first() : null;
    if (storyId && !story) return json({ error: "سوژه پیدا نشد." }, 400);
    if (!globalAssigner && story && story.desk_id !== deskId) return json({ error: "سوژه خارج از دپارتمان منصوب‌شده شماست." }, 403);
    if (effectiveDeskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world','daily-report')") .bind(effectiveDeskId).first())) return json({ error: "فقط یکی از هفت دپارتمان خبری فصل سوم قابل انتخاب است." }, 400);
    const id = uid();
    await env.DB.prepare("INSERT INTO assignments (id,story_idea_id,desk_id,assigned_to,assigned_by,title,assignee_type,assignee_name,province,priority,brief,due_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,storyId || null,effectiveDeskId || null,assignedTo || null,actor.id,title || null,assigneeType,assigneeName || null,province || null,priority,brief,dueAt || null).run();
    if (storyId) await env.DB.prepare("UPDATE story_ideas SET status='assigned',assigned_editor_id=?,updated_at=? WHERE id=?").bind(actor.id,stamp(),storyId).run();
    await audit(env.DB,actor,"assignment_created","assignment",id,{assigned_to:assignedTo || null,assignee_name:assigneeName || null,assignee_type:assigneeType,province:province || null,priority,story_idea_id:storyId || null});
    return json({ ok:true, assignment:{id,story_idea_id:storyId || null,desk_id:effectiveDeskId || null,assigned_to:assignedTo || null,assignee_name:assigneeName || null,assignee_type:assigneeType,province:province || null,priority,title:title || null,brief,due_at:dueAt || null,status:"assigned"} },201);
  }
  const am = path.match(/^\/api\/assignments\/([^/]+)$/);
  if (am && method === "PATCH") {
    const id = decodeURIComponent(am[1]);
    const old = await env.DB.prepare("SELECT id,assigned_to,desk_id,status FROM assignments WHERE id=?").bind(id).first();
    if (!old) return json({ error: "مأموریت پیدا نشد." },404);
    const editor=(isEditorialManager(actor)||hasRole(actor,["desk_editor"])),deptEditor=(actor.departmentDeskIds||[]).includes(old.desk_id);
    if(!editor&&!deptEditor&&old.assigned_to!==actor.id)return json({error:"اجازه تغییر این مأموریت را ندارید."},403);
    const b = await bodyOf(req), allowedEditor = ["assigned","accepted","in_progress","submitted","revision_requested","completed","cancelled"], allowedReporter = ["accepted","in_progress","submitted"];
    const status = text(b.status,40);
    if (!status || !((editor||deptEditor) ? allowedEditor : allowedReporter).includes(status)) return json({ error: "تغییر وضعیت مجاز نیست." },400);
    await env.DB.prepare("UPDATE assignments SET status=?,updated_at=? WHERE id=?").bind(status,stamp(),id).run();
    await audit(env.DB,actor,"assignment_status_changed","assignment",id,{status});
    return json({ok:true,status});
  }

  if (am && method === "DELETE") {
    const id = decodeURIComponent(am[1]);
    const old = await env.DB.prepare("SELECT id,assigned_by,assigned_to,desk_id,status FROM assignments WHERE id=?").bind(id).first();
    if (!old) return json({ error: "مأموریت پیدا نشد." },404);
    const editor=(isEditorialManager(actor)||hasRole(actor,["desk_editor"])),deptEditor=(actor.departmentDeskIds||[]).includes(old.desk_id);
    if(!editor&&!deptEditor&&old.assigned_by!==actor.id)return json({error:"حذف این مأموریت در اختیار مدیران تحریریه، دبیر همان دپارتمان یا ارجاع‌دهنده آن است."},403);
    await env.DB.prepare("DELETE FROM assignments WHERE id=?").bind(id).run();
    await audit(env.DB,actor,"assignment_deleted","assignment",id,{status:old.status});
    return json({ok:true,id});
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
    await audit(env.DB,actor,"featured_news_updated","featured_news",null,{count:ids.length});
    return json({ok:true,count:ids.length});
  }
  if (path === "/api/articles" && method === "GET") {
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 50),1),100);
    const offset = Math.max(0, Math.min(Number(url.searchParams.get("offset") || 0),100000));
    const status = text(url.searchParams.get("status"),30);
    const requestedDeskId = text(url.searchParams.get("desk_id"),80);
    const searchQuery = normalizeSearchText(text(url.searchParams.get("q"),200));
    if (!canReadEditorial(actor)) return json({error:"اجازه مشاهده مطالب تحریریه را ندارید."},403);
    const globalArticleEditor = isEditorialManager(actor)||hasRole(actor,["desk_editor","seo_editor","fact_checker"]);
    const departmentDeskIds = actor.departmentDeskIds || [];
    // بازرس پنل را می‌بیند (مشاهده همه مطالب) اما ویرایش/حذف/تأیید ندارد.
    const canSeeAll = globalArticleEditor || hasRole(actor,["auditor"]);
    let sql = "SELECT a.id,a.title,a.slug,a.lead,a.body,a.production_format,a.kicker,a.content_type,substr(COALESCE(a.lead,''),1,190) AS lead_excerpt,a.status,a.seo_title,a.meta_description,a.image_url,a.image_alt,a.image_credit,a.image_license,a.image_source_url,"+IMAGE_VISUAL_COLUMNS+",a.desk_id,a.author_id,a.editor_id,a.published_at,a.created_at,a.updated_at,a.manual_draft,a.video_url,(SELECT vu.byte_size FROM article_video_uploads vu WHERE vu.article_id=a.id ORDER BY vu.updated_at DESC LIMIT 1) video_upload_byte_size,(SELECT COUNT(*) FROM article_video_chunks vc WHERE vc.storage_key=(SELECT vu2.storage_key FROM article_video_uploads vu2 WHERE vu2.article_id=a.id ORDER BY vu2.updated_at DESC LIMIT 1)) video_upload_stored_chunks,d.title desk_title,d.code desk_code,COALESCE(NULLIF(a.author_name,''),u.display_name) author_name,a.author_title,q.status editorial_status,q.classification editorial_classification,q.reason editorial_reason,q.decision_note manager_decision_note,(SELECT COUNT(*) FROM editorial_review_comments ec WHERE ec.queue_id=q.id) editorial_comment_count,(SELECT json_extract(w.input_json,'$.stop_reason') FROM publication_workflows w WHERE w.article_id=a.id ORDER BY w.updated_at DESC LIMIT 1) workflow_stop_reason,(SELECT json_extract(w.input_json,'$.regenerate_error') FROM publication_workflows w WHERE w.article_id=a.id ORDER BY w.updated_at DESC LIMIT 1) regenerate_error,(SELECT w.status FROM publication_workflows w WHERE w.article_id=a.id ORDER BY w.updated_at DESC LIMIT 1) workflow_status,(SELECT COUNT(*) FROM article_telegram_deliveries td WHERE td.article_id=a.id AND td.status='sent' AND td.deleted_at IS NULL AND td.telegram_message_id IS NOT NULL) telegram_sent_count,(SELECT COUNT(*) FROM article_telegram_deliveries td WHERE td.article_id=a.id AND td.deleted_at IS NOT NULL) telegram_deleted_count FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 LEFT JOIN users u ON u.id=a.author_id LEFT JOIN editorial_review_queue q ON q.id=(SELECT q2.id FROM editorial_review_queue q2 WHERE q2.article_id=a.id ORDER BY q2.updated_at DESC LIMIT 1)";
    const where=[status==="my_drafts" ? "1=1" : requestedDeskId==="__articles__" ? "a.content_type='article'" : "COALESCE(a.content_type,'news')='news'"], values=[];
    if (status === "my_drafts") { where.push("a.manual_draft=1 AND a.status='draft'"); if (!isSeniorManager(actor)) { where.push("a.author_id=?"); values.push(actor.id); } }
    else if (status === "workflow") { where.push("a.status NOT IN ('published','corrected','archived')"); }
    else if (status === "published_all") { where.push("a.status IN ('published','corrected')"); }
    else if (status) { where.push("a.status=?"); values.push(status); }
    if (searchQuery) {
      const like = "%" + escapeLike(searchQuery) + "%";
      const fields = ["a.title","a.lead","a.body","a.slug","d.title"];
      where.push("(" + fields.map((f)=>sqlNormalized(f) + " LIKE ? ESCAPE '\\'").join(" OR ") + ")");
      values.push(...fields.map(()=>like));
    }
    if (requestedDeskId && requestedDeskId!=="__articles__") { const allowed = canSeeAll || departmentDeskIds.includes(requestedDeskId) || isEditorialContributor(actor); if (!allowed) return json({error:"اجازه مشاهده مطالب این دپارتمان را ندارید."},403); const desk = await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1").bind(requestedDeskId).first(); if (!desk) return json({error:"دپارتمان معتبر نیست."},404); where.push("a.desk_id=?"); values.push(requestedDeskId); }
    if (status === "my_drafts") { /* پیش‌نویس دستی: خود کاربر؛ مدیر ارشد همه را می‌بیند */ }
    else if (!canSeeAll && departmentDeskIds.length) { where.push("a.desk_id IN (" + departmentDeskIds.map(() => "?").join(",") + ")"); values.push(...departmentDeskIds); }
    else if (!canSeeAll) { where.push("a.author_id=?"); values.push(actor.id); }
    const whereSql = where.length ? " WHERE " + where.join(" AND ") : "";
    const countRow = await env.DB.prepare("SELECT COUNT(*) AS total FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1" + whereSql).bind(...values).first();
    sql += whereSql;
    sql += " ORDER BY a.updated_at DESC LIMIT ? OFFSET ?"; values.push(limit,offset);
    const rows = await env.DB.prepare(sql).bind(...values).all();
    const articles=await Promise.all((rows.results||[]).map(async(row)=>{const wordCount=countPublicationWords(row.body||"");const {body:_body,...rest}=row;const minimum=articleMinimumWords(row);const ready=publishReadyAssessment({...row,word_count:wordCount},{legalBlock:await legalAnglePublishBlock(row)});return {...rest,word_count:wordCount,publish_ready:ready.ready,publish_ready_reasons:ready.reasons,incomplete:!row.manual_draft&&wordCount<minimum&&!["published","corrected","archived"].includes(row.status)};}));
    return json({articles,total:Number(countRow&&countRow.total||0),limit,offset});
  }

  // ── بخش مقالات: ساخت دستی و خودکار، انتشار با تأیید تحریریه ──
  const essayMatch = path.match(/^\/api\/essays(?:\/([^/]+)\/(publish))?$/);
  if (essayMatch) {
    const globalEditor = isEditorialManager(actor)||hasRole(actor,["desk_editor"]);
    const deptIds = actor.departmentDeskIds || [];
    if (!canReadEditorial(actor)) return json({error:"اجازه دسترسی به مقالات را ندارید."},403);
    const slugify = (v) => text(v,180).toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-").replace(/^-|-$/g,"");
    const insertEssay = async ({title,lead,body:rawBody,deskId,authorName,authorTitle,referencesText,slug,productionFormat,saveAsDraft}) => {
      const format = normalizeProductionFormat(productionFormat);
      const body = normalizeBodyHtml(rawBody);
      const preDesk = deskId ? await env.DB.prepare("SELECT title,code FROM desks WHERE id=?").bind(deskId).first() : null;
      const preRisk = classifyEditorialRisk({title,lead,body,deskTitle:preDesk?.title || "",deskCode:preDesk?.code || ""});
      if (preRisk.classification === "blocked") return { blocked: true, classification: "blocked", error: preRisk.reason };
      const id = uid();
      const finalSlug = slug || ("article-" + id.slice(0,8));
      const essayStatus = saveAsDraft ? "draft" : "editing";
      await env.DB.prepare("INSERT INTO articles (id,desk_id,author_id,author_name,author_title,references_text,content_type,production_format,title,slug,lead,body,status,manual_draft) VALUES (?,?,?,?,?,?,'article',?,?,?,?,?,?,?)")
        .bind(id,deskId || null,actor.id,authorName || null,authorTitle || null,referencesText || null,format,title,finalSlug,lead || null,body,essayStatus,saveAsDraft?1:0).run();
      await env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,1,?,?,?)")
        .bind(uid(),id,JSON.stringify({title,slug:finalSlug,lead,body,status:essayStatus,content_type:"article"}),actor.id,"نسخه نخست مقاله").run();
      const riskDesk = deskId ? await env.DB.prepare("SELECT title,code FROM desks WHERE id=?").bind(deskId).first() : null;
      const risk = classifyEditorialRisk({title,lead,body,deskTitle:riskDesk?.title || "",deskCode:riskDesk?.code || ""});
      if (!saveAsDraft) await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,?,?,?)")
        .bind(uid(),id,risk.classification,risk.classification==="blocked"?"blocked":risk.classification==="manager_review"?"manager_review":"awaiting_fact_check",risk.reason || "مقاله در انتظار تأیید تحریریه است.").run();
      await audit(env.DB,actor,saveAsDraft?"essay_draft_saved":"essay_created","article",id,{slug:finalSlug});
      return {id,title,slug:finalSlug,lead,body,desk_id:deskId,author_name:authorName || null,author_title:authorTitle || null,references_text:referencesText || null,status:essayStatus,manual_draft:saveAsDraft?1:0,content_type:"article",production_format:format};
    };
    if (method === "GET" && !essayMatch[1]) {
      const rows = await env.DB.prepare("SELECT a.id,a.title,a.slug,a.lead,a.body,a.status,a.desk_id,a.author_id,a.author_name,a.author_title,a.references_text,a.image_url,a.video_url,a.published_at,a.created_at,a.updated_at,a.production_format,a.manual_draft,d.title AS desk_title,d.code AS desk_code FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.content_type='article' ORDER BY a.updated_at DESC LIMIT 100").all();
      // شمار واژه برای دروازه حداقل پنل لازم است؛ بدنه در پاسخ نمی‌ماند.
      const essays=(rows.results || []).filter((r) => globalEditor || isInspector(actor) || deptIds.includes(r.desk_id) || r.author_id === actor.id)
        .map((r)=>{const wordCount=countPublicationWords(r.body||"");const {body:_body,...rest}=r;const minimum=articleMinimumWords(r);return {...rest,word_count:wordCount,incomplete:!r.manual_draft&&Boolean(String(r.body||"").trim())&&wordCount<minimum&&!["published","corrected","archived"].includes(r.status)};});
      return json({essays});
    }
    if (method === "POST" && essayMatch[2] === "publish") {
      const id = decodeURIComponent(essayMatch[1]);
      const essay = await env.DB.prepare("SELECT * FROM articles WHERE id=? AND content_type='article'").bind(id).first();
      if (!essay) return json({error:"مقاله پیدا نشد."},404);
      const canApprove = isEditorialManager(actor) || deptIds.includes(essay.desk_id) || essay.author_id === actor.id;
      if (!canApprove) return json({error:"درخواست انتشار مقاله فقط برای مدیران تحریریه، دبیر همان دپارتمان یا نویسنده مقاله ممکن است."},403);
      const riskDesk = essay.desk_id ? await env.DB.prepare("SELECT title,code FROM desks WHERE id=?").bind(essay.desk_id).first() : null;
      const risk = classifyEditorialRisk({title:essay.title,lead:essay.lead,body:essay.body,deskTitle:riskDesk?.title || "",deskCode:riskDesk?.code || ""});
      if (risk.classification === "blocked") return json({error:risk.reason,classification:"blocked"},409);
      if (risk.formerBanned && !hasRole(actor,["media_manager","chief_editor"])) {
        const q=await env.DB.prepare("SELECT id,chief_decision_by,site_manager_decision_by,dept_editor_approved_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first();
        if(!hasRecordedEditorOrAdminApproval(q||{})){
          if(q)await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,updated_at=? WHERE id=?").bind(FORMER_BANNED_APPROVAL_REASON,stamp(),q.id).run();
          else await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),id,FORMER_BANNED_APPROVAL_REASON).run();
          return json({ok:false,status:"waiting_manager",waiting_for:"editor_or_admin_approval",former_banned:true,message:FORMER_BANNED_APPROVAL_REASON,reason:FORMER_BANNED_APPROVAL_REASON},202);
        }
      }
      if (!(await canPublishDirectly(env, actor, essay.desk_id))) {
        const q=await env.DB.prepare("SELECT id FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first();
        if(q)await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,decision_by=NULL,decision_at=NULL,updated_at=? WHERE id=?").bind(SENIOR_APPROVAL_REASON,stamp(),q.id).run();
        else await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),id,SENIOR_APPROVAL_REASON).run();
        await env.DB.prepare("UPDATE publication_workflows SET status='waiting_manager',current_step='در انتظار تأیید نهایی مدیر ارشد',updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')").bind(stamp(),id).run();
        return json({ok:false,status:"waiting_manager",waiting_for:"senior_manager",message:SENIOR_APPROVAL_REASON,reason:SENIOR_APPROVAL_REASON},202);
      }
      const essayMinimum = essay.production_format === "analytical_report" ? 800 : 250;
      if (!String(essay.title || "").trim() || !String(essay.lead || "").trim() || countPublicationWords(essay.body || "") < essayMinimum)
        return json({error:"برای انتشار مقاله، تیتر، لید و متن دست‌کم " + (essayMinimum === 800 ? "۸۰۰" : "۲۵۰") + " واژه لازم است."},409);
      const essayLegalBlock = await legalAnglePublishBlock(essay);
      if (essayLegalBlock) return json({error:essayLegalBlock,code:"LEGAL_ANGLE_REQUIRED"},409);
      if (!essay.image_url && essay.desk_id !== "desk-multimedia" && !isInformationalArticle(essay))
        return json({error:"عکس پذیرفته‌شده مقاله پیوست نشده است؛ انتشار بدون عکس انجام نمی‌شود.",code:"IMAGE_REQUIRED"},409);
      await ensureMeaningfulSlug(env.DB, essay);
      const publishedAt = essay.published_at || stamp();
      await env.DB.prepare("UPDATE articles SET status='published',published_at=?,editor_id=?,updated_at=? WHERE id=?").bind(publishedAt,actor.id,stamp(),id).run();
      await recordFinancePublishEvent(env.DB,id,"published",publishedAt);
      if(risk.formerBanned&&hasRole(actor,["media_manager","chief_editor"])){const slot=editorOrAdminApprovalSlot(actor),cols=DUAL_APPROVAL_SLOTS[slot];await env.DB.prepare("UPDATE editorial_review_queue SET "+cols.by+"=COALESCE("+cols.by+",?),"+cols.at+"=COALESCE("+cols.at+",?),decision_by=?,decision_at=?,decision_note=?,status='approved',updated_at=? WHERE article_id=?")
        .bind(actor.id,stamp(),actor.id,stamp(),"تأیید "+cols.label+" با دستور صریح انتشار مقاله دسته پیش‌تر ممنوعه",stamp(),id).run();}
      else await env.DB.prepare("UPDATE editorial_review_queue SET dept_editor_approved_by=?,dept_editor_approved_at=?,dept_editor_approval_note=?,status='approved',updated_at=? WHERE article_id=?")
        .bind(actor.id,stamp(),"تأیید تحریریه انتشار مقاله",stamp(),id).run();
      await audit(env.DB,actor,"essay_published","article",id,{slug:essay.slug});
      return json({ok:true,slug:essay.slug,url:"https://faslesevom.ir/articles/" + essay.slug,published_at:publishedAt});
    }
    if (method === "POST" && !essayMatch[1]) {
      const b = await bodyOf(req);
      const deskId = text(b.desk_id,80)==="__articles__" ? null : (text(b.desk_id,80) || null);
      if (isDepartmentEditor(actor) && !globalEditor && deskId && !deptIds.includes(deskId)) return json({error:"هر دپارتمان فقط در بخش خودش مقاله ثبت می‌کند."},403);
      if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1").bind(deskId).first())) return json({error:"دپارتمان معتبر نیست."},400);
      const authorName = text(b.author_name,160), authorTitle = text(b.author_title,200), referencesText = text(b.references_text,20000);
      if (b.mode === "auto") {
        if (!canUseWorkflows(actor)) return json({error:"تولید خودکار مقاله برای بازرس و نقش‌های غیرتحریریه بسته است."},403);
        const subject = text(b.subject,240), leadHint = text(b.lead,1200);
        if (!subject) return json({error:"موضوع مقاله را بنویسید."},400);
        try {
          const { searchManualSubject } = await import("./news-search.js");
          const { generate } = await import("./drafts.js");
          const found = await searchManualSubject(subject, subject + " سابقه").catch(() => null);
          const candidates = [...(found?.current?.items || []), ...(found?.history?.items || [])];
          const top = candidates[0] || null;
          const desk = deskId ? await env.DB.prepare("SELECT title FROM desks WHERE id=?").bind(deskId).first() : null;
          const draft = await generate(env, {
            title: subject, summary: leadHint || (top ? top.summary || top.title : subject),
            item_url: top ? top.url : "", source_title: top ? (top.source_title || "") : "",
            published_at: top ? top.published_at : null, desk_id: deskId, desk_title: desk?.title || null, production_format: normalizeProductionFormat(b.production_format)
          }, null, candidates.slice(1,4).map((c) => ({item_url:c.url,source_title:c.source_title || "",published_at:c.published_at,title:c.title,summary:c.summary || ""})),
          "این خروجی مقاله تحلیلی بخش مقالات است، نه خبر روزانه: تیتر مقاله‌ای روان، لید بدون «به گزارش فصل سوم»، متن تحلیلی دست‌کم ۴۰۰ واژه با ساختار مقاله، استناد دقیق به قانون با نام کامل و نتیجه‌گیری؛ واقعیت یا استناد تازه نساز.", { productionFormat: normalizeProductionFormat(b.production_format) });
          const essay = await insertEssay({referencesText,title:draft.title,lead:String(draft.lead || "").replace(/^به گزارش فصل سوم،\s*/,""),body:draft.body,deskId,authorName,authorTitle,productionFormat:b.production_format});
          if (essay.blocked) return json({error:essay.error,classification:"blocked"},409);
          if (top && /^https:\/\//i.test(top.url)) {
            const sourceId = uid();
            await env.DB.prepare("INSERT OR IGNORE INTO sources (id,title,url,source_type) VALUES (?,?,?,'media')").bind(sourceId,text(top.source_title || top.title,200),top.url).run();
            const src = await env.DB.prepare("SELECT id FROM sources WHERE url=?").bind(top.url).first();
            if (src) await env.DB.prepare("INSERT OR IGNORE INTO article_sources (article_id,source_id) VALUES (?,?)").bind(essay.id,src.id).run();
          }
          return json({ok:true,essay,needs_source:!top},201);
        } catch (error) {
          console.error("Essay auto generation failed", String(error && error.message || error).slice(0,220));
          return json({error:"تولید خودکار مقاله انجام نشد: " + String(error && error.message || "خطای نامشخص").slice(0,200)},503);
        }
      }
      const saveAsDraft = b.save_as_draft === true;
      const title = text(b.title,240) || (saveAsDraft ? "پیش‌نویس بدون عنوان" : ""), lead = text(b.lead,1200), body = text(b.body,50000);
      if (!saveAsDraft && (!title || !body)) return json({error:"عنوان و متن مقاله الزامی است."},400);
      const essay = await insertEssay({title,lead,body,deskId,authorName,authorTitle,referencesText,slug:slugify(b.slug),productionFormat:b.production_format,saveAsDraft});
      if (essay.blocked) return json({error:essay.error,classification:"blocked"},409);
      return json({ok:true,essay},201);
    }
    return json({error:"روش نامعتبر است."},405);
  }
  // تفکیک خودکار مطلب چسبانده‌شده به فیلدهای سایت؛ چیزی ذخیره یا منتشر نمی‌کند و فقط فیلدها را برمی‌گرداند.
  if (path === "/api/articles/split-fields" && method === "POST") {
    if (!canReadEditorial(actor)) return json({error:"اجازه ایجاد مطلب ندارید."},403);
    const b = await bodyOf(req);
    const { splitPastedArticle } = await import("./article-split.js");
    const result = await splitPastedArticle(env, typeof b.text === "string" ? b.text : "");
    return result.ok ? json(result) : json({ error: result.error }, 400);
  }
  if (path === "/api/articles" && method === "POST") {
    const departmentDeskIds = actor.departmentDeskIds || [];
    const globalArticleEditor = isEditorialManager(actor)||hasRole(actor,["desk_editor"]);
    const departmentEditor = isDepartmentEditor(actor) && !globalArticleEditor;
    // خبر دستی خود شخص: ۲۳ نقش تولیدی و بازرس (فقط خبر خودش)؛ غیرتحریریه رد.
    if (!canReadEditorial(actor)) return json({error:"اجازه ایجاد مطلب ندارید."},403);
    const b = await bodyOf(req), saveAsDraft=b.save_as_draft===true, kicker=text(b.kicker,240), title=text(b.title,240)||(saveAsDraft?"پیش‌نویس بدون عنوان":""), slug=text(b.slug,180).toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-").replace(/^-|-$/g,""), lead=text(b.lead,1200), body=normalizeBodyHtml(text(b.body,50000)), rawDeskId=text(b.desk_id,80), contentType=rawDeskId==="__articles__"?"article":"news", deskId=contentType==="article"?"":rawDeskId, seoTitle=text(b.seo_title,240), metaDescription=text(b.meta_description,320), authorName=text(b.author_name,160), authorTitle=text(b.author_title,200), referencesText=text(b.references_text,20000), productionFormat=normalizeProductionFormat(b.production_format);
    if (!saveAsDraft && (!title || !slug)) return json({error:"عنوان و نشانی یکتای مطلب الزامی است."},400);
    if (departmentEditor && deskId && !departmentDeskIds.includes(deskId)) return json({error:"هر دپارتمان فقط می‌تواند مطلب را در بخش خبری اختصاصی خود ثبت کند."},403);
    if (departmentEditor && !saveAsDraft && !deskId) return json({error:"هر دپارتمان فقط می‌تواند مطلب را در بخش خبری اختصاصی خود ثبت کند."},403);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world','daily-report')").bind(deskId).first())) return json({error:"فقط یکی از هفت دپارتمان خبری فصل سوم قابل انتخاب است."},400);
    const storyIdeaId=text(b.story_idea_id,80);
    if(storyIdeaId){
      const story=await env.DB.prepare("SELECT id,desk_id FROM story_ideas WHERE id=?").bind(storyIdeaId).first();
      if(!story)return json({error:"سوژه پیوندخورده پیدا نشد."},404);
      const linkedArticle=await env.DB.prepare("SELECT id FROM articles WHERE story_idea_id=? LIMIT 1").bind(storyIdeaId).first();
      if(linkedArticle)return json({error:"برای این سوژه قبلاً پرونده خبر ایجاد شده است."},409);
      if(story.desk_id&&story.desk_id!==deskId)return json({error:"دپارتمان خبر باید با دپارتمان سوژه یکسان باشد."},409);
      if(!globalArticleEditor&&departmentEditor&&!(departmentDeskIds||[]).includes(story.desk_id))return json({error:"سوژه خارج از دپارتمان منصوب‌شده شماست."},403);
    }
    const riskDeskPre=deskId?await env.DB.prepare("SELECT title,code FROM desks WHERE id=?").bind(deskId).first():null;
    const preRisk=classifyEditorialRisk({title:[kicker,title].filter(Boolean).join(" "),lead,body,deskTitle:riskDeskPre?.title||"",deskCode:riskDeskPre?.code||""});
    if(preRisk.classification==="blocked")return json({error:preRisk.reason,classification:"blocked"},409);
    const id=uid();
    const finalSlug=slug||("draft-"+id.slice(0,8));
    const informationalManual=!saveAsDraft&&contentType==="news"&&isInformationalArticle({title,lead,kicker,slug:finalSlug,production_format:productionFormat});
    const articleStatus=saveAsDraft?"draft":informationalManual?"editing":"fact_check";
    await env.DB.prepare("INSERT INTO articles (id,desk_id,story_idea_id,author_id,author_name,author_title,references_text,kicker,title,slug,lead,body,seo_title,meta_description,content_type,production_format,status,manual_draft) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)").bind(id,deskId || null,storyIdeaId || null,actor.id,authorName || null,authorTitle || null,referencesText || null,kicker || null,title,finalSlug,lead || null,body,seoTitle || null,metaDescription || null,contentType,productionFormat,articleStatus,saveAsDraft?1:0).run();
    await env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,1,?,?,?)").bind(uid(),id,JSON.stringify({kicker:kicker || null,title,slug:finalSlug,lead,body,seo_title:seoTitle || null,meta_description:metaDescription || null,status:articleStatus}),actor.id,"نسخه نخست").run();
    await audit(env.DB,actor,saveAsDraft?"manual_draft_saved":"manual_news_created","article",id,{slug:finalSlug,manual:true});
    const risk=preRisk;
    const queueStatus=saveAsDraft?null:(informationalManual&&!risk.formerBanned)?"approved":(risk.classification==="blocked"?"blocked":risk.classification==="manager_review"?"manager_review":"awaiting_fact_check");
    if (!saveAsDraft) await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,?,?,?)")
      .bind(uid(),id,risk.classification,queueStatus,(informationalManual&&!risk.formerBanned)?"خبر صرفاً اطلاع‌رسانی دستی ثبت شد و وارد چرخه تولید و راستی‌آزمایی خودکار نمی‌شود؛ آماده بازبینی و تأیید نهایی است.":risk.reason||"خبر دستی ثبت شد و در انتظار راستی‌آزمایی است.").run();
    return json({ok:true,article:{id,kicker:kicker || null,title,slug:finalSlug,lead,body,author_name:authorName || null,author_title:authorTitle || null,seo_title:seoTitle || null,meta_description:metaDescription || null,status:articleStatus,manual_draft:saveAsDraft?1:0,production_format:productionFormat,editorial_status:queueStatus},message:saveAsDraft?"پیش‌نویس ذخیره شد؛ از «فهرست خبرها ← پیش‌نویس‌های من» دوباره بازش کنید و عکس، ویدیو یا فایل پیوست اضافه کنید.":undefined},201);
  }
  const attachmentsMatch = path.match(/^\/api\/articles\/([^/]+)\/attachments(?:\/([^/]+))?$/);
  if (attachmentsMatch && ["GET","POST","DELETE"].includes(method)) {
    const articleId = decodeURIComponent(attachmentsMatch[1]);
    const article = await env.DB.prepare("SELECT id,author_id,desk_id,status,title,lead,body FROM articles WHERE id=?").bind(articleId).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    const departmentEditor = (actor.departmentDeskIds||[]).includes(article.desk_id);
    const canManage = isSeniorManager(actor) || isEditorialManager(actor) || hasRole(actor,["desk_editor"]) || departmentEditor || article.author_id===actor.id;
    if (!canManage) return json({error:"اجازه دسترسی به فایل‌های پیوست این مطلب را ندارید."},403);
    // افزودن/حذف پیوست همان مجوز ویرایش همان مورد را دارد؛ خواندن
    // فهرست برای نقش‌های مجاز بالا باز است.
    if (method !== "GET" && ["published","corrected"].includes(article.status) && !hasRole(actor,["admin","development_manager","chief_editor"]) && !departmentEditor) return json({error:"تغییر فایل پیوست خبر منتشرشده فقط برای مدیر، سردبیر یا دبیر همان دپارتمان مجاز است."},403);
    if (method !== "GET" && article.status==="archived" && !(isEditorialManager(actor)||hasRole(actor,["desk_editor"]))) return json({error:"برای مطلب بایگانی‌شده اجازه تغییر فایل پیوست ندارید."},403);
    if (method === "GET" && !attachmentsMatch[2]) {
      const rows = await env.DB.prepare("SELECT id,file_name,mime_type,byte_size,created_at FROM article_attachments WHERE article_id=? ORDER BY created_at DESC").bind(articleId).all().catch(()=>({results:[]}));
      return json({ok:true,attachments:(rows.results||[]).map(r=>({...r,download_url:"/api/articles/"+encodeURIComponent(articleId)+"/attachments/"+encodeURIComponent(r.id)+"/download"}))});
    }
    if (method === "DELETE" && attachmentsMatch[2]) {
      const attachmentId = decodeURIComponent(attachmentsMatch[2]);
      const att = await env.DB.prepare("SELECT id,file_name FROM article_attachments WHERE id=? AND article_id=?").bind(attachmentId,articleId).first().catch(()=>null);
      if (!att) return json({error:"فایل پیوست پیدا نشد."},404);
      await env.DB.batch([
        env.DB.prepare("DELETE FROM article_attachment_chunks WHERE attachment_id=?").bind(attachmentId),
        env.DB.prepare("DELETE FROM article_attachments WHERE id=?").bind(attachmentId),
        env.DB.prepare("UPDATE articles SET updated_at=? WHERE id=?").bind(stamp(),articleId)
      ]);
      await audit(env.DB,actor,"article_attachment_deleted","article",articleId,{attachment_id:attachmentId,file_name:att.file_name});
      return json({ok:true,message:"فایل پیوست حذف شد."});
    }
    if (method === "POST" && !attachmentsMatch[2]) {
      const riskDesk=article.desk_id?await env.DB.prepare("SELECT title,code FROM desks WHERE id=?").bind(article.desk_id).first():null;
      const risk=classifyEditorialRisk({title:article.title,lead:article.lead,body:article.body,deskTitle:riskDesk?.title||"",deskCode:riskDesk?.code||""});
      if (risk.classification==="blocked" && article.status!=="archived") return json({error:risk.reason,classification:"blocked"},409);
      const form = await req.formData();
      const file = form.get("file");
      if (!file || typeof file.arrayBuffer !== "function") return json({error:"فایل پیوست انتخاب نشده است."},400);
      if (file.size < 1) return json({error:"فایل پیوست خالی است؛ فایل دیگری انتخاب کنید."},400);
      if (file.size > 25 * 1024 * 1024) return json({error:"حجم فایل پیوست "+(file.size/1048576).toFixed(1).replace(".", "٫")+" مگابایت است و از سقف ۲۵ مگابایت بیشتر است."},413);
      const mime = String(file.type || "application/octet-stream").toLowerCase();
      const allowedAttachment = /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|odt|ods|odp|rtf|zip)$/i.test(file.name||"") &&
        ["application/pdf","application/msword","application/vnd.openxmlformats-officedocument.wordprocessingml.document","application/vnd.ms-excel","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.ms-powerpoint","application/vnd.openxmlformats-officedocument.presentationml.presentation","text/plain","text/csv","application/vnd.oasis.opendocument.text","application/vnd.oasis.opendocument.spreadsheet","application/vnd.oasis.opendocument.presentation","application/rtf","text/rtf","application/zip","application/x-zip-compressed","application/octet-stream"].includes(mime);
      if (!allowedAttachment) return json({error:"فقط سندهای PDF، Word، Excel، PowerPoint، متن، CSV، OpenDocument و ZIP پذیرفته می‌شوند."},415);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const attachmentId = uid();
      const fileName = text(file.name,240) || "attachment";
      const statements=[env.DB.prepare("INSERT INTO article_attachments (id,article_id,file_name,mime_type,byte_size,created_at,created_by) VALUES (?,?,?,?,?,?,?)").bind(attachmentId,articleId,fileName,mime,bytes.length,stamp(),actor.id)];
      const CHUNK=512*1024;
      for (let i=0,idx=0;i<bytes.length;i+=CHUNK,idx++) statements.push(env.DB.prepare("INSERT INTO article_attachment_chunks (attachment_id,chunk_index,file_data) VALUES (?,?,?)").bind(attachmentId,idx,bytes.slice(i,i+CHUNK)));
      statements.push(env.DB.prepare("UPDATE articles SET updated_at=? WHERE id=?").bind(stamp(),articleId));
      await env.DB.batch(statements);
      await audit(env.DB,actor,"article_attachment_uploaded","article",articleId,{attachment_id:attachmentId,file_name:fileName,mime_type:mime,size:bytes.length,uploader:actor.display_name||actor.email||actor.id});
      return json({ok:true,attachment:{id:attachmentId,file_name:fileName,mime_type:mime,byte_size:bytes.length,download_url:"/api/articles/"+encodeURIComponent(articleId)+"/attachments/"+encodeURIComponent(attachmentId)+"/download"},message:"فایل پیوست ثبت شد؛ پس از انتشار در «منابع و مستندات» خبر دیده می‌شود."},201);
    }
    return json({error:"روش نامعتبر است."},405);
  }
  const imageUploadMatch = path.match(/^\/api\/articles\/([^/]+)\/image$/);
  if (imageUploadMatch && method === "POST") {
    if (!env.DB) return json({error:"پایگاه داده برای ذخیره تصویر در دسترس نیست."},503);
    const articleId = decodeURIComponent(imageUploadMatch[1]);
    const article = await env.DB.prepare("SELECT id,author_id,desk_id,status,image_url,title,slug,lead,body,seo_title,meta_description,image_alt,image_credit,image_license,image_source_url FROM articles WHERE id=?").bind(articleId).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    const globalEditor = (isEditorialManager(actor)||hasRole(actor,["desk_editor"]));
    const departmentEditor = (actor.departmentDeskIds||[]).includes(article.desk_id);
    if (!globalEditor && !departmentEditor && article.author_id !== actor.id) return json({error:"اجازه بارگذاری تصویر برای این مطلب را ندارید."},403);
    const publishedImageEdit=["published","corrected"].includes(article.status);
    if (publishedImageEdit && !hasRole(actor,["admin","development_manager","chief_editor","media_manager"]) && !departmentEditor) return json({error:"تغییر عکس خبر منتشرشده فقط برای مدیر، سردبیر یا دبیر همان دپارتمان مجاز است."},403);
    if (article.status==="archived" && !(isEditorialManager(actor)||hasRole(actor,["desk_editor"]))) return json({error:"برای مطلب بایگانی‌شده اجازه تغییر تصویر ندارید."},403);
    const imageDesk=article.desk_id?await env.DB.prepare("SELECT title,code FROM desks WHERE id=?").bind(article.desk_id).first():null;
    const imageRisk=classifyEditorialRisk({title:article.title,lead:article.lead,body:article.body,deskTitle:imageDesk?.title||"",deskCode:imageDesk?.code||""});
    if(imageRisk.classification==="blocked"&&article.status!=="archived"){
      await markArticleEditorialBlocked(env,articleId,imageRisk.reason);
      return json({error:imageRisk.reason,classification:"blocked"},409);
    }
    const form = await req.formData();
    const file = form.get("image");
    const alt = text(form.get("image_alt"),300);
    const credit = text(form.get("image_credit"),300);
    const license = text(form.get("image_license"),300);
    const sourceUrl = text(form.get("image_source_url"),2000);
    const provenance = text(form.get("image_provenance"),500);
    const thumbFile = form.get("image_thumb");
    if (!file || typeof file.arrayBuffer !== "function") return json({error:"فایل تصویر انتخاب نشده است."},400);
    
    if (file.size < 1 || file.size > 4 * 1024 * 1024) return json({error:"حجم تصویر باید حداکثر ۴ مگابایت باشد."},413);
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
    if (!bytes.length) return json({error:"داده تصویر خالی است."},400);
    // نسخه سبک ۶۴۰ پیکسلی که پنل روی گوشی ساخته است؛ کنار اصل ذخیره
    // می‌شود و کارت‌ها همان را می‌گیرند. نامعتبر بودنش عکس اصلی را
    // متوقف نمی‌کند؛ کارت در نبود نسخه سبک به اصل برمی‌گردد.
    let thumbKey = null, thumbBytes = null, thumbMime = null;
    if (thumbFile && typeof thumbFile.arrayBuffer === "function" && thumbFile.size >= 1 && thumbFile.size <= 1024 * 1024) {
      const candidateMime = String(thumbFile.type || "").toLowerCase();
      if (["image/jpeg","image/png","image/webp"].includes(candidateMime)) {
        const candidate = new Uint8Array(await thumbFile.arrayBuffer());
        const thumbSignatureOK =
          (candidateMime==="image/jpeg" && candidate[0]===0xff && candidate[1]===0xd8 && candidate[2]===0xff) ||
          (candidateMime==="image/png" && candidate[0]===0x89 && candidate[1]===0x50 && candidate[2]===0x4e && candidate[3]===0x47) ||
          (candidateMime==="image/webp" && String.fromCharCode(...candidate.slice(0,4))==="RIFF" && String.fromCharCode(...candidate.slice(8,12))==="WEBP");
        if (thumbSignatureOK) {
          thumbMime = candidateMime; thumbBytes = candidate;
          thumbKey = key.replace(/\.[^.]+$/, "-640." + extensions[candidateMime]);
        }
      }
    }
    try {
      const imageStatements = articleImageInsertStatements(env.DB,{key,articleId,mime,bytes,createdAt:stamp(),createdBy:actor.id});
      if (thumbKey) imageStatements.push(...articleImageInsertStatements(env.DB,{key:thumbKey,articleId,mime:thumbMime,bytes:thumbBytes,createdAt:stamp(),createdBy:actor.id}));
      await env.DB.batch(imageStatements);
    } catch (error) {
      console.error("Manual image store failed", articleId, file.size, String(error && error.message || error).slice(0,220));
      return json({error:"ذخیره عکس انجام نشد؛ حجم عکس "+Math.round(file.size/1024)+" کیلوبایت است. دوباره تلاش کنید و اگر باز هم نشد، نسخه کوچک‌تری از عکس انتخاب کنید."},503);
    }
    const imageUrl = "https://faslesevom.ir/media/"+key;
    await env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,?,?)")
      .bind(uid(),articleId,Number((await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(articleId).first()).n),JSON.stringify({title:article.title,slug:article.slug,lead:article.lead,body:article.body,status:article.status,seo_title:article.seo_title,meta_description:article.meta_description,image_url:article.image_url,image_alt:article.image_alt,image_credit:article.image_credit,image_license:article.image_license,image_source_url:article.image_source_url}),actor.id,"ثبت نسخه پیش از بارگذاری تصویر").run();
    // عکس پیوست‌شده توسط دبیر، بازبینی انسانی شده و پذیرفته است؛ گیت
    // منشأ/مجوز فقط برای نامزدهای خودکار است و هرگز عکس دستی را مسدود
    // نمی‌کند. اعتبار عکس اختیاری است و پیش‌فرض آن نام بارگذارنده است.
    const manualLicense = license && !license.includes("عکس پیوست‌شده توسط دبیر") ? license + "؛ عکس پیوست‌شده توسط دبیر" : (license || "عکس پیوست‌شده توسط دبیر");
    const imageCredit = provenance || credit || actor.display_name || "دبیر فصل سوم";
    await env.DB.prepare("UPDATE articles SET image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,image_manual=1,editor_id=?,updated_at=? WHERE id=?")
      .bind(imageUrl,alt||article.title||null,imageCredit,manualLicense,/^https:\/\//i.test(sourceUrl)?sourceUrl:imageUrl,globalEditor||departmentEditor?actor.id:null,stamp(),articleId).run();
    const previousKey = mediaStorageKey(article.image_url);
    if (previousKey && previousKey !== key) {
      await env.DB.batch(articleImageDeleteStatements(env.DB,"storage_key=?",previousKey));
      const previousThumbKey = previousKey.replace(/\.[^.]+$/, "-640.jpg");
      await env.DB.batch(articleImageDeleteStatements(env.DB,"storage_key=?",previousThumbKey)).catch(()=>{});
    }
    // عکس دستی توقف کنترل تصویر را همان لحظه برمی‌دارد: پرونده از
    // پیش‌نویس به تدوین، صف به راستی‌آزمایی و گردش به مرحله
    // راستی‌آزمایی می‌رود؛ ادامه راستی‌آزمایی در پس‌زمینه همان مسیر
    // نجات موجود است و انتشار همچنان تابع تأیید انسانی است.
    let workflowResumed = false;
    if (!publishedImageEdit) {
      const blockedWorkflow = await env.DB.prepare("SELECT id FROM publication_workflows WHERE article_id=? AND mode='automatic' AND status='image_blocked' ORDER BY updated_at DESC LIMIT 1").bind(articleId).first().catch(()=>null);
      if (blockedWorkflow) {
        const queueRow = await env.DB.prepare("SELECT classification,decision_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(articleId).first().catch(()=>null);
        const reviewStatus = queueRow?.classification === "manager_review" && !queueRow?.decision_by ? "manager_review" : "awaiting_fact_check";
        const stepLabels = ["انتخاب سوژه","بررسی منابع مکمل","تدوین خبر","کنترل تصویر","راستی‌آزمایی ادعاها","بازبینی نهایی","انتشار"];
        const steps = stepLabels.map((label,index)=>({key:String(index+1),label,status:index<4?"completed":index===4?"in_progress":"pending"}));
        await env.DB.batch([
          env.DB.prepare("UPDATE articles SET status='editing',updated_at=? WHERE id=? AND status='draft'").bind(stamp(),articleId),
          env.DB.prepare("UPDATE editorial_review_queue SET status=?,reason='عکس دستی دبیر پیوست و قفل شد؛ راستی‌آزمایی ادعاها از سر گرفته می‌شود.',updated_at=? WHERE article_id=? AND status IN ('awaiting_fact_check','manager_review')").bind(reviewStatus,stamp(),articleId),
          env.DB.prepare("UPDATE publication_workflows SET status='in_progress',current_step='راستی‌آزمایی ادعاها',progress=57,steps_json=?,input_json=json_remove(COALESCE(input_json,'{}'),'$.stop_reason','$.stop_code','$.image_error','$.image_status'),updated_at=? WHERE id=? AND status='image_blocked'").bind(JSON.stringify(steps),stamp(),blockedWorkflow.id)
        ]);
        workflowResumed = true;
        const resumeTask = import("./drafts.js").then(({resumeImageBlockedArticle}) => resumeImageBlockedArticle(env, articleId)).catch((error)=>console.error("Manual photo workflow resume failed", articleId, String(error && error.message || error).slice(0,220)));
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(resumeTask);
      }
    }
    await audit(env.DB,actor,publishedImageEdit?"article_published_image_changed":"article_image_uploaded","article",articleId,{mime,size:file.size,manual:true,manual_locked:true,published:publishedImageEdit,previous_image_url:article.image_url||null,uploader:actor.display_name||actor.email||actor.id,origin:"عکس پیوست‌شده توسط دبیر",provenance:provenance||null,thumb_640:thumbKey?"https://faslesevom.ir/media/"+thumbKey:null,workflow_resumed:workflowResumed});
    return json({ok:true,published:publishedImageEdit,manual_locked:true,workflow_resumed:workflowResumed,thumb_url:thumbKey?"https://faslesevom.ir/media/"+thumbKey:null,provenance:provenance||null,message:publishedImageEdit?"عکس خبر منتشرشده تغییر کرد و روی سایت به‌روز شد.":workflowResumed?"عکس جلد ثبت و قفل شد؛ توقف کنترل تصویر برداشته شد و گردش از راستی‌آزمایی ادامه پیدا می‌کند.":"عکس جلد ثبت و قفل شد؛ نسخه سبک ۶۴۰ پیکسلی آن هم ساخته شد.",image_url:imageUrl,image_alt:alt||article.title||null,image_credit:imageCredit,image_license:manualLicense,image_source_url:/^https:\/\//i.test(sourceUrl)?sourceUrl:imageUrl,manual:true});
  }
  // ویدیوی خبر: انتخاب فایل از گوشی دبیر، همان مجوزها و دروازه دسته ممنوعه
  // عکس دستی. تا امروز هیچ مسیر بارگذاری ویدیو وجود نداشت.
  const videoUploadMatch = path.match(/^\/api\/articles\/([^/]+)\/video$/);
  if (videoUploadMatch && (method === "POST" || method === "DELETE" || method === "GET")) {
    if (!env.DB) return json({error:"پایگاه داده برای ذخیره ویدیو در دسترس نیست."},503);
    const articleId = decodeURIComponent(videoUploadMatch[1]);
    const article = await env.DB.prepare("SELECT id,author_id,desk_id,status,title,lead,body,video_url FROM articles WHERE id=?").bind(articleId).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    const globalEditor = (isEditorialManager(actor)||hasRole(actor,["desk_editor"]));
    const departmentEditor = (actor.departmentDeskIds||[]).includes(article.desk_id);
    if (!globalEditor && !departmentEditor && article.author_id !== actor.id) return json({error:"اجازه بارگذاری ویدیو برای این مطلب را ندارید."},403);
    const publishedEdit=["published","corrected"].includes(article.status);
    if (publishedEdit && !hasRole(actor,["admin","development_manager","chief_editor"]) && !departmentEditor) return json({error:"تغییر ویدیوی خبر منتشرشده فقط برای مدیر، سردبیر یا دبیر همان دپارتمان مجاز است."},403);
    if (article.status==="archived" && !(isEditorialManager(actor)||hasRole(actor,["desk_editor"]))) return json({error:"برای مطلب بایگانی‌شده اجازه تغییر ویدیو ندارید."},403);
    const videoActionEarly = new URL(req.url).searchParams.get("action");
    // دسته ممنوعه در آغاز و پایان بارگذاری بررسی می‌شود؛ تکه میانی به‌تنهایی
    // چیزی منتشر نمی‌کند و تکرار بررسی در هر تکه فقط بارگذاری را کند می‌کند.
    const videoDesk=videoActionEarly!=="chunk"&&article.desk_id?await env.DB.prepare("SELECT title,code FROM desks WHERE id=?").bind(article.desk_id).first():null;
    const videoRisk=videoActionEarly==="chunk"?{classification:"allowed"}:classifyEditorialRisk({title:article.title,lead:article.lead,body:article.body,deskTitle:videoDesk?.title||"",deskCode:videoDesk?.code||""});
    if(videoRisk.classification==="blocked"&&article.status!=="archived"){
      await markArticleEditorialBlocked(env,articleId,videoRisk.reason);
      return json({error:videoRisk.reason,classification:"blocked"},409);
    }
    if (method === "DELETE") {
      const oldKey = videoStorageKey(article.video_url);
      await env.DB.prepare("UPDATE articles SET video_url=NULL,video_mime=NULL,video_caption=NULL,updated_at=? WHERE id=?").bind(stamp(),articleId).run();
      if (oldKey) await env.DB.batch(articleVideoDeleteStatements(env.DB,oldKey));
      await audit(env.DB,actor,"article_video_removed","article",articleId,{previous_video_url:article.video_url||null});
      return json({ok:true,message:"ویدیوی خبر حذف شد.",video_url:null});
    }
    // بارگذاری تکه‌تکه و ادامه‌پذیر ویدیوی بزرگ تا ۳۰۰ مگابایت: هر تکه
    // ۴ مگابایت جدا می‌رسد، جدا ذخیره می‌شود و قطع اینترنت فقط همان تکه
    // را عقب می‌اندازد؛ تکه‌های رسیده دوباره فرستاده نمی‌شوند.
    const videoAction = new URL(req.url).searchParams.get("action");
    if (videoAction) {
      const receivedChunks = async (upload) => {
        const per = (Number(upload.chunk_bytes)||VIDEO_UPLOAD_CHUNK_BYTES) / VIDEO_CHUNK_BYTES;
        const rows = await env.DB.prepare("SELECT chunk_index FROM article_video_chunks WHERE storage_key=? ORDER BY chunk_index").bind(upload.storage_key).all().catch(() => null);
        const counts = {};
        for (const row of (rows && rows.results) || []) { const i = Math.floor(row.chunk_index / per); counts[i] = (counts[i] || 0) + 1; }
        const plan = videoUploadPlan(upload.byte_size, upload.chunk_bytes);
        return Object.keys(counts).map(Number).filter((i) => counts[i] >= Math.ceil(plan.chunkLength(i) / VIDEO_CHUNK_BYTES)).sort((a, b) => a - b);
      };
      const loadUpload = async (uploadId) => {
        if (!uploadId) return null;
        const upload = await env.DB.prepare("SELECT * FROM article_video_uploads WHERE upload_id=? AND article_id=?").bind(uploadId, articleId).first().catch(() => null);
        if (upload && upload.created_by && upload.created_by !== actor.id && !isEditorialManager(actor)) return null;
        return upload;
      };
      if (videoAction === "start" && method === "POST") {
        const payload = await req.json().catch(() => ({}));
        const size = Number(payload.size) || 0;
        if (size < 1) return json({error:"فایل ویدیو خالی است؛ ویدیوی دیگری انتخاب کنید."},400);
        if (size > VIDEO_MAX_BYTES) return json({error:"حجم ویدیو "+(size/1048576).toFixed(1).replace(".", "٫")+" مگابایت است و از سقف ۳۰۰ مگابایت بیشتر است."},413);
        let head = new Uint8Array(0);
        try { head = unb64(String(payload.head || "")); } catch {}
        const mime = detectVideoMime(head);
        if (!mime || !VIDEO_TYPES[mime]) return json({error:"فقط ویدیوهای MP4، MOV و WebM پذیرفته می‌شوند؛ قالب این فایل شناخته نشد."},415);
        // اگر همین فایل قبلاً کامل رسیده و به مطلب وصل شده است، بارگذاری
        // دوباره آغاز نمی‌شود؛ پرونده فراخوان همکاری ویدیوی کامل داشت ولی
        // انتخاب دوباره همان فایل از صفر شروع می‌کرد و خطا می‌داد.
        const attachedKey = videoStorageKey(article.video_url);
        if (attachedKey) {
          const attached = await env.DB.prepare("SELECT byte_size,mime_type FROM article_videos WHERE storage_key=?").bind(attachedKey).first().catch(() => null);
          if (attached && Number(attached.byte_size) === size && attached.mime_type === mime) {
            return json({ok:true,already_complete:true,video_url:article.video_url,video_mime:mime,message:"ویدیو قبلاً کامل رسیده و به این مطلب وصل است؛ نیازی به بارگذاری دوباره نیست."});
          }
        }
        const existing = payload.upload_id ? await loadUpload(String(payload.upload_id)) : null;
        if (existing && Number(existing.byte_size) === size && existing.mime_type === mime) {
          return json({ok:true,upload_id:existing.upload_id,chunk_bytes:Number(existing.chunk_bytes)||VIDEO_UPLOAD_CHUNK_BYTES,parallel:VIDEO_UPLOAD_PARALLEL,total_chunks:existing.total_chunks,received:await receivedChunks(existing),resumed:true});
        }
        const uploadId = uid();
        const key = "articles/"+articleId+"/"+uid()+"."+VIDEO_TYPES[mime];
        const plan = videoUploadPlan(size);
        await env.DB.prepare("INSERT INTO article_video_uploads (upload_id,article_id,storage_key,mime_type,byte_size,total_chunks,caption,created_by,created_at,updated_at,chunk_bytes) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
          .bind(uploadId,articleId,key,mime,size,plan.totalChunks,text(payload.caption,300)||null,actor.id,stamp(),stamp(),plan.chunkBytes).run();
        return json({ok:true,upload_id:uploadId,chunk_bytes:plan.chunkBytes,parallel:VIDEO_UPLOAD_PARALLEL,total_chunks:plan.totalChunks,received:[]});
      }
      if (videoAction === "status" && method === "GET") {
        const upload = await loadUpload(new URL(req.url).searchParams.get("upload_id"));
        if (!upload) return json({error:"نشست بارگذاری پیدا نشد؛ ویدیو را دوباره انتخاب کنید تا بارگذاری از نو آغاز شود."},404);
        return json({ok:true,upload_id:upload.upload_id,total_chunks:upload.total_chunks,received:await receivedChunks(upload)});
      }
      if (videoAction === "chunk" && method === "POST") {
        const params = new URL(req.url).searchParams;
        const upload = await loadUpload(params.get("upload_id"));
        if (!upload) return json({error:"نشست بارگذاری پیدا نشد؛ ویدیو را دوباره انتخاب کنید."},404);
        const index = Number(params.get("index"));
        const plan = videoUploadPlan(upload.byte_size, upload.chunk_bytes);
        if (!Number.isInteger(index) || index < 0 || index >= plan.totalChunks) return json({error:"شماره تکه ویدیو معتبر نیست."},400);
        const bytes = new Uint8Array(await req.arrayBuffer());
        if (bytes.length !== plan.chunkLength(index)) return json({error:"این تکه کامل نرسید؛ همان تکه دوباره فرستاده می‌شود."},400);
        const range = videoChunkStorageRange(index, upload.chunk_bytes);
        const statements = [];
        for (let offset = 0, i = 0; offset < bytes.length; offset += VIDEO_CHUNK_BYTES, i++) {
          statements.push(env.DB.prepare("INSERT OR REPLACE INTO article_video_chunks (storage_key,chunk_index,video_data) VALUES (?,?,?)")
            .bind(upload.storage_key, range.first + i, bytesToArrayBuffer(bytes.slice(offset, offset + VIDEO_CHUNK_BYTES))));
        }
        statements.push(env.DB.prepare("UPDATE article_video_uploads SET updated_at=? WHERE upload_id=?").bind(stamp(), upload.upload_id));
        try { await env.DB.batch(statements); } catch (error) {
          console.error("Video chunk store failed", articleId, index, String(error && error.message || error).slice(0,220));
          return json({error:"ذخیره این تکه انجام نشد؛ دوباره تلاش می‌شود."},503);
        }
        return json({ok:true,index});
      }
      if (videoAction === "complete" && method === "POST") {
        const payload = await req.json().catch(() => ({}));
        const upload = await loadUpload(String(payload.upload_id || ""));
        if (!upload) return json({error:"نشست بارگذاری پیدا نشد؛ ویدیو را دوباره انتخاب کنید."},404);
        const received = await receivedChunks(upload);
        if (received.length < upload.total_chunks) return json({error:"هنوز "+(upload.total_chunks-received.length)+" تکه از ویدیو نرسیده است؛ بارگذاری ادامه پیدا می‌کند.",received},409);
        // کامل‌بودن از شمار تکه‌های ذخیره هر تکه بارگذاری ثابت می‌شود و
        // طول هر تکه هنگام دریافت دقیق بررسی شده است. جمع‌کردن LENGTH همه
        // تکه‌های ویدیوی بزرگ در D1 بسیار کند بود و پایان بارگذاری را به
        // خطا می‌رساند، در حالی که فایل کامل رسیده بود.
        const storedCount = await env.DB.prepare("SELECT COUNT(*) AS c FROM article_video_chunks WHERE storage_key=?").bind(upload.storage_key).first().catch(() => null);
        const expectedStored = Math.ceil(Number(upload.byte_size) / VIDEO_CHUNK_BYTES);
        if (!storedCount || Number(storedCount.c) !== expectedStored) return json({error:"هنوز همه تکه‌های ویدیو نرسیده‌اند؛ بارگذاری از همان‌جا ادامه پیدا می‌کند.",received},409);
        const caption = text(payload.caption,300) || upload.caption || null;
        await env.DB.batch([
          env.DB.prepare("INSERT OR REPLACE INTO article_videos (storage_key,article_id,mime_type,byte_size,created_at,created_by) VALUES (?,?,?,?,?,?)").bind(upload.storage_key,articleId,upload.mime_type,upload.byte_size,stamp(),actor.id),
          env.DB.prepare("UPDATE articles SET video_url=?,video_mime=?,video_caption=?,updated_at=? WHERE id=?").bind("https://faslesevom.ir/media-video/"+upload.storage_key,upload.mime_type,caption,stamp(),articleId),
          env.DB.prepare("DELETE FROM article_video_uploads WHERE upload_id=?").bind(upload.upload_id)
        ]);
        const previousKey = videoStorageKey(article.video_url);
        if (previousKey && previousKey !== upload.storage_key) await env.DB.batch(articleVideoDeleteStatements(env.DB,previousKey));
        await audit(env.DB,actor,publishedEdit?"article_published_video_changed":"article_video_uploaded","article",articleId,{mime:upload.mime_type,size:upload.byte_size,published:publishedEdit,chunked:true,previous_video_url:article.video_url||null,uploader:actor.display_name||actor.email||actor.id});
        return json({ok:true,published:publishedEdit,message:publishedEdit?"ویدیوی خبر منتشرشده ثبت شد و روی سایت قابل پخش است.":"ویدیو ثبت شد و همراه خبر منتشر می‌شود.",video_url:"https://faslesevom.ir/media-video/"+upload.storage_key,video_mime:upload.mime_type,video_caption:caption});
      }
      if (videoAction === "import" && method === "POST") {
        const payload = await req.json().catch(() => ({}));
        const sourceUrl = normalizeVideoImportUrl(payload.url);
        if (!sourceUrl) return json({error:"پیوند معتبر نیست؛ پیوند اشتراک ویدیو از iCloud یا Google Drive یا فضای فایل را با https بگذارید."},400);
        const importId = uid();
        const key = "articles/"+articleId+"/"+uid()+".mp4";
        await env.DB.prepare("INSERT INTO article_video_imports (import_id,article_id,source_url,storage_key,caption,created_by,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)")
          .bind(importId,articleId,sourceUrl,key,text(payload.caption,300)||null,actor.id,stamp(),stamp()).run();
        await audit(env.DB,actor,"article_video_import_queued","article",articleId,{import_id:importId});
        // نخستین گام همین حالا در پس‌زمینه آغاز می‌شود و بقیه را کرون
        // دقیقه‌ای می‌گیرد؛ دبیر روی صفحه نمی‌ماند.
        const task = processPendingVideoImports(env,{limit:1}).catch(()=>{});
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(task);
        return json({ok:true,import_id:importId,status:"queued",message:"آوردن ویدیو از پیوند در پس‌زمینه آغاز شد؛ می‌توانید صفحه را ترک کنید و وضعیت را در همین پیش‌نویس ببینید."});
      }
      if (videoAction === "embed" && method === "POST") {
        const payload = await req.json().catch(() => ({}));
        const embed = parseVideoEmbedUrl(payload.url);
        if (!embed) return json({error:"این پیوند برای پخش مستقیم شناخته نشد؛ پیوند اشتراک Google Drive یا YouTube یا Vimeo را بگذارید و اشتراک فایل درایو را روی «هر کس که پیوند را دارد» بگذارید."},400);
        const caption = text(payload.caption,300) || null;
        await env.DB.prepare("UPDATE articles SET video_url=?,video_mime=?,video_caption=?,updated_at=? WHERE id=?")
          .bind(embed.embedUrl,embed.mime,caption,stamp(),articleId).run();
        const previousKey = videoStorageKey(article.video_url);
        if (previousKey) await env.DB.batch(articleVideoDeleteStatements(env.DB,previousKey)).catch(()=>{});
        await audit(env.DB,actor,publishedEdit?"article_published_video_changed":"article_video_embedded","article",articleId,{provider:embed.provider,embed_id:embed.id,published:publishedEdit,previous_video_url:article.video_url||null});
        return json({ok:true,published:publishedEdit,message:"ویدیو از پیوند وصل شد و در صفحه خبر با پخش‌کننده همان سرویس پخش می‌شود؛ بارگذاری فایل لازم نیست.",video_url:embed.embedUrl,video_mime:embed.mime,video_caption:caption});
      }
      if (videoAction === "import-status" && method === "GET") {
        const row = await env.DB.prepare("SELECT * FROM article_video_imports WHERE article_id=? ORDER BY created_at DESC LIMIT 1").bind(articleId).first().catch(()=>null);
        if (!row) return json({ok:true,import:null});
        return json({ok:true,import:{import_id:row.import_id,...videoImportProgress(row),video_url:row.status==="done"?"https://faslesevom.ir/media-video/"+row.storage_key:null}});
      }
      return json({error:"درخواست بارگذاری ویدیو شناخته نشد."},400);
    }
    const form = await req.formData();
    const file = form.get("video");
    const caption = text(form.get("video_caption"),300);
    if (!file || typeof file.arrayBuffer !== "function") return json({error:"فایل ویدیو انتخاب نشده است؛ نخست از گوشی یک ویدیو انتخاب کنید."},400);
    if (file.size < 1) return json({error:"فایل ویدیو خالی است؛ ویدیوی دیگری انتخاب کنید."},400);
    if (file.size > VIDEO_MAX_BYTES) return json({error:"حجم ویدیو "+(file.size/1048576).toFixed(1).replace(".", "٫")+" مگابایت است و از سقف ۳۰۰ مگابایت بیشتر است."},413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = detectVideoMime(bytes);
    if (!mime || !VIDEO_TYPES[mime]) return json({error:"فقط ویدیوهای MP4، MOV و WebM پذیرفته می‌شوند؛ قالب این فایل شناخته نشد."},415);
    const key = "articles/"+articleId+"/"+uid()+"."+VIDEO_TYPES[mime];
    try {
      await env.DB.batch(articleVideoInsertStatements(env.DB,{key,articleId,mime,bytes,createdAt:stamp(),createdBy:actor.id}));
    } catch (error) {
      console.error("Manual video store failed", articleId, file.size, String(error && error.message || error).slice(0,220));
      return json({error:"ذخیره ویدیو انجام نشد؛ دوباره تلاش کنید و اگر باز هم نشد، نسخه کم‌حجم‌تری انتخاب کنید."},503);
    }
    const videoUrl = "https://faslesevom.ir/media-video/"+key;
    await env.DB.prepare("UPDATE articles SET video_url=?,video_mime=?,video_caption=?,updated_at=? WHERE id=?")
      .bind(videoUrl,mime,caption||null,stamp(),articleId).run();
    const previousKey = videoStorageKey(article.video_url);
    if (previousKey && previousKey !== key) await env.DB.batch(articleVideoDeleteStatements(env.DB,previousKey));
    await audit(env.DB,actor,publishedEdit?"article_published_video_changed":"article_video_uploaded","article",articleId,{mime,size:file.size,published:publishedEdit,previous_video_url:article.video_url||null,uploader:actor.display_name||actor.email||actor.id});
    return json({ok:true,published:publishedEdit,message:publishedEdit?"ویدیوی خبر منتشرشده ثبت شد و روی سایت قابل پخش است.":"ویدیو ثبت شد و همراه خبر منتشر می‌شود.",video_url:videoUrl,video_mime:mime,video_caption:caption||null});
  }
  const qualityMatch = path.match(/^\/api\/articles\/([^/]+)\/quality$/);
  if (qualityMatch && method === "GET") {
    const id = decodeURIComponent(qualityMatch[1]);
    const article = await env.DB.prepare("SELECT id,author_id,desk_id,title,slug,kicker,lead,body,production_format,seo_title,meta_description,status FROM articles WHERE id=?").bind(id).first();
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
    const qualityMinimum = articleMinimumWords(article); if (words < qualityMinimum) add("body_length", "warning", "متن کمتر از حداقل انتشار است و برای انتشار عمومی باید تکمیل شود.", 15);
    if (!headings && words >= 300) add("structure", "warning", "برای متن بلند، میان‌تیترهای معنادار اضافه کنید.", 10);
    if (missingAlt) add("image_alt", "warning", "برای " + missingAlt + " تصویر، متن جایگزین توصیفی ثبت نشده است.", 10);
    if (!article.seo_title) add("seo_title", "info", "عنوان سئو جداگانه تنظیم نشده و عنوان اصلی استفاده می‌شود.", 5);
    if (!article.meta_description) add("meta_missing", "warning", "توضیحات متا ثبت نشده است.", 15);
    score = Math.max(0, score);
    return json({ quality: { score, grade: score >= 85 ? "خوب" : score >= 65 ? "نیازمند بهبود" : "ضعیف", words, title_length: titleLength, description_length: descriptionLength, lead_length: leadLength, headings, images: images.length, missing_alt: missingAlt, issues, note: "این ارزیابی ماشینی راهنماست و جایگزین داوری دبیر، راستی‌آزمایی یا سنجش کیفیت محتوایی نیست." } });
  }
  if (path === "/api/articles/bulk-publish" && method === "POST") {
    return json({error:"انتشار گروهی غیرفعال است؛ هر خبر باید از انتهای صفحه ویرایش و با کلیک صریح منتشر شود.",code:"EXPLICIT_PUBLISH_REQUIRED"},410);
  }
  if (path === "/api/articles/delete" && method === "POST") {
    if (!canUseWorkflows(actor) && !isInspector(actor) && !(actor.departmentDeskIds || []).length) {
      return json({ error: "حذف خبر در اختیار نقش شما نیست." }, 403);
    }
    const b = await bodyOf(req);
    const ids = Array.isArray(b.ids) ? [...new Set(b.ids.map(v => text(v, 80)).filter(Boolean))] : [];
    if (!ids.length) return json({ error: "ابتدا دست‌کم یک پیش‌نویس را انتخاب کنید." }, 400);
    if (ids.length > 100) return json({ error: "در هر نوبت حداکثر ۱۰۰ پیش‌نویس قابل حذف است." }, 400);
    const deleted = [], failures = [];
    for (const id of ids) {
      let result;
      try { result = await deletePublishedArticle(env, actor, id, { bulk: ids.length > 1 }); }
      catch (error) { result = { ok: false, id, error: "حذف انجام نشد: " + String(error && error.message || error).slice(0, 180) }; }
      if (result.ok) deleted.push({ id: result.id, title: result.title });
      else failures.push({ id, error: result.error });
    }
    return json({
      ok: failures.length === 0,
      deleted_count: deleted.length,
      failed_count: failures.length,
      deleted,
      failures,
      message: failures.length
        ? deleted.length + " پیش‌نویس حذف شد و " + failures.length + " مورد حذف نشد."
        : deleted.length + " پیش‌نویس حذف شد."
    });
  }


  const telegramDeleteMatch = path.match(/^\/api\/articles\/([^/]+)\/telegram-delete$/);
  if (telegramDeleteMatch && method === "POST") {
    if (!hasRole(actor, ["admin","chief_editor"])) return json({error:"فقط مدیر یا سردبیر ارشد می‌تواند پست خبر را از تلگرام حذف کند."},403);
    const id=decodeURIComponent(telegramDeleteMatch[1]);
    const article=await env.DB.prepare("SELECT id,title,slug FROM articles WHERE id=?").bind(id).first();
    if(!article)return json({error:"مطلب پیدا نشد."},404);
    const result=await deleteArticleFromTelegram(env,id,actor);
    if(!result.found)return json({ok:false,error:"پست ارسال‌شده‌ای از این خبر در تلگرام ثبت نشده است.",...result},409);
    return json({ok:result.ok,message:result.ok?"پست خبر از تلگرام حذف شد و دوباره خودکار ارسال نمی‌شود.":"حذف از تلگرام کامل نشد: "+(result.failures||[]).join("؛ "),...result},result.ok?200:502);
  }

  const telegramBackfillPath = "/api/telegram/published-backfill";
  if (path === telegramBackfillPath && (method === "GET" || method === "POST")) {
    if (!hasRole(actor, ["admin","chief_editor"])) return json({error:"فقط مدیر یا سردبیر ارشد می‌تواند ارسال گروهی خبرهای قبلی را اجرا کند."},403);
    if (!env.TELEGRAM_BOT_TOKEN) return json({error:"توکن ربات تلگرام در تنظیمات محرمانه سرور ثبت نشده است."},409);
    const stats = async () => env.DB.prepare(
      "SELECT " +
      "(SELECT COUNT(*) FROM articles WHERE status='published') AS published_total," +
      "(SELECT COUNT(DISTINCT a.id) FROM articles a JOIN desk_telegram_channels ch ON ch.desk_id=a.desk_id AND ch.is_active=1 WHERE a.status='published') AS eligible_total," +
      "(SELECT COUNT(DISTINCT a.id) FROM articles a WHERE a.status='published' AND a.published_at IS NOT NULL AND EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1 AND NOT EXISTS (SELECT 1 FROM article_telegram_deliveries x WHERE x.article_id=a.id AND x.channel_id=ch.id AND x.status IN ('sent','failed','sending')))) AS pending_total," +
      "(SELECT COUNT(*) FROM article_telegram_deliveries WHERE status='failed') AS failed_deliveries," +
      "(SELECT COUNT(*) FROM articles a WHERE a.status='published' AND NOT EXISTS (SELECT 1 FROM desk_telegram_channels ch WHERE ch.desk_id=a.desk_id AND ch.is_active=1)) AS no_destination"
    ).first();
    try{
      if (method === "GET") return json({ok:true,stats:await stats()});
      // فقط خبرهای ارسال‌نشده فرستاده می‌شوند؛ سوابق ارسال هرگز بازنشانی
      // نمی‌شود تا هیچ خبری دوبار به کانال نرود (تصمیم شهرام، ۲۲ آذر ۱۴۰۵).
      const result=await sendPendingPublishedArticlesToTelegram(env,{limit:5});
      return json({ok:true,processed:result.processed,sent:result.sent,errors:result.errors,stats:await stats()});
    }catch(e){
      console.error("Telegram published backfill failed",String(e&&e.message||e).slice(0,220));
      return json({error:"ارسال خبرهای ارسال‌نشده به تلگرام انجام نشد؛ اتصال ربات و مقصدهای فعال را بررسی و دوباره تلاش کنید."},502);
    }
  }

  const readinessMatch = path.match(/^\/api\/articles\/([^/]+)\/readiness$/);
  if (readinessMatch && method === "GET") {
    const id=decodeURIComponent(readinessMatch[1]);
    const article=await env.DB.prepare("SELECT a.*,"+IMAGE_VISUAL_COLUMNS+",d.title desk_title,d.code desk_code,q.status editorial_status,q.classification editorial_classification,q.decision_by manager_approved_by,q.chief_decision_by,q.chief_decision_at,q.site_manager_decision_by,q.site_manager_decision_at,q.dept_editor_approved_by,q.dept_editor_approved_at,du.display_name dept_editor_approved_name,cu.display_name chief_decision_name,su.display_name site_manager_decision_name FROM articles a LEFT JOIN desks d ON d.id=a.desk_id LEFT JOIN editorial_review_queue q ON q.id=(SELECT q2.id FROM editorial_review_queue q2 WHERE q2.article_id=a.id ORDER BY q2.updated_at DESC LIMIT 1) LEFT JOIN users du ON du.id=q.dept_editor_approved_by LEFT JOIN users cu ON cu.id=q.chief_decision_by LEFT JOIN users su ON su.id=q.site_manager_decision_by LEFT JOIN publication_workflows pw ON pw.id=(SELECT pw2.id FROM publication_workflows pw2 WHERE pw2.article_id=a.id ORDER BY pw2.updated_at DESC LIMIT 1) WHERE a.id=?").bind(id).first();
    if(!article)return json({error:"مطلب پیدا نشد."},404);
    const globalReader=isEditorialManager(actor)||hasRole(actor,["desk_editor","seo_editor","fact_checker","auditor"]);
    if(!globalReader&&!(actor.departmentDeskIds||[]).includes(article.desk_id)&&article.author_id!==actor.id)return json({error:"اجازه بررسی این مطلب را ندارید."},403);
    const risk=classifyEditorialRisk({title:article.title,lead:article.lead,body:article.body,deskTitle:article.desk_title||"",deskCode:article.desk_code||""});
    const approvalContext=await editorialApprovalContext(env.DB,id);
    const recordedApproval=hasRecordedEditorOrAdminApproval(article);
    const approvalEligibility=editorialApprovalEligibility({classification:risk.classification,status:article.status,sources:approvalContext.sources,claims:approvalContext.claims,manualSubjectLead:approvalContext.manualSubjectLead,formerBanned:risk.formerBanned,actorRoles:actor.roles,approvalRecorded:recordedApproval});
    const storedEditorialApproval=(Boolean(article.dept_editor_approved_by)&&risk.classification==="standard")||(risk.formerBanned&&recordedApproval);
    // کلیک انتشار دبیر دپارتمان/سردبیر/مدیر خودش تأیید تحریریه است؛
    // آماده‌بودن برای همین کاربر با مسیر تحریریه سنجیده می‌شود تا خبر
    // تک‌منبع معتبر بن‌بست «دو منبع» نگیرد (دو منبع فقط انتشار خودکار).
    const actorCanApprove=(actor.departmentDeskIds||[]).includes(article.desk_id)||isEditorialManager(actor);
    const actorIsApprover=isEditorOrAdminApprover(actor);
    const editorialPath=storedEditorialApproval||(actorCanApprove&&risk.classification==="standard")||(risk.formerBanned&&actorIsApprover);
    const readiness=await publicationReadiness(env.DB,id,article,{editorialApproval:editorialPath,manualSubjectLead:approvalContext.manualSubjectLead});
    const workflow=await env.DB.prepare("SELECT status,COALESCE(json_extract(input_json,'$.stop_reason'),json_extract(input_json,'$.last_publish_error')) AS stop_reason,json_extract(input_json,'$.stop_code') AS stop_code,json_extract(input_json,'$.image_error') AS image_error,radar_item_id,story_idea_id,article_id,input_json FROM publication_workflows WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first()||{};
    const state=evaluateArticleWorkflowState({
      article,
      workflow:{...workflow,status:["blocked","failed","image_blocked"].includes(workflow.status)&&article.status==="editing"&&risk.classification==="standard"&&article.image_url&&article.image_source_url&&article.image_license&&!["blocked","rejected"].includes(article.editorial_status)?"waiting_user":workflow.status},
      managerReview:{status:article.editorial_status,classification:article.editorial_classification,decision_by:article.manager_approved_by,chief_decision_by:article.chief_decision_by,site_manager_decision_by:article.site_manager_decision_by,dept_editor_approved_by:article.dept_editor_approved_by},
      risk:{classification:risk.classification,reason:risk.reason,blocked:risk.classification==="blocked",formerBanned:risk.formerBanned,requiresEditorOrAdminApproval:risk.requiresEditorOrAdminApproval},
      publicationReadiness:readiness,
      allowMissingImage:isInformationalArticle(article) || isMultimediaArticle(article),
      manualEditorialApproval:editorialPath
    });
    const reason=state.blockers.map(item=>item.message).filter(Boolean).join("؛ ")||(!state.canPublish&&state.status==="editing"?"کنترل نهایی انتشار هنوز تکمیل نشده است.":"");
    return json({readiness:{ready:state.canPublish,status:state.status,classification:risk.classification,reason:reason||"کنترل‌های انتشار کامل است؛ انتشار فقط با کلیک صریح کاربر انجام می‌شود.",next_action:state.canPublish?(editorialPath&&!storedEditorialApproval?"انتشار با تأیید تحریریه از انتهای صفحه ویرایش خبر":"انتشار از انتهای صفحه ویرایش خبر"):state.status==="waiting_manager"?"انتظار تأیید نهایی مدیر ارشد":state.status==="image_blocked"?"زنجیره تصویر با سقف زمانی مشخص همین حالا اجرا می‌شود و در نبود نامزد معتبر به تصویر تولیدشده یا عمومی می‌رسد؛ برای اقدام فوری دکمه «تلاش دوباره برای پیوست تصویر» را بزنید":"رفع مانع اعلام‌شده و تکمیل مرحله مربوط",blockers:state.blockers,editorial_approval:{eligible:approvalEligibility.eligible,approved_by:risk.formerBanned?(article.chief_decision_name||article.site_manager_decision_name||null):(article.dept_editor_approved_name||article.chief_decision_name||article.site_manager_decision_name||null),approved_at:risk.formerBanned?(article.chief_decision_at||article.site_manager_decision_at||null):(article.dept_editor_approved_at||article.chief_decision_at||article.site_manager_decision_at||null),former_banned:risk.formerBanned===true,approval_recorded:recordedApproval,reason:approvalEligibility.reason}}});
  }

  const editorialApprovalMatch = path.match(/^\/api\/articles\/([^/]+)\/editorial-approval$/);
  if (editorialApprovalMatch && method === "POST") {
    const id=decodeURIComponent(editorialApprovalMatch[1]);
    const article=await env.DB.prepare("SELECT a.id,a.title,a.lead,a.body,a.status,a.desk_id,a.author_id,d.title desk_title,d.code desk_code FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.id=?").bind(id).first();
    if(!article)return json({error:"مطلب پیدا نشد."},404);
    // دبیر منصوب همان دپارتمان، یا سردبیر/مدیر سایت با مسئولیت تحریریه ثبت‌شده.
    const departmentEditor=(actor.departmentDeskIds||[]).includes(article.desk_id);
    if(!departmentEditor&&!isEditorialManager(actor))return json({error:"تأیید تحریریه فقط در اختیار دبیر دپارتمان همین خبر یا مدیران تحریریه است؛ انتشار نهایی با مدیر ارشد است."},403);
    const b=await bodyOf(req).catch(()=>({})),note=text(b.note,500);
    const risk=classifyEditorialRisk({title:article.title,lead:article.lead,body:article.body,deskTitle:article.desk_title||"",deskCode:article.desk_code||""});
    if(risk.classification==="blocked"){
      await markArticleEditorialBlocked(env,id,risk.reason);
      return json({error:risk.reason,classification:"blocked"},409);
    }
    let queue=await env.DB.prepare("SELECT id,classification,status,chief_decision_by,site_manager_decision_by,dept_editor_approved_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first();
    if(queue&&queue.status==="rejected")return json({error:"این پرونده رد شده است و تأیید تحریریه برای آن ممکن نیست."},409);
    // ردیف قدیمی blocked دسته پیش‌تر ممنوعه به صف تأیید منتقل می‌شود.
    if(queue&&queue.status==="blocked"&&risk.formerBanned){
      await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,updated_at=? WHERE id=?").bind(risk.reason,stamp(),queue.id).run();
      queue={...queue,classification:"manager_review",status:"manager_review"};
    }else if(queue&&queue.status==="blocked")return json({error:"این پرونده مسدود شده است و تأیید تحریریه برای آن ممکن نیست."},409);
    const recordedApproval=hasRecordedEditorOrAdminApproval(queue||{});
    const approverSlot=editorOrAdminApprovalSlot(actor);
    const actorIsApprover=Boolean(approverSlot);
    if(risk.formerBanned&&!actorIsApprover){
      if(recordedApproval)return json({ok:true,editorial_approval:{eligible:true,approved_by:queue.chief_decision_by||queue.site_manager_decision_by,former_banned:true,approval_recorded:true,note:"تأیید مدیر رسانه یا سردبیر از پیش ثبت شده است."}});
      return json({error:FORMER_BANNED_APPROVAL_REASON,classification:risk.classification,former_banned:true},403);
    }
    const context=await editorialApprovalContext(env.DB,id);
    const eligibility=editorialApprovalEligibility({classification:risk.classification,status:article.status,sources:context.sources,claims:context.claims,manualSubjectLead:context.manualSubjectLead,formerBanned:risk.formerBanned,actorRoles:actor.roles,approvalRecorded:recordedApproval});
    if(!eligibility.eligible)return json({error:eligibility.reason,classification:risk.classification},409);
    const approvedAt=stamp();
    if(risk.formerBanned){
      // تأیید در ستون جایگاه خود تأییدکننده ثبت می‌شود؛ طبقه‌بندی حساس
      // می‌ماند و انتشار نهایی خبر دیگران همچنان با مدیر ارشد است.
      const slotColumns=DUAL_APPROVAL_SLOTS[approverSlot];
      const approvalNote=note||("تأیید "+slotColumns.label+" برای خبر دسته پیش‌تر ممنوعه ثبت شد.");
      if(queue){
        await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,decision_note=?,"+slotColumns.by+"=COALESCE("+slotColumns.by+",?),"+slotColumns.at+"=COALESCE("+slotColumns.at+",?),updated_at=? WHERE id=?")
          .bind(risk.reason,approvalNote,actor.id,approvedAt,approvedAt,queue.id).run();
      }else{
        await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,decision_note,"+slotColumns.by+","+slotColumns.at+") VALUES (?,?,'manager_review','manager_review',?,?,?,?)")
          .bind(uid(),id,risk.reason,approvalNote,actor.id,approvedAt).run();
      }
      await audit(env.DB,actor,"former_banned_editor_admin_approval","article",id,{note:approvalNote,desk_id:article.desk_id,slot:approverSlot,roles:actor.roles});
      return json({ok:true,editorial_approval:{eligible:true,approved_by:actor.id,approved_at:approvedAt,slot:approverSlot,former_banned:true,approval_recorded:true,note:approvalNote}});
    }
    if(queue){
      await env.DB.prepare("UPDATE editorial_review_queue SET classification='standard',status=CASE WHEN status IN ('awaiting_fact_check','approved') THEN status ELSE 'awaiting_fact_check' END,dept_editor_approved_by=?,dept_editor_approved_at=?,dept_editor_approval_note=?,updated_at=? WHERE id=?")
        .bind(actor.id,approvedAt,note||null,approvedAt,queue.id).run();
    }else{
      await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,dept_editor_approved_by,dept_editor_approved_at,dept_editor_approval_note) VALUES (?,?,'standard','awaiting_fact_check',?,?,?,?)")
        .bind(uid(),id,risk.reason,actor.id,approvedAt,note||null).run();
    }
    await audit(env.DB,actor,"editorial_department_approval","article",id,{note:note||null,desk_id:article.desk_id,role:departmentEditor?"department_editor":"chief_or_admin"});
    return json({ok:true,editorial_approval:{eligible:true,approved_by:actor.id,approved_at:approvedAt,note:note||null}});
  }

  const articleDetailMatch = path.match(/^\/api\/articles\/([^/]+)$/);
  if (articleDetailMatch && method === "GET") {
    const id=decodeURIComponent(articleDetailMatch[1]);
    const article=await env.DB.prepare("SELECT a.*,"+IMAGE_VISUAL_COLUMNS+",d.title desk_title,d.code desk_code,COALESCE(NULLIF(a.author_name,''),u.display_name) author_name,a.author_title,q.status editorial_status,q.classification editorial_classification,q.reason editorial_reason,q.decision_by manager_approved_by,q.decision_note manager_decision_note,q.chief_decision_by,q.chief_decision_at,q.site_manager_decision_by,q.site_manager_decision_at,q.dept_editor_approved_by,q.dept_editor_approved_at,(SELECT COUNT(*) FROM editorial_review_comments ec WHERE ec.queue_id=q.id) editorial_comment_count,(SELECT json_extract(w.input_json,'$.stop_reason') FROM publication_workflows w WHERE w.article_id=a.id ORDER BY w.updated_at DESC LIMIT 1) workflow_stop_reason,(SELECT json_extract(w.input_json,'$.regenerate_error') FROM publication_workflows w WHERE w.article_id=a.id ORDER BY w.updated_at DESC LIMIT 1) regenerate_error,(SELECT w.status FROM publication_workflows w WHERE w.article_id=a.id ORDER BY w.updated_at DESC LIMIT 1) workflow_status FROM articles a LEFT JOIN desks d ON d.id=a.desk_id LEFT JOIN users u ON u.id=a.author_id LEFT JOIN editorial_review_queue q ON q.id=(SELECT q2.id FROM editorial_review_queue q2 WHERE q2.article_id=a.id ORDER BY q2.updated_at DESC LIMIT 1) WHERE a.id=?").bind(id).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    const globalReader=isEditorialManager(actor)||hasRole(actor,["desk_editor","seo_editor","fact_checker","auditor"]);
    const inDepartment=(actor.departmentDeskIds||[]).includes(article.desk_id);
    if (!globalReader && !inDepartment && article.author_id!==actor.id) return json({error:"اجازه مشاهده این مطلب را ندارید."},403);
    article.word_count=countPublicationWords(article.body||"");
    article.incomplete=!article.manual_draft&&article.word_count<articleMinimumWords(article)&&!["published","corrected","archived"].includes(article.status);
    return json({article});
  }
  const artm = path.match(/^\/api\/articles\/([^/]+)$/);
  if (artm && method === "GET") {
    const id=decodeURIComponent(artm[1]);
    const article=await env.DB.prepare("SELECT a.id,a.title,a.slug,a.lead,a.body,a.status,a.seo_title,a.meta_description,a.image_url,a.image_alt,a.image_credit,a.image_license,a.image_source_url,"+IMAGE_VISUAL_COLUMNS+",a.desk_id,a.author_id,a.editor_id,a.published_at,a.created_at,a.updated_at,d.title desk_title,d.code desk_code,COALESCE(NULLIF(a.author_name,''),u.display_name) author_name,a.author_name stored_author_name,a.author_title,a.references_text,a.content_type,a.production_format,a.kicker,a.manual_draft,a.story_idea_id,pw.radar_item_id,pw.status workflow_status,json_extract(pw.input_json,'$.stop_code') workflow_stop_code,json_extract(pw.input_json,'$.stop_reason') workflow_stop_reason,a.video_url,a.video_caption,q.status editorial_status,q.reason editorial_reason,q.decision_note manager_decision_note,(SELECT COUNT(*) FROM editorial_review_comments ec WHERE ec.queue_id=q.id) editorial_comment_count,(SELECT COUNT(*) FROM article_telegram_deliveries td WHERE td.article_id=a.id AND td.status='sent' AND td.deleted_at IS NULL AND td.telegram_message_id IS NOT NULL) telegram_sent_count,(SELECT COUNT(*) FROM article_telegram_deliveries td WHERE td.article_id=a.id AND td.deleted_at IS NOT NULL) telegram_deleted_count FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 LEFT JOIN users u ON u.id=a.author_id LEFT JOIN editorial_review_queue q ON q.id=(SELECT q2.id FROM editorial_review_queue q2 WHERE q2.article_id=a.id ORDER BY q2.updated_at DESC LIMIT 1) WHERE a.id=?").bind(id).first();
    if (!article) return json({error:"مطلب پیدا نشد."},404);
    const globalArticleEditor=isEditorialManager(actor)||hasRole(actor,["desk_editor","seo_editor","fact_checker","auditor"]);
    const departmentDeskIds=actor.departmentDeskIds||[];
    if (!globalArticleEditor && !departmentDeskIds.includes(article.desk_id) && article.author_id!==actor.id) return json({error:"اجازه مشاهده این مطلب را ندارید."},403);
    article.word_count=countPublicationWords(article.body||"");
    const ready=publishReadyAssessment(article,{legalBlock:await legalAnglePublishBlock(article),queueReason:article.editorial_reason});
    article.publish_ready=ready.ready;article.publish_ready_reasons=ready.reasons;
    return json({article});
  }
  if (artm && method === "DELETE") {
    const id=decodeURIComponent(artm[1]);
    const result=await deletePublishedArticle(env,actor,id);
    if (!result.ok) return json({error:result.error},result.status||409);
    return json({ok:true,deleted:true,id});
  }
  if (artm && method === "PATCH") {
    const id=decodeURIComponent(artm[1]);
    const old=await env.DB.prepare("SELECT * FROM articles WHERE id=?").bind(id).first();
    if (!old) return json({error:"مطلب پیدا نشد."},404);
    const globalEditor=isEditorialManager(actor)||hasRole(actor,["desk_editor"]);
    const departmentDeskIds=actor.departmentDeskIds||[];
    const departmentEditor=!globalEditor && isDepartmentEditor(actor) && departmentDeskIds.includes(old.desk_id);
    const editor=globalEditor||departmentEditor;
    const seo=isEditorialManager(actor)||hasRole(actor,["seo_editor"]);
    const ownStory=old.story_idea_id?(await env.DB.prepare("SELECT created_by,assigned_editor_id FROM story_ideas WHERE id=?").bind(old.story_idea_id).first()):null;
    const ownArticle=old.author_id===actor.id||ownStory?.created_by===actor.id||ownStory?.assigned_editor_id===actor.id;
    if (!canReadEditorial(actor)) return json({error:"اجازه ویرایش این مطلب را ندارید."},403);
    if (!editor && (!ownArticle || ["published","corrected","archived"].includes(old.status))) return json({error:"اجازه ویرایش این مطلب را ندارید."},403);
    if (!globalEditor && isDepartmentEditor(actor) && !departmentEditor) return json({error:"این مطلب به دپارتمان شما تعلق ندارد."},403);
    const b=await bodyOf(req), kicker=b.kicker===undefined?(old.kicker||""):text(b.kicker,240), title=b.title===undefined?old.title:text(b.title,240), lead=b.lead===undefined?old.lead:text(b.lead,1200), body=b.body===undefined?old.body:normalizeBodyHtml(text(b.body,50000)); let deskId=b.desk_id===undefined?old.desk_id:(text(b.desk_id,80)||null); const authorName=b.author_name===undefined?(old.author_name||null):(text(b.author_name,160)||null), authorTitle=b.author_title===undefined?(old.author_title||null):(text(b.author_title,200)||null), referencesText=b.references_text===undefined?(old.references_text||null):(text(b.references_text,20000)||null);
    const productionFormat=b.production_format===undefined?normalizeProductionFormat(old.production_format):normalizeProductionFormat(b.production_format); if(b.production_format!==undefined&&productionFormat!==normalizeProductionFormat(old.production_format)&&old.content_type!=='article')return json({error:"تغییر قالب خبر با ذخیره ساده انجام نمی‌شود؛ از کشویی «قالب تولید» و دکمه «ذخیره قالب و تبدیل» استفاده کنید تا متن تازه تولید شود."},409);
    const moveToArticles=b.desk_id!==undefined&&text(b.desk_id,80)==='__articles__'; const contentType=moveToArticles?'article':(b.desk_id!==undefined&&deskId?'news':(old.content_type||'news')); if(moveToArticles)deskId=old.desk_id;
    // ویرایش پس از انتشار: خبر منتشرشده می‌ماند، نشانی و تاریخ انتشار
    // نخست ثابت است و ذخیره بدون صف تأیید دوباره روی سایت اعمال می‌شود.
    const publishedEdit=["published","corrected"].includes(old.status)&&(b.status===undefined||text(b.status,30)===old.status);
    const slug=publishedEdit?old.slug:(b.slug===undefined?old.slug:text(b.slug,180).toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-").replace(/^-|-$/g,""));
    if(publishedEdit&&!isEditorialManager(actor)&&!departmentEditor)return json({error:"ویرایش خبر منتشرشده فقط برای مدیران تحریریه یا دبیر همان دپارتمان مجاز است."},403);
    const seoTitle=b.seo_title===undefined?old.seo_title:(seo?text(b.seo_title,240):old.seo_title), meta=b.meta_description===undefined?old.meta_description:(seo?text(b.meta_description,320):old.meta_description);
    const imageUrl=normalizeImageUrl(b.image_url===undefined?old.image_url:(text(b.image_url,2000)||null)), imageAlt=b.image_alt===undefined?old.image_alt:(text(b.image_alt,300)||null), imageCredit=b.image_credit===undefined?old.image_credit:text(b.image_credit,300), imageLicense=b.image_license===undefined?old.image_license:(text(b.image_license,300)||null), imageSource=normalizeImageUrl(b.image_source_url===undefined?old.image_source_url:(text(b.image_source_url,2000)||null));
    if(imageUrl && !/^https:\/\//i.test(imageUrl)) return json({error:"نشانی تصویر باید HTTPS باشد."},400);
    if(Number(old.image_manual||0)===1 && b.image_url!==undefined && imageUrl!==old.image_url)
      return json({error:"عکس دستی قفل است و با ذخیره ویرایش جایگزین نمی‌شود؛ برای جایگزینی آگاهانه از «انتخاب عکس» و بارگذاری عکس تازه استفاده کنید.",code:"MANUAL_IMAGE_LOCKED"},409);
    const saveAsDraft=b.save_as_draft===true&&!["published","corrected","archived"].includes(old.status);
    let status=saveAsDraft?"draft":(b.status===undefined?old.status:text(b.status,30));
    const contentChanged=kicker!==(old.kicker||"")||title!==old.title||lead!==old.lead||body!==old.body;
    if(!saveAsDraft&&b.status===undefined&&contentChanged&& !["published","corrected","archived"].includes(old.status))status="editing";
    if(status==="published"&&old.status!=="published"&&b.explicit_publish!==true)return json({error:"انتشار فقط از مسیر نهایی صفحه ویرایش و با تأیید صریح کاربر مجاز است."},403);
    if(status==="published"&&!deskId)return json({error:"دپارتمان خبر مشخص نیست؛ ابتدا یکی از هفت دپارتمان خبری را انتخاب کنید، سپس دوباره «تأیید نهایی و انتشار» را بزنید.",code:"DEPARTMENT_REQUIRED",next_action:"انتخاب دپارتمان خبر روی همان کارت منتظر تأیید انتشار"},409);
    const statuses=["draft","fact_check","editing","seo_review","approved","published","corrected","archived"];
    if ((!title && !saveAsDraft) || !slug || !statuses.includes(status)) return json({error:"عنوان، نشانی یا وضعیت مطلب معتبر نیست."},400);
    if (departmentEditor && (!deskId || !departmentDeskIds.includes(deskId))) return json({error:"مطلب باید در بخش اختصاصی دپارتمان باقی بماند."},403);
    if (departmentEditor && !["draft","fact_check","editing","approved","published","corrected"].includes(status)) return json({error:"این مرحله برای دپارتمان مجاز نیست."},403);
    if (b.status!==undefined && status!==old.status && !editor && !(ownArticle && (status==="draft" || (old.manual_draft && status==="editing"))) && !(status==="fact_check" && hasRole(actor,["fact_checker"])) && !(status==="seo_review" && hasRole(actor,["seo_editor"]))) return json({error:"اجازه تغییر مرحله مطلب را ندارید."},403);
    const riskDesk = deskId ? await env.DB.prepare("SELECT title,code FROM desks WHERE id=?").bind(deskId).first() : null;
    const currentRisk = classifyEditorialRisk({ title: [kicker,title].filter(Boolean).join(" "), lead, body, deskTitle: riskDesk?.title || "", deskCode: riskDesk?.code || "" });
    const editorialQueue = await env.DB.prepare("SELECT id,classification,status,decision_by,chief_decision_by,site_manager_decision_by,dept_editor_approved_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first();
    const editorialTextChanged = contentChanged || deskId!==old.desk_id || imageUrl!==old.image_url || referencesText!==(old.references_text||null) || authorName!==(old.author_name||null) || authorTitle!==(old.author_title||null);
    if (currentRisk.classification === "blocked" && status !== "archived" && (status === "published" || contentChanged || status !== old.status)) {
      // دسته ممنوعه با ذخیره یا انتشار هم وارد تولید نمی‌شود؛ صف و گردش با
      // علت مسدود می‌شوند و متن تازه ذخیره نمی‌شود. بایگانی‌کردن مستثناست.
      await markArticleEditorialBlocked(env, id, currentRisk.reason);
      return json({error:currentRisk.reason,classification:"blocked",code:"EDITORIAL_POLICY_BLOCKED",workflow_status:"blocked"},409);
    }
    if (publishedEdit && editorialTextChanged && currentRisk.formerBanned) {
      // ویرایش خبر منتشرشده هم میان‌بُر نیست: متن تازه دسته پیش‌تر ممنوعه
      // فقط با تأیید ثبت‌شده سردبیر/مدیر سامانه یا ویرایش خود تأییدکننده
      // (با ثبت تأییدش) روی سایت می‌نشیند.
      const approverSlot=editorOrAdminApprovalSlot(actor);
      const deptScoped=Boolean(approverSlot);
      if(!hasRecordedEditorOrAdminApproval(editorialQueue||{})&&!(approverSlot&&deptScoped)){
        if(editorialQueue)await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,updated_at=? WHERE id=?").bind(FORMER_BANNED_APPROVAL_REASON,stamp(),editorialQueue.id).run();
        else await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),id,FORMER_BANNED_APPROVAL_REASON).run();
        await audit(env.DB,actor,"former_banned_approval_requested","article",id,{via:"published_edit"});
        return json({ok:false,status:"waiting_manager",waiting_for:"editor_or_admin_approval",former_banned:true,message:FORMER_BANNED_APPROVAL_REASON,reason:FORMER_BANNED_APPROVAL_REASON},202);
      }
      if(approverSlot&&deptScoped&&!hasRecordedEditorOrAdminApproval(editorialQueue||{})){
        const cols=DUAL_APPROVAL_SLOTS[approverSlot];
        if(editorialQueue)await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',"+cols.by+"=COALESCE("+cols.by+",?),"+cols.at+"=COALESCE("+cols.at+",?),updated_at=? WHERE id=?").bind(actor.id,stamp(),stamp(),editorialQueue.id).run();
        else await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,"+cols.by+","+cols.at+") VALUES (?,?,'manager_review','approved',?,?,?)").bind(uid(),id,FORMER_BANNED_APPROVAL_REASON,actor.id,stamp()).run();
        await audit(env.DB,actor,"former_banned_editor_admin_approval","article",id,{slot:approverSlot,roles:actor.roles,via:"published_edit"});
      }
    }
    if (!publishedEdit && status==="published" && currentRisk.classification==="manager_review" && editorialTextChanged) {
      return json({error:"متن خبر حساس تغییر کرده است؛ ابتدا تغییرات را ذخیره کنید تا تصمیم مدیر یا سردبیر برای نسخه جدید ثبت شود."},409);
    }
    if (status==="approved" && departmentEditor && currentRisk.classification === "manager_review" && !editorialQueue?.decision_by) {
      return json({error:"دبیر دپارتمان اختیار تأیید یا انتشار خبرهای امنیتی و حساس را ندارد؛ تصمیم مدیر یا سردبیر الزامی است."},403);
    }
    if (!publishedEdit && (title!==old.title || lead!==old.lead || body!==old.body)) {
      await env.DB.prepare("UPDATE article_claims SET status='unverified',assessment=NULL,checked_by=NULL,checked_at=NULL,updated_at=? WHERE article_id=?").bind(stamp(),id).run();
    }
    if (!publishedEdit && status==="published" && old.status!=="published" && currentRisk.formerBanned && !hasRole(actor,["media_manager","chief_editor"]) && !hasRecordedEditorOrAdminApproval(editorialQueue||{})) {
      // مدیر ارشد با نقش مدیر توسعه به‌تنهایی تأییدکننده دسته پیش‌تر
      // ممنوعه نیست؛ نخست تأیید ثبت‌شده مدیر رسانه یا سردبیر لازم است.
      if(editorialQueue)await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,updated_at=? WHERE id=?").bind(FORMER_BANNED_APPROVAL_REASON,stamp(),editorialQueue.id).run();
      else await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),id,FORMER_BANNED_APPROVAL_REASON).run();
      await env.DB.prepare("UPDATE publication_workflows SET status='waiting_manager',current_step='در انتظار تأیید مدیر رسانه یا سردبیر',input_json=json_set(COALESCE(input_json,'{}'),'$.waiting_for','تأیید مدیر رسانه یا سردبیر','$.last_publish_error',?),updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')").bind(FORMER_BANNED_APPROVAL_REASON,stamp(),id).run();
      await audit(env.DB,actor,"former_banned_approval_requested","article",id,{});
      return json({ok:false,status:"waiting_manager",waiting_for:"editor_or_admin_approval",former_banned:true,message:FORMER_BANNED_APPROVAL_REASON,reason:FORMER_BANNED_APPROVAL_REASON},202);
    }
    if (!publishedEdit && status==="published" && old.status!=="published" && !(await canPublishDirectly(env, actor, old.desk_id))) {
      // خبر دیگران: دستور انتشار فقط پرونده را به صف مدیر ارشد می‌برد.
      if(editorialQueue)await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,decision_by=NULL,decision_at=NULL,decision_note=NULL,updated_at=? WHERE id=?").bind(SENIOR_APPROVAL_REASON,stamp(),editorialQueue.id).run();
      else await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),id,SENIOR_APPROVAL_REASON).run();
      await env.DB.prepare("UPDATE publication_workflows SET status='waiting_manager',current_step='در انتظار تأیید نهایی مدیر ارشد',input_json=json_set(COALESCE(input_json,'{}'),'$.waiting_for','تأیید نهایی مدیر ارشد سایت','$.last_publish_error',?),updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')").bind(SENIOR_APPROVAL_REASON,stamp(),id).run();
      await audit(env.DB,actor,"senior_manager_approval_requested","article",id,{});
      return json({ok:false,status:"waiting_manager",waiting_for:"senior_manager",message:SENIOR_APPROVAL_REASON,reason:SENIOR_APPROVAL_REASON},202);
    }
    if (!publishedEdit && status==="published") {
      const risk = currentRisk;
      if (risk.classification === "manager_review") {
        let review = await env.DB.prepare("SELECT id,classification,status,decision_by,chief_decision_by,site_manager_decision_by FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first();
        if (!review) {
          const queueId=uid();
          await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(queueId,id,risk.reason).run();
          review={id:queueId,classification:"manager_review",status:"manager_review",decision_by:null};
        } else if (review.classification!=="manager_review") {
          await env.DB.prepare("UPDATE editorial_review_queue SET " + QUEUE_MANAGER_TRANSITION + ",reason=?,updated_at=? WHERE id=?").bind(risk.reason,stamp(),review.id).run();
          review={...review,classification:"manager_review",status:"manager_review",decision_by:null};
        }
        // تأیید دوگانه حساس برداشته شده است: کلیک انتشار مدیر ارشد همان
        // تأیید نهایی است و روی صف ثبت می‌شود. برای دسته پیش‌تر ممنوعه،
        // کلیک مدیر سامانه (admin) هم‌زمان تأیید مدیر سامانه است و در
        // ستون جایگاه خودش ثبت می‌شود؛ بدون آن و بدون تأیید ثبت‌شده دبیر،
        // گیت بالاتر انتشار را به صف برگردانده است.
        if(risk.formerBanned&&hasRole(actor,["media_manager","chief_editor"])){
          const slot=editorOrAdminApprovalSlot(actor),cols=DUAL_APPROVAL_SLOTS[slot];
          await env.DB.prepare("UPDATE editorial_review_queue SET status='approved',decision_by=?,decision_at=?,decision_note=?,"+cols.by+"=COALESCE("+cols.by+",?),"+cols.at+"=COALESCE("+cols.at+",?),updated_at=? WHERE id=?")
            .bind(actor.id,stamp(),"تأیید "+cols.label+" و تأیید نهایی با دستور صریح انتشار خبر دسته پیش‌تر ممنوعه",actor.id,stamp(),stamp(),review.id).run();
          await audit(env.DB,actor,"former_banned_editor_admin_approval","article",id,{slot,roles:actor.roles,via:"publish_click"});
        }else{
          await env.DB.prepare("UPDATE editorial_review_queue SET status='approved',decision_by=?,decision_at=?,decision_note=?,updated_at=? WHERE id=?")
            .bind(actor.id,stamp(),"تأیید نهایی مدیر ارشد با دستور صریح انتشار",stamp(),review.id).run();
        }
        if(editorialQueue){editorialQueue.decision_by=actor.id;editorialQueue.status="approved";}
      }
    }
    const directWorkflowPublish=["draft","fact_check","editing","seo_review"].includes(old.status)&&(await canPublishDirectly(env,actor,old.desk_id))&&(currentRisk.classification==="standard"||currentRisk.classification==="manager_review");
    if (!publishedEdit && status==="published" && old.status!=="published" && old.status!=="approved" && !directWorkflowPublish) return json({error:"این خبر هنوز از مراحل الزامی تحریریه عبور نکرده یا مجوز انتشار مستقیم ندارد."},409);
    if (["published","corrected"].includes(status) && (!body.trim() || !lead.trim())) return json({error:"برای انتشار، متن و لید مطلب باید تکمیل باشد."},400);
    const publicationBody = stripInternalDraftNotice(body);
    const publishMinimum = articleMinimumWords({ title, lead, kicker, slug, desk_id: deskId, production_format: productionFormat });
    if (!publishedEdit && status==="published" && countPublicationWords(publicationBody) < publishMinimum) return json({error:"متن برای انتشار باید دست‌کم " + (publishMinimum === 800 ? "۸۰۰" : "۲۵۰") + " واژه داشته باشد."},409);
    if (!publishedEdit && status==="published") {
      const legalBlock = await legalAnglePublishBlock({title,lead,kicker,slug,body:publicationBody,desk_id:deskId,production_format:productionFormat});
      if (legalBlock) return json({error:legalBlock,code:"LEGAL_ANGLE_REQUIRED"},409);
      if (!imageUrl && deskId !== "desk-multimedia" && !isInformationalArticle({title,lead,kicker,slug,desk_id:deskId}))
        return json({error:"عکس پذیرفته‌شده خبر پیوست نشده است؛ انتشار بدون عکس انجام نمی‌شود.",code:"IMAGE_REQUIRED"},409);
    }
    let implicitEditorialApproval=false;
    if (!publishedEdit && status==="published") {
      const storedEditorialApproval = !contentChanged && ((currentRisk.classification === "standard" && Boolean(editorialQueue?.dept_editor_approved_by)) || (currentRisk.formerBanned && hasRecordedEditorOrAdminApproval(editorialQueue||{})));
      // دستور انتشار صریح دبیر دپارتمان/سردبیر/مدیر برای خبر عادی، همان
      // تأیید تحریریه است و ثبت می‌شود؛ گیت دو منبع فقط انتشار خودکار/
      // هوشمند را می‌بندد. ادعای ناقض و دسته ممنوعه همچنان مانع مطلق‌اند.
      const actorCanApprove=(actor.departmentDeskIds||[]).includes(deskId)||isEditorialManager(actor);
      const approvalContext=await editorialApprovalContext(env.DB,id);
      if(!storedEditorialApproval&&actorCanApprove&&currentRisk.classification==="standard"){
        implicitEditorialApproval=editorialApprovalEligibility({classification:currentRisk.classification,status:old.status,sources:approvalContext.sources,claims:approvalContext.claims,manualSubjectLead:approvalContext.manualSubjectLead}).eligible;
      }
      const readiness = await publicationReadiness(env.DB,id,{...old,title,lead,body:publicationBody,image_url:imageUrl,image_source_url:imageSource,image_license:imageLicense},{editorialApproval:storedEditorialApproval||implicitEditorialApproval,manualSubjectLead:approvalContext.manualSubjectLead});
      const workflow = await env.DB.prepare("SELECT status,COALESCE(json_extract(input_json,'$.stop_reason'),json_extract(input_json,'$.last_publish_error')) AS stop_reason,json_extract(input_json,'$.image_error') AS image_error,radar_item_id,story_idea_id,article_id,input_json FROM publication_workflows WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first() || {};
      const review = await env.DB.prepare("SELECT id,classification,status,decision_by,chief_decision_by,site_manager_decision_by,dept_editor_approved_by,reason FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first() || {};
      const workflowState = evaluateArticleWorkflowState({
        article:{...old,title,lead,body:publicationBody,status:old.status,image_url:imageUrl,image_source_url:imageSource,image_license:imageLicense},
        workflow:{...workflow,status:["blocked","failed","image_blocked"].includes(workflow.status)&&old.status==="editing"&&currentRisk.classification==="standard"&&imageUrl&&imageSource&&imageLicense&&!["blocked","rejected"].includes(review.status)?"waiting_user":workflow.status},
        managerReview:review,
        risk:{classification:currentRisk.classification,reason:currentRisk.reason,blocked:currentRisk.classification==="blocked",formerBanned:currentRisk.formerBanned,requiresEditorOrAdminApproval:currentRisk.requiresEditorOrAdminApproval},
        publicationReadiness:readiness,
        allowMissingImage:isInformationalArticle({title,lead,kicker,slug,desk_id:deskId}) || deskId === "desk-multimedia",
        manualEditorialApproval:implicitEditorialApproval || storedEditorialApproval
      });
      if(workflowState.status==="waiting_manager"){
        const reason=workflowState.blockers[0]?.message||"تأیید مدیر یا سردبیر الزامی است.";
        if(!review.id)await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),id,reason).run();
        else await env.DB.prepare("UPDATE editorial_review_queue SET " + QUEUE_MANAGER_TRANSITION + ",reason=?,updated_at=? WHERE id=?").bind(reason,stamp(),review.id).run();
        await env.DB.prepare("UPDATE publication_workflows SET status='waiting_manager',current_step='در انتظار تأیید نهایی مدیر ارشد',input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')").bind(reason,stamp(),id).run();
        return json({ok:false,status:"waiting_manager",message:"پرونده به صف تأیید مدیر یا سردبیر منتقل شد.",reason},202);
      }
      if(["blocked","image_blocked"].includes(workflowState.status)||!workflowState.canPublish){
        const reason=workflowState.blockers.map(x=>x.message).filter(Boolean).join("؛ ")||readiness.reason||"شرایط انتشار هنوز تکمیل نشده است.";
        return json({error:reason,code:workflowState.status==="image_blocked"?"IMAGE_BLOCKED":"PUBLICATION_BLOCKED",workflow_status:workflowState.status,blockers:workflowState.blockers},409);
      }
    }
    if (contentType!=='article' && deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1 AND code IN ('rights','society','education-public','economy','multimedia','world','daily-report')").bind(deskId).first())) return json({error:"مطلب باید به یکی از هفت دپارتمان خبری فصل سوم متصل باشد."},400);
    const publishedAt=publishedEdit?old.published_at:(status==="published"?(old.published_at || stamp()):old.published_at);
    await env.DB.prepare("INSERT INTO article_versions (id,article_id,version_number,snapshot_json,changed_by,change_note) VALUES (?,?,?,?,?,?)").bind(uid(),id,Number((await env.DB.prepare("SELECT COALESCE(MAX(version_number),0)+1 n FROM article_versions WHERE article_id=?").bind(id).first()).n),JSON.stringify({kicker:old.kicker,title:old.title,slug:old.slug,lead:old.lead,body:old.body,status:old.status,seo_title:old.seo_title,meta_description:old.meta_description,image_url:old.image_url,image_alt:old.image_alt,image_credit:old.image_credit,image_license:old.image_license,image_source_url:old.image_source_url}),actor.id,text(b.change_note,300) || "ثبت نسخه پیش از ویرایش").run();
    const imageManual = !imageUrl ? 0 : (imageUrl !== old.image_url ? 1 : Number(old.image_manual || 0));
    await env.DB.prepare("UPDATE articles SET kicker=?,title=?,slug=?,lead=?,body=?,desk_id=?,author_name=?,author_title=?,references_text=?,content_type=?,production_format=?,seo_title=?,meta_description=?,image_url=?,image_alt=?,image_credit=?,image_license=?,image_source_url=?,image_manual=?,status=?,manual_draft=?,published_at=?,editor_id=?,updated_at=? WHERE id=?").bind(kicker || null,title||"پیش‌نویس بدون عنوان",slug,lead || null,publicationBody,deskId,authorName,authorTitle,referencesText,contentType,productionFormat,seoTitle || null,meta || null,imageUrl,imageAlt||null,imageCredit||null,imageLicense||null,imageSource,imageManual,status,saveAsDraft?1:(status==="published"?0:Number(old.manual_draft||0)),publishedAt,editor?actor.id:old.editor_id,stamp(),id).run();
    if(old.status==="archived"&&status==="editing"){
      // بازگرداندن از بایگانی میان‌بُر انتشار نیست: تأیید دوگانه و تأیید
      // دبیر قبلی باطل، ادعاها بازنشانی و گردش به مرحله ویرایش برمی‌گردد
      // تا همه کنترل‌ها از نو روی همین نسخه اجرا شوند.
      await env.DB.prepare("UPDATE article_claims SET status='unverified',assessment=NULL,checked_by=NULL,checked_at=NULL,updated_at=? WHERE article_id=?").bind(stamp(),id).run();
      const restoredClassification=currentRisk.classification==="manager_review"?"manager_review":"standard";
      const restoredQueueStatus=restoredClassification==="manager_review"?"manager_review":"awaiting_fact_check";
      if(editorialQueue){
        await env.DB.prepare("UPDATE editorial_review_queue SET classification=?,status=?," + QUEUE_DECISION_RESET + ",reason=?,updated_at=? WHERE id=?")
          .bind(restoredClassification,restoredQueueStatus,"خبر بایگانی‌شده به گردش کار برگشت؛ تأییدهای قبلی باطل شدند و کنترل‌ها از نو اجرا می‌شوند.",stamp(),editorialQueue.id).run();
      }else{
        await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,?,?,?)")
          .bind(uid(),id,restoredClassification,restoredQueueStatus,"خبر بایگانی‌شده به گردش کار برگشت؛ کنترل‌ها از نو اجرا می‌شوند.").run();
      }
      await env.DB.prepare("UPDATE publication_workflows SET status=?,current_step=?,input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',''),updated_at=? WHERE article_id=? AND status NOT IN ('completed','blocked','image_blocked')")
        .bind(restoredClassification==="manager_review"?"waiting_manager":"waiting_user",restoredClassification==="manager_review"?"در انتظار تأیید مدیر یا سردبیر":"ویرایش خبر",stamp(),id).run();
      await audit(env.DB,actor,"article_restored_from_archive","article",id,{classification:restoredClassification});
    }
    if(!publishedEdit&&status==="published"&&implicitEditorialApproval){
      const approvedAt=stamp();
      if(editorialQueue)await env.DB.prepare("UPDATE editorial_review_queue SET dept_editor_approved_by=?,dept_editor_approved_at=?,dept_editor_approval_note=?,updated_at=? WHERE id=?").bind(actor.id,approvedAt,"تأیید تحریریه با دستور صریح انتشار دبیر/سردبیر/مدیر",approvedAt,editorialQueue.id).run();
      else await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason,dept_editor_approved_by,dept_editor_approved_at,dept_editor_approval_note) VALUES (?,?,'standard','awaiting_fact_check',?,?,?,?)").bind(uid(),id,currentRisk.reason,actor.id,approvedAt,"تأیید تحریریه با دستور صریح انتشار دبیر/سردبیر/مدیر").run();
      await audit(env.DB,actor,"editorial_department_approval","article",id,{note:"implicit_publish_click",desk_id:deskId});
    }
    if(!publishedEdit&&status==="published"){
      const finalSteps=["ثبت خبر","تدوین","راستی‌آزمایی","کنترل تحریریه","تصمیم مدیر","آماده انتشار","منتشرشده"].map((label,index)=>({key:String(index+1),label,status:"completed"}));
      await env.DB.prepare("UPDATE publication_workflows SET status='completed',current_step='منتشرشده',progress=100,steps_json=?,updated_at=? WHERE article_id=?")
        .bind(JSON.stringify(finalSteps),stamp(),id).run();
    }
    if (!publishedEdit && !saveAsDraft && editorialTextChanged && editorialQueue) {
      // ویرایش متن همه تأییدها را باطل می‌کند: تأیید دوگانه و تأیید دبیر.
      if (currentRisk.classification === "blocked") {
        await env.DB.prepare("UPDATE editorial_review_queue SET classification='blocked',status='blocked'," + QUEUE_DECISION_RESET + ",reason=?,updated_at=? WHERE id=?")
          .bind(currentRisk.reason,stamp(),editorialQueue.id).run();
      } else if (currentRisk.classification === "manager_review") {
        await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review'," + QUEUE_DECISION_RESET + ",reason=?,updated_at=? WHERE id=?")
          .bind(currentRisk.reason,stamp(),editorialQueue.id).run();
      } else if (editorialQueue.classification !== "standard" || editorialQueue.decision_by || editorialQueue.chief_decision_by || editorialQueue.site_manager_decision_by || editorialQueue.dept_editor_approved_by) {
        await env.DB.prepare("UPDATE editorial_review_queue SET classification='standard',status='awaiting_fact_check'," + QUEUE_DECISION_RESET + ",reason=?,updated_at=? WHERE id=?")
          .bind(currentRisk.reason,stamp(),editorialQueue.id).run();
      }
    }
    let savedWorkflowState=null;
    if(b.status===undefined&&contentChanged&&status==="editing"){
      // ذخیره صرف فقط کنترل ساختاری می‌خواهد؛ fetch زنده در انتشار انجام می‌شود.
      // آماده‌بودن با مسیر تحریریه سنجیده می‌شود تا علت توقف ذخیره‌شده
      // «دو منبع» نباشد؛ آن شرط فقط انتشار خودکار/هوشمند است.
      const saveApprovalContext=await editorialApprovalContext(env.DB,id);
      const saveEditorialPath=currentRisk.classification==="standard"&&((actor.departmentDeskIds||[]).includes(deskId)||hasRole(actor,["chief_editor","admin"]))&&editorialApprovalEligibility({classification:currentRisk.classification,status:status,sources:saveApprovalContext.sources,claims:saveApprovalContext.claims,manualSubjectLead:saveApprovalContext.manualSubjectLead}).eligible;
      const readiness=await publicationReadiness(env.DB,id,{...old,title,lead,body:publicationBody,image_url:imageUrl,image_source_url:imageSource,image_license:imageLicense},{live:false,editorialApproval:saveEditorialPath,manualSubjectLead:saveApprovalContext.manualSubjectLead});
      const workflow=await env.DB.prepare("SELECT status,COALESCE(json_extract(input_json,'$.stop_reason'),json_extract(input_json,'$.last_publish_error')) AS stop_reason,json_extract(input_json,'$.image_error') AS image_error,radar_item_id,story_idea_id,article_id,input_json FROM publication_workflows WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first()||{};
      const review=await env.DB.prepare("SELECT id,classification,status,decision_by,chief_decision_by,site_manager_decision_by,dept_editor_approved_by,reason FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(id).first()||{};
      savedWorkflowState=evaluateArticleWorkflowState({
        article:{...old,title,lead,body:publicationBody,status,image_url:imageUrl,image_source_url:imageSource,image_license:imageLicense},
        workflow:{...workflow,status:["blocked","failed","image_blocked"].includes(workflow.status)&&currentRisk.classification==="standard"&&imageUrl&&imageSource&&imageLicense&&!["blocked","rejected"].includes(review.status)?"waiting_user":workflow.status},
        managerReview:review,
        risk:{classification:currentRisk.classification,reason:currentRisk.reason,blocked:currentRisk.classification==="blocked",formerBanned:currentRisk.formerBanned,requiresEditorOrAdminApproval:currentRisk.requiresEditorOrAdminApproval},
        publicationReadiness:readiness
      });
      const workflowStatus=savedWorkflowState.status==="waiting_manager"?"waiting_manager":savedWorkflowState.status==="blocked"?"blocked":savedWorkflowState.status==="image_blocked"?"image_blocked":"waiting_user";
      const stopReason=savedWorkflowState.blockers.map(x=>x.message).filter(Boolean).join("؛ ");
      if(workflowStatus==="waiting_manager"){
        if(!review.id)await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),id,stopReason||"تأیید مدیر یا سردبیر الزامی است.").run();
        else if(review.classification!=="manager_review")await env.DB.prepare("UPDATE editorial_review_queue SET " + QUEUE_MANAGER_TRANSITION + ",reason=?,updated_at=? WHERE id=?").bind(stopReason,stamp(),review.id).run();
      }
      await env.DB.prepare("UPDATE publication_workflows SET status=?,current_step=?,input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')")
        .bind(workflowStatus,workflowStatus==="waiting_manager"?"در انتظار تأیید مدیر یا سردبیر":workflowStatus==="blocked"?"مسدود بر اساس سیاست تحریریه":workflowStatus==="image_blocked"?"کنترل تصویر":savedWorkflowState.canPublish?"آماده انتشار با کلیک کاربر":"ویرایش خبر",stopReason,stamp(),id).run();
    }
    if (currentRisk.classification === "blocked" && status === "archived" && !editorialTextChanged) {
      await markArticleEditorialBlocked(env, id, currentRisk.reason);
    }
    const changedFields=[["kicker",kicker||null,old.kicker||null],["title",title,old.title],["lead",lead,old.lead],["body",publicationBody,old.body],["desk_id",deskId,old.desk_id],["seo_title",seoTitle||null,old.seo_title],["meta_description",meta||null,old.meta_description],["image_url",imageUrl,old.image_url],["author_name",authorName,old.author_name||null],["author_title",authorTitle,old.author_title||null]].filter(([,next,prev])=>next!==prev).map(([field])=>field);
    await audit(env.DB,actor,publishedEdit?"article_published_edited":"article_updated","article",id,{status,workflow_status:savedWorkflowState?.status||null,published_edit:publishedEdit,changed_fields:changedFields,slug});
    if(status==="published"||status==="corrected")await recordFinancePublishEvent(env.DB,id,status==="corrected"?"corrected":"published",publishedAt);
    if(!publishedEdit&&status==="published"&&old.story_idea_id){
      await env.DB.prepare("UPDATE story_ideas SET status='published',updated_at=? WHERE id=?").bind(stamp(),old.story_idea_id).run();
    }
    let telegram = null;
    if (!publishedEdit && status === "published") {
      const publishedArticle = await env.DB.prepare("SELECT a.id,a.desk_id,a.title,a.slug,a.lead,a.image_url,d.title desk_title FROM articles a LEFT JOIN desks d ON d.id=a.desk_id AND d.is_active=1 WHERE a.id=?").bind(id).first();
      telegram = await sendPublishedArticleToTelegram(env, publishedArticle);
    }
    return json({ok:true,status,published_at:publishedAt,telegram,published_edit:publishedEdit,message:publishedEdit?"ویرایش خبر منتشرشده ذخیره و روی سایت اعمال شد.":undefined,changed_fields:changedFields,article:{id,title,slug,desk_id:deskId,status},workflow_status:savedWorkflowState?.status||null,can_publish:savedWorkflowState?.canPublish===true,workflow_blockers:savedWorkflowState?.blockers||[]});
  }
  const asrc = path.match(/^\/api\/articles\/([^/]+)\/sources$/);
  if (asrc && (method === "GET" || method === "POST")) {
    if (!canUseWorkflows(actor)) return json({error:"اجازه پیوند منبع ندارید."},403);
    const articleId=decodeURIComponent(asrc[1]), b=await bodyOf(req), sourceId=text(b.source_id,80), note=text(b.note,1000);
    const linkedArticle = await env.DB.prepare("SELECT id,author_id,status,desk_id FROM articles WHERE id=?").bind(articleId).first();
    if (!linkedArticle) return json({error:"مطلب پیدا نشد."},404);
    const sourceEditor=isEditorialManager(actor)||hasRole(actor,["desk_editor","fact_checker"]);
    const sourceDepartmentAccess=(actor.departmentDeskIds||[]).includes(linkedArticle.desk_id);
    if (!sourceEditor && !sourceDepartmentAccess && linkedArticle.author_id!==actor.id) return json({error:"اجازه دسترسی به منابع این مطلب را ندارید."},403);
    if (method === "GET") {
      const rows=await env.DB.prepare("SELECT s.id,s.title,s.source_type,s.url,s.reliability_note,asr.note FROM article_sources asr JOIN sources s ON s.id=asr.source_id WHERE asr.article_id=? ORDER BY s.title").bind(articleId).all();
      return json({sources:rows.results||[]});
    }
    if (!canUseWorkflows(actor) && !sourceDepartmentAccess && linkedArticle.author_id!==actor.id) return json({error:"اجازه پیوند منبع به این مطلب را ندارید."},403);
    if (["published","corrected","archived"].includes(linkedArticle.status) && !(isEditorialManager(actor)||hasRole(actor,["desk_editor"]))) return json({error:"برای مطلب نهایی‌شده اجازه تغییر منبع ندارید."},403);
    if (!(await env.DB.prepare("SELECT id FROM sources WHERE id=?").bind(sourceId).first())) return json({error:"منبع پیدا نشد."},404);
    await env.DB.prepare("INSERT OR REPLACE INTO article_sources (article_id,source_id,note) VALUES (?,?,?)").bind(articleId,sourceId,note || null).run();
    await env.DB.prepare("UPDATE publication_workflows SET status='in_progress',current_step='راستی‌آزمایی ادعاها',progress=55,updated_at=? WHERE article_id=? AND mode='manual'").bind(stamp(),articleId).run();
    await env.DB.prepare("UPDATE article_claims SET status='unverified',assessment=NULL,checked_by=NULL,checked_at=NULL,updated_at=? WHERE article_id=?").bind(stamp(),articleId).run();
    await env.DB.prepare("UPDATE editorial_review_queue SET status=CASE WHEN classification='manager_review' THEN 'manager_review' ELSE 'awaiting_fact_check' END," + QUEUE_DECISION_RESET + ",updated_at=? WHERE article_id=? AND status NOT IN ('published','rejected','blocked')").bind(stamp(),articleId).run();
    await audit(env.DB,actor,"article_source_linked","article",articleId,{source_id:sourceId});
    return json({ok:true});
  }
  const claimsForArticle = path.match(/^\/api\/articles\/([^/]+)\/claims$/);
  if (claimsForArticle && (method === "GET" || method === "POST")) {
    const articleId = decodeURIComponent(claimsForArticle[1]);
    const article = await env.DB.prepare("SELECT id,author_id,desk_id FROM articles WHERE id=?").bind(articleId).first();
    if (!article) return json({ error: "مطلب پیدا نشد." }, 404);
    const editor = isEditorialManager(actor) || hasRole(actor, ["desk_editor","fact_checker"]) || (actor.departmentDeskIds||[]).includes(article.desk_id);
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
    await audit(env.DB,actor,"claim_created","article_claim",claimId,{article_id:articleId});
    return json({ ok:true, claim:{id:claimId,article_id:articleId,claim_text:claim,status:"unverified"} },201);
  }
  const claimMatch = path.match(/^\/api\/claims\/([^/]+)$/);
  if (claimMatch && (method === "GET" || method === "PATCH")) {
    const claimId = decodeURIComponent(claimMatch[1]);
    const claim = await env.DB.prepare("SELECT c.*,a.author_id,a.desk_id FROM article_claims c JOIN articles a ON a.id=c.article_id WHERE c.id=?").bind(claimId).first();
    if (!claim) return json({ error: "ادعا پیدا نشد." }, 404);
    const editor = isEditorialManager(actor) || hasRole(actor, ["desk_editor","fact_checker"]) || (actor.departmentDeskIds||[]).includes(claim.desk_id);
    if (!editor && claim.author_id !== actor.id) return json({ error: "اجازه دسترسی به این ادعا را ندارید." }, 403);
    if (method === "GET") {
      const evidence = await env.DB.prepare("SELECT e.*,s.title source_title,u.display_name creator_name FROM claim_evidence e LEFT JOIN sources s ON s.id=e.source_id LEFT JOIN users u ON u.id=e.created_by WHERE e.claim_id=? ORDER BY e.created_at DESC LIMIT 50").bind(claimId).all();
      return json({ claim, evidence: evidence.results || [] });
    }
    if (!isEditorialManager(actor) && !hasRole(actor, ["desk_editor","fact_checker"]) && !(actor.departmentDeskIds||[]).includes(claim.desk_id)) return json({ error: "ثبت نتیجه راستی‌آزمایی فقط در اختیار راستی‌آزما، مدیران تحریریه یا دبیر دپارتمان است." }, 403);
    const b = await bodyOf(req), status = text(b.status, 20), assessment = text(b.assessment, 3000);
    if (!["unverified","verified","false","misleading","unverifiable"].includes(status)) return json({ error: "نتیجه راستی‌آزمایی معتبر نیست." }, 400);
    const checkedAt = status === "unverified" ? null : stamp();
    await env.DB.prepare("UPDATE article_claims SET status=?,assessment=?,checked_by=?,checked_at=?,updated_at=? WHERE id=?").bind(status,assessment || null,status === "unverified" ? null : actor.id,checkedAt,stamp(),claimId).run();
    await audit(env.DB,actor,"claim_assessed","article_claim",claimId,{status});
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
    const claim = await env.DB.prepare("SELECT c.id,c.article_id,a.author_id,a.desk_id FROM article_claims c JOIN articles a ON a.id=c.article_id WHERE c.id=?").bind(claimId).first();
    if (!claim) return json({ error: "ادعا پیدا نشد." }, 404);
    const editor = isEditorialManager(actor) || hasRole(actor, ["desk_editor","fact_checker"]) || (actor.departmentDeskIds||[]).includes(claim.desk_id);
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
    await env.DB.prepare("UPDATE editorial_review_queue SET status=CASE WHEN classification='manager_review' THEN 'manager_review' ELSE 'awaiting_fact_check' END," + QUEUE_DECISION_RESET + ",updated_at=? WHERE article_id=? AND status NOT IN ('published','rejected','blocked')").bind(stamp(),claim.article_id).run();
    await audit(env.DB,actor,"claim_evidence_added","claim_evidence",evidenceId,{claim_id:claimId,relation});
    return json({ok:true,id:evidenceId},201);
  }
  return json({ error: "مسیر موردنظر پیدا نشد." }, 404);
}


export async function publishAutomaticArticle(env, { articleId, workflowId = null } = {}) {
  if (!env?.DB || !articleId) return { published: false, status: "blocked", reason: "پرونده یا پایگاه داده در دسترس نیست." };
  const article = await env.DB.prepare("SELECT a.id,a.author_id,a.desk_id,a.story_idea_id,a.title,a.slug,a.kicker,a.lead,a.body,a.production_format,a.status,a.seo_title,a.meta_description,a.image_url,a.image_alt,a.image_credit,a.image_license,a.image_source_url,a.published_at,d.title AS desk_title,d.code AS desk_code,d.is_active AS desk_active FROM articles a LEFT JOIN desks d ON d.id=a.desk_id WHERE a.id=?").bind(articleId).first();
  if (!article) return { published: false, status: "blocked", reason: "پرونده خبر پیدا نشد." };
  const workflow = workflowId
    ? await env.DB.prepare("SELECT id,mode,channel,status,current_step,progress,steps_json,input_json,actor_user_id,story_idea_id FROM publication_workflows WHERE id=? AND article_id=?").bind(workflowId,articleId).first()
    : await env.DB.prepare("SELECT id,mode,channel,status,current_step,progress,steps_json,input_json,actor_user_id,story_idea_id FROM publication_workflows WHERE article_id=? AND mode IN ('automatic','smart','manual') ORDER BY updated_at DESC LIMIT 1").bind(articleId).first();
  if (!workflow) return { published: false, status: "blocked", reason: "گردش معتبر متصل به پرونده پیدا نشد." };
  let input = {}; try { input = JSON.parse(workflow.input_json || "{}"); } catch {}
  const review = await env.DB.prepare("SELECT id,classification,status,decision_by,chief_decision_by,site_manager_decision_by,dept_editor_approved_by,reason FROM editorial_review_queue WHERE article_id=? ORDER BY updated_at DESC LIMIT 1").bind(articleId).first() || {};
  const risk = classifyEditorialRisk({ title: article.title, lead: article.lead, body: article.body, deskTitle: article.desk_title || "", deskCode: article.desk_code || "" });
  if (risk.classification === "blocked") {
    await markArticleEditorialBlocked(env, articleId, risk.reason);
    return { published: false, status: "blocked", reason: risk.reason };
  }
  if (risk.formerBanned) {
    // انتشار خودکار دسته پیش‌تر ممنوعه هرگز مجاز نیست؛ حتی با تأیید
    // ثبت‌شده مدیر رسانه یا سردبیر، انتشار فقط با دستور انسانی است.
    if (!review.id) await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),articleId,FORMER_BANNED_APPROVAL_REASON).run();
    else if (review.status!=="approved") await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,updated_at=? WHERE id=?").bind(FORMER_BANNED_APPROVAL_REASON,stamp(),review.id).run();
    await env.DB.prepare("UPDATE publication_workflows SET status='waiting_manager',current_step='در انتظار تأیید مدیر رسانه یا سردبیر و انتشار انسانی',input_json=json_set(COALESCE(input_json,'{}'),'$.waiting_for','تأیید مدیر رسانه یا سردبیر و انتشار انسانی','$.last_publish_error',?),updated_at=? WHERE article_id=? AND status NOT IN ('completed','cancelled')").bind(FORMER_BANNED_APPROVAL_REASON,stamp(),articleId).run();
    return { published: false, status: "waiting_manager", reason: FORMER_BANNED_APPROVAL_REASON, formerBanned: true };
  }
  const imagePresent = Boolean(article.image_url && (/\/media\//.test(article.image_url) || (article.image_source_url && article.image_license)));
  const hardBlockers = imagePresent ? [
    ...(countPublicationWords(article.body) < articleMinimumWords(article) ? [{code:"MINIMUM_WORD_COUNT",message:"متن خبر برای انتشار به حداقل حجم نرسیده است."}] : []),
    ...(!article.desk_id || article.desk_active !== 1 || !["rights","society","education-public","economy","multimedia","world","daily-report"].includes(article.desk_code) ? [{code:"INVALID_NEWS_DEPARTMENT",message:"دپارتمان خبر فعال یا مجاز نیست."}] : [])
  ] : [];
  const readiness = await publicationReadiness(env.DB, articleId, article);
  const mode = workflow.mode === "smart" ? "smart" : input.publication_mode === "scheduled" ? "scheduled" : workflow.channel === "telegram" ? "telegram" : "automatic";
  const state = evaluateAutomaticPublication({
    article,
    workflow: { ...workflow, stop_reason: input.stop_reason || input.last_publish_error || null, image_error: input.image_error || null, image_status: input.image_status || null },
    managerReview: review,
    risk: { classification: risk.classification, reason: risk.reason, blocked: risk.classification === "blocked", formerBanned: risk.formerBanned, requiresEditorOrAdminApproval: risk.requiresEditorOrAdminApproval },
    publicationReadiness: readiness,
    hardBlockers,
    authorization: { approved: input.auto_publish === true, mode, scheduledAt: input.scheduled_publish_at || input.scheduled_at || null },
    now: stamp()
  });
  const reason = state.blockers?.map(item => item.message).filter(Boolean).join("؛ ") || state.authorizationReason || readiness.reason || "";
  if (state.status === "waiting_manager") {
    if (!review.id) await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),articleId,reason || "تأیید مدیر یا سردبیر الزامی است.").run();
    else if (review.status !== "approved" && review.status !== "awaiting_fact_check") await env.DB.prepare("UPDATE editorial_review_queue SET " + QUEUE_MANAGER_TRANSITION + ",reason=?,updated_at=? WHERE id=?").bind(reason,stamp(),review.id).run();
    await env.DB.prepare("UPDATE publication_workflows SET status='waiting_manager',current_step='در انتظار تأیید نهایی مدیر ارشد',input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=?").bind(reason,stamp(),workflow.id).run();
    if (workflow.mode === "smart") await env.DB.prepare("UPDATE smart_publication_items SET status='manager_review',decision_reason=?,processed_at=? WHERE article_id=?").bind(reason,stamp(),articleId).run();
    return { published: false, status: "waiting_manager", reason };
  }
  if (state.status === "image_blocked" || state.status === "blocked") {
    const step = state.status === "image_blocked" ? "کنترل تصویر" : "مسدود بر اساس سیاست تحریریه";
    await env.DB.prepare("UPDATE publication_workflows SET status=?,current_step=?,input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.last_publish_error',?),updated_at=? WHERE id=?").bind(state.status,step,reason,reason,stamp(),workflow.id).run();
    if (workflow.mode === "smart") await env.DB.prepare("UPDATE smart_publication_items SET status=?,decision_reason=?,processed_at=? WHERE article_id=?").bind(state.status,reason,stamp(),articleId).run();
    return { published: false, status: state.status, reason };
  }
  if (state.status !== "ready_to_publish") {
    const nextStatus = state.status === "drafting" ? "in_progress" : workflow.status;
    if (reason) await env.DB.prepare("UPDATE publication_workflows SET status=?,input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=?").bind(nextStatus,reason,stamp(),workflow.id).run();
    return { published: false, status: state.status, reason };
  }
  if (!state.shouldPublish) {
    await env.DB.prepare("UPDATE publication_workflows SET status='ready_to_publish',current_step=?,progress=95,input_json=json_set(COALESCE(input_json,'{}'),'$.last_publish_error',?),updated_at=? WHERE id=?").bind(state.authorizationReason?.includes("زمان هدف") ? "آماده انتشار در زمان مقرر" : "آماده انتشار؛ مجوز خودکار ثبت نشده",reason,stamp(),workflow.id).run();
    return { published: false, status: "ready_to_publish", reason };
  }
  // دروازه مرکزی تأیید نهایی: انتشار خودکار/هوشمند/زمان‌بندی خبر دیگران
  // بدون تأیید ثبت‌شده مدیر ارشد انجام نمی‌شود و در انتظار او می‌ماند.
  // خبر خود مدیر ارشد (مالک دارای نقش admin/development_manager) مستقیم است.
  const seniorFinalApproval = await (async () => {
    const ownerIds = [...new Set([article.author_id, workflow.actor_user_id, input.selected_by].filter(Boolean))];
    if (article.story_idea_id || workflow.story_idea_id) {
      const story = await env.DB.prepare("SELECT created_by FROM story_ideas WHERE id=?").bind(article.story_idea_id || workflow.story_idea_id).first().catch(() => null);
      if (story?.created_by) ownerIds.push(story.created_by);
    }
    const approverIds = [review.decision_by, review.site_manager_decision_by].filter(Boolean);
    const candidateIds = [...new Set([...ownerIds, ...approverIds])];
    if (!candidateIds.length) return false;
    const rows = await env.DB.prepare(
      "SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE r.code IN ('admin','development_manager') AND ur.user_id IN (" + candidateIds.map(() => "?").join(",") + ")"
    ).bind(...candidateIds).all().catch(() => ({ results: [] }));
    const seniorIds = new Set((rows.results || []).map((row) => row.user_id));
    return ownerIds.some((id) => seniorIds.has(id)) || approverIds.some((id) => seniorIds.has(id));
  })();
  if (!seniorFinalApproval) {
    if (!review.id) await env.DB.prepare("INSERT INTO editorial_review_queue (id,article_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?)").bind(uid(),articleId,SENIOR_APPROVAL_REASON).run();
    else await env.DB.prepare("UPDATE editorial_review_queue SET classification='manager_review',status='manager_review',reason=?,updated_at=? WHERE id=?").bind(SENIOR_APPROVAL_REASON,stamp(),review.id).run();
    await env.DB.prepare("UPDATE publication_workflows SET status='waiting_manager',current_step='در انتظار تأیید نهایی مدیر ارشد',input_json=json_set(COALESCE(input_json,'{}'),'$.waiting_for','تأیید نهایی مدیر ارشد سایت','$.last_publish_error',?),updated_at=? WHERE id=?").bind(SENIOR_APPROVAL_REASON,stamp(),workflow.id).run();
    if (workflow.mode === "smart") await env.DB.prepare("UPDATE smart_publication_items SET status='manager_review',decision_reason=?,processed_at=? WHERE article_id=?").bind(SENIOR_APPROVAL_REASON,stamp(),articleId).run();
    return { published: false, status: "waiting_manager", waiting_for: "senior_manager", reason: SENIOR_APPROVAL_REASON };
  }
  await ensureMeaningfulSlug(env.DB, article);
  const publishedAt = stamp();
  const saved = await env.DB.prepare("UPDATE articles SET status='published',published_at=COALESCE(published_at,?),updated_at=? WHERE id=? AND status IN ('editing','approved')").bind(publishedAt,publishedAt,articleId).run();
  if(Number(saved.meta?.changes||0))await recordFinancePublishEvent(env.DB,articleId,"published",publishedAt);
  if (!Number(saved.meta?.changes || 0)) {
    const current = await env.DB.prepare("SELECT status,published_at FROM articles WHERE id=?").bind(articleId).first();
    if (current?.status === "published" && current.published_at) {
      const telegram = await sendPublishedArticleToTelegram(env, article);
      return { published: false, status: "published", alreadyPublished: true, telegram };
    }
    return { published: false, status: current?.status || "blocked", reason: "وضعیت پرونده هم‌زمان تغییر کرده است؛ انتشار دوباره انجام نشد." };
  }
  const labels = (() => { try { return JSON.parse(workflow.steps_json || "[]").map(item => item.label); } catch { return []; } })();
  const completedSteps = (labels.length ? labels : ["انتخاب سوژه","تولید متن و پیوست تصویر","ویرایش و کنترل کیفیت","انتشار"]).map((label,index) => ({ key: String(index + 1), label, status: "completed" }));
  await env.DB.prepare("UPDATE publication_workflows SET status='completed',current_step='منتشرشده',progress=100,steps_json=?,input_json=json_remove(COALESCE(input_json,'{}'),'$.last_publish_error','$.stop_reason'),updated_at=? WHERE id=?").bind(JSON.stringify(completedSteps),publishedAt,workflow.id).run();
  if (article.story_idea_id) await env.DB.prepare("UPDATE story_ideas SET status='published',updated_at=? WHERE id=?").bind(publishedAt,article.story_idea_id).run();
  if (workflow.mode === "smart") await env.DB.prepare("UPDATE smart_publication_items SET status='published',decision_reason='پس از عبور از کنترل نهایی مشترک منتشر شد.',processed_at=? WHERE article_id=?").bind(publishedAt,articleId).run();
  const telegram = await sendPublishedArticleToTelegram(env, article);
  return { published: true, status: "published", published_at: publishedAt, telegram };
}

export async function runScheduledArticlePublication(env) {
  if (!env?.DB) return { checked: 0, published: 0, held: 0, errors: 1 };
  // پیش‌فیلتر ارزان SQL پیش از readiness پرهزینه: فقط مقاله editing/approved،
  // زمان‌بندی‌شده فقط وقتی سررسید شده باشد؛ حالت دستی هم اجرا می‌شود تا انتخاب
  // انتشار دستی کاربر واقعاً عمل کند (گیت‌ها بدون تغییر دوباره بررسی می‌شوند).
  const rows = await env.DB.prepare(
    "SELECT w.id workflow_id,w.article_id FROM publication_workflows w JOIN articles a ON a.id=w.article_id " +
    "WHERE w.mode IN ('automatic','manual') AND json_extract(w.input_json,'$.auto_publish')=1 " +
    "AND w.status NOT IN ('completed','cancelled','failed') AND a.status IN ('editing','approved') " +
    "AND (COALESCE(json_extract(w.input_json,'$.scheduled_publish_at'),json_extract(w.input_json,'$.scheduled_at')) IS NULL " +
    "OR COALESCE(json_extract(w.input_json,'$.scheduled_publish_at'),json_extract(w.input_json,'$.scheduled_at'))<=?) " +
    "ORDER BY w.updated_at ASC LIMIT 5"
  ).bind(stamp()).all();
  let published = 0, held = 0, errors = 0;
  for (const row of rows.results || []) {
    try { const result = await publishAutomaticArticle(env,{ articleId: row.article_id, workflowId: row.workflow_id }); if (result.published) published++; else held++; }
    catch (error) { errors++; console.error("Scheduled automatic publication gate failed",row.article_id,String(error?.message || error).slice(0,220)); }
  }
  return { checked: (rows.results || []).length, published, held, errors, disabled: false };
}

export default {
  async scheduled(controller, env, ctx) {
    // Daily recovery point for technical AI routing settings.
    try {
      const day = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(controller.scheduledTime || Date.now()));
      const exists = await env.DB.prepare("SELECT id FROM technical_config_snapshots WHERE category='ai_provider_settings' AND source='daily-snapshot' AND substr(datetime(created_at,'+3 hours','+30 minutes'),1,10)=? LIMIT 1").bind(day).first();
      if (!exists) {
        const current = await env.DB.prepare("SELECT gemini_enabled,claude_enabled,groq_enabled FROM ai_provider_settings WHERE id=1").first();
        if (current) await env.DB.prepare("INSERT INTO technical_config_snapshots (id,category,config_json,source,created_at,created_by) VALUES (?,?,?,?,?,?)")
          .bind(crypto.randomUUID(),"ai_provider_settings",JSON.stringify({gemini_enabled:Number(current.gemini_enabled)===1,claude_enabled:Number(current.claude_enabled)===1,groq_enabled:Number(current.groq_enabled)===1}),"daily-snapshot",new Date(controller.scheduledTime || Date.now()).toISOString(),"system").run();
      }
    } catch (error) {
      console.error("Technical recovery snapshot failed",String(error?.message || error).slice(0,200));
    }
  },
  async fetch(request, env, ctx) {
    const ch = cors(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: ch });
    if (new URL(request.url).pathname === "/health" && request.method === "GET") {
      return json({ ok: true, service: "fasl3", message: "هسته سامانه فصل سوم فعال است." }, 200, ch);
    }
    try {
      const response = await api(request, env, ctx), headers = new Headers(response.headers);
      for (const [k,v] of Object.entries(ch)) headers.set(k,v);
      return new Response(response.body, { status: response.status, headers });
    } catch (e) {
      console.error("API error", e);
      const msg = String(e && e.message || "");
      const error = msg.includes("UNIQUE constraint failed") ? "این ایمیل یا کد قبلاً ثبت شده است." :
        msg.includes("FOREIGN KEY constraint failed") ? "ارتباط داده‌های ارسالی معتبر نیست." :
        /CHECK constraint failed|too big|too large|SQLITE_TOOBIG/i.test(msg) ? "حجم داده ارسالی بیش از سقف ذخیره‌سازی است؛ نسخه کوچک‌تری انتخاب کنید." : "خطای داخلی سامانه.";
      return json({ error }, 500, ch);
    }
  }
};
