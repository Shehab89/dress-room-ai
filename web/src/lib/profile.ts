// The user's "digital twin" profile, kept in the browser until accounts exist.

import type { BodyShape } from "./ai-engine";

export interface Profile {
    name: string;
    photo: string; // JPEG data URL, downscaled
    heightCm: number | null;
    weightKg: number | null;
    bodyShape: BodyShape | null;
    aesthetic: string;
    undertone: "Cool" | "Warm" | "Neutral" | null;
}

const STORAGE_KEY = "dress-room:profile";

export function loadProfile(): Profile | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as Profile) : null;
    } catch {
        return null;
    }
}

export function saveProfile(profile: Profile): boolean {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
        return true;
    } catch {
        return false; // storage full or blocked (private mode)
    }
}

/** Downscale an image file to a JPEG data URL so it fits in browser storage. */
export async function fileToDataUrl(file: Blob, maxSide = 1024, quality = 0.85): Promise<string> {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", quality);
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
    const response = await fetch(dataUrl);
    return response.blob();
}
