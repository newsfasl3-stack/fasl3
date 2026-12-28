// نمای نقش (دستور شهرام، ۲۳ آذر ۱۴۰۵): کاربری که نقش‌های مختلف دارد
// می‌تواند پنل را بر اساس هر نقش ببیند؛ «مشاهده به‌عنوان» در سربرگ پنل.
// نقش فعال با سربرگ x-active-role می‌آید و در هر درخواست سمت سرور با
// نقش‌های واقعی کاربر سنجیده می‌شود: نمای نقش فقط دسترسی را محدود
// می‌کند و هرگز نقش یا مجوزی بیش از نقش‌های واقعی نمی‌سازد. نقش
// درخواستیِ ناموجود یعنی رد درخواست (null)، نه ارتقای دسترسی.

export const DEPT_ROLE_DESK = {
  dept_citizenship_editor: "rights",
  dept_society_editor: "society",
  dept_education_editor: "education-public",
  dept_business_editor: "economy",
  dept_multimedia_editor: "multimedia",
  dept_international_editor: "world",
  dept_other_editor: "other"
};

export function requestedActiveRole(req) {
  const value = String(req.headers.get("x-active-role") || "").trim().slice(0, 80);
  return value && value !== "all" ? value : null;
}

// actor: { roles, departmentDeskIds, departmentDeskCodes, ... }
// خروجی: همان actor با allRoles و activeRole؛ اگر نقش فعال انتخاب شده
// باشد roles فقط همان نقش و دپارتمان‌ها فقط دپارتمان همان نقش‌اند تا
// منو، صف، شمارنده و مجوزها دقیقاً همان چیزی باشند که آن نقش می‌بیند.
export function applyRoleView(actor, requested) {
  if (!actor) return actor;
  const allRoles = [...(actor.roles || [])];
  if (!requested) {
    if (allRoles.length === 0) return { ...actor, allRoles, activeRole: null, roleSelectionRequired: false };
    if (allRoles.length === 1) return applyRoleView(actor, allRoles[0]);
    return { ...actor, allRoles, activeRole: null, roleSelectionRequired: allRoles.length > 1,
      roles: [], panelAccess: [], panelAccessLevels: {}, panelAccessPermissions: {},
      departmentDeskIds: [], departmentDeskCodes: [] };
  }
  if (!allRoles.includes(requested)) return null;
  const deskCode = DEPT_ROLE_DESK[requested] || null;
  const deskIds = actor.departmentDeskIds || [];
  const deskCodes = actor.departmentDeskCodes || [];
  const keep = deskCode ? deskCodes.map((code, i) => (code === deskCode ? i : -1)).filter((i) => i >= 0) : [];
  // دسترسی اعطایی شخصی (panelAccess) در نمای یک نقش از کاربر چندنقشه
  // پنهان می‌شود تا هر نقش فقط سربرگ‌های خودش را ببیند؛ کاربر تک‌نقشه
  // دسترسی اعطایی خودش را نگه می‌دارد و مدیر ارشد همه را می‌بیند.
  const keepGrants = requested === "admin" || allRoles.length === 1;
  return {
    ...actor,
    allRoles,
    activeRole: requested,
    roleSelectionRequired: false,
    roles: [requested],
    panelAccess: keepGrants ? (actor.panelAccess || []) : [],
    panelAccessLevels: keepGrants ? (actor.panelAccessLevels || {}) : {},
    panelAccessPermissions: keepGrants ? (actor.panelAccessPermissions || {}) : {},
    // نقش دبیر دپارتمان خودش دامنه است؛ نبود ردیف عضویت سازمانی نباید
    // دامنه را خالی و در نتیجه فهرست‌ها را سراسری کند.
    departmentDeskIds: deskCode ? [...new Set([...keep.map((i) => deskIds[i]).filter(Boolean), "desk-" + deskCode])] : [],
    departmentDeskCodes: deskCode ? [deskCode] : []
  };
}

// ── تعریف واحد نقش‌های تحریریه (ممیزی ۱ دی ۱۴۰۵) ─────────────────────
// منوی تحریریه برای ۲۴ نقش ساخته می‌شود: ۵ مدیر تحریریه، ۷ دبیر
// دپارتمان، ۱۱ همکار تحریریه و بازرس. زنجیره تولید ۲۳ نقش نخست نباید
// از وسط بریده باشد؛ بازرس فقط مشاهده پنل تحریریه و خبر خودش را دارد و
// انتخاب سوژه/گردش تولید ندارد. نقش‌های مالی/فنی/کارمند تحریریه نیستند.
// همه predicateها فقط نقش فعال (roles) را می‌سنجند، نه allRoles: ورود با
// نقش فعال است و هر نقش فقط بخش خودش را می‌بیند.
export const EDITORIAL_MANAGER_ROLES = Object.freeze([
  "admin", "development_manager", "media_manager", "chief_editor", "managing_director"
]);
export const DEPARTMENT_EDITOR_ROLES = Object.freeze(Object.keys(DEPT_ROLE_DESK));
export const EDITORIAL_CONTRIBUTOR_ROLES = Object.freeze([
  "desk_editor", "reporter", "provincial_reporter", "provincial_coordinator",
  "volunteer_writer", "scientific_collaborator", "researcher",
  "research_evaluation_manager", "fact_checker", "seo_editor", "multimedia_producer"
]);
export const INSPECTOR_ROLE = "auditor";
export const EDITORIAL_PRODUCTION_ROLES = Object.freeze([
  ...EDITORIAL_MANAGER_ROLES, ...DEPARTMENT_EDITOR_ROLES, ...EDITORIAL_CONTRIBUTOR_ROLES
]);
export const EDITORIAL_MENU_ROLES = Object.freeze([...EDITORIAL_PRODUCTION_ROLES, INSPECTOR_ROLE]);
export const NON_EDITORIAL_ROLES = Object.freeze([
  "finance_manager", "finance_officer", "finance_support_manager", "technical_support", "employee"
]);
export const SENIOR_MANAGER_ROLES = Object.freeze(["admin", "development_manager", "media_manager"]);
// دستور شهرام (۳ دی ۱۴۰۵): مدیر ارشد همان مدیر سایت است؛ نقش جدا
// site_manager وجود ندارد و هر بررسی مدیر سایت با همین دو نقش فعال است.
export const SITE_MANAGER_ROLES = SENIOR_MANAGER_ROLES;

// نگاشت کد میز دپارتمان به کد دسته‌بندی هوش مصنوعی رادار و برعکس؛
// «سایر» (dept_other_editor) هم جزو آن است.
export const DESK_AI_CODE = Object.freeze({
  rights: "citizenship", society: "society", "education-public": "education",
  economy: "business", multimedia: "multimedia", world: "international", other: "other"
});
export const AI_DESK_CODE = Object.freeze(
  Object.fromEntries(Object.entries(DESK_AI_CODE).map(([desk, ai]) => [ai, desk]))
);

export function activeRolesOf(actorOrRoles) {
  if (Array.isArray(actorOrRoles)) return actorOrRoles;
  return Array.isArray(actorOrRoles?.roles) ? actorOrRoles.roles : [];
}
export function hasAnyRole(actorOrRoles, roles) {
  const active = activeRolesOf(actorOrRoles);
  return roles.some((role) => active.includes(role));
}
export const isEditorialManager = (actor) => hasAnyRole(actor, EDITORIAL_MANAGER_ROLES);
export const isDepartmentEditor = (actor) => hasAnyRole(actor, DEPARTMENT_EDITOR_ROLES);
export const isEditorialContributor = (actor) => hasAnyRole(actor, EDITORIAL_CONTRIBUTOR_ROLES);
export const isInspector = (actor) => hasAnyRole(actor, [INSPECTOR_ROLE]);
export const isSeniorManagerRole = (actor) => hasAnyRole(actor, SENIOR_MANAGER_ROLES);
export const isSiteManagerRole = isSeniorManagerRole;
// خواندن پنل تحریریه: هر ۲۴ نقش منو؛ مالی/فنی/کارمند بیرون‌اند.
export const canReadEditorial = (actor) => hasAnyRole(actor, EDITORIAL_MENU_ROLES);
// گردش‌های تولید و انتشار: ۲۳ نقش تولیدی؛ بازرس و غیرتحریریه رد.
export const canUseWorkflows = (actor) => hasAnyRole(actor, EDITORIAL_PRODUCTION_ROLES);

// دامنه دپارتمان دبیر: شناسه میز، کد میز یا کد هوش مصنوعی همان دپارتمان.
export function departmentScopeMatches(actor, scope = {}) {
  if (!actor || !scope) return false;
  const deskIds = actor.departmentDeskIds || [];
  const deskCodes = actor.departmentDeskCodes || [];
  const roleDeskCodes = activeRolesOf(actor).map((role) => DEPT_ROLE_DESK[role]).filter(Boolean);
  const deskCode = scope.deskCode || (scope.aiDeskCode ? AI_DESK_CODE[scope.aiDeskCode] : null);
  if (scope.deskId && deskIds.includes(scope.deskId)) return true;
  if (deskCode && (deskCodes.includes(deskCode) || roleDeskCodes.includes(deskCode))) return true;
  if (scope.aiDeskCode && roleDeskCodes.some((code) => DESK_AI_CODE[code] === scope.aiDeskCode)) return true;
  return false;
}

// انتخاب سوژه: مدیر و همکار تحریریه آزاد، دبیر فقط در دامنه دپارتمان
// خودش (اگر دامنه داده شده باشد)، بازرس و غیرتحریریه هرگز.
export function canSelectSubject(actor, scope = null) {
  if (!canUseWorkflows(actor)) return false;
  if (isDepartmentEditor(actor) && !isEditorialManager(actor) && scope) {
    return departmentScopeMatches(actor, scope);
  }
  return true;
}
// تدوین/اجرای گردش: همان قاعده انتخاب؛ همکار روی پرونده خودش و دبیر در
// دامنه دپارتمانش. scope می‌تواند authorId/ownerId هم داشته باشد.
export function canRunDrafts(actor, scope = null) {
  if (!canUseWorkflows(actor)) return false;
  if (!scope) return true;
  if (isEditorialManager(actor)) return true;
  if (scope.authorId && actor?.id && scope.authorId === actor.id) return true;
  if (scope.ownerId && actor?.id && scope.ownerId === actor.id) return true;
  if (isDepartmentEditor(actor)) return departmentScopeMatches(actor, scope);
  // همکار تحریریه بدون مالکیت مشخص پرونده، فقط وقتی دامنه‌ای داده نشده
  // یا پرونده از آنِ خودش است تدوین می‌کند؛ پرونده دیگران برای او بسته است.
  return !(scope.authorId || scope.ownerId || scope.deskId || scope.deskCode || scope.aiDeskCode);
}
// مدیریت سراسری تدوین/رادار: مدیران تحریریه و دبیر میز (desk_editor).
export const canManageDrafts = (actor) =>
  isEditorialManager(actor) || hasAnyRole(actor, ["desk_editor"]);
export const canManageRadar = (actor) => isEditorialManager(actor);

// مسیرهای شخصی مالی: مطالب و هزینه خود شخص. بازرس (و هر عضو) به این‌ها
// دسترسی دارد؛ بقیه مالی برای بازرس بسته می‌ماند و مجوزهای خود مالی
// (finance.js) همچنان روی همین مسیرها اعمال می‌شوند.
export function isPersonalFinancePath(path, method = "GET") {
  const p = String(path || "");
  if (p === "/api/finance/me" && method === "GET") return true;
  if (p.startsWith("/api/finance/my/")) return true;
  if (p === "/api/finance/documents" && ["GET", "POST"].includes(method)) return true;
  if (/^\/api\/finance\/documents\/[^/]+\/download$/.test(p) && method === "GET") return true;
  if (p === "/api/finance/contributor-profile" && method === "GET") return true;
  if (/^\/api\/finance\/payslips\/[^/]+\/print$/.test(p) && method === "GET") return true;
  return false;
}
export const canAccessPersonalFinance = (actor, path, method = "GET") =>
  Boolean(actor?.id) && isPersonalFinancePath(path, method);

// ── گیرندگان ارجاع/مأموریت (دستور شهرام، ۶ دی ۱۴۰۵) ────────────────
// دبیر دپارتمان فقط به خبرنگاران (حرفه‌ای و افتخاری) و رابطین استانی
// سفارش کار می‌دهد؛ نام خودش و نام دبیران و مدیران در فهرست گیرندگان
// او نمی‌آید. سردبیر و مدیران تحریریه و دبیر میز طبق مجوز موجود به
// دبیر دپارتمان، رابط استانی و خبرنگار ارجاع می‌دهند. هیچ‌کس به خودش
// سفارش کار نمی‌دهد.
export const REPORTER_RECIPIENT_ROLES = Object.freeze([
  "reporter", "provincial_reporter", "provincial_coordinator", "volunteer_writer"
]);
export const GLOBAL_RECIPIENT_ROLES = Object.freeze([
  ...REPORTER_RECIPIENT_ROLES, "scientific_collaborator", "desk_editor",
  ...DEPARTMENT_EDITOR_ROLES
]);
// دارنده هر یک از این نقش‌ها برای دبیر دپارتمان گیرنده نیست، حتی اگر
// هم‌زمان نقش خبرنگار هم داشته باشد.
export const DEPARTMENT_EXCLUDED_HOLDER_ROLES = Object.freeze([
  ...EDITORIAL_MANAGER_ROLES, "desk_editor", ...DEPARTMENT_EDITOR_ROLES
]);

// دامنه ارجاع نقش فعال: "global" مدیران تحریریه و دبیر میز،
// "department" دبیر دپارتمان، وگرنه null (بدون مجوز ارجاع).
export function assignmentScopeOf(actor) {
  if (isEditorialManager(actor) || hasAnyRole(actor, ["desk_editor"])) return "global";
  if (isDepartmentEditor(actor) || (actor?.departmentDeskIds || []).length) return "department";
  return null;
}

export function assignmentRecipientRoles(actor) {
  const scope = assignmentScopeOf(actor);
  if (scope === "global") return [...GLOBAL_RECIPIENT_ROLES];
  if (scope === "department") return [...REPORTER_RECIPIENT_ROLES];
  return [];
}

// آیا کاربر گیرنده برای این ارجاع‌دهنده مجاز است؟ خودش هرگز؛ برای
// دبیر دپارتمان فقط خبرنگار/رابط استانیِ بدون نقش دبیر یا مدیر.
export function isAssignmentRecipient(actor, recipient) {
  if (!actor?.id || !recipient?.id || recipient.id === actor.id) return false;
  const scope = assignmentScopeOf(actor);
  if (!scope) return false;
  const roles = Array.isArray(recipient.roles) ? recipient.roles : [];
  if (scope === "department") {
    if (roles.some((role) => DEPARTMENT_EXCLUDED_HOLDER_ROLES.includes(role))) return false;
    return roles.some((role) => REPORTER_RECIPIENT_ROLES.includes(role));
  }
  // مدیران تحریریه و دبیر میز طبق مجوز موجود به هر کاربر فعال پنل
  // ارجاع می‌دهند؛ فهرست نمایشی آنان همان نقش‌های گیرنده است.
  return true;
}
