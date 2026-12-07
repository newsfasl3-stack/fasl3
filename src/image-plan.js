// برنامه تصویر خبرهای منتشرشده.
// هر مطلب فهرستی از تلاش‌هاست؛ هر تلاش: [متن جایگزین فارسی، واژه‌های مرتبط انگلیسی، پرس‌وجوهای Wikimedia Commons].
// تصویر فقط وقتی پذیرفته می‌شود که عنوان، توضیح یا رده‌بندی آن دست‌کم یکی از واژه‌های مرتبط را داشته باشد.
const A = (alt, any, q) => [alt, any, q];

const COURIER = A("تصویر آرشیوی از پیک‌های تحویل کالا و غذا", ["delivery", "courier", "food delivery", "bike messenger", "cyclist"], ["food delivery courier bicycle", "delivery rider city", "courier bike"]);
const GIG = A("تصویر آرشیوی از کار پلتفرمی با تلفن همراه", ["smartphone", "app", "gig", "courier", "delivery"], ["delivery courier smartphone", "gig economy", "courier bike city"]);
const ECHR = A("تصویر آرشیوی از ساختمان دادگاه اروپایی حقوق بشر", ["european court of human rights", "human rights building", "echr"], ["European Court of Human Rights", "European Court of Human Rights Strasbourg building"]);
const STRAS = A("تصویر آرشیوی از نهادهای اروپایی در استراسبورگ", ["strasbourg", "council of europe"], ["Council of Europe Strasbourg", "Strasbourg Palais de l'Europe"]);
const CHEQUE = A("تصویر آرشیوی از چک بانکی", ["cheque", "check", "chequebook"], ["cheque bank", "chequebook", "bank cheque payment"]);
const BANK = A("تصویر آرشیوی از شعبه بانک", ["bank", "teller", "atm", "payment"], ["bank counter teller", "bank branch", "bank customer service"]);
const MIC = A("تصویر آرشیوی از میکروفون و ضبط صدا", ["microphone", "podcast", "recording studio", "headphones", "interview"], ["podcast microphone", "recording studio microphone", "interview microphone"]);
const ELDER = A("تصویر آرشیوی از سالمندان", ["elderly", "senior", "retiree", "retired", "pensioner", "old man", "old woman"], ["elderly people park", "retired seniors", "pensioners"]);

export const FALLBACK = A("تصویر آرشیوی مرتبط با حقوق و قانون", ["gavel", "courthouse", "court house", "justice", "law library", "scales"], ["gavel", "courthouse", "scales of justice", "law library books"]);

export const IMAGE_PLAN = {
  "restored-rights-03": [A("تصویر آرشیوی مرتبط با بارداری و مرخصی زایمان", ["pregnan", "maternity", "mother", "newborn", "baby"], ["pregnant woman", "mother newborn baby", "maternity"])],
  "restored-rights-05": [A("تصویر آرشیوی از جمع‌آوری و بازیافت پسماند", ["waste", "recycling", "garbage", "landfill", "trash"], ["waste recycling sorting", "landfill waste", "garbage collection"])],
  "restored-rights-07": [A("تصویر آرشیوی از تالاب و جریان آب", ["gavkhouni", "gavkhuni", "wetland", "zayandeh", "zayande"], ["Gavkhouni wetland", "Gavkhuni", "Zayandeh Rud river Isfahan"])],

  "restored-society-01": [A("تصویر آرشیوی از کارگران در محل کار", ["worker", "workers", "labour", "labor", "factory", "construction"], ["factory workers", "construction workers site", "labour workers group"])],
  "restored-society-02": [ELDER],
  "restored-society-04": [A("تصویر آرشیوی مرتبط با دسترس‌پذیری و معلولیت", ["wheelchair", "disab", "accessib"], ["wheelchair accessibility", "disability accessibility ramp"])],
  "restored-society-05": [A("تصویر آرشیوی از ساختمان‌های مسکونی", ["apartment", "residential", "housing", "tower block"], ["apartment buildings city", "residential housing", "apartment block"])],
  "restored-society-06": [A("تصویر آرشیوی از محیط کار اداری", ["office", "workplace", "desk", "employee"], ["office workplace employees", "open office", "office desk computer"])],
  "restored-society-07": [COURIER, GIG],
  "restored-society-08": [ECHR, STRAS],
  "restored-society-09": [A("تصویر آرشیوی از سالمندان در حمل‌ونقل عمومی", ["elderly", "senior", "bus", "tram", "metro", "public transport"], ["elderly public transport bus", "seniors tram", "elderly bus stop"]), ELDER],
  "restored-society-10": [A("تصویر آرشیوی از مرکز درمانی", ["clinic", "hospital", "doctor", "medical", "nurse", "patient"], ["hospital reception", "private clinic", "doctor patient consultation"])],

  "restored-education-01": [A("تصویر آرشیوی از امضای قرارداد", ["contract", "signing", "signature", "agreement", "lease", "keys"], ["signing contract pen", "lease agreement keys", "rental agreement"])],
  "restored-education-02": [CHEQUE, BANK],
  "restored-education-03": [A("تصویر آرشیوی از حلقه‌های ازدواج", ["wedding ring", "wedding rings", "marriage", "wedding"], ["wedding rings", "marriage certificate", "wedding ring hands"])],
  "restored-education-04": [A("تصویر آرشیوی از اسناد وصیت و ارث", ["testament", "inheritance", "probate", "estate planning"], ["last will and testament", "inheritance documents", "will testament pen"])],
  "restored-education-05": [A("تصویر آرشیوی از تصادف رانندگی", ["car accident", "collision", "crash", "traffic accident", "road accident"], ["minor traffic accident damaged cars", "car collision insurance", "road accident cars"])],
  "restored-education-08": [A("تصویر آرشیوی از نامه رسمی و پاکت", ["letter", "envelope", "mail", "registered mail"], ["official letter envelope", "registered mail", "legal notice letter"])],
  "restored-education-09": [A("تصویر آرشیوی از آموزش و دسترس‌پذیری", ["accessible", "accessibility", "braille", "sign language", "wheelchair", "disab"], ["braille reading", "sign language interpreter", "accessible classroom"])],
  "restored-education-10": [A("تصویر آرشیوی از مطبوعات و رسانه", ["newspaper", "press", "journalist", "media", "microphone", "reporter"], ["newspapers press freedom", "journalists microphones press conference", "press freedom"])],

  "restored-economy-01": [A("تصویر آرشیوی از مغازه و کسب‌وکار صنفی", ["shop", "bazaar", "market", "store", "shopkeeper", "stall"], ["bazaar shops Iran", "small shop shopkeeper", "market stall vendor"])],
  "restored-economy-02": [A("تصویر آرشیوی از خرید اینترنتی", ["online shopping", "e-commerce", "ecommerce", "laptop", "shopping cart", "online store"], ["online shopping laptop", "e-commerce", "shopping cart online"])],
  "restored-economy-03": [A("تصویر آرشیوی از حسابداری و مالیات", ["tax", "accounting", "calculator", "bookkeeping", "invoice"], ["tax return calculator", "accounting calculator documents", "invoice bookkeeping"])],
  "restored-economy-04": [A("تصویر آرشیوی از دفترچه چک", ["cheque", "check", "chequebook"], ["cheque payment", "bank cheque signature", "chequebook"]), BANK],
  "restored-economy-05": [A("تصویر آرشیوی از ایمنی محیط کار", ["safety", "hard hat", "helmet", "workshop", "construction", "factory"], ["workplace safety helmet", "construction site safety", "factory safety"])],
  "restored-economy-06": [A("تصویر آرشیوی از پروژه ساختمانی و پیمانکاری", ["construction", "building site", "crane", "contractor", "engineer"], ["construction site", "building under construction crane", "contractor engineers blueprint"])],
  "restored-economy-07": [A("تصویر آرشیوی از بانک و وام", ["bank", "loan", "mortgage", "money", "coins", "calculator"], ["bank loan contract", "bank branch", "money coins calculator"])],
  "restored-economy-09": [A("تصویر آرشیوی از نهادهای اتحادیه اروپا", ["european commission", "berlaymont", "european parliament", "brussels"], ["Berlaymont building European Commission", "European Parliament Brussels", "European Commission headquarters"])],
  "restored-economy-10": [COURIER, GIG],

  "restored-multimedia-01": [A("تصویر آرشیوی از فیلمبرداری و تولید ویدئو", ["video camera", "camera", "filming", "tripod", "film crew", "videographer"], ["video camera filming", "film crew shooting", "videographer tripod"])],
  "restored-multimedia-02": [A("تصویر آرشیوی از اسناد و رسید خرید", ["receipt", "invoice", "documents", "paperwork", "purchase"], ["receipt purchase", "paperwork documents desk", "invoices stack"])],
  "restored-multimedia-03": [MIC],
  "restored-multimedia-04": [A("تصویر آرشیوی از میز خدمات مشتریان", ["customer service", "call center", "helpdesk", "complaint", "reception"], ["customer service desk", "call center operators", "complaint form"])],
  "restored-multimedia-05": [A("تصویر آرشیوی از قانون اساسی و کتاب‌های حقوقی", ["constitution", "law book", "law books", "legal books", "library"], ["Constitution of Iran", "constitution book", "law books shelf"])],
  "restored-multimedia-06": [A("تصویر آرشیوی از مصاحبه و ضبط صدا", ["interview", "interviewer", "microphone", "journalist"], ["interview microphone", "journalist interview", "radio interview"])],
  "restored-multimedia-07": [BANK, CHEQUE],
  "restored-multimedia-08": [A("تصویر آرشیوی از تالاب و مناظر خشک‌شده", ["gavkhouni", "gavkhuni", "wetland", "zayandeh", "lake", "salt flat", "dried"], ["Gavkhouni", "Gavkhuni wetland", "Zayandeh Rud", "dried lake bed"])],
  "restored-multimedia-10": [ECHR, MIC],

  "restored-world-01": [A("تصویر آرشیوی از کاخ صلح در لاهه، مقر دیوان بین‌المللی دادگستری", ["peace palace", "international court of justice", "icj", "hague"], ["International Court of Justice Peace Palace", "Peace Palace The Hague"])],
  "restored-world-02": [A("تصویر آرشیوی از ساختمان‌های قضایی لهستان", ["poland", "polish", "warsaw"], ["Supreme Court Poland Warsaw", "Polish court building", "Warsaw court"])],
  "restored-world-04": [A("تصویر آرشیوی از نهادهای اتحادیه اروپا", ["european commission", "berlaymont", "european parliament", "brussels"], ["European Commission headquarters Brussels", "European Parliament building", "Berlaymont"])],
  "restored-world-05": [COURIER, GIG],
  "restored-world-06": [ECHR, STRAS],
  "restored-world-08": [A("تصویر آرشیوی از طبیعت و محیط زیست ایران", ["forest", "mountain", "nature", "landscape", "river", "lake", "valley", "wetland"], ["Iran nature landscape", "Hyrcanian forest", "Alborz mountains", "Zagros mountains"])]
};
