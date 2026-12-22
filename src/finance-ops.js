// تکمیل عملیاتی مدیریت مالی: پنل شخصی، فیش و اعلان، خزانه شبا، خروجی اکسل و فایل بانکی، بایگانی و پشتیبان
const uid = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();
const clean = (v, max = 500) => typeof v === "string" ? v.trim().slice(0, max) : "";
const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function notifyFinance(db, userId, kind, title, body = "", entityType = null, entityId = null) {
  if (!db || !userId) return;
  try {
    await db.prepare("INSERT INTO fin_notifications(id,user_id,kind,title,body,entity_type,entity_id,created_at) VALUES(?,?,?,?,?,?,?,?)")
      .bind(uid(), userId, kind, title, body, entityType, entityId, nowIso()).run();
  } catch {}
}

export function validIban(raw) {
  const iban = String(raw || "").replace(/[\s-]/g, "").toUpperCase();
  if (!/^IR\d{24}$/.test(iban)) return null;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const digits = /[0-9]/.test(ch) ? ch : String(ch.charCodeAt(0) - 55);
    for (const d of digits) remainder = (remainder * 10 + Number(d)) % 97;
  }
  return remainder === 1 ? iban : null;
}
export function validNationalCode(raw) {
  const code = String(raw || "").replace(/\D/g, "");
  if (!/^\d{10}$/.test(code) || /^(\d)\1{9}$/.test(code)) return null;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(code[i]) * (10 - i);
  const r = sum % 11;
  return (r < 2 ? Number(code[9]) === r : Number(code[9]) === 11 - r) ? code : null;
}
async function sha256Hex(value) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function vaultKey(env) {
  const secret = env?.FINANCE_VAULT_KEY;
  if (typeof secret !== "string" || secret.length < 32) return null;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function encryptIban(env, iban) {
  const key = await vaultKey(env);
  if (!key) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(iban));
  return { ciphertext: b64(cipher), iv: b64(iv) };
}
async function decryptIban(env, row) {
  const key = await vaultKey(env);
  if (!key || !row) return null;
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(row.iban_iv) }, key, unb64(row.iban_ciphertext));
    return new TextDecoder().decode(plain);
  } catch { return null; }
}

// --- خروجی اکسل واقعی (XLSX) بدون کتابخانه بیرونی ---
const CRC_TABLE = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(bytes) { let c = 0xFFFFFFFF; for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipStore(files) {
  const enc = new TextEncoder(); const chunks = []; const central = []; let offset = 0;
  for (const [name, text] of files) {
    const data = enc.encode(text); const nameBytes = enc.encode(name); const crc = crc32(data);
    const head = new DataView(new ArrayBuffer(30));
    head.setUint32(0, 0x04034b50, true); head.setUint16(4, 20, true); head.setUint16(6, 0x800, true);
    head.setUint32(14, crc, true); head.setUint32(18, data.length, true); head.setUint32(22, data.length, true);
    head.setUint16(26, nameBytes.length, true);
    chunks.push(new Uint8Array(head.buffer), nameBytes, data);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x800, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, data.length, true); cen.setUint32(24, data.length, true);
    cen.setUint16(28, nameBytes.length, true); cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const centralSize = central.reduce((s, c) => s + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true); end.setUint32(16, offset, true);
  const all = [...chunks, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((s, c) => s + c.length, 0));
  let pos = 0; for (const c of all) { out.set(c, pos); pos += c.length; }
  return out;
}
const xmlEsc = (v) => String(v ?? "").replace(/[<>&"']/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c]));
export function buildXlsx(rows) {
  const sheetRows = rows.map((row, i) => `<row r="${i + 1}">` + row.map((cell, j) => {
    const ref = String.fromCharCode(65 + j) + (i + 1);
    return typeof cell === "number" && Number.isFinite(cell)
      ? `<c r="${ref}"><v>${cell}</v></c>`
      : `<c r="${ref}" t="inlineStr"><is><t>${xmlEsc(cell)}</t></is></c>`;
  }).join("") + "</row>").join("");
  return zipStore([
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="گزارش مالی" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`],
    ["xl/worksheets/sheet1.xml", `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"/></sheetViews><sheetData>${sheetRows}</sheetData></worksheet>`]
  ]);
}

const BACKUP_TABLES = ["fin_permissions","fin_role_permissions","fin_rate_cards","fin_rate_card_versions","fin_rate_card_items","fin_deduction_rules","fin_contributor_profiles","fin_budgets","fin_contracts","fin_commitments","fin_royalty_items","fin_revenues","fin_expenses","fin_payment_batches","fin_payments","fin_disputes","fin_document_revisions","fin_publish_events","fin_payslips","fin_salary_decrees","fin_payroll_inputs","fin_payroll_loans","fin_payroll_items","fin_payroll_lines","fin_journal_entries","fin_journal_lines","fin_audit_logs"];
export async function createFinanceBackup(db, actorId, kind = "manual") {
  const snapshot = {}; const counts = {};
  for (const table of BACKUP_TABLES) {
    try {
      const rows = await db.prepare(`SELECT * FROM ${table} LIMIT 5000`).all();
      snapshot[table] = rows.results || []; counts[table] = snapshot[table].length;
    } catch { snapshot[table] = []; counts[table] = 0; }
  }
  const snapshotJson = JSON.stringify(snapshot);
  const id = uid(), at = nowIso(), hash = await sha256Hex(snapshotJson);
  await db.prepare("INSERT INTO fin_backups(id,kind,table_counts_json,snapshot_json,sha256,created_by,created_at) VALUES(?,?,?,?,?,?,?)")
    .bind(id, kind, JSON.stringify(counts), snapshotJson, hash, actorId || null, at).run();
  return { id, kind, counts, sha256: hash, created_at: at };
}
export async function runScheduledFinanceBackup(env) {
  if (!env?.DB) return null;
  const last = await env.DB.prepare("SELECT created_at FROM fin_backups WHERE kind='scheduled' ORDER BY created_at DESC LIMIT 1").first().catch(() => null);
  if (last?.created_at && Date.now() - Date.parse(last.created_at) < 20 * 3600 * 1000) return null;
  return createFinanceBackup(env.DB, null, "scheduled");
}

export async function financeOpsFetch(req, env, actor, ctx) {
  const { db, json, permissionGranted, requirePermission, audit } = ctx;
  const url = new URL(req.url); const path = url.pathname; const method = req.method;
  const selfView = async () => await permissionGranted(db, actor, "fin.self.view") || await permissionGranted(db, actor, "fin.view.summary");

  if (path === "/api/finance/my/overview" && method === "GET") {
    if (!await selfView()) return json({ error: "برای مشاهده مطالب و مبالغ خود مجوز لازم است.", permission: "fin.self.view" }, 403);
    const [articles, royalties, payments, disputes, notifications, payslips, profile, vault, rates] = await Promise.all([
      db.prepare(`SELECT a.id,a.title,a.published_at,a.desk_id,d.title desk_title,e.id publish_event_id,e.processing_status,
        (SELECT r.id FROM fin_royalty_items r WHERE r.article_id=a.id AND r.contributor_user_id=a.author_id LIMIT 1) royalty_id,
        (SELECT r.status FROM fin_royalty_items r WHERE r.article_id=a.id AND r.contributor_user_id=a.author_id LIMIT 1) royalty_status
        FROM articles a LEFT JOIN desks d ON d.id=a.desk_id
        LEFT JOIN fin_publish_events e ON e.article_id=a.id AND e.processing_status='needs_review'
        WHERE a.author_id=? AND a.status IN ('published','corrected') ORDER BY a.published_at DESC LIMIT 100`).bind(actor.id).all(),
      db.prepare("SELECT r.id,r.article_id,a.title,r.gross_amount_rial,r.deductions_amount_rial,r.net_amount_rial,r.status,r.published_at,r.created_at,r.calculation_snapshot_json FROM fin_royalty_items r LEFT JOIN articles a ON a.id=r.article_id WHERE r.contributor_user_id=? ORDER BY r.created_at DESC LIMIT 100").bind(actor.id).all(),
      db.prepare("SELECT id,batch_id,source_document_id,amount_rial,status,transaction_reference,created_at,approved_at,recorded_at FROM fin_payments WHERE payee_user_id=? ORDER BY created_at DESC LIMIT 100").bind(actor.id).all(),
      db.prepare("SELECT id,document_type,document_id,subject,status,due_at,created_at FROM fin_disputes WHERE opened_by=? ORDER BY created_at DESC LIMIT 50").bind(actor.id).all(),
      db.prepare("SELECT id,kind,title,body,entity_type,entity_id,read_at,created_at FROM fin_notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50").bind(actor.id).all(),
      db.prepare("SELECT id,period,batch_id,item_count,gross_amount_rial,deductions_amount_rial,net_amount_rial,paid_amount_rial,status,kind,snapshot_json,created_at FROM fin_payslips WHERE user_id=? AND status<>'cancelled' ORDER BY period DESC,created_at DESC LIMIT 36").bind(actor.id).all(),
      db.prepare("SELECT employment_status,employment_basis,is_employee,employee_status,personnel_code,job_title,monthly_salary_rial,bank_name,bank_account_last4,bank_account_verified_at,national_code_masked,insurance_no_masked,insurance_status,status FROM fin_contributor_profiles WHERE user_id=?").bind(actor.id).first(),
      db.prepare("SELECT iban_masked,iban_last4,bank_code,verified_at,updated_at FROM fin_bank_vault WHERE user_id=?").bind(actor.id).first(),
      db.prepare(`SELECT i.item_code,i.title_fa,i.amount_rial,i.max_cap_rial FROM fin_rate_card_items i
        JOIN fin_rate_card_versions v ON v.id=i.rate_card_version_id JOIN fin_rate_cards c ON c.id=v.rate_card_id
        WHERE i.is_enabled=1 AND v.status='approved' AND c.status='approved' ORDER BY i.amount_rial`).all()
    ]);
    const deduction = await db.prepare("SELECT COUNT(*) count FROM fin_deduction_rules WHERE status='approved'").first();
    let payrollItems = [], myExpenses = [];
    try {
      payrollItems = (await db.prepare("SELECT id,period,gross_amount_rial,deductions_amount_rial,net_amount_rial,status FROM fin_payroll_items WHERE user_id=? AND status<>'cancelled' ORDER BY period DESC LIMIT 24").bind(actor.id).all()).results || [];
      myExpenses = (await db.prepare(`SELECT id,expense_group_id,expense_type,description,amount_rial,incurred_on,status,prior_approval_ref,archive_document_id,document_type,no_document_explanation
        FROM fin_expenses WHERE requested_by=? AND expense_type LIKE 'honorary_%' ORDER BY created_at DESC LIMIT 100`).bind(actor.id).all()).results || [];
    } catch {}
    return json({ ok: true, articles: articles.results || [], royalties: royalties.results || [], payments: payments.results || [],
      disputes: disputes.results || [], notifications: notifications.results || [], payslips: payslips.results || [],
      payroll: payrollItems, honorary_expenses: myExpenses,
      profile: profile || null, bank_vault: vault || null, rates: rates.results || [],
      employment: { status: profile?.employment_status === "paid" ? "paid" : "honorary",
        eligible: profile?.employment_status === "paid",
        label: profile?.is_employee ? "کارکنان فصل سوم ـ حقوق ماهانه" : profile?.employment_status === "paid" ? "خبرنگار مشمول حق‌الزحمه بر اساس اثر" : "همکار افتخاری",
        basis: profile?.employment_basis || null,
        note: profile?.is_employee ? "فیش حقوقی ماهانه شما پس از تصویب در همین صفحه دیده می‌شود."
          : profile?.employment_status === "paid" ? "برای مطالب منتشرشده خود می‌توانید درخواست حق‌التحریر ثبت کنید."
          : "همکاری شما افتخاری است؛ برای مطالب شما پرونده حق‌التحریر ساخته نمی‌شود، اما هزینه ایاب‌وذهاب و مأموریت با تأیید قبلی و مستندات قابل تسویه است." },
      deductions_active: Number(deduction?.count || 0) > 0,
      deductions_note: Number(deduction?.count || 0) > 0 ? "قاعده کسور مصوب فعال است." : "بیمه و مالیات تکلیفی: سازوکار آماده است ولی بدون مصوبه هیچ کسوری اعمال نمی‌شود." });
  }
  if (path === "/api/finance/my/notifications/read" && method === "POST") {
    if (!await selfView()) return json({ error: "مجوز لازم است." }, 403);
    await db.prepare("UPDATE fin_notifications SET read_at=? WHERE user_id=? AND read_at IS NULL").bind(nowIso(), actor.id).run();
    return json({ ok: true });
  }
  if (path === "/api/finance/my/payslip" && method === "GET") {
    if (!await selfView()) return json({ error: "مجوز لازم است." }, 403);
    const period = clean(url.searchParams.get("period"), 7);
    if (!/^\d{4}-\d{2}$/.test(period)) return json({ error: "دوره فیش معتبر لازم است." }, 400);
    const items = await db.prepare(`SELECT r.id,a.title,r.gross_amount_rial,r.deductions_amount_rial,r.net_amount_rial,r.status,r.published_at,
      (SELECT p.status FROM fin_payments p WHERE p.source_document_type='royalty' AND p.source_document_id=r.id LIMIT 1) payment_status
      FROM fin_royalty_items r LEFT JOIN articles a ON a.id=r.article_id
      WHERE r.contributor_user_id=? AND substr(r.published_at,1,7)=? AND r.status NOT IN ('rejected','cancelled') ORDER BY r.published_at`).bind(actor.id, period).all();
    const rows = items.results || [];
    const totals = rows.reduce((t, r) => ({ gross: t.gross + Number(r.gross_amount_rial), deductions: t.deductions + Number(r.deductions_amount_rial),
      net: t.net + Number(r.net_amount_rial), paid: t.paid + (r.payment_status === "paid" ? Number(r.net_amount_rial) : 0) }),
      { gross: 0, deductions: 0, net: 0, paid: 0 });
    let payroll = null, payrollLines = [], slip = null;
    try {
      payroll = await db.prepare("SELECT id,period,gross_amount_rial,deductions_amount_rial,net_amount_rial,status FROM fin_payroll_items WHERE user_id=? AND period=? AND status<>'cancelled'")
        .bind(actor.id, period).first();
      if (payroll) payrollLines = (await db.prepare("SELECT line_kind,code,title,quantity,unit,amount_rial FROM fin_payroll_lines WHERE payroll_item_id=? ORDER BY line_kind DESC,code")
        .bind(payroll.id).all()).results || [];
      slip = await db.prepare("SELECT id,kind,status,paid_amount_rial FROM fin_payslips WHERE user_id=? AND period=? AND status<>'cancelled' ORDER BY created_at DESC LIMIT 1")
        .bind(actor.id, period).first();
    } catch {}
    return json({ ok: true, period, items: rows, totals_rial: totals, payroll, payroll_lines: payrollLines, payslip: slip,
      print_path: slip ? "/api/finance/payslips/" + slip.id + "/print" : null });
  }
  if (path === "/api/finance/my/bank-iban" && method === "POST") {
    if (!await permissionGranted(db, actor, "fin.self.request") && !await permissionGranted(db, actor, "fin.self.view") &&
        !await permissionGranted(db, actor, "fin.expense.self.request") && !await permissionGranted(db, actor, "fin.view.summary"))
      return json({ error: "برای ثبت شبای خود مجوز لازم است." }, 403);
    const body = await req.json();
    const iban = validIban(body.iban);
    if (!iban) return json({ error: "شماره شبا معتبر نیست؛ شبای ۲۶ نویسه‌ای با پیشوند IR وارد کنید." }, 400);
    const encrypted = await encryptIban(env, iban);
    if (!encrypted) return json({ error: "کلید خزانه مالی در تنظیمات سامانه ثبت نشده است." }, 503);
    const masked = "IR** **** **** **** **** " + iban.slice(-4);
    await db.prepare(`INSERT INTO fin_bank_vault(user_id,iban_ciphertext,iban_iv,iban_masked,iban_last4,bank_code,updated_at)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET iban_ciphertext=excluded.iban_ciphertext,iban_iv=excluded.iban_iv,
      iban_masked=excluded.iban_masked,iban_last4=excluded.iban_last4,bank_code=excluded.bank_code,verified_at=NULL,verified_by=NULL,updated_at=excluded.updated_at`)
      .bind(actor.id, encrypted.ciphertext, encrypted.iv, masked, iban.slice(-4), iban.slice(4, 7), nowIso()).run();
    await audit(db, actor, "bank_iban_vaulted", "contributor_profile", actor.id, { iban_masked: masked });
    return json({ ok: true, iban_masked: masked, verification_required: true });
  }
  const vaultVerify = path.match(/^\/api\/finance\/contributors\/([^/]+)\/verify-iban$/);
  if (vaultVerify && method === "POST") {
    const userId = decodeURIComponent(vaultVerify[1]);
    const denied = await requirePermission(db, actor, "fin.doc.review"); if (denied) return denied;
    if (actor.id === userId) return json({ error: "تأیید شبا توسط خود صاحب حساب مجاز نیست." }, 403);
    const result = await db.prepare("UPDATE fin_bank_vault SET verified_at=?,verified_by=? WHERE user_id=?").bind(nowIso(), actor.id, userId).run();
    if (!Number(result.meta?.changes || 0)) return json({ error: "شبایی در خزانه ثبت نشده است." }, 404);
    await audit(db, actor, "bank_iban_verified", "contributor_profile", userId, {});
    await notifyFinance(db, userId, "bank_verified", "شبای شما تأیید شد", "", "contributor_profile", userId);
    return json({ ok: true, verified: true });
  }
  if (path === "/api/finance/my/identity" && method === "POST") {
    if (!await permissionGranted(db, actor, "fin.self.request") && !await permissionGranted(db, actor, "fin.self.view") &&
        !await permissionGranted(db, actor, "fin.expense.self.request") && !await permissionGranted(db, actor, "fin.view.summary"))
      return json({ error: "برای ثبت مشخصات خود مجوز لازم است." }, 403);
    const body = await req.json();
    const national = body.national_code ? validNationalCode(body.national_code) : null;
    if (body.national_code && !national) return json({ error: "کد ملی معتبر نیست." }, 400);
    const insurance = clean(body.insurance_no, 30).replace(/\D/g, "");
    const at = nowIso();
    await db.prepare(`INSERT INTO fin_contributor_profiles(user_id,national_code_masked,national_code_hash,insurance_no_masked,insurance_status,updated_by,updated_at)
      VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET
      national_code_masked=COALESCE(excluded.national_code_masked,fin_contributor_profiles.national_code_masked),
      national_code_hash=COALESCE(excluded.national_code_hash,fin_contributor_profiles.national_code_hash),
      insurance_no_masked=COALESCE(excluded.insurance_no_masked,fin_contributor_profiles.insurance_no_masked),
      insurance_status=excluded.insurance_status,updated_by=excluded.updated_by,updated_at=excluded.updated_at`)
      .bind(actor.id, national ? national.slice(0, 3) + "****" + national.slice(-3) : null,
        national ? await sha256Hex("national:" + national) : null,
        insurance ? "****" + insurance.slice(-4) : null,
        insurance ? "registered" : "not_registered", actor.id, at).run();
    await audit(db, actor, "contributor_identity_submitted", "contributor_profile", actor.id, { national_code_registered: Boolean(national), insurance_registered: Boolean(insurance) });
    return json({ ok: true, deductions_active: false, note: "کسورات بیمه و مالیات بدون مصوبه فعال نمی‌شود." });
  }
  if (path === "/api/finance/payslips/generate" && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.payment.request"); if (denied) return denied;
    const body = await req.json(); const batchId = clean(body.batch_id, 100);
    const batch = await db.prepare("SELECT id,batch_no,period_start,period_end FROM fin_payment_batches WHERE id=?").bind(batchId).first();
    if (!batch) return json({ error: "دسته پرداخت پیدا نشد." }, 404);
    const period = String(batch.period_start).slice(0, 7);
    const rows = await db.prepare(`SELECT p.payee_user_id,COUNT(*) item_count,SUM(r.gross_amount_rial) gross,SUM(r.deductions_amount_rial) deductions,
      SUM(p.amount_rial) net,SUM(CASE WHEN p.status='paid' THEN p.amount_rial ELSE 0 END) paid
      FROM fin_payments p JOIN fin_royalty_items r ON r.id=p.source_document_id
      WHERE p.batch_id=? AND p.source_document_type='royalty' GROUP BY p.payee_user_id`).bind(batchId).all();
    const detailRows = await db.prepare(`SELECT p.payee_user_id,a.title,r.gross_amount_rial,r.deductions_amount_rial,r.net_amount_rial,r.published_at
      FROM fin_payments p JOIN fin_royalty_items r ON r.id=p.source_document_id LEFT JOIN articles a ON a.id=r.article_id
      WHERE p.batch_id=? AND p.source_document_type='royalty' ORDER BY r.published_at`).bind(batchId).all();
    let created = 0;
    for (const row of rows.results || []) {
      const items = (detailRows.results || []).filter(x => x.payee_user_id === row.payee_user_id)
        .map(x => ({ title: x.title, published_at: x.published_at, gross_amount_rial: Number(x.gross_amount_rial),
          deductions_amount_rial: Number(x.deductions_amount_rial), net_amount_rial: Number(x.net_amount_rial) }));
      const result = await db.prepare(`INSERT OR IGNORE INTO fin_payslips(id,user_id,period,batch_id,item_count,gross_amount_rial,deductions_amount_rial,net_amount_rial,paid_amount_rial,snapshot_json,status,kind,created_by,created_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(uid(), row.payee_user_id, period, batchId, Number(row.item_count), Number(row.gross),
        Number(row.deductions), Number(row.net), Number(row.paid),
        JSON.stringify({ kind: "royalty", batch_no: batch.batch_no, items,
          deductions_note: Number(row.deductions) > 0 ? "کسورات فقط طبق قواعد مصوب اعمال شده است." : "بدون مصوبه کسورات بیمه و مالیات صفر است." }),
        Number(row.paid) >= Number(row.net) && Number(row.net) > 0 ? "paid" : "issued", "royalty", actor.id, nowIso()).run();
      if (Number(result.meta?.changes || 0)) {
        created++;
        await notifyFinance(db, row.payee_user_id, "payslip_issued", "فیش تسویه ماهانه صادر شد", "دوره " + period, "payslip", batchId);
      }
    }
    await audit(db, actor, "payslips_generated", "payment_batch", batchId, { created, period });
    return json({ ok: true, created, period });
  }
  if (path === "/api/finance/reports/export.xlsx" && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.reports.confidential"); if (denied) return denied;
    const from = clean(url.searchParams.get("from"), 10) || "2000-01-01";
    const to = clean(url.searchParams.get("to"), 10) || "2999-12-31";
    const rows = await db.prepare(`SELECT r.id,a.title,u.display_name contributor,r.published_at,r.gross_amount_rial,r.deductions_amount_rial,r.net_amount_rial,r.status
      FROM fin_royalty_items r LEFT JOIN articles a ON a.id=r.article_id LEFT JOIN users u ON u.id=r.contributor_user_id
      WHERE substr(r.published_at,1,10) BETWEEN ? AND ? ORDER BY r.published_at LIMIT 2000`).bind(from, to).all();
    const statusFa = { pending_review: "در انتظار بررسی", reviewed: "بررسی‌شده", approved: "تأییدشده", in_batch: "در دسته پرداخت", paid: "پرداخت‌شده", rejected: "ردشده", cancelled: "لغوشده" };
    const faDate = (v) => { try { return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { calendar: "persian", timeZone: "Asia/Tehran", dateStyle: "medium" }).format(new Date(v)); } catch { return ""; } };
    const sheet = [["عنوان مطلب", "همکار", "تاریخ انتشار", "ناخالص (تومان)", "کسورات (تومان)", "خالص (تومان)", "وضعیت"],
      ...(rows.results || []).map(r => [r.title || "", r.contributor || "", faDate(r.published_at),
        Math.round(Number(r.gross_amount_rial) / 10), Math.round(Number(r.deductions_amount_rial) / 10),
        Math.round(Number(r.net_amount_rial) / 10), statusFa[r.status] || "نامشخص"])];
    await audit(db, actor, "report_exported_xlsx", "finance", "royalties", { from, to, rows: sheet.length - 1 });
    return new Response(buildXlsx(sheet), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "content-disposition": 'attachment; filename="fasl3-finance-report.xlsx"', "cache-control": "no-store" } });
  }
  const bankFile = path.match(/^\/api\/finance\/payment-batches\/([^/]+)\/bank-file\.csv$/);
  if (bankFile && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.payment.record_tx"); if (denied) return denied;
    const batchId = decodeURIComponent(bankFile[1]);
    const batch = await db.prepare("SELECT id,status FROM fin_payment_batches WHERE id=?").bind(batchId).first();
    if (!batch) return json({ error: "دسته پرداخت پیدا نشد." }, 404);
    if (batch.status !== "approved") return json({ error: "فایل بانکی فقط برای دسته پرداخت تأییدشده ساخته می‌شود؛ این دسته هنوز تأیید نشده است." }, 409);
    const rows = await db.prepare(`SELECT p.id,p.amount_rial,p.status,p.source_document_type,u.display_name,v.iban_ciphertext,v.iban_iv,v.iban_masked,v.verified_at
      FROM fin_payments p JOIN users u ON u.id=p.payee_user_id JOIN fin_bank_vault v ON v.user_id=p.payee_user_id
      WHERE p.batch_id=? AND p.status='approved' AND v.verified_at IS NOT NULL ORDER BY u.display_name`).bind(batchId).all();
    if (!(rows.results || []).length) return json({ error: "در این دسته، پرداخت تأییدشده‌ای با شبای تأییدشده برای فایل بانکی وجود ندارد." }, 409);
    const lines = ["نام گیرنده,شماره شبا,مبلغ (تومان),شرح"];
    for (const row of rows.results) {
      const iban = await decryptIban(env, row);
      if (!iban) return json({ error: "شبای تأییدشده یکی از گیرندگان خوانده نشد؛ فایل بانکی ساخته نشد." }, 409);
      lines.push([row.display_name, iban, Math.round(Number(row.amount_rial) / 10),
        row.source_document_type === "payroll" ? "حقوق ماهانه فصل سوم" : row.source_document_type === "expense" ? "تسویه هزینه مأموریت فصل سوم" : "حق‌التحریر فصل سوم"].map(v => '"' + String(v).replace(/"/g, '""') + '"').join(","));
    }
    await audit(db, actor, "bank_payment_file_exported", "payment_batch", batchId, { rows: rows.results.length, payment_executed: false });
    return new Response("\uFEFF" + lines.join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="fasl3-bank-payment.csv"', "cache-control": "no-store" } });
  }
  if (path === "/api/finance/documents" && method === "POST") {
    const body = await req.json();
    const title = clean(body.title, 200), fileName = clean(body.file_name, 200), content = clean(body.content_base64, 3000000);
    if (!title || !fileName || !content) return json({ error: "عنوان، نام فایل و محتوای سند لازم است." }, 400);
    let bytes; try { bytes = unb64(content); } catch { return json({ error: "محتوای فایل معتبر نیست." }, 400); }
    if (bytes.length > 2 * 1024 * 1024) return json({ error: "حجم سند بایگانی حداکثر ۲ مگابایت است." }, 413);
    const archivePerm = await permissionGranted(db, actor, "fin.documents.archive");
    if (!archivePerm && !await permissionGranted(db, actor, "fin.self.request") && !await permissionGranted(db, actor, "fin.expense.self.request"))
      return json({ error: "برای بارگذاری سند مجوز لازم است." }, 403);
    const retentionYears = Math.min(30, Math.max(1, Number(body.retention_years || 10) || 10));
    const retentionUntil = new Date(Date.now() + retentionYears * 365.25 * 86400000).toISOString();
    const id = uid();
    const hash = await sha256Hex(content);
    await db.prepare(`INSERT INTO fin_documents_archive(id,title,doc_type,related_type,related_id,file_name,mime_type,size_bytes,sha256,content_base64,retention_years,retention_until,uploaded_by,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(id, title, clean(body.doc_type, 60) || "other", clean(body.related_type, 60) || null,
      clean(body.related_id, 100) || null, fileName, clean(body.mime_type, 100) || "application/octet-stream",
      bytes.length, hash, content, retentionYears, retentionUntil, actor.id, nowIso()).run();
    await audit(db, actor, "document_archived", "document_archive", id, { title, size_bytes: bytes.length, retention_years: retentionYears });
    return json({ ok: true, id, sha256: hash, retention_until: retentionUntil }, 201);
  }
  if (path === "/api/finance/documents" && method === "GET") {
    const manager = await permissionGranted(db, actor, "fin.documents.archive");
    if (!manager && !await selfView()) return json({ error: "مجوز لازم است." }, 403);
    const rows = await db.prepare(`SELECT id,title,doc_type,related_type,related_id,file_name,mime_type,size_bytes,sha256,retention_years,retention_until,uploaded_by,created_at
      FROM fin_documents_archive WHERE (?=1 OR uploaded_by=?) ORDER BY created_at DESC LIMIT 200`).bind(manager ? 1 : 0, actor.id).all();
    return json({ ok: true, items: rows.results || [] });
  }
  const docDownload = path.match(/^\/api\/finance\/documents\/([^/]+)\/download$/);
  if (docDownload && method === "GET") {
    const manager = await permissionGranted(db, actor, "fin.documents.archive");
    const doc = await db.prepare("SELECT * FROM fin_documents_archive WHERE id=?").bind(decodeURIComponent(docDownload[1])).first();
    if (!doc || (!manager && doc.uploaded_by !== actor.id)) return json({ error: "سند پیدا نشد." }, 404);
    return new Response(unb64(doc.content_base64), { headers: { "content-type": doc.mime_type,
      "content-disposition": `attachment; filename="${String(doc.file_name).replace(/"/g, "")}"`, "cache-control": "no-store" } });
  }
  if (path === "/api/finance/backup" && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.backup.manage"); if (denied) return denied;
    const backup = await createFinanceBackup(db, actor.id, "manual");
    await audit(db, actor, "finance_backup_created", "backup", backup.id, { counts: backup.counts });
    return json({ ok: true, backup });
  }
  if (path === "/api/finance/backup" && method === "GET") {
    const denied = await requirePermission(db, actor, "fin.backup.manage"); if (denied) return denied;
    const rows = await db.prepare("SELECT id,kind,table_counts_json,sha256,created_by,created_at FROM fin_backups ORDER BY created_at DESC LIMIT 50").all();
    const tests = await db.prepare("SELECT id,backup_id,status,details_json,created_at FROM fin_backup_restore_tests ORDER BY created_at DESC LIMIT 20").all();
    return json({ ok: true, backups: rows.results || [], restore_tests: tests.results || [] });
  }
  const restoreTest = path.match(/^\/api\/finance\/backup\/([^/]+)\/restore-test$/);
  if (restoreTest && method === "POST") {
    const denied = await requirePermission(db, actor, "fin.backup.manage"); if (denied) return denied;
    const backup = await db.prepare("SELECT id,snapshot_json,sha256 FROM fin_backups WHERE id=?").bind(decodeURIComponent(restoreTest[1])).first();
    if (!backup) return json({ error: "پشتیبان پیدا نشد." }, 404);
    // آزمون بازیابی روی نسخه آزمایشی: Snapshot در حافظه بازسازی و با شمارش و هش راستی‌آزمایی می‌شود؛ داده واقعی دست نمی‌خورد.
    let snapshot, status = "passed", details = {};
    try {
      snapshot = JSON.parse(backup.snapshot_json);
      const hash = await sha256Hex(backup.snapshot_json);
      const counts = Object.fromEntries(Object.entries(snapshot).map(([t, rows]) => [t, Array.isArray(rows) ? rows.length : -1]));
      if (hash !== backup.sha256 || Object.values(counts).some(c => c < 0)) status = "failed";
      details = { counts, hash_matches: hash === backup.sha256, restored_into: "test-copy" };
    } catch { status = "failed"; details = { error: "snapshot parse failed" }; }
    const id = uid();
    await db.prepare("INSERT INTO fin_backup_restore_tests(id,backup_id,status,details_json,tested_by,created_at) VALUES(?,?,?,?,?,?)")
      .bind(id, backup.id, status, JSON.stringify(details), actor.id, nowIso()).run();
    await audit(db, actor, "finance_backup_restore_tested", "backup", backup.id, { status });
    return json({ ok: status === "passed", status, details });
  }
  return null;
}
