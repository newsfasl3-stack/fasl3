import test from "node:test";
import assert from "node:assert/strict";
import { classifyEditorialRisk, classifyManualUploadRisk, isSeniorManager, canOverrideProhibited, canAutoPublish, countEditorialWords, validateEditorialLength, RADAR_MIN_SCORE } from "../src/editorial-policy.js";

test("banned categories are really blocked while riots and protests need single approval while dual approval is off", () => {
  // تصمیم ۱ بسته ۲: دسته ممنوعه داخلی blocked واقعی است و با تأیید هم
  // منتشر نمی‌شود؛ حساس غیرممنوعه به تأیید دوگانه می‌رود.
  for (const title of [
    "در ایران یک فعال مدنی بازداشت شد",
    "گزارش درباره پرونده امنیتی در تهران",
    "حبس یک شهروند ایرانی",
    "عملیات امنیتی و بازداشت افراد",
    "توقیف اشخاص در یک پرونده",
    "اقدام علیه امنیت داخلی کشور"
  ]) {
    assert.equal(classifyEditorialRisk({ title }).classification, "blocked", title);
  }
  for (const title of ["شورش و ناآرامی در شهر", "اعتراض و تجمع شهروندان"]) {
    assert.equal(classifyEditorialRisk({ title }).classification, "standard", title);
  }
});

test("the Mehr detention subject from the panel screenshot is blocked, not selectable", () => {
  // اسکرین‌شات شهرام، ۲۲ آذر ۱۴۰۵: سوژه بازداشت با اولویت ۹۰ بالای بانک
  // سوژه‌ها با دکمه عادی «انتخاب سوژه» دیده می‌شد.
  const risk = classifyEditorialRisk({
    title: "سردار الهی: ۶ مأمور مرتبط با پرونده اهورا محمودی در بازداشت هستند",
    summary: "بازداشت ۶ مأمور انتظامی مرتبط با پرونده جان‌باختن اهورا محمودی با هماهنگی دستگاه قضایی در کردستان.",
    deskTitle: "حقوق شهروندی",
    geography: "domestic"
  });
  assert.equal(risk.classification, "blocked");
  assert.equal(risk.blocked, true);
  // همان نشانه در حوزه بین‌الملل مسدود مطلق نیست؛ تأیید دوگانه می‌خواهد.
  assert.equal(classifyEditorialRisk({
    title: "سردار الهی: ۶ مأمور مرتبط با پرونده اهورا محمودی در بازداشت هستند",
    deskTitle: "بین‌الملل",
    geography: "international"
  }).classification, "standard");
});

test("election disputes and national-security topics need single approval while dual approval is off", () => {
  assert.equal(classifyEditorialRisk({ title: "تحولات انتخابات و احزاب سیاسی ایران" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "اعتراض به نتایج انتخابات و درخواست ابطال انتخابات" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "گزارش درباره امنیت ملی ایران" }).classification, "standard");
});

test("administrative objection is ordinary news, not a protest", () => {
  // اسکرین‌شات شهرام، ۲۳ آذر ۱۴۰۵: «اعتراض» در این تیتر مهر یعنی اعتراض
  // اداری به کالابرگ الکترونیکی، نه اعتراض خیابانی؛ تأیید دو نفر نمی‌خواهد.
  for (const title of [
    "لقمانی: مهلت اعتراض به کالابرگ الکترونیکی تمدید نمی‌شود",
    "مهلت ثبت اعتراض به حذف یارانه اعلام شد",
    "رسیدگی به اعتراض مالیاتی مؤدیان آغاز شد",
    "اعتراض به نتایج آزمون استخدامی بررسی می‌شود",
    "اعتراض به رأی دادگاه در دیوان عالی کشور ثبت شد",
    "امنیت غذایی و امنیت شغلی کارگران در بودجه ۱۴۰۶",
    "ثبت‌نام انتخابات مجلس از هفته آینده آغاز می‌شود",
    "تیم سپاهان در لیگ برتر پیروز شد"
  ]) {
    assert.equal(classifyEditorialRisk({ title }).classification, "standard", title);
  }
  for (const title of [
    "اعتراض خیابانی مردم به گرانی در تهران",
    "تجمع اعتراضی بازنشستگان مقابل مجلس",
    "اعتراض کارگران به تأخیر حقوق",
    "عملیات امنیتی سپاه پاسداران در مرز",
    "شبکه جاسوسی و اقدام تروریستی شناسایی شد"
  ]) {
    assert.equal(classifyEditorialRisk({ title }).classification, "standard", title);
  }
});

test("ordinary topics are not automatically considered publishable", () => {
  assert.equal(classifyEditorialRisk({ title: "افزایش پوشش بیمه‌ای کارگران" }).classification, "standard");
  assert.equal(canAutoPublish({ title: "افزایش پوشش بیمه‌ای کارگران" }).allowed, false);
});

test("requires independent trusted sources and verified claims", () => {
  const base = {
    title: "گزارش عمومی درباره بیمه",
    sources: [
      { independent: true, trusted: true },
      { independent: true, trusted: true }
    ],
    claims: [{ status: "verified" }],
    editorialQualityPassed: true
  };
  assert.equal(canAutoPublish(base).allowed, true);
  assert.equal(canAutoPublish({ ...base, claims: [{ status: "unverified" }] }).allowed, false);
  assert.equal(canAutoPublish({ ...base, sources: [{ independent: true, trusted: true }] }).allowed, false);
  assert.equal(canAutoPublish({ ...base, imageUrl: "https://example.test/a.jpg" }).allowed, false);
});

test("domestic banned topics block while the international desk downgrades to single approval", () => {
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", deskTitle: "حقوق شهروندی" }).classification, "blocked");
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", deskTitle: "بین‌الملل" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", geography: "international" }).classification, "standard");
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", geography: "uncertain" }).classification, "blocked");
  assert.equal(classifyEditorialRisk({ title: "گزارش اعتراضات", deskTitle: "جامعه" }).requiresManager, false);
});

test("news must contain at least 250 words while other formats are not forced to", () => {
  const shortNews = { contentType: "news", body: Array(249).fill("واژه").join(" ") };
  const fullNews = { contentType: "news", body: Array(250).fill("واژه").join(" ") };
  assert.equal(countEditorialWords(shortNews.body), 249);
  assert.equal(validateEditorialLength(shortNews).passed, false);
  assert.equal(validateEditorialLength(fullNews).passed, true);
  assert.equal(validateEditorialLength({ contentType: "analysis", body: "متن کوتاه" }).passed, true);
});

test("automatic publication rejects news below 250 words", () => {
  const base = {
    contentType: "news",
    title: "خبر",
    body: Array(220).fill("واژه").join(" "),
    sources: [
      { independent: true, trusted: true },
      { independent: true, trusted: true }
    ],
    claims: [{ status: "verified" }],
    editorialQualityPassed: true
  };
  assert.equal(canAutoPublish(base).allowed, false);
  assert.match(canAutoPublish(base).reason, /250/);
});


test("legislative news mentioning imprisonment only as a penalty clause is not blocked", () => {
  // طرح مجلس که حبس را فقط به‌عنوان ماده مجازات ذکر می‌کند، خبر بازداشت نیست.
  assert.equal(classifyEditorialRisk({
    title: "استخراج غیرمجاز رمزارز؛ مجلس مجازات ماینرها را تشدید کرد",
    lead: "نمایندگان مجلس شورای اسلامی طرح تشدید مجازات استخراج غیرمجاز رمزارز را تصویب کردند؛ این طرح برای متخلفان حبس در نظر می‌گیرد."
  }).classification, "standard");
});

test("a penalty word in the body alone does not change the topic", () => {
  // حبس فقط در متن خبر تقنینی آمده و موضوع، اصلاح قانون است؛ متن کامل اسکن نمی‌شود.
  assert.equal(classifyEditorialRisk({
    title: "اصلاح قانون مجازات اسلامی در کمیسیون قضایی",
    lead: "نمایندگان کمیسیون قضایی مجلس طرح اصلاح مواد مربوط به حبس را بررسی کردند.",
    body: "در این طرح، بازداشت موقت متهمان نیز مورد بازنگری قرار گرفت."
  }).classification, "standard");
  // اما اگر حبس در موضوع خبر باشد و خبر تقنینی نباشد، همچنان مسدود است؛
  // واژه تقنینیِ فقط در متن، استثنا نمی‌سازد.
  assert.equal(classifyEditorialRisk({
    title: "حبس یک شهروند ایرانی",
    lead: "یک شهروند ایرانی به حبس محکوم شد.",
    body: "این حکم در حالی صادر شد که مجلس در حال بررسی طرحی است."
  }).classification, "blocked");
});

test("a genuine arrest topic is blocked even when the body mentions a bill", () => {
  assert.equal(classifyEditorialRisk({
    title: "بازداشت یک فعال مدنی در تهران",
    lead: "یک فعال مدنی در تهران بازداشت شد.",
    body: "مجلس در حال بررسی طرحی درباره حقوق شهروندی است."
  }).classification, "blocked");
});

test("ordinary government announcements remain under department-editor publication authority", () => {
  assert.equal(classifyEditorialRisk({
    title: "وام ودیعه مسکن به ۳۰۰ همت رسید",
    lead: "سخنگوی دولت اعلام کرد سقف وام ودیعه مسکن در تهران ۳۶۵ میلیون تومان شد."
  }).classification, "standard");
  // قانون انتخابات به‌تنهایی مناقشه انتخاباتی نیست و خبر عادی است.
  assert.equal(classifyEditorialRisk({ title: "طرح اصلاح قانون انتخابات به مجلس رفت" }).classification, "standard");
});

test("radar requires a high public-impact score", () => {
  assert.equal(RADAR_MIN_SCORE, 65);
  assert.ok(RADAR_MIN_SCORE > 0 && RADAR_MIN_SCORE <= 100);
});


test("only admin, development manager, media manager and chief editor can override a banned topic", () => {
  const input = { title: "بازداشت یک فعال مدنی در تهران", geography: "domestic" };
  assert.equal(classifyEditorialRisk(input).classification, "blocked");
  for (const actor of [null, { roles: ["reporter"] }, { roles: ["desk_editor"] }, { roles: ["seo_editor"] }, { roles: ["dept_society_editor"] }]) {
    const result = classifyManualUploadRisk(input, actor);
    assert.equal(result.classification, "blocked");
    assert.equal(result.seniorManagerOverride, false);
  }
  for (const actor of [{ roles: ["admin"] }, { roles: ["development_manager"] }, { roles: ["media_manager"] }, { roles: ["chief_editor"] }]) {
    assert.equal(canOverrideProhibited(actor), true);
    const result = classifyManualUploadRisk(input, actor);
    assert.equal(result.classification, "standard");
    assert.equal(result.blocked, false);
    assert.equal(result.seniorManagerOverride, true);
    assert.equal(result.originalClassification, "blocked");
    assert.equal(result.publishAllowed, false);
  }
});
