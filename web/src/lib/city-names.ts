/**
 * Arabic spellings of cities people search for, mapped to the name the weather
 * service knows. The geocoder only matches its own spellings, so "ايندهوفن"
 * (without hamza) finds nothing. Keys are normalised with `normalizeArabic`.
 */
const CITIES: Record<string, string> = {};

function add(english: string, ...arabic: string[]) {
    for (const a of arabic) CITIES[normalizeArabic(a)] = english;
}

const AR_RE = /[؀-ۿ]/;
export const isArabic = (s: string) => AR_RE.test(s);

/** Strip diacritics and unify letter forms people type differently. */
export function normalizeArabic(s: string): string {
    return s
        .replace(/[ً-ٰٟـ]/g, "") // tashkeel, tatweel
        .replace(/[أإآٱ]/g, "ا")
        .replace(/ة/g, "ه")
        .replace(/ى/g, "ي")
        .replace(/ؤ/g, "و")
        .replace(/ئ/g, "ي")
        .replace(/^ال(?=..)/, "") // "الرياض" and "رياض"
        .replace(/[\s\-ـ'"`.,،]/g, "")
        .toLowerCase();
}

// Netherlands
add("Amsterdam", "امستردام", "أمستردام");
add("Rotterdam", "روتردام", "روتيردام");
add("The Hague", "لاهاي", "دن هاخ", "دنهاخ", "هاغ", "لاهاى");
add("Utrecht", "اوترخت", "أوترخت", "اوتريخت", "اوترخت");
add("Eindhoven", "ايندهوفن", "آيندهوفن", "أيندهوفن", "اينتهوفن", "ايندهوفين", "ايندهوڤن", "اندهوفن");
add("Tilburg", "تيلبورخ", "تلبورغ", "تيلبورغ", "تلبورخ");
add("Groningen", "خرونينجن", "غرونينغن", "خرونينغن", "جرونينجن");
add("Almere", "الميره", "ألميره", "الميرا");
add("Breda", "بريدا", "بريده");
add("Nijmegen", "نايميخن", "نيميغن", "نايميغن", "نيميخن");
add("Apeldoorn", "ابلدورن", "أبلدورن", "ابيلدورن");
add("Haarlem", "هارلم", "هارليم");
add("Arnhem", "ارنهم", "أرنهم", "ارنم");
add("Zaanstad", "زانستاد");
add("Amersfoort", "امرسفورت", "أمرسفورت", "اميرسفورت");
add("'s-Hertogenbosch", "دن بوس", "دنبوس", "هيرتوخنبوس", "سهيرتوخنبوس");
add("Zwolle", "زفوله", "زفولة", "زوله");
add("Leiden", "لايدن", "ليدن");
add("Maastricht", "ماستريخت", "ماستريخت", "ماسترخت");
add("Dordrecht", "دوردريخت", "دوردرخت");
add("Delft", "دلفت");
add("Hilversum", "هيلفرسوم", "هلفرسوم");
add("Venlo", "فينلو", "فنلو");
add("Helmond", "هيلموند", "هلموند");
add("Deventer", "ديفنتر", "دفنتر");
add("Enschede", "انسخيده", "إنسخيده", "انسخده");
add("Leeuwarden", "ليوواردن", "لاواردن");
add("Zoetermeer", "زوترمير", "زوتيرمير");
add("Alkmaar", "الكمار", "ألكمار");
add("Emmen", "ايمن", "إمن");
add("Ede", "ايده");
add("Westland", "وستلاند");
add("Roosendaal", "روزندال");
add("Oss", "اوس");
add("Gouda", "خاودا", "غودا", "جودا");
add("Schiedam", "سخيدام");
add("Lelystad", "ليليستاد");
add("Heerlen", "هيرلن");
add("Assen", "اسن");
// Belgium, Germany, France, UK and nearby
add("Brussels", "بروكسل");
add("Antwerp", "انتويرب", "أنتويرب", "انتفيربن");
add("Ghent", "غنت", "خنت", "جنت");
add("Liège", "لييج", "لياج");
add("Berlin", "برلين");
add("Hamburg", "هامبورغ", "هامبورج");
add("Munich", "ميونخ", "ميونيخ");
add("Cologne", "كولونيا", "كولن");
add("Düsseldorf", "دوسلدورف", "دوسيلدورف");
add("Frankfurt am Main", "فرانكفورت");
add("Stuttgart", "شتوتغارت", "شتوتجارت");
add("Essen", "ايسن", "إيسن");
add("Dortmund", "دورتموند");
add("Aachen", "اخن", "آخن");
add("Paris", "باريس");
add("Lyon", "ليون");
add("Marseille", "مرسيليا");
add("London", "لندن");
add("Manchester", "مانشستر");
add("Birmingham", "برمنغهام", "برمنجهام");
add("Vienna", "فيينا");
add("Zurich", "زيورخ");
add("Geneva", "جنيف");
add("Stockholm", "ستوكهولم");
add("Copenhagen", "كوبنهاغن", "كوبنهاجن");
add("Oslo", "اوسلو", "أوسلو");
add("Madrid", "مدريد");
add("Barcelona", "برشلونه", "برشلونة");
add("Rome", "روما");
add("Milan", "ميلانو");
add("Istanbul", "اسطنبول", "إسطنبول", "استانبول");
add("Ankara", "انقره", "أنقرة");
// Arab world
add("Riyadh", "الرياض", "رياض");
add("Jeddah", "جده", "جدة");
add("Mecca", "مكه", "مكة", "مكه المكرمه");
add("Medina", "المدينه", "المدينة المنورة");
add("Dammam", "الدمام", "دمام");
add("Dubai", "دبي");
add("Abu Dhabi", "ابوظبي", "أبو ظبي", "ابو ظبي");
add("Sharjah", "الشارقه", "الشارقة");
add("Doha", "الدوحه", "الدوحة");
add("Kuwait City", "الكويت", "مدينه الكويت");
add("Manama", "المنامه", "المنامة");
add("Muscat", "مسقط");
add("Sanaa", "صنعاء", "صنعا");
add("Aden", "عدن");
add("Taizz", "تعز");
add("Amman", "عمان");
add("Damascus", "دمشق", "الشام");
add("Aleppo", "حلب");
add("Homs", "حمص");
add("Beirut", "بيروت");
add("Baghdad", "بغداد");
add("Basra", "البصره", "البصرة");
add("Erbil", "اربيل", "أربيل");
add("Mosul", "الموصل");
add("Jerusalem", "القدس");
add("Gaza", "غزه", "غزة");
add("Cairo", "القاهره", "القاهرة");
add("Alexandria", "الاسكندريه", "الإسكندرية");
add("Khartoum", "الخرطوم");
add("Tripoli", "طرابلس");
add("Tunis", "تونس");
add("Algiers", "الجزائر");
add("Casablanca", "الدار البيضاء", "الدارالبيضاء", "كازابلانكا");
add("Rabat", "الرباط");
add("Marrakesh", "مراكش");
add("Fes", "فاس");
add("Tangier", "طنجه", "طنجة");

/** The geocoder's name for an Arabic city spelling, if we know it. */
export function englishCityName(query: string): string | undefined {
    if (!isArabic(query)) return undefined;
    return CITIES[normalizeArabic(query)];
}

/** Other common Arabic spellings to try (with and without hamza, ة/ه). */
export function arabicVariants(query: string): string[] {
    const q = query.trim();
    const out = new Set<string>();
    const bare = q.replace(/[أإآ]/g, "ا");
    out.add(bare);
    if (bare.startsWith("ا")) {
        out.add("آ" + bare.slice(1));
        out.add("أ" + bare.slice(1));
        out.add("إ" + bare.slice(1));
    }
    out.add(bare.replace(/ه$/, "ة"));
    out.add(bare.replace(/ة$/, "ه"));
    out.delete(q);
    return [...out];
}
