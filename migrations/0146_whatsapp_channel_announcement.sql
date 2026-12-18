-- اطلاعیه شهرام ۲۷ آذر ۱۴۰۵: راه‌اندازی کانال رسمی واتس‌اپ فصل سوم
INSERT OR IGNORE INTO articles (id,desk_id,title,slug,lead,body,status,seo_title,meta_description,importance_score,image_url,image_alt,image_credit,image_license,published_at,created_at,updated_at) VALUES (
'announcement-20261218-whatsapp-channel','desk-multimedia',
'فصل سوم؛ روایت حقوق ملت، این‌بار در واتس‌اپ',
'fasl-sevom-whatsapp-channel',
'پایگاه خبری «فصل سوم» در ادامه توسعه فعالیت‌های رسانه‌ای خود و با هدف تسهیل دسترسی مخاطبان به اخبار، گزارش‌ها و تحلیل‌های حقوقی و اجتماعی، کانال رسمی خود را در پیام‌رسان واتس‌اپ راه‌اندازی کرده است.',
'<p>فصل سوم با رویکردی فراتر از بازنشر اخبار، تلاش می‌کند مسائل و رویدادهای روز جامعه را با نگاهی حقوقی و اجتماعی روایت کند و بستری برای آگاهی‌بخشی، آموزش حقوقی و پیگیری موضوعات مرتبط با حقوق ملت باشد.</p><p>در این مسیر، تازه‌ترین اخبار، گزارش‌ها و مطالب فصل سوم در حوزه‌های حقوق شهروندی، حقوق و جامعه، آموزش حقوقی، حقوق کسب‌وکار و اقتصاد، چندرسانه‌ای و تحولات بین‌المللی از طریق کانال واتس‌اپ نیز در دسترس مخاطبان قرار خواهد گرفت.</p><p>از همکاران ارجمند، وکلا، حقوقدانان، فعالان اجتماعی و همه علاقه‌مندان دعوت می‌کنیم با عضویت در این کانال و معرفی آن به دیگران، در گسترش دامنه اطلاع‌رسانی و تقویت این رسانه همراه ما باشند.</p><p>عضویت در کانال رسمی فصل سوم در واتس‌اپ: <a href="https://whatsapp.com/channel/0029Vb9cKlpHrDZo2TfYxY09" target="_blank" rel="noopener">https://whatsapp.com/channel/0029Vb9cKlpHrDZo2TfYxY09</a></p><p>فصل سوم<br>روایت حقوق ملت، پیگیری مسائل جامعه</p>',
'published',
'فصل سوم؛ روایت حقوق ملت، این‌بار در واتس‌اپ',
'کانال رسمی پایگاه خبری فصل سوم در واتس‌اپ راه‌اندازی شد؛ تازه‌ترین اخبار، گزارش‌ها و تحلیل‌های حقوقی و اجتماعی فصل سوم را در واتس‌اپ دنبال کنید.',
90,'https://faslesevom.ir/cover-whatsapp-channel.jpg','نشان پایگاه خبری فصل سوم؛ کانال رسمی واتس‌اپ','فصل سوم','نشان رسمی فصل سوم',
'2026-12-18T19:35:00Z','2026-12-18T19:35:00Z','2026-12-18T19:35:00Z');
UPDATE articles SET image_manual = 1, image_source_url = 'https://faslesevom.ir/cover-whatsapp-channel.jpg' WHERE slug = 'fasl-sevom-whatsapp-channel';
INSERT OR IGNORE INTO sources (id,title,source_type,url,reliability_note) VALUES
('src-whatsapp-channel-fasl3','کانال رسمی فصل سوم در واتس‌اپ','media','https://whatsapp.com/channel/0029Vb9cKlpHrDZo2TfYxY09','کانال رسمی اعلام‌شده توسط شهرام مختاری، ۲۷ آذر ۱۴۰۵');
INSERT OR IGNORE INTO article_sources (article_id,source_id,note) VALUES
('announcement-20261218-whatsapp-channel','src-whatsapp-channel-fasl3',NULL);
INSERT OR IGNORE INTO audit_logs (id,actor_user_id,action,entity_type,entity_id,details_json) VALUES
('announcement-0146-1',NULL,'news_published','article','announcement-20261218-whatsapp-channel','{"migration":"0146","announcement_by":"Shahram","channel":"whatsapp"}');
