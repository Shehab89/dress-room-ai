// Where the user shops: the currency prices are shown in, and the real stores
// "Find in stores" opens. Budgets are stored in euros and shown in local money.

import type { QueryLang } from "./store-query";

export type Region = "sa" | "ae" | "kw" | "qa" | "bh" | "om" | "eg" | "nl" | "be" | "de" | "other";
export const REGIONS: Region[] = ["sa", "ae", "kw", "qa", "bh", "om", "eg", "nl", "be", "de", "other"];

interface RegionInfo {
    currency: string;
    /** Symbol, and whether it comes after the number. */
    symbol: { en: string; ar: string; after: boolean };
    /** Approximate units per euro, for showing budgets; rounded to friendly steps. */
    perEuro: number;
    /** Stores in the order we suggest them. */
    stores: StoreId[];
    /** Where to sell clothes you no longer wear. */
    resell: "vinted" | "haraj" | "dubizzle" | "opensooq";
}

const SUFFIX = (en: string, ar: string) => ({ en, ar, after: true });
export const REGION_INFO: Record<Region, RegionInfo> = {
    sa: { currency: "SAR", symbol: SUFFIX("SAR", "ر.س"), perEuro: 4.3, stores: ["namshi", "noon", "sixthstreet", "ounass"], resell: "haraj" },
    ae: { currency: "AED", symbol: SUFFIX("AED", "د.إ"), perEuro: 4.2, stores: ["namshi", "noon", "sixthstreet", "ounass"], resell: "dubizzle" },
    kw: { currency: "KWD", symbol: SUFFIX("KWD", "د.ك"), perEuro: 0.35, stores: ["namshi", "sixthstreet", "ounass"], resell: "opensooq" },
    qa: { currency: "QAR", symbol: SUFFIX("QAR", "ر.ق"), perEuro: 4.15, stores: ["namshi", "sixthstreet", "ounass"], resell: "opensooq" },
    bh: { currency: "BHD", symbol: SUFFIX("BHD", "د.ب"), perEuro: 0.43, stores: ["namshi", "sixthstreet", "ounass"], resell: "opensooq" },
    om: { currency: "OMR", symbol: SUFFIX("OMR", "ر.ع"), perEuro: 0.44, stores: ["namshi", "sixthstreet", "ounass"], resell: "opensooq" },
    eg: { currency: "EGP", symbol: SUFFIX("EGP", "ج.م"), perEuro: 55, stores: ["noon", "jumia", "google"], resell: "opensooq" },
    nl: { currency: "EUR", symbol: { en: "€", ar: "€", after: false }, perEuro: 1, stores: ["zalando", "google"], resell: "vinted" },
    be: { currency: "EUR", symbol: { en: "€", ar: "€", after: false }, perEuro: 1, stores: ["zalando", "google"], resell: "vinted" },
    de: { currency: "EUR", symbol: { en: "€", ar: "€", after: false }, perEuro: 1, stores: ["zalando", "google"], resell: "vinted" },
    other: { currency: "EUR", symbol: { en: "€", ar: "€", after: false }, perEuro: 1, stores: ["google"], resell: "vinted" },
};

/** A budget in euros, shown in the region's money with a friendly round number. */
export function formatMoney(eur: number, region: Region, lang: "en" | "ar"): string {
    const info = REGION_INFO[region];
    const raw = eur * info.perEuro;
    const step = raw >= 1000 ? 50 : raw >= 100 ? 5 : raw >= 10 ? 1 : 0.5;
    const n = Math.round(raw / step) * step;
    const num = n.toLocaleString(lang === "ar" ? "ar-SA-u-nu-latn" : "en-US", { maximumFractionDigits: step < 1 ? 1 : 0 });
    const sym = info.symbol[lang];
    return info.symbol.after ? `${num} ${sym}` : `${sym}${num}`;
}

const COUNTRY_WORDS: [RegExp, Region][] = [
    [/saudi|السعودية|riyadh|الرياض|jeddah|جدة|dammam|الدمام|mecca|makkah|مكة|medina|المدينة|khobar/i, "sa"],
    [/emirates|الإمارات|dubai|دبي|abu dhabi|أبوظبي|sharjah|الشارقة/i, "ae"],
    [/kuwait|الكويت/i, "kw"], [/qatar|قطر|doha|الدوحة/i, "qa"], [/bahrain|البحرين|manama/i, "bh"],
    [/oman|عُمان|عمان|muscat|مسقط/i, "om"], [/egypt|مصر|cairo|القاهرة|alexandria|الإسكندرية/i, "eg"],
    [/netherlands|nederland|هولندا|amsterdam|rotterdam|utrecht|den haag|the hague|eindhoven/i, "nl"],
    [/belgium|belgi|بلجيكا|brussel|antwerp/i, "be"], [/germany|deutschland|ألمانيا|berlin|munich|münchen|hamburg|köln|frankfurt/i, "de"],
];

/** The region a city (or the browser's language) points to. */
export function guessRegion(cityName?: string, locale?: string): Region {
    for (const [re, r] of COUNTRY_WORDS) if (cityName && re.test(cityName)) return r;
    const tag = (locale ?? "").toLowerCase();
    const m = tag.match(/-([a-z]{2})$/);
    if (m && (REGIONS as string[]).includes(m[1])) return m[1] as Region;
    return "other";
}

// ---- Stores ----------------------------------------------------------------

export type StoreId = "namshi" | "noon" | "sixthstreet" | "ounass" | "jumia" | "zalando" | "google";
export const STORE_NAMES: Record<StoreId, string> = {
    namshi: "Namshi", noon: "noon", sixthstreet: "6thStreet", ounass: "Ounass", jumia: "Jumia", zalando: "Zalando", google: "Google Shopping",
};

const NOON_PATH: Partial<Record<Region, string>> = { sa: "saudi", ae: "uae", eg: "egypt" };
const NAMSHI_PATH: Partial<Record<Region, string>> = { sa: "saudi", ae: "uae", kw: "kuwait", qa: "qatar", bh: "bahrain", om: "oman" };
const ZALANDO_HOST: Partial<Record<Region, string>> = { nl: "www.zalando.nl", be: "www.zalando.be", de: "www.zalando.de" };

// Search on Google limited to one store's site, for stores whose own search URL we
// can't link to reliably. The user lands on the store's real product pages.
const siteSearch = (site: string, q: string) => `https://www.google.com/search?q=${encodeURIComponent(`site:${site} ${q}`)}`;

/** The language a store's own search indexes its products in. Gulf and Egyptian
 * stores list products in English (even on their Arabic pages); Zalando uses the
 * country's language. Searches always use this, whatever language the app is in. */
export function storeLanguage(store: StoreId, region: Region): QueryLang {
    if (store === "zalando") return region === "de" ? "de" : "nl";
    return "en";
}

/** The store's search page for a query, before any affiliate wrapping. Always the
 * English storefront for Gulf stores, so the English query matches. */
function storeSearchUrl(store: StoreId, region: Region, q: string, budgetLocal: number): string {
    switch (store) {
        case "noon": return `https://www.noon.com/${NOON_PATH[region] ?? "saudi"}-en/search/?q=${encodeURIComponent(q)}`;
        case "namshi": return siteSearch(`namshi.com/${NAMSHI_PATH[region] ?? "saudi"}-en`, q);
        case "sixthstreet": return siteSearch("6thstreet.com", q);
        case "ounass": return siteSearch(region === "sa" ? "ounass.com.sa" : region === "kw" ? "ounass.com.kw" : region === "qa" ? "ounass.qa" : "ounass.ae", q);
        case "jumia": return `https://www.jumia.com.eg/catalog/?q=${encodeURIComponent(q)}`;
        case "zalando": return `https://${ZALANDO_HOST[region] ?? "www.zalando.nl"}/catalog/?q=${encodeURIComponent(q)}`;
        case "google": return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q)}&tbs=${encodeURIComponent(`mr:1,price:1,ppr_max:${Math.round(budgetLocal)}`)}`;
    }
}

// Affiliate links: once a store's programme is approved, set its template in the
// site's environment, e.g. NEXT_PUBLIC_AFFILIATE_NOON="https://network.example/click?id=123&url={url}".
// {url} is replaced by the store link, URL-encoded. Without a template the link is plain.
const AFFILIATE: Partial<Record<StoreId, string | undefined>> = {
    namshi: process.env.NEXT_PUBLIC_AFFILIATE_NAMSHI,
    noon: process.env.NEXT_PUBLIC_AFFILIATE_NOON,
    sixthstreet: process.env.NEXT_PUBLIC_AFFILIATE_SIXTHSTREET,
    ounass: process.env.NEXT_PUBLIC_AFFILIATE_OUNASS,
    jumia: process.env.NEXT_PUBLIC_AFFILIATE_JUMIA,
    zalando: process.env.NEXT_PUBLIC_AFFILIATE_ZALANDO,
};

export function withAffiliate(store: StoreId, url: string): string {
    const tpl = AFFILIATE[store];
    return tpl && tpl.includes("{url}") ? tpl.replace("{url}", encodeURIComponent(url)) : url;
}

export interface StoreLink { store: StoreId; name: string; url: string }

/** Links to search real stores in the user's region, best store first. `query`
 * gives the search words in the store's own language. */
export function storeLinks(query: (lang: QueryLang) => string, region: Region, budgetEur: number): StoreLink[] {
    const info = REGION_INFO[region];
    return info.stores.map((store) => ({
        store, name: STORE_NAMES[store],
        url: withAffiliate(store, storeSearchUrl(store, region, query(storeLanguage(store, region)), budgetEur * info.perEuro)),
    }));
}

/** Where to sell an unworn piece in this region. */
export function resellUrl(q: string, region: Region): { name: string; url: string } {
    switch (REGION_INFO[region].resell) {
        case "haraj": return { name: "Haraj", url: siteSearch("haraj.com.sa", q) };
        case "dubizzle": return { name: "dubizzle", url: siteSearch("dubai.dubizzle.com", q) };
        case "opensooq": return { name: "OpenSooq", url: siteSearch("opensooq.com", q) };
        default: return { name: "Vinted", url: `https://www.vinted.nl/catalog?search_text=${encodeURIComponent(q)}` };
    }
}
