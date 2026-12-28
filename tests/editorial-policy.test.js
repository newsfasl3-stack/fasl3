import test from "node:test";
import assert from "node:assert/strict";
import { classifyEditorialRisk, classifyManualUploadRisk, isSeniorManager, canAutoPublish, countEditorialWords, validateEditorialLength, RADAR_MIN_SCORE } from "../src/editorial-policy.js";

test("former banned categories need editor or admin approval while riots and protests need single approval while dual approval is off", () => {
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
    assert.equal(classifyEditorialRisk({ title }).classification, "manager_review", title);
  }
  for (const title of ["شورش و ناآرامی در شهر", "اعتراض و تجمع شهروندان"]) {
    assert.equal(classifyEditorialRisk({ title }).classification, "standard", title);
  }
});

test("the Mehr detention subject needs editor or admin approval, never auto publish", () => {
  // اسکرین‌شات شهرام، ۲۲ آذر ۱۴۰۵: سوژه بازداشت با اولویت ۹۰ بالای بانک
  // سوژه‌ها با دکمه عادی «انتخاب سوژه» دیده می‌شد.
  const risk = classifyEditorialRisk({
    title: "سردار الهی: ۶ مأمور مرتبط با پرونده اهورا محمودی در بازداشت هستند",
    summary: "بازداشت ۶ مأمور انتظامی مرتبط با پرونده جان‌باختن اهورا محمودی با هماهنگی دستگاه قضایی در کردستان.",
    deskTitle: "حقوق شهروندی",
    geography: "domestic"
  });
  assert.equal(risk.classification, "manager_review");
  assert.equal(risk.blocked, false);
  assert.equal(risk.formerBanned, true);
  assert.equal(risk.requiresEditorOrAdminApproval, true);
  // دسته ممنوعه مطلق است؛ دپارتمان بین‌الملل یا جغرافیای خارجی هم تنزلش نمی‌دهد.
  assert.equal(classifyEditorialRisk({
    title: "سردار الهی: ۶ مأمور مرتبط با پرونده اهورا محمودی در بازداشت هستند",
    deskTitle: "بین‌الملل",
    geography: "international"
  }).classification, "manager_review");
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

test("former banned topics stay sensitive whatever the desk or geography", () => {
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", deskTitle: "حقوق شهروندی" }).classification, "manager_review");
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", deskTitle: "بین‌الملل" }).classification, "manager_review");
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", geography: "international" }).classification, "manager_review");
  assert.equal(classifyEditorialRisk({ title: "بازداشت یک فعال", geography: "uncertain" }).classification, "manager_review");
  assert.equal(classifyEditorialRisk({ title: "گزارش اعتراضات", deskTitle: "جامعه" }).requiresManager, false);
});

test("news must contain at least 250 words while other formats are not forced to", () => {
  const shortNews = { contentType: "news", body: Array(249).fill("واژه").join(" ") };
  const fullNews = { contentType: "news", body: Array(250).fill("واژه").join(" ") };
  assert.equal(countEditorialWords(shortNews.body), 249);
  assert.equal(validateEditorialLength(shortNews).passed, false);
  assert.equal(validateEditorialLength(fullNews).passed, true);
  assert.equal(validateEditorialLength({ contentType: "analysis", body: "متن کوتاه" }).passed, true);
  // گزارش تحلیلی حداقل ۸۰۰ واژه دارد؛ ۷۹۹ رد و ۸۰۰ قبول است.
  const shortReport = { productionFormat: "analytical_report", body: Array(799).fill("واژه").join(" ") };
  const fullReport = { productionFormat: "analytical_report", body: Array(800).fill("واژه").join(" ") };
  assert.equal(validateEditorialLength(shortReport).passed, false);
  assert.equal(validateEditorialLength(shortReport).minimum, 800);
  assert.equal(validateEditorialLength(fullReport).passed, true);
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

test("legislative penalty wording is ordinary, but a detention marker in the body is sensitive", () => {
  // استثنای تقنینی فقط نشانه‌های مجازات (حبس/زندان) با طرح/لایحه در
  // تیتر یا لید است؛ بدنه کامل اسکن می‌شود و نشانه بازداشت در بدنه،
  // حتی در خبر تقنینی، دسته ممنوعه مطلق است.
  assert.equal(classifyEditorialRisk({
    title: "اصلاح قانون مجازات اسلامی در کمیسیون قضایی",
    lead: "نمایندگان کمیسیون قضایی مجلس طرح اصلاح مواد مربوط به حبس را بررسی کردند.",
    body: "در این طرح، مجازات حبس و جایگزین‌های آن نیز مورد بازنگری قرار گرفت."
  }).classification, "standard");
  assert.equal(classifyEditorialRisk({
    title: "اصلاح قانون مجازات اسلامی در کمیسیون قضایی",
    lead: "نمایندگان کمیسیون قضایی مجلس طرح اصلاح مواد مربوط به حبس را بررسی کردند.",
    body: "در این طرح، بازداشت موقت متهمان نیز مورد بازنگری قرار گرفت."
  }).classification, "manager_review");
  // اما اگر حبس در موضوع خبر باشد و خبر تقنینی نباشد، همچنان مسدود است؛
  // واژه تقنینیِ فقط در متن، استثنا نمی‌سازد.
  assert.equal(classifyEditorialRisk({
    title: "حبس یک شهروند ایرانی",
    lead: "یک شهروند ایرانی به حبس محکوم شد.",
    body: "این حکم در حالی صادر شد که مجلس در حال بررسی طرحی است."
  }).classification, "manager_review");
});

test("a genuine arrest topic is sensitive even when the body mentions a bill", () => {
  assert.equal(classifyEditorialRisk({
    title: "بازداشت یک فعال مدنی در تهران",
    lead: "یک فعال مدنی در تهران بازداشت شد.",
    body: "مجلس در حال بررسی طرحی درباره حقوق شهروندی است."
  }).classification, "manager_review");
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


test("no role downgrades a former banned topic; senior manager is admin/development_manager only", () => {
  // قاعده شهرام: دسته ممنوعه مطلق و بدون override است؛ بارگذاری دستی مدیر
  // ارشد، مدیر رسانه یا سردبیر هم آن را به خبر عادی تبدیل نمی‌کند.
  const input = { title: "بازداشت یک فعال مدنی در تهران", geography: "domestic" };
  assert.equal(classifyEditorialRisk(input).classification, "manager_review");
  for (const actor of [null, { roles: ["reporter"] }, { roles: ["desk_editor"] }, { roles: ["seo_editor"] }, { roles: ["dept_society_editor"] }, { roles: ["admin"] }, { roles: ["development_manager"] }, { roles: ["media_manager"] }, { roles: ["chief_editor"] }]) {
    const result = classifyManualUploadRisk(input, actor);
    assert.equal(result.classification, "manager_review", JSON.stringify(actor));
    assert.equal(result.blocked, false);
    assert.equal(result.formerBanned, true);
    assert.equal(result.seniorManagerOverride, false);
    assert.equal(result.publishAllowed, false);
  }
  // تأیید نهایی خبر دیگران فقط مدیر ارشد است.
  assert.equal(isSeniorManager({ roles: ["admin"] }), true);
  assert.equal(isSeniorManager({ roles: ["development_manager"] }), true);
  assert.equal(isSeniorManager({ roles: ["media_manager"] }), true);
  for (const role of ["chief_editor", "managing_director", "desk_editor", "dept_society_editor", "reporter"]) {
    assert.equal(isSeniorManager({ roles: [role] }), false, role);
  }
});

test("legal-analysis mention of statutory imprisonment is not banned; genuine arrest subject is", () => {
  // اسکرین‌شات شهرام، ۴ دی ۱۴۰۵: ویرایش گزارش منتشرشده مؤسسات حقوقی با
  // «حبس تأدیبی» ماده ۵۵ قانون وکالت به‌اشتباه دسته ممنوعه گرفت.
  const report = classifyEditorialRisk({
    kicker: "گزارش تحلیلی فصل سوم",
    title: "پروانه وکیل نباید سهم و سرمایه‌ای شود که شرکای فاقد پروانه از آن بهره ببرند",
    lead: "شیوه‌نامه تازه مؤسسات حقوقی، چهار شریک فاقد پروانه را کنار یک وکیل نشانده است.",
    body: "<p>ماده ۵۵ قانون وکالت مصوب ۱۳۱۵ مقرر می‌کند هر شخصی که پروانه وکالت نداشته باشد، از مداخله در عمل وکالت ممنوع است و برای متخلف یک تا شش ماه حبس تأدیبی پیش‌بینی شده است.</p>",
    deskTitle: "گزارش روز",
    production_format: "analytical_report"
  });
  assert.equal(report.classification, "standard");
  assert.equal(report.blocked, false);
  // همان متن در مسیر ویرایش خبر منتشرشده (روتیتر چسبیده به تیتر) هم می‌گذرد.
  assert.equal(classifyEditorialRisk({
    title: "گزارش تحلیلی فصل سوم پروانه وکیل نباید سهم و سرمایه‌ای شود که شرکای فاقد پروانه از آن بهره ببرند",
    lead: "شیوه‌نامه تازه مؤسسات حقوقی، چهار شریک فاقد پروانه را کنار یک وکیل نشانده است.",
    body: "ماده ۵۵ قانون وکالت مقرر می‌کند برای متخلف یک تا شش ماه حبس تأدیبی پیش‌بینی شده است."
  }).classification, "standard");
  // موضوع واقعی ممنوعه برای همه نقش‌ها مسدود می‌ماند، حتی با پوشش تحلیلی.
  for (const input of [
    { title: "بازداشت یک فعال مدنی در تهران", lead: "او بازداشت شد." },
    { kicker: "گزارش تحلیلی فصل سوم", title: "حبس یک شهروند ایرانی", lead: "یک شهروند ایرانی به حبس محکوم شد.", production_format: "analytical_report" },
    { title: "گزارش تحلیلی وکالت", body: "ماده ۵۵ قانون وکالت حبس تأدیبی دارد. یک وکیل دیروز بازداشت شد." }
  ]) {
    assert.equal(classifyEditorialRisk(input).classification, "manager_review", input.title);
    for (const role of ["admin", "development_manager", "chief_editor", "desk_editor", "reporter"]) {
      assert.equal(classifyManualUploadRisk(input, { roles: [role] }).classification, "manager_review", role);
    }
  }
});
