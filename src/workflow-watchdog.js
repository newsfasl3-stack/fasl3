// نگهبان ضدتوقف ورک‌فلو — دستور شهرام (۲۲ آذر ۱۴۰۵):
// «کلیه سوژه‌های تأییدشده قبلی را بررسی کن و اگر ۴۸ ساعت از انتشار
// آن‌ها گذشته حذف کن و از این به بعد با هیچ عذری نمی‌بایست تولید و
// انتشار خبر معطل یا در انتظار بماند» و «از ابتدا بایستی بر اساس
// ورک‌فلو کار انجام شود».
//
// قاعده‌ها:
// ۱. سوژه تأییدشده‌ای که منبعش بیش از ۴۸ ساعت قدمت دارد، منتشر نشده
//    و در تولید تازه فعال نیست، از صف‌های تصمیم/تأیید کنار می‌رود
//    (پرونده بایگانی، قلم رادار dismissed، صف بازبینی ردشده با علت
//    انقضا، گردش لغوشده) و برای هر مورد سند حسابرسی ثبت می‌شود.
//    خبر منتشرشده هرگز از سایت حذف نمی‌شود.
// ۲. هیچ گردشی بی‌صدا در انتظار نمی‌ماند: انتظار تأیید باید نام
//    تأییدکننده و زمان آغاز انتظار را داشته باشد و هر گردشِ بیش از
//    آستانه بدون علت دروازه تحریریه، با علت و اقدام بعدی علامت می‌خورد
//    تا در پنل دیده شود. بازیابی پردازش متوقف و تلاش دوباره زمان‌بندی
//    شده در drafts.js/images.js انجام می‌شود؛ این نگهبان لایه آخر است.

import { isInformationalArticle } from "./editorial-policy.js";

const uid = () => crypto.randomUUID();
const stamp = (now) => new Date(now).toISOString();

export const STALE_APPROVED_MS = 48 * 3600 * 1000;
export const ACTIVE_FRESH_MS = 30 * 60 * 1000;
export const WAITING_WATCHDOG_MS = 30 * 60 * 1000;
export const STUCK_PROCESSING_MS = 15 * 60 * 1000;

export const WAITING_FOR = {
  waiting_manager: "تأیید نهایی مدیر ارشد",
  waiting_user: "تأیید ویراستار یا مدیر برای انتشار"
};

// طبقه‌بندی یک سوژه تأییدشده: published / active / waiting / stale / fresh
export function classifyApprovedSubject(row, now = Date.now()) {
  if (row?.published) return "published";
  const sourceAt = Date.parse(row?.source_at || row?.created_at || "");
  const stale = Number.isFinite(sourceAt) && now - sourceAt > STALE_APPROVED_MS;
  if (row?.active_fresh) return "active";
  if (stale) return "stale";
  if (row?.waiting_status) return "waiting";
  return "fresh";
}

async function audit(env, action, entityType, entityId, details, actorId = null) {
  await env.DB.prepare(
    "INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,?,?,?,?,?)"
  ).bind(uid(), actorId, action, entityType, entityId, JSON.stringify(details)).run();
}

// بستن یک مورد «منتظر تأیید انتشار» — رد دستی آنی (دستور شهرام:
// «یک گزینه رد سوژه هم بگذار») و انقضای ۴۸ ساعته هر دو از همین مسیر
// می‌گذرند تا مورد از فهرست بیرون برود و هیچ صف/گردشی باز نماند:
// خبر منتشرنشده بایگانی، صف بازبینی ردشده، گردش لغوشده، پرونده سوژه
// رد/بایگانی و قلم رادار dismissed می‌شود؛ خبر منتشرشده هرگز دست
// نمی‌خورد و رد آن با پیام روشن برمی‌گردد.
export async function closeAwaitingApprovalItem(env, options = {}) {
  const nowIso = stamp(options.now || Date.now());
  const reason = options.reason || "سوژه از فهرست منتظر تأیید انتشار رد شد.";
  const code = options.code || "EDITORIAL_REJECTED";
  let queue = null, workflow = null, article = null;
  if (options.queueId) queue = await env.DB.prepare(
    "SELECT id,article_id,radar_item_id,status FROM editorial_review_queue WHERE id=?"
  ).bind(options.queueId).first();
  if (options.workflowId) workflow = await env.DB.prepare(
    "SELECT id,article_id,radar_item_id,story_idea_id,status FROM publication_workflows WHERE id=?"
  ).bind(options.workflowId).first();
  const articleId = options.articleId || queue?.article_id || workflow?.article_id || null;
  if (articleId) article = await env.DB.prepare(
    "SELECT id,title,status,desk_id,story_idea_id FROM articles WHERE id=?"
  ).bind(articleId).first();
  if (!article && !queue && !workflow) return { ok: false, status: 404, error: "مورد منتظر تأیید انتشار پیدا نشد." };
  if (article && ["published", "corrected"].includes(article.status) || queue?.status === "published") {
    return { ok: false, status: 409, error: "این خبر منتشر شده است و رد سوژه ممکن نیست؛ برای اصلاح یا حذف خبر منتشرشده از مسیر ویرایش خبر اقدام کنید." };
  }
  const storyId = article?.story_idea_id || workflow?.story_idea_id || null;
  const radarId = queue?.radar_item_id || workflow?.radar_item_id || null;
  const closed = { article_archived: 0, queue_rejected: 0, workflows_cancelled: 0, story_closed: 0, radar_dismissed: 0 };
  if (article && article.status !== "archived") {
    const upd = await env.DB.prepare(
      "UPDATE articles SET status='archived',updated_at=? WHERE id=? AND status NOT IN ('published','corrected','archived')"
    ).bind(nowIso, article.id).run();
    closed.article_archived = Number(upd.meta?.changes || 0);
  }
  const queueWhere = [], queueBind = [];
  if (queue) { queueWhere.push("id=?"); queueBind.push(queue.id); }
  if (article) { queueWhere.push("article_id=?"); queueBind.push(article.id); }
  if (!article && radarId) { queueWhere.push("radar_item_id=?"); queueBind.push(radarId); }
  if (queueWhere.length) {
    const upd = await env.DB.prepare(
      "UPDATE editorial_review_queue SET status='rejected',reason=?,decision_at=?,decision_note=?,dept_editor_approved_by=NULL,dept_editor_approved_at=NULL,dept_editor_approval_note=NULL,updated_at=? " +
      "WHERE status IN ('awaiting_fact_check','manager_review','approved','blocked') AND (" + queueWhere.join(" OR ") + ")"
    ).bind(reason, nowIso, reason, nowIso, ...queueBind).run();
    closed.queue_rejected = Number(upd.meta?.changes || 0);
  }
  const workflowWhere = [], workflowBind = [];
  if (workflow) { workflowWhere.push("id=?"); workflowBind.push(workflow.id); }
  if (article) { workflowWhere.push("article_id=?"); workflowBind.push(article.id); }
  if (!article && radarId) { workflowWhere.push("radar_item_id=?"); workflowBind.push(radarId); }
  if (!article && storyId) { workflowWhere.push("story_idea_id=?"); workflowBind.push(storyId); }
  if (workflowWhere.length) {
    const upd = await env.DB.prepare(
      "UPDATE publication_workflows SET status='cancelled',current_step=?,input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code',?),updated_at=? " +
      "WHERE status NOT IN ('completed','cancelled') AND (" + workflowWhere.join(" OR ") + ")"
    ).bind(options.step || "ردشده در فهرست منتظر تأیید انتشار", reason, code, nowIso, ...workflowBind).run();
    closed.workflows_cancelled = Number(upd.meta?.changes || 0);
  }
  if (storyId) {
    const upd = await env.DB.prepare(
      "UPDATE story_ideas SET status=?,updated_at=? WHERE id=? AND status NOT IN ('published','archived','rejected')"
    ).bind(options.storyStatus || "rejected", nowIso, storyId).run();
    closed.story_closed = Number(upd.meta?.changes || 0);
  }
  const radarWhere = [], radarBind = [];
  if (radarId) { radarWhere.push("id=?"); radarBind.push(radarId); }
  if (storyId) { radarWhere.push("story_idea_id=?"); radarBind.push(storyId); }
  if (radarWhere.length) {
    const upd = await env.DB.prepare(
      "UPDATE radar_items SET status='dismissed' WHERE status IN ('new','reviewing','promoted') AND (" + radarWhere.join(" OR ") + ")"
    ).bind(...radarBind).run();
    closed.radar_dismissed = Number(upd.meta?.changes || 0);
  }
  if (article) {
    try {
      await env.DB.prepare("UPDATE smart_publication_items SET status='rejected',decision_reason=? WHERE article_id=?")
        .bind(reason, article.id).run();
    } catch { /* جدول انتشار هوشمند در همه محیط‌ها نیست */ }
  }
  await audit(env, options.auditAction || "awaiting_approval_rejected",
    article ? "article" : queue ? "editorial_review_queue" : "publication_workflow",
    article?.id || queue?.id || workflow?.id,
    { title: article?.title || null, reason, code, previous_article_status: article?.status || null,
      queue_id: queue?.id || null, workflow_id: workflow?.id || null, closed },
    options.actorId || null);
  return { ok: true, status: "rejected", article_id: article?.id || null, desk_id: article?.desk_id || null, closed };
}

// موارد حساس/منتظر تأیید قدیمی هرگز خودکار آزاد نمی‌شوند: صف
// manager_review می‌تواند منتظر تأیید نهایی مدیر ارشد باشد و آزادسازی
// خودکار آن دورزدن تأیید نهایی است. تصمیم فقط انسانی و با مدیر ارشد است؛
// انقضای ۴۸ ساعته (بستن، نه آزادسازی) در ادامه همین نگهبان می‌ماند.
export async function releaseFalsePositiveSensitiveItems(_env, _options = {}) {
  return 0;
}


// گردش دستی فقط برچسب مرحله است و پردازشگری آن را جلو نمی‌برد؛ اگر بیش
// از سقف معقول «در حال پردازش» بماند (مثل پرونده فراخوان همکاری با
// ۳۹ دقیقه)، خودکار از آن حالت بیرون می‌آید و با علت و قدم بعدی در
// انتظار کاربر می‌نشیند. خبر اطلاع‌رسانی به پیش‌نویس دستی برمی‌گردد تا
// عکس و ویدیوی پیوستش حفظ شود و تولید مجدد نخواهد.
export async function releaseStuckProcessingWorkflows(env, options = {}) {
  const now = options.now || Date.now();
  const nowIso = stamp(now);
  const cutoff = stamp(now - STUCK_PROCESSING_MS);
  const limit = Math.max(1, Math.min(100, Number(options.limit) || 50));
  const rows = await env.DB.prepare(
    "SELECT w.id,w.mode,w.status,w.current_step,w.article_id,w.radar_item_id,w.created_at,w.updated_at," +
    "a.title AS article_title,a.lead AS article_lead,a.kicker AS article_kicker,a.slug AS article_slug,a.status AS article_status," +
    "ri.title AS radar_title,ri.summary AS radar_summary,ri.item_url AS radar_url " +
    "FROM publication_workflows w LEFT JOIN articles a ON a.id=w.article_id LEFT JOIN radar_items ri ON ri.id=w.radar_item_id " +
    "WHERE w.status='in_progress' AND (w.mode='manual' OR w.created_at<=?) AND (w.created_at<=? OR w.updated_at<=?) " +
    "ORDER BY w.created_at ASC LIMIT ?"
  ).bind(cutoff, cutoff, cutoff, limit).all();
  let released = 0;
  for (const row of rows.results || []) {
    const informational = isInformationalArticle({
      title: row.article_title || row.radar_title, lead: row.article_lead,
      kicker: row.article_kicker, slug: row.article_slug,
      summary: row.radar_summary, item_url: row.radar_url
    });
    if (row.mode !== "manual" && !informational) continue;
    const reason = informational
      ? "این مورد صفحه ثابت، فراخوان یا خبر صرفاً اطلاع‌رسانی است و وارد چرخه تولید نمی‌شود؛ پرونده از صف تولید بیرون آمد و به‌صورت پیش‌نویس دستی آماده ادامه و انتشار است."
      : "پردازش از سقف معقول گذشت و متوقف شد؛ پرونده آماده ادامه دستی است و قدم بعدی بازبینی متن و انتشار یا تولید مجدد با دستور دبیر است.";
    const code = informational ? "INFORMATIONAL_MANUAL" : "STUCK_PROCESSING_RELEASED";
    if (row.article_id && informational && !["published","corrected","archived"].includes(row.article_status)) {
      await env.DB.prepare("UPDATE articles SET status='draft',manual_draft=1,updated_at=? WHERE id=? AND status NOT IN ('published','corrected','archived')")
        .bind(nowIso, row.article_id).run();
      await env.DB.prepare("DELETE FROM editorial_review_queue WHERE article_id=? AND status IN ('awaiting_fact_check','manager_review','approved')")
        .bind(row.article_id).run();
    } else if (row.article_id && row.article_status === "fact_check") {
      await env.DB.prepare("UPDATE articles SET status='editing',updated_at=? WHERE id=? AND status='fact_check'")
        .bind(nowIso, row.article_id).run();
    }
    const upd = await env.DB.prepare(
      "UPDATE publication_workflows SET status=?,current_step=?,progress=?,input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code',?,'$.waiting_for',?,'$.waiting_since',?),updated_at=? WHERE id=? AND status='in_progress'"
    ).bind(
      row.article_id ? "waiting_user" : "failed",
      informational ? "پیش‌نویس اطلاع‌رسانی آماده ادامه" : "پردازش متوقف شد؛ آماده ادامه دستی",
      row.article_id ? 85 : 0,
      reason, code,
      informational ? "ادامه پیش‌نویس و انتشار" : "بازبینی دستی پرونده",
      nowIso, nowIso, row.id
    ).run();
    if (Number(upd.meta?.changes || 0) > 0) {
      released++;
      await audit(env, "stuck_processing_released", "publication_workflow", row.id, {
        article_id: row.article_id || null, mode: row.mode, informational,
        previous_step: row.current_step || null, created_at: row.created_at, reason, code
      });
    }
  }
  return { checked: (rows.results || []).length, released };
}

export async function auditCleanStaleApprovedAndWatchdog(env, options = {}) {
  const now = options.now || Date.now();
  const nowIso = stamp(now);
  const cutoff = stamp(now - STALE_APPROVED_MS);
  const activeCutoff = stamp(now - ACTIVE_FRESH_MS);
  const limit = Math.max(1, Math.min(200, Number(options.limit) || 100));
  const result = {
    audited: 0, published: 0, active: 0, waiting: 0, fresh: 0,
    stale_cleaned: 0, workflows_cancelled: 0, queue_rejected: 0,
    radar_dismissed: 0, watchdog_flagged: 0, waiting_named: 0,
    awaiting_expired: 0, sensitive_released: 0, stuck_released: 0
  };
  result.stuck_released = (await releaseStuckProcessingWorkflows(env, { now, limit })).released;

  // --- ۰. آزادسازی خودکار حساس قدیمی ممنوع است (sensitive_released=۰) ---
  result.sensitive_released = await releaseFalsePositiveSensitiveItems(env, { now, limit });

  // --- ۱. ممیزی و پاک‌سازی سوژه‌های تأییدشده کهنه ---
  const candidates = await env.DB.prepare(
    "SELECT si.id,si.title,si.status,si.created_at," +
    "MIN(COALESCE(NULLIF(ri.published_at,''),ri.discovered_at)) AS source_at," +
    "EXISTS(SELECT 1 FROM articles a WHERE a.story_idea_id=si.id AND a.status IN ('published','corrected','archived')) AS published," +
    "EXISTS(SELECT 1 FROM publication_workflows w WHERE w.story_idea_id=si.id AND w.status='in_progress' AND w.updated_at>=?) AS active_fresh," +
    "(SELECT w.status FROM publication_workflows w WHERE w.story_idea_id=si.id AND w.status IN ('waiting_user','waiting_manager') ORDER BY w.updated_at DESC LIMIT 1) AS waiting_status " +
    "FROM story_ideas si LEFT JOIN radar_items ri ON ri.story_idea_id=si.id " +
    "WHERE si.status IN ('approved','assigned') GROUP BY si.id ORDER BY si.created_at ASC LIMIT ?"
  ).bind(activeCutoff, limit).all();

  for (const row of candidates.results || []) {
    result.audited++;
    const cls = classifyApprovedSubject(row, now);
    if (cls === "published") { result.published++; continue; }
    if (cls === "active") { result.active++; continue; }
    if (cls === "waiting") { result.waiting++; continue; }
    if (cls === "fresh") { result.fresh++; continue; }
    // stale: از صف‌های تصمیم/تأیید کنار می‌رود؛ خبر منتشرشده دست نمی‌خورد.
    await env.DB.prepare("UPDATE story_ideas SET status='archived',updated_at=? WHERE id=? AND status IN ('approved','assigned')")
      .bind(nowIso, row.id).run();
    const radar = await env.DB.prepare(
      "UPDATE radar_items SET status='dismissed' WHERE story_idea_id=? AND status IN ('new','reviewing','promoted')"
    ).bind(row.id).run();
    result.radar_dismissed += Number(radar.meta?.changes || 0);
    const queue = await env.DB.prepare(
      "UPDATE editorial_review_queue SET status='rejected',reason='سوژه تأییدشده بیش از ۴۸ ساعت از انتشار منبع گذشته و منقضی شد.',updated_at=? " +
      "WHERE status IN ('awaiting_fact_check','manager_review','approved') AND (radar_item_id IN (SELECT id FROM radar_items WHERE story_idea_id=?) " +
      "OR article_id IN (SELECT id FROM articles WHERE story_idea_id=? AND status NOT IN ('published','corrected','archived')))"
    ).bind(nowIso, row.id, row.id).run();
    result.queue_rejected += Number(queue.meta?.changes || 0);
    const workflows = await env.DB.prepare(
      "UPDATE publication_workflows SET status='cancelled',input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason','سوژه تأییدشده بیش از ۴۸ ساعت از انتشار منبع گذشته و از صف تولید حذف شد.','$.stop_code','STALE_APPROVED_EXPIRED'),updated_at=? " +
      "WHERE story_idea_id=? AND status NOT IN ('completed','cancelled') AND NOT (status='in_progress' AND updated_at>=?)"
    ).bind(nowIso, row.id, activeCutoff).run();
    result.workflows_cancelled += Number(workflows.meta?.changes || 0);
    await audit(env, "stale_approved_subject_expired", "story_idea", row.id, {
      title: row.title || null, source_at: row.source_at || row.created_at || null,
      cutoff, previous_status: row.status
    });
    result.stale_cleaned++;
  }

  // گردش‌های تأییدشده/انتخاب‌شده بدون پرونده سوژه (فقط قلم رادار) با
  // منبع کهنه‌تر از ۴۸ ساعت هم نباید در انتظار بمانند.
  const staleWorkflows = await env.DB.prepare(
    "SELECT w.id,w.status,COALESCE(NULLIF(ri.published_at,''),ri.discovered_at) AS source_at " +
    "FROM publication_workflows w JOIN radar_items ri ON ri.id=w.radar_item_id " +
    "WHERE w.status IN ('selected','waiting_user','waiting_manager','image_blocked','failed','blocked') " +
    "AND COALESCE(NULLIF(ri.published_at,''),ri.discovered_at) < ? " +
    "AND NOT EXISTS(SELECT 1 FROM articles a WHERE a.id=w.article_id AND a.status IN ('published','corrected','archived')) LIMIT ?"
  ).bind(cutoff, limit).all();
  for (const row of staleWorkflows.results || []) {
    const upd = await env.DB.prepare(
      "UPDATE publication_workflows SET status='cancelled',input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason','سوژه تأییدشده بیش از ۴۸ ساعت از انتشار منبع گذشته و از صف تولید حذف شد.','$.stop_code','STALE_APPROVED_EXPIRED'),updated_at=? WHERE id=? AND status=?"
    ).bind(nowIso, row.id, row.status).run();
    if (Number(upd.meta?.changes || 0)) {
      result.workflows_cancelled++;
      await audit(env, "stale_approved_workflow_expired", "publication_workflow", row.id, {
        source_at: row.source_at || null, cutoff, previous_status: row.status
      });
    }
  }

  // --- ۱ب. انقضای موارد «منتظر تأیید انتشار» کهنه ---
  // شکاف پاک‌سازی قبلی: خبر آماده (approved) یا گردش/صف منتظر تأیید
  // نهایی که پرونده سوژه‌اش approved/assigned نبود (مثل موارد منتظر از
  // ۱۷ آذر) هرگز منقضی نمی‌شد و در فهرست می‌ماند. حالا هر مورد منتظر
  // تأیید با منبع کهنه‌تر از ۴۸ ساعت، مگر در ویرایش/تولید تازه فعال،
  // از فهرست کنار می‌رود؛ خبر منتشرشده دست نمی‌خورد.
  const expiryReason = "مطلب منتظر تأیید انتشار بیش از ۴۸ ساعت از انتشار منبع گذشته و منقضی شد.";
  const staleAwaitingArticles = await env.DB.prepare(
    "SELECT * FROM (SELECT a.id,a.title,a.status,a.updated_at," +
    "COALESCE((SELECT MIN(COALESCE(NULLIF(ri.published_at,''),ri.discovered_at)) FROM radar_items ri " +
    "WHERE ri.story_idea_id=a.story_idea_id " +
    "OR ri.id IN (SELECT radar_item_id FROM publication_workflows WHERE article_id=a.id) " +
    "OR ri.id IN (SELECT radar_item_id FROM editorial_review_queue WHERE article_id=a.id)),a.created_at) AS source_at " +
    "FROM articles a WHERE a.status NOT IN ('published','corrected','archived') " +
    "AND (a.status='approved' " +
    "OR EXISTS(SELECT 1 FROM publication_workflows w WHERE w.article_id=a.id AND w.status IN ('waiting_user','waiting_manager','ready_to_publish')) " +
    "OR EXISTS(SELECT 1 FROM editorial_review_queue q WHERE q.article_id=a.id AND q.status IN ('manager_review','awaiting_fact_check','approved')))) " +
    "WHERE source_at<? AND updated_at<? " +
    "AND NOT EXISTS(SELECT 1 FROM publication_workflows w2 WHERE w2.article_id=id AND w2.status='in_progress' AND w2.updated_at>=?) " +
    "ORDER BY source_at ASC LIMIT ?"
  ).bind(cutoff, activeCutoff, activeCutoff, limit).all();
  for (const row of staleAwaitingArticles.results || []) {
    const closed = await closeAwaitingApprovalItem(env, {
      articleId: row.id, now, reason: expiryReason, code: "STALE_AWAITING_EXPIRED",
      step: "منقضی‌شده در فهرست منتظر تأیید انتشار", storyStatus: "archived",
      auditAction: "awaiting_approval_expired"
    });
    if (closed.ok) {
      result.awaiting_expired++;
      result.queue_rejected += closed.closed.queue_rejected;
      result.workflows_cancelled += closed.closed.workflows_cancelled;
      result.radar_dismissed += closed.closed.radar_dismissed;
    }
  }
  // صف منتظر بدون خبر (فقط قلم رادار) با منبع کهنه هم کنار می‌رود.
  const staleAwaitingQueues = await env.DB.prepare(
    "SELECT q.id,COALESCE(NULLIF(ri.published_at,''),ri.discovered_at,q.created_at) AS source_at " +
    "FROM editorial_review_queue q LEFT JOIN radar_items ri ON ri.id=q.radar_item_id " +
    "WHERE q.article_id IS NULL AND q.status IN ('manager_review','awaiting_fact_check','approved') " +
    "AND COALESCE(NULLIF(ri.published_at,''),ri.discovered_at,q.created_at)<? AND q.updated_at<? LIMIT ?"
  ).bind(cutoff, activeCutoff, limit).all();
  for (const row of staleAwaitingQueues.results || []) {
    const closed = await closeAwaitingApprovalItem(env, {
      queueId: row.id, now, reason: expiryReason, code: "STALE_AWAITING_EXPIRED",
      step: "منقضی‌شده در فهرست منتظر تأیید انتشار", storyStatus: "archived",
      auditAction: "awaiting_approval_expired"
    });
    if (closed.ok) result.awaiting_expired++;
  }
  // گردش منتظر بدون خبر و صف، با منبع یا انتظار کهنه‌تر از ۴۸ ساعت.
  const staleAwaitingWorkflows = await env.DB.prepare(
    "SELECT w.id,w.updated_at,w.input_json,COALESCE(NULLIF(ri.published_at,''),ri.discovered_at) AS source_at " +
    "FROM publication_workflows w LEFT JOIN radar_items ri ON ri.id=w.radar_item_id " +
    "WHERE w.article_id IS NULL AND w.status IN ('waiting_user','waiting_manager','ready_to_publish') LIMIT ?"
  ).bind(limit).all();
  for (const row of staleAwaitingWorkflows.results || []) {
    let input = {};
    try { input = JSON.parse(row.input_json || "{}"); } catch { input = {}; }
    const basis = row.source_at || input.waiting_since || row.updated_at;
    const basisAt = Date.parse(basis || "");
    if (!Number.isFinite(basisAt) || now - basisAt <= STALE_APPROVED_MS) continue;
    if (Date.parse(row.updated_at || "") >= now - ACTIVE_FRESH_MS && row.source_at) continue;
    const closed = await closeAwaitingApprovalItem(env, {
      workflowId: row.id, now, reason: expiryReason, code: "STALE_AWAITING_EXPIRED",
      step: "منقضی‌شده در فهرست منتظر تأیید انتشار", storyStatus: "archived",
      auditAction: "awaiting_approval_expired"
    });
    if (closed.ok) result.awaiting_expired++;
  }

  // --- ۲. نگهبان انتظار بی‌صدا ---
  const waitingCutoff = stamp(now - WAITING_WATCHDOG_MS);
  const waiting = await env.DB.prepare(
    "SELECT id,status,current_step,updated_at,input_json FROM publication_workflows " +
    "WHERE status IN ('selected','in_progress','image_blocked','waiting_user','waiting_manager','ready_to_publish','approved','failed','blocked') " +
    "AND updated_at<=? ORDER BY updated_at ASC LIMIT ?"
  ).bind(waitingCutoff, limit).all();
  for (const row of waiting.results || []) {
    let input = {};
    try { input = JSON.parse(row.input_json || "{}"); } catch { input = {}; }
    if (WAITING_FOR[row.status]) {
      // انتظار تأیید دروازه تحریریه است، اما باید نام تأییدکننده و
      // زمان آغاز انتظار را داشته باشد تا بی‌صدا نماند.
      if (!input.waiting_for || !input.waiting_since) {
        await env.DB.prepare(
          "UPDATE publication_workflows SET input_json=json_set(COALESCE(input_json,'{}'),'$.waiting_for',?,'$.waiting_since',COALESCE(json_extract(input_json,'$.waiting_since'),?)) WHERE id=?"
        ).bind(WAITING_FOR[row.status], row.updated_at, row.id).run();
        result.waiting_named++;
      }
      continue;
    }
    if (input.stop_reason) continue; // علت دروازه/توقف ثبت شده است.
    await env.DB.prepare(
      "UPDATE publication_workflows SET input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code','WATCHDOG_NO_GATE_REASON','$.watchdog_flagged_at',?) WHERE id=?"
    ).bind(
      "گردش بیش از ۳۰ دقیقه بدون علت دروازه تحریریه در انتظار مانده است؛ بازیابی خودکار در چرخه جاری ادامه می‌یابد و اقدام بعدی ادامه پردازش یا بازتولید خبر است.",
      nowIso, row.id
    ).run();
    await audit(env, "workflow_watchdog_flagged", "publication_workflow", row.id, {
      status: row.status, current_step: row.current_step || null, updated_at: row.updated_at
    });
    result.watchdog_flagged++;
  }
  return result;
}
