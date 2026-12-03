"use client";

import { useEffect, useState } from "react";
import { getForecast, type DayForecast, type Place } from "./weather";

// One forecast request per city per page load.
const cache = new Map<string, Promise<Record<string, DayForecast>>>();

export function useForecast(place: Place | null): { forecast: Record<string, DayForecast> | null; failed: boolean } {
    const [forecast, setForecast] = useState<Record<string, DayForecast> | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!place) return;
        const key = `${place.lat},${place.lon}`;
        if (!cache.has(key)) cache.set(key, getForecast(place).catch((e) => { cache.delete(key); throw e; }));
        let alive = true;
        cache.get(key)!.then((f) => { if (alive) { setForecast(f); setFailed(false); } }).catch(() => { if (alive) setFailed(true); });
        return () => { alive = false; };
    }, [place]);

    return { forecast: place ? forecast : null, failed };
}
