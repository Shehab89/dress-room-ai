# Clothing reference database

The app's knowledge of clothing lives in `web/src/data/` as plain JSON, so it
can be edited without touching code and loaded into a server database
(Supabase/Postgres) later as-is. `web/src/lib/clothing-db.ts` gives typed access.

| File | What's in it | Used for |
|---|---|---|
| `garment-types.json` | 64 types (T-shirt, jeans, wool coat, ankle boots…) across the 6 categories, with English and Arabic names, who they're for, default warmth/dressiness, sleeves/length, size system and usual material | "What kind?" when adding clothes; defaults so most items need one tap; item names; AI photo prompts |
| `materials.json` | 20 materials with how they change warmth (linen cooler, wool warmer…) | Warmth of an item |
| `patterns.json` | 8 patterns, marked "busy" when they act as a statement | The stylist avoids two busy patterns in one outfit |
| `sizes.json` | Size systems (letters, EU women, EU men, jeans waist, EU shoes, one size) and conversion charts (EU/UK/US, jeans waist to EU, shoes) | Size picker; later, size advice when shopping |
| `brands.json` | 100 brands and stores common in the Netherlands and Europe, with price tier, who they dress, country and website | Brand search when adding clothes; later, shop search and per-brand size advice |

Colours (28, with neutral/accent flags) are in `web/src/lib/wardrobe.ts`
because the colour list is a TypeScript type; their names are in `i18n.ts`.

## Adding to it

- New garment type: add a line to `garment-types.json` with a unique `id`.
  Set `arFem: true` when the Arabic noun is feminine (كنزة، تنورة), so colours
  agree (كنزة رمادية).
- New brand: add a line to `brands.json`; `kind` is `brand` or `store`
  (multi-brand shops such as Zalando).
- Size charts are the usual published values. Brands differ, which is why the
  app learns each person's size per brand from the clothes they already own.
