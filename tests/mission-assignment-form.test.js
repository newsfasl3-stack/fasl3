import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";

// دستور شهرام (۲۳ آذر ۱۴۰۵): در صفحه مأموریت‌های تحریریه هیچ فرم
// ارجاع به دبیر دپارتمان، رابط استانی یا خبرنگار دیده نمی‌شد؛ فرم
// وجود داشت اما صفحه همیشه با allowCreate=false صدا زده می‌شد.

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");
const view = panel.slice(panel.indexOf("function assignmentsView(box,allowCreate,scope)"), panel.indexOf("function chatView(box)"));

test("missions page shows referral form for editor, liaison and reporter", () => {
  assert.ok(panel.includes("assignmentsView(main,true,S.assignmentScope)"));
  assert.ok(view.includes('"ارجاع و اعطای مأموریت"'));
  for (const label of ["نوع گیرنده مأموریت", "دبیر دپارتمان", "رابط استانی", "خبرنگار",
    "گیرنده از کاربران پنل", "نام گیرنده", "عنوان مأموریت", "شرح و دستور کار",
    "دپارتمان", "استان", "اولویت", "مهلت (شمسی)", "سوژه مرتبط", "ثبت و ارجاع مأموریت",
    "هنوز مأموریتی ثبت نشده است", "در حال انجام", "تکمیل‌شده"]) {
    assert.ok(view.includes(label), label);
  }
  assert.ok(view.includes("jalaliDateTimePicker"));
  assert.ok(view.includes('api("/api/assignments","POST"'));
});

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch { /* مهاجرت داده‌ای ناسازگار با sqlite محلی */ }
  }
  db.exec("PRAGMA foreign_keys=OFF");
  const DB = {
    prepare(sql) {
      return {
        _values: [],
        bind(...values) { this._values = values; return this; },
        async all() { return { results: db.prepare(sql).all(...this._values) }; },
        async first() { return db.prepare(sql).get(...this._values) || null; },
        async run() {
          const info = db.prepare(sql).run(...this._values);
          return { meta: { changes: Number(info.changes) } };
        }
      };
    },
    async batch(statements) {
      const out = [];
      for (const stmt of statements) out.push(await stmt.run());
      return out;
    }
  };
  return { db, env: { DB, AUTH_SECRET: "test-auth-secret-at-least-32-chars-long" } };
}

async function tokenFor(env, sub) {
  const enc = new TextEncoder();
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const head = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64(enc.encode(JSON.stringify({ sub, iat: 1, exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(head + "." + body));
  return head + "." + body + "." + b64(new Uint8Array(sig));
}

test("mission API: liaison free-text assignee, province required, list and status", async () => {
  const { db, env } = makeEnv();
  try {
    db.exec(`
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('admin-1','مدیر سایت','admin@example.com','x','active'),
        ('rep-1','خبرنگار یک','rep@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES ('admin-1','role-admin');
    `);
    const call = async (sub, path, method, body) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, sub), "content-type": "application/json" },
        body: method === "GET" ? undefined : JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    // رابط استانی بدون استان رد می‌شود و علت روشن دارد
    const noProvince = await call("admin-1", "/api/assignments", "POST",
      { assignee_type: "provincial_liaison", assignee_name: "رابط فارس", brief: "گزارش میدانی" });
    assert.equal(noProvince.status, 400);
    assert.match((await noProvince.json()).error, /استان/);

    // گیرنده آزاد (بیرون از پنل) با استان و اولویت و مهلت ثبت می‌شود
    const created = await call("admin-1", "/api/assignments", "POST", {
      assignee_type: "provincial_liaison", assignee_name: "رابط فارس", province: "فارس",
      title: "پیگیری پرونده آب", brief: "گزارش میدانی از شیراز", priority: "high",
      desk_id: "desk-rights", due_at: "2026-12-20"
    });
    assert.equal(created.status, 201, await created.clone().text());
    const createdBody = await created.json();
    assert.equal(createdBody.assignment.assignee_type, "provincial_liaison");
    assert.equal(createdBody.assignment.province, "فارس");
    const row = db.prepare("SELECT * FROM assignments WHERE id=?").get(createdBody.assignment.id);
    assert.equal(row.assigned_to, null);
    assert.equal(row.assignee_name, "رابط فارس");
    assert.equal(db.prepare("SELECT COUNT(*) c FROM audit_logs WHERE action='assignment_created' AND entity_id=?").get(row.id).c, 1);

    // ارجاع به کاربر پنل هم کار می‌کند و در فهرست با نام دیده می‌شود
    const toUser = await call("admin-1", "/api/assignments", "POST",
      { assignee_type: "reporter", assigned_to: "rep-1", title: "مصاحبه", brief: "مصاحبه با وکیل" });
    assert.equal(toUser.status, 201, await toUser.clone().text());

    const list = await call("admin-1", "/api/assignments?limit=100", "GET");
    assert.equal(list.status, 200);
    const assignments = (await list.json()).assignments;
    assert.equal(assignments.length, 2);
    assert.ok(assignments.some(a => a.assignee_name === "رابط فارس" && a.province === "فارس"));
    assert.ok(assignments.some(a => a.assignee_name === "خبرنگار یک"));

    // تغییر وضعیت تا تکمیل
    const patch = await call("admin-1", "/api/assignments/" + row.id, "PATCH", { status: "completed" });
    assert.equal(patch.status, 200, await patch.clone().text());
    assert.equal(db.prepare("SELECT status FROM assignments WHERE id=?").get(row.id).status, "completed");

    // بدون گیرنده و شرح، خطای روشن
    const empty = await call("admin-1", "/api/assignments", "POST", { brief: "" });
    assert.equal(empty.status, 400);
  } finally {
    db.close();
  }
});

test("chief editor assigns professional and honorary journalists; both track in own dashboard", async () => {
  const { db, env } = makeEnv();
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS fin_contributor_profiles(user_id TEXT PRIMARY KEY,employment_status TEXT,is_employee INTEGER DEFAULT 0,updated_at TEXT);
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('chief-1','سردبیر','chief@example.com','x','active'),
        ('pro-1','خبرنگار حرفه‌ای','pro@example.com','x','active'),
        ('hon-1','خبرنگار افتخاری','hon@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES
        ('chief-1','role-chief-editor'),('pro-1','role-reporter'),('hon-1','role-volunteer-writer');
      INSERT INTO fin_contributor_profiles(user_id,employment_status,updated_at) VALUES
        ('pro-1','paid',datetime('now')),('hon-1','honorary',datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET employment_status=excluded.employment_status;
    `);
    const call = async (sub, path, method, body) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, sub), "content-type": "application/json" },
        body: method === "GET" ? undefined : JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    const assignees = await call("chief-1", "/api/assignments/assignees", "GET");
    assert.equal(assignees.status, 200, await assignees.clone().text());
    const list = (await assignees.json()).assignees;
    assert.equal(list.find(a => a.id === "pro-1").cooperation_label, "خبرنگار حرفه‌ای");
    assert.equal(list.find(a => a.id === "hon-1").cooperation_label, "خبرنگار افتخاری");

    for (const [to, type] of [["pro-1","professional_reporter"],["hon-1","honorary_reporter"]]) {
      const created = await call("chief-1", "/api/assignments", "POST",
        { assignee_type: type, assigned_to: to, title: "سوژه " + type, brief: "پیگیری و تهیه گزارش" });
      assert.equal(created.status, 201, await created.clone().text());
    }
    for (const sub of ["pro-1", "hon-1"]) {
      const mine = await call(sub, "/api/assignments?limit=100", "GET");
      const rows = (await mine.json()).assignments;
      assert.equal(rows.length, 1);
      assert.equal(rows[0].assigned_to, sub);
      const patch = await call(sub, "/api/assignments/" + rows[0].id, "PATCH", { status: "in_progress" });
      assert.equal(patch.status, 200, await patch.clone().text());
    }
    const chiefList = await call("chief-1", "/api/assignments?limit=100", "GET");
    const chiefRows = (await chiefList.json()).assignments;
    assert.equal(chiefRows.length, 2);
    assert.ok(chiefRows.every(a => a.status === "in_progress"));

    const memberPanel = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8");
    assert.ok(memberPanel.includes("ارجاعات سردبیر"));
    // دستور شهرام (۶ دی ۱۴۰۵): ارجاع فقط در بخش تحریریه است و در
    // «پیشخوان من» سربرگ تکراری ندارد.
    assert.ok(!memberPanel.includes('href="/panel/assignments?scope=reporters"'));
    assert.ok(memberPanel.includes("ارجاع به خبرنگاران حرفه‌ای و افتخاری و پیگیری"));
    assert.ok(memberPanel.includes("مأموریت‌های من و پیگیری ارجاع‌ها"));
  } finally { db.close(); }
});

test("department editor assigns only reporters and provincial liaisons, never self, editors or managers", async () => {
  // دستور شهرام (۶ دی ۱۴۰۵): دبیر دپارتمان فقط به خبرنگاران و رابطین
  // استانی سفارش کار می‌دهد و نام خودش در فهرست گیرندگان نمی‌آید.
  const { db, env } = makeEnv();
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS fin_contributor_profiles(user_id TEXT PRIMARY KEY,employment_status TEXT,is_employee INTEGER DEFAULT 0,updated_at TEXT);
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('dept-1','دبیر حقوق شهروندی','dept@example.com','x','active'),
        ('rep-2','خبرنگار دو','rep2@example.com','x','active'),
        ('vol-1','خبرنگار افتخاری دو','vol@example.com','x','active'),
        ('prov-1','رابط فارس','prov@example.com','x','active'),
        ('dept-2','دبیر جامعه','dept2@example.com','x','active'),
        ('chief-2','سردبیر دو','chief2@example.com','x','active'),
        ('both-1','خبرنگار و دبیر','both@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES
        ('dept-1','role-dept-citizenship-editor'),('dept-1','role-reporter'),('dept-1','role-admin'),
        ('rep-2','role-reporter'),('vol-1','role-volunteer-writer'),
        ('prov-1','role-provincial-coordinator'),
        ('dept-2','role-dept-society-editor'),('chief-2','role-chief-editor'),
        ('both-1','role-reporter'),('both-1','role-dept-society-editor');
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
        SELECT 'member-dept-1',id,'dept-1','role-dept-citizenship-editor'
        FROM org_units WHERE code='department-citizenship';
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
        SELECT 'member-rep-2',id,'rep-2','role-reporter'
        FROM org_units WHERE code='department-citizenship';
    `);
    const call = async (sub, path, method, body, activeRole) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, sub), "content-type": "application/json",
          ...(activeRole ? { "x-active-role": activeRole } : {}) },
        body: method === "GET" ? undefined : JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    // در نقش فعال دبیر دپارتمان: فقط خبرنگار و رابط استانی، بدون خودش،
    // بدون دبیر دیگر، بدون سردبیر و بدون دارنده هم‌زمان نقش دبیر.
    const asDept = await call("dept-1", "/api/assignments/assignees", "GET", null, "dept_citizenship_editor");
    assert.equal(asDept.status, 200, await asDept.clone().text());
    const deptList = (await asDept.json()).assignees;
    assert.deepEqual(deptList.map(a => a.id).sort(), ["prov-1", "rep-2", "vol-1"]);
    assert.ok(deptList.every(a => !/دبیر|سردبیر|مدیر/.test(a.role_titles || "")), JSON.stringify(deptList));

    // سفارش به خودش، به دبیر دیگر و با نوع دبیر دپارتمان رد می‌شود.
    for (const body of [
      { assignee_type: "reporter", assigned_to: "dept-1", brief: "کار" },
      { assignee_type: "desk_editor", assigned_to: "dept-2", brief: "کار" },
      { assignee_type: "reporter", assigned_to: "chief-2", brief: "کار" },
      { assignee_type: "desk_editor", assignee_name: "دبیر آزاد", brief: "کار" }
    ]) {
      const res = await call("dept-1", "/api/assignments", "POST",
        { ...body, desk_id: "desk-rights" }, "dept_citizenship_editor");
      assert.equal(res.status, 403, await res.clone().text());
    }
    // سفارش به خبرنگار دپارتمان خودش پذیرفته می‌شود.
    const ok = await call("dept-1", "/api/assignments", "POST",
      { assignee_type: "reporter", assigned_to: "rep-2", desk_id: "desk-rights", brief: "پیگیری" },
      "dept_citizenship_editor");
    assert.equal(ok.status, 201, await ok.clone().text());

    // سردبیر طبق مجوز موجود دبیر دپارتمان را هم در فهرست دارد، خودش را نه.
    const asChief = await call("chief-2", "/api/assignments/assignees", "GET");
    assert.equal(asChief.status, 200, await asChief.clone().text());
    const chiefList = (await asChief.json()).assignees;
    assert.ok(chiefList.some(a => a.id === "dept-2"));
    assert.ok(!chiefList.some(a => a.id === "chief-2"));
    const selfAssign = await call("chief-2", "/api/assignments", "POST",
      { assignee_type: "reporter", assigned_to: "chief-2", brief: "کار" });
    assert.equal(selfAssign.status, 403, await selfAssign.clone().text());

    // خبرنگار مجوز ارجاع ندارد.
    const asReporter = await call("rep-2", "/api/assignments/assignees", "GET");
    assert.equal(asReporter.status, 403);

    // فرم پنل برای دبیر دپارتمان گزینه دبیر دپارتمان و متن گمراه‌کننده ندارد.
    assert.ok(view.includes("دبیر دپارتمان فقط به خبرنگاران و رابطین استانی سفارش کار می‌دهد"));
    assert.ok(view.includes("deptAssigner"));
  } finally { db.close(); }
});

test("assignment menu has one home and role-matched labels for every role", async () => {
  // دستور شهرام (۶ دی ۱۴۰۵): «چرا دوتا سربرگ ارجاع هست؟» ارجاع فقط در
  // بخش تحریریه و با عنوان نقش فعال؛ دبیر دپارتمان «ارجاع به دپارتمان»
  // و «ارجاعات سردبیر» نمی‌بیند.
  const { editorialMenuFor } = await import("../src/member-panel.js");
  const menuOf = (roles) => editorialMenuFor({ roles, panelAccess: [] });
  const flat = (menu) => menu.flatMap(g => g.items.map(i => g.label + " / " + i.label + " / " + i.href));

  const dept = flat(menuOf(["dept_citizenship_editor"]));
  assert.ok(dept.some(x => x.startsWith("سفارش کار و پیگیری / ارجاع‌های ورودی و سفارش کار و پیگیری")), dept.join("\n"));
  assert.ok(!dept.some(x => x.includes("ارجاع به دپارتمان") || x.includes("ارجاعات سردبیر")), dept.join("\n"));
  assert.equal(dept.filter(x => x.includes("/panel/assignments")).length, 1);

  for (const role of ["chief_editor", "admin", "managing_director", "media_manager", "development_manager", "desk_editor"]) {
    const menu = flat(menuOf([role]));
    assert.ok(menu.some(x => x.startsWith("ارجاعات سردبیر / ارجاع به دپارتمان")), role + "\n" + menu.join("\n"));
    assert.ok(menu.some(x => x.includes("ارجاع به خبرنگاران حرفه‌ای و افتخاری و پیگیری")), role);
  }
  for (const role of ["reporter", "provincial_reporter", "provincial_coordinator", "volunteer_writer"]) {
    const menu = flat(menuOf([role]));
    assert.ok(menu.some(x => x.startsWith("مأموریت‌های من / مأموریت‌های من و پیگیری ارجاع‌ها")), role + "\n" + menu.join("\n"));
    assert.ok(!menu.some(x => x.includes("ارجاع به دپارتمان") || x.includes("ارجاعات سردبیر")), role);
  }
  // بازرس و نقش‌های مالی/فنی سربرگ ارجاع ندارند.
  for (const role of ["auditor", "finance_manager", "employee", "technical_support"]) {
    const menu = flat(menuOf([role]));
    assert.ok(!menu.some(x => x.includes("/panel/assignments")), role + "\n" + menu.join("\n"));
  }
  // در «پیشخوان من» پیوند تکراری ارجاع نیست و شماره‌گذاری تیکتینگ و
  // خروج پس از حذف آن هماهنگ می‌ماند.
  const memberPanel = readFileSync(new URL("../src/member-panel.js", import.meta.url), "utf8");
  assert.ok(!memberPanel.includes('href="/panel/assignments'));
  assert.ok(!memberPanel.includes("assignmentGroupNo"));
  assert.ok(memberPanel.includes("ticketGroupNo=(exportGroupNo||membersGroupNo||financeGroupNo||2)+1"));
});


test("chief editor referral to a department is visible and trackable by its department editor only", async () => {
  // دستور شهرام (۶ دی ۱۴۰۵): «اگر کاری از طرف سردبیر به دپارتمان ارجاع
  // شود دیگر قابل مشاهده نیست»؛ دبیر همان دپارتمان باید ارجاع ورودی را
  // ببیند و پیگیری کند و ارجاع دپارتمان دیگر را نبیند.
  const { db, env } = makeEnv();
  try {
    db.exec(`CREATE TABLE IF NOT EXISTS fin_contributor_profiles(user_id TEXT PRIMARY KEY,employment_status TEXT,is_employee INTEGER DEFAULT 0,updated_at TEXT);
      INSERT INTO users (id,display_name,email,password_hash,status) VALUES
        ('chief-3','سردبیر سه','chief3@example.com','x','active'),
        ('dept-3','دبیر حقوق شهروندی سه','dept3@example.com','x','active'),
        ('dept-4','دبیر جامعه سه','dept4@example.com','x','active'),
        ('rep-3','خبرنگار سه','rep3@example.com','x','active');
      INSERT INTO user_roles (user_id,role_id) VALUES
        ('chief-3','role-chief-editor'),('dept-3','role-dept-citizenship-editor'),
        ('dept-4','role-dept-society-editor'),('rep-3','role-reporter');
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
        SELECT 'member-dept-3',id,'dept-3','role-dept-citizenship-editor'
        FROM org_units WHERE code='department-citizenship';
      INSERT INTO org_unit_members (id,org_unit_id,user_id,role_id)
        SELECT 'member-dept-4',id,'dept-4','role-dept-society-editor'
        FROM org_units WHERE code='department-society';
    `);
    const call = async (sub, path, method, body, activeRole) => worker.fetch(
      new Request("https://faslesevom.ir" + path, {
        method,
        headers: { authorization: "Bearer " + await tokenFor(env, sub), "content-type": "application/json",
          ...(activeRole ? { "x-active-role": activeRole } : {}) },
        body: method === "GET" ? undefined : JSON.stringify(body || {})
      }), env, { waitUntil() {} });

    // سردبیر به دبیر دپارتمان ارجاع می‌دهد، بدون انتخاب دپارتمان؛
    // ارجاع باید روی دپارتمان گیرنده بنشیند.
    const toDept = await call("chief-3", "/api/assignments", "POST",
      { assignee_type: "desk_editor", assigned_to: "dept-3", title: "پرونده حقوق شهروندی", brief: "پیگیری و تهیه گزارش" });
    assert.equal(toDept.status, 201, await toDept.clone().text());
    const toDeptBody = await toDept.json();
    assert.equal(toDeptBody.assignment.desk_id, "desk-rights");

    // ارجاع به خود دپارتمان با نام آزاد هم برای دبیر همان دپارتمان دیده می‌شود.
    const toDesk = await call("chief-3", "/api/assignments", "POST",
      { assignee_type: "desk_editor", assignee_name: "دپارتمان حقوق شهروندی", desk_id: "desk-rights", title: "سوژه دپارتمانی", brief: "بررسی و سفارش کار" });
    assert.equal(toDesk.status, 201, await toDesk.clone().text());

    // ارجاع دپارتمان دیگر برای دبیر حقوق شهروندی دیده نمی‌شود.
    const toOther = await call("chief-3", "/api/assignments", "POST",
      { assignee_type: "desk_editor", assigned_to: "dept-4", title: "سوژه جامعه", brief: "پیگیری جامعه" });
    assert.equal(toOther.status, 201, await toOther.clone().text());

    const deptListRes = await call("dept-3", "/api/assignments?limit=100", "GET", null, "dept_citizenship_editor");
    assert.equal(deptListRes.status, 200, await deptListRes.clone().text());
    const deptRows = (await deptListRes.json()).assignments;
    assert.deepEqual(deptRows.map(a => a.title).sort(), ["پرونده حقوق شهروندی", "سوژه دپارتمانی"].sort());
    assert.ok(deptRows.every(a => a.assigned_by_name === "سردبیر سه" && a.desk_id === "desk-rights" && a.created_at));

    // دبیر وضعیت ارجاع ورودی دپارتمان خودش را پیگیری و به‌روز می‌کند.
    const incoming = deptRows.find(a => a.title === "سوژه دپارتمانی");
    const patch = await call("dept-3", "/api/assignments/" + incoming.id, "PATCH",
      { status: "in_progress" }, "dept_citizenship_editor");
    assert.equal(patch.status, 200, await patch.clone().text());

    // خبرنگار فقط مأموریت خودش را می‌بیند و سردبیر هر سه ارجاع فرستاده را.
    const repRows = (await (await call("rep-3", "/api/assignments?limit=100", "GET")).json()).assignments;
    assert.equal(repRows.length, 0);
    const chiefRows = (await (await call("chief-3", "/api/assignments?limit=100", "GET")).json()).assignments;
    assert.equal(chiefRows.length, 3);
    assert.equal(chiefRows.find(a => a.id === incoming.id).status, "in_progress");

    // نمای پنل دبیر بخش ارجاع‌های ورودی و سفارش کار برای همان ارجاع دارد.
    assert.ok(view.includes("ارجاع‌های ورودی سردبیر به دپارتمان شما"));
    assert.ok(view.includes("سفارش کار به خبرنگار یا رابط استانی برای این ارجاع"));
    assert.ok(view.includes("ارجاع‌دهنده: "));
  } finally { db.close(); }
});
