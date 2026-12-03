// Weather via Open-Meteo (free, no API key). Falls back to manual choice when offline.
import { arabicVariants, englishCityName, isArabic } from "./city-names";

export interface Weather {
    tempC: number;
    /** Feels-like temperature used to choose clothes. */
    feelsC: number;
    minC: number;
    maxC: number;
    rain: boolean;
}

export interface Place { name: string; lat: number; lon: number }

async function geocode(query: string, lang: string): Promise<Place[]> {
    const url = `https://geocoding-api.open-meteo.com/v1/search?count=5&language=${lang}&name=${encodeURIComponent(query)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("geocoding failed");
    const json = await res.json();
    return (json.results ?? []).map((r: { name: string; country?: string; latitude: number; longitude: number }) => ({
        name: r.country ? `${r.name}, ${r.country}` : r.name,
        lat: r.latitude,
        lon: r.longitude,
    }));
}

/** OpenStreetMap search: knows the Arabic names of far more places than the weather geocoder. */
async function osmSearch(query: string, lang: string): Promise<Place[]> {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&featureType=settlement&accept-language=${lang}&q=${encodeURIComponent(query)}`;
    const res = await fetch(url);
    if (!res.ok) return [];
    const json: { display_name: string; lat: string; lon: string }[] = await res.json();
    return json.map((r) => {
        const parts = r.display_name.split(",").map((p) => p.trim());
        return { name: parts.length > 1 ? `${parts[0]}, ${parts[parts.length - 1]}` : parts[0], lat: Number(r.lat), lon: Number(r.lon) };
    });
}

/**
 * Find a city by name. Arabic spellings vary (ايندهوفن / آيندهوفن), and the weather
 * geocoder only matches its own spelling, so for Arabic we also try the known
 * English name, other common spellings, and finally OpenStreetMap.
 */
export async function findCity(query: string, lang: string): Promise<Place[]> {
    const q = query.trim();
    const first = await geocode(q, lang);
    if (first.length || !isArabic(q)) return first;

    const english = englishCityName(q);
    const tries = [...(english ? [english] : []), ...arabicVariants(q)];
    for (const t of tries) {
        const found = await geocode(t, lang);
        if (found.length) return found;
    }
    try { return await osmSearch(q, lang); } catch { return []; }
}

export async function getWeather(place: Place, signal?: AbortSignal): Promise<Weather> {
    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
        `&current=temperature_2m,apparent_temperature,precipitation&daily=temperature_2m_max,temperature_2m_min,apparent_temperature_max,precipitation_probability_max` +
        `&timezone=auto&forecast_days=1`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error("weather failed");
    const j = await res.json();
    return {
        tempC: Math.round(j.current.temperature_2m),
        // What dressing should follow: how it feels (wind, damp), and never warmer than the day's high feels.
        feelsC: Math.round(Math.min(j.current.apparent_temperature ?? j.current.temperature_2m, j.daily.apparent_temperature_max?.[0] ?? Infinity)),
        minC: Math.round(j.daily.temperature_2m_min[0]),
        maxC: Math.round(j.daily.temperature_2m_max[0]),
        rain: (j.daily.precipitation_probability_max?.[0] ?? 0) >= 50 || j.current.precipitation > 0,
    };
}

export interface DayForecast { minC: number; maxC: number; rainChance: number }

/** Daily forecast for the next 16 days, keyed by ISO date (YYYY-MM-DD). */
export async function getForecast(place: Place, signal?: AbortSignal): Promise<Record<string, DayForecast>> {
    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
        `&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error("forecast failed");
    const j = await res.json();
    const out: Record<string, DayForecast> = {};
    (j.daily.time as string[]).forEach((d, i) => {
        out[d] = {
            minC: Math.round(j.daily.temperature_2m_min[i]),
            maxC: Math.round(j.daily.temperature_2m_max[i]),
            rainChance: j.daily.precipitation_probability_max?.[i] ?? 0,
        };
    });
    return out;
}
