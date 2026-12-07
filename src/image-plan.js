// برنامه تصویر خبرهای منتشرشده.
// ورودی پین‌شده ({pin, alt}) فایل دقیق و از پیش بررسی‌شده در Wikimedia Commons را می‌گیرد:
// عکس واقعی با مجوز آزاد (CC0 ،CC BY ،CC BY-SA یا Public domain)، بدون زن بی‌حجاب و بدون چهره کودک؛
// برای آن‌ها جست‌وجوی جایگزین (FALLBACK) انجام نمی‌شود و اگر خبر عکس داشته باشد، عکس فعلی جایگزین می‌شود.
// سه خبر rights-05/07 از پیش عکس دارند و ورودی جست‌وجویی آن‌ها دست‌نخورده مانده است؛
// rights-03 پین شده است (Yawning Infant, August 2018.jpg — CC BY-SA 4.0، نوزاد تازه‌متولدشده؛
// عکس فعلی آن در اجرای بعدی جایگزین می‌شود).
const A = (alt, any, q) => [alt, any, q];

export const FALLBACK = A("تصویر آرشیوی مرتبط با حقوق و قانون", ["gavel", "courthouse", "court house", "justice", "law library", "scales"], ["gavel", "courthouse", "scales of justice", "law library books"]);

export const IMAGE_PLAN = {
  "restored-rights-03": [{ pin: "https://commons.wikimedia.org/wiki/File:Yawning_Infant,_August_2018.jpg", alt: "تصویر آرشیوی مرتبط با بارداری و مرخصی زایمان" }], // CC BY-SA 4.0 — Yawning Infant, August 2018.jpg (4035×2690، نسبت ۱٫۵)
  "restored-rights-05": [A("تصویر آرشیوی از جمع‌آوری و بازیافت پسماند", ["waste", "recycling", "garbage", "landfill", "trash"], ["waste recycling sorting", "landfill waste", "garbage collection"])],
  "restored-rights-07": [A("تصویر آرشیوی از تالاب و جریان آب", ["gavkhouni", "gavkhuni", "wetland", "zayandeh", "zayande"], ["Gavkhouni wetland", "Gavkhuni", "Zayandeh Rud river Isfahan"])],

  "restored-society-01": [{ pin: "https://commons.wikimedia.org/wiki/File:Isfahan_1210582_nevit.jpg", alt: "تصویر آرشیوی از کارگران رنگرزی پارچه در اصفهان" }], // CC BY-SA 3.0 — Isfahan 1210582 nevit.jpg
  "restored-society-02": [{ pin: "https://commons.wikimedia.org/wiki/File:Elderly_People_And_Trees_-_panoramio.jpg", alt: "تصویر آرشیوی از سالمندان" }], // CC BY 3.0 — Elderly People And Trees - panoramio.jpg
  "restored-society-04": [{ pin: "https://commons.wikimedia.org/wiki/File:North_Harbor_Lysekil_pier_5_with_wheelchair_accessibility_sign.jpg", alt: "تصویر آرشیوی مرتبط با دسترس‌پذیری و معلولیت" }], // Public domain — North Harbor Lysekil pier 5 with wheelchair accessibility sign.jpg
  "restored-society-05": [{ pin: "https://commons.wikimedia.org/wiki/File:Apartment_buildings_on_the_bank_of_East_River,_Manhattan,_New_York_City,_20231001_1104_1010.jpg", alt: "تصویر آرشیوی از ساختمان‌های مسکونی" }], // CC BY 4.0 — Apartment buildings on the bank of East River, Manhattan, New York City, 20231001 1104 1010.jpg
  "restored-society-06": [{ pin: "https://commons.wikimedia.org/wiki/File:LOOM_office_workspaces.jpg", alt: "تصویر آرشیوی از محیط کار اداری" }], // CC0 — LOOM office workspaces.jpg
  "restored-society-07": [{ pin: "https://commons.wikimedia.org/wiki/File:DFC_1640_A_nighttime_city_street_with_traffic_and_shops_lit_up_a_delivery_rider_in_an_orange_jacket_sitting_on_a_parked_scooter_with_a_green_delivery_box.jpg", alt: "تصویر آرشیوی از پیک‌های تحویل کالا و غذا" }], // CC BY-SA 4.0 — DFC 1640 A nighttime city street with traffic and shops lit up a delivery rider in an orange jacket sitting on a parked scooter with a green delivery box.jpg
  "restored-society-08": [{ pin: "https://commons.wikimedia.org/wiki/File:Strasbourg-_European_Court_of_Human_Rights.jpg", alt: "تصویر آرشیوی از تالار دادگاه اروپایی حقوق بشر" }], // CC BY-SA 3.0 — Strasbourg- European Court of Human Rights.jpg
  "restored-society-09": [{ pin: "https://commons.wikimedia.org/wiki/File:Go_South_Coast_events_fleet_1908_W508_WGH_and_Ryde_bus_station_elderly_pedestrian.JPG", alt: "تصویر آرشیوی از سالمندان در حمل‌ونقل عمومی" }], // CC BY 3.0 — Go South Coast events fleet 1908 W508 WGH and Ryde bus station elderly pedestrian.JPG
  "restored-society-10": [{ pin: "https://commons.wikimedia.org/wiki/File:Reception_desk_for_Clinical_Physiology_-_N%C3%84L_hospital_1.jpg", alt: "تصویر آرشیوی از مرکز درمانی" }], // CC0 — Reception desk for Clinical Physiology - NÄL hospital 1.jpg

  "restored-education-01": [{ pin: "https://commons.wikimedia.org/wiki/File:Legal_Contract_%26_Signature_-_Warm_Tones.jpg", alt: "تصویر آرشیوی از امضای قرارداد" }], // CC BY 2.0 — Legal Contract & Signature - Warm Tones.jpg
  "restored-education-02": [{ pin: "https://commons.wikimedia.org/wiki/File:A_cheque_of_Assam_Grameen_Vikash_Bank.jpg", alt: "تصویر آرشیوی از چک بانکی" }], // CC BY-SA 4.0 — A cheque of Assam Grameen Vikash Bank.jpg
  "restored-education-03": [{ pin: "https://commons.wikimedia.org/wiki/File:02024_0750_Vintage_wedding_rings,_Grodzisko_dolne,_West_Galicia.jpg", alt: "تصویر آرشیوی از حلقه‌های ازدواج" }], // CC BY-SA 4.0 — 02024 0750 Vintage wedding rings, Grodzisko dolne, West Galicia.jpg
  "restored-education-04": [{ pin: "https://commons.wikimedia.org/wiki/File:Last_Will_and_Testament_(1755).jpg", alt: "تصویر آرشیوی از اسناد وصیت و ارث" }], // CC BY-SA 4.0 — Last Will and Testament (1755).jpg
  "restored-education-05": [{ pin: "https://commons.wikimedia.org/wiki/File:Car_collision_with_tree.jpg", alt: "تصویر آرشیوی از خودروی آسیب‌دیده در تصادف" }], // CC0 — Car collision with tree.jpg
  "restored-education-08": [{ pin: "https://commons.wikimedia.org/wiki/File:Denis_Diderot_Postal_stationery_envelope_Russia_2013_No_246.jpg", alt: "تصویر آرشیوی از نامه رسمی و پاکت" }], // Public domain — Denis Diderot Postal stationery envelope Russia 2013 No 246.jpg
  "restored-education-09": [{ pin: "https://commons.wikimedia.org/wiki/File:Reading_Braille.jpg", alt: "تصویر آرشیوی از آموزش و دسترس‌پذیری" }], // CC BY 2.0 — Reading Braille.jpg
  "restored-education-10": [{ pin: "https://commons.wikimedia.org/wiki/File:Newspaper_Stack_(8582618448).jpg", alt: "تصویر آرشیوی از مطبوعات و رسانه" }], // CC BY 2.0 — Newspaper Stack (8582618448).jpg

  "restored-economy-01": [{ pin: "https://commons.wikimedia.org/wiki/File:Spice_Shop_with_Vendor_and_Millstone_-_Bazaar_-_Kashan_-_Central_Iran_(7453835822)_(2).jpg", alt: "تصویر آرشیوی از مغازه و کسب‌وکار صنفی" }], // CC BY-SA 2.0 — Spice Shop with Vendor and Millstone - Bazaar - Kashan - Central Iran (7453835822) (2).jpg
  "restored-economy-02": [{ pin: "https://commons.wikimedia.org/wiki/File:Mini_shopping_cart_placed_on_a_table_next_to_a_laptop_in_a_modern_office_setting.jpg", alt: "تصویر آرشیوی از خرید اینترنتی" }], // CC BY 2.0 — Mini shopping cart placed on a table next to a laptop in a modern office setting.jpg
  "restored-economy-03": [{ pin: "https://commons.wikimedia.org/wiki/File:Income-tax-491626_1920_(1).jpg", alt: "تصویر آرشیوی از حسابداری و مالیات" }], // CC0 — Income-tax-491626 1920 (1).jpg
  "restored-economy-04": [{ pin: "https://commons.wikimedia.org/wiki/File:Government_Cheque_for_One_Million_and_Ten_Thousand_Pounds_-_payment_for_a_matured_Treasury_Bill(GN04282).jpg", alt: "تصویر آرشیوی از چک دولتی تاریخی" }], // CC0 — Government Cheque for One Million and Ten Thousand Pounds - payment for a matured Treasury Bill(GN04282).jpg
  "restored-economy-05": [{ pin: "https://commons.wikimedia.org/wiki/File:Roofing_workers_fall_prevention_(9253637735).jpg", alt: "تصویر آرشیوی از ایمنی محیط کار" }], // Public domain — Roofing workers fall prevention (9253637735).jpg
  "restored-economy-06": [{ pin: "https://commons.wikimedia.org/wiki/File:20230107_Construction_Site_Nuremberg.jpg", alt: "تصویر آرشیوی از پروژه ساختمانی و پیمانکاری" }], // CC BY 4.0 — 20230107 Construction Site Nuremberg.jpg
  "restored-economy-07": [{ pin: "https://commons.wikimedia.org/wiki/File:Commercial_Bank_and_Trust_Company_Building_Exterior_01.jpg", alt: "تصویر آرشیوی از ساختمان بانک" }], // CC BY-SA 4.0 — Commercial Bank and Trust Company Building Exterior 01.jpg
  "restored-economy-09": [{ pin: "https://commons.wikimedia.org/wiki/File:Belgique_-_Bruxelles_-_Schuman_-_Berlaymont_-_01.jpg", alt: "تصویر آرشیوی از نهادهای اتحادیه اروپا" }], // CC BY-SA 4.0 — Belgique - Bruxelles - Schuman - Berlaymont - 01.jpg
  "restored-economy-10": [{ pin: "https://commons.wikimedia.org/wiki/File:Hatfield_Deliveryman.jpg", alt: "تصویر آرشیوی از پیک‌های تحویل کالا و غذا" }], // CC BY-SA 4.0 — Hatfield Deliveryman.jpg

  "restored-multimedia-01": [{ pin: "https://commons.wikimedia.org/wiki/File:Videographer_with_tripod_and_cantilever_01.jpg", alt: "تصویر آرشیوی از فیلمبردار با دوربین روی سه‌پایه" }], // CC BY-SA 3.0 — Videographer with tripod and cantilever 01.jpg
  "restored-multimedia-02": [{ pin: "https://commons.wikimedia.org/wiki/File:Receipt_for_an_alcohol_purchase_from_the_Swedish_state_monopoly_Systembolaget_30_September_1955.jpg", alt: "تصویر آرشیوی از رسید خرید" }], // CC BY 4.0 — Receipt for an alcohol purchase from the Swedish state monopoly Systembolaget 30 September 1955.jpg
  "restored-multimedia-03": [{ pin: "https://commons.wikimedia.org/wiki/File:Microphone_in_SPNN_Podcast_studio.jpg", alt: "تصویر آرشیوی از میکروفون و استودیو پادکست" }], // CC BY 4.0 — Microphone in SPNN Podcast studio.jpg
  "restored-multimedia-04": [{ pin: "https://commons.wikimedia.org/wiki/File:Customer_Service_Desk,_Indian_River_Mall,_Vero_Beach,_Florida.jpg", alt: "تصویر آرشیوی از میز خدمات مشتریان" }], // CC BY 4.0 — Customer Service Desk, Indian River Mall, Vero Beach, Florida.jpg
  "restored-multimedia-05": [{ pin: "https://commons.wikimedia.org/wiki/File:Constitution_House_tabriz_%D8%AA%D8%A8%D8%B1%DB%8C%D8%B2_%D8%AE%D8%A7%D9%86%D9%87_%D9%85%D8%B4%D8%B1%D9%88%D8%B7%D9%87%DB%B2.jpg", alt: "تصویر آرشیوی از خانه مشروطه تبریز" }], // CC BY-SA 4.0 — Constitution House tabriz تبریز خانه مشروطه۲.jpg
  "restored-multimedia-06": [{ pin: "https://commons.wikimedia.org/wiki/File:Press_Interview_(01612750)_(49639603006).jpg", alt: "تصویر آرشیوی از مصاحبه مطبوعاتی" }], // CC BY 2.0 — Press Interview (01612750) (49639603006).jpg
  "restored-multimedia-07": [{ pin: "https://commons.wikimedia.org/wiki/File:Birmingham_Bank_cheque_-_1805.jpg", alt: "تصویر آرشیوی از یک چک بانکی قدیمی" }], // Public domain — Birmingham Bank cheque - 1805.jpg
  "restored-multimedia-08": [{ pin: "https://commons.wikimedia.org/wiki/File:Gavkhouni_20190329_09.jpg", alt: "تصویر آرشیوی از بستر خشک تالاب گاوخونی" }], // CC BY 4.0 — Gavkhouni 20190329 09.jpg
  "restored-multimedia-10": [{ pin: "https://commons.wikimedia.org/wiki/File:European_Court_of_Human_Rights,_courtroom,_2014_(cropped).JPG", alt: "تصویر آرشیوی از تالار دادگاه اروپایی حقوق بشر" }], // CC BY-SA 3.0 pl — European Court of Human Rights, courtroom, 2014 (cropped).JPG

  "restored-world-01": [{ pin: "https://commons.wikimedia.org/wiki/File:International_Court_of_Justice_HQ_2006.jpg", alt: "تصویر آرشیوی از کاخ صلح در لاهه، مقر دیوان بین‌المللی دادگستری" }], // Public domain — International Court of Justice HQ 2006.jpg
  "restored-world-02": [{ pin: "https://commons.wikimedia.org/wiki/File:The_Supreme_Administrative_Court_(8510249983).jpg", alt: "تصویر آرشیوی از ساختمان‌های قضایی لهستان" }], // CC BY-SA 2.0 — The Supreme Administrative Court (8510249983).jpg
  "restored-world-04": [{ pin: "https://commons.wikimedia.org/wiki/File:Bruxelles_-_Commission_Europ%C3%A9enne_Berlaymont_(23191436909).jpg", alt: "تصویر آرشیوی از نهادهای اتحادیه اروپا" }], // CC BY 2.0 — Bruxelles - Commission Européenne Berlaymont (23191436909).jpg
  "restored-world-05": [{ pin: "https://commons.wikimedia.org/wiki/File:DSC_6420_Delivery_rider_in_a_green_Grab_uniform_sits_on_his_electric_scooter_checking_his_phone_before_heading_out_to_make_a_delivery.jpg", alt: "تصویر آرشیوی از پیک‌های تحویل کالا و غذا" }], // CC BY-SA 4.0 — DSC 6420 Delivery rider in a green Grab uniform sits on his electric scooter checking his phone before heading out to make a delivery.jpg
  "restored-world-06": [{ pin: "https://commons.wikimedia.org/wiki/File:Cour_europ%C3%A9enne_des_droits_de_l%27homme_(Strasbourg)_(2).jpg", alt: "تصویر آرشیوی از ساختمان دادگاه اروپایی حقوق بشر" }], // CC BY-SA 4.0 — Cour européenne des droits de l'homme (Strasbourg) (2).jpg
  "restored-world-08": [{ pin: "https://commons.wikimedia.org/wiki/File:Landscape_in_Fars_Province,_Iran.jpg", alt: "تصویر آرشیوی از طبیعت و محیط زیست ایران" }], // CC BY 2.0 — Landscape in Fars Province, Iran.jpg
};
