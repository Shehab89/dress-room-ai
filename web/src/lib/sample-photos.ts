// Clean product photos for the demo wardrobe and shop examples.
// They are created once by ai-engine/scripts/make_sample_photos.py and saved to
// web/public/clothes/<id>.jpg; the manifest lists which ones exist.
import available from "./sample-photos.json";

const AVAILABLE = new Set<string>(available as string[]);

// Men's demo items that look the same as a women's item share its photo.
const SAME_AS: Record<string, string> = {
    m2: "w2", m4: "w4", m5: "w5", m6: "w6", m9: "w9", m10: "w10", m11: "w11", m13: "w13",
};

/** URL of the stock photo for a demo or shop item, if one has been created. */
export function samplePhoto(id: string): string | undefined {
    const key = SAME_AS[id] ?? id;
    return AVAILABLE.has(key) ? `/clothes/${key}.jpg` : undefined;
}
