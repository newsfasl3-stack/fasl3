import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildImageSearchPlan, evaluate, imageCoreTerms, imageMetadataRelevant } from "../src/images.js";
import { assessDraftQuality, assessLegalAnalysisRelevance, hasGenericLegalFiller, needsProductionRegeneration } from "../src/drafts.js";

const drafts = readFileSync(new URL("../src/drafts.js", import.meta.url), "utf8");

function page({ title, description = "", categories = "" }) {
  return {
    title: "File:" + title,
    imageinfo: [{
      width: 1600, height: 1000, mime: "image/jpeg",
      thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Example.jpg/1024px-Example.jpg",
      descriptionurl: "https://commons.wikimedia.org/wiki/File:" + title.replaceAll(" ", "_"),
      extmetadata: {
        LicenseShortName: { value: "CC BY 4.0" },
        Artist: { value: "Example" },
        ObjectName: { value: title },
        ImageDescription: { value: description },
        Categories: { value: categories },
        Restrictions: { value: "" },
        DateTimeOriginal: { value: "2026-12-20 10:00:00" }
      }
    }]
  };
}

const COIN = { title: "قیمت سکه چقدر شد و بازار در ۲۲ آذر ۱۴۰۵ چگونه بسته شد؟", lead: "قیمت انواع قطعات سکه در بازار تهران اعلام شد" };

test("coin-market article searches gold coins, not generic bank buildings", () => {
  const plan = buildImageSearchPlan(COIN, ["bank building exterior"]);
  const queries = plan.flatMap((stage) => stage.queries);
  assert.ok(queries.includes("gold coins close up"));
  assert.ok(queries.includes("Tehran Grand Bazaar gold"));
  assert.ok(plan.every((stage) => stage.requiredTerms.includes("gold")));
});

test("unrelated European building is rejected for a coin article; gold coins pass", () => {
  const building = page({ title: "Historic building in Copenhagen.jpg", description: "Exterior of an old bank building" });
  assert.equal(
    evaluate(building, /\b(bank|gold|coins)\b/i, new Set(), { requiredTerms: ["gold", "coin", "coins", "bullion", "bazaar"] }),
    "irrelevant"
  );
  const coins = page({ title: "Gold coins close up.jpg", description: "Gold coins on a counter" });
  assert.equal(
    evaluate(coins, /\b(gold|coins)\b/i, new Set(), { requiredTerms: ["gold", "coin", "coins", "bullion", "bazaar"] }),
    null
  );
  assert.deepEqual(imageCoreTerms("bank building exterior"), ["bank"]);
  assert.equal(imageMetadataRelevant({ ...COIN, image_url: "x", image_alt: "ساختمان تاریخی", image_source_url: "https://commons.wikimedia.org/wiki/File:Historic_building.jpg" }), false);
  assert.equal(imageMetadataRelevant({ ...COIN, image_url: "x", image_alt: "سکه‌های طلا", image_source_url: "https://commons.wikimedia.org/wiki/File:Gold_coins.jpg" }), true);
});

test("generic legal filler from the coin draft is flagged for regeneration", () => {
  const filler = "بررسی حقوقی این رویداد نیازمند توجه به ضوابط حاکم بر بازار فلزات گرانبها و تکالیف نهادهای ناظر است. جزئیات دقیق مربوط به مقررات خاص مداخله در بازار طلا در منبع خبری نیامده است، اما مسئولیت حقوقی واحدهای صنفی بر اساس قوانین نظام صنفی قابل ارزیابی است.";
  const result = assessLegalAnalysisRelevance(filler);
  assert.equal(result.ok, false);
  assert.ok(result.issues.includes("generic_filler"));
  assert.equal(hasGenericLegalFiller(filler), true);
});

test("analysis tied to the event with named law and concrete duty passes", () => {
  const good = "خریدار سکه پیش از معامله باید از قیمت نهایی و اجرت آگاه شود؛ بر پایه ماده ۱۵ قانون نظام صنفی کشور، واحد صنفی موظف به درج قیمت و صدور صورتحساب است و حق مصرف‌کننده روشن است و او می‌تواند در صورت تخلف به اتاق اصناف شکایت کند تا تکلیف فروشنده و امکان جبران روشن شود.";
  assert.deepEqual(assessLegalAnalysisRelevance(good), { ok: true, issues: [] });
  const noLaw = "خریدار باید مراقب باشد و نهاد ناظر موظف به شفافیت است.";
  assert.ok(assessLegalAnalysisRelevance(noLaw).issues.includes("missing_named_law"));
});

test("existing coin draft routes back through production, not published as-is", () => {
  const body = Array.from({ length: 300 }, () => "واژه").join(" ") +
    " بررسی حقوقی این رویداد نیازمند توجه به ضوابط حاکم بر بازار فلزات گرانبها است.";
  assert.equal(needsProductionRegeneration({
    ...COIN, body, image_url: "https://faslesevom.ir/media/x.jpg",
    image_alt: "ساختمان تاریخی اروپایی", image_source_url: "https://commons.wikimedia.org/wiki/File:Historic_building.jpg"
  }), true);
  assert.ok(drafts.includes("LEGAL_ANALYSIS_IRRELEVANT"));
  assert.ok(drafts.includes("gold coins close up"));
  assert.ok(!drafts.includes("به نام کلی قانون یا نهاد بسنده کنید"));
});

test("draft quality checklist mirrors Wally gold-standard articles", () => {
  const filler = Array.from({ length: 300 }, () => "واژه").join(" ");
  const good = {
    title: "قیمت سکه چقدر شد و بازار چگونه بسته شد؟",
    lead: "به گزارش فصل سوم، خبرگزاری مهر اعلام کرد قیمت سکه در بازار تهران کاهش یافت.",
    body: [
      "قیمت سکه در بازار تهران کاهش یافت و فروشندگان نرخ تازه را در تابلوهای خود ثبت کردند تا خریدار پیش از معامله از مبلغ نهایی آگاه شود و تصمیم روشنی بگیرد.",
      "معامله‌گران می‌گویند تغییر قیمت ارز و طلای جهانی بر نرخ سکه اثر گذاشته است و خریداران برای روشن‌شدن مسیر بازار، خرید خود را با احتیاط بیشتری انجام می‌دهند.",
      filler,
      "خریدار سکه باید از قیمت نهایی آگاه شود؛ بر پایه ماده ۱۵ قانون نظام صنفی کشور، واحد صنفی موظف به درج قیمت و صدور صورتحساب است و حق مصرف‌کننده با شکایت به اتاق اصناف پیگیری می‌شود.",
      "نظارت بر قیمت سکه در روزهای آینده چگونه انجام می‌شود؟"
    ].join("\n\n")
  };
  assert.equal(assessDraftQuality(good, { title: "قیمت سکه در بازار تهران" }).ok, true);
  const bad = { ...good, title: "قیمت سکه اعلام شد", body: filler + " قیمت به ۲۵۲ میلیون تومان رسید." };
  const result = assessDraftQuality(bad, { title: "قیمت سکه در بازار تهران" });
  assert.equal(result.ok, false);
  assert.ok(result.issues.includes("headline_too_short"));
  assert.ok(result.issues.includes("unattributed_figure"));
  assert.ok(result.issues.includes("missing_named_law"));
  assert.ok(drafts.includes("نمونه طلایی ۱"));
  assert.ok(drafts.includes("نمونه طلایی ۲"));
  assert.ok(drafts.includes("DRAFT_QUALITY_FAILED"));
});

test("PACER document-list screenshot is rejected for an internet-tariff article; telecom antenna passes", () => {
  const pacer = page({
    title: "PACER docket document list data.jpg",
    description: "Screenshot of court filing list with data table",
    categories: "Screenshots|Court documents"
  });
  assert.equal(
    evaluate(pacer, /\b(data|computer|internet)\b/i, new Set(),
      { requiredTerms: ["telecommunications", "antenna", "internet", "fiber", "milad"] }),
    "document_screenshot"
  );
  const antenna = page({
    title: "Parabolic antennas on a telecommunications tower.jpg",
    description: "Telecommunications tower antennas against the sky"
  });
  assert.equal(
    evaluate(antenna, /\b(telecommunications|antenna)\b/i, new Set(),
      { requiredTerms: ["telecommunications", "antenna", "internet", "fiber", "milad"] }),
    null
  );
  const plan = buildImageSearchPlan(
    { title: "تعرفه اینترنت چه زمانی کیفیت ارتباطات را بهتر می‌کند؟", lead: "افزایش تعرفه اینترنت همراه اپراتورها اعلام شد" },
    ["computer circuit board"]
  );
  const queries = plan.flatMap((stage) => stage.queries);
  assert.ok(queries.includes("telecommunications tower antenna"));
  assert.ok(queries.includes("Milad Tower Tehran"));
  assert.ok(plan.every((stage) => !stage.requiredTerms.includes("data")));
});

test("land-grabbing article maps to aerial land parcels, never gold coins via «اطلاعات»", () => {
  const article = {
    title: "چگونه با فناوری می‌توان زمین‌خواری را مهار کرد؟",
    lead: "پنجره واحد مدیریت زمین با راهبری فنی وزارت ارتباطات و فناوری اطلاعات و مشارکت دستگاه‌های متولی راه‌اندازی شد",
    body: "این سامانه الکترونیکی به منظور مقابله با زمین‌خواری، پیشگیری از تغییر کاربری غیرمجاز و حفاظت از منابع طبیعی شکل گرفته است"
  };
  const plan = buildImageSearchPlan(article, ["gold coins"]);
  const queries = plan.flatMap((stage) => stage.queries);
  assert.ok(queries.includes("aerial view agricultural land parcels"));
  assert.ok(plan.every((stage) => stage.requiredTerms.includes("land")));
  assert.ok(plan.every((stage) => !stage.requiredTerms.includes("gold")));
  assert.equal(
    imageMetadataRelevant({ ...article, image_url: "x", image_alt: "سکه‌های طلای پهلوی", image_source_url: "https://commons.wikimedia.org/wiki/File:Pahlavi_gold_coins.jpg" }),
    false
  );
  assert.equal(
    imageMetadataRelevant({ ...article, image_url: "x", image_alt: "نمای هوایی قطعات زمین کشاورزی شهرستان زاوه", image_source_url: "https://commons.wikimedia.org/wiki/File:Fields_of_Zaveh_County.jpg" }),
    true
  );
  // «اطلاعات» alone must not trigger the coin topic either.
  const techPlan = buildImageSearchPlan(
    { title: "سامانه تازه وزارت ارتباطات و فناوری اطلاعات رونمایی شد", lead: "خدمات الکترونیکی دستگاه‌ها یکپارچه می‌شود" },
    []
  );
  assert.ok(techPlan.every((stage) => !stage.requiredTerms.includes("gold")));
});
