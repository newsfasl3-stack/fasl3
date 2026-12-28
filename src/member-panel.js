// پیشخوان اعضای فصل سوم: مشخصات کامل هر عضو با سمت و عکس و شبا
// شماره ملی و شبا رمزنگاری‌شده و ماسک‌شده‌اند؛ فیلدهای حساس با تأیید مدیر اعمال می‌شوند.
import { validNationalCode, validIban, buildXlsx } from "./finance-ops.js";
import { PANEL_HEADER_CSS, panelHeader } from "./panel-header.js";
import { MAIN_ROLE_CODES, MAIN_ROLE_SET, sortMainRoles } from "./main-roles.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
const nowIso = () => new Date().toISOString();
const clean = (v, max = 500) => typeof v === "string" ? v.trim().slice(0, max) : "";
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// تبدیل تاریخ میلادی ذخیره‌شده به شمسی برای نمایش و برعکس برای ثبت
const div = (a, b) => Math.trunc(a / b);
function jalaliCal(jy) {
  const breaks = [-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
  const bl = breaks.length, gy = jy + 621;
  let leapJ = -14, jp = breaks[0], jump = 0;
  for (let i = 1; i < bl; i++) { const jm = breaks[i]; jump = jm - jp; if (jy < jm) break; leapJ += div(jump, 33) * 8 + div(jump % 33, 4); jp = jm; }
  let n = jy - jp;
  leapJ += div(n, 33) * 8 + div((n % 33) + 3, 4);
  if (jump % 33 === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = (((n + 1) % 33) - 1) % 4;
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function gregorianToJalali(gy, gm, gd) {
  const gdm = [0,31,59,90,120,151,181,212,243,273,304,334];
  let jy = gy - 621;
  const cal = jalaliCal(jy);
  let jdn = Date.UTC(gy, gm - 1, gd) / 86400000;
  let marchJdn = Date.UTC(cal.gy, 2, cal.march) / 86400000;
  let k = jdn - marchJdn;
  if (k >= 0) {
    if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: (k % 31) + 1 };
    k -= 186;
  } else {
    jy -= 1; k += 179;
    if (jalaliCal(jy).leap === 1) k += 1;
  }
  return { jy, jm: 7 + div(k, 30), jd: (k % 30) + 1 };
}
export function jalaliToGregorian(jy, jm, jd) {
  const cal = jalaliCal(jy);
  const days = jm <= 6 ? (jm - 1) * 31 + jd - 1 : 186 + (jm - 7) * 30 + jd - 1;
  const d = new Date(Date.UTC(cal.gy, 2, cal.march) + days * 86400000);
  return { gy: d.getUTCFullYear(), gm: d.getUTCMonth() + 1, gd: d.getUTCDate() };
}
const faDigits = (v) => String(v ?? "").replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
export function birthDateJalali(iso) {
  const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const j = gregorianToJalali(Number(m[1]), Number(m[2]), Number(m[3]));
  return faDigits(j.jy + "/" + String(j.jm).padStart(2, "0") + "/" + String(j.jd).padStart(2, "0"));
}
export function parseJalaliBirthDate(raw) {
  const digits = String(raw || "").replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
  const m = digits.trim().match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/);
  if (!m) return null;
  const jy = Number(m[1]), jm = Number(m[2]), jd = Number(m[3]);
  if (jy < 1200 || jy > 1500 || jm < 1 || jm > 12 || jd < 1) return null;
  const maxDay = jm <= 6 ? 31 : jm <= 11 ? 30 : (jalaliCal(jy).leap === 0 ? 30 : 29);
  if (jd > maxDay) return null;
  const g = jalaliToGregorian(jy, jm, jd);
  const iso = g.gy + "-" + String(g.gm).padStart(2, "0") + "-" + String(g.gd).padStart(2, "0");
  if (iso > new Date().toISOString().slice(0, 10)) return null;
  return iso;
}
const SENSITIVE_FIELDS = ["display_name", "first_name_en", "last_name_en", "father_name", "national_code", "birth_date"];

async function vaultKey(env) {
  const secret = env?.FINANCE_VAULT_KEY;
  if (typeof secret !== "string" || secret.length < 32) return null;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function encryptText(env, text) {
  const key = await vaultKey(env);
  if (!key) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(text));
  return { ciphertext: b64(cipher), iv: b64(iv) };
}
async function decryptText(env, ciphertext, iv) {
  const key = await vaultKey(env);
  if (!key || !ciphertext || !iv) return null;
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, key, unb64(ciphertext));
    return new TextDecoder().decode(plain);
  } catch { return null; }
}
async function sha256Hex(value) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
const isManager = (actor) => (actor.roles || []).some(r => ["admin","media_manager"].includes(r));
const hasMembersAccess = (actor) => isManager(actor) || (actor.panelAccess || []).includes("members");
const canSeeNational = (actor, userId) => actor.id === userId || hasMembersAccess(actor);

async function memberRow(db, userId) {
  return db.prepare(`SELECT u.id user_id,u.display_name,u.email,u.username,u.status user_status,
    m.father_name,m.gender,m.first_name_en,m.last_name_en,m.national_code_masked,m.national_code_ciphertext,m.national_code_iv,m.birth_date,
    m.mobile,m.phone,m.address,m.position_title,m.desk_id,m.photo_mime,m.membership_number,m.card_status,m.card_prepared_at,m.card_issued_at,
    (m.photo_base64 IS NOT NULL) has_photo,m.pending_changes_json,m.pending_submitted_at,m.updated_at,
    d.title desk_title,
    (SELECT GROUP_CONCAT(r.title) FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id) role_titles,
    (SELECT GROUP_CONCAT(r.code) FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id) role_codes,
    p.employment_status,p.is_employee,p.employee_status,p.personnel_code,p.job_title,
    v.iban_masked,v.verified_at iban_verified_at
    FROM users u LEFT JOIN member_profiles m ON m.user_id=u.id
    LEFT JOIN desks d ON d.id=m.desk_id
    LEFT JOIN fin_contributor_profiles p ON p.user_id=u.id
    LEFT JOIN fin_bank_vault v ON v.user_id=u.id
    WHERE u.id=?`).bind(userId).first();
}
async function presentMember(env, actor, row, { includePending = false } = {}) {
  if (!row) return null;
  const seeNational = canSeeNational(actor, row.user_id);
  const national = seeNational && row.national_code_ciphertext
    ? await decryptText(env, row.national_code_ciphertext, row.national_code_iv) : null;
  const roleCodes = String(row.role_codes || "").split(",").filter(Boolean);
  const managerEditorRoles = ["admin","media_manager","managing_director","development_manager",
    "research_evaluation_manager","chief_editor","desk_editor","dept_citizenship_editor",
    "dept_society_editor","dept_education_editor","dept_business_editor","dept_multimedia_editor",
    "dept_international_editor","dept_other_editor"];
  const hasReporterTitle = roleCodes.some(c => managerEditorRoles.includes(c)) ||
    roleCodes.some(c => ["reporter","provincial_reporter"].includes(c));
  // پیشوند «خبرنگار» فقط برای نقش‌های خبرنگاری و مدیران/دبیران مقرر است؛
  // مدیر مالی، کارمند، بازرس و پشتیبانی سمت واقعی خودشان را می‌بینند، نه خبرنگار.
  const singlePosition = String(row.position_title || row.job_title || "").split(/[،,]/)[0].trim() || null;
  const stripReporter = (v) => String(v || "")
    .replace(/^خبرنگار\s*(?:و|ـ|-|–)\s*/, "").replace(/\s*(?:و|ـ|-|–)\s*خبرنگار\s*$/, "").trim();
  const cleanPosition = singlePosition && singlePosition !== "خبرنگار" ? stripReporter(singlePosition) || null : null;
  const roleTitleFallback = { finance_manager: "مدیر مالی", finance_officer: "کارشناس مالی و تسویه",
    finance_support_manager: "مدیر مالی و پشتیبانی", employee: "کارکنان فصل سوم", auditor: "بازرس",
    technical_support: "پشتیبان فنی و زیرساخت", provincial_coordinator: "رابط استانی",
    volunteer_writer: "نویسنده و همکار افتخاری", scientific_collaborator: "همکار علمی و پژوهشی",
    researcher: "پژوهشگر", fact_checker: "راستی‌آزما", seo_editor: "کارشناس سئو",
    multimedia_producer: "تهیه‌کننده چندرسانه‌ای" };
  const actualRoleTitle = String(row.role_titles || "").split(",").map(x => x.trim()).filter(Boolean)
    .map(x => x.replace(/\s*محترم\s*/g, " ").replace(/\s+/g, " ").trim())
    .find(x => x && x !== "خبرنگار") || roleCodes.map(c => roleTitleFallback[c]).find(Boolean) || null;
  const displayTitle = hasReporterTitle
    ? (cleanPosition ? (cleanPosition.includes("خبرنگار") ? cleanPosition : "خبرنگار و " + cleanPosition) : "خبرنگار")
    : (cleanPosition || actualRoleTitle);
  const pending = row.pending_changes_json ? (() => { try { return JSON.parse(row.pending_changes_json); } catch { return null; } })() : null;
  return {
    user_id: row.user_id, display_name: row.display_name, email: row.email, username: row.username,
    user_status: row.user_status, user_status_label: { active: "فعال", inactive: "غیرفعال", disabled: "غیرفعال", suspended: "تعلیق‌شده", blocked: "مسدود", pending: "در انتظار تأیید" }[row.user_status] || "نامشخص", father_name: row.father_name || null,
    gender: row.gender || null, gender_label: row.gender === "male" ? "آقا" : row.gender === "female" ? "خانم" : null,
    greeting_name: (row.gender === "male" ? "جناب آقای " : row.gender === "female" ? "سرکار خانم " : "") + row.display_name,
    first_name_en: row.first_name_en || null, last_name_en: row.last_name_en || null,
    full_name_en: [row.first_name_en, row.last_name_en].filter(Boolean).join(" ") || null,
    national_code: national, national_code_masked: row.national_code_masked || null,
    birth_date: row.birth_date || null, birth_date_jalali: birthDateJalali(row.birth_date), mobile: row.mobile || null, phone: row.phone || null,
    address: row.address || null, position_title: row.position_title || row.job_title || null,
    display_title: displayTitle, has_reporter_title: hasReporterTitle,
    reporter_title_note: hasReporterTitle && row.employment_status !== "paid" && !row.is_employee
      ? "عنوان خبرنگار برای مدیران و دبیران است و به‌خودی‌خود مشمول حق‌الزحمه نمی‌کند؛ همکاری افتخاری طبق دستورالعمل برقرار است مگر مصوبه جداگانه."
      : null,
    role_titles: row.role_titles || null, role_codes: row.role_codes || null,
    desk_id: row.desk_id || null, desk_title: row.desk_title || null,
    personnel_code: row.personnel_code || null,
    employment_status: row.is_employee ? "employee" : (row.employment_status || "honorary"),
    employment_label: row.is_employee ? "کارکنان فصل سوم" : row.employment_status === "paid" ? "خبرنگار مشمول حق‌الزحمه" : "همکار افتخاری",
    employee_status: row.employee_status || null,
    has_photo: Boolean(row.has_photo), photo_path: row.has_photo ? "/api/members/" + row.user_id + "/photo" : null,
    membership_number: row.membership_number || null,
    card_status: row.card_status || "not_issued",
    card_status_label: { not_issued: "کارت صادر نشده", incomplete: "مشخصات کارت ناقص است", ready: "آماده صدور کارت", issued: "کارت صادر شده", revoked: "کارت باطل شده" }[row.card_status || "not_issued"],
    card_ready: Boolean(row.has_photo && displayTitle && row.national_code_masked && row.mobile && row.first_name_en && row.last_name_en),
    card_missing: [
      ...(!row.has_photo ? ["عکس"] : []),
      ...(!displayTitle ? ["سمت"] : []),
      ...(!row.national_code_masked ? ["شماره ملی"] : []),
      ...(!row.mobile ? ["تلفن همراه"] : []),
      ...(!(row.first_name_en && row.last_name_en) ? ["نام و نام خانوادگی انگلیسی"] : [])
    ],
    card_prepared_at: row.card_prepared_at || null, card_issued_at: row.card_issued_at || null,
    iban_masked: row.iban_masked || null, iban_verified: Boolean(row.iban_verified_at),
    iban_note: row.iban_masked
      ? (row.iban_verified_at ? "شبای شما تأیید مستقل شده و در پرداخت قابل استفاده است." : "شبا ثبت شده و در انتظار تأیید مستقل مدیر مالی است؛ پیش از تأیید در پرداخت استفاده نمی‌شود.")
      : "شبایی ثبت نشده است.",
    pending_changes: includePending && pending ? {
      fields: Object.keys(pending).filter(k => k !== "national_code_ciphertext" && k !== "national_code_iv"),
      submitted_at: row.pending_submitted_at,
      values: Object.fromEntries(Object.entries(pending).filter(([k]) =>
        !["national_code", "national_code_ciphertext", "national_code_iv", "national_code_hash"].includes(k))),
      national_code_masked: pending.national_code_masked || null
    } : null,
    updated_at: row.updated_at || null
  };
}
async function auditMember(db, actor, action, userId, details = {}) {
  try {
    await db.prepare("INSERT INTO audit_logs(id,actor_user_id,action,entity_type,entity_id,details_json) VALUES(?,?,?,?,?,?)")
      .bind(crypto.randomUUID(), actor.id, "member:" + action, "member_profile", userId, JSON.stringify(details)).run();
  } catch {}
}

// ستون‌های خروجی مشخصات اعضا؛ شماره ملی و شبا فقط ماسک‌شده در خروجی می‌آیند.
export const MEMBER_EXPORT_COLUMNS = {
  membership_number: ["شماره عضویت", m => m.membership_number || ""],
  display_name: ["نام و نام خانوادگی", m => m.display_name || ""],
  full_name_en: ["نام و نام خانوادگی (انگلیسی)", m => m.full_name_en || ""],
  father_name: ["نام پدر", m => m.father_name || ""],
  gender_label: ["جنسیت", m => m.gender_label || ""],
  national_code_masked: ["شماره ملی (ماسک‌شده)", m => m.national_code_masked || ""],
  birth_date: ["تاریخ تولد (شمسی)", m => m.birth_date_jalali || ""],
  mobile: ["تلفن همراه", m => m.mobile || ""],
  phone: ["تلفن ثابت", m => m.phone || ""],
  email: ["ایمیل", m => m.email || ""],
  address: ["نشانی", m => m.address || ""],
  display_title: ["سمت", m => m.display_title || ""],
  desk_title: ["بخش", m => m.desk_title || ""],
  employment_label: ["وضعیت همکاری", m => m.employment_label || ""],
  personnel_code: ["کد پرسنلی", m => m.personnel_code || ""],
  iban_masked: ["شبا (ماسک‌شده)", m => m.iban_masked || ""],
  iban_verified: ["وضعیت تأیید شبا", m => m.iban_masked ? (m.iban_verified ? "تأییدشده" : "در انتظار تأیید") : "ثبت نشده"],
  card_status_label: ["وضعیت کارت شناسایی", m => m.card_status_label || ""],
  user_status: ["وضعیت حساب", m => m.user_status_label || "نامشخص"]
};
const canExportMembers = (actor) => hasMembersAccess(actor);
async function canAccessFinanceManagement(db, actor) {
  // مدیر ارشد به همه بخش‌ها دسترسی دارد و نقش و دسترسی اعطا می‌کند.
  if ((actor.roles || []).some(r => ["admin", "finance_manager", "media_manager", "managing_director"].includes(r))) return true;
  const roles = (actor.roles || []).filter(Boolean);
  if (!roles.length) return false;
  try {
    const now = nowIso();
    const row = await db.prepare(`SELECT 1 ok FROM fin_role_permissions rp JOIN roles r ON r.id=rp.role_id
      WHERE r.code IN (${roles.map(() => "?").join(",")}) AND rp.permission_code NOT LIKE '%.self.%'
      AND (rp.starts_at IS NULL OR rp.starts_at<=?) AND (rp.expires_at IS NULL OR rp.expires_at>?) LIMIT 1`)
      .bind(...roles, now, now).first();
    return Boolean(row);
  } catch { return false; }
}
async function roleCatalog(db) {
  // فقط نقش‌های اصلی و مهم در فهرست تخصیص دیده می‌شوند.
  const r = await db.prepare("SELECT code,title FROM roles WHERE code IN (" +
    MAIN_ROLE_CODES.map(() => "?").join(",") + ")").bind(...MAIN_ROLE_CODES).all();
  return sortMainRoles(r.results || []);
}
async function rolesByUser(db) {
  const r = await db.prepare(`SELECT ur.user_id,r.code,r.title FROM user_roles ur
    JOIN roles r ON r.id=ur.role_id ORDER BY r.title`).all();
  const map = new Map();
  for (const row of r.results || []) {
    if (!map.has(row.user_id)) map.set(row.user_id, []);
    map.get(row.user_id).push({ code: row.code, title: row.title });
  }
  return map;
}
async function memberList(env, actor, db, q) {
  const rows = await db.prepare(`SELECT u.id FROM users u
    LEFT JOIN member_profiles m ON m.user_id=u.id
    LEFT JOIN fin_contributor_profiles p ON p.user_id=u.id
    WHERE (?='' OR u.display_name LIKE '%'||?||'%' OR u.email LIKE '%'||?||'%'
      OR COALESCE(m.position_title,'') LIKE '%'||?||'%' OR COALESCE(p.job_title,'') LIKE '%'||?||'%'
      OR COALESCE(p.personnel_code,'') LIKE '%'||?||'%'
      OR COALESCE(m.first_name_en,'') LIKE '%'||?||'%' OR COALESCE(m.last_name_en,'') LIKE '%'||?||'%'
      OR EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id=ur.role_id WHERE ur.user_id=u.id AND r.title LIKE '%'||?||'%'))
    ORDER BY u.display_name LIMIT 300`).bind(q, q, q, q, q, q, q, q, q).all();
  const items = [];
  const roleMap = await rolesByUser(db);
  for (const r of rows.results || []) {
    const item = await presentMember(env, actor, await memberRow(db, r.id), { includePending: true });
    item.roles = roleMap.get(r.id) || [];
    items.push(item);
  }
  return items;
}
function exportColumns(url) {
  const asked = clean(url.searchParams.get("columns"), 600).split(",").map(x => x.trim()).filter(Boolean);
  const keys = asked.filter(k => Object.hasOwn(MEMBER_EXPORT_COLUMNS, k));
  return keys.length ? [...new Set(keys)] : Object.keys(MEMBER_EXPORT_COLUMNS);
}
function membersExportHtml(items, keys) {
  const fa = (v) => String(v ?? "").replace(/[0-9]/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  const head = keys.map(k => `<th>${esc(MEMBER_EXPORT_COLUMNS[k][0])}</th>`).join("");
  const rows = items.map(m => "<tr>" + keys.map(k => `<td>${esc(fa(MEMBER_EXPORT_COLUMNS[k][1](m)))}</td>`).join("") + "</tr>").join("");
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<title>مشخصات اعضای فصل سوم</title>
<style>@font-face{font-family:"Vazirmatn";src:url("/fonts/Vazirmatn.ttf") format("truetype");font-weight:100 900}
body{font-family:Vazirmatn,Tahoma,sans-serif;margin:24px;color:#16283f}
header{background:linear-gradient(135deg,#01294e,#013765);color:#fff;border-bottom:3px solid #daa521;border-radius:14px;padding:16px 20px;margin-bottom:16px}
header h1{margin:0;font-size:19px}header p{margin:4px 0 0;color:#cfe0ef;font-size:12px}
.actions{margin-bottom:14px;display:flex;gap:10px}
button{border:1px solid #dbe4ef;border-radius:11px;padding:9px 16px;background:#daa521;color:#2c2100;font:inherit;font-weight:700;cursor:pointer}
button.ghost{background:#fff;color:#013765}
table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #dbe4ef;padding:7px 9px;text-align:right;vertical-align:top}
thead th{background:#013765;color:#fff}tbody tr:nth-child(even){background:#f2f6fb}
.muted{color:#64748c;font-size:11.5px;margin-top:12px}
@page{size:A4 landscape;margin:12mm}@media print{.actions{display:none}body{margin:0}}</style></head><body>
<header><h1>پایگاه خبری فصل سوم</h1><p>مشخصات اعضای فصل سوم ـ ${fa(items.length)} عضو ـ شماره ملی و شبا فقط ماسک‌شده است.</p></header>
<div class="actions"><button onclick="window.print()">چاپ</button><button class="ghost" onclick="window.print()">ذخیره PDF</button></div>
<table><thead><tr>${head}</tr></thead><tbody>${rows || `<tr><td colspan="${keys.length}">عضوی پیدا نشد.</td></tr>`}</tbody></table>
<p class="muted">این خروجی در پیشخوان اعضای فصل سوم و فقط برای مدیر ارشد و افراد دارای دسترسی اعطایی پیشخوان اعضا تهیه شده است.</p>
</body></html>`;
}

async function deskList(db) {
  try { const r = await db.prepare("SELECT id,title FROM desks ORDER BY title").all(); return r.results || []; }
  catch { return []; }
}
// ویرایش مشخصات عضو: خود عضو فیلدهای حساس را در صف تأیید می‌گذارد؛ مدیر ارشد مستقیم اعمال می‌کند.
async function updateMemberProfile(env, db, actor, targetId, b) {
  const direct = isManager(actor);
  await db.prepare("INSERT OR IGNORE INTO member_profiles(user_id,updated_at) VALUES(?,?)").bind(targetId, nowIso()).run();
  const current = await memberRow(db, targetId);
  if (!current) return { status: 404, body: { error: "عضو پیدا نشد." } };
  const mobile = clean(b.mobile, 20).replace(/[\s-]/g, "");
  if (mobile && !/^09\d{9}$/.test(mobile)) return { status: 400, body: { error: "شماره تلفن همراه معتبر نیست." } };
  const phone = clean(b.phone, 30), address = clean(b.address, 1000);
  const gender = clean(b.gender, 10);
  if (gender && !["male", "female"].includes(gender)) return { status: 400, body: { error: "جنسیت معتبر نیست." } };
  await db.prepare("UPDATE member_profiles SET mobile=?,phone=?,address=?,gender=COALESCE(?,gender),updated_by=?,updated_at=? WHERE user_id=?")
    .bind(mobile || null, phone || null, address || null, gender || null, actor.id, nowIso(), targetId).run();
  const changed = ["mobile", "phone", "address", ...(gender ? ["gender"] : [])];
  if (direct) {
    const email = clean(b.email, 200).toLowerCase();
    if (email && email !== current.email) {
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { status: 400, body: { error: "ایمیل معتبر نیست." } };
      const taken = await db.prepare("SELECT id FROM users WHERE email=? AND id<>?").bind(email, targetId).first();
      if (taken) return { status: 409, body: { error: "این ایمیل برای عضو دیگری ثبت شده است." } };
      await db.prepare("UPDATE users SET email=?,updated_at=? WHERE id=?").bind(email, nowIso(), targetId).run();
      changed.push("email");
    }
    if (b.position_title !== undefined || b.desk_id !== undefined) {
      const pos = clean(b.position_title, 180) || null, deskId = clean(b.desk_id, 100) || null;
      if (deskId && !(await db.prepare("SELECT id FROM desks WHERE id=?").bind(deskId).first()))
        return { status: 400, body: { error: "بخش انتخاب‌شده معتبر نیست." } };
      await db.prepare("UPDATE member_profiles SET position_title=?,desk_id=?,updated_by=?,updated_at=? WHERE user_id=?")
        .bind(pos, deskId, actor.id, nowIso(), targetId).run();
      try { await db.prepare("UPDATE fin_contributor_profiles SET job_title=?,desk_id=?,updated_at=? WHERE user_id=?")
        .bind(pos, deskId, nowIso(), targetId).run(); } catch {}
      changed.push("position_title", "desk_id");
    }
    const employment = clean(b.employment_status, 20);
    if (employment && ["honorary", "paid", "employee"].includes(employment)) {
      const currentEmployment = current.is_employee ? "employee" : (current.employment_status || "honorary");
      if (employment !== currentEmployment) {
        const approvalRef = clean(b.employment_approval_ref, 200);
        if (employment !== "honorary" && !approvalRef)
          return { status: 400, body: { error: "مشمول‌کردن حق‌الزحمه یا حقوق فقط با ثبت مستند مصوبه ممکن است." } };
        await db.prepare(`INSERT INTO fin_contributor_profiles(user_id,employment_status,employment_basis,employment_approval_ref,is_employee,employee_status,updated_by,updated_at)
          VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET employment_status=excluded.employment_status,
          employment_basis=excluded.employment_basis,employment_approval_ref=excluded.employment_approval_ref,
          is_employee=excluded.is_employee,employee_status=excluded.employee_status,updated_by=excluded.updated_by,updated_at=excluded.updated_at`)
          .bind(targetId, employment === "honorary" ? "honorary" : "paid",
            employment === "employee" ? "staff" : employment === "paid" ? "per_work" : "honorary",
            approvalRef || null, employment === "employee" ? 1 : 0,
            employment === "employee" ? "active" : "inactive", actor.id, nowIso()).run();
        changed.push("employment_status");
      }
    }
  }
  const pending = {};
  const displayName = clean(b.display_name, 180);
  if (displayName && displayName !== current.display_name) pending.display_name = displayName;
  for (const key of ["first_name_en", "last_name_en"]) {
    const value = clean(b[key], 120);
    if (value && !/^[A-Za-z][A-Za-z .'-]*$/.test(value))
      return { status: 400, body: { error: "نام و نام خانوادگی انگلیسی باید با حروف لاتین نوشته شود." } };
    if (value && value !== (current[key] || "")) pending[key] = value;
  }
  const fatherName = clean(b.father_name, 180);
  if (fatherName && fatherName !== (current.father_name || "")) pending.father_name = fatherName;
  const birthRaw = clean(b.birth_date_jalali || b.birth_date, 20);
  if (birthRaw) {
    const birthDate = parseJalaliBirthDate(birthRaw);
    if (!birthDate) return { status: 400, body: { error: "تاریخ تولد شمسی معتبر نیست؛ از تقویم انتخاب کنید." } };
    if (birthDate !== (current.birth_date || "")) pending.birth_date = birthDate;
  }
  const nationalRaw = clean(b.national_code, 20);
  if (nationalRaw) {
    const national = validNationalCode(nationalRaw);
    if (!national) return { status: 400, body: { error: "شماره ملی معتبر نیست." } };
    const currentNational = current.national_code_ciphertext
      ? await decryptText(env, current.national_code_ciphertext, current.national_code_iv) : null;
    if (national !== currentNational) {
      const encrypted = await encryptText(env, national);
      if (!encrypted) return { status: 503, body: { error: "ثبت امن این مشخصات فعلاً ممکن نیست؛ لطفاً به مدیر ارشد اطلاع دهید." } };
      pending.national_code_masked = national.slice(0, 3) + "****" + national.slice(-3);
      pending.national_code_hash = await sha256Hex("national:" + national);
      pending.national_code_ciphertext = encrypted.ciphertext;
      pending.national_code_iv = encrypted.iv;
    }
  }
  let pendingApplied = false;
  if (Object.keys(pending).length) {
    if (direct) { await applyPending(db, actor, targetId, pending); pendingApplied = true; }
    else await db.prepare("UPDATE member_profiles SET pending_changes_json=?,pending_submitted_at=?,updated_by=?,updated_at=? WHERE user_id=?")
      .bind(JSON.stringify(pending), nowIso(), actor.id, nowIso(), targetId).run();
  }
  await auditMember(db, actor, direct && actor.id !== targetId ? "profile_edited_by_senior_manager" : "profile_updated", targetId,
    { fields: [...changed, ...Object.keys(pending).filter(k => SENSITIVE_FIELDS.includes(k) || k.startsWith("national_code"))],
      pending_approval: Object.keys(pending).length > 0 && !pendingApplied });
  const row = await memberRow(db, targetId);
  return { status: 200, body: { ok: true, member: await presentMember(env, actor, row, { includePending: true }),
    pending_approval: Object.keys(pending).length > 0 && !pendingApplied,
    message: Object.keys(pending).length && !pendingApplied
      ? "مشخصات عمومی ذخیره شد؛ تغییر فیلدهای حساس پس از تأیید مدیر ارشد اعمال می‌شود."
      : (actor.id === targetId ? "مشخصات شما ذخیره شد." : "مشخصات عضو ذخیره شد.") } };
}

export function editorialMenuFor(actor) {
  const roles = actor.roles || [];
  const has = (list) => list.some(r => roles.includes(r));
  const financeOnly = roles.length === 1 && has(["finance_manager"]);
  if (financeOnly && !(actor.panelAccess || []).some(c => c !== "members")) return [];
  const deptRoles = ["dept_citizenship_editor","dept_society_editor","dept_education_editor","dept_business_editor","dept_multimedia_editor","dept_international_editor","dept_other_editor"];
  const managerRoles = ["admin","development_manager","media_manager","chief_editor","managing_director"];
  const contributorRoles = ["desk_editor","reporter","provincial_reporter","provincial_coordinator","volunteer_writer","scientific_collaborator","researcher","research_evaluation_manager","fact_checker","seo_editor","multimedia_producer"];
  const nonEditorialRoles = ["employee","finance_officer","finance_support_manager","technical_support"];
  const grantedEditorial = (actor.panelAccess || []).some(c => c !== "members");
  if (!has([...managerRoles,...deptRoles,...contributorRoles,"auditor"]) && !grantedEditorial) return [];
  const deptUser = has(deptRoles) && !has(managerRoles);
  // دستور شهرام (۶ دی ۱۴۰۵): ارجاع فقط در یک جای روشن پنل (بخش
  // تحریریه) و با عنوان هماهنگ با نقش فعال؛ دبیر دپارتمان به دپارتمان
  // خودش ارجاع نمی‌دهد و فقط سفارش کار و پیگیری دارد.
  const globalAssigner = has(managerRoles) || has(["desk_editor"]);
  const assignmentLabel = deptUser ? "سفارش کار و پیگیری"
    : globalAssigner ? "ارجاعات سردبیر" : "مأموریت‌های من";
  const auditorOnly = has(["auditor"]) && !has(managerRoles);
  const contributorOnly = has(contributorRoles) && !has(managerRoles) && !deptUser;
  const queue = [["essays","مقالات"],["articles","فهرست خبرها"],["ideas","سوژه‌ها"],["radar","رادار خبری"],["factcheck","راستی‌آزمایی"],["finalapproval","منتظر تأیید انتشار"]];
  if (has(managerRoles)) queue.push(["editorialreview","صف مدیر"]);
  let tabs = auditorOnly
    ? [["dashboard","نمای کلی"],["publication","تولید خبر"],...queue,["account","حساب کاربری"]]
    : deptUser
      ? [["dashboard","پیشخوان دپارتمان"],["publication","تولید خبر"],...queue,["assignments",assignmentLabel],["chat","گفت‌وگو"],["account","حساب کاربری"]]
      : contributorOnly
        ? [["dashboard","نمای کلی"],["publication","تولید خبر"],["essays","مقالات"],["articles","فهرست خبرها"],["ideas","سوژه‌ها"],["radar","رادار خبری"],["assignments",assignmentLabel],["chat","گفت‌وگو"],["account","حساب کاربری"]]
        : [["dashboard","نمای کلی"],["publication","تولید خبر"],...queue,["telegram","تلگرام"],["instagram","اینستاگرام"],["assignments",assignmentLabel],["sources","منابع"],["desks","بخش‌های خبری"],["chat","گفت‌وگو"],["account","حساب کاربری"]];
  if (has(managerRoles)) tabs.push(["smart","تنظیمات انتشار هوشمند"],["analytics","تحلیل سایت و اخبار"],["organization","ساختار سازمانی"]);
  // داشبورد هزینه هوش مصنوعی فقط نقش فعال مدیر سامانه (admin) است؛
  // actor.roles در نمای نقش فقط نقش فعال است، پس نقش‌های دیگر آن را نمی‌بینند.
  if (has(["admin","media_manager"])) tabs.push(["ai-usage","هوش مصنوعی و هزینه‌ها"]);
  if (has(["admin","media_manager","development_manager"])) tabs.push(["users","کاربران"]);
  const extra = {analytics:"تحلیل سایت و اخبار",organization:"ساختار سازمانی",telegram:"تلگرام",instagram:"اینستاگرام",assignments:assignmentLabel,sources:"منابع",desks:"بخش‌های خبری",chat:"گفت‌وگو",radar:"رادار خبری",ideas:"سوژه‌ها",articles:"مدیریت مطالب",factcheck:"راستی‌آزمایی",finalapproval:"منتظر تأیید انتشار",editorialreview:"صف مدیر",publication:"تولید خبر",dashboard:"نمای کلی"};
  if (!auditorOnly) for (const code of actor.panelAccess || []) {
    if (extra[code] && !tabs.some(t => t[0] === code)) tabs.push([code, extra[code]]);
  }
  const href = (id, scope) => id === "smart" ? "/panel/workflow/smart" : "/panel/" + id + (scope ? "?scope=" + scope : "");
  const groups = [
    { label: "نمای کلی", items: ["dashboard"] },
    { label: "تولید خبر", items: ["publication","essays","desks"] },
    { label: "صف‌های تحریریه", items: ["articles","ideas","radar","factcheck","finalapproval","editorialreview"] },
    { label: "منابع و پایش", items: ["sources"] },
    { label: assignmentLabel, items: deptUser?[{id:"assignments",label:"ارجاع‌های ورودی و سفارش کار و پیگیری",scope:"reporters"}]:globalAssigner?[{id:"assignments",label:"ارجاع به دپارتمان",scope:"department"},{id:"assignments",label:"ارجاع به خبرنگاران حرفه‌ای و افتخاری و پیگیری",scope:"reporters"}]:[{id:"assignments",label:"مأموریت‌های من و پیگیری ارجاع‌ها",scope:"reporters"}] },
    { label: "ارتباطات و کانال‌ها", items: ["telegram","instagram","chat"] },
    { label: "مدیریت و تحلیل", items: ["analytics","ai-usage","organization","smart"] },
    { label: "حساب و تنظیمات", items: ["account","users"] }
  ];
  const out = [];
  for (const g of groups) {
    const items = [];
    for (const item of g.items) {
      if (typeof item === "string") {
        const tab = tabs.find(t => t[0] === item);
        if (tab) items.push({ label: tab[1], href: href(tab[0]) });
      } else if (tabs.some(t => t[0] === item.id)) items.push({ label: item.label, href: href(item.id, item.scope) });
    }
    if ((deptUser || contributorOnly) && g.label === "حساب و تنظیمات") items.unshift({ label: "ثبت هزینه ایاب‌وذهاب و مأموریت", href: "/panel/finance#my-expense" });
    if (items.length) out.push({ label: g.label, items });
  }
  return out;
}

export async function memberFetch(req, env, actor) {
  const url = new URL(req.url), path = url.pathname, method = req.method;
  if (!path.startsWith("/api/members")) return null;
  const db = env?.DB;
  if (!db) return json({ error: "پایگاه داده در دسترس نیست." }, 503);
  const body = async () => { try { return await req.json(); } catch { return {}; } };
  try {
    if (path === "/api/members/me" && method === "GET") {
      await db.prepare("INSERT OR IGNORE INTO member_profiles(user_id,updated_at) VALUES(?,?)").bind(actor.id, nowIso()).run();
      const row = await memberRow(db, actor.id);
      return json({ ok: true, member: await presentMember(env, actor, row, { includePending: true }),
        is_manager: isManager(actor), can_manage_members: canExportMembers(actor), can_access_finance_management: await canAccessFinanceManagement(db, actor),
        is_finance_manager: (actor.roles || []).includes("finance_manager"), is_development_manager: (actor.roles || []).includes("development_manager"), role_options: actor.roleOptions || [], active_role: actor.activeRole || null, allRoles: actor.allRoles || actor.roles || [], panelAccess: actor.allPanelAccess || actor.panelAccess || [], can_access_editorial: editorialMenuFor(actor).length > 0, editorial_menu: editorialMenuFor(actor),
        can_use_assignments: (actor.roles||[]).some(r=>["admin","media_manager","chief_editor","desk_editor","reporter","provincial_reporter","provincial_coordinator","volunteer_writer","scientific_collaborator"].includes(r)||r.startsWith("dept_")),
        can_assign_reporters: (actor.roles||[]).some(r=>["admin","media_manager","chief_editor","desk_editor"].includes(r)||r.startsWith("dept_")), desks: await deskList(db),
        sensitive_fields_note: "نام فارسی و انگلیسی، نام پدر، شماره ملی و تاریخ تولد فیلد حساس‌اند و تغییرشان پس از تأیید مدیر اعمال می‌شود." });
    }
    if (path === "/api/members/me" && method === "PUT") {
      const r = await updateMemberProfile(env, db, actor, actor.id, await body());
      return json(r.body, r.status);
    }
    const photoPost = path.match(/^\/api\/members\/([^/]+)\/photo$/);
    if (photoPost && method === "POST") {
      const targetId = decodeURIComponent(photoPost[1]) === "me" ? actor.id : decodeURIComponent(photoPost[1]);
      if (targetId !== actor.id && !isManager(actor)) return json({ error: "عکس عضو دیگری را فقط مدیر ارشد می‌تواند ویرایش کند." }, 403);
      const b = await body();
      const mime = clean(b.mime_type, 60), content = clean(b.content_base64, 3000000);
      if (!/^image\/(jpeg|png|webp)$/.test(mime) || !content)
        return json({ error: "عکس باید تصویر JPG یا PNG یا WebP باشد." }, 400);
      let bytes; try { bytes = unb64(content); } catch { return json({ error: "محتوای عکس معتبر نیست." }, 400); }
      if (bytes.length > 1500 * 1024) return json({ error: "حجم عکس حداکثر ۱٫۵ مگابایت است." }, 413);
      await db.prepare("INSERT OR IGNORE INTO member_profiles(user_id,updated_at) VALUES(?,?)").bind(targetId, nowIso()).run();
      await db.prepare("UPDATE member_profiles SET photo_mime=?,photo_base64=?,updated_by=?,updated_at=? WHERE user_id=?")
        .bind(mime, content, actor.id, nowIso(), targetId).run();
      await auditMember(db, actor, "photo_updated", targetId, { mime_type: mime, size_bytes: bytes.length });
      return json({ ok: true, has_photo: true, photo_path: "/api/members/" + targetId + "/photo",
        message: targetId === actor.id ? "عکس شما ذخیره شد." : "عکس عضو ذخیره شد." });
    }
    const photoMatch = path.match(/^\/api\/members\/([^/]+)\/photo$/);
    if (photoMatch && method === "GET") {
      const userId = decodeURIComponent(photoMatch[1]);
      if (!canSeeNational(actor, userId) && !isManager(actor)) return json({ error: "عکس عضو پیدا نشد." }, 404);
      const row = await db.prepare("SELECT photo_mime,photo_base64 FROM member_profiles WHERE user_id=?").bind(userId).first();
      if (!row?.photo_base64) return json({ error: "عکسی ثبت نشده است." }, 404);
      return new Response(unb64(row.photo_base64), { headers: {
        "content-type": row.photo_mime || "image/jpeg", "cache-control": "private, max-age=3600", "x-content-type-options": "nosniff" } });
    }
    if ((path === "/api/members/export.xlsx" || path === "/api/members/export.pdf") && method === "GET") {
      if (!canExportMembers(actor))
        return json({ error: "خروجی مشخصات اعضا فقط برای مدیر ارشد و افراد دارای دسترسی اعطایی پیشخوان اعضاست." }, 403);
      const q = clean(url.searchParams.get("q"), 120);
      const keys = exportColumns(url);
      const items = await memberList(env, actor, db, q);
      const format = path.endsWith(".xlsx") ? "xlsx" : "pdf";
      await auditMember(db, actor, "members_exported", actor.id, { format, columns: keys, rows: items.length, query: q || null });
      if (format === "xlsx") {
        const sheet = [keys.map(k => MEMBER_EXPORT_COLUMNS[k][0]),
          ...items.map(m => keys.map(k => MEMBER_EXPORT_COLUMNS[k][1](m)))];
        return new Response(buildXlsx(sheet), { headers: {
          "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "content-disposition": 'attachment; filename="fasl3-members.xlsx"', "cache-control": "no-store" } });
      }
      return new Response(membersExportHtml(items, keys), { headers: {
        "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
    }
    if (path === "/api/members" && method === "GET") {
      if (!canExportMembers(actor))
        return json({ error: "فهرست اعضا فقط برای مدیر ارشد و افراد دارای دسترسی اعطایی پیشخوان اعضاست." }, 403);
      const q = clean(url.searchParams.get("q"), 120);
      const items = await memberList(env, actor, db, q);
      return json({ ok: true, items, count: items.length,
        can_manage_roles: isManager(actor),
        available_roles: isManager(actor) ? await roleCatalog(db) : [],
        desks: await deskList(db), export_columns: Object.entries(MEMBER_EXPORT_COLUMNS).map(([key, [label]]) => ({ key, label })) });
    }
    const approveMatch = path.match(/^\/api\/members\/([^/]+)\/approve-changes$/);
    if (approveMatch && method === "POST") {
      if (!isManager(actor)) return json({ error: "تأیید تغییر فیلدهای حساس فقط با مدیر ارشد است." }, 403);
      const userId = decodeURIComponent(approveMatch[1]), b = await body();
      const row = await db.prepare("SELECT pending_changes_json FROM member_profiles WHERE user_id=?").bind(userId).first();
      if (!row?.pending_changes_json) return json({ error: "تغییر در انتظار تأییدی برای این عضو نیست." }, 404);
      const pending = JSON.parse(row.pending_changes_json);
      if (b.decision === "reject") {
        await db.prepare("UPDATE member_profiles SET pending_changes_json=NULL,pending_submitted_at=NULL,updated_by=?,updated_at=? WHERE user_id=?")
          .bind(actor.id, nowIso(), userId).run();
        await auditMember(db, actor, "sensitive_changes_rejected", userId, {});
        return json({ ok: true, status: "rejected" });
      }
      await applyPending(db, actor, userId, pending);
      await auditMember(db, actor, "sensitive_changes_approved", userId,
        { fields: Object.keys(pending).filter(k => !k.includes("ciphertext") && !k.includes("_iv")) });
      return json({ ok: true, status: "approved",
        member: await presentMember(env, actor, await memberRow(db, userId), { includePending: true }) });
    }
    const rolesMatch = path.match(/^\/api\/members\/([^/]+)\/roles$/);
    if (rolesMatch && method === "PUT") {
      if (!isManager(actor)) return json({ error: "دادن یا برداشتن نقش فقط با مدیر ارشد است." }, 403);
      const userId = decodeURIComponent(rolesMatch[1]), b = await body();
      const target = await db.prepare("SELECT id,display_name FROM users WHERE id=?").bind(userId).first();
      if (!target) return json({ error: "عضو پیدا نشد." }, 404);
      const codes = Array.isArray(b.roles) ? [...new Set(b.roles.map(x => clean(x, 60)).filter(Boolean))] : [];
      if (!codes.length) return json({ error: "دست‌کم یک نقش برای عضو لازم است." }, 400);
      if (userId === actor.id && !codes.includes("admin"))
        return json({ error: "نمی‌توانید نقش مدیر ارشد خودتان را بردارید." }, 400);
      if (codes.some(c => !MAIN_ROLE_SET.has(c)))
        return json({ error: "فقط نقش‌های اصلی و مهم قابل تخصیص‌اند؛ نقش انتخاب‌شده در فهرست اصلی نیست." }, 400);
      const MANAGER_CODES = ["admin","managing_director","chief_editor","media_manager","finance_manager","auditor"];
      const beforeCodes = ((await rolesByUser(db)).get(userId) || []).map(r => r.code);
      const managerChange = MANAGER_CODES.some(c => codes.includes(c) !== beforeCodes.includes(c));
      if (managerChange && !(actor.roles || []).includes("media_manager"))
        return json({ error: "تعیین نقش مدیران فقط با مدیر رسانه است." }, 403);
      const found = await db.prepare("SELECT id,code,title FROM roles WHERE code IN (" + codes.map(() => "?").join(",") + ")")
        .bind(...codes).all();
      if ((found.results || []).length !== codes.length) return json({ error: "یکی از نقش‌های انتخاب‌شده معتبر نیست." }, 400);
      const before = (await rolesByUser(db)).get(userId) || [];
      if (before.some(r => r.code === "admin") && !codes.includes("admin")) {
        const admins = await db.prepare(`SELECT COUNT(DISTINCT ur.user_id) count FROM user_roles ur
          JOIN roles r ON r.id=ur.role_id JOIN users u ON u.id=ur.user_id
          WHERE r.code='admin' AND u.status='active'`).first();
        if (Number(admins?.count || 0) <= 1)
          return json({ error: "آخرین مدیر ارشد سایت را نمی‌توان از این نقش برداشت." }, 400);
      }
      // نقش‌های فرعی فعلی عضو (بیرون از فهرست اصلی) بی‌صدا حذف نمی‌شوند؛
      // فقط نقش‌های اصلی با انتخاب تازه جایگزین می‌شوند.
      const preserved = before.filter(r => !MAIN_ROLE_SET.has(r.code));
      const statements = [db.prepare(
        "DELETE FROM user_roles WHERE user_id=? AND role_id IN (SELECT id FROM roles WHERE code IN (" +
        MAIN_ROLE_CODES.map(() => "?").join(",") + "))").bind(userId, ...MAIN_ROLE_CODES)];
      for (const role of found.results)
        statements.push(db.prepare("INSERT OR IGNORE INTO user_roles(user_id,role_id) VALUES(?,?)").bind(userId, role.id));
      await db.batch(statements);
      const roles = (await rolesByUser(db)).get(userId) || [];
      await auditMember(db, actor, "roles_changed", userId,
        { before: before.map(r => r.code), after: roles.map(r => r.code) });
      const member = await presentMember(env, actor, await memberRow(db, userId), { includePending: true });
      member.roles = roles;
      const mainTitles = roles.filter(r => MAIN_ROLE_SET.has(r.code)).map(r => r.title);
      return json({ ok: true, roles, member, preserved_roles: preserved,
        message: "نقش ثبت شد: " + target.display_name + " ـ " + mainTitles.join("، ") +
          (preserved.length ? " (نقش‌های فرعی قبلی هم حفظ شدند: " + preserved.map(r => r.title).join("، ") + ")" : "") });
    }
    const positionMatch = path.match(/^\/api\/members\/([^/]+)\/position$/);
    if (positionMatch && method === "POST") {
      if (!isManager(actor)) return json({ error: "ثبت سمت و بخش فقط با مدیر ارشد است." }, 403);
      const userId = decodeURIComponent(positionMatch[1]), b = await body();
      await db.prepare("INSERT OR IGNORE INTO member_profiles(user_id,updated_at) VALUES(?,?)").bind(userId, nowIso()).run();
      await db.prepare("UPDATE member_profiles SET position_title=?,desk_id=?,updated_by=?,updated_at=? WHERE user_id=?")
        .bind(clean(b.position_title, 180) || null, clean(b.desk_id, 100) || null, actor.id, nowIso(), userId).run();
      await db.prepare("UPDATE fin_contributor_profiles SET job_title=COALESCE(?,job_title),desk_id=COALESCE(?,desk_id),updated_at=? WHERE user_id=?")
        .bind(clean(b.position_title, 180) || null, clean(b.desk_id, 100) || null, nowIso(), userId).run();
      await auditMember(db, actor, "position_updated", userId, { position_title: clean(b.position_title, 180) });
      return json({ ok: true, member: await presentMember(env, actor, await memberRow(db, userId)) });
    }
    const cardPrepare = path.match(/^\/api\/members\/([^/]+)\/card\/prepare$/);
    if (cardPrepare && method === "POST") {
      if (!isManager(actor)) return json({ error: "آماده‌سازی کارت شناسایی فقط با مدیر ارشد است." }, 403);
      const userId = decodeURIComponent(cardPrepare[1]);
      await db.prepare("INSERT OR IGNORE INTO member_profiles(user_id,updated_at) VALUES(?,?)").bind(userId, nowIso()).run();
      let row = await memberRow(db, userId);
      if (!row) return json({ error: "عضو پیدا نشد." }, 404);
      if (!row.membership_number) {
        const count = await db.prepare("SELECT COUNT(*) count FROM member_profiles WHERE membership_number IS NOT NULL").first();
        let seq = Number(count?.count || 0) + 1, number = null;
        for (let attempt = 0; attempt < 20 && !number; attempt++, seq++) {
          const candidate = "FASL3-" + String(seq).padStart(4, "0");
          const taken = await db.prepare("SELECT user_id FROM member_profiles WHERE membership_number=?").bind(candidate).first();
          if (!taken) number = candidate;
        }
        await db.prepare("UPDATE member_profiles SET membership_number=? WHERE user_id=? AND membership_number IS NULL")
          .bind(number, userId).run();
        row = await memberRow(db, userId);
      }
      const presented = await presentMember(env, actor, row);
      const status = row.card_status === "issued" ? "issued" : presented.card_ready ? "ready" : "incomplete";
      await db.prepare("UPDATE member_profiles SET card_status=?,card_prepared_at=?,card_prepared_by=?,updated_by=?,updated_at=? WHERE user_id=?")
        .bind(status, nowIso(), actor.id, actor.id, nowIso(), userId).run();
      await auditMember(db, actor, "card_prepared", userId, { membership_number: row.membership_number, card_status: status });
      return json({ ok: true, membership_number: row.membership_number, card_status: status,
        card_missing: presented.card_missing,
        note: "شماره عضویت و وضعیت آماده‌سازی کارت ثبت شد؛ کارت شناسایی هنوز صادر نشده است." });
    }
    const cardPreview = path.match(/^\/api\/members\/([^/]+)\/card\/preview$/);
    if (cardPreview && method === "GET") {
      const userId = decodeURIComponent(cardPreview[1]);
      if (userId !== actor.id && !isManager(actor)) return json({ error: "پیش‌نمایش کارت پیدا نشد." }, 404);
      const row = await memberRow(db, userId);
      if (!row) return json({ error: "عضو پیدا نشد." }, 404);
      const m = await presentMember(env, actor, row);
      const html = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>پیش‌نمایش کارت شناسایی فصل سوم</title>
<style>body{font-family:Tahoma,sans-serif;background:#eef2f7;display:flex;justify-content:center;padding:32px}
.card{width:420px;background:linear-gradient(135deg,#013765,#0b4d86);color:#fff;border-radius:20px;padding:24px;position:relative;overflow:hidden}
.card::after{content:"نمونه ـ صادر نشده";position:absolute;inset:auto -30px 18px auto;transform:rotate(-18deg);background:#daa521;color:#2c2100;padding:4px 44px;font-weight:bold}
h1{font-size:18px;margin:0 0 4px}.muted{color:#cfe0ef;font-size:12px}.row{display:flex;gap:16px;align-items:center;margin-top:16px}
.photo{width:96px;height:96px;border-radius:14px;object-fit:cover;background:#ffffff22;border:2px solid #daa521}
.empty{width:96px;height:96px;border-radius:14px;border:2px dashed #ffffff66;display:flex;align-items:center;justify-content:center;font-size:12px;text-align:center}
table{margin-top:14px;border-collapse:collapse}td{padding:3px 0 3px 14px}</style></head><body>
<div class="card"><h1>پایگاه خبری فصل سوم</h1><div class="muted">کارت شناسایی عضو ـ پیش‌نمایش آماده‌سازی</div>
<div class="row">${m.has_photo ? '<img class="photo" id="card-photo" alt="عکس عضو">' : '<div class="empty">عکس ثبت نشده</div>'}
<div><strong style="font-size:18px">${esc(m.display_name)}</strong>${m.full_name_en ? `<div dir="ltr" style="text-align:right">${esc(m.full_name_en)}</div>` : ""}<div>${esc(m.display_title || "سمت ثبت نشده")}</div>
<div class="muted">شماره عضویت: ${m.membership_number || "هنوز اختصاص نیافته"}</div></div></div>
<table><tr><td>شماره ملی</td><td>${m.national_code_masked || "ثبت نشده"}</td></tr>
<tr><td>تاریخ تولد</td><td>${m.birth_date_jalali || "ثبت نشده"}</td></tr>
<tr><td>تلفن همراه</td><td>${m.mobile || "ثبت نشده"}</td></tr>
<tr><td>وضعیت همکاری</td><td>${esc(m.employment_label)}</td></tr>
<tr><td>وضعیت کارت</td><td>${esc(m.card_status_label)}</td></tr></table></div>
<script>var t=null;try{t=sessionStorage.getItem("t")}catch(e){}
var img=document.getElementById("card-photo");
if(img)fetch("${m.photo_path || ""}",{credentials:"same-origin",headers:t?{Authorization:"Bearer "+t}:{}}).then(function(r){return r.blob()}).then(function(b){img.src=URL.createObjectURL(b)});</script>
</body></html>`;
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    }

    const ibanMatch = path.match(/^\/api\/members\/([^/]+)\/iban$/);
    if (ibanMatch && method === "POST") {
      const targetId = decodeURIComponent(ibanMatch[1]) === "me" ? actor.id : decodeURIComponent(ibanMatch[1]);
      if (targetId !== actor.id && !isManager(actor))
        return json({ error: "شبای عضو دیگری را فقط مدیر ارشد می‌تواند ثبت یا ویرایش کند." }, 403);
      const iban = validIban((await body()).iban);
      if (!iban) return json({ error: "شماره شبا معتبر نیست؛ شبای ۲۶ نویسه‌ای با پیشوند IR وارد کنید." }, 400);
      const encrypted = await encryptText(env, iban);
      if (!encrypted) return json({ error: "ثبت امن این مشخصات فعلاً ممکن نیست؛ لطفاً به مدیر ارشد اطلاع دهید." }, 503);
      const masked = "IR** **** **** **** **** " + iban.slice(-4);
      await db.prepare(`INSERT INTO fin_bank_vault(user_id,iban_ciphertext,iban_iv,iban_masked,iban_last4,bank_code,updated_at)
        VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET iban_ciphertext=excluded.iban_ciphertext,iban_iv=excluded.iban_iv,
        iban_masked=excluded.iban_masked,iban_last4=excluded.iban_last4,bank_code=excluded.bank_code,verified_at=NULL,verified_by=NULL,updated_at=excluded.updated_at`)
        .bind(targetId, encrypted.ciphertext, encrypted.iv, masked, iban.slice(-4), iban.slice(4, 7), nowIso()).run();
      await auditMember(db, actor, "iban_updated", targetId, { iban_masked: masked });
      return json({ ok: true, iban_masked: masked, verification_required: true,
        message: "شبا به‌صورت امن ثبت شد و در انتظار تأیید مستقل مدیر مالی است." });
    }
    const editMatch = path.match(/^\/api\/members\/([^/]+)$/);
    if (editMatch && method === "PUT") {
      const targetId = decodeURIComponent(editMatch[1]);
      if (targetId !== actor.id && !isManager(actor))
        return json({ error: "مشخصات عضو دیگری را فقط مدیر ارشد می‌تواند ویرایش کند." }, 403);
      const r = await updateMemberProfile(env, db, actor, targetId, await body());
      return json(r.body, r.status);
    }
    const memberMatch = path.match(/^\/api\/members\/([^/]+)$/);
    if (memberMatch && method === "GET") {
      const userId = decodeURIComponent(memberMatch[1]);
      if (userId !== actor.id && !hasMembersAccess(actor))
        return json({ error: "مشخصات عضو پیدا نشد." }, 404);
      const row = await memberRow(db, userId);
      if (!row) return json({ error: "عضو پیدا نشد." }, 404);
      return json({ ok: true, member: await presentMember(env, actor, row, { includePending: true }) });
    }
    return json({ error: "مسیر پیشخوان اعضا پیدا نشد." }, 404);
  } catch (error) {
    console.error("Member API failure", String(error?.message || error).slice(0, 300));
    return json({ error: "خطای داخلی در پیشخوان اعضا رخ داد." }, 500);
  }
}
async function applyPending(db, actor, userId, pending) {
  if (pending.display_name) {
    await db.prepare("UPDATE users SET display_name=?,updated_at=? WHERE id=?")
      .bind(pending.display_name, nowIso(), userId).run();
  }
  await db.prepare(`UPDATE member_profiles SET
    father_name=COALESCE(?,father_name),first_name_en=COALESCE(?,first_name_en),last_name_en=COALESCE(?,last_name_en),birth_date=COALESCE(?,birth_date),
    national_code_masked=COALESCE(?,national_code_masked),national_code_hash=COALESCE(?,national_code_hash),
    national_code_ciphertext=COALESCE(?,national_code_ciphertext),national_code_iv=COALESCE(?,national_code_iv),
    pending_changes_json=NULL,pending_submitted_at=NULL,updated_by=?,updated_at=? WHERE user_id=?`)
    .bind(pending.father_name || null, pending.first_name_en || null, pending.last_name_en || null, pending.birth_date || null, pending.national_code_masked || null,
      pending.national_code_hash || null, pending.national_code_ciphertext || null, pending.national_code_iv || null,
      actor.id, nowIso(), userId).run();
  if (pending.national_code_masked) {
    try {
      await db.prepare(`UPDATE fin_contributor_profiles SET national_code_masked=?,national_code_hash=?,updated_at=? WHERE user_id=?`)
        .bind(pending.national_code_masked, pending.national_code_hash || null, nowIso(), userId).run();
    } catch {}
  }
}

export const MEMBER_PANEL_HTML = String.raw`<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>پیشخوان اعضای فصل سوم</title>
<style>
@font-face{font-family:"Vazirmatn";src:url("/fonts/Vazirmatn.ttf") format("truetype");font-weight:100 900;font-display:swap}
:root{--blue:#013765;--gold:#daa521;--line:#dbe4ef;--muted:#64748c;--ink:#16283f}
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;background:#eef2f7;color:var(--ink);font:14px/1.9 Vazirmatn,Tahoma,sans-serif;overflow-x:hidden}
header{background:linear-gradient(135deg,#01294e,var(--blue));color:#fff;padding:20px max(16px,calc((100vw - 1120px)/2));border-bottom:3px solid var(--gold);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center}
h1{font-size:21px;margin:0}header p{margin:2px 0 0;color:#cfe0ef;font-size:12.5px}#role-switch{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700}#role-switch select{min-height:46px;border-radius:12px;padding:8px 12px;border:1px solid #ffffff55;background:#ffffff1a;color:#fff}#role-switch option{color:#17263d}@media(max-width:700px){#role-switch{width:100%}#role-switch select{flex:1}}
main{max-width:1120px;margin:18px auto;padding:0 14px 44px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;margin-bottom:14px;box-shadow:0 4px 18px #0137650f}
.card h2{font-size:16px;margin:0 0 12px;color:var(--blue)}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px}
label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--muted);font-weight:600}
input,textarea,select{width:100%;border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-height:44px;font:inherit;background:#fff;color:var(--ink)}
textarea{min-height:76px}.span2{grid-column:1/-1}
button,.btn{border:1px solid var(--line);border-radius:11px;padding:9px 15px;min-height:42px;background:#fff;color:var(--blue);font:inherit;font-weight:700;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}
button.primary{background:var(--gold);border-color:var(--gold);color:#2c2100}
.notice:empty{display:none}.notice{padding:11px 15px;border:1px solid #ecd9a8;background:#fbf3dd;border-radius:13px;margin-bottom:14px;font-size:13px}
.muted{color:var(--muted);font-size:12.5px}.welcome-panel .muted,.welcome-panel label,.acc.open .acc-body .muted,.acc.open .acc-body label{color:#334e68}.member-head{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.photo{width:112px;height:112px;border-radius:18px;object-fit:cover;background:#e7edf5;border:2px solid var(--gold)}
.photo-empty{width:112px;height:112px;border-radius:18px;background:#e7edf5;border:2px dashed var(--line);display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:12px;text-align:center;padding:8px}
.badge{display:inline-block;border-radius:999px;background:#eef3f8;color:#31506b;padding:2px 10px;font-size:11.5px;font-weight:700}
.badge.gold{background:#e7f4ec;color:#1e7a4c}.badge.warn{background:#fbf3dd;color:#76551c}
.acc{padding:0}.acc h2{margin:0}
.acc-head{width:100%;border:0;border-radius:16px;background:#fff;justify-content:space-between;padding:15px 18px;min-height:54px;font-size:15px;color:var(--blue);text-align:right}
.acc-head:hover{background:#f2f6fb}.acc-head .chev{transition:transform .2s;color:var(--gold);font-size:18px}
.acc.open .acc-head{background:var(--gold);color:#2c2100;box-shadow:inset 0 -3px 0 #b98a12}

.acc-body{padding:16px 18px 18px}.acc.open .acc-body{background:#e8f1fb;border-top:2px solid #9fc3ee;border-radius:0 0 16px 16px}
.cal-wrap{position:relative}
.cal-pop{position:absolute;inset-inline:0;top:calc(100% + 6px);z-index:30;background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 14px 34px #0137652b;padding:12px}
.cal-head{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.cal-head select{width:100%;border:1px solid var(--line);border-radius:10px;padding:9px;min-height:44px;font:inherit;background:#fff}
.cal-days{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.cal-days button{min-height:42px;padding:4px 0;border-radius:9px;font-size:13px}
.cal-days button.sel{background:var(--blue);color:#fff;border-color:var(--blue)}
.cal-week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;text-align:center;color:var(--muted);font-size:11px;margin-bottom:5px}
.member-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.member-item{border:1px solid var(--line);border-radius:14px;padding:14px;background:#fbfcfe;min-width:0}
.member-item-head{display:flex;gap:12px;align-items:center;margin-bottom:8px}
.member-item-head .thumb{width:52px;height:52px;flex:0 0 auto}
.member-name{font-size:16px;font-weight:800;color:var(--blue);overflow-wrap:anywhere}
.member-title{color:var(--muted);font-size:12.5px;overflow-wrap:anywhere}
.member-rows{display:grid;gap:6px;margin:10px 0}
.member-row{display:grid;grid-template-columns:96px minmax(0,1fr);gap:10px;align-items:start;font-size:13px}
.member-row .k{color:var(--muted);font-weight:700}
.member-row .v{min-width:0;overflow-wrap:anywhere}
.member-row .v.email{direction:ltr;text-align:right;word-break:break-all}
.member-roles{margin:10px 0;border:1px solid var(--line);border-radius:12px;padding:10px;background:#f2f6fb}
.member-roles-title{font-weight:800;color:var(--blue);font-size:13px;margin-bottom:6px}
.role-chips{display:flex;flex-wrap:wrap;gap:6px}.role-chips .badge{background:#fff;border:1px solid #b9cfe6;color:var(--blue)}
.member-roles details{margin-top:10px}.member-roles summary{cursor:pointer;min-height:44px;display:flex;align-items:center;justify-content:center;background:var(--blue);color:#fff;border-radius:10px;font-weight:800;padding:8px 12px;list-style:none}
.member-roles summary::-webkit-details-marker{display:none}
.role-options{display:grid;grid-template-columns:1fr;gap:7px;margin:10px 0}
.role-options label{flex-direction:row;align-items:center;gap:8px;color:var(--ink);font-weight:600;background:#fff;border:1px solid var(--line);border-radius:10px;padding:9px 10px;min-height:44px;overflow-wrap:anywhere}
.role-options input{width:20px;height:20px;min-height:auto;flex:0 0 auto}
.member-roles .save-roles{width:100%;min-height:48px}
@media(min-width:701px){.role-options{grid-template-columns:1fr 1fr}}
.member-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
.member-actions button{min-height:48px;padding:8px 6px;font-size:13px;line-height:1.6}
.member-actions button.wide{grid-column:1/-1}
.export-cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0}
.export-cols label{flex-direction:row;align-items:center;gap:7px;font-weight:600;color:var(--ink);border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-height:44px;background:#fbfcfe;overflow-wrap:anywhere}
.export-cols input{width:18px;height:18px;min-height:auto;flex:0 0 auto}
.export-actions{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.export-actions button{min-height:48px}
#search-form,#export-search-form{grid-template-columns:minmax(0,1fr) auto;align-items:end}
#search-form button,#export-search-form button{min-height:48px;padding-inline:22px}
.welcome{background:linear-gradient(135deg,#01294e,var(--blue));color:#fff;border:0;border-bottom:3px solid var(--gold);text-align:center}.welcome .member-head{flex-direction:column;align-items:center;justify-content:center;text-align:center}.welcome h2,.welcome .muted,.welcome-missing{text-align:center}
.welcome h2{color:#fff;font-size:19px;margin:0 0 2px}.welcome .muted{color:#cfe0ef}
.welcome .photo{width:84px;height:84px;aspect-ratio:1;border-radius:50%;display:block;object-fit:cover;object-position:center}
.welcome .photo-empty{width:84px;height:84px;border-radius:50%;background:#ffffff22;border-color:#ffffff55;color:#fff}
.welcome-steps{display:grid;grid-template-columns:1fr;gap:9px;margin-top:14px}.welcome-group>summary{list-style:none;cursor:pointer;min-height:50px;display:flex;align-items:center;justify-content:center;background:#fff;color:var(--blue);border:1px solid #fff;border-radius:12px;font-weight:800;padding:10px 12px}.welcome-group>summary::-webkit-details-marker{display:none}.welcome-group[open]>summary{background:var(--gold);border-color:var(--gold);color:#2c2100}.welcome-sub{display:grid;gap:8px;margin-top:8px}.welcome-steps .welcome-sub a,.welcome-steps .welcome-sub button{background:#dbeafe;color:#0b3d66;border:1px solid #93c5fd}.welcome-steps .welcome-sub a.active,.welcome-steps .welcome-sub button.active{background:#2563eb;border-color:#2563eb;color:#fff}
.welcome-group>summary{position:relative;padding-inline-end:38px}.welcome-group>summary::after{content:"＋";position:absolute;inset-inline-end:14px;font-weight:800}.welcome-group[open]>summary::after{content:"−"}.member-roles summary{position:relative}.member-roles summary::after{content:"＋";margin-inline-start:8px}.member-roles details[open] summary::after{content:"−"}.welcome-steps>a.welcome-direct{font-weight:800;border:1px solid #fff;border-radius:12px}
.welcome-steps a,.welcome-steps button{min-height:50px;text-align:center;line-height:1.7;background:#fff;color:var(--blue)}.welcome-steps a.active,.welcome-steps button.active{background:var(--gold);border-color:var(--gold);color:#2c2100}
.subpage-back{display:inline-flex;align-items:center;justify-content:center;min-height:56px;min-width:180px;padding:14px 30px;margin:0 0 14px;font-size:16px;font-weight:800;border-radius:14px;background:#fff;color:var(--blue);border:2px solid #9fc3ee;cursor:pointer;text-align:center}@media(max-width:650px){.subpage-back{width:100%;min-height:58px}}.members-page{padding:18px}.members-page>h2{font-size:17px;margin:0 0 14px}.members-page h3{margin:18px 0 6px;color:var(--blue);font-size:14px}.welcome-steps>button.members-heading{min-height:50px;width:100%}.welcome-steps>button.members-heading.active{background:var(--gold);border-color:var(--gold);color:#2c2100}.welcome-panel{background:#e8f1fb;border:2px solid #9fc3ee;color:#17324f;border-radius:14px;padding:16px;margin-top:14px;text-align:right}.welcome-panel h3{margin:0 0 10px;color:var(--blue);font-size:16px}.welcome-missing{margin-top:12px;background:#ffffff1a;border:1px solid #ffffff33;border-radius:12px;padding:10px 13px;font-size:13px}
@media(max-width:700px){.welcome-steps{grid-template-columns:1fr}.welcome .member-head{flex-direction:column;text-align:center;justify-content:center}}
.thumb{width:44px;height:44px;border-radius:10px;object-fit:cover;background:#e7edf5}
@media(max-width:700px){input,textarea,select{font-size:16px}.grid,form,.member-list{grid-template-columns:1fr}.span2{grid-column:auto}main{padding:0 10px 40px}.card{padding:14px}.member-row{grid-template-columns:88px minmax(0,1fr)}.export-cols{grid-template-columns:1fr 1fr}#search-form,#export-search-form{grid-template-columns:1fr}#search-form button,#export-search-form button{width:100%}}
@media(max-width:420px){.member-actions{grid-template-columns:1fr 1fr}.member-actions button:last-child:nth-child(odd){grid-column:1/-1}}
${PANEL_HEADER_CSS}
.menu-categories{display:grid;grid-template-columns:1fr;gap:16px;margin-top:16px;text-align:right}.menu-category{background:#ffffff14;border:1px solid #ffffff33;border-radius:16px;padding:14px}.menu-category>h3{margin:0 0 12px;color:#fff;font-size:17px;text-align:center}.menu-category .welcome-steps{margin-top:0}@media(min-width:900px){.menu-categories{grid-template-columns:1fr 1fr;align-items:start}}
</style></head><body>
${panelHeader("پیشخوان اعضای فصل سوم","مشخصات کامل، سمت، عکس و شبای هر عضو",'<div id="role-switch"></div>')}
<main><div id="notice" class="notice">در حال بارگذاری مشخصات شما…</div><section id="content"></section></main>
<script>
(function(){
"use strict";
var root=document.getElementById("content"),notice=document.getElementById("notice"),token=null,activeRole=null,me=null;
try{token=sessionStorage.getItem("t");activeRole=localStorage.getItem("fasl3-active-role")||sessionStorage.getItem("active-role")}catch(e){}
function setActiveRole(v){activeRole=v||null;try{if(activeRole){localStorage.setItem("fasl3-active-role",activeRole);sessionStorage.setItem("active-role",activeRole)}else{localStorage.removeItem("fasl3-active-role");sessionStorage.removeItem("active-role")}}catch(e){}}
function broadcastSession(kind){try{localStorage.setItem("fasl3-session-event",JSON.stringify({kind:kind,role:activeRole,at:Date.now()}))}catch(e){}}
window.addEventListener("storage",function(e){if(e.key==="fasl3-active-role"&&(e.newValue||null)!==activeRole)window.location.reload();if(e.key==="fasl3-session-event"&&e.newValue){try{var ev=JSON.parse(e.newValue);if(ev.kind==="logout"){try{sessionStorage.removeItem("t");sessionStorage.removeItem("active-role")}catch(err){}window.location.assign("/panel")}else if(ev.kind==="login"&&!me)window.location.reload()}catch(err){}}});
function authHeaders(extra){var headers=Object.assign({},extra||{});if(token)headers.Authorization="Bearer "+token;if(activeRole)headers["x-active-role"]=activeRole;return headers}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fa(v){return String(v==null?"":v).replace(/[0-9]/g,function(d){return "۰۱۲۳۴۵۶۷۸۹"[Number(d)]})}
function api(path,method,body){var headers=authHeaders({"Content-Type":"application/json"});
 var ctrl=window.AbortController?new AbortController():null;var timer=ctrl?setTimeout(function(){ctrl.abort()},15000):null;
 return fetch(path,{method:method||"GET",credentials:"same-origin",cache:"no-store",headers:headers,signal:ctrl?ctrl.signal:undefined,body:body?JSON.stringify(body):undefined}).then(function(r){
  return r.json().catch(function(){return {}}).then(function(d){if(!r.ok){var e=new Error(d.error||"خطا در دریافت اطلاعات");e.status=r.status;throw e}return d})}).catch(function(e){if(e&&e.name==="AbortError")throw new Error("پاسخ سامانه دیر شد؛ اتصال اینترنت را بررسی و دوباره تلاش کنید.");throw e}).then(function(d){if(timer)clearTimeout(timer);return d},function(e){if(timer)clearTimeout(timer);throw e})}
function showError(e){notice.textContent=e.message||"خطای نامشخص"}
function showLoadError(e){showError(e);root.innerHTML='<div class="card empty"><p>'+esc(e.message||"بارگذاری انجام نشد.")+'</p><button type="button" class="primary" data-action="retry-load" style="min-height:50px;padding:12px 28px">تلاش دوباره</button></div>'}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest('button[data-action="retry-load"]');if(b){b.disabled=true;b.textContent="در حال تلاش دوباره…";load()}});
function logout(){fetch("/api/auth/logout",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:"{}"}).catch(function(){}).then(function(){try{sessionStorage.removeItem("t")}catch(e){}setActiveRole(null);broadcastSession("logout");token=null;window.location.assign("/panel")})}
var openCard=null,openPanel=null,editingMember=null;
function card(title,body){var isOpen=openCard===title;return '<section class="card acc'+(isOpen?' open':'')+'"><h2><button type="button" class="acc-head" data-acc="'+esc(title)+'" aria-expanded="'+isOpen+'"><span>'+esc(title)+'</span><span class="chev" aria-hidden="true">'+(isOpen?'−':'＋')+'</span></button></h2><div class="acc-body"'+(isOpen?'':' hidden')+'>'+body+'</div></section>'}
function applyMemberSubpage(){var back=document.createElement("button");back.type="button";back.className="subpage-back";back.dataset.action="member-subpage-back";back.textContent="بازگشت به سربرگ‌های پیشخوان";if(openPanel){var panel=document.getElementById(openPanel==="photo"?"photo-card":openPanel==="iban"?"iban-card":"profile-panel");var welcome=root.querySelector(".welcome");if(welcome)Array.prototype.forEach.call(welcome.children,function(child){if(child!==panel)child.hidden=true});var list=root.querySelector(".acc");if(list)list.hidden=true;if(panel)panel.insertBefore(back,panel.firstChild);return}if(openCard){var welcome2=root.querySelector(".welcome");if(welcome2)welcome2.hidden=true;root.insertBefore(back,root.firstChild)}}
function loadPhoto(img,path){if(!img||!path)return;fetch(path,{credentials:"same-origin",cache:"no-store",headers:authHeaders()}).then(function(r){if(!r.ok||!(r.headers.get("content-type")||"").startsWith("image/"))throw new Error("photo");return r.blob()}).then(function(b){var url=URL.createObjectURL(b);img.onload=function(){img.hidden=false};img.onerror=function(){img.hidden=true;URL.revokeObjectURL(url)};img.src=url}).catch(function(){img.hidden=true})}
function respectfulTitle(t){t=String(t||"عضو فصل سوم").trim();return t.indexOf("محترم")>-1?t:t+" محترم"}
function renderRoleSwitch(){var el=document.getElementById("role-switch");if(window.renderPanelAccessNav)window.renderPanelAccessNav();if(!el||!me)return;var opts=me.role_options||[];if(opts.length<2){el.innerHTML=opts.length?'<span class="active-role-label">نقش فعال: '+esc(respectfulTitle(opts[0].title))+'</span>':"";return}el.innerHTML='<label for="active-role-select">تغییر نقش:</label><select id="active-role-select" aria-label="تغییر نقش فعال">'+opts.map(function(o){return '<option value="'+esc(o.code)+'"'+(o.code===activeRole?' selected':'')+'>'+esc(o.title)+'</option>'}).join("")+'</select>';document.getElementById("active-role-select").addEventListener("change",function(e){setActiveRole(e.target.value);broadcastSession("role");openCard=null;openPanel=null;load()})}
function render(){
 renderRoleSwitch();
 var m=me.member;
 var photo=m.has_photo?'<img class="photo" id="my-photo" alt="عکس عضو">':'<div class="photo-empty">عکس ثبت نشده است</div>';
 var pending=m.pending_changes?'<p><span class="badge warn">تغییر فیلدهای حساس در انتظار تأیید مدیر است</span></p>':"";
 var missing=[];
 if(!m.has_photo)missing.push("عکس");
 if(!m.iban_masked)missing.push("شماره شبا");
 if(!m.mobile)missing.push("تلفن همراه");
 if(!m.national_code_masked)missing.push("شماره ملی");
 if(!(m.first_name_en&&m.last_name_en))missing.push("نام و نام خانوادگی انگلیسی");
 if(!m.father_name)missing.push("نام پدر");
 if(!m.gender)missing.push("جنسیت");
 if(!m.birth_date_jalali)missing.push("تاریخ تولد");
 if(!m.address)missing.push("نشانی");

 var profilePanel='<div class="welcome-panel" id="profile-panel"'+(openPanel==="profile"?'':' hidden')+'><h3>مشخصات من</h3><p class="notice sensitive-note">'+esc(me.sensitive_fields_note||"نام فارسی و انگلیسی، نام پدر، شماره ملی و تاریخ تولد فیلد حساس‌اند و تغییرشان پس از تأیید مدیر اعمال می‌شود.")+'</p>'+pending+
 '<form id="profile-form">'+
 '<label>نام و نام خانوادگی<input name="display_name" value="'+esc(m.display_name)+'" required></label>'+
 '<label>نام (انگلیسی)<input name="first_name_en" dir="ltr" value="'+esc(m.first_name_en||"")+'" placeholder="نام به انگلیسی"></label>'+
 '<label>نام خانوادگی (انگلیسی)<input name="last_name_en" dir="ltr" value="'+esc(m.last_name_en||"")+'" placeholder="نام خانوادگی به انگلیسی"></label>'+
 '<label>نام پدر<input name="father_name" value="'+esc(m.father_name||"")+'"></label>'+
 '<label>جنسیت<select name="gender"><option value="">انتخاب کنید</option><option value="male"'+(m.gender==="male"?' selected':'')+'>آقا</option><option value="female"'+(m.gender==="female"?' selected':'')+'>خانم</option></select></label>'+
 '<label>شماره ملی<input name="national_code" dir="ltr" inputmode="numeric" value="'+esc(m.national_code||"")+'" placeholder="'+esc(m.national_code_masked||"")+'"></label>'+
 '<label>تاریخ تولد (شمسی)<span class="cal-wrap"><input name="birth_date_jalali" id="birth-input" dir="ltr" readonly placeholder="از تقویم انتخاب کنید" value="'+esc(m.birth_date_jalali||"")+'"><button type="button" data-cal="toggle" style="width:100%;margin-top:6px">انتخاب از تقویم شمسی</button><span id="birth-cal"></span></span></label>'+
 '<label>تلفن همراه<input name="mobile" dir="ltr" inputmode="tel" value="'+esc(m.mobile||"")+'" placeholder="09xxxxxxxxx"></label>'+
 '<label>تلفن ثابت<input name="phone" dir="ltr" inputmode="tel" value="'+esc(m.phone||"")+'"></label>'+
 '<label>ایمیل<input name="email" dir="ltr" value="'+esc(m.email)+'"'+(me.is_manager?'':' readonly')+'></label>'+
 '<label>سمت<input name="position_title" value="'+esc(m.position_title||"")+'"'+(me.is_manager?'':' readonly')+'></label>'+
 '<label>بخش<select name="desk_id"'+(me.is_manager?'':' disabled')+'><option value="">بدون بخش</option>'+(me.desks||[]).map(function(d){return '<option value="'+esc(d.id)+'"'+(d.id===m.desk_id?' selected':'')+'>'+esc(d.title)+'</option>'}).join("")+'</select></label>'+
 '<label>وضعیت همکاری<select name="employment_status"'+(me.is_manager?'':' disabled')+'>'+[["honorary","همکار افتخاری"],["paid","خبرنگار مشمول حق‌الزحمه"],["employee","کارکنان فصل سوم"]].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===m.employment_status?' selected':'')+'>'+o[1]+'</option>'}).join("")+'</select></label>'+
 (me.is_manager?'<label class="span2">مستند مصوبه مشمول حق‌الزحمه یا حقوق (در صورت تغییر وضعیت)<input name="employment_approval_ref" placeholder="شماره یا تاریخ مصوبه"></label>':'')+
 '<label class="span2">نشانی<textarea name="address">'+esc(m.address||"")+'</textarea></label>'+
 '<button class="primary span2" type="submit">ذخیره مشخصات</button></form>'+
 '<p class="muted">شماره ملی رمزنگاری‌شده و ماسک‌شده نگه داشته می‌شود و فقط برای خودتان، مدیر ارشد و افراد دارای دسترسی اعطایی پیشخوان اعضا قابل مشاهده است.</p></div>';
 var photoPanel='<div class="welcome-panel" id="photo-card"'+(openPanel==="photo"?'':' hidden')+'><h3>عکس من</h3><form id="photo-form"><div id="photo-preview-wrap" style="text-align:center;margin-bottom:10px">'+(m.has_photo?'<img class="photo" id="photo-preview" alt="پیش‌نمایش عکس">':'<div class="photo-empty" id="photo-preview-empty" style="margin:auto">هنوز عکسی انتخاب نشده است</div>')+'</div><label class="btn primary span2" style="cursor:pointer">انتخاب عکس از گوشی<input name="file" id="photo-file" type="file" accept="image/*,.heic,.heif" style="display:none"></label><div id="photo-status" class="muted" style="text-align:center"></div><button class="primary span2" type="submit" id="photo-save">ذخیره عکس</button></form><p class="muted">از گوشی عکس انتخاب کنید؛ پیش‌نمایش نشان داده می‌شود و عکس پیش از ذخیره خودکار کوچک و به JPG تبدیل می‌شود. فقط برای خودتان و مدیران مجاز قابل مشاهده است.</p></div>';
 var ibanPanel='<div class="welcome-panel" id="iban-card"'+(openPanel==="iban"?'':' hidden')+'><h3>شبای بانکی من</h3><p>'+(m.iban_masked?'شبای ثبت‌شده: <span dir="ltr">'+esc(m.iban_masked)+'</span> ـ '+(m.iban_verified?'<span class="badge gold">تأییدشده</span>':'<span class="badge warn">در انتظار تأیید مستقل مدیر مالی</span>'):"شبایی ثبت نشده است.")+'</p>'+
 '<form id="iban-form"><label class="span2">شماره شبا (با IR شروع می‌شود)<input name="iban" dir="ltr" inputmode="text" autocomplete="off" placeholder="IR00 0000 0000 0000 0000 0000 00" required></label><button class="primary span2" type="submit">ثبت یا ویرایش شبا</button></form>'+
 '<p class="muted">'+esc(m.iban_note)+' شبا با اعتبارسنجی و به‌صورت رمزنگاری‌شده در خزانه نگه داشته و فقط ماسک‌شده نمایش داده می‌شود؛ ویرایش شبا تأیید قبلی را باطل می‌کند و تأیید مستقل تازه می‌خواهد.</p></div>';
 var tehranHour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tehran',hour:'numeric',hourCycle:'h23'}).format(new Date()));var timeGreeting=tehranHour>=5&&tehranHour<12?'صبح بخیر':tehranHour>=12&&tehranHour<19?'عصر بخیر':'شب بخیر';
 var selectedRole=(me.role_options||[]).find(function(o){return o.code===activeRole});var selectedRoleTitle=respectfulTitle(selectedRole?selectedRole.title:(m.display_title||"عضو فصل سوم"));var financeSections=me.can_access_finance_management?[["summary","مدیریت مالی ـ نمای کلی"],["royalties","حق‌التحریر"],["payments","پرداخت‌ها"],["staff","خبرنگاران و کارکنان"],["records","بودجه و اسناد"],["rates","نرخ‌نامه"],["disputes","اعتراض‌ها"],["admin","پروفایل و اسناد مالی"],["reports","گزارش محرمانه مالی"],["permissions","مجوزهای مالی"]]:[];
 var hasFinanceGroup=Boolean(me.can_access_finance_management);
 var financeGroupNo=hasFinanceGroup?3:null,membersGroupNo=me.can_manage_members?(hasFinanceGroup?4:3):null,exportGroupNo=me.can_manage_members?membersGroupNo+1:null,ticketGroupNo=(exportGroupNo||membersGroupNo||financeGroupNo||2)+1,logoutGroupNo=ticketGroupNo+1;
 var editorialGroups=me.editorial_menu||[];
 var editorialMenu=editorialGroups.map(function(g,gi){if(g.items.length===1)return '<a class="btn welcome-direct" href="'+esc(g.items[0].href)+'">'+fa(gi+1)+'. '+esc(g.items[0].label)+'</a>';return '<details class="welcome-group"><summary>'+fa(gi+1)+'. '+esc(g.label)+'</summary><div class="welcome-sub">'+g.items.map(function(x,i){return '<a class="btn" href="'+esc(x.href)+'">'+fa(gi+1)+'-'+fa(i+1)+'. '+esc(x.label)+'</a>'}).join("")+'</div></details>'}).join("");
 var financeLinks=financeSections.map(function(x,i){return '<a class="btn" href="/panel/finance#'+x[0]+'">'+fa(financeGroupNo)+'-'+fa(i+1)+'. '+x[1]+'</a>'}).join("");
 var welcome='<section class="card welcome"><div class="member-head">'+photo+'<div>'+
 '<h2>'+esc(m.greeting_name||m.display_name)+'، '+timeGreeting+'</h2>'+
  '<div class="muted">'+esc(selectedRoleTitle)+' ـ '+esc(m.employment_label)+'؛ از اینجا مشخصاتتان را کامل کنید، مطالب و مبالغ و فیش‌هایتان را ببینید و درخواست هزینه ثبت کنید.</div>'+
 '</div></div>'+
 (missing.length?'<div class="welcome-missing"><strong>اقلام ناقص شما:</strong> '+esc(missing.join("، "))+' ـ برای تکمیل، از پیوندهای زیر شروع کنید.</div>'
  :'<div class="welcome-missing">مشخصات اصلی شما کامل است؛ سپاس از همراهی‌تان با فصل سوم.</div>')+
 '<div class="menu-categories"><section class="menu-category" aria-label="دسته پیشخوان من"><h3>پیشخوان من</h3><nav class="welcome-steps" aria-label="سربرگ‌های پیشخوان">'+
  '<details class="welcome-group"'+(openPanel?' open':'')+'><summary>۱. مشخصات من</summary><div class="welcome-sub">'+
  '<button type="button" class="'+(openPanel==="profile"?'active':'')+'" data-action="edit-my-profile">۱-۱. ویرایش مشخصات من</button>'+
  '<button type="button" class="'+(openPanel==="photo"?'active':'')+'" data-action="goto-photo">۱-۲. بارگذاری عکس</button>'+
  '<button type="button" class="'+(openPanel==="iban"?'active':'')+'" data-action="goto-iban">۱-۳. ثبت یا ویرایش شبا</button></div></details>'+
  '<details class="welcome-group"><summary>۲. مالی من</summary><div class="welcome-sub">'+
  '<a class="btn" href="/panel/finance#my-articles">۲-۱. مطالب و مبالغ و فیش‌های من</a>'+
  '<a class="btn" href="/panel/finance#my-expense">۲-۲. ثبت هزینه ایاب‌وذهاب و مأموریت</a></div></details>'+
  (hasFinanceGroup?'<details class="welcome-group"><summary>'+fa(financeGroupNo)+'. مدیریت مالی</summary><div class="welcome-sub">'+financeLinks+'</div></details>':'')+
  (me.can_manage_members?'<button type="button" class="members-heading'+(openCard==="فهرست همه اعضای فصل سوم"?' active':'')+'" data-action="open-members-list">'+fa(membersGroupNo)+'. فهرست همه اعضای فصل سوم</button>':'')+
  (me.can_manage_members?'<button type="button" class="members-heading'+(openCard==="خروجی مشخصات اعضا"?' active':'')+'" data-action="open-members-export">'+fa(exportGroupNo)+'. خروجی مشخصات اعضا</button>':'')+
  '<a class="btn welcome-direct" href="/panel/tickets">'+fa(ticketGroupNo)+'. تیکتینگ</a>'+
  '</nav></section>'+
  (editorialMenu?'<section class="menu-category" aria-label="دسته بخش تحریریه"><h3>بخش تحریریه</h3><nav class="welcome-steps" aria-label="سربرگ‌های تحریریه">'+editorialMenu+'</nav></section>':'')+
  '</div><nav class="welcome-steps" style="margin-top:14px"><button type="button" data-action="logout">'+fa(logoutGroupNo)+'. خروج</button></nav>'+profilePanel+photoPanel+ibanPanel+'</section>';
 if(editingMember){root.innerHTML='<section class="card members-page" id="member-editor-page"><button type="button" class="subpage-back" data-action="close-editor">بازگشت به فهرست اعضا</button><div id="member-editor"></div></section>';renderMemberEditor(editingMember);return}
 root.innerHTML=welcome+
 (me.can_manage_members&&openCard==="فهرست همه اعضای فصل سوم"?'<section class="card members-page"><h2>'+fa(membersGroupNo)+'. فهرست همه اعضای فصل سوم</h2><form id="search-form"><label class="span2">جست‌وجو با نام، سمت، بخش یا کد پرسنلی<input name="q" id="members-q"></label><button class="primary" type="submit">جست‌وجو</button></form>'+
 '<div id="members-list" style="margin-top:12px"></div></section>':"")+
 (me.can_manage_members&&openCard==="خروجی مشخصات اعضا"?'<section class="card members-page export-page"><h2>'+fa(exportGroupNo)+'. خروجی مشخصات اعضا</h2>'+
 '<form id="export-search-form"><label class="span2">جست‌وجو برای محدودکردن خروجی با نام، سمت، بخش یا کد پرسنلی<input name="q" id="export-q" placeholder="خالی بگذارید تا همه اعضا در خروجی بیایند"></label><button class="primary" type="submit">اعمال جست‌وجو</button></form>'+
 '<p class="muted">ستون‌های خروجی را انتخاب کنید؛ شماره ملی و شبا فقط ماسک‌شده در خروجی می‌آیند و خروجی فقط برای مدیر ارشد و افراد دارای دسترسی اعطایی پیشخوان اعضاست.</p>'+
 '<div class="export-cols" id="export-cols"></div>'+
 '<div class="export-actions"><button class="primary" data-action="export-members-xlsx">خروجی اکسل</button><button data-action="export-members-pdf">خروجی PDF و چاپ</button></div></section>':"");
 loadPhoto(document.getElementById("my-photo"),m.photo_path);loadPhoto(document.getElementById("photo-preview"),m.photo_path);
 applyMemberSubpage();
 if(me.can_manage_members&&openCard==="فهرست همه اعضای فصل سوم")loadMembers("");
 if(me.can_manage_members&&openCard==="خروجی مشخصات اعضا")renderExportColumns();
}
var EXPORT_COLUMNS=[["membership_number","شماره عضویت"],["display_name","نام و نام خانوادگی"],["full_name_en","نام انگلیسی"],["father_name","نام پدر"],["gender_label","جنسیت"],["national_code_masked","شماره ملی (ماسک‌شده)"],["birth_date","تاریخ تولد (شمسی)"],["mobile","تلفن همراه"],["phone","تلفن ثابت"],["email","ایمیل"],["address","نشانی"],["display_title","سمت"],["desk_title","بخش"],["employment_label","وضعیت همکاری"],["personnel_code","کد پرسنلی"],["iban_masked","شبا (ماسک‌شده)"],["iban_verified","وضعیت تأیید شبا"],["card_status_label","وضعیت کارت"],["user_status","وضعیت حساب"]];
function renderExportColumns(){var el=document.getElementById("export-cols");if(!el)return;
 el.innerHTML=EXPORT_COLUMNS.map(function(c){return '<label><input type="checkbox" value="'+c[0]+'" checked> '+esc(c[1])+'</label>'}).join("");}
function exportMembers(format){
 var cols=Array.prototype.map.call(document.querySelectorAll("#export-cols input:checked"),function(x){return x.value});
 if(!cols.length){notice.textContent="دست‌کم یک ستون برای خروجی انتخاب کنید.";return}
 var q=(document.getElementById("export-q")||{}).value||"";
 var path="/api/members/export."+format+"?columns="+encodeURIComponent(cols.join(","))+(q?"&q="+encodeURIComponent(q):"");
 fetch(path,{credentials:"same-origin",headers:authHeaders()}).then(function(r){
  if(!r.ok)return r.json().catch(function(){return {}}).then(function(d){throw new Error(d.error||"خروجی گرفته نشد")});
  return format==="xlsx"?r.blob():r.text()}).then(function(out){
  if(format==="xlsx"){var a=document.createElement("a");a.href=URL.createObjectURL(out);a.download="fasl3-members.xlsx";a.click();
   notice.textContent="خروجی اکسل مشخصات اعضا آماده شد.";}
  else{var w=window.open("","_blank");w.document.write(out);w.document.close();
   notice.textContent="خروجی PDF مشخصات اعضا باز شد؛ از دکمه چاپ یا ذخیره PDF استفاده کنید.";}
 }).catch(showError);}
var membersById={},availableRoles=[];
function memberRoleCodes(m){return (m.roles&&m.roles.length?m.roles.map(function(r){return r.code}):String(m.role_codes||"").split(",").filter(Boolean))}
function roleChips(m){var roles=m.roles&&m.roles.length?m.roles:String(m.role_titles||"").split(",").filter(Boolean).map(function(t){return {title:t}});
 return roles.length?'<div class="role-chips">'+roles.map(function(r){return '<span class="badge">'+esc(r.title)+'</span>'}).join("")+'</div>':'<p class="muted" style="margin:0">هنوز نقشی ندارد.</p>'}
function roleSection(m){
 var head='<section class="member-roles" data-roles-for="'+esc(m.user_id)+'"><div class="member-roles-title">نقش‌های فعلی</div><div class="role-chips-wrap">'+roleChips(m)+'</div>';
 if(!me.is_manager)return head+'</section>';
 var current=memberRoleCodes(m);
 return head+'<details><summary>مدیریت نقش‌ها ـ دادن یا برداشتن نقش</summary>'+
 '<p class="muted">فقط نقش‌های اصلی و مهم اینجاست. مدیر رسانه همه اختیارات سایت را دارد و نقش مدیران را او تعیین می‌کند؛ سردبیر همه اختیارات تحریریه را دارد؛ دبیر دپارتمان فقط مطالب دپارتمان خودش را منتشر می‌کند. دست‌کم یک نقش لازم است.</p>'+
 '<div class="role-options">'+availableRoles.map(function(r){
  return '<label><input type="checkbox" name="member-role" value="'+esc(r.code)+'"'+(current.indexOf(r.code)>=0?' checked':'')+'> '+esc(r.title)+'</label>'}).join("")+'</div>'+
 '<button type="button" class="primary save-roles" data-action="save-member-roles" data-id="'+esc(m.user_id)+'">ذخیره نقش‌های '+esc(m.display_name)+'</button>'+
 '<div class="role-save-status" role="status" aria-live="polite" style="margin-top:8px;font-weight:800"></div></details></section>';
}
function loadMembers(q){
 api("/api/members"+(q?"?q="+encodeURIComponent(q):"")).then(function(d){
  var el=document.getElementById("members-list");if(!el)return;
  membersById={};availableRoles=d.available_roles||[];d.items.forEach(function(m){membersById[m.user_id]=m});
  if(!d.items.length){el.innerHTML='<p class="muted">عضوی پیدا نشد.</p>';return}
  function row(k,v,cls){return '<div class="member-row"><span class="k">'+k+'</span><span class="v'+(cls?' '+cls:'')+'">'+v+'</span></div>'}
  el.innerHTML='<div class="member-list">'+
  d.items.map(function(m){
   var acts="";
   if(me.is_manager&&m.pending_changes)acts+='<button data-action="approve-changes" data-id="'+esc(m.user_id)+'">تأیید تغییرات حساس</button><button data-action="reject-changes" data-id="'+esc(m.user_id)+'">رد تغییرات</button>';
   if(me.is_manager)acts+='<button class="primary wide" data-action="edit-member" data-id="'+esc(m.user_id)+'">ویرایش مشخصات</button><button data-action="prepare-card" data-id="'+esc(m.user_id)+'">آماده‌سازی کارت</button><button data-action="preview-card" data-id="'+esc(m.user_id)+'">پیش‌نمایش کارت</button>';
   var title=(m.display_title||"سمت ثبت نشده")+(m.desk_title?" ـ "+m.desk_title:"");
   return '<article class="member-item"><div class="member-item-head">'+
   (m.has_photo?'<img class="thumb" data-photo="'+esc(m.photo_path)+'" alt="">':'<div class="thumb" aria-hidden="true"></div>')+
   '<div><div class="member-name">'+esc(m.display_name)+'</div>'+
   (m.full_name_en?'<div class="member-title" dir="ltr" style="text-align:right">'+esc(m.full_name_en)+'</div>':'')+
   '<div class="member-title">'+esc(title)+'</div></div></div>'+
   roleSection(m)+
   '<div class="member-rows">'+
   row("ایمیل",esc(m.email),"email")+
   row("تلفن همراه",fa(m.mobile||"ثبت نشده"))+
   (m.address?row("نشانی",esc(m.address)):"")+
   row("نام پدر",esc(m.father_name||"ثبت نشده"))+
   row("شماره ملی",esc(m.national_code_masked||"ثبت نشده"))+
   row("تاریخ تولد",fa(m.birth_date_jalali||"ثبت نشده"))+
   row("وضعیت همکاری",'<span class="badge gold">'+esc(m.employment_label)+'</span>')+
   row("شبا",m.iban_masked?'<span dir="ltr">'+esc(m.iban_masked)+'</span> '+(m.iban_verified?'<span class="badge gold">تأییدشده</span>':'<span class="badge warn">در انتظار تأیید</span>'):"ثبت نشده")+
   row("کارت شناسایی",esc(m.card_status_label)+(m.membership_number?' ـ '+esc(m.membership_number):''))+
   (m.card_missing&&m.card_missing.length?row("اقلام ناقص کارت",esc(m.card_missing.join('، '))):row("اقلام ناقص کارت","ندارد"))+
   (m.pending_changes?row("تغییرات حساس",'<span class="badge warn">در انتظار تأیید</span>'):"")+
   '</div>'+(acts?'<div class="member-actions">'+acts+'</div>':"")+'</article>'}).join("")+'</div>';
  Array.prototype.forEach.call(el.querySelectorAll("img[data-photo]"),function(img){loadPhoto(img,img.dataset.photo)});
 }).catch(showError);
}
function ensureRole(done){
 api("/api/auth/me").then(function(d){
  if(!d.user&&activeRole){setActiveRole(null);return ensureRole(done)}
  if(!d.user){var e=new Error("نشست معتبر نیست.");e.status=401;throw e}
  var opts=d.user.roleOptions||[];
  if(opts.length===1&&activeRole!==opts[0].code)setActiveRole(opts[0].code);
  if(opts.length>1&&!activeRole){
   notice.textContent="با کدام نقش وارد می‌شوید؟";
   root.innerHTML='<section class="card"><h2>انتخاب نقش ورود</h2><p class="muted">پیشخوان و همه بخش‌ها بر اساس نقش انتخابی دیده می‌شوند.</p>'+opts.map(function(o){return '<button type="button" class="primary" data-role-choice="'+esc(o.code)+'" style="width:100%;margin-top:8px;min-height:50px">'+esc(o.title)+'</button>'}).join("")+'</section>';
   Array.prototype.forEach.call(root.querySelectorAll("[data-role-choice]"),function(b){b.addEventListener("click",function(){setActiveRole(b.dataset.roleChoice);broadcastSession("role");load()})});
   return;
  }
  done();
 }).catch(function(e){
  if(e.status===401){notice.textContent="برای مشاهده پیشخوان نخست وارد پنل شوید؛ پس از ورود، همین صفحه نشست شما را می‌شناسد.";
   root.innerHTML='<div class="card"><a class="btn" href="/panel">ورود به پنل</a></div>'}else showLoadError(e)});
}
function load(preserveNotice){
 ensureRole(function(){
  api("/api/members/me").then(function(d){me=d;if(!preserveNotice)notice.textContent="";render()}).catch(showLoadError);
 });
}
function preparePhoto(file){
 return new Promise(function(resolve,reject){
  if(!file||!(/^image\//.test(file.type)||/\.(heic|heif|jpg|jpeg|png|webp)$/i.test(file.name||"")))
   return reject(new Error("فایل انتخاب‌شده عکس نیست؛ یک عکس از گوشی انتخاب کنید."));
  var url=URL.createObjectURL(file),img=new Image();
  img.onload=function(){
   try{
    var max=900,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
    var canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
    canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
    var data=canvas.toDataURL("image/jpeg",0.85);
    URL.revokeObjectURL(url);
    resolve({mime_type:"image/jpeg",content_base64:data.split(",")[1]||""});
   }catch(e){reject(new Error("عکس خوانده نشد؛ عکس دیگری انتخاب کنید یا آن را به JPG تبدیل کنید."))}
  };
  img.onerror=function(){URL.revokeObjectURL(url);
   reject(new Error("این عکس در گوشی خوانده نشد؛ اگر HEIC است، از تنظیمات دوربین قالب JPG را انتخاب یا عکس دیگری بفرستید."))};
  img.src=url;
 });
}

var CAL_MONTHS=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"];
function calLeap(y){return [1,5,9,13,17,22,26,30].indexOf(((y%33)+33)%33)>=0}
function calDays(y,m){return m<=6?31:m<=11?30:(calLeap(y)?30:29)}
function calCurrentYear(){try{return Number(new Intl.DateTimeFormat("en-u-ca-persian",{year:"numeric"}).format(new Date()).replace(/[^0-9]/g,""))||1405}catch(e){return 1405}}
function renderBirthCal(y,m,sel,prefix){
 prefix=prefix||"";var el=document.getElementById(prefix+"birth-cal");if(!el)return;
 var cy=calCurrentYear(),years="",months="",days="",i;
 for(i=cy;i>=1280;i--)years+='<option value="'+i+'"'+(i===y?' selected':'')+'>'+fa(i)+'</option>';
 for(i=1;i<=12;i++)months+='<option value="'+i+'"'+(i===m?' selected':'')+'>'+CAL_MONTHS[i-1]+'</option>';
 for(i=1;i<=calDays(y,m);i++)days+='<button type="button" data-cal-prefix="'+prefix+'" data-cal-day="'+i+'" class="'+(sel&&sel[0]===y&&sel[1]===m&&sel[2]===i?'sel':'')+'">'+fa(i)+'</button>';
 el.innerHTML='<span class="cal-pop"><span class="cal-head"><select id="'+prefix+'cal-year" data-cal-prefix="'+prefix+'" aria-label="سال">'+years+'</select><select id="'+prefix+'cal-month" data-cal-prefix="'+prefix+'" aria-label="ماه">'+months+'</select></span>'+
 '<span class="cal-week"><span>ش</span><span>ی</span><span>د</span><span>س</span><span>چ</span><span>پ</span><span>ج</span></span>'+
 '<span class="cal-days">'+days+'</span>'+
 '<span style="display:flex;gap:8px;margin-top:10px"><button type="button" data-cal="clear" data-cal-prefix="'+prefix+'" style="flex:1">پاک‌کردن</button><button type="button" data-cal="close" data-cal-prefix="'+prefix+'" style="flex:1">بستن</button></span></span>';
}
function birthSel(prefix){var v=(document.getElementById((prefix||"")+"birth-input")||{}).value||"";
 v=v.replace(/[۰-۹]/g,function(d){return "۰۱۲۳۴۵۶۷۸۹".indexOf(d)});
 var m=v.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);return m?[Number(m[1]),Number(m[2]),Number(m[3])]:null}

function renderMemberEditor(m){
 var el=document.getElementById("member-editor");if(!el||!m)return;
 el.innerHTML='<section class="card" style="border:2px solid var(--gold)"><h2>ویرایش مشخصات: '+esc(m.display_name)+'</h2>'+
 '<form id="member-edit-form" data-id="'+esc(m.user_id)+'">'+
 '<label>نام و نام خانوادگی<input name="display_name" value="'+esc(m.display_name)+'" required></label>'+
 '<label>نام (انگلیسی)<input name="first_name_en" dir="ltr" value="'+esc(m.first_name_en||"")+'" placeholder="نام به انگلیسی"></label>'+
 '<label>نام خانوادگی (انگلیسی)<input name="last_name_en" dir="ltr" value="'+esc(m.last_name_en||"")+'" placeholder="نام خانوادگی به انگلیسی"></label>'+
 '<label>نام پدر<input name="father_name" value="'+esc(m.father_name||"")+'"></label>'+
 '<label>جنسیت<select name="gender"><option value="">انتخاب کنید</option><option value="male"'+(m.gender==="male"?' selected':'')+'>آقا</option><option value="female"'+(m.gender==="female"?' selected':'')+'>خانم</option></select></label>'+
 '<label>شماره ملی<input name="national_code" dir="ltr" inputmode="numeric" value="'+esc(m.national_code||"")+'" placeholder="'+esc(m.national_code_masked||"")+'"></label>'+
 '<label>تاریخ تولد (شمسی)<span class="cal-wrap"><input name="birth_date_jalali" id="edit-birth-input" dir="ltr" readonly placeholder="از تقویم انتخاب کنید" value="'+esc(m.birth_date_jalali||"")+'"><button type="button" data-cal="toggle" data-cal-prefix="edit-" style="width:100%;margin-top:6px">انتخاب از تقویم شمسی</button><span id="edit-birth-cal"></span></span></label>'+
 '<label>تلفن همراه<input name="mobile" dir="ltr" inputmode="tel" value="'+esc(m.mobile||"")+'"></label>'+
 '<label>تلفن ثابت<input name="phone" dir="ltr" inputmode="tel" value="'+esc(m.phone||"")+'"></label>'+
 '<label>ایمیل<input name="email" dir="ltr" value="'+esc(m.email)+'"></label>'+
 '<label>سمت<input name="position_title" value="'+esc(m.position_title||"")+'"></label>'+
 '<label>بخش<select name="desk_id"><option value="">بدون بخش</option>'+(me.desks||[]).map(function(d){return '<option value="'+esc(d.id)+'"'+(d.id===m.desk_id?' selected':'')+'>'+esc(d.title)+'</option>'}).join("")+'</select></label>'+
 '<label>وضعیت همکاری<select name="employment_status">'+[["honorary","همکار افتخاری"],["paid","خبرنگار مشمول حق‌الزحمه"],["employee","کارکنان فصل سوم"]].map(function(o){return '<option value="'+o[0]+'"'+(o[0]===m.employment_status?' selected':'')+'>'+o[1]+'</option>'}).join("")+'</select></label>'+
 '<label class="span2">مستند مصوبه مشمول حق‌الزحمه یا حقوق (در صورت تغییر وضعیت)<input name="employment_approval_ref" placeholder="شماره یا تاریخ مصوبه"></label>'+
 '<label class="span2">نشانی<textarea name="address">'+esc(m.address||"")+'</textarea></label>'+
 '<button class="primary" type="submit">ذخیره مشخصات عضو</button>'+
 '<button type="button" data-action="close-editor">بستن فرم ویرایش</button></form>'+
 '<form id="member-photo-form" data-id="'+esc(m.user_id)+'" style="margin-top:14px">'+
 '<label class="btn span2" style="cursor:pointer">انتخاب عکس عضو از گوشی<input id="member-photo-file" type="file" accept="image/*,.heic,.heif" style="display:none"></label>'+
 '<div id="member-photo-status" class="muted span2" style="text-align:center"></div>'+
 '<button class="span2" type="submit">ذخیره عکس عضو</button></form>'+
 '<form id="member-iban-form" data-id="'+esc(m.user_id)+'" style="margin-top:14px">'+
 '<label class="span2">شماره شبا'+(m.iban_masked?' (ثبت‌شده: '+esc(m.iban_masked)+')':'')+'<input name="iban" dir="ltr" autocomplete="off" placeholder="IR00 0000 0000 0000 0000 0000 00" required></label>'+
 '<button class="span2" type="submit">ثبت یا ویرایش شبای عضو</button></form>'+
 '<p class="muted">ویرایش مشخصات هر عضو فقط برای مدیر ارشد است و در سابقه ممیزی ثبت می‌شود؛ شبا ماسک‌شده می‌ماند و تأیید مستقل مدیر مالی می‌خواهد.</p></section>';
 el.scrollIntoView({behavior:"smooth",block:"start"});
}

root.addEventListener("change",function(e){
 if(/cal-(year|month)$/.test(e.target.id)){var pf=e.target.dataset.calPrefix||"";renderBirthCal(Number(document.getElementById(pf+"cal-year").value),Number(document.getElementById(pf+"cal-month").value),birthSel(pf),pf);return}
 if(e.target.id==="member-photo-file"){var st=document.getElementById("member-photo-status");
  if(st&&e.target.files[0])st.textContent="عکس انتخاب شد؛ «ذخیره عکس عضو» را بزنید.";return}
 if(e.target.id!=="photo-file")return;
 var file=e.target.files[0],status=document.getElementById("photo-status");
 if(!file)return;
 var wrap=document.getElementById("photo-preview-wrap");
 var url=URL.createObjectURL(file);
 wrap.innerHTML='<img class="photo" id="photo-preview" alt="پیش‌نمایش عکس انتخاب‌شده">';
 var img=document.getElementById("photo-preview");
 img.onload=function(){status.textContent="عکس انتخاب شد؛ برای ثبت، «ذخیره عکس» را بزنید."};
 img.onerror=function(){status.textContent="پیش‌نمایش این عکس ممکن نشد؛ باز هم «ذخیره عکس» را بزنید یا عکس JPG انتخاب کنید."};
 img.src=url;
});
root.addEventListener("submit",function(e){
 var f=e.target;
 if(f.id==="profile-form"){e.preventDefault();api("/api/members/me","PUT",Object.fromEntries(new FormData(f).entries()))
  .then(function(d){notice.textContent=d.message;load(true)}).catch(showError);return}
 if(f.id==="iban-form"){e.preventDefault();api("/api/finance/my/bank-iban","POST",{iban:new FormData(f).get("iban")})
  .then(function(){notice.textContent="شبا به‌صورت امن ثبت شد و در انتظار تأیید مستقل مدیر مالی است.";load(true)}).catch(showError);return}
 if(f.id==="photo-form"){e.preventDefault();
  var file=document.getElementById("photo-file").files[0];
  var status=document.getElementById("photo-status");
  if(!file){status.textContent="اول با دکمه «انتخاب عکس از گوشی» یک عکس انتخاب کنید.";notice.textContent=status.textContent;return}
  status.textContent="در حال آماده‌سازی و ذخیره عکس…";
  preparePhoto(file).then(function(prepared){
   return api("/api/members/me/photo","POST",prepared)}).then(function(){
   notice.textContent="عکس شما ذخیره شد و در پیشخوان و کارت شناسایی دیده می‌شود.";load(true)})
  .catch(function(err){status.textContent=err.message;showError(err)});return}
 if(f.id==="member-edit-form"){e.preventDefault();
  api("/api/members/"+encodeURIComponent(f.dataset.id),"PUT",Object.fromEntries(new FormData(f).entries()))
  .then(function(d){notice.textContent=d.message;editingMember=null;openCard="فهرست همه اعضای فصل سوم";load(true)}).catch(showError);return}
 if(f.id==="member-iban-form"){e.preventDefault();
  api("/api/members/"+encodeURIComponent(f.dataset.id)+"/iban","POST",{iban:new FormData(f).get("iban")})
  .then(function(d){notice.textContent=d.message;editingMember=null;openCard="فهرست همه اعضای فصل سوم";load(true)}).catch(showError);return}
 if(f.id==="member-photo-form"){e.preventDefault();
  var mfile=document.getElementById("member-photo-file").files[0];
  var mstatus=document.getElementById("member-photo-status");
  if(!mfile){mstatus.textContent="اول عکس عضو را انتخاب کنید.";return}
  mstatus.textContent="در حال آماده‌سازی و ذخیره عکس…";
  preparePhoto(mfile).then(function(prepared){
   return api("/api/members/"+encodeURIComponent(f.dataset.id)+"/photo","POST",prepared)}).then(function(d){
   notice.textContent=d.message;editingMember=null;openCard="فهرست همه اعضای فصل سوم";load(true)})
  .catch(function(err){mstatus.textContent=err.message;showError(err)});return}
 if(f.id==="search-form"){e.preventDefault();loadMembers(new FormData(f).get("q")||"");return}
 if(f.id==="export-search-form"){e.preventDefault();var eq=String(new FormData(f).get("q")||"").trim();notice.textContent=eq?"جست‌وجوی خروجی اعمال شد: «"+eq+"»؛ خروجی فقط اعضای منطبق را می‌آورد.":"جست‌وجوی خروجی اعمال شد؛ همه اعضا در خروجی می‌آیند.";return}
});
root.addEventListener("click",function(e){
 var groupSummary=e.target.closest(".welcome-group>summary");if(groupSummary){var group=groupSummary.parentElement;Array.prototype.forEach.call(root.querySelectorAll(".welcome-group"),function(x){if(x!==group)x.open=false})}
 var step=e.target.closest(".welcome-steps a,.welcome-steps button");if(step){Array.prototype.forEach.call(root.querySelectorAll(".welcome-steps .active"),function(x){x.classList.remove("active")});step.classList.add("active")}
 var calBtn=e.target.closest("button[data-cal],button[data-cal-day]");
 if(calBtn){
  var pf=calBtn.dataset.calPrefix||"";
  var input=document.getElementById(pf+"birth-input"),calEl=document.getElementById(pf+"birth-cal");
  if(calBtn.dataset.calDay){var y=Number(document.getElementById(pf+"cal-year").value),mo=Number(document.getElementById(pf+"cal-month").value),d=Number(calBtn.dataset.calDay);
   input.value=fa(y+"/"+String(mo).padStart(2,"0")+"/"+String(d).padStart(2,"0"));calEl.innerHTML="";return}
  if(calBtn.dataset.cal==="toggle"){if(calEl.innerHTML){calEl.innerHTML=""}else{var sel=birthSel(pf);renderBirthCal(sel?sel[0]:1370,sel?sel[1]:1,sel,pf)}return}
  if(calBtn.dataset.cal==="clear"){input.value="";calEl.innerHTML="";return}
  if(calBtn.dataset.cal==="close"){calEl.innerHTML="";return}
 }
 var backBtn=e.target.closest("button[data-action=\"member-subpage-back\"]");if(backBtn){openPanel=null;openCard=null;editingMember=null;render();return}
 var ah=e.target.closest("button[data-acc]");if(ah){openPanel=null;openCard=openCard===ah.dataset.acc?null:ah.dataset.acc;render();return}
 var b=e.target.closest("button[data-action]");if(!b)return;
 if(b.dataset.action==="open-members-list"){openPanel=null;openCard="فهرست همه اعضای فصل سوم";render();window.scrollTo({top:0,behavior:"smooth"});return}
 if(b.dataset.action==="open-members-export"){openPanel=null;openCard="خروجی مشخصات اعضا";render();window.scrollTo({top:0,behavior:"smooth"});return}
 if(b.dataset.action==="logout"){logout();return}
 if(b.dataset.action==="goto-photo"||b.dataset.action==="goto-iban"||b.dataset.action==="edit-my-profile"){
  var panelName=b.dataset.action==="goto-photo"?"photo":b.dataset.action==="goto-iban"?"iban":"profile";
  openCard=null;openPanel=openPanel===panelName?null:panelName;render();
  var target=document.getElementById(panelName==="photo"?"photo-card":panelName==="iban"?"iban-card":"profile-panel");
  if(target&&openPanel)target.scrollIntoView({behavior:"smooth",block:"start"});return}
 if(b.dataset.action==="save-member-roles"){
  var article=b.closest(".member-item");
  var codes=Array.prototype.map.call(article.querySelectorAll('input[name="member-role"]:checked'),function(x){return x.value});
  var statusEl=article.querySelector(".role-save-status");
  if(!codes.length){notice.textContent="دست‌کم یک نقش برای عضو لازم است.";if(statusEl)statusEl.textContent=notice.textContent;return}
  b.disabled=true;if(statusEl)statusEl.textContent="در حال ثبت نقش…";
  api("/api/members/"+encodeURIComponent(b.dataset.id)+"/roles","PUT",{roles:codes})
  .then(function(d){
   if(membersById[b.dataset.id])membersById[b.dataset.id].roles=d.roles;
   var wrap=article.querySelector(".role-chips-wrap");if(wrap)wrap.innerHTML=roleChips({roles:d.roles});
   notice.textContent=d.message;
   if(statusEl){statusEl.textContent="✓ "+d.message;statusEl.scrollIntoView({behavior:"smooth",block:"center"})}
   if(me.member&&b.dataset.id===me.member.user_id)load(true);
  }).catch(function(e){var msg="نقش ثبت نشد: "+(e.message||"خطای نامشخص");notice.textContent=msg;if(statusEl)statusEl.textContent=msg})
  .then(function(){b.disabled=false});return}
 if(b.dataset.action==="edit-member"){editingMember=membersById[b.dataset.id]||null;render();return}
 if(b.dataset.action==="close-editor"){editingMember=null;openCard="فهرست همه اعضای فصل سوم";render();return}
 if(b.dataset.action==="export-members-xlsx"){exportMembers("xlsx");return}
 if(b.dataset.action==="export-members-pdf"){exportMembers("pdf");return}
 if(b.dataset.action==="approve-changes"||b.dataset.action==="reject-changes"){
  api("/api/members/"+encodeURIComponent(b.dataset.id)+"/approve-changes","POST",
   {decision:b.dataset.action==="reject-changes"?"reject":"approve"})
  .then(function(){notice.textContent="تغییرات حساس تعیین تکلیف شد.";load(true)}).catch(showError);return}
 if(b.dataset.action==="prepare-card"){api("/api/members/"+encodeURIComponent(b.dataset.id)+"/card/prepare","POST",{})
  .then(function(d){notice.textContent=d.note+" شماره عضویت: "+d.membership_number;load(true)}).catch(showError);return}
 if(b.dataset.action==="preview-card"){fetch("/api/members/"+encodeURIComponent(b.dataset.id)+"/card/preview",{credentials:"same-origin",headers:authHeaders()})
  .then(function(r){return r.text()}).then(function(html){var w=window.open("","_blank");w.document.write(html);w.document.close()}).catch(showError);return}
});
load();
})();
</script></body></html>`;
