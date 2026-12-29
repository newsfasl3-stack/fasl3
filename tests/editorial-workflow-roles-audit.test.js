import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import worker from "../src/worker.js";
import { applyRoleView, DEPT_ROLE_DESK } from "../src/role-view.js";
import { editorOrAdminApprovalSlot, evaluateDualApproval } from "../src/editorial-policy.js";
import { MAIN_ROLE_CODES } from "../src/main-roles.js";
import { selectedStage, selectedProcessTotals } from "../src/selected-process.js";

const panel = readFileSync(new URL("../src/panel.js", import.meta.url), "utf8");

test("attachment summary visible, details collapsible on news and essay surfaces", () => {
  assert.ok(panel.includes('class:"media-compact attachment-controls"}'));
  assert.ok(panel.includes('field("انتخاب فایل پیوست",attachment),attachmentStatus,attachmentList'));
  assert.ok(panel.includes('field("انتخاب فایل پیوست",mAttachment)'));
  assert.ok(panel.includes("fileAttachmentControls(a.id)"));
  for (const label of ["انتخاب عکس", "انتخاب ویدیو از گالری", "انتخاب فایل پیوست ویدیو", "فایل پیوست تا ۲۵ مگابایت", "حذف فایل"]) {
    assert.ok(panel.includes(label), label);
  }
});

test("panel publish/delete predicates match server authority", () => {
  assert.ok(panel.includes('has(["admin","development_manager","media_manager","chief_editor"])'));
  assert.ok(panel.includes("ids.includes(a.desk_id)||codes.includes(a.desk_code)"));
  assert.ok(panel.includes("has(EDITORIAL_MANAGER_ROLES.concat([\"desk_editor\"]))"));
  assert.ok(panel.includes('kind:"source"'));
  assert.ok(panel.includes('kind:"assignment"'));
  assert.ok(!panel.includes("var sensitive=false"));
  assert.ok(panel.includes("var sensitive=!!(q&&q.former_banned)"));
});

test("every department-editor role derives its own desk scope without org membership", () => {
  for (const [role, deskCode] of Object.entries(DEPT_ROLE_DESK)) {
    const actor = applyRoleView({ id: "u", roles: [role], departmentDeskIds: [], departmentDeskCodes: [] }, role);
    assert.deepEqual(actor.departmentDeskCodes, [deskCode], role);
    assert.deepEqual(actor.departmentDeskIds, ["desk-" + deskCode], role);
  }
});

test("sensitive approval is media manager or chief editor only, for every main role", () => {
  for (const role of MAIN_ROLE_CODES) {
    const expected = role === "media_manager" ? "site_manager" : role === "chief_editor" ? "chief_editor" : null;
    assert.equal(editorOrAdminApprovalSlot([role]), expected, role);
    const result = evaluateDualApproval({ queue: {}, actorId: "u", roles: [role], decision: "approve", formerBanned: true });
    assert.equal(result.ok, Boolean(expected), role);
  }
  for (const role of ["development_manager", "desk_editor", "fact_checker", "employee"]) {
    assert.equal(editorOrAdminApprovalSlot([role]), null, role);
  }
});

test("selected process stage prefers ready and completed-unpublished awaits approval", () => {
  assert.equal(selectedStage({ workflow_status: "ready_to_publish", article_status: "approved" }).key, "ready");
  assert.equal(selectedStage({ workflow_status: "completed", article_status: "editing" }).key, "awaiting_approval");
});

function makeEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys=OFF");
  const dir = new URL("../migrations/", import.meta.url);
  for (const file of readdirSync(dir).sort()) {
    try { db.exec(readFileSync(new URL(file, dir), "utf8")); } catch {}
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

test("role journeys: assignment bypasses closed, own-draft delete, finance and inspector scope", async () => {
  const { db, env } = makeEnv();
  try {
    const now = new Date().toISOString();
    const users = [
      ["admin-1", "role-admin"], ["media-1", "role-media-manager"], ["chief-1", "role-chief-editor"],
      ["dept-1", "role-dept-citizenship-editor"], ["reporter-1", "role-reporter"],
      ["finance-1", "role-finance-manager"], ["auditor-1", "role-auditor"], ["target-1", "role-reporter"]
    ];
    for (const [id, role] of users) {
      db.prepare("INSERT INTO users (id,display_name,email,password_hash,status) VALUES (?,?,?,'x','active')")
        .run(id, id, id + "@example.com");
      db.prepare("INSERT INTO user_roles (user_id,role_id) VALUES (?,?)").run(id, role);
    }
    db.prepare("INSERT INTO articles (id,desk_id,author_id,title,slug,lead,body,status,created_at,updated_at) VALUES ('own-draft','desk-rights','reporter-1','پیش‌نویس خبرنگار','own-draft','لید','متن','draft',?,?)").run(now, now);
    db.prepare("INSERT INTO articles (id,desk_id,author_id,title,slug,lead,body,status,created_at,updated_at) VALUES ('auditor-draft','desk-rights','auditor-1','پیش‌نویس بازرس','auditor-draft','لید','متن','draft',?,?)").run(now, now);

    const call = async (user, path, method = "GET", body) => worker.fetch(new Request("https://faslesevom.ir" + path, {
      method,
      headers: { authorization: "Bearer " + await tokenFor(env, user), "content-type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body || {})
    }), env, { waitUntil() {} });

    // مدیر سامانه به‌تنهایی نقش مدیر تعیین نمی‌کند؛ مدیر رسانه می‌تواند و تأیید می‌گیرد.
    let res = await call("admin-1", "/api/users/target-1/roles", "PATCH", { roles: ["reporter", "chief_editor"] });
    assert.equal(res.status, 403, await res.clone().text());
    res = await call("media-1", "/api/users/target-1/roles", "PATCH", { roles: ["reporter", "chief_editor"] });
    assert.equal(res.status, 200, await res.clone().text());
    assert.match((await res.json()).message, /نقش ثبت شد/);

    // نقش فرعی از هیچ مسیر تخصیصی وارد نمی‌شود.
    res = await call("media-1", "/api/users", "POST", { display_name: "تازه", email: "new@example.com", password: "long-password-123", roles: ["fact_checker"] });
    assert.equal(res.status, 400, await res.clone().text());

    // انتصاب سازمانی راه دورزدن تعیین مدیر نیست.
    const unit = db.prepare("SELECT id FROM org_units WHERE is_active=1 LIMIT 1").get();
    res = await call("chief-1", "/api/radar/organization-members", "POST", { org_unit_id: unit.id, user_id: "target-1", role_code: "media_manager" });
    assert.equal(res.status, 403, await res.clone().text());
    res = await call("chief-1", "/api/radar/organization-members", "POST", { org_unit_id: unit.id, user_id: "target-1", role_code: "fact_checker" });
    assert.equal(res.status, 400, await res.clone().text());

    // خبرنگار پیش‌نویس خودش را حذف می‌کند؛ بازرس پیش‌نویس خودش را حذف نمی‌کند.
    res = await call("reporter-1", "/api/articles/delete", "POST", { ids: ["own-draft"] });
    assert.equal(res.status, 200, await res.clone().text());
    assert.equal((await res.json()).deleted_count, 1);
    res = await call("auditor-1", "/api/articles/delete", "POST", { ids: ["auditor-draft"] });
    assert.equal(res.status, 200, await res.clone().text());
    assert.equal((await res.json()).deleted_count, 0);

    // مدیر مالی به تحریریه و بازرس به کاربران دسترسی ندارد.
    res = await call("finance-1", "/api/articles?limit=1");
    assert.equal(res.status, 403, await res.clone().text());
    res = await call("auditor-1", "/api/users");
    assert.equal(res.status, 403, await res.clone().text());

    // شمارش پروسه سوژه‌ها از صفحه نمایش جدا و دقیق است.
    for (let i = 0; i < 3; i++) {
      db.prepare("INSERT INTO story_ideas (id,title,status,desk_id,created_by,created_at,updated_at) VALUES (?,?, 'approved','desk-rights','dept-1',?,?)")
        .run("idea-" + i, "سوژه " + i, now, now);
    }
    const totals = await selectedProcessTotals(env, { kind: "desks", ids: ["desk-rights"] });
    assert.ok(totals.active_count >= 3);
    assert.ok(totals.total_count >= totals.active_count);
  } finally {
    db.close();
  }
});
