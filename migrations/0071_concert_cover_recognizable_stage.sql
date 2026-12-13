-- Migration 0071: replace concert article cover again (Shahram, 14 Dec 2026:
-- «بازهم بی‌ارتباط است!!! واقعاً چرا؟»). The Roudaki Hall exterior from
-- migration 0069 reads as a generic office building; a reader cannot tell
-- it is a concert hall. Web/Google image search showed the relevant
-- composition is an empty hall interior (red seats, balconies, stage), but
-- the surfaced Iranian interior photos carry no explicit free licence, so
-- the cover is an AI-generated image matching that composition, stored
-- same-domain as a static asset. No visible label (Shahram's instruction);
-- origin recorded honestly in internal metadata below. Visually inspected:
-- empty red auditorium seats and curved balconies facing a stage with deep
-- red curtain, grand piano, music stands and empty orchestra chairs,
-- Persian tilework details; no people, no text, no logos, no flags.

UPDATE articles SET
  image_url = 'https://faslesevom.ir/concert-hall-empty-stage.jpg',
  image_alt = 'داخل سالن کنسرت خالی؛ صندلی‌های قرمز و بالکن‌ها رو به سن با پرده قرمز، پیانو و صندلی‌های ارکستر',
  image_credit = 'فصل سوم',
  image_license = 'تصویر تولیدشده با هوش مصنوعی',
  image_source_url = 'ai-generated://fasl3/concert-hall-empty-stage',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-1a8456ca-8459-415f-96ea-a96e5c1ed575' AND status = 'published';
