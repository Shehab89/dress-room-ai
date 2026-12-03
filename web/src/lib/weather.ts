// Weather via Open-Meteo (free, no API key). Falls back to manual choice when offline.

export interface Weather {
    tempC: number;
    minC: number;
    maxC: number;
    rain: boolean;
}

export interface Place { name: string; lat: number; lon: number }

export async function findCity(query: string, lang: string): Promise<Place[]> {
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

export async function getWeather(place: Place, signal?: AbortSignal): Promise<Weather> {
    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${place.lat}&longitude=${place.lon}` +
        `&current=temperature_2m,precipitation&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
        `&timezone=auto&forecast_days=1`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error("weather failed");
    const j = await res.json();
    return {
        tempC: Math.round(j.current.temperature_2m),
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
