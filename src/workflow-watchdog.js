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
const uid = () => crypto.randomUUID();
const stamp = (now) => new Date(now).toISOString();

export const STALE_APPROVED_MS = 48 * 3600 * 1000;
export const ACTIVE_FRESH_MS = 30 * 60 * 1000;
export const WAITING_WATCHDOG_MS = 30 * 60 * 1000;

export const WAITING_FOR = {
  waiting_manager: "تأیید دوگانه سردبیر و مدیر سایت",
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

async function audit(env, action, entityType, entityId, details) {
  await env.DB.prepare(
    "INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,NULL,?,?,?,?)"
  ).bind(uid(), action, entityType, entityId, JSON.stringify(details)).run();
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
    radar_dismissed: 0, watchdog_flagged: 0, waiting_named: 0
  };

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
      "گردش بیش از ۳۰ دقیقه بدون علت دروازه تحریریه در انتظار مانده است؛ بازیابی خودکار در چرخه بعدی ادامه می‌یابد و اقدام بعدی ادامه پردازش یا بازتولید خبر است.",
      nowIso, row.id
    ).run();
    await audit(env, "workflow_watchdog_flagged", "publication_workflow", row.id, {
      status: row.status, current_step: row.current_step || null, updated_at: row.updated_at
    });
    result.watchdog_flagged++;
  }
  return result;
}
