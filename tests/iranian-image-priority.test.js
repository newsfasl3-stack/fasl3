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
        Restrictions: { value: "" }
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

test("Iranian priority breaks relevance ties, never overrides relevance", () => {
  const iranian = { page: page({ title: "Gold coins in Tehran bazaar.jpg", categories: "Category:Tehran" }), score: 7 };
  const foreign = { page: page({ title: "Gold coins close up.jpg", description: "Gold coins" }), score: 7 };
  const strongerForeign = { page: page({ title: "Gold coins bullion market.jpg" }), score: 12 };
  for (const c of [iranian, foreign, strongerForeign]) c.iranianScore = iranianImageScore(c.page);
  assert.ok(iranian.iranianScore > 0);
  assert.equal(foreign.iranianScore, 0);
  // تساوی ارتباط: ایرانی اول.
  assert.equal(rankImageCandidates([foreign, iranian], { domestic: true })[0], iranian);
  // ارتباط قوی‌تر خارجی بر اولویت ایرانی مقدم است.
  assert.equal(rankImageCandidates([iranian, strongerForeign], { domestic: true })[0], strongerForeign);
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
