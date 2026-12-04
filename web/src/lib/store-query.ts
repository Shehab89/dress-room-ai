// Search words for a piece in the language a store's own search understands.
// The app's UI can be Arabic, but stores like Namshi or noon index products in
// English and Zalando in the country's language, so we never search them in Arabic.

import { typeName } from "./clothing-db";
import { detailQuery } from "./details";
import type { ColorId, Item } from "./wardrobe";

export type QueryLang = "en" | "nl" | "de";

const COLOR_WORDS: Record<QueryLang, Partial<Record<ColorId, string>>> = {
    en: { lightblue: "light blue", denim: "blue", multi: "" },
    nl: {
        black: "zwart", white: "wit", grey: "grijs", navy: "navy", beige: "beige", camel: "camel", brown: "bruin", denim: "blauw",
        olive: "olijfgroen", green: "groen", blue: "blauw", burgundy: "bordeaux", red: "rood", pink: "roze", yellow: "geel",
        purple: "paars", cream: "crème", khaki: "khaki", lightblue: "lichtblauw", teal: "petrol", mint: "mint", orange: "oranje",
        mustard: "okergeel", coral: "koraal", lilac: "lila", silver: "zilver", gold: "goud", multi: "",
    },
    de: {
        black: "schwarz", white: "weiß", grey: "grau", navy: "navy", beige: "beige", camel: "camel", brown: "braun", denim: "blau",
        olive: "oliv", green: "grün", blue: "blau", burgundy: "bordeaux", red: "rot", pink: "rosa", yellow: "gelb",
        purple: "lila", cream: "creme", khaki: "khaki", lightblue: "hellblau", teal: "petrol", mint: "mint", orange: "orange",
        mustard: "senfgelb", coral: "koralle", lilac: "flieder", silver: "silber", gold: "gold", multi: "",
    },
};

// Shop words where the reference name isn't what people (or stores) search for.
const EN_WORDS: Record<string, string> = {
    jumper: "sweater", "head-scarf": "hijab", "dress-shoes": "derby shoes", gilet: "gilet", "thobe": "thobe",
    "jalabiya-men": "men jalabiya", sadriya: "sadriya vest", "arabic-sandals": "arabic sandals", isdal: "prayer dress",
    farwa: "farwa", "turban": "turban hijab", "vest-top": "sleeveless top", slippers: "slippers", "mini-skirt": "mini skirt",
    "leather-bracelet-men": "men leather bracelet",
};

const NL_WORDS: Record<string, string> = {
    "t-shirt": "t-shirt", "long-sleeve-tee": "longsleeve", "tank-top": "top", shirt: "overhemd", "short-sleeve-shirt": "overhemd korte mouw",
    blouse: "blouse", polo: "polo", jumper: "trui", turtleneck: "coltrui", cardigan: "vest", hoodie: "hoodie", sweatshirt: "sweater",
    jeans: "jeans", trousers: "broek", "wide-leg-trousers": "wijde broek", "suit-trousers": "pantalon", chinos: "chino",
    "cargo-trousers": "cargobroek", joggers: "joggingbroek", leggings: "legging", shorts: "korte broek", "mini-skirt": "minirok",
    "midi-skirt": "midirok", "maxi-skirt": "maxirok", "day-dress": "jurk", "midi-dress": "midi jurk", "maxi-dress": "maxi jurk",
    "shirt-dress": "blousejurk", "knit-dress": "gebreide jurk", "evening-dress": "avondjurk", jumpsuit: "jumpsuit",
    "wool-coat": "wollen jas", "trench-coat": "trenchcoat", "puffer-jacket": "pufferjas", parka: "parka", "rain-jacket": "regenjas",
    "denim-jacket": "spijkerjas", "leather-jacket": "leren jas", "bomber-jacket": "bomberjack", blazer: "blazer", fleece: "fleecevest",
    gilet: "bodywarmer", sneakers: "sneakers", "running-shoes": "hardloopschoenen", loafers: "loafers", "dress-shoes": "nette schoenen",
    "ankle-boots": "enkellaarsjes", "chelsea-boots": "chelsea boots", "knee-boots": "laarzen", "winter-boots": "snowboots",
    heels: "pumps", "ballet-flats": "ballerina's", sandals: "sandalen", "wool-scarf": "wollen sjaal", "light-scarf": "sjaal",
    "head-scarf": "hoofddoek", beanie: "muts", cap: "pet", hat: "hoed", "linen-shirt": "linnen overhemd", "dress-shirt": "overhemd",
    "pencil-skirt": "kokerrok", "pleated-skirt": "plooirok", "denim-skirt": "spijkerrok", "wrap-dress": "wikkeljurk",
    "suit-jacket": "colbert", waistcoat: "gilet", "oxford-shoes": "oxford schoenen", "rain-boots": "regenlaarzen",
    slides: "slippers", "flip-flops": "teenslippers", "ankle-socks": "enkelsokken", "crew-socks": "sokken", "dress-socks": "nette sokken",
    "wool-socks": "wollen sokken", tights: "panty", "leather-belt": "leren riem", watch: "horloge", sunglasses: "zonnebril",
    "leather-gloves": "leren handschoenen", backpack: "rugzak", tie: "stropdas", handbag: "handtas", "crossbody-bag": "schoudertas",
    "tote-bag": "shopper", clutch: "clutch", necklace: "ketting", earrings: "oorbellen", bracelet: "armband", "waist-belt": "tailleriem",
};

const DE_WORDS: Record<string, string> = {
    "t-shirt": "T-Shirt", "long-sleeve-tee": "Langarmshirt", "tank-top": "Top", shirt: "Hemd", "short-sleeve-shirt": "Kurzarmhemd",
    blouse: "Bluse", polo: "Poloshirt", jumper: "Pullover", turtleneck: "Rollkragenpullover", cardigan: "Strickjacke", hoodie: "Hoodie",
    sweatshirt: "Sweatshirt", jeans: "Jeans", trousers: "Hose", "wide-leg-trousers": "weite Hose", "suit-trousers": "Anzughose",
    chinos: "Chino", "cargo-trousers": "Cargohose", joggers: "Jogginghose", leggings: "Leggings", shorts: "Shorts",
    "mini-skirt": "Minirock", "midi-skirt": "Midirock", "maxi-skirt": "Maxirock", "day-dress": "Kleid", "midi-dress": "Midikleid",
    "maxi-dress": "Maxikleid", "shirt-dress": "Blusenkleid", "knit-dress": "Strickkleid", "evening-dress": "Abendkleid",
    jumpsuit: "Jumpsuit", "wool-coat": "Wollmantel", "trench-coat": "Trenchcoat", "puffer-jacket": "Steppjacke", parka: "Parka",
    "rain-jacket": "Regenjacke", "denim-jacket": "Jeansjacke", "leather-jacket": "Lederjacke", "bomber-jacket": "Bomberjacke",
    blazer: "Blazer", fleece: "Fleecejacke", gilet: "Weste", sneakers: "Sneaker", "running-shoes": "Laufschuhe", loafers: "Loafer",
    "dress-shoes": "Business Schuhe", "ankle-boots": "Stiefeletten", "chelsea-boots": "Chelsea Boots", "knee-boots": "Stiefel",
    "winter-boots": "Winterstiefel", heels: "Pumps", "ballet-flats": "Ballerinas", sandals: "Sandalen", "wool-scarf": "Wollschal",
    "light-scarf": "Tuch", "head-scarf": "Kopftuch", beanie: "Mütze", cap: "Cap", hat: "Hut", "linen-shirt": "Leinenhemd",
    "dress-shirt": "Businesshemd", "pencil-skirt": "Bleistiftrock", "pleated-skirt": "Faltenrock", "denim-skirt": "Jeansrock",
    "wrap-dress": "Wickelkleid", "suit-jacket": "Sakko", waistcoat: "Anzugweste", "oxford-shoes": "Oxford Schuhe",
    "rain-boots": "Gummistiefel", slides: "Badeschuhe", "flip-flops": "Zehentrenner", "ankle-socks": "Sneakersocken",
    "crew-socks": "Socken", "dress-socks": "Business Socken", "wool-socks": "Wollsocken", tights: "Strumpfhose",
    "leather-belt": "Ledergürtel", watch: "Uhr", sunglasses: "Sonnenbrille", "leather-gloves": "Lederhandschuhe", backpack: "Rucksack",
    tie: "Krawatte", handbag: "Handtasche", "crossbody-bag": "Umhängetasche", "tote-bag": "Shopper", clutch: "Clutch",
    necklace: "Halskette", earrings: "Ohrringe", bracelet: "Armband", "waist-belt": "Taillengürtel",
};

/** The English shop word for a garment type: "Oxford / derby shoes" → "derby shoes", "Isdal (prayer dress)" → "prayer dress". */
function englishWord(item: Pick<Item, "type" | "category">): string {
    if (item.type && EN_WORDS[item.type]) return EN_WORDS[item.type];
    const name = typeName(item.type, "en");
    if (!name) return item.category;
    return name.replace(/\s*\(.*\)\s*/g, " ").split("/")[0].trim().toLowerCase();
}

function kindWord(item: Pick<Item, "type" | "category">, lang: QueryLang): string {
    const local = lang === "nl" ? NL_WORDS : lang === "de" ? DE_WORDS : undefined;
    return (item.type && local?.[item.type]) || englishWord(item);
}

/** e.g. "Zara black wool coat", "zwart wollen jas", "schwarz Wollmantel". */
export function queryFor(item: Pick<Item, "type" | "color" | "category" | "fit" | "details">, lang: QueryLang, brand?: string): string {
    const color = COLOR_WORDS[lang][item.color] ?? item.color;
    // "slim fit black jeans", "high waisted wide leg beige trousers", "zwart wijde pijp broek".
    return [brand, detailQuery(item, lang), color, kindWord(item, lang)].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}
