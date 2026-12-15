-- Migration 0101: replace logo (og-image) covers, 16 Dec 2026.
-- Shahram screenshot: «سیاستمداران سابق در پرونده انفجار بندر بیروت احضار
-- شدند» published with the Fasl-e Sevom logo as cover. Sweep of all 81
-- sitemap articles found one more logo cover: «فرصت ۶ روزه ثبت درخواست
-- کالابرگ جامانده». Both covers visually inspected, no source-attribution
-- writing on the image (tiny corner credits cropped out).
-- Beirut: destroyed port silo and cranes after the 2020 explosion,
-- Wikimedia Commons "Damages after 2020 Beirut explosions 1", CC BY 4.0.
-- Kalabarg: Tehran food-market stall with POS terminal and hijabi shopper,
-- Wikimedia Commons "20170418 In the East market Tehran", CC BY-SA 2.0.

UPDATE articles SET
  image_url = 'https://faslesevom.ir/cover-beirut-port-explosion.jpg',
  image_alt = 'ویرانی بندر بیروت پس از انفجار؛ سیلوی شکسته و جرثقیل‌های آسیب‌دیده کنار دریا',
  image_credit = 'Wikimedia Commons',
  image_license = 'CC BY 4.0',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:Damages_after_2020_Beirut_explosions_1.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-32ea407b-70fb-4c83-8271-8c3c2c9cd8e8' AND status = 'published';

UPDATE articles SET
  image_url = 'https://faslesevom.ir/cover-kalabarg-market.jpg',
  image_alt = 'غرفه مواد غذایی بازار تهران با دستگاه کارت‌خوان و خریداران؛ تصویر مفهومی کالابرگ الکترونیکی',
  image_credit = 'Wikimedia Commons',
  image_license = 'CC BY-SA 2.0',
  image_source_url = 'https://commons.wikimedia.org/wiki/File:20170418_In_the_East_market_Tehran.jpg',
  updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'draft-765787b6-7a7f-4de1-86df-ae5d8b8076bb' AND status = 'published';
