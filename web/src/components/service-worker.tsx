"use client";

import { useEffect } from "react";

/** Registers the offline cache on the live site (not in development, where it would serve stale files). */
export function ServiceWorker() {
    useEffect(() => {
        if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
        navigator.serviceWorker.register("/sw.js").catch(() => { /* offline support is a bonus */ });
    }, []);
    return null;
}
