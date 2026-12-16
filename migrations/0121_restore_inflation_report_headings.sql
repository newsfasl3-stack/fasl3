-- Migration 0121: restore analytical-report subheadings on the inflation
-- report (Shahram, 26 Azar 1405: «قالب گزارش هم تغییر کرد» — subheadings
-- rendered as plain body paragraphs). The panel editor flattened <h2>
-- headings to plain text and a later save stored them as ordinary
-- paragraphs; convert the five known heading paragraphs back to <h2>,
-- whether stored as <p>…</p> or as plain-text lines.
UPDATE articles SET
  production_format='analytical_report',
  body=replace(replace(replace(replace(replace(
    replace(replace(replace(replace(replace(body,
      '<p>تورم ماهانه، نقطه‌به‌نقطه و سالانه چه تفاوتی دارند؟</p>', '<h2>تورم ماهانه، نقطه‌به‌نقطه و سالانه چه تفاوتی دارند؟</h2>'),
      '<p>چرا افت نرخ تورم، سفره را ارزان نمی‌کند؟</p>', '<h2>چرا افت نرخ تورم، سفره را ارزان نمی‌کند؟</h2>'),
      '<p>حقوق ملت در برابر آمار؛ شفافیت، تکلیف دولت است</p>', '<h2>حقوق ملت در برابر آمار؛ شفافیت، تکلیف دولت است</h2>'),
      '<p>شهروند در برابر گرانی چه راه عملی دارد؟</p>', '<h2>شهروند در برابر گرانی چه راه عملی دارد؟</h2>'),
      '<p>معیار داوری وعده کاهش تورم چیست؟</p>', '<h2>معیار داوری وعده کاهش تورم چیست؟</h2>'),
      char(10) || 'تورم ماهانه، نقطه‌به‌نقطه و سالانه چه تفاوتی دارند؟' || char(10), char(10) || '<h2>تورم ماهانه، نقطه‌به‌نقطه و سالانه چه تفاوتی دارند؟</h2>' || char(10)),
      char(10) || 'چرا افت نرخ تورم، سفره را ارزان نمی‌کند؟' || char(10), char(10) || '<h2>چرا افت نرخ تورم، سفره را ارزان نمی‌کند؟</h2>' || char(10)),
      char(10) || 'حقوق ملت در برابر آمار؛ شفافیت، تکلیف دولت است' || char(10), char(10) || '<h2>حقوق ملت در برابر آمار؛ شفافیت، تکلیف دولت است</h2>' || char(10)),
      char(10) || 'شهروند در برابر گرانی چه راه عملی دارد؟' || char(10), char(10) || '<h2>شهروند در برابر گرانی چه راه عملی دارد؟</h2>' || char(10)),
      char(10) || 'معیار داوری وعده کاهش تورم چیست؟' || char(10), char(10) || '<h2>معیار داوری وعده کاهش تورم چیست؟</h2>' || char(10)),
  updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug='inflation-rate-decline-living-costs';
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
 SELECT 'report-headings-0121-inflation', NULL, 'article_report_headings_restored', 'article', id, '{"migration":"0121","reason":"Shahram: analytical report subheadings rendered as plain paragraphs"}' FROM articles WHERE slug='inflation-rate-decline-living-costs';
