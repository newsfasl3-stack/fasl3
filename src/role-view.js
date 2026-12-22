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
    departmentDeskIds: keep.map((i) => deskIds[i]).filter(Boolean),
    departmentDeskCodes: keep.map((i) => deskCodes[i]).filter(Boolean)
  };
}
