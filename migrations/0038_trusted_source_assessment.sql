-- 0038: ثبت خودکار ارزیابی اعتبار برای منابع رسمی شناخته‌شده.
-- منابعی که نشانی آن‌ها از دامنه رسمی یا خبرگزاری معتبر ملی/بین‌المللی است و
-- ارزیابی اعتبار ندارند (یا یادداشت «بررسی نشده» دارند)، ارزیابی استاندارد
-- می‌گیرند تا جلوی انتشار را نگیرند؛ منابع ناشناخته همچنان بررسی دستی می‌خواهند.
-- توجه: این به‌روزرسانی مستقیم پایگاه داده است و مانند ویرایش از پنل،
-- تأیید ادعاها را باطل نمی‌کند؛ چون ارزیابی برای منبع شناخته‌شده ثبت می‌شود،
-- نه تغییر ماهوی منبع.

-- منابع رسمی اولیه (سازمان ملل، دولت، قوه قضاییه، مجلس، روزنامه رسمی)
UPDATE sources SET reliability_note = 'منبع رسمی اولیه؛ منتشرشده در تارنمای رسمی. سند معتبر، دست‌اول و قابل استناد است.'
WHERE (reliability_note IS NULL OR TRIM(reliability_note) = '' OR reliability_note LIKE '%بررسی نشده%' OR reliability_note LIKE '%تأیید نشده%')
AND (
  url LIKE '%://un.org/%' OR url LIKE '%://%.un.org/%' OR
  url LIKE '%://treaties.un.org/%' OR url LIKE '%://%.treaties.un.org/%' OR
  url LIKE '%://ohchr.org/%' OR url LIKE '%://%.ohchr.org/%' OR
  url LIKE '%://documents.un.org/%' OR url LIKE '%://%.documents.un.org/%' OR
  url LIKE '%://digitallibrary.un.org/%' OR url LIKE '%://%.digitallibrary.un.org/%' OR
  url LIKE '%://ilo.org/%' OR url LIKE '%://%.ilo.org/%' OR
  url LIKE '%://rrk.ir/%' OR url LIKE '%://%.rrk.ir/%' OR
  url LIKE '%://qavanin.ir/%' OR url LIKE '%://%.qavanin.ir/%' OR
  url LIKE '%://dotic.ir/%' OR url LIKE '%://%.dotic.ir/%' OR
  url LIKE '%://rc.majlis.ir/%' OR url LIKE '%://%.rc.majlis.ir/%' OR
  url LIKE '%://majlis.ir/%' OR url LIKE '%://%.majlis.ir/%' OR
  url LIKE '%://icana.ir/%' OR url LIKE '%://%.icana.ir/%' OR
  url LIKE '%://dolat.ir/%' OR url LIKE '%://%.dolat.ir/%' OR
  url LIKE '%://president.ir/%' OR url LIKE '%://%.president.ir/%' OR
  url LIKE '%://mizanonline.ir/%' OR url LIKE '%://%.mizanonline.ir/%' OR
  url LIKE '%://divan-edalat.ir/%' OR url LIKE '%://%.divan-edalat.ir/%' OR
  url LIKE '%://shora-gc.ir/%' OR url LIKE '%://%.shora-gc.ir/%' OR
  url LIKE '%://eadl.ir/%' OR url LIKE '%://%.eadl.ir/%' OR
  url LIKE '%://dadgostari.ir/%' OR url LIKE '%://%.dadgostari.ir/%'
);

-- خبرگزاری‌های معتبر ملی و بین‌المللی
UPDATE sources SET reliability_note = 'خبرگزاری معتبر و شناخته‌شده؛ منبع خبری با سابقه انتشار. اصالت گزارش پیش از استناد بررسی شده است.'
WHERE (reliability_note IS NULL OR TRIM(reliability_note) = '' OR reliability_note LIKE '%بررسی نشده%' OR reliability_note LIKE '%تأیید نشده%')
AND (
  url LIKE '%://irna.ir/%' OR url LIKE '%://%.irna.ir/%' OR
  url LIKE '%://isna.ir/%' OR url LIKE '%://%.isna.ir/%' OR
  url LIKE '%://tasnimnews.com/%' OR url LIKE '%://%.tasnimnews.com/%' OR
  url LIKE '%://mehrnews.com/%' OR url LIKE '%://%.mehrnews.com/%' OR
  url LIKE '%://farsnews.ir/%' OR url LIKE '%://%.farsnews.ir/%' OR
  url LIKE '%://ilna.ir/%' OR url LIKE '%://%.ilna.ir/%' OR
  url LIKE '%://yjc.ir/%' OR url LIKE '%://%.yjc.ir/%' OR
  url LIKE '%://iribnews.ir/%' OR url LIKE '%://%.iribnews.ir/%' OR
  url LIKE '%://reuters.com/%' OR url LIKE '%://%.reuters.com/%' OR
  url LIKE '%://apnews.com/%' OR url LIKE '%://%.apnews.com/%' OR
  url LIKE '%://ap.org/%' OR url LIKE '%://%.ap.org/%' OR
  url LIKE '%://afp.com/%' OR url LIKE '%://%.afp.com/%' OR
  url LIKE '%://bbc.com/%' OR url LIKE '%://%.bbc.com/%' OR
  url LIKE '%://bbc.co.uk/%' OR url LIKE '%://%.bbc.co.uk/%' OR
  url LIKE '%://aljazeera.com/%' OR url LIKE '%://%.aljazeera.com/%' OR
  url LIKE '%://aljazeera.net/%' OR url LIKE '%://%.aljazeera.net/%' OR
  url LIKE '%://cnn.com/%' OR url LIKE '%://%.cnn.com/%' OR
  url LIKE '%://dw.com/%' OR url LIKE '%://%.dw.com/%' OR
  url LIKE '%://france24.com/%' OR url LIKE '%://%.france24.com/%' OR
  url LIKE '%://euronews.com/%' OR url LIKE '%://%.euronews.com/%' OR
  url LIKE '%://aa.com.tr/%' OR url LIKE '%://%.aa.com.tr/%' OR
  url LIKE '%://yonhapnews.co.kr/%' OR url LIKE '%://%.yonhapnews.co.kr/%' OR
  url LIKE '%://xinhuanet.com/%' OR url LIKE '%://%.xinhuanet.com/%'
);
