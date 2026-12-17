import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const sql = readFileSync(new URL("../migrations/0125_rewrite_five_report_headlines.sql", import.meta.url), "utf8");

const expected = {
  "sayad-cheque-registration-rights": "چک صیادی ثبت‌نشده اجراییه ندارد؛ پیش از تحویل کالا چه کنیم؟",
  "rent-deposit-loan-tenant-rights": "وام ودیعه مسکن؛ مستأجر با رهن بالاتر از سقف وام چه کند؟",
  "maternity-leave-return-to-work-rights": "مرخصی زایمان ۹ ماهه؛ حق بازگشت مادر شاغل به کار چیست؟",
  "day-worker-contract-insurance-rights": "کارگر روزمزد بدون قرارداد کتبی؛ حق بیمه و ایمنی او با کیست؟",
  "legal-aid-free-lawyer-rights": "وکیل رایگان در دادگاه؛ شرایط گرفتن وکیل معاضدتی و تسخیری",
};

test("five report headlines are fluent, SEO-length, slug-stable, seo_title mirrors title", () => {
  for (const [slug, headline] of Object.entries(expected)) {
    assert.ok(sql.includes(`WHERE slug = '${slug}'`), slug);
    assert.equal(sql.split(headline).length - 1, 2, `title+seo_title for ${slug}`);
    const len = Array.from(headline).length;
    assert.ok(len >= 50 && len <= 65, `${slug} headline length ${len}`);
  }
  assert.ok(!sql.includes("بی‌پولی نباید"), "old lawyer headline gone");
});
