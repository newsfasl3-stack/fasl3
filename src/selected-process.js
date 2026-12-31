// پروسه سوژه‌های انتخاب‌شده: فقط سوژه فعالِ در مسیر تولید. ردشده،
// حذف‌شده، بایگانی و منتشرشده همان لحظه از فهرست و شمار بیرون می‌روند؛
// نگه‌داشتن پایان‌یافته‌های ۴۸ ساعت اخیر فهرست را به «۲ فعال از ۳۳»
// و ماندن مورد حذف‌شده پس از پیام «حذف شد» رسانده بود.
export function selectedStage(row) {
  const wf = row.workflow_status || "", step = row.current_step || "";
  const art = row.article_status || "", idea = row.idea_status || "";
  if (art === "published" || art === "corrected" || idea === "published") return { key: "published", label: "منتشرشده", progress: 100 };
  if (idea === "rejected" || idea === "archived") return { key: "rejected", label: "ردشده", progress: 100 };
  if (row.stop_code === "LEGAL_ANGLE_MISSING") return { key: "legal_fix", label: "تکمیل نگاه حقوقی", progress: Math.max(row.progress || 0, 71) };
  if (wf === "failed" || wf === "blocked" || wf === "image_blocked" || wf === "cancelled")
    return { key: "stopped", label: "متوقف با علت", progress: row.progress ?? 0 };
  if (wf === "ready_to_publish") return { key: "ready", label: "آماده انتشار", progress: 95 };
  if (wf === "waiting_manager" || wf === "waiting_user" || wf === "completed" || art === "approved")
    return { key: "awaiting_approval", label: "منتظر تأیید", progress: Math.max(row.progress || 0, 85) };
  if (/تصویر|عکس/.test(step)) return { key: "image", label: "عکس", progress: row.progress ?? 43 };
  if (/راستی/.test(step)) return { key: "factcheck", label: "راستی‌آزمایی", progress: row.progress ?? 57 };
  if (/بازبینی|ویرایش/.test(step) || art === "editing" || art === "seo_review") return { key: "editing", label: "ویرایش", progress: row.progress ?? 71 };
  if (/تدوین|نگارش|تولید/.test(step)) return { key: "drafting", label: "تدوین", progress: row.progress ?? 29 };
  if (/منابع|پژوهش/.test(step)) return { key: "research", label: "پژوهش", progress: row.progress ?? 15 };
  if (art === "fact_check") return { key: "factcheck", label: "راستی‌آزمایی", progress: 57 };
  if (art === "draft") return { key: "editing", label: "ویرایش", progress: 60 };
  return { key: "selected", label: "انتخاب", progress: row.progress ?? 5 };
}
export function selectedNextStep(row, stage) {
  if (stage.key === "published") return "منتشر شده است؛ اقدامی لازم نیست.";
  if (stage.key === "rejected") return "رد شده است؛ برای احیا دوباره انتخاب شود.";
  if (stage.key === "legal_fix") return "متن ساخته شده است؛ «ادامه پردازش و تکمیل نگاه حقوقی» را بزنید تا سامانه حق مشخص، قانون حاکم، نهاد مسئول و مسیر عملی شهروند را خودکار تکمیل کند، یا در ویرایشگر کامل کنید. انتشار تا تکمیل آن بسته است و خبر آماده تأیید نیست.";
  if (stage.key === "stopped") return row.workflow_status === "image_blocked"
    ? "عکس مرتبط دستی بگذارید یا تولید مجدد بزنید؛ مسئول: دبیر دپارتمان."
    : "تولید مجدد از پرونده سوژه؛ مسئول: دبیر دپارتمان.";
  if (stage.key === "awaiting_approval") return "تأیید نهایی مدیر رسانه یا سردبیر.";
  if (stage.key === "ready") return "انتشار با دستور صریح انسانی.";
  return "ادامه خودکار گردش؛ اگر بیش از ۱۵ دقیقه در این مرحله ماند، تولید مجدد بزنید.";
}
export async function listSelectedProcess(env, actor, scope) {
  // scope: {kind:'all'} | {kind:'desks',ids:[...]} | {kind:'own',userId}
  let where = "si.status IN ('approved','assigned') AND NOT EXISTS (SELECT 1 FROM articles pa WHERE pa.story_idea_id=si.id AND pa.status IN ('published','corrected','archived'))";
  const binds = [];
  if (scope.kind === "desks") { where += " AND si.desk_id IN (" + scope.ids.map(() => "?").join(",") + ")"; binds.push(...scope.ids); }
  if (scope.kind === "own") { where += " AND (si.created_by=? OR si.assigned_editor_id=? OR a.author_id=? OR EXISTS (SELECT 1 FROM assignments asg WHERE asg.story_idea_id=si.id AND asg.assigned_to=?))"; binds.push(scope.userId, scope.userId, scope.userId, scope.userId); }
  const sql = `SELECT si.id idea_id,si.title,si.status idea_status,si.desk_id,si.created_by,si.assigned_editor_id,d.title desk_title,
    si.created_at idea_created_at,si.updated_at idea_updated_at,
    a.id article_id,a.status article_status,a.author_id article_author_id,a.updated_at article_updated_at,length(a.body) body_len,
    w.id workflow_id,w.radar_item_id,w.status workflow_status,w.current_step,w.progress,w.created_at workflow_created_at,w.updated_at workflow_updated_at,
    json_extract(w.input_json,'$.selected_at') selected_at,
    json_extract(w.input_json,'$.stop_reason') stop_reason,json_extract(w.input_json,'$.stop_code') stop_code,
    json_extract(w.input_json,'$.image_error') image_error,
    u.display_name selector_name
    FROM story_ideas si
    LEFT JOIN desks d ON d.id=si.desk_id
    LEFT JOIN articles a ON a.id=(SELECT id FROM articles WHERE story_idea_id=si.id ORDER BY updated_at DESC LIMIT 1)
    LEFT JOIN publication_workflows w ON w.id=(SELECT id FROM publication_workflows WHERE story_idea_id=si.id OR (a.id IS NOT NULL AND article_id=a.id) ORDER BY updated_at DESC LIMIT 1)
    LEFT JOIN users u ON u.id=COALESCE(json_extract(w.input_json,'$.selected_by'),si.created_by)
    WHERE ${where}
    ORDER BY COALESCE(w.created_at,si.updated_at) DESC LIMIT 100`;
  const rows = (await env.DB.prepare(sql).bind(...binds).all()).results || [];
  const active = rows.filter(r => !["published", "rejected"].includes(selectedStage(r).key))
    .sort((x, y) => String(x.workflow_created_at || x.idea_updated_at).localeCompare(String(y.workflow_created_at || y.idea_updated_at)));
  const queuePos = new Map(active.map((r, i) => [r.idea_id, i + 1]));
  const now = Date.now();
  return rows.map(r => {
    const stage = selectedStage(r);
    const since = r.workflow_updated_at || r.article_updated_at || r.idea_updated_at;
    return {
      idea_id: r.idea_id, article_id: r.article_id, workflow_id: r.workflow_id || null, radar_item_id: r.radar_item_id || null, title: r.title,
      created_by: r.created_by || null, assigned_editor_id: r.assigned_editor_id || null,
      desk_id: r.desk_id, desk_title: r.desk_title || "بدون دپارتمان",
      selected_by: r.selector_name || null, selected_at: r.selected_at || r.workflow_created_at || r.idea_created_at,
      stage: stage.key, stage_label: stage.label, progress: stage.progress,
      current_step: r.current_step || null, workflow_status: r.workflow_status || null,
      article_status: r.article_status || null, article_author_id: r.article_author_id || null, body_chars: r.body_len || 0,
      stage_since: since, minutes_in_stage: since ? Math.max(0, Math.round((now - Date.parse(since)) / 60000)) : null,
      queue_position: queuePos.get(r.idea_id) || null,
      blocker: ["stopped","legal_fix"].includes(stage.key) ? (r.stop_reason || r.image_error || "علت توقف ثبت نشده است.") : null,
      next_step: selectedNextStep(r, stage),
    };
  });
}

// شمارش دقیق جدا از صفحه ۱۰۰تایی نمایش و دقیقاً همان تعریف فهرست:
// فقط فعال‌ها؛ مجموع و فعال یکی‌اند و پایان‌یافته‌ای شمرده نمی‌شود.
export async function selectedProcessTotals(env, scope) {
  let where = "si.status IN ('approved','assigned') AND NOT EXISTS (SELECT 1 FROM articles pa WHERE pa.story_idea_id=si.id AND pa.status IN ('published','corrected','archived'))";
  const binds = [];
  if (scope.kind === "desks") { where += " AND si.desk_id IN (" + scope.ids.map(() => "?").join(",") + ")"; binds.push(...scope.ids); }
  const join = scope.kind === "own" ? " LEFT JOIN articles a ON a.id=(SELECT id FROM articles WHERE story_idea_id=si.id ORDER BY updated_at DESC LIMIT 1)" : "";
  if (scope.kind === "own") { where += " AND (si.created_by=? OR si.assigned_editor_id=? OR a.author_id=? OR EXISTS (SELECT 1 FROM assignments asg WHERE asg.story_idea_id=si.id AND asg.assigned_to=?))"; binds.push(scope.userId, scope.userId, scope.userId, scope.userId); }
  const row = await env.DB.prepare(
    "SELECT COUNT(*) total_count, COUNT(*) active_count FROM story_ideas si" + join + " WHERE " + where
  ).bind(...binds).first();
  return { total_count: Number(row?.total_count || 0), active_count: Number(row?.active_count || 0) };
}
