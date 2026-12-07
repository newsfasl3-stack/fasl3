-- تثبیت ساختار خبری فصل سوم بر پایه شش دپارتمان مصوب
UPDATE desks
SET is_active = CASE WHEN code IN ('rights','society','education-public','economy','multimedia','world') THEN 1 ELSE 0 END,
    title = CASE code
      WHEN 'rights' THEN 'حقوق شهروندی'
      WHEN 'society' THEN 'حقوق و جامعه'
      WHEN 'education-public' THEN 'آموزش حقوقی'
      WHEN 'economy' THEN 'حقوق کسب‌وکار و اقتصاد'
      WHEN 'multimedia' THEN 'چندرسانه‌ای'
      WHEN 'world' THEN 'بین‌الملل'
      ELSE title
    END
WHERE 1=1;

-- دپارتمان‌های تحریریه خارج از شش‌گانه از ساختار فعال خارج می‌شوند؛ سایر واحدهای سازمانی حفظ می‌شوند.
UPDATE org_units
SET is_active=0, updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE unit_type='editorial'
  AND linked_desk_id IS NOT NULL
  AND linked_desk_id NOT IN (SELECT id FROM desks WHERE code IN ('rights','society','education-public','economy','multimedia','world')));

-- منابع و کانال‌های متصل به دپارتمان‌های خارج از ساختار متوقف می‌شوند تا خبر در میز نامعتبر تولید یا توزیع نشود.
UPDATE radar_sources SET is_active=0
WHERE desk_id IS NOT NULL
  AND desk_id NOT IN (SELECT id FROM desks WHERE code IN ('rights','society','education-public','economy','multimedia','world'));

UPDATE desk_telegram_channels SET is_active=0
WHERE desk_id NOT IN (SELECT id FROM desks WHERE code IN ('rights','society','education-public','economy','multimedia','world'));

UPDATE org_units
SET title = CASE code
  WHEN 'department-citizenship' THEN 'دپارتمان حقوق شهروندی'
  WHEN 'department-law-society' THEN 'دپارتمان حقوق و جامعه'
  WHEN 'department-public-education' THEN 'دپارتمان آموزش حقوقی'
  WHEN 'department-business-innovation-economy' THEN 'دپارتمان حقوق کسب‌وکار و اقتصاد'
  WHEN 'department-multimedia-social' THEN 'دپارتمان چندرسانه‌ای'
  WHEN 'department-international' THEN 'دپارتمان بین‌الملل'
  ELSE title
END,
updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE code IN ('department-citizenship','department-law-society','department-public-education','department-business-innovation-economy','department-multimedia-social','department-international');
