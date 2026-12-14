-- دسته‌بندی بانک منابع: هر منبع یک دسته دارد و شمار هر دسته در پنل دیده می‌شود.
ALTER TABLE source_bank ADD COLUMN category TEXT NOT NULL DEFAULT 'other'
  CHECK (category IN ('official_regulations','judiciary','advocacy','government_parliament','agencies','economic','international','provincial','other'));
ALTER TABLE source_bank ADD COLUMN category_manual INTEGER NOT NULL DEFAULT 0;

UPDATE source_bank SET category = CASE
  WHEN domain IN ('rrk.ir','qavanin.ir','dotic.ir','foia.iran.gov.ir') THEN 'official_regulations'
  WHEN domain IN ('mizanonline.ir','adliran.ir','divan-edalat.ir','dadrahnama.ir','ssaa.ir','lmo.ir','prisons.ir') THEN 'judiciary'
  WHEN domain IN ('vokalapress.ir','ibanet.org','icbar.ir','scoda.org','haghparvar.ir') THEN 'advocacy'
  WHEN domain IN ('dolat.ir','sccr.ir','majlis.ir','rc.majlis.ir','icana.ir','president.ir','leader.ir','maslahat.ir','shora-gc.ir','mporg.ir') THEN 'government_parliament'
  WHEN domain IN ('intamedia.ir','tax.gov.ir','cbi.ir','donya-e-eqtesad.com','eghtesadonline.com','ecoiran.com','econews.ir','banker.ir','bloomberg.com','ft.com') THEN 'economic'
  WHEN domain IN ('bbc.com','dw.com','france24.com','theguardian.com','aljazeera.com','reuters.com','apnews.com','afp.com','economist.com','nytimes.com','washingtonpost.com','middleeasteye.net','al-monitor.com','euronews.com','ungeneva.org','un.org','hudoc.echr.coe.int','coe.int','icj-cij.org','ilo.org','ohchr.org','worldbank.org') THEN 'international'
  WHEN domain IN ('isna.ir','irna.ir','tasnimnews.com','tasnimnews.ir','mehrnews.com','farsnews.ir','ilna.ir','khabaronline.ir','entekhab.ir','asriran.com','tabnak.ir','fararu.com','hamshahrionline.ir','noyabpress.ir','ana.ir','snn.ir','iqna.ir','shabestan.ir','nournews.ir','alef.ir','baztab.ir','iribnews.ir','pana.ir') THEN 'agencies'
  WHEN name LIKE '%روزنامه رسمی%' OR name LIKE '%قوانین و مقررات%' THEN 'official_regulations'
  WHEN name LIKE '%قوه قضاییه%' OR name LIKE '%دادگستری%' OR name LIKE '%دیوان عدالت%' OR name LIKE '%ثبت اسناد%' OR name LIKE '%پزشکی قانونی%' THEN 'judiciary'
  WHEN name LIKE '%وکلا%' OR name LIKE '%وکالت%' OR name LIKE '%داوری%' THEN 'advocacy'
  WHEN name LIKE '%مجلس شورای اسلامی%' OR name LIKE '%ریاست‌جمهوری%' OR name LIKE '%شورای نگهبان%' OR name LIKE '%مجمع تشخیص%' OR name LIKE '%وزارت%' THEN 'government_parliament'
  WHEN name LIKE '%بانک مرکزی%' OR name LIKE '%امور مالیاتی%' OR name LIKE '%بورس%' OR name LIKE '%اقتصاد%' OR name LIKE '%گمرک%' THEN 'economic'
  WHEN name LIKE '%بین‌المللی%' OR name LIKE '%سازمان ملل%' OR name LIKE '%دادگاه اروپایی%' THEN 'international'
  WHEN name LIKE '%استان%' THEN 'provincial'
  WHEN name LIKE '%خبرگزاری%' OR name LIKE '%پایگاه خبری%' OR name LIKE '%روزنامه%' THEN 'agencies'
  WHEN source_type = 'official' THEN 'official_regulations'
  ELSE 'other'
END;

CREATE INDEX IF NOT EXISTS idx_source_bank_category ON source_bank(category, name);
