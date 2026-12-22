import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  classifyEditorialRisk,
  evaluateDualApproval,
  editorialApprovalEligibility,
  hasContradictedClaim
} from "../src/editorial-policy.js";
import { evaluateArticleWorkflowState } from "../src/workflow-core.js";
import { publicationReadiness } from "../src/index.js";
import { radarFetch } from "../src/radar.js";
import { startRadarSubjectSelection } from "../src/subject-selection.js";

test("classifier: banned category is absolute across geography, desk and body", () => {
  assert.equal(classifyEditorialRisk({ title: "دستگیری یک شهروند در تهران" }).classification, "blocked");
  assert.equal(classifyEditorialRisk({ title: "توقیف افراد در پرونده‌ای تازه" }).classification, "blocked");
  assert.equal(classifyEditorialRisk({ title: "زندانی شدن یک فعال" }).classification, "blocked");
  assert.equal(classifyEditorialRisk({ title: "اتهام امنیتی علیه یک شهروند" }).classification, "blocked");
  assert.equal(classifyEditorialRisk({ title: "اعتراض کارگران به دستمزد" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "بیانیه سپاه درباره رزمایش" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "پرونده جاسوسی در اروپا", geography: "international" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "حکم بازداشت یک مقام خارجی", deskTitle: "جهان" }).classification, "blocked");
  assert.equal(classifyEditorialRisk({ title: "حکم بازداشت یک مقام خارجی", deskCode: "world", geography: "international" }).classification, "blocked");
  // استثنای تقنینی فقط مجازات را پوشش می‌دهد، نه رویداد بازداشت را.
  assert.equal(classifyEditorialRisk({ title: "لایحه اصلاح مجازات حبس به مجلس رفت" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "بازداشت متهمان پس از تصویب طرح تازه" }).classification, "blocked");
  // نشانه ممنوعه پنهان در بدنه هم گرفته می‌شود؛ تیتر عادی آن را پنهان نمی‌کند.
  assert.equal(classifyEditorialRisk({ title: "افزایش پوشش بیمه کارگران", lead: "پوشش بیمه گسترش یافت.", body: "در متن به بازداشت اشاره شده است." }).classification, "blocked");
  const blocked = classifyEditorialRisk({ title: "بازداشت یک فعال" });
  assert.equal(blocked.blocked, true);
  const state = evaluateArticleWorkflowState({
    article: { id: "a1", title: "بازداشت یک فعال", lead: "لید", body: "متن", status: "editing", image_url: "https://x.test/a.jpg", image_source_url: "https://x.test", image_license: "CC BY" },
    risk: blocked,
    publicationReadiness: { ok: true }
  });
  assert.equal(state.status, "blocked");
  assert.equal(state.canPublish, false);
});

test("dual approval off: only the senior manager's single approval completes", () => {
  const empty = {};
  assert.equal(evaluateDualApproval({ queue: empty, actorId: "u1", roles: ["reporter"] }).status, 403);
  // تأیید تکی حساس توسط غیرمدیر ارشد خبر دیگران را منتشر نمی‌کند.
  for (const role of ["media_manager", "chief_editor", "managing_director", "dept_society_editor"]) {
    const result = evaluateDualApproval({ queue: empty, actorId: "u-" + role, roles: [role] });
    assert.equal(result.ok, false, role);
    assert.equal(result.status, 403, role);
  }
  // مدیر ارشد (admin یا مدیر توسعه) با یک تأیید کامل می‌کند.
  for (const role of ["admin", "development_manager"]) {
    const senior = evaluateDualApproval({ queue: empty, actorId: "sh-" + role, roles: [role] });
    assert.deepEqual(
      { ok: senior.ok, slot: senior.slot, complete: senior.complete, pendingSlot: senior.pendingSlot },
      { ok: true, slot: "site_manager", complete: true, pendingSlot: null }, role
    );
  }
  // جایگاه قدیمی سردبیر از پنل به جایگاه مدیر سایت نگاشت می‌شود.
  const legacySlot = evaluateDualApproval({ queue: empty, actorId: "sh-1", roles: ["development_manager"], requestedSlot: "chief_editor" });
  assert.equal(legacySlot.ok, true);
  assert.equal(legacySlot.slot, "site_manager");
  // تأیید دوباره مدیر ارشد idempotent است.
  const again = evaluateDualApproval({ queue: { site_manager_decision_by: "admin-1" }, actorId: "admin-1", roles: ["admin"] });
  assert.equal(again.idempotent, true);
  assert.equal(again.complete, true);
  // جایگاه پرشده توسط مدیر ارشد دیگر قابل تصاحب نیست.
  const taken = evaluateDualApproval({ queue: { site_manager_decision_by: "admin-1" }, actorId: "admin-2", roles: ["admin"] });
  assert.equal(taken.status, 409);
  // رد برای مدیران تحریریه آزاد و نهایی است؛ خبرنگار رد هم نمی‌کند.
  const reject = evaluateDualApproval({ queue: empty, actorId: "chief-1", roles: ["chief_editor"], decision: "reject" });
  assert.equal(reject.ok, true);
  assert.equal(reject.action, "reject");
  assert.equal(evaluateDualApproval({ queue: empty, actorId: "u1", roles: ["reporter"], decision: "reject" }).status, 403);
});

test("department-editor approval eligibility requires standard risk, one HTTPS source and no contradiction", () => {
  const trusted = [{ url: "https://www.irna.ir/news/1" }];
  assert.equal(editorialApprovalEligibility({
    classification: "standard", status: "editing", sources: trusted,
    claims: [{ status: "unverifiable", evidence: [] }]
  }).eligible, true);
  assert.equal(editorialApprovalEligibility({
    classification: "manager_review", status: "editing", sources: trusted, claims: []
  }).eligible, false);
  assert.equal(editorialApprovalEligibility({
    classification: "blocked", status: "editing", sources: trusted, claims: []
  }).eligible, false);
  // منبع بیرون از فهرست دامنه‌های شناخته‌شده هم با مسئولیت تأییدکننده
  // انسانی واجد شرایط است؛ فهرست trusted گیت مسیر انسانی نیست.
  assert.equal(editorialApprovalEligibility({
    classification: "standard", status: "editing",
    sources: [{ url: "https://unknown.example/news" }], claims: []
  }).eligible, true);
  assert.equal(editorialApprovalEligibility({
    classification: "standard", status: "editing",
    sources: [{ url: "http://unknown.example/news" }], claims: []
  }).eligible, false);
  for (const status of ["draft", "fact_check", "editing", "seo_review", "approved"]) {
    assert.equal(editorialApprovalEligibility({
      classification: "standard", status, sources: trusted, claims: []
    }).eligible, true, status);
  }
  assert.equal(editorialApprovalEligibility({
    classification: "standard", status: "published", sources: trusted, claims: []
  }).eligible, false);
  for (const claims of [
    [{ status: "false", evidence: [] }],
    [{ status: "misleading", evidence: [] }],
    [{ status: "verified", evidence: [{ relation: "contradicts" }] }]
  ]) {
    assert.equal(hasContradictedClaim(claims), true);
    assert.equal(editorialApprovalEligibility({
      classification: "standard", status: "editing", sources: trusted, claims
    }).eligible, false);
  }
});

function fakeReadinessDb({ sources, claims, evidence }) {
  return {
    prepare(sql) {
      return {
        bind() {
          return {
            async all() {
              if (sql.includes("article_sources")) return { results: sources };
              if (sql.includes("claim_evidence")) return { results: evidence };
              if (sql.includes("article_claims")) return { results: claims };
              return { results: [] };
            }
          };
        }
      };
    }
  };
}

test("readiness: department approval relaxes only manual verification, contradiction always blocks", async () => {
  const article = {
    image_url: "https://faslesevom.ir/media/a.jpg",
    image_source_url: "https://commons.wikimedia.org/wiki/File:A.jpg",
    image_license: "CC BY"
  };
  const oneTrusted = [{
    id: "s1", title: "ایرنا", url: "https://www.irna.ir/news/1",
    reliability_note: "خبرگزاری معتبر و شناخته‌شده؛ اصالت گزارش بررسی شده است."
  }];
  const unverified = [{ id: "c1", claim_text: "ادعای اصلی خبر درباره پوشش بیمه", status: "unverifiable", assessment: null, checked_by: null, checked_at: null }];
  const db = fakeReadinessDb({ sources: oneTrusted, claims: unverified, evidence: [] });
  const manual = await publicationReadiness(db, "a1", article, { live: false, editorialApproval: true });
  assert.equal(manual.ok, true);
  const automatic = await publicationReadiness(db, "a1", article, { live: false });
  assert.equal(automatic.ok, false);

  const twoSources = [...oneTrusted, {
    id: "s2", title: "ایسنا", url: "https://www.isna.ir/news/2",
    reliability_note: "خبرگزاری معتبر و شناخته‌شده؛ اصالت گزارش بررسی شده است."
  }];
  const verified = [{ id: "c1", claim_text: "ادعای اصلی خبر درباره پوشش بیمه", status: "verified", assessment: "بررسی شد", checked_by: "u1", checked_at: "2026-12-13T00:00:00.000Z" }];
  const contradictedDb = fakeReadinessDb({
    sources: twoSources, claims: verified,
    evidence: [
      { id: "e1", source_id: "s1", evidence_url: "https://www.irna.ir/news/1", relation: "supports" },
      { id: "e2", source_id: "s2", evidence_url: "https://www.isna.ir/news/2", relation: "contradicts" }
    ]
  });
  assert.equal((await publicationReadiness(contradictedDb, "a1", article, { live: false })).ok, false);
  assert.equal((await publicationReadiness(contradictedDb, "a1", article, { live: false, editorialApproval: true })).ok, false);
});

const SECRET = "test-secret-for-policy-gates-0123456789";
async function tokenFor(userId) {
  const enc = new TextEncoder();
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const header = b64(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = b64(enc.encode(JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + 3600 })));
  const key = await crypto.subtle.importKey("raw", enc.encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(header + "." + payload));
  return header + "." + payload + "." + b64(new Uint8Array(sig));
}

function fakeRadarDb({ item, rolesByUser }) {
  const writes = [];
  const db = {
    writes,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (sql.includes("FROM users")) return { id: args[0], status: "active" };
              if (sql.includes("FROM editorial_review_queue q")) return item;
              if (sql.includes("FROM radar_items i JOIN radar_sources")) {
                return { id: item.radar_item_id, title: item.radar_title, summary: item.radar_summary, item_url: "https://example.test/1", story_idea_id: "story-1", ai_desk_code: "society", desk_id: "desk-society" };
              }
              return null;
            },
            async all() {
              if (sql.includes("FROM roles")) return { results: (rolesByUser[args[0]] || []).map((code) => ({ code })) };
              return { results: [] };
            },
            async run() {
              writes.push({ sql, args });
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
  return db;
}

async function decisionRequest(db, userId, body) {
  const token = await tokenFor(userId);
  return radarFetch(new Request("https://faslesevom.ir/api/radar/editorial-review/q1/decision", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "content-type": "application/json" },
    body: JSON.stringify(body)
  }), { DB: db, AUTH_SECRET: SECRET }, {});
}

test("decision endpoint: nobody approves a banned-category subject, not even the senior manager", async () => {
  const bannedItem = {
    id: "q1", radar_item_id: "r1", article_id: null,
    classification: "manager_review", status: "manager_review",
    chief_decision_by: null, site_manager_decision_by: null,
    radar_title: "بازداشت یک فعال مدنی در تهران", radar_summary: "خلاصه خبر",
    ai_geography: "domestic", ai_desk_code: "citizenship",
    article_title: null, article_lead: null, article_desk_title: null,
    article_desk_code: null, source_desk_title: "حقوق شهروندی"
  };
  const roles = { "chief-1": ["chief_editor"], "admin-1": ["admin"], "dev-1": ["development_manager"], "media-1": ["media_manager"] };
  for (const userId of ["chief-1", "media-1", "admin-1", "dev-1"]) {
    const db = fakeRadarDb({ item: { ...bannedItem }, rolesByUser: roles });
    const response = await decisionRequest(db, userId, { decision: "approve" });
    assert.equal(response.status, 409, userId);
    const body = await response.json();
    assert.equal(body.classification, "blocked", userId);
    assert.equal(body.complete, false, userId);
    // ردیف مسدود می‌شود و هیچ ایده/تولیدی ساخته نمی‌شود.
    assert.ok(db.writes.some((w) => w.sql.includes("classification='blocked'")), userId);
    assert.ok(!db.writes.some((w) => w.sql.includes("INSERT INTO story_ideas")), userId);
    assert.ok(!db.writes.some((w) => w.sql.includes("classification='standard'")), userId);
  }
});

test("decision endpoint: rejecting a banned-category subject succeeds instantly", async () => {
  const bannedItem = {
    id: "q1", radar_item_id: "r1", article_id: null,
    classification: "manager_review", status: "manager_review",
    chief_decision_by: null, site_manager_decision_by: null,
    radar_title: "بازداشت یک فعال مدنی در تهران", radar_summary: "خلاصه خبر",
    ai_geography: "domestic", ai_desk_code: "citizenship", radar_status: "new", story_idea_id: null,
    article_title: null, article_lead: null, article_status: null, article_desk_title: null,
    article_desk_code: null, source_desk_title: "حقوق شهروندی"
  };
  const roles = { "chief-1": ["chief_editor"], "admin-1": ["admin"] };
  // ردیف قدیمی manager_review که بازطبقه‌بندی آن blocked است: رد آنی است و
  // پیام دسته ممنوعه برنمی‌گردد.
  const legacyDb = fakeRadarDb({ item: { ...bannedItem }, rolesByUser: roles });
  const legacy = await decisionRequest(legacyDb, "chief-1", { decision: "reject", note: "رد توسط مدیر" });
  assert.equal(legacy.status, 200);
  const legacyBody = await legacy.json();
  assert.equal(legacyBody.status, "rejected");
  assert.ok(legacyDb.writes.some((w) => w.sql.includes("status='rejected'")));
  assert.ok(legacyDb.writes.some((w) => w.sql.includes("status='dismissed'")));
  assert.ok(legacyDb.writes.some((w) => w.sql.includes("editorial_manager_decision")));
  assert.ok(!legacyDb.writes.some((w) => w.sql.includes("classification='blocked'")));
  // ردیف از پیش مسدود هم با یک لمس رد می‌شود و از صف تصمیم بیرون می‌رود.
  const blockedDb = fakeRadarDb({
    item: { ...bannedItem, classification: "blocked", status: "blocked" },
    rolesByUser: roles
  });
  const blocked = await decisionRequest(blockedDb, "admin-1", { decision: "reject" });
  assert.equal(blocked.status, 200);
  assert.equal((await blocked.json()).status, "rejected");
  // خبر منتشرشده رد نمی‌شود و پیام روشن می‌گیرد، نه متن دسته ممنوعه.
  const publishedDb = fakeRadarDb({
    item: { ...bannedItem, article_id: "a1", article_title: "خبر منتشرشده", article_status: "published" },
    rolesByUser: roles
  });
  const published = await decisionRequest(publishedDb, "chief-1", { decision: "reject" });
  assert.equal(published.status, 409);
  const publishedBody = await published.json();
  assert.match(publishedBody.error, /منتشر شده است/);
  assert.doesNotMatch(publishedBody.error, /دسته ممنوعه/);
});

test("decision endpoint: only the senior manager's single approval releases a sensitive item", async () => {
  const baseItem = {
    id: "q1", radar_item_id: "r1", article_id: null,
    classification: "manager_review", status: "manager_review",
    chief_decision_by: null, site_manager_decision_by: null,
    radar_title: "اعتراض کارگران به دستمزد", radar_summary: "خلاصه خبر",
    ai_geography: "domestic", ai_desk_code: "society",
    article_title: null, article_lead: null, article_desk_title: null,
    article_desk_code: null, source_desk_title: "حقوق و جامعه"
  };
  const roles = { "chief-1": ["chief_editor"], "admin-1": ["admin"], "media-1": ["media_manager"] };
  // تأیید تکی حساس توسط غیرمدیر ارشد آزاد نمی‌کند و در انتظار مدیر ارشد می‌ماند.
  for (const userId of ["media-1", "chief-1"]) {
    const db = fakeRadarDb({ item: { ...baseItem }, rolesByUser: roles });
    const response = await decisionRequest(db, userId, { decision: "approve" });
    assert.equal(response.status, 403, userId);
    const body = await response.json();
    assert.equal(body.complete, false, userId);
    assert.equal(body.pending_slot, "senior_manager", userId);
    assert.ok(!db.writes.some((w) => w.sql.includes("classification='standard'")), userId);
  }

  const firstDb = fakeRadarDb({ item: { ...baseItem }, rolesByUser: roles });
  const first = await decisionRequest(firstDb, "admin-1", { decision: "approve" });
  assert.equal(first.status, 200);
  const firstBody = await first.json();
  assert.equal(firstBody.classification, "standard");
  assert.equal(firstBody.pending_slot, null);
  assert.equal(firstBody.status, "awaiting_fact_check");
  assert.ok(firstDb.writes.some((w) => w.sql.includes("classification='standard'")));
  assert.ok(!firstDb.writes.some((w) => w.sql.includes("INSERT INTO story_ideas")));

  const secondDb = fakeRadarDb({
    item: { ...baseItem, chief_decision_by: "chief-1", chief_decision_at: "2026-12-13T00:00:00.000Z" },
    rolesByUser: roles
  });
  const second = await decisionRequest(secondDb, "admin-1", { decision: "approve" });
  assert.equal(second.status, 200);
  const secondBody = await second.json();
  assert.equal(secondBody.complete, true);
  assert.equal(secondBody.pending_slot, null);
  // تأیید نهایی مدیر ارشد به‌عنوان تأیید تحریریه ثبت می‌شود.
  assert.ok(secondDb.writes.some((w) => w.sql.includes("classification='standard'") && w.sql.includes("dept_editor_approved_by=?") && w.args.includes("admin-1")));
});

test("decision endpoint releases administrative-objection false positive immediately", async () => {
  const db = fakeRadarDb({
    rolesByUser: { "admin-1": ["admin"] },
    item: {
      id: "q1", radar_item_id: "r1", article_id: "a1",
      classification: "manager_review", status: "manager_review",
      chief_decision_by: null, site_manager_decision_by: "admin-1",
      site_manager_decision_at: "2026-12-13T22:04:00.000Z",
      radar_title: "لقمانی: مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود",
      radar_summary: "مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود.",
      ai_geography: "domestic", ai_desk_code: "society", radar_status: "promoted", story_idea_id: "story-1",
      article_title: "لقمانی: مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود",
      article_lead: "مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود.",
      article_status: "editing", article_desk_title: "حقوق و جامعه",
      article_desk_code: "society", source_desk_title: "حقوق و جامعه"
    }
  });
  const response = await decisionRequest(db, "admin-1", { decision: "approve" });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.classification, "standard");
  assert.equal(body.status, "awaiting_fact_check");
  assert.match(body.message, /تأیید نهایی مدیر ارشد/);
  assert.ok(db.writes.some((w) => w.sql.includes("classification='standard'") && w.args.includes("admin-1")));
  assert.ok(db.writes.some((w) => w.sql.includes("sensitive_false_positive_released")));
});

test("subject selection rejects banned domestic subjects and records the queue reason", async () => {
  const writes = [];
  const db = {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (sql.includes("FROM radar_items i")) {
                return {
                  id: "r1", title: "بازداشت یک فعال در تهران", summary: "خلاصه",
                  item_url: "https://example.test/1", status: "new", story_idea_id: null,
                  ai_desk_code: "citizenship", ai_geography: "domestic",
                  translated_at: "2026-12-13T00:00:00.000Z", source_desk_id: "desk-rights"
                };
              }
              if (sql.includes("FROM editorial_review_queue")) return null;
              if (sql.includes("FROM desks")) return { id: "desk-rights", title: "حقوق شهروندی", code: "rights" };
              return null;
            },
            async all() { return { results: [] }; },
            async run() { writes.push({ sql, args }); return { meta: { changes: 1 } }; }
          };
        }
      };
    },
    async batch() { throw new Error("batch must not run for blocked subjects"); }
  };
  await assert.rejects(
    startRadarSubjectSelection({ DB: db }, { radarItemId: "r1", selectedFrom: "telegram", channel: "telegram" }),
    /دسته ممنوعه/
  );
  assert.ok(writes.some((w) => w.sql.includes("INSERT INTO editorial_review_queue") && w.sql.includes("'blocked'")));
  assert.ok(!writes.some((w) => w.sql.includes("INSERT INTO story_ideas")));
});

test("migration 0055 adds dual/department columns and revokes implicit telegram authorization", async () => {
  const sql = await readFile(new URL("../migrations/0055_dual_approval_and_department_editor_approval.sql", import.meta.url), "utf8");
  for (const column of [
    "chief_decision_by", "chief_decision_at",
    "site_manager_decision_by", "site_manager_decision_at",
    "dept_editor_approved_by", "dept_editor_approved_at", "dept_editor_approval_note"
  ]) assert.match(sql, new RegExp("ADD COLUMN " + column));
  assert.match(sql, /telegram_explicit_automatic_selection/);
  assert.match(sql, /status NOT IN \('completed', 'cancelled'\)/);
  assert.doesNotMatch(sql, /DROP TABLE|DELETE FROM/);
});


// مسیر دستی می‌تواند خبر/گزارشِ تکمیل‌شده را بدون تصویر از وضعیت‌های
// قدیمی تحریریه به انتشار ببرد؛ مسیر خودکار چنین مجوزی ندارد.
test("manual editorial workflow permits no-image publication from legacy editorial statuses", () => {
  for (const status of ["draft", "fact_check", "editing", "seo_review", "approved"]) {
    const state = evaluateArticleWorkflowState({
      article: { id: "a1", title: "گزارش حقوقی", lead: "لید", body: "متن گزارش", status, image_url: null },
      workflow: { status: "image_blocked" },
      publicationReadiness: { ok: true },
      allowMissingImage: true,
      manualEditorialApproval: true
    });
    assert.equal(state.canPublish, true, status);
    assert.equal(state.status, "ready_to_publish", status);
  }
  const automatic = evaluateArticleWorkflowState({
    article: { id: "a1", title: "گزارش حقوقی", lead: "لید", body: "متن گزارش", status: "editing", image_url: null },
    publicationReadiness: { ok: true }
  });
  assert.equal(automatic.canPublish, false);
  assert.equal(automatic.status, "image_blocked");
});
