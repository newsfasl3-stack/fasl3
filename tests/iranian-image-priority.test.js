import test from "node:test";
import assert from "node:assert/strict";
import {
  buildImageSearchPlan,
  evaluate,
  imageCoreTerms,
  iranianImageScore,
  isDomesticImageSubject,
  rankImageCandidates
} from "../src/images.js";

function page({ title, description = "", categories = "", license = "CC BY 4.0", artist = "Example" }) {
  return {
    title: "File:" + title,
    imageinfo: [{
      width: 1600, height: 1000, mime: "image/jpeg",
      thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Example.jpg/1024px-Example.jpg",
      descriptionurl: "https://commons.wikimedia.org/wiki/File:" + title.replaceAll(" ", "_"),
      extmetadata: {
        LicenseShortName: { value: license },
        Artist: { value: artist },
        ObjectName: { value: title },
        ImageDescription: { value: description },
        Categories: { value: categories },
        Restrictions: { value: "" },
        DateTimeOriginal: { value: "2026-12-20 10:00:00" }
      }
    }]
  };
}

const COIN_TEHRAN = {
  title: "قیمت سکه چقدر شد و بازار تهران چگونه بسته شد؟",
  lead: "قیمت سکه امامی در بازار تهران اعلام شد",
  geography: "domestic"
};

test("domestic coin article searches Iranian licensed photos first", () => {
  const plan = buildImageSearchPlan(COIN_TEHRAN, ["gold coins close up"]);
  const queries = plan.flatMap((stage) => stage.queries);
  assert.equal(plan[0].domestic, true);
  assert.ok(queries.includes("Tehran gold coins close up"));
  assert.ok(queries.includes("Iran gold coins close up"));
  assert.ok(queries.includes('gold coins close up incategory:"Iran"'));
  assert.ok(queries.includes("تهران سکه طلا بازار"));
  assert.ok(plan[0].requiredTerms.includes("سکه"));
  // عبارت ایران‌محور پیش از عبارت عمومی همان مرحله می‌آید.
  assert.ok(queries.indexOf("Tehran gold coins close up") < queries.indexOf("gold coins close up"));
});

test("international article does not get Iranian priority queries", () => {
  const plan = buildImageSearchPlan(
    { title: "دادگاه لندن درباره سکه طلا رأی داد", desk_title: "بین‌الملل", geography: "international" },
    ["gold coins close up"]
  );
  const queries = plan.flatMap((stage) => stage.queries);
  assert.equal(plan[0].domestic, false);
  assert.ok(!queries.some((q) => /iran|tehran|ایران|تهران/i.test(q)));
  assert.equal(isDomesticImageSubject({ title: "خبر دادگاه لندن", desk_title: "بین‌الملل" }), false);
  assert.equal(isDomesticImageSubject(COIN_TEHRAN), true);
});

test("Iranian priority is enforced order for domestic news, not a tie-break", () => {
  const iranian = { page: page({ title: "Gold coins in Tehran bazaar.jpg", categories: "Category:Tehran" }), score: 7 };
  const foreign = { page: page({ title: "Gold coins close up.jpg", description: "Gold coins" }), score: 7 };
  const strongerForeign = { page: page({ title: "Gold coins bullion market.jpg" }), score: 12 };
  for (const c of [iranian, foreign, strongerForeign]) c.iranianScore = iranianImageScore(c.page);
  assert.ok(iranian.iranianScore > 0);
  assert.equal(foreign.iranianScore, 0);
  // تساوی ارتباط: ایرانی اول.
  assert.equal(rankImageCandidates([foreign, iranian], { domestic: true })[0], iranian);
  // دستور شهرام: نامزد ایرانی واجد شرایط همیشه پیش از خارجی است، حتی با
  // امتیاز ارتباط کمتر؛ دروازه ارتباط پیش‌تر در evaluate اعمال شده است.
  assert.equal(rankImageCandidates([iranian, strongerForeign], { domestic: true })[0], iranian);
  // خبر بین‌المللی: اولویت ایرانی اعمال نمی‌شود.
  assert.equal(rankImageCandidates([foreign, iranian], { domestic: false })[0], foreign);
});

test("Iranian photo still needs explicit free licence, credit and relevance", () => {
  const re = /\b(gold|coins|tehran)\b/i;
  const requiredTerms = ["gold", "coin", "coins", "سکه", "طلا"];
  const noLicence = page({ title: "Gold coins Tehran.jpg", license: "All rights reserved" });
  assert.equal(evaluate(noLicence, re, new Set(), { requiredTerms }), "license");
  const ncLicence = page({ title: "Gold coins Tehran.jpg", license: "CC BY-NC 4.0" });
  assert.equal(evaluate(ncLicence, re, new Set(), { requiredTerms }), "license");
  const noArtist = page({ title: "Gold coins Tehran.jpg", artist: "" });
  assert.equal(evaluate(noArtist, re, new Set(), { requiredTerms }), "no_artist");
  const irrelevantIranian = page({ title: "Tehran historic building.jpg", description: "Old building in Tehran" });
  assert.equal(evaluate(irrelevantIranian, re, new Set(), { requiredTerms }), "irrelevant");
  const personIranian = page({ title: "Gold coins Tehran bazaar.jpg", description: "People buying gold coins in Tehran" });
  assert.equal(evaluate(personIranian, re, new Set(), { requiredTerms }), "person");
  const goodIranian = page({ title: "Gold coins Tehran bazaar.jpg", categories: "Category:Grand Bazaar, Tehran" });
  assert.equal(evaluate(goodIranian, re, new Set(), { requiredTerms }), null);
});

test("Persian query terms survive core-term extraction", () => {
  assert.deepEqual(imageCoreTerms("تهران سکه طلا بازار"), ["تهران", "سکه", "طلا", "بازار"]);
  assert.deepEqual(imageCoreTerms('gold coins incategory:"Iran"'), ["gold", "coins"]);
});

test("domestic concert article: Iranian hall first, foreign political press photo rejected", () => {
  const article = {
    title: "لغو کنسرت‌ها چه تبعاتی دارد و موضع دولت چیست؟",
    lead: "رییس دفتر رییس‌جمهور لغو کنسرت‌های دارای مجوز قانونی را خلاف قانون دانست",
    geography: "domestic"
  };
  const plan = buildImageSearchPlan(article, ["government building exterior"]);
  // موضوع کنسرت بر واژه عمومی دولت مقدم است و مرحله نخست ایران‌محور است.
  assert.equal(plan[0].kind, "documentary-iranian");
  assert.ok(plan[0].queries.some((q) => /vahdat|roudaki|concert/i.test(q)));
  assert.ok(plan[0].requiredTerms.includes("concert"));
  assert.ok(!plan[0].requiredTerms.includes("government"));
  assert.ok(!plan[0].requiredTerms.includes("official"));
  const requiredTerms = plan[0].requiredTerms;
  // نمونه واقعی: کنفرانس خبری نتانیاهو با پرچم اسرائیل و آمریکا.
  const netanyahu = page({
    title: "Netanyahu press conference with Israeli flag and American flag.jpg",
    description: "Benjamin Netanyahu at a government press conference",
    categories: "Category:Benjamin Netanyahu|Category:Flags of Israel"
  });
  assert.equal(
    evaluate(netanyahu, /\b(government|concert|official)\b/i, new Set(), { requiredTerms, domestic: true }),
    "person"
  );
  // حتی بدون واژه شخص/کنفرانس، چهره و پرچم خارجی برای خبر داخلی رد است.
  const foreignFlags = page({
    title: "Netanyahu government building Israeli flag.jpg",
    description: "Government building with the flag of Israel",
    categories: "Category:Netanyahu"
  });
  assert.equal(
    evaluate(foreignFlags, /\b(government|concert)\b/i, new Set(), { requiredTerms: ["government", "concert"], domestic: true }),
    "foreign_political"
  );
  // نمای بیرونی تالار رودکی، هرچند ایرانی و آزاد، برای خواننده ساختمان
  // عمومی است و موضوع کنسرت را نشان نمی‌دهد؛ شهرام گفت «بازهم بی‌ارتباط
  // است». ارتباط جلد تشخیص‌پذیری بصری است، نه فقط فراداده.
  const roudaki = page({
    title: "Roudaki Hall.jpg",
    description: "Roudaki Hall, Vahdat Hall concert hall in Tehran, Iran",
    categories: "Category:Vahdat Hall|Category:Tehran",
    license: "Public domain",
    artist: "Tehran Pariroz"
  });
  assert.equal(
    evaluate(roudaki, /\b(concert|vahdat|roudaki)\b/i, new Set(), {
      requiredTerms, domestic: true, recognizableTerms: plan[0].recognizableTerms
    }),
    "not_recognizable"
  );
  assert.ok(iranianImageScore(roudaki) > 0);
  // نمای داخلی سالن خالی با سن و صندلی‌ها در نگاه اول کنسرت است و پذیرفته می‌شود.
  const interior = page({
    title: "Vahdat Hall auditorium interior stage.jpg",
    description: "Empty concert hall auditorium in Tehran, Iran: red seats and balconies facing the stage with curtain and grand piano",
    categories: "Category:Vahdat Hall|Category:Tehran",
    license: "CC BY-SA 4.0",
    artist: "Example"
  });
  assert.equal(
    evaluate(interior, /\b(concert|stage|auditorium)\b/i, new Set(), {
      requiredTerms, domestic: true, recognizableTerms: plan[0].recognizableTerms
    }),
    null
  );
  // پرس‌وجوهای مرحله نخست داخلی/سن‌محورند، نه نمای بیرونی ساختمان.
  assert.ok(plan[0].queries.some((q) => /interior|stage|auditorium/i.test(q)));
  assert.ok(!plan[0].queries.some((q) => /exterior/i.test(q)));
});
