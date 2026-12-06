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
async function passwordHash(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" }, key, 256);
  return "pbkdf2$120000$" + b64(salt) + "$" + b64(new Uint8Array(bits));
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
  return { ...user, roles: (rs.results || []).map(x => x.code) };
}
const hasRole = (a, roles) => a && a.roles.some(r => roles.includes(r));
async function issue(a, env) {
  const t = Math.floor(Date.now() / 1000);
  return tokenFor({ sub: a.id, iat: t, exp: t + 28800 }, env.AUTH_SECRET);
}
function cors(req) {
  return {
    "access-control-allow-origin": req.headers.get("Origin") || "*",
    "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
    "access-control-allow-headers": "Authorization,Content-Type,X-Bootstrap-Token",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}
async function api(req, env) {
  if (!env.DB) return json({ error: "اتصال پایگاه داده تنظیم نشده است." }, 503);
  const url = new URL(req.url), path = url.pathname, method = req.method;

  if (path === "/api" && method === "GET") return json({
    service: "سامانه جامع هوشمند رسانه‌ای فصل سوم", status: "api-ready",
    endpoints: ["/api/health/db", "/api/auth/bootstrap", "/api/auth/login", "/api/auth/me", "/api/users", "/api/roles", "/api/desks", "/api/story-ideas"]
  });
  if (path === "/api/health/db" && method === "GET") {
    const counts = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM users) users, (SELECT COUNT(*) FROM roles) roles, (SELECT COUNT(*) FROM desks) desks, (SELECT COUNT(*) FROM story_ideas) story_ideas").first();
    return json({ ok: true, database: "connected", counts });
  }

  if (path === "/api/auth/bootstrap" && method === "POST") {
    if (!env.BOOTSTRAP_TOKEN || env.BOOTSTRAP_TOKEN.length < 24) return json({ error: "توکن راه‌اندازی مدیر در تنظیمات Worker تعریف نشده است." }, 503);
    if ((req.headers.get("X-Bootstrap-Token") || "") !== env.BOOTSTRAP_TOKEN) return json({ error: "توکن راه‌اندازی معتبر نیست." }, 401);
    const count = await env.DB.prepare("SELECT COUNT(*) count FROM user_roles WHERE role_id = 'role-admin'").first();
    if (Number(count.count) > 0) return json({ error: "مدیر اولیه قبلاً ایجاد شده است." }, 409);
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return json({ error: "کلید احراز هویت باید حداقل ۳۲ نویسه باشد." }, 503);
    const b = await bodyOf(req), name = text(b.display_name, 120), email = text(b.email, 254).toLowerCase(), password = typeof b.password === "string" ? b.password : "";
    if (!name || !emailOK(email) || password.length < 12) return json({ error: "نام، ایمیل معتبر و گذرواژه حداقل ۱۲ نویسه‌ای لازم است." }, 400);
    const userId = uid();
    await env.DB.prepare("INSERT INTO users (id,display_name,email,password_hash,status) VALUES (?,?,?,?,'active')").bind(userId, name, email, await passwordHash(password)).run();
    await env.DB.prepare("INSERT INTO user_roles (user_id,role_id) VALUES (?,'role-admin')").bind(userId).run();
    await audit(env.DB, userId, "bootstrap_admin_created", "user", userId);
    const a = { id: userId, display_name: name, email, roles: ["admin"] };
    return json({ ok: true, user: a, token: await issue(a, env) }, 201);
  }
  if (path === "/api/auth/login" && method === "POST") {
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return json({ error: "کلید احراز هویت تنظیم نشده است." }, 503);
    const b = await bodyOf(req), email = text(b.email, 254).toLowerCase(), password = typeof b.password === "string" ? b.password : "";
    const u = await env.DB.prepare("SELECT id,display_name,email,password_hash,status FROM users WHERE email = ?").bind(email).first();
    if (!u || u.status !== "active" || !(await passwordMatches(password, u.password_hash))) return json({ error: "ایمیل یا گذرواژه نادرست است." }, 401);
    const rs = await env.DB.prepare("SELECT r.code FROM roles r JOIN user_roles ur ON ur.role_id=r.id WHERE ur.user_id=?").bind(u.id).all();
    const a = { id: u.id, display_name: u.display_name, email: u.email, roles: (rs.results || []).map(x => x.code) };
    return json({ ok: true, user: a, token: await issue(a, env) });
  }

  const actor = await actorOf(req, env);
  if (!actor) return json({ error: "برای دسترسی به این بخش باید وارد شوید." }, 401);
  if (path === "/api/auth/me" && method === "GET") return json({ user: actor });

  if (path === "/api/roles" && method === "GET") {
    if (!hasRole(actor, ["admin", "media_manager"])) return json({ error: "اجازه دسترسی ندارید." }, 403);
    const rows = await env.DB.prepare("SELECT id,code,title FROM roles ORDER BY title").all();
    return json({ roles: rows.results || [] });
  }
  if (path === "/api/users" && method === "GET") {
    if (!hasRole(actor, ["admin", "media_manager"])) return json({ error: "اجازه دسترسی ندارید." }, 403);
    const us = await env.DB.prepare("SELECT id,display_name,email,status,created_at FROM users ORDER BY created_at DESC LIMIT 200").all();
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
    const rows = await env.DB.prepare("SELECT id,code,title,description,is_active,created_at FROM desks ORDER BY title").all();
    return json({ desks: rows.results || [] });
  }
  if (path === "/api/desks" && method === "POST") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor"])) return json({ error: "اجازه ایجاد میز خبری ندارید." }, 403);
    const b = await bodyOf(req), code = text(b.code, 40).toLowerCase().replace(/[^a-z0-9_-]/g, ""), title = text(b.title, 120), desc = text(b.description, 500);
    if (!code || !title) return json({ error: "کد و عنوان میز خبری الزامی است." }, 400);
    const deskId = uid();
    await env.DB.prepare("INSERT INTO desks (id,code,title,description) VALUES (?,?,?,?)").bind(deskId, code, title, desc || null).run();
    await audit(env.DB, actor.id, "desk_created", "desk", deskId, { code, title });
    return json({ ok: true, desk: { id: deskId, code, title, description: desc, is_active: 1 } }, 201);
  }
  const dm = path.match(/^\/api\/desks\/([^/]+)$/);
  if (dm && method === "PATCH") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor"])) return json({ error: "اجازه ویرایش میز خبری ندارید." }, 403);
    const deskId = decodeURIComponent(dm[1]);
    const old = await env.DB.prepare("SELECT id,title,description,is_active FROM desks WHERE id=?").bind(deskId).first();
    if (!old) return json({ error: "میز خبری پیدا نشد." }, 404);
    const b = await bodyOf(req), title = b.title === undefined ? old.title : text(b.title, 120);
    const desc = b.description === undefined ? old.description : text(b.description, 500);
    const active = b.is_active === undefined ? old.is_active : ([true,1].includes(b.is_active) ? 1 : ([false,0].includes(b.is_active) ? 0 : -1));
    if (!title || active < 0) return json({ error: "عنوان یا وضعیت میز معتبر نیست." }, 400);
    await env.DB.prepare("UPDATE desks SET title=?,description=?,is_active=? WHERE id=?").bind(title, desc || null, active, deskId).run();
    await audit(env.DB, actor.id, "desk_updated", "desk", deskId, { title, is_active: active });
    return json({ ok: true });
  }

  if (path === "/api/story-ideas" && method === "GET") {
    const limit = Math.min(Math.max(Number(url.searchParams.get("limit") || 50), 1), 100);
    const status = text(url.searchParams.get("status"), 30), desk = text(url.searchParams.get("desk_id"), 80);
    let sql = "SELECT s.id,s.title,s.summary,s.desk_id,d.title desk_title,s.status,s.priority,s.source_url,s.created_by,s.assigned_editor_id,s.created_at,s.updated_at FROM story_ideas s LEFT JOIN desks d ON d.id=s.desk_id";
    const where = [], values = [];
    if (status) { where.push("s.status=?"); values.push(status); }
    if (desk) { where.push("s.desk_id=?"); values.push(desk); }
    if (where.length) sql += " WHERE " + where.join(" AND ");
    sql += " ORDER BY s.created_at DESC LIMIT ?"; values.push(limit);
    const rows = await env.DB.prepare(sql).bind(...values).all();
    return json({ story_ideas: rows.results || [] });
  }
  if (path === "/api/story-ideas" && method === "POST") {
    const b = await bodyOf(req), title = text(b.title, 240), summary = text(b.summary, 3000), deskId = text(b.desk_id, 80);
    const priority = Number(b.priority ?? 3), sourceUrl = text(b.source_url, 1000);
    if (!title || !Number.isInteger(priority) || priority < 1 || priority > 5) return json({ error: "عنوان و اولویت معتبر الزامی است." }, 400);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=? AND is_active=1").bind(deskId).first())) return json({ error: "میز خبری فعال پیدا نشد." }, 400);
    const storyId = uid();
    await env.DB.prepare("INSERT INTO story_ideas (id,title,summary,desk_id,priority,source_url,created_by) VALUES (?,?,?,?,?,?,?)").bind(storyId, title, summary || null, deskId || null, priority, sourceUrl || null, actor.id).run();
    await audit(env.DB, actor.id, "story_idea_created", "story_idea", storyId, { title, desk_id: deskId || null });
    return json({ ok: true, story_idea: { id: storyId, title, summary, desk_id: deskId || null, priority, status: "new" } }, 201);
  }
  const sm = path.match(/^\/api\/story-ideas\/([^/]+)$/);
  if (sm && method === "PATCH") {
    if (!hasRole(actor, ["admin","media_manager","chief_editor","desk_editor"])) return json({ error: "اجازه تغییر سوژه را ندارید." }, 403);
    const storyId = decodeURIComponent(sm[1]);
    const old = await env.DB.prepare("SELECT id,status,priority,desk_id FROM story_ideas WHERE id=?").bind(storyId).first();
    if (!old) return json({ error: "سوژه پیدا نشد." }, 404);
    const b = await bodyOf(req), allowed = ["new","reviewing","approved","assigned","rejected","published","archived"];
    const status = b.status === undefined ? old.status : b.status, priority = b.priority === undefined ? old.priority : Number(b.priority);
    const deskId = b.desk_id === undefined ? old.desk_id : (text(b.desk_id, 80) || null);
    if (!allowed.includes(status) || !Number.isInteger(priority) || priority < 1 || priority > 5) return json({ error: "وضعیت یا اولویت معتبر نیست." }, 400);
    if (deskId && !(await env.DB.prepare("SELECT id FROM desks WHERE id=?").bind(deskId).first())) return json({ error: "میز خبری پیدا نشد." }, 400);
    await env.DB.prepare("UPDATE story_ideas SET status=?,priority=?,desk_id=?,updated_at=? WHERE id=?").bind(status, priority, deskId, stamp(), storyId).run();
    await audit(env.DB, actor.id, "story_idea_updated", "story_idea", storyId, { status, priority, desk_id: deskId });
    return json({ ok: true });
  }
  return json({ error: "مسیر موردنظر پیدا نشد." }, 404);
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
