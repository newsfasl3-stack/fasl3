// دعوت‌نامه دبیران دپارتمان فصل سوم.
//
// مدیر سامانه برای نام + ایمیل + دپارتمان دعوت می‌سازد؛ توکن خام فقط یک‌بار
// (در پیوند ایمیل/پیوند قابل‌کپی پنل) دیده می‌شود و در پایگاه داده فقط هش
// SHA-256 آن می‌نشیند. پیوند یک‌بارمصرف و زمان‌دار است؛ در نخستین ورود،
// دبیر نام کاربری و گذرواژه خودش را تعیین می‌کند، حسابش فعال می‌شود، نقش
// دبیر همان دپارتمان و عضویت سازمانی می‌گیرد و وارد پیشخوان دپارتمان می‌شود.

export const INVITE_TTL_DAYS = 7;

// نگاشت قطعی واحد سازمانی به نقش دعوت؛ دعوت نمی‌تواند نقش دیگری
// (مثل مدیر سامانه) اعطا کند. علاوه بر دبیران دپارتمان، مدیرمسئول و
// مدیر پژوهش و ارزیابی هم با همین جریان دعوت می‌شوند.
export const INVITE_TARGETS = Object.freeze({
  "managing-director": "managing_director",
  "research-evaluation": "research_evaluation_manager",
  "department-citizenship": "dept_citizenship_editor",
  "department-law-society": "dept_society_editor",
  "department-public-education": "dept_education_editor",
  "department-business-innovation-economy": "dept_business_editor",
  "department-multimedia-social": "dept_multimedia_editor",
  "department-international": "dept_international_editor",
  "department-other": "dept_other_editor",
  "auditor-office": "auditor"
});
export const DEPARTMENT_EDITOR_ROLES = INVITE_TARGETS;

const enc = new TextEncoder();
const b64url = (bytes) => btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
  .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");

export function generateInviteToken() {
  return b64url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function hashInviteToken(token) {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(String(token || "")));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export const normalizeUsername = (value) => String(value || "").trim().toLowerCase();

const RESERVED_USERNAMES = new Set(["admin", "administrator", "panel", "fasl3", "faslesevom", "support", "system", "root"]);

export function usernameError(value) {
  const username = normalizeUsername(value);
  if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(username)) {
    return "نام کاربری باید ۳ تا ۳۲ نویسه و فقط شامل حروف انگلیسی کوچک، عدد، نقطه، خط تیره یا زیرخط باشد و با حرف یا عدد شروع شود.";
  }
  if (RESERVED_USERNAMES.has(username)) return "این نام کاربری رزرو شده است؛ نام دیگری انتخاب کنید.";
  return null;
}

// وضعیت نمایشی دعوت برای مدیر: ارسال‌شده/پذیرفته‌شده/منقضی/لغوشده.
// «منقضی» از expires_at نتیجه می‌شود و ردیف در پایگاه داده pending می‌ماند
// تا ارسال دوباره بتواند همان دعوت را با توکن تازه زنده کند.
export function effectiveInviteStatus(row, now = new Date()) {
  if (!row) return "unknown";
  if (row.status === "accepted") return "accepted";
  if (row.status === "revoked") return "revoked";
  if (row.expires_at && new Date(row.expires_at).getTime() <= now.getTime()) return "expired";
  return "sent";
}

const INVITE_SELECT = "SELECT i.id,i.display_name,i.email,i.org_unit_id,i.role_id,i.status,i.email_status,i.email_error,i.invited_by,i.accepted_user_id,i.expires_at,i.sent_at,i.accepted_at,i.revoked_at,i.created_at,i.updated_at,o.code AS department_code,o.title AS department_title,o.linked_desk_id,r.code AS role_code,r.title AS role_title FROM user_invitations i JOIN org_units o ON o.id=i.org_unit_id JOIN roles r ON r.id=i.role_id";

export function publicInvite(row, now = new Date()) {
  return {
    id: row.id,
    display_name: row.display_name,
    email: row.email,
    department_code: row.department_code,
    department_title: row.department_title,
    role_code: row.role_code,
    role_title: row.role_title,
    status: effectiveInviteStatus(row, now),
    email_status: row.email_status || "not_sent",
    email_error: row.email_error || null,
    expires_at: row.expires_at,
    sent_at: row.sent_at || null,
    accepted_at: row.accepted_at || null,
    revoked_at: row.revoked_at || null,
    created_at: row.created_at
  };
}

const fail = (status, error) => ({ ok: false, status, error });

async function inviteById(db, id) {
  return db.prepare(INVITE_SELECT + " WHERE i.id=?").bind(id).first();
}

async function inviteByToken(db, token) {
  if (!token || String(token).length < 20 || String(token).length > 200) return null;
  return db.prepare(INVITE_SELECT + " WHERE i.token_hash=?").bind(await hashInviteToken(token)).first();
}

function inviteStateError(row, now) {
  if (!row) return fail(404, "این پیوند دعوت معتبر نیست. از مدیر سامانه بخواهید دعوت تازه‌ای برایتان بفرستد.");
  const status = effectiveInviteStatus(row, now);
  if (status === "accepted") return fail(409, "این دعوت قبلاً پذیرفته شده و پیوند آن دیگر قابل استفاده نیست. با نام کاربری و گذرواژه خودتان وارد پنل شوید.");
  if (status === "revoked") return fail(409, "این دعوت توسط مدیر سامانه لغو شده است. برای ورود، دعوت تازه‌ای درخواست کنید.");
  if (status === "expired") return fail(410, "مهلت این پیوند دعوت به پایان رسیده است. از مدیر سامانه بخواهید دعوت را دوباره ارسال کند.");
  return null;
}

export async function listInvitations(db, now = new Date()) {
  const rows = await db.prepare(INVITE_SELECT + " ORDER BY i.created_at DESC LIMIT 100").all();
  return (rows.results || []).map((row) => publicInvite(row, now));
}

export async function createInvitation(db, { displayName, email, departmentCode, roleCode, invitedBy }, now = new Date()) {
  const expectedRole = INVITE_TARGETS[departmentCode];
  if (!expectedRole) return fail(400, "سمت/دپارتمان انتخاب‌شده معتبر نیست.");
  if (roleCode && roleCode !== expectedRole) {
    return fail(400, "نقش دعوت باید نقش همان سمت/دپارتمان باشد.");
  }
  const unit = await db.prepare(
    "SELECT id,code,title,linked_desk_id FROM org_units WHERE code=? AND is_active=1"
  ).bind(departmentCode).first();
  if (!unit) return fail(400, "سمت/دپارتمان انتخاب‌شده در ساختار سازمانی فعال نیست.");
  const role = await db.prepare("SELECT id,code,title FROM roles WHERE code=?").bind(expectedRole).first();
  if (!role) return fail(500, "نقش این سمت در سامانه ثبت نشده است.");
  const existingUser = await db.prepare(
    "SELECT id,status,password_hash FROM users WHERE lower(email)=?"
  ).bind(email).first();
  // حساب ازپیش‌ثبت‌شدهٔ منصوب‌شده (invited و بدون گذرواژه) دقیقاً همان
  // حسابی است که دعوت باید فعالش کند؛ حساب فعال/تعلیق‌شده دعوت نمی‌گیرد.
  if (existingUser && !(existingUser.status === "invited" && !existingUser.password_hash)) {
    return fail(409, "برای این ایمیل از قبل حساب کاربری وجود دارد؛ دعوت تازه ساخته نمی‌شود. انتصاب را از «ساختار سازمانی» ثبت کنید یا با همان حساب وارد شوید.");
  }
  const pending = await db.prepare(
    "SELECT id FROM user_invitations WHERE lower(email)=? AND status='pending' AND expires_at>?"
  ).bind(email, now.toISOString()).first();
  if (pending) {
    return fail(409, "برای این ایمیل یک دعوت فعال وجود دارد؛ از فهرست دعوت‌ها «ارسال دوباره» یا «لغو دعوت» را بزنید.");
  }
  const token = generateInviteToken();
  const id = crypto.randomUUID();
  const expiresAt = new Date(now.getTime() + INVITE_TTL_DAYS * 86400000).toISOString();
  await db.prepare(
    "INSERT INTO user_invitations (id,display_name,email,org_unit_id,role_id,token_hash,status,email_status,invited_by,expires_at,created_at,updated_at) VALUES (?,?,?,?,?,?,'pending','not_sent',?,?,?,?)"
  ).bind(id, displayName, email, unit.id, role.id, await hashInviteToken(token), invitedBy || null, expiresAt, now.toISOString(), now.toISOString()).run();
  const row = await inviteById(db, id);
  return { ok: true, invite: publicInvite(row, now), token, row };
}

export async function markInviteEmailResult(db, id, result, now = new Date()) {
  const sent = Boolean(result && result.sent);
  await db.prepare(
    "UPDATE user_invitations SET email_status=?,email_error=?,sent_at=?,updated_at=? WHERE id=?"
  ).bind(
    sent ? "sent" : (result && result.status) || "failed",
    sent ? null : (result && result.error) || null,
    sent ? now.toISOString() : null,
    now.toISOString(),
    id
  ).run();
  const row = await inviteById(db, id);
  return row ? publicInvite(row, now) : null;
}

export async function resendInvitation(db, id, now = new Date()) {
  const row = await inviteById(db, id);
  if (!row) return fail(404, "دعوت پیدا نشد.");
  if (row.status === "accepted") return fail(409, "این دعوت پذیرفته شده و ارسال دوباره ندارد.");
  if (row.status === "revoked") return fail(409, "این دعوت لغو شده است؛ برای این شخص دعوت تازه بسازید.");
  const token = generateInviteToken();
  const expiresAt = new Date(now.getTime() + INVITE_TTL_DAYS * 86400000).toISOString();
  // چرخش توکن: پیوند قبلی از همین لحظه بی‌اعتبار است.
  const updated = await db.prepare(
    "UPDATE user_invitations SET token_hash=?,expires_at=?,email_status='not_sent',email_error=NULL,sent_at=NULL,updated_at=? WHERE id=? AND status='pending'"
  ).bind(await hashInviteToken(token), expiresAt, now.toISOString(), id).run();
  if (!Number(updated.meta?.changes || 0)) return fail(409, "وضعیت دعوت هم‌زمان تغییر کرده است؛ فهرست را تازه کنید.");
  const fresh = await inviteById(db, id);
  return { ok: true, invite: publicInvite(fresh, now), token, row: fresh };
}

export async function revokeInvitation(db, id, now = new Date()) {
  const row = await inviteById(db, id);
  if (!row) return fail(404, "دعوت پیدا نشد.");
  if (row.status === "accepted") return fail(409, "دعوت پذیرفته‌شده لغو نمی‌شود؛ برای بستن دسترسی، حساب کاربر را تعلیق کنید.");
  if (row.status === "revoked") return fail(409, "این دعوت قبلاً لغو شده است.");
  const updated = await db.prepare(
    "UPDATE user_invitations SET status='revoked',revoked_at=?,updated_at=? WHERE id=? AND status='pending'"
  ).bind(now.toISOString(), now.toISOString(), id).run();
  if (!Number(updated.meta?.changes || 0)) return fail(409, "وضعیت دعوت هم‌زمان تغییر کرده است؛ فهرست را تازه کنید.");
  const fresh = await inviteById(db, id);
  return { ok: true, invite: publicInvite(fresh, now), row: fresh };
}

export async function previewInvitation(db, token, now = new Date()) {
  const row = await inviteByToken(db, token);
  const stateError = inviteStateError(row, now);
  if (stateError) return stateError;
  return {
    ok: true,
    invite: {
      display_name: row.display_name,
      email: row.email,
      department_title: row.department_title,
      role_title: row.role_title,
      expires_at: row.expires_at
    }
  };
}

// پذیرش دعوت: نام کاربری یکتا + هش گذرواژه (همان PBKDF2 موجود)؛ حساب فعال،
// نقش دبیر دپارتمان و عضویت سازمانی در یک گام ثبت می‌شود و توکن مصرف می‌شود.
export async function acceptInvitation(db, { token, username, passwordHash }, now = new Date()) {
  const row = await inviteByToken(db, token);
  const stateError = inviteStateError(row, now);
  if (stateError) return stateError;
  const cleanUsername = normalizeUsername(username);
  const badUsername = usernameError(cleanUsername);
  if (badUsername) return fail(400, badUsername);
  const emailOwner = await db.prepare(
    "SELECT id,status,password_hash FROM users WHERE lower(email)=?"
  ).bind(row.email).first();
  const preRegistered = emailOwner && emailOwner.status === "invited" && !emailOwner.password_hash
    ? emailOwner : null;
  if (emailOwner && !preRegistered) {
    return fail(409, "برای ایمیل این دعوت از قبل حساب کاربری وجود دارد؛ با همان حساب وارد شوید یا با مدیر سامانه هماهنگ کنید.");
  }
  const usernameOwner = await db.prepare("SELECT id FROM users WHERE lower(username)=?").bind(cleanUsername).first();
  if (usernameOwner && (!preRegistered || usernameOwner.id !== preRegistered.id)) {
    return fail(409, "این نام کاربری قبلاً انتخاب شده است؛ نام کاربری دیگری برگزینید.");
  }

  const userId = preRegistered ? preRegistered.id : crypto.randomUUID();
  let activatedPreRegistered = false;
  // نخست دعوت را به‌صورت شرطی مصرف کن تا دو پذیرش هم‌زمان ممکن نباشد.
  // accepted_user_id پس از ساخت کاربر ثبت می‌شود (کلید خارجی)؛ مصرف شرطی
  // دعوت با status انجام می‌شود تا پذیرش هم‌زمان دوم ممکن نباشد.
  const claimed = await db.prepare(
    "UPDATE user_invitations SET status='accepted',accepted_at=?,updated_at=? WHERE id=? AND status='pending' AND expires_at>?"
  ).bind(now.toISOString(), now.toISOString(), row.id, now.toISOString()).run();
  if (!Number(claimed.meta?.changes || 0)) {
    return fail(409, "این پیوند دعوت دیگر قابل استفاده نیست؛ ممکن است هم‌زمان پذیرفته، لغو یا منقضی شده باشد.");
  }
  try {
    if (preRegistered) {
      const activated = await db.prepare(
        "UPDATE users SET display_name=?,username=?,password_hash=?,status='active',updated_at=? WHERE id=? AND status='invited' AND password_hash IS NULL"
      ).bind(row.display_name, cleanUsername, passwordHash, now.toISOString(), userId).run();
      if (!Number(activated.meta?.changes || 0)) {
        throw new Error("pre-registered account changed during invite acceptance");
      }
      activatedPreRegistered = true;
    } else {
      await db.prepare(
        "INSERT INTO users (id,display_name,email,username,password_hash,status,created_at,updated_at) VALUES (?,?,?,?,?,'active',?,?)"
      ).bind(userId, row.display_name, row.email, cleanUsername, passwordHash, now.toISOString(), now.toISOString()).run();
    }
    await db.prepare("INSERT OR IGNORE INTO user_roles (user_id,role_id) VALUES (?,?)").bind(userId, row.role_id).run();
    await db.prepare(
      "INSERT OR IGNORE INTO org_unit_members (id,org_unit_id,user_id,role_id,appointed_by,note,created_at) VALUES (?,?,?,?,?,?,?)"
    ).bind(
      crypto.randomUUID(), row.org_unit_id, userId, row.role_id, row.invited_by || null,
      "انتصاب دبیر دپارتمان با پذیرش دعوت‌نامه ایمیلی.", now.toISOString()
    ).run();
    await db.prepare("UPDATE user_invitations SET accepted_user_id=?,updated_at=? WHERE id=?")
      .bind(userId, now.toISOString(), row.id).run();
  } catch (error) {
    // برگرداندن دعوت به حالت فعال تا خطای موقت، پیوند دبیر را نسوزاند؛
    // اگر علت، برخورد نام کاربری/ایمیل در مسابقه هم‌زمان باشد پیام روشن می‌دهیم.
    await db.prepare(
      "UPDATE user_invitations SET status='pending',accepted_user_id=NULL,accepted_at=NULL,updated_at=? WHERE id=? AND status='accepted'"
    ).bind(now.toISOString(), row.id).run().catch(() => {});
    if (activatedPreRegistered) {
      await db.prepare(
        "UPDATE users SET username=NULL,password_hash=NULL,status='invited',updated_at=? WHERE id=?"
      ).bind(now.toISOString(), userId).run().catch(() => {});
    } else if (!preRegistered) {
      await db.prepare("DELETE FROM users WHERE id=?").bind(userId).run().catch(() => {});
    }
    const message = String(error && error.message || "");
    if (/username/i.test(message)) return fail(409, "این نام کاربری قبلاً انتخاب شده است؛ نام کاربری دیگری برگزینید.");
    if (/email/i.test(message)) return fail(409, "برای ایمیل این دعوت از قبل حساب کاربری وجود دارد؛ با همان حساب وارد شوید.");
    throw error;
  }
  const roleRows = await db.prepare(
    "SELECT r.code FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=? ORDER BY r.code"
  ).bind(userId).all();
  const roles = (roleRows.results || []).map((item) => item.code);
  return {
    ok: true,
    user: {
      id: userId,
      display_name: row.display_name,
      email: row.email,
      username: cleanUsername,
      roles: roles.length ? roles : [row.role_code],
      departmentDeskIds: row.linked_desk_id ? [row.linked_desk_id] : [],
      departmentDeskCodes: []
    },
    invite: publicInvite({ ...row, status: "accepted", accepted_at: now.toISOString() }, now)
  };
}
