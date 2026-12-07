-- پاک‌سازی منابع خبرهای منتشرشده فصل سوم — مرحله ۱ از ۲ (منابع، پیش از اصلاح بدنه).
-- برای ۱۷ خبر دارای URL واقعی در 0020: عنوان کوتاه تمیز + source_type درست (UPSERT با شناسه‌های 0020).
-- ۲۷ خبر دیگر در 0020 مقدار url برابر NULL دارند و هیچ منبع پیونددادنی ندارند؛ برای آن‌ها ردیفی ساخته نمی‌شود
-- و ردیف‌های NULL هم حذف نمی‌شوند. جعبه منبع فقط url با شروع https:// را پیوند می‌کند، پس urlها عیناً همان URLهای 0020 اند.
-- idempotent: UPSERT + INSERT OR IGNORE + INSERT OR IGNORE برای audit (شناسه قطعی).
-- بازگشت: فایل rollback در ~/workspace/fasl3-cleanup-rollback-0027-0028.sql (عنوان‌ها و source_type='other' پیشین را برمی‌گرداند).
PRAGMA foreign_keys = ON;

-- گام ۱: تمیز کردن عنوان و نوع منبع (۱۸ ردیف sources در ۱۷ خبر).
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-economy-01-01', 'خبرگزاری مهر', 'media', 'https://mehrnews.com/x3dN4V')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-economy-09-01', 'کمیسیون اروپا', 'official', 'https://commission.europa.eu/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-economy-10-01', 'European Sting', 'media', 'https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-education-10-01', 'دادگاه اروپایی حقوق بشر', 'official', 'https://hudoc.echr.coe.int/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-multimedia-01-01', 'خبرگزاری مهر', 'media', 'https://mehrnews.com/x3dN4V')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-multimedia-08-01', 'خبرگزاری مهر', 'media', 'https://mehrnews.com/x3dNDS')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-multimedia-10-01', 'دادگاه اروپایی حقوق بشر', 'official', 'https://hudoc.echr.coe.int/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-rights-03-01', 'سازمان تأمین اجتماعی', 'official', 'https://newsroom.tamin24.ir/news/hkok-ml-mrkhs-zmn-br-mdrn-shghl-brkrr-shd/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-rights-05-01', 'خبرگزاری مهر', 'media', 'https://mehrnews.com/x3dHwV')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-rights-07-01', 'خبرگزاری مهر', 'media', 'https://mehrnews.com/x3dNDS')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-society-07-01', 'European Sting', 'media', 'https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-society-08-01', 'دادگاه اروپایی حقوق بشر', 'official', 'https://hudoc.echr.coe.int/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-world-01-01', 'دیوان بین‌المللی دادگستری', 'official', 'https://www.icj-cij.org/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-world-02-01', 'دادگاه اروپایی حقوق بشر', 'official', 'https://hudoc.echr.coe.int/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-world-02-02', '2EU', 'media', 'https://2eu.brussels/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-world-04-01', 'کمیسیون اروپا', 'official', 'https://commission.europa.eu/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-world-05-01', 'European Sting', 'media', 'https://europeansting.com/2026/12/04/gig-economy-rights-of-platform-workers-reinforced/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;
INSERT INTO sources (id, title, source_type, url) VALUES ('restored-src-world-06-01', 'دادگاه اروپایی حقوق بشر', 'official', 'https://hudoc.echr.coe.int/')
  ON CONFLICT(id) DO UPDATE SET title=excluded.title, source_type=excluded.source_type, url=excluded.url;

-- گام ۲: پیوند مقاله↔منبع (از پیش در 0020 هست؛ INSERT OR IGNORE فقط نگهبان idempotent بودن است).
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-economy-01', 'restored-src-economy-01-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-economy-09', 'restored-src-economy-09-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-economy-10', 'restored-src-economy-10-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-education-10', 'restored-src-education-10-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-multimedia-01', 'restored-src-multimedia-01-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-multimedia-08', 'restored-src-multimedia-08-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-multimedia-10', 'restored-src-multimedia-10-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-rights-03', 'restored-src-rights-03-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-rights-05', 'restored-src-rights-05-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-rights-07', 'restored-src-rights-07-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-society-07', 'restored-src-society-07-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-society-08', 'restored-src-society-08-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-world-01', 'restored-src-world-01-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-world-02', 'restored-src-world-02-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-world-02', 'restored-src-world-02-02');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-world-04', 'restored-src-world-04-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-world-05', 'restored-src-world-05-01');
INSERT OR IGNORE INTO article_sources (article_id, source_id) VALUES ('restored-world-06', 'restored-src-world-06-01');

-- گام ۳: ثبت در audit_logs (یک ردیف برای هر خبر، ۱۷ ردیف).
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-economy-01', NULL, 'article_cleanup_0027', 'article', 'restored-economy-01',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-economy-01-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-economy-09', NULL, 'article_cleanup_0027', 'article', 'restored-economy-09',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-economy-09-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-economy-10', NULL, 'article_cleanup_0027', 'article', 'restored-economy-10',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-economy-10-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-education-10', NULL, 'article_cleanup_0027', 'article', 'restored-education-10',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-education-10-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-multimedia-01', NULL, 'article_cleanup_0027', 'article', 'restored-multimedia-01',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-multimedia-01-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-multimedia-08', NULL, 'article_cleanup_0027', 'article', 'restored-multimedia-08',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-multimedia-08-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-multimedia-10', NULL, 'article_cleanup_0027', 'article', 'restored-multimedia-10',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-multimedia-10-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-rights-03', NULL, 'article_cleanup_0027', 'article', 'restored-rights-03',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-rights-03-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-rights-05', NULL, 'article_cleanup_0027', 'article', 'restored-rights-05',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-rights-05-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-rights-07', NULL, 'article_cleanup_0027', 'article', 'restored-rights-07',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-rights-07-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-society-07', NULL, 'article_cleanup_0027', 'article', 'restored-society-07',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-society-07-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-society-08', NULL, 'article_cleanup_0027', 'article', 'restored-society-08',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-society-08-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-world-01', NULL, 'article_cleanup_0027', 'article', 'restored-world-01',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-world-01-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-world-02', NULL, 'article_cleanup_0027', 'article', 'restored-world-02',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-world-02-01', 'restored-src-world-02-02')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-world-04', NULL, 'article_cleanup_0027', 'article', 'restored-world-04',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-world-04-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-world-05', NULL, 'article_cleanup_0027', 'article', 'restored-world-05',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-world-05-01')));
INSERT OR IGNORE INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, details_json)
  VALUES ('cleanup-0027-audit-restored-world-06', NULL, 'article_cleanup_0027', 'article', 'restored-world-06',
    json_object('migration', '0027', 'scope', 'تمیز کردن عنوان و نوع منبع پیونددار خبر', 'source_ids', json_array('restored-src-world-06-01')));
