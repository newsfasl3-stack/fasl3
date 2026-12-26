/**
 * شروع‌کننده واحد مرحله اول گردش خبر.
 *
 * ثبت سوژه، ایده تحریریه و گردش خودکار را به‌صورت idempotent انجام می‌دهد.
 * این ماژول فقط از جداول و ستون‌های موجود استفاده می‌کند؛ هیچ migration،
 * تولید متن، پیوست تصویر یا انتشار در این مرحله انجام نمی‌شود.
 */
import { ARTICLE_WORKFLOW_STATUS, ARTICLE_WORKFLOW_STAGES } from "./workflow-core.js";
import { classifyEditorialRisk, normalizeProductionFormat, isInformationalArticle, editorOrAdminApprovalSlot, DUAL_APPROVAL_SLOTS } from "./editorial-policy.js";
import { canSelectSubject, canUseWorkflows } from "./role-view.js";

const uid = () => crypto.randomUUID();
const stamp = () => new Date().toISOString();
const clean = (value, limit = 300) =>
  typeof value === "string" ? value.replace(/<[^>]*>/g, "").trim().slice(0, limit) : "";

const DESK_CODES = Object.freeze({
  citizenship: "rights",
  society: "society",
  education: "education-public",
  business: "economy",
  multimedia: "multimedia",
  international: "world",
  other: "other"
});

const INITIAL_STEPS = Object.freeze([
  "انتخاب سوژه",
  "تولید متن و پیوست تصویر",
  "ویرایش خبر",
  "انتشار"
]);

function stepsForSelection() {
  return INITIAL_STEPS.map((label, index) => ({
    key: String(index + 1),
    label,
    status: index === 0 ? "completed" : "pending"
  }));
}


/**
 * @param {object} env Worker environment containing DB.
 * @param {object} options
 * @param {string} options.radarItemId Selected radar_items.id.
 * @param {"panel"|"telegram"} options.selectedFrom Selection origin.
 * @param {"site"|"telegram"} [options.channel] Workflow channel.
 * @param {object|null} [options.actor] Authenticated panel actor; null for Telegram.
 * @param {string|number} [options.telegramChatId]
 * @param {object} [options.telegramUser]
 * @returns {Promise<{ok:boolean,created:boolean,alreadySelected:boolean,stage:number,status:string,radarItemId:string,storyIdeaId:string,workflowId:string,deskId:string,deskTitle:string,selectedAt:string}>}
 */
export async function startRadarSubjectSelection(env, options = {}) {
  if (!env?.DB) throw new Error("پایگاه داده در دسترس نیست.");

  const radarItemId = clean(options.radarItemId, 100);
  const selectedFrom = options.selectedFrom === "telegram" ? "telegram" : "panel";
  const channel = options.channel === "telegram" ? "telegram" : "site";
  if (!radarItemId) throw new Error("شناسه سوژه رادار معتبر نیست.");

  const item = await env.DB.prepare(
    "SELECT i.id,i.title,i.summary,i.item_url,i.status,i.story_idea_id,i.ai_desk_code,i.ai_geography,i.translated_at," +
    "s.desk_id AS source_desk_id FROM radar_items i LEFT JOIN radar_sources s ON s.id=i.source_id WHERE i.id=?"
  ).bind(radarItemId).first();

  if (!item) throw new Error("سوژه موردنظر در رادار پیدا نشد.");
  if (item.status === "dismissed") throw new Error("این سوژه قبلاً از رادار خارج شده است.");
  if ((item.ai_desk_code === "international" || item.source_desk_id === "desk-world") && !item.translated_at) {
    throw new Error("این سوژه بین‌المللی هنوز به فارسی ترجمه نشده است.");
  }

  const priorReview = await env.DB.prepare(
    "SELECT classification,status FROM editorial_review_queue WHERE radar_item_id=? ORDER BY updated_at DESC LIMIT 1"
  ).bind(radarItemId).first();
  if (priorReview?.status === "rejected") {
    throw new Error("این سوژه قبلاً رد شده و امکان ورود آن به گردش خبر وجود ندارد.");
  }
  // ردیف قدیمی blocked دسته پیش‌تر ممنوعه پس از طبقه‌بندی به صف تأیید
  // دبیر یا مدیر سامانه منتقل می‌شود و انتخاب سوژه را نمی‌بندد.

  if (item.ai_desk_code === "uncertain") throw new Error("دپارتمان مناسب این سوژه هنوز مشخص نیست؛ پیش از انتخاب باید دسته‌بندی آن بررسی شود.");
  const deskCode = DESK_CODES[item.ai_desk_code] || null;
  let desk;
  if (deskCode) {
    desk = await env.DB.prepare(
      "SELECT d.id,d.title,d.code FROM desks d WHERE d.code=? AND d.is_active=1 LIMIT 1"
    ).bind(deskCode).first();
  } else if (item.source_desk_id) {
    desk = await env.DB.prepare(
      "SELECT id,title,code FROM desks WHERE id=? AND is_active=1 LIMIT 1"
    ).bind(item.source_desk_id).first();
  }
  if (!desk) throw new Error("دپارتمان مقصد فعال برای این سوژه مشخص نیست.");

  const actor = options.actor || null;
  const suppliedFormat = options.productionFormat || options.input?.production_format;
  const productionFormat = normalizeProductionFormat(suppliedFormat);
  // انتخاب سوژه: ۲۳ نقش تولیدی؛ دبیر فقط دامنه دپارتمان خودش، همکار
  // تحریریه آزاد (خروجی به تأیید نهایی مدیر ارشد می‌رود)، بازرس و
  // نقش‌های مالی/فنی/کارمند هرگز. تلگرام (actor تهی) مسیر جدا دارد.
  if (actor && !canUseWorkflows(actor)) {
    throw new Error("اجازه انتخاب سوژه را ندارید.");
  }
  if (actor && !canSelectSubject(actor, { deskId: desk.id, deskCode: desk.code })) {
    throw new Error("این سوژه خارج از دپارتمان منصوب‌شده شماست.");
  }

  // دسته ممنوعه پس از تعیین دپارتمان و با جغرافیای سوژه طبقه‌بندی می‌شود؛
  // سوژه مسدود وارد تولید نمی‌شود، اما بی‌صدا هم ناپدید نمی‌شود: ردیف صف
  // با علت دقیق ثبت و انتخاب در پنل و تلگرام رد می‌شود.
  const selectionRisk = classifyEditorialRisk({
    title: item.title, summary: item.summary,
    deskTitle: desk.title, deskCode: desk.code, geography: item.ai_geography || null
  });
  if (selectionRisk.classification === "blocked") {
    await env.DB.prepare(
      "INSERT INTO editorial_review_queue (id,radar_item_id,classification,status,reason) VALUES (?,?,'blocked','blocked',?) " +
      "ON CONFLICT(radar_item_id) DO UPDATE SET classification='blocked',status='blocked',reason=excluded.reason," +
      "decision_by=NULL,decision_at=NULL,decision_note=NULL,chief_decision_by=NULL,chief_decision_at=NULL," +
      "site_manager_decision_by=NULL,site_manager_decision_at=NULL,dept_editor_approved_by=NULL," +
      "dept_editor_approved_at=NULL,dept_editor_approval_note=NULL,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')"
    ).bind(uid(), radarItemId, selectionRisk.reason).run();
    await env.DB.prepare(
      "UPDATE publication_workflows SET status='blocked',current_step='مسدود بر اساس سیاست تحریریه'," +
      "input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason',?,'$.stop_code','EDITORIAL_POLICY_BLOCKED'),updated_at=? " +
      "WHERE radar_item_id=? AND mode='automatic' AND status NOT IN ('completed','cancelled')"
    ).bind(selectionRisk.reason, stamp(), radarItemId).run();
    throw new Error(selectionRisk.reason);
  }

  if (selectionRisk.formerBanned) {
    // انتخاب سوژه حساس پیش‌تر ممنوعه وارد تولید می‌شود؛ انتشار خودکار
    // هرگز مجاز نیست و اگر انتخاب‌کننده دبیر همان دپارتمان، سردبیر یا
    // مدیر سامانه باشد، همان انتخاب صریح به‌عنوان تأیید ثبت‌شده او در
    // ستون جایگاهش می‌نشیند. انتخاب دیگران تأیید نمی‌سازد.
    const approverSlot = actor ? editorOrAdminApprovalSlot(actor) : null;
    const inScope = approverSlot && (approverSlot !== "dept_editor" || (actor.departmentDeskIds || []).includes(desk.id));
    const slotColumns = inScope ? DUAL_APPROVAL_SLOTS[approverSlot] : null;
    const approvalNote = slotColumns ? "تأیید " + slotColumns.label + " با انتخاب صریح سوژه دسته پیش‌تر ممنوعه ثبت شد." : null;
    if (slotColumns) {
      await env.DB.prepare(
        "INSERT INTO editorial_review_queue (id,radar_item_id,classification,status,reason,decision_note," + slotColumns.by + "," + slotColumns.at + ",dept_editor_approval_note) VALUES (?,?,'manager_review','manager_review',?,?,?,?,?) " +
        "ON CONFLICT(radar_item_id) DO UPDATE SET classification='manager_review',status=CASE WHEN editorial_review_queue.status='rejected' THEN editorial_review_queue.status ELSE 'manager_review' END,reason=excluded.reason,decision_note=excluded.decision_note," +
        slotColumns.by + "=COALESCE(editorial_review_queue." + slotColumns.by + ",excluded." + slotColumns.by + ")," +
        slotColumns.at + "=COALESCE(editorial_review_queue." + slotColumns.at + ",excluded." + slotColumns.at + ")," +
        "dept_editor_approval_note=CASE WHEN ?='dept_editor' THEN excluded.dept_editor_approval_note ELSE editorial_review_queue.dept_editor_approval_note END,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')"
      ).bind(uid(), radarItemId, selectionRisk.reason, approvalNote, actor.id, stamp(), approverSlot === "dept_editor" ? approvalNote : null, approverSlot).run();
      await env.DB.prepare(
        "INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES (?,?,'former_banned_editor_admin_approval','radar_item',?,?)"
      ).bind(uid(), actor.id, radarItemId, JSON.stringify({ slot: approverSlot, roles: actor.roles, via: "subject_selection", former_banned: true })).run().catch(() => {});
    } else {
      await env.DB.prepare(
        "INSERT INTO editorial_review_queue (id,radar_item_id,classification,status,reason) VALUES (?,?,'manager_review','manager_review',?) " +
        "ON CONFLICT(radar_item_id) DO UPDATE SET classification='manager_review',status=CASE WHEN editorial_review_queue.status='rejected' THEN editorial_review_queue.status ELSE 'manager_review' END,reason=excluded.reason,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')"
      ).bind(uid(), radarItemId, selectionRisk.reason).run();
    }
  }

  // انتخاب قبلی را بازمی‌گردانیم؛ وضعیت گردش فعال را هرگز به selected برنمی‌گردانیم.
  if (item.story_idea_id) {
    const existingWorkflow = await env.DB.prepare(
      "SELECT id,mode,channel,status,current_step,progress,article_id,story_idea_id,input_json,created_at,updated_at FROM publication_workflows " +
      "WHERE radar_item_id=? AND mode='automatic' ORDER BY created_at DESC LIMIT 1"
    ).bind(radarItemId).first();
    if (existingWorkflow) {
      const selectionTime = stamp();
      const suppliedExisting = options.input && typeof options.input === "object" && !Array.isArray(options.input) ? options.input : {};
      // فقط مجوز صریح تازه (auto_publish:true) گردش موجود را ارتقا می‌دهد؛
      // انتخاب ساده هرگز مجوز ثبت‌شده قبلی را پایین نمی‌آورد.
      if (suppliedFormat) {
        await env.DB.prepare("UPDATE story_ideas SET production_format=?,updated_at=? WHERE id=?").bind(productionFormat, selectionTime, item.story_idea_id).run();
        await env.DB.prepare("UPDATE publication_workflows SET input_json=json_set(COALESCE(input_json,'{}'),'$.production_format',?) WHERE id=?").bind(productionFormat, existingWorkflow.id).run();
      }
      if (suppliedExisting.auto_publish === true && !selectionRisk.formerBanned) {
        await env.DB.prepare(
          "UPDATE publication_workflows SET input_json=json_set(COALESCE(input_json,'{}'),'$.auto_publish',json('true'),'$.publication_mode','automatic','$.authorization_source',?) WHERE id=?"
        ).bind(selectedFrom === "telegram" ? "telegram_explicit_automatic_selection" : "panel_explicit_opt_in", existingWorkflow.id).run();
      }
      await env.DB.prepare(
        "UPDATE publication_workflows SET story_idea_id=COALESCE(story_idea_id,?),actor_user_id=COALESCE(actor_user_id,?), " +
        "status=CASE WHEN status='in_progress' AND COALESCE(progress,0)=0 AND current_step='انتخاب سوژه' AND article_id IS NULL THEN 'selected' ELSE status END, " +
        "progress=CASE WHEN status='in_progress' AND COALESCE(progress,0)=0 AND current_step='انتخاب سوژه' AND article_id IS NULL THEN 25 ELSE progress END, " +
        "steps_json=CASE WHEN status='in_progress' AND COALESCE(progress,0)=0 AND current_step='انتخاب سوژه' AND article_id IS NULL THEN ? ELSE steps_json END, " +
        "input_json=json_set(COALESCE(input_json,'{}'), " +

        "'$.selection_stage',COALESCE(json_extract(input_json,'$.selection_stage'),1), " +
        "'$.selection_status',COALESCE(json_extract(input_json,'$.selection_status'),'selected'), " +
        "'$.selected_from',COALESCE(json_extract(input_json,'$.selected_from'),?), " +
        "'$.selected_at',COALESCE(json_extract(input_json,'$.selected_at'),?), " +
        "'$.selected_by',COALESCE(json_extract(input_json,'$.selected_by'),?)) WHERE id=?"
      ).bind(item.story_idea_id, actor?.id || null, JSON.stringify(stepsForSelection()), selectedFrom, selectionTime, actor?.id || null, existingWorkflow.id).run();
      const refreshed = await env.DB.prepare(
        "SELECT id,status,input_json,created_at,updated_at FROM publication_workflows WHERE id=?"
      ).bind(existingWorkflow.id).first();
      const input = (() => { try { return JSON.parse(refreshed?.input_json || "{}"); } catch { return {}; } })();
      const restartable = refreshed?.status === ARTICLE_WORKFLOW_STATUS.SELECTED ||
        (["blocked","failed","image_blocked"].includes(refreshed?.status) && !["EDITORIAL_POLICY_BLOCKED","FACT_CHECK_CONTRADICTED","FACT_CHECK_NO_CLAIMS"].includes(input.stop_code)) ||
        (refreshed?.status === "in_progress" && Date.now() - Date.parse(refreshed.updated_at || "") >= 2 * 60 * 1000);
      const informationalExisting = isInformationalArticle(item);
      if (informationalExisting && !["completed","cancelled"].includes(refreshed?.status)) {
        await env.DB.prepare("UPDATE publication_workflows SET status='waiting_user',current_step='تدوین دستی خبر اطلاع‌رسانی',progress=50,input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason','این مورد صفحه ثابت، فراخوان یا خبر صرفاً اطلاع‌رسانی است و وارد چرخه تولید خودکار نمی‌شود؛ متن را دستی تکمیل و برای تأیید نهایی آماده کنید.','$.stop_code','INFORMATIONAL_MANUAL','$.waiting_for','تدوین دستی و تأیید نهایی','$.waiting_since',COALESCE(json_extract(input_json,'$.waiting_since'),?)),updated_at=? WHERE id=?")
          .bind(selectionTime, selectionTime, existingWorkflow.id).run();
      }
      return {
        ok: true, created: false, alreadySelected: true,
        informational: informationalExisting,
        shouldStartDraft: informationalExisting ? false : restartable,
        status: refreshed?.status || ARTICLE_WORKFLOW_STATUS.SELECTED,
        stage: Number(input.selection_stage || ARTICLE_WORKFLOW_STAGES.SELECT_SUBJECT),
        radarItemId, storyIdeaId: item.story_idea_id, workflowId: existingWorkflow.id,
        deskId: desk.id, deskTitle: desk.title, productionFormat: normalizeProductionFormat(input.production_format || suppliedFormat),
        selectedAt: input.selected_at || refreshed?.created_at || selectionTime
      };
    }
  }

  // سوژه منتشرشده دوباره وارد تولید نمی‌شود؛ انتخاب قبلیِ دارای گردش
  // در بالا به‌صورت idempotent برگشته است و این نگهبان فقط مسیر ساخت
  // گردش تازه را می‌بندد.
  if (item.story_idea_id) {
    const published = await env.DB.prepare(
      "SELECT a.id FROM articles a WHERE a.story_idea_id=? AND a.status IN ('published','archived') LIMIT 1"
    ).bind(item.story_idea_id).first();
    const idea = await env.DB.prepare(
      "SELECT status FROM story_ideas WHERE id=? LIMIT 1"
    ).bind(item.story_idea_id).first();
    if (published || ["published", "archived"].includes(idea?.status)) {
      throw new Error("این سوژه قبلاً منتشر شده است و دوباره وارد تولید نمی‌شود.");
    }
  }
  const storyIdeaId = item.story_idea_id || uid();
  const workflowId = uid();
  const selectedAt = stamp();
  const telegramUser = options.telegramUser || {};
  const suppliedInput = options.input && typeof options.input === "object" && !Array.isArray(options.input) ? options.input : {};
  const explicitAutoPermission = Object.prototype.hasOwnProperty.call(suppliedInput,"auto_publish");
  // «برمی‌دارم» تلگرام به‌تنهایی مجوز انتشار نیست؛ انتشار خودکار فقط وقتی
  // ثبت می‌شود که صریحاً auto_publish:true داده شده باشد (دکمه دوم تلگرام
  // یا تیک پنل).
  const autoPublish = selectionRisk.formerBanned ? false : (explicitAutoPermission ? suppliedInput.auto_publish === true : false);
  const input = {
    ...suppliedInput,
    auto_publish: autoPublish,
    publication_mode: suppliedInput.publication_mode || (autoPublish ? "automatic" : "after_verification"),
    authorization_source: autoPublish ? (selectedFrom === "telegram" ? "telegram_explicit_automatic_selection" : "panel_explicit_opt_in") : null,
    production_format: productionFormat,
    selection_stage: ARTICLE_WORKFLOW_STAGES.SELECT_SUBJECT,
    selection_status: ARTICLE_WORKFLOW_STATUS.SELECTED,
    selected_at: selectedAt,
    selected_from: selectedFrom,
    selected_by: actor?.id || null,
    selected_by_role: actor?.activeRole || actor?.roles?.[0] || null,
    telegram_user_id: selectedFrom === "telegram" ? String(telegramUser.id || "") : null,
    telegram_username: selectedFrom === "telegram" ? clean(telegramUser.username, 80) || null : null
  };
  const steps = JSON.stringify(stepsForSelection());

  // ترتیب batch حیاتی است: radar_items.story_idea_id کلید خارجی به
  // story_ideas دارد و D1 آن را همان لحظه بررسی می‌کند؛ پس نخست پرونده
  // ایده ساخته می‌شود، بعد سوژه به آن وصل و گردش ساخته می‌شود. (ترتیب
  // قبلی — وصل‌کردن سوژه به ایده‌ای که هنوز ساخته نشده بود — در D1 با
  // FOREIGN KEY constraint failed رد می‌شد؛ تست‌های محلی با
  // foreign_keys=OFF آن را نمی‌دیدند.)
  // created_by هم فقط وقتی ثبت می‌شود که کاربر واقعاً در users باشد.
  let results;
  try {
    results = await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO story_ideas (id,title,summary,desk_id,priority,source_url,created_by,status,production_format) " +
        "SELECT ?,?,?,?,?,?,(SELECT id FROM users WHERE id=?),'reviewing',? WHERE EXISTS " +
        "(SELECT 1 FROM radar_items WHERE id=? AND status IN ('new','reviewing','promoted') " +
        "AND (story_idea_id IS NULL OR story_idea_id=?)) " +
        "AND NOT EXISTS (SELECT 1 FROM story_ideas WHERE id=?)"
      ).bind(storyIdeaId, item.title, item.summary || null, desk.id, 3, item.item_url || null,
        actor?.id || null, productionFormat, radarItemId, storyIdeaId, storyIdeaId),
      env.DB.prepare(
        "UPDATE radar_items SET status='promoted',story_idea_id=? WHERE id=? " +
        "AND status IN ('new','reviewing','promoted') " +
        "AND (story_idea_id IS NULL OR story_idea_id=?) " +
        "AND EXISTS (SELECT 1 FROM story_ideas WHERE id=?)"
      ).bind(storyIdeaId, radarItemId, storyIdeaId, storyIdeaId),
      env.DB.prepare(
        "INSERT INTO publication_workflows " +
        "(id,mode,channel,status,current_step,progress,steps_json,actor_user_id,telegram_chat_id,radar_item_id,story_idea_id,input_json) " +
        "SELECT ?,'automatic',?,'selected','انتخاب سوژه',25,?,?,?,?,?,? " +
        "WHERE EXISTS (SELECT 1 FROM radar_items WHERE id=? AND story_idea_id=?) " +
        "AND NOT EXISTS (SELECT 1 FROM publication_workflows WHERE radar_item_id=? AND mode='automatic')"
      ).bind(workflowId, channel, steps, actor?.id || null,
        selectedFrom === "telegram" ? String(options.telegramChatId || "") : null,
        radarItemId, storyIdeaId, JSON.stringify(input), radarItemId, storyIdeaId, radarItemId)
    ]);
  } catch (error) {
    console.error("Subject selection failed", radarItemId, String(error?.message || error).slice(0, 220));
    throw new Error("ثبت انتخاب سوژه انجام نشد؛ سوژه حفظ شده است. فهرست را دوباره بارگذاری و دوباره تلاش کنید.");
  }

  if (suppliedFormat && item.story_idea_id) {
    await env.DB.prepare("UPDATE story_ideas SET production_format=?,updated_at=? WHERE id=?").bind(productionFormat, stamp(), item.story_idea_id).run();
  }
  const storyCreated = Number(results?.[0]?.meta?.changes || 0) > 0;
  const workflowCreated = Number(results?.[2]?.meta?.changes || 0) > 0;

  const current = await env.DB.prepare(
    "SELECT i.status,i.story_idea_id,si.desk_id FROM radar_items i " +
    "LEFT JOIN story_ideas si ON si.id=i.story_idea_id WHERE i.id=?"
  ).bind(radarItemId).first();

  if (!current?.story_idea_id) {
    throw new Error("ثبت انتخاب سوژه کامل نشد؛ وضعیت سوژه تغییر کرده است. فهرست را دوباره بارگذاری کنید.");
  }

  const workflow = await env.DB.prepare(
    "SELECT id,channel,status,current_step,progress,article_id,story_idea_id,input_json,created_at FROM publication_workflows " +
    "WHERE radar_item_id=? AND mode='automatic' ORDER BY created_at DESC LIMIT 1"
  ).bind(radarItemId).first();

  if (!workflow) throw new Error("سوژه ثبت شد، اما گردش خودکار آن ایجاد نشد؛ مورد برای بررسی حفظ شده است.");

  // گردش‌هایی که پنل قدیمی پیش از promote ساخته است نیز به ایده وصل می‌شوند.
  // فقط گردشِ دست‌نخورده در ابتدای کار به selected بازمی‌گردد؛ پیشرفت واقعی حفظ می‌شود.
  const initialLegacyWorkflow = workflow.status === "in_progress" &&
    Number(workflow.progress || 0) === 0 &&
    workflow.current_step === "انتخاب سوژه" &&
    !workflow.article_id;
  await env.DB.prepare(
    "UPDATE publication_workflows SET story_idea_id=COALESCE(story_idea_id,?),actor_user_id=COALESCE(actor_user_id,?), " +
    "status=CASE WHEN ?=1 THEN 'selected' ELSE status END, " +
    "progress=CASE WHEN ?=1 THEN 25 ELSE progress END, " +
    "steps_json=CASE WHEN ?=1 THEN ? ELSE steps_json END, " +
    "input_json=json_set(COALESCE(input_json,'{}'), " +
    "'$.selection_stage',COALESCE(json_extract(input_json,'$.selection_stage'),1), " +
    "'$.selection_status',COALESCE(json_extract(input_json,'$.selection_status'),'selected'), " +
    "'$.selected_from',COALESCE(json_extract(input_json,'$.selected_from'),?), " +
    "'$.selected_at',COALESCE(json_extract(input_json,'$.selected_at'),?), " +
    "'$.production_format',COALESCE(?,json_extract(input_json,'$.production_format'),'news')," +
    "'$.selected_by',COALESCE(json_extract(input_json,'$.selected_by'),?)) WHERE id=?"
  ).bind(
    current.story_idea_id, actor?.id || null,
    initialLegacyWorkflow ? 1 : 0, initialLegacyWorkflow ? 1 : 0, initialLegacyWorkflow ? 1 : 0,
    JSON.stringify(stepsForSelection()), selectedFrom, selectedAt, suppliedFormat ? productionFormat : null, actor?.id || null, workflow.id
  ).run();
  const refreshedWorkflow = await env.DB.prepare(
    "SELECT id,status,current_step,progress,article_id,story_idea_id,input_json,created_at FROM publication_workflows WHERE id=?"
  ).bind(workflow.id).first();

  if (storyCreated || workflowCreated) {
    await env.DB.prepare(
      "INSERT INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) " +
      "VALUES (?,(SELECT id FROM users WHERE id=?), 'workflow_subject_selected','radar_item',?,?)"
    ).bind(
      uid(), actor?.id || null, radarItemId,
      JSON.stringify({
        story_idea_id: current.story_idea_id,
        workflow_id: workflow.id,
        desk_id: desk.id,
        selected_from: selectedFrom,
        selected_at: selectedAt,
        stage: ARTICLE_WORKFLOW_STAGES.SELECT_SUBJECT,
        telegram_chat_id: selectedFrom === "telegram" ? String(options.telegramChatId || "") : null,
        telegram_user_id: selectedFrom === "telegram" ? String(telegramUser.id || "") : null
      })
    ).run();
  }

  const savedInput = (() => { try { return JSON.parse(refreshedWorkflow.input_json || "{}"); } catch { return {}; } })();
  const refreshedInput = (() => { try { return JSON.parse(refreshedWorkflow.input_json || "{}"); } catch { return {}; } })();
  const informational = isInformationalArticle(item);
  if (informational && !["completed","cancelled"].includes(refreshedWorkflow.status)) {
    await env.DB.prepare("UPDATE publication_workflows SET status='waiting_user',current_step='تدوین دستی خبر اطلاع‌رسانی',progress=50,input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason','این مورد صفحه ثابت، فراخوان یا خبر صرفاً اطلاع‌رسانی است و وارد چرخه تولید خودکار نمی‌شود؛ متن را دستی تکمیل و برای تأیید نهایی آماده کنید.','$.stop_code','INFORMATIONAL_MANUAL','$.waiting_for','تدوین دستی و تأیید نهایی','$.waiting_since',COALESCE(json_extract(input_json,'$.waiting_since'),?)),updated_at=? WHERE id=?")
      .bind(selectedAt, stamp(), workflow.id).run();
    refreshedWorkflow.status = "waiting_user";
  }
  const retryable = refreshedWorkflow.status === ARTICLE_WORKFLOW_STATUS.SELECTED ||
    (["blocked", "failed", "image_blocked"].includes(refreshedWorkflow.status) &&
      !["EDITORIAL_POLICY_BLOCKED", "FACT_CHECK_CONTRADICTED", "FACT_CHECK_NO_CLAIMS"].includes(refreshedInput.stop_code));
  return {
    ok: true,
    created: workflowCreated,
    informational,
    // کلیک دوم روی گردش selected/failed همان گردش را ادامه می‌دهد؛
    // مورد اطلاع‌رسانی هرگز تولید خودکار را شروع نمی‌کند.
    shouldStartDraft: informational ? false : (workflowCreated || retryable),
    alreadySelected: !workflowCreated,
    status: refreshedWorkflow.status || ARTICLE_WORKFLOW_STATUS.SELECTED,
    stage: Number(savedInput.selection_stage || ARTICLE_WORKFLOW_STAGES.SELECT_SUBJECT),
    radarItemId,
    storyIdeaId: current.story_idea_id,
    workflowId: refreshedWorkflow.id,
    deskId: desk.id,
    deskTitle: desk.title,
    formerBanned: selectionRisk.formerBanned === true,
    requiresEditorOrAdminApproval: selectionRisk.requiresEditorOrAdminApproval === true,
    productionFormat: normalizeProductionFormat(savedInput.production_format || suppliedFormat),
    selectedAt: savedInput.selected_at || selectedAt
  };
}

 
/**
 * انتقال اتمیک از مرحله انتخاب به آغاز تدوین.
 * فقط یک درخواست می‌تواند گردش selected را به in_progress تغییر دهد؛
 * این تابع موتور تولید متن را اجرا نمی‌کند.
 */
export async function beginRadarSubjectDrafting(env, options = {}) {
  const workflowId = clean(options.workflowId, 100);
  const radarItemId = clean(options.radarItemId, 100);
  if (!workflowId || !radarItemId) {
    return { started: false, status: "invalid", reason: "شناسه گردش یا سوژه معتبر نیست." };
  }

  const workflow = await env.DB.prepare(
    "SELECT id,status,steps_json,input_json,updated_at FROM publication_workflows WHERE id=? AND radar_item_id=? AND mode='automatic'"
  ).bind(workflowId, radarItemId).first();
  if (!workflow) return { started: false, status: "missing", reason: "گردش انتخاب سوژه پیدا نشد." };
  const radarItem = await env.DB.prepare("SELECT title,summary,item_url FROM radar_items WHERE id=?").bind(radarItemId).first().catch(() => null);
  if (radarItem && isInformationalArticle(radarItem)) {
    await env.DB.prepare("UPDATE publication_workflows SET status='waiting_user',current_step='تدوین دستی خبر اطلاع‌رسانی',progress=50,input_json=json_set(COALESCE(input_json,'{}'),'$.stop_reason','این مورد صفحه ثابت، فراخوان یا خبر صرفاً اطلاع‌رسانی است و وارد چرخه تولید خودکار نمی‌شود؛ متن را دستی تکمیل و برای تأیید نهایی آماده کنید.','$.stop_code','INFORMATIONAL_MANUAL','$.waiting_for','تدوین دستی و تأیید نهایی','$.waiting_since',COALESCE(json_extract(input_json,'$.waiting_since'),?)),updated_at=? WHERE id=? AND status NOT IN ('completed','cancelled')")
      .bind(stamp(), stamp(), workflowId).run();
    return { started: false, status: "waiting_user", informational: true, workflowId, radarItemId, reason: "خبر اطلاع‌رسانی وارد تولید خودکار نمی‌شود؛ تدوین دستی و تأیید نهایی لازم است." };
  }
  let wfInput = {}; try { wfInput = JSON.parse(workflow.input_json || "{}"); } catch {}
  const restartable = workflow.status === ARTICLE_WORKFLOW_STATUS.SELECTED ||
    (["blocked","failed","image_blocked"].includes(workflow.status) && !["EDITORIAL_POLICY_BLOCKED","FACT_CHECK_CONTRADICTED","FACT_CHECK_NO_CLAIMS"].includes(wfInput.stop_code)) ||
    (workflow.status === "in_progress" && Date.now() - Date.parse(workflow.updated_at || "") >= 2 * 60 * 1000);
  if (!restartable) {
    return { started: false, status: workflow.status, reason: "این گردش قبلاً از مرحله انتخاب عبور کرده یا متوقف شده است." };
  }

  let steps;
  try { steps = JSON.parse(workflow.steps_json || "[]"); } catch { steps = []; }
  if (!Array.isArray(steps) || !steps.length) steps = stepsForSelection();
  steps = steps.map((step, index) => ({
    ...step,
    status: index === 0 ? "completed" : index === 1 ? "in_progress" : "pending"
  }));

  const result = await env.DB.prepare(
    "UPDATE publication_workflows SET status='in_progress',current_step='تولید متن و پیوست تصویر',progress=50,steps_json=?, " +
    "input_json=json_set(json_remove(COALESCE(input_json,'{}'),'$.stop_reason','$.stop_code'),'$.selection_status','drafting','$.selection_stage',2,'$.drafting_started_at',?),updated_at=? " +
    "WHERE id=? AND radar_item_id=? AND mode='automatic' AND status=? AND updated_at=?"
  ).bind(JSON.stringify(steps), stamp(), stamp(), workflowId, radarItemId, workflow.status, workflow.updated_at).run();

  const started = Number(result?.meta?.changes || 0) === 1;
  return {
    started,
    status: started ? "in_progress" : "already_claimed",
    workflowId,
    radarItemId
  };
}
