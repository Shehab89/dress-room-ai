// Client for the Dress Room FastAPI engine (ai-engine/).

import { analysisOptions, type ItemAnalysis } from "./item-ai";
import { accessToken } from "./auth";

const AI_ENGINE_URL = (process.env.NEXT_PUBLIC_AI_ENGINE_URL ?? "http://localhost:8000").replace(/\/$/, "");
// A live site without an engine address has no AI features: say so instead of calling localhost.
const ENGINE_SET = !!process.env.NEXT_PUBLIC_AI_ENGINE_URL || process.env.NODE_ENV !== "production";

export type BodyShape = "Hourglass" | "Pear" | "Rectangle" | "Apple" | "Inverted Triangle";

export interface BodyMetrics {
    shoulder_width_relative: number;
    waist_width_relative: number | null;
    hip_width_relative: number;
    shoulder_to_hip_ratio: number;
    waist_to_hip_ratio: number | null;
    estimated_body_shape: BodyShape;
}

export class AiEngineError extends Error {
    constructor(message: string, public status?: number) {
        super(message);
        this.name = "AiEngineError";
    }
}

async function post(path: string, body: FormData, signal?: AbortSignal): Promise<Response> {
    if (!ENGINE_SET) throw new AiEngineError("The AI engine isn't set up on this site yet.", 503);
    let response: Response;
    try {
        // The engine counts each tester's AI pictures against their account.
        const token = await accessToken().catch(() => null);
        response = await fetch(`${AI_ENGINE_URL}${path}`, { method: "POST", body, signal, headers: token ? { Authorization: `Bearer ${token}` } : undefined });
    } catch (err) {
        if ((err as Error).name === "AbortError") throw err;
        throw new AiEngineError("Can't reach the Dress Room AI engine. Check your connection and try again.");
    }
    if (!response.ok) {
        let message = "Something went wrong. Please try again.";
        try {
            const data = await response.json();
            if (typeof data?.detail === "string") message = data.detail;
        } catch {
            // Non-JSON error body: keep the generic message.
        }
        throw new AiEngineError(message, response.status);
    }
    return response;
}

export async function analyzeBody(photo: Blob, signal?: AbortSignal): Promise<BodyMetrics> {
    const form = new FormData();
    form.append("file", photo, "photo.jpg");
    const response = await post("/api/biometrics/analyze", form, signal);
    const json = await response.json();
    return json.data as BodyMetrics;
}

export async function generateTryOn(
    photo: Blob | null,
    garmentPrompt: string,
    signal?: AbortSignal,
    extra: { garments?: Blob[]; person?: string; gender?: string; variant?: number; face?: Blob } = {},
): Promise<Blob> {
    const form = new FormData();
    // No photo: the engine shows the outfit on a faceless mannequin with the person's build.
    if (photo) form.append("file", photo, "photo.jpg");
    if (photo && extra.face) form.append("face", extra.face, "face.jpg");
    form.append("garment_prompt", garmentPrompt);
    extra.garments?.forEach((g, i) => form.append("garments", g, `garment-${i}.jpg`));
    if (extra.person) form.append("person", extra.person);
    if (extra.gender) form.append("gender", extra.gender);
    if (extra.variant !== undefined) form.append("variant", String(extra.variant));
    const response = await post("/api/tryon/generate", form, signal);
    const left = response.headers.get("X-Credits-Left");
    if (left !== null && typeof window !== "undefined") window.dispatchEvent(new CustomEvent("dr:credits", { detail: Number(left) }));
    return response.blob();
}

/** Turn a phone photo of a garment into a clean, white-background product photo. */
export async function cleanPhoto(photo: Blob, description: string, signal?: AbortSignal): Promise<Blob> {
    const form = new FormData();
    form.append("file", photo, "item.jpg");
    form.append("description", description);
    const response = await post("/api/photos/clean", form, signal);
    return response.blob();
}

/** Read a photo of a clothing item and describe it with the app's database ids. */
export async function analyzeItem(photo: Blob, lang: "en" | "ar", signal?: AbortSignal): Promise<ItemAnalysis> {
    const form = new FormData();
    form.append("file", photo, "item.jpg");
    form.append("options", JSON.stringify(analysisOptions()));
    form.append("lang", lang);
    const response = await post("/api/items/analyze", form, signal);
    return (await response.json()).data as ItemAnalysis;
}

/** Photo, name and brand of a product from its store link (quick wardrobe entry). */
export async function productFromLink(url: string, signal?: AbortSignal): Promise<{ title: string | null; brand: string | null; image: string }> {
    const form = new FormData();
    form.append("url", url);
    const response = await post("/api/items/from-link", form, signal);
    return response.json();
}

// The engine sleeps when nobody has used it for a while (free hosting) and takes
// up to a minute to wake. Ping it as soon as the app opens so it's awake by the
// time someone taps "See it on me".
let lastWake = 0;
let awake = false;
export const engineAwake = () => awake;
export function wakeEngine(): void {
    if (!ENGINE_SET || typeof window === "undefined" || Date.now() - lastWake < 5 * 60_000) return;
    lastWake = Date.now();
    fetch(`${AI_ENGINE_URL}/`, { method: "GET", cache: "no-store" }).then((r) => { awake = r.ok; }).catch(() => { awake = false; });
}
