// Shared classifier and evaluator for explicit per-section action permissions.
export async function panelActionForRequest(req, path, section = null) {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD") return "view";
  if (method === "DELETE" || /\\/delete(?:\\/|$)/i.test(path)) return "delete";
  if (/\\/(?:approve|approval|decision|reject|publish)(?:\\/|$)/i.test(path) || /\\/editorial-approval(?:\\/|$)/i.test(path) || path.startsWith("/api/final-approval")) return "approve";
  if (["organization","desks"].includes(section) && method !== "GET" && method !== "HEAD") return "manage";
  if (method === "PATCH" || method === "PUT") {
    try {
      const body = await req.clone().json();
      if (body && body.explicit_publish === true) return "publish";
      if (body && ["published","publish"].includes(String(body.status || "").toLowerCase())) return "publish";
      if (body && ["approved","approve"].includes(String(body.status || "").toLowerCase())) return "approve";
    } catch {}
    return "edit";
  }
  if (method === "POST") {
    if (/\\/(?:publish|send)(?:\\/|$)/i.test(path) || path.startsWith("/api/telegram")) return "publish";
    return "create";
  }
  return "view";
}
export function panelPermissionGranted(actor, section, action) {
  const saved = actor.panelAccessPermissions && actor.panelAccessPermissions[section] || {};
  if (Object.prototype.hasOwnProperty.call(saved, action)) return saved[action] === true;
  const level = actor.panelAccessLevels && actor.panelAccessLevels[section];
  if (level === "manager") return true;
  return ["view","create","edit"].includes(action);
}
