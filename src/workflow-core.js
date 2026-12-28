/**
 * هسته مستقل ارزیابی گردش خبر فصل سوم
 *
 * این ماژول عمداً pure است: هیچ دسترسی به D1، شبکه، Worker، UI یا تلگرام ندارد
 * و هیچ وضعیتی را در پایگاه داده تغییر نمی‌دهد.
 *
 * ورودی evaluateArticleWorkflowState یک snapshot از article، سوژه، گردش کار،
 * صف بازبینی مدیر و نتیجه بررسی آمادگی انتشار است. نام فیلدهای رایج فعلی
 * پروژه پشتیبانی می‌شوند؛ در گام اتصال، هر مصرف‌کننده باید داده‌هایش را به
 * همین قرارداد تبدیل کند.
 */

export const ARTICLE_WORKFLOW_STATUS = Object.freeze({
  SELECTED: "selected",
  DRAFTING: "drafting",
  IMAGE_BLOCKED: "image_blocked",
  EDITING: "editing",
  WAITING_MANAGER: "waiting_manager",
  BLOCKED: "blocked",
  READY_TO_PUBLISH: "ready_to_publish",
  PUBLISHED: "published"
});

export const ARTICLE_WORKFLOW_STATUSES = Object.freeze(
  Object.values(ARTICLE_WORKFLOW_STATUS)
);

export const ARTICLE_WORKFLOW_STAGES = Object.freeze({
  SELECT_SUBJECT: 1,
  GENERATE_TEXT_AND_IMAGE: 2,
  EDIT_ARTICLE: 3,
  PUBLISH: 4
});

const own = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const clean = (value) => typeof value === "string" ? value.trim() : "";
const hasText = (value) => clean(value).length > 0;
const first = (...values) => values.find((value) => value !== undefined && value !== null);
const lower = (value) => clean(value).toLowerCase();
const list = (value) => Array.isArray(value) ? value : [];

function blocker(code, message, details = {}) {
  return { code, message, ...details };
}

function stageFor(status) {
  switch (status) {
    case ARTICLE_WORKFLOW_STATUS.SELECTED: return ARTICLE_WORKFLOW_STAGES.SELECT_SUBJECT;
    case ARTICLE_WORKFLOW_STATUS.DRAFTING:
    case ARTICLE_WORKFLOW_STATUS.IMAGE_BLOCKED: return ARTICLE_WORKFLOW_STAGES.GENERATE_TEXT_AND_IMAGE;
    case ARTICLE_WORKFLOW_STATUS.EDITING:
    case ARTICLE_WORKFLOW_STATUS.WAITING_MANAGER:
    case ARTICLE_WORKFLOW_STATUS.BLOCKED: return ARTICLE_WORKFLOW_STAGES.EDIT_ARTICLE;
    case ARTICLE_WORKFLOW_STATUS.READY_TO_PUBLISH:
    case ARTICLE_WORKFLOW_STATUS.PUBLISHED: return ARTICLE_WORKFLOW_STAGES.PUBLISH;
    default: return ARTICLE_WORKFLOW_STAGES.SELECT_SUBJECT;
  }
}

/**
 * تبدیل وضعیت‌های قدیمی article به مفهوم استاندارد؛ وضعیت‌های ناشناخته
 * عمداً به‌تنهایی مجوز انتشار یا عبور از مرحله‌ای را ایجاد نمی‌کنند.
 */
export function mapLegacyArticleStatus(value) {
  const status = lower(value);
  if (["published", "live", "public"].includes(status)) return "published";
  if (["approved", "ready", "ready_to_publish"].includes(status)) return "approved";
  if (["editing", "fact_check", "seo_review", "review", "needs_edit"].includes(status)) return "editing";
  if (["draft", "pending", "queued", "generating", "in_progress"].includes(status)) return "drafting";
  if (["blocked", "rejected", "failed", "archived", "deleted"].includes(status)) return "blocked";
  return status || "unknown";
}

function isApprovedReview(review) {
  const status = lower(review?.status);
  // تأیید ثبت‌شده سردبیر/مدیر سامانه هم تأیید صف است؛ تأیید دبیر
  // دپارتمان فقط برای خبر عادی شمرده می‌شود، نه دسته پیش‌تر ممنوعه.
  // وضعیت manager_review با آن تأیید یعنی در انتظار انتشار انسانی نهایی،
  // نه انتظار تأیید دسته حساس. انتشار خودکار جداگانه هرگز مجاز نیست.
  const recorded = Boolean(review?.decision_by || review?.decisionBy ||
    review?.chief_decision_by || review?.site_manager_decision_by ||
    review?.dept_editor_approved_by);
  return recorded &&
    ["approved", "awaiting_fact_check", "accepted", "resolved", "manager_review"].includes(status);
}

function managerReviewState(article, workflow, review, risk) {
  const classification = lower(first(
    review?.classification,
    review?.editorial_classification,
    article?.editorial_classification,
    risk?.classification,
    risk?.category
  ));
  const queueStatus = lower(review?.status);
  const explicitRequired = first(
    review?.requiresManagerApproval,
    workflow?.requires_manager_approval,
    workflow?.requiresManagerApproval
  ) === true;
  const required = explicitRequired ||
    classification === "manager_review" ||
    ["manager_review", "waiting_manager", "pending_manager", "awaiting_manager"].includes(queueStatus) ||
    risk?.requiresManagerApproval === true;

  const formerBanned = risk?.formerBanned === true || risk?.requiresEditorOrAdminApproval === true;
  const approved = formerBanned
    ? Boolean(review?.chief_decision_by || review?.site_manager_decision_by)
    : isApprovedReview(review) ||
      Boolean(article?.manager_approved_by || article?.managerApprovedBy) ||
      Boolean(workflow?.manager_approved_by || workflow?.managerApprovedBy);

  return { required: required && !approved, approved, classification, queueStatus };
}

function imageState(article, workflow) {
  const url = first(article?.image_url, article?.imageUrl);
  const source = first(article?.image_source_url, article?.imageSourceUrl);
  const license = first(article?.image_license, article?.imageLicense);
  const imageStatus = lower(first(
    article?.image_status,
    article?.imageStatus,
    workflow?.image_status,
    workflow?.imageStatus
  ));
  const explicitFailure = ["failed", "missing", "blocked", "rejected", "unavailable"].includes(imageStatus) ||
    lower(workflow?.status) === "image_blocked" || workflow?.images_missing === true || workflow?.imagesMissing === true;
  const attached = hasText(url) && !/(?:^|\/)og-image\.jpg(?:\?|$)/.test(String(url || "")) &&
    !/تصویر عمومی|نیازمند عکس/.test(String(license || ""));
  return { attached, explicitFailure, imageStatus };
}

function explicitBlockers(input, article, workflow, review, risk) {
  const blockers = [];
  const add = (code, message) => {
    if (!blockers.some((item) => item.code === code)) blockers.push(blocker(code, message));
  };

  const workflowStatus = lower(workflow?.status);
  const reviewStatus = lower(review?.status);
  const classification = lower(first(
    risk?.classification,
    risk?.category,
    article?.editorial_classification,
    review?.classification
  ));

  if (classification === "blocked" || risk?.blocked === true) {
    add("EDITORIAL_POLICY_BLOCKED", clean(first(risk?.reason, review?.reason, article?.editorial_reason)) ||
      "این موضوع طبق خط‌مشی تحریریه از انتشار منع شده است.");
  }
  if (workflowStatus === "blocked" || workflowStatus === "failed") {
    add("WORKFLOW_BLOCKED", clean(first(workflow?.stop_reason, workflow?.last_publish_error, workflow?.reason)) ||
      "گردش کار متوقف شده است؛ علت باید در جزئیات گردش بررسی شود.");
  }
  if (reviewStatus === "blocked" || reviewStatus === "rejected" || lower(review?.classification) === "blocked") {
    add("EDITORIAL_REVIEW_BLOCKED", clean(review?.reason) || "پرونده در صف بازبینی تحریریه مسدود یا رد شده است.");
  }

  for (const item of list(input?.hardBlockers)) {
    if (typeof item === "string" && item.trim()) add("PUBLICATION_CHECK_FAILED", item.trim());
    else if (own(item)) {
      const code = clean(item.code) || "PUBLICATION_CHECK_FAILED";
      const message = clean(first(item.message, item.reason, item.description)) || "یکی از کنترل‌های انتشار تأیید نشده است.";
      add(code, message);
    }
  }
  return blockers;
}

/**
 * ارزیابی وضعیت واقعی پرونده بدون تغییر داده‌ها.
 *
 * شکل پیشنهادی ورودی:
 * {
 *   article: { ...ردیف articles },
 *   subject: { ...ردیف story_ideas یا radar_items },
 *   workflow: { ...ردیف publication_workflows },
 *   managerReview: { ...ردیف editorial_review_queue },
 *   risk: { classification, reason },
 *   publicationReadiness: { ok, reason, blockers }
 * }
 *
 * publicationReadiness.ok باید نتیجه بررسی کامل انتشار باشد؛ صرفاً status='approved'
 * برای آماده‌بودن انتشار کافی نیست.
 */
export function evaluateArticleWorkflowState(input = {}) {
  const data = own(input) ? input : {};
  const article = own(data.article) ? data.article : {};
  const subject = own(data.subject) ? data.subject : {};
  const workflow = own(data.workflow) ? data.workflow : {};
  const review = own(first(data.managerReview, data.editorialReview, data.reviewQueue)) ?
    first(data.managerReview, data.editorialReview, data.reviewQueue) : {};
  const risk = own(data.risk) ? data.risk : {};

  const articleStatus = mapLegacyArticleStatus(article.status);
  const workflowStatus = lower(workflow.status);
  const subjectStatus = lower(first(subject.status, subject.review_status, subject.reviewStatus));
  const published = articleStatus === "published" || Boolean(article.published_at || article.publishedAt);

  const image = imageState(article, workflow);
  const allowMissingImage = data.allowMissingImage === true;
  const manualEditorialApproval = data.manualEditorialApproval === true;
  const hasDraft = hasText(article.title) || hasText(article.lead) || hasText(article.body);
  const selected = Boolean(
    article.id || article.story_idea_id || article.storyIdeaId ||
    article.radar_item_id || article.radarItemId ||
    subject.id || ["promoted", "selected", "approved", "in_progress"].includes(subjectStatus) ||
    workflow.radar_item_id || workflow.radarItemId || workflow.story_idea_id || workflow.storyIdeaId
  );

  const manager = managerReviewState(article, workflow, review, risk);
  const blockers = explicitBlockers(data, article, workflow, review, risk);

  if (published) {
    return {
      status: ARTICLE_WORKFLOW_STATUS.PUBLISHED,
      stage: ARTICLE_WORKFLOW_STAGES.PUBLISH,
      canPublish: false,
      requiresManagerApproval: false,
      blockers: []
    };
  }

  if (blockers.length) {
    return {
      status: ARTICLE_WORKFLOW_STATUS.BLOCKED,
      stage: stageFor(ARTICLE_WORKFLOW_STATUS.BLOCKED),
      canPublish: false,
      requiresManagerApproval: manager.required,
      blockers
    };
  }

  if ((image.explicitFailure && !(allowMissingImage && !image.attached)) ||
      (hasText(article.body) && !image.attached && !allowMissingImage)) {
    const message = clean(first(
      workflow.image_error,
      workflow.imageError,
      workflow.stop_reason,
      article.image_error,
      article.imageError
    )) || (image.explicitFailure
      ? "پیوست تصویر ناموفق یا نامعتبر است؛ تصویر جایگزین تصادفی مجاز نیست."
      : "متن خبر موجود است، اما تصویر مرتبط همراه با نشانی منبع و مجوز معتبر پیوست نشده است.");
    return {
      status: ARTICLE_WORKFLOW_STATUS.IMAGE_BLOCKED,
      stage: ARTICLE_WORKFLOW_STAGES.GENERATE_TEXT_AND_IMAGE,
      canPublish: false,
      requiresManagerApproval: manager.required,
      blockers: [blocker("IMAGE_NOT_VALID", message)]
    };
  }

  if (manager.required) {
    return {
      status: ARTICLE_WORKFLOW_STATUS.WAITING_MANAGER,
      stage: ARTICLE_WORKFLOW_STAGES.EDIT_ARTICLE,
      canPublish: false,
      requiresManagerApproval: true,
      blockers: [blocker(
        "MANAGER_APPROVAL_REQUIRED",
        clean(first(review.reason, risk.reason)) || "انتشار این پرونده منوط به تصمیم مدیر یا سردبیر است."
      )]
    };
  }

  const readiness = own(data.publicationReadiness) ? data.publicationReadiness :
    own(data.publication_readiness) ? data.publication_readiness : null;
  const readinessOK = readiness?.ok === true || readiness?.ready === true;
  const readinessReason = clean(first(readiness?.reason, readiness?.message));

  const manualPublishStatus = ["draft", "fact_check", "editing", "seo_review", "approved"].includes(lower(article.status));
  if (readinessOK && (["editing", "approved"].includes(articleStatus) ||
      (manualEditorialApproval && manualPublishStatus))) {
    return {
      status: ARTICLE_WORKFLOW_STATUS.READY_TO_PUBLISH,
      stage: ARTICLE_WORKFLOW_STAGES.PUBLISH,
      canPublish: true,
      requiresManagerApproval: false,
      blockers: []
    };
  }

  if (articleStatus === "editing" && image.attached) {
    return {
      status: ARTICLE_WORKFLOW_STATUS.EDITING,
      stage: ARTICLE_WORKFLOW_STAGES.EDIT_ARTICLE,
      canPublish: false,
      requiresManagerApproval: false,
      blockers: readiness && !readinessOK
        ? [blocker("PUBLICATION_PREFLIGHT_FAILED", readinessReason || "یک یا چند شرط انتشار هنوز احراز نشده است.")]
        : []
    };
  }

  const workflowRunning = ["queued", "in_progress", "processing", "running", "drafting"].includes(workflowStatus);
  if (!hasDraft || workflowRunning) {
    if (!selected) {
      return {
        status: ARTICLE_WORKFLOW_STATUS.SELECTED,
        stage: ARTICLE_WORKFLOW_STAGES.SELECT_SUBJECT,
        canPublish: false,
        requiresManagerApproval: false,
        blockers: [blocker("SUBJECT_NOT_SELECTED", "هنوز سوژه‌ای برای تشکیل پرونده انتخاب نشده است.")]
      };
    }
    return {
      status: ARTICLE_WORKFLOW_STATUS.DRAFTING,
      stage: ARTICLE_WORKFLOW_STAGES.GENERATE_TEXT_AND_IMAGE,
      canPublish: false,
      requiresManagerApproval: false,
      blockers: workflowStatus === "failed"
        ? [blocker("DRAFT_GENERATION_FAILED", clean(first(workflow.stop_reason, workflow.reason)) || "تولید پیش‌نویس با خطا متوقف شده است.")]
        : []
    };
  }

  const editingBlockers = [];
  if (!hasText(article.title)) editingBlockers.push(blocker("TITLE_MISSING", "عنوان خبر تکمیل نشده است."));
  if (!hasText(article.lead)) editingBlockers.push(blocker("LEAD_MISSING", "لید خبر تکمیل نشده است."));
  if (!hasText(article.body)) editingBlockers.push(blocker("BODY_MISSING", "متن خبر تکمیل نشده است."));
  if (!image.attached) editingBlockers.push(blocker("IMAGE_NOT_VALID", "تصویر مرتبط با منشأ و مجوز معتبر پیوست نشده است."));
  if (!readiness) editingBlockers.push(blocker("PUBLICATION_PREFLIGHT_NOT_RUN", "کنترل نهایی آمادگی انتشار هنوز اجرا نشده است."));
  else if (!readinessOK) {
    editingBlockers.push(blocker("PUBLICATION_PREFLIGHT_FAILED", readinessReason || "یک یا چند شرط انتشار هنوز احراز نشده است."));
    for (const item of list(readiness.blockers || data.blockers)) {
      if (typeof item === "string" && item.trim()) editingBlockers.push(blocker("PUBLICATION_CHECK_FAILED", item.trim()));
      else if (own(item)) editingBlockers.push(blocker(
        clean(item.code) || "PUBLICATION_CHECK_FAILED",
        clean(first(item.message, item.reason, item.description)) || "یکی از کنترل‌های انتشار تأیید نشده است."
      ));
    }
  }

  return {
    status: ARTICLE_WORKFLOW_STATUS.EDITING,
    stage: ARTICLE_WORKFLOW_STAGES.EDIT_ARTICLE,
    canPublish: false,
    requiresManagerApproval: false,
    blockers: editingBlockers
  };
}

/** بررسی کمکی برای مصرف‌کنندگان آینده؛ از وضعیت‌های خارج از قرارداد جلوگیری می‌کند. */
export function isArticleWorkflowStatus(value) {
  return ARTICLE_WORKFLOW_STATUSES.includes(value);
}

export function evaluateAutomaticPublication(input = {}) {
  const state = evaluateArticleWorkflowState(input);
  // دسته پیش‌تر ممنوعه هرگز خودکار منتشر نمی‌شود؛ حتی با تأیید ثبت‌شده
  // سردبیر یا مدیر سامانه و حتی با مجوز انتشار خودکار گردش.
  if (input?.risk?.formerBanned === true || input?.risk?.requiresEditorOrAdminApproval === true) {
    return { ...state, status: ARTICLE_WORKFLOW_STATUS.WAITING_MANAGER, canPublish: false, authorized: false, shouldPublish: false,
      authorizationReason: "انتشار خودکار خبر دسته پیش‌تر ممنوعه هرگز مجاز نیست؛ انتشار فقط با دستور انسانی پس از تأیید ثبت‌شده سردبیر یا مدیر سامانه انجام می‌شود." };
  }
  if (state.status !== ARTICLE_WORKFLOW_STATUS.READY_TO_PUBLISH) return { ...state, authorized: false, shouldPublish: false, authorizationReason: null };
  const authorization = own(input.authorization) ? input.authorization : {};
  const mode = lower(authorization.mode);
  if (authorization.approved !== true || !["automatic","scheduled","smart","telegram"].includes(mode)) return { ...state, authorized: false, shouldPublish: false, authorizationReason: "مجوز صریح انتشار خودکار برای این پرونده ثبت نشده است." };
  if (mode === "scheduled") {
    const scheduledAt = Date.parse(clean(authorization.scheduledAt));
    const now = Date.parse(clean(input.now)) || Date.now();
    if (!Number.isFinite(scheduledAt)) return { ...state, authorized: false, shouldPublish: false, authorizationReason: "زمان هدف انتشار زمان‌بندی‌شده معتبر نیست." };
    if (scheduledAt > now) return { ...state, authorized: false, shouldPublish: false, authorizationReason: "زمان هدف انتشار هنوز فرا نرسیده است." };
  }
  return { ...state, authorized: true, shouldPublish: true, authorizationReason: null };
}
