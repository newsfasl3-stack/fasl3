-- Migration 0063: Iranian-priority, relevance-checked covers for the last ten
-- published articles (Shahram, 14 Dec 2026: «عکس‌های ده خبر آخر سایت را بر
-- همین اساس اصلاح کنید»). Five domestic covers were non-Iranian or irrelevant
-- and are replaced with relevant Iranian free-licence photos (visually verified,
-- landscape, no people). The other five (Baharestan parliament x2, IBA gavel,
-- Peace Palace The Hague, human-robot) are relevant and already Iranian or
-- international-subject appropriate, so they stay untouched.

UPDATE articles SET
  image_url = 'https://upload.wikimedia.org/wikipedia/commons/1/13/Bakery_%28275129893%29.jpg',
  image_alt = 'نان بربری تازه؛ نماد هزینه معیشت خانوار',
  image_credit = 'Farhad sh from Tehran, Iran',
  image_license = 'CC BY 2.0',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Bakery_(275129893).jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'livelihood-payment-employees-pensioners-3-million' AND status = 'published';

UPDATE articles SET
  image_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d7/Abu_Reyahan_al-Biruni_Middle_School_-_Nishapur_094.JPG/1280px-Abu_Reyahan_al-Biruni_Middle_School_-_Nishapur_094.JPG',
  image_alt = 'کلاس خالی مدرسه ابوریحان بیرونی نیشابور',
  image_credit = 'Sonia Sevilla',
  image_license = 'CC BY-SA 3.0',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Abu_Reyahan_al-Biruni_Middle_School_-_Nishapur_094.JPG',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'compulsory-education-bill-parents-prevent-schooling' AND status = 'published';

UPDATE articles SET
  image_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1a/Shahid_Rajaee_Port_2020-01-28_21.jpg/1280px-Shahid_Rajaee_Port_2020-01-28_21.jpg',
  image_alt = 'جرثقیل‌ها و کشتی‌های باری در بندر شهید رجایی',
  image_credit = 'Emad Yeganehdoost',
  image_license = 'CC BY 4.0',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Shahid_Rajaee_Port_2020-01-28_21.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'exporters-currency-commitment-deadline-extension-snsc' AND status = 'published';

UPDATE articles SET
  image_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f2/Sharif_University_of_Technology_July%2C_19%2C2016_-Tehran%2CIran_-_panoramio.jpg/1280px-Sharif_University_of_Technology_July%2C_19%2C2016_-Tehran%2CIran_-_panoramio.jpg',
  image_alt = 'ساختمان ابن‌سینای دانشگاه صنعتی شریف تهران',
  image_credit = 'Behrooz Rezvani',
  image_license = 'CC BY 3.0',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Sharif_University_of_Technology_July,_19,2016_-Tehran,Iran_-_panoramio.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'educational-justice-bill-final-review' AND status = 'published';

UPDATE articles SET
  image_url = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0b/Tehran_Courthouse.JPG/1280px-Tehran_Courthouse.JPG',
  image_alt = 'نمای ساختمان دادگستری تهران',
  image_credit = 'مانفی، مالکیت عمومی (Public domain)',
  image_license = 'Public domain',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Tehran_Courthouse.JPG',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'electronic-bail-judiciary-directive' AND status = 'published';

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json) VALUES
  ('correct-0063-livelihood', NULL, 'article_image_replaced', 'article', 'livelihood-payment-employees-pensioners-3-million',
   '{"migration":"0063","note":"Non-Iranian grocery eggs replaced with Iranian barbari bread photo, CC BY 2.0"}'),
  ('correct-0063-compulsory-education', NULL, 'article_image_replaced', 'article', 'compulsory-education-bill-parents-prevent-schooling',
   '{"migration":"0063","note":"Irrelevant Sydney building replaced with empty Iranian school classroom, CC BY-SA 3.0"}'),
  ('correct-0063-exporters', NULL, 'article_image_replaced', 'article', 'exporters-currency-commitment-deadline-extension-snsc',
   '{"migration":"0063","note":"Bremerhaven port replaced with Shahid Rajaee Port Iran, CC BY 4.0"}'),
  ('correct-0063-educational-justice', NULL, 'article_image_replaced', 'article', 'educational-justice-bill-final-review',
   '{"migration":"0063","note":"Kanazawa University replaced with Sharif University of Technology Tehran, CC BY 3.0"}'),
  ('correct-0063-electronic-bail', NULL, 'article_image_replaced', 'article', 'electronic-bail-judiciary-directive',
   '{"migration":"0063","note":"Generic gavel replaced with Tehran Courthouse, public domain"}');
