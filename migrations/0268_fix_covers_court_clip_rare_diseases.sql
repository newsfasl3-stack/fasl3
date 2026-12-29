-- Shahram supplied the national rare-diseases document cover himself (29 Dec 2026);
-- previous media cover light version was broken on homepage. Manual-lock it.
UPDATE articles SET
  image_url='https://faslesevom.ir/cover-rare-diseases-national-document.jpg',
  image_alt='جلد سند ملی بیماری‌های نادر ایران',
  image_credit='تصویر ارسالی مدیر رسانه',
  image_license='Fasl-e Sevom',
  image_source_url='https://faslesevom.ir/cover-rare-diseases-national-document.jpg',
  image_manual=1,
  updated_at='2026-12-29T09:50:00Z'
WHERE slug='snd-mly-bymary-hay-nadr-tsvyb-shd-ama-hnvz-ajrayy-nshdh-ast';
