// Read-only Google Calendar access, straight from the browser.
//
// Uses Google Identity Services' token flow: Google shows its own permission
// screen, and the app gets a short-lived access token that never leaves this
// device. Needs NEXT_PUBLIC_GOOGLE_CLIENT_ID (an OAuth "Web application" client
// with this site's address under "Authorised JavaScript origins").
// Docs: https://developers.google.com/identity/oauth2/web/guides/use-token-model

import { calendarEvent, type PlanEvent } from "./events";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
// Narrowest scope that can read event titles and times. Nothing is ever written.
const SCOPE = "https://www.googleapis.com/auth/calendar.events.readonly";
const GSI_SRC = "https://accounts.google.com/gsi/client";
const DAYS_AHEAD = 60;

export const googleCalendarAvailable = () => CLIENT_ID.length > 0;

export class CalendarError extends Error {
    constructor(public code: "denied" | "network" | "unavailable") {
        super(code);
    }
}

interface TokenResponse { access_token?: string; error?: string }
interface TokenClient { requestAccessToken: (o?: { prompt?: string }) => void }
interface Gsi {
    accounts: {
        oauth2: {
            initTokenClient: (cfg: {
                client_id: string; scope: string;
                callback: (r: TokenResponse) => void;
                error_callback?: (e: { type: string }) => void;
            }) => TokenClient;
            revoke: (token: string, done?: () => void) => void;
        };
    };
}

let gsiPromise: Promise<Gsi> | null = null;
function loadGsi(): Promise<Gsi> {
    const w = window as unknown as { google?: Gsi };
    if (w.google?.accounts?.oauth2) return Promise.resolve(w.google);
    gsiPromise ??= new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = GSI_SRC; s.async = true;
        s.onload = () => (w.google ? resolve(w.google) : reject(new CalendarError("network")));
        s.onerror = () => { gsiPromise = null; reject(new CalendarError("network")); };
        document.head.appendChild(s);
    });
    return gsiPromise;
}

/** Shows Google's permission screen (or reuses the grant) and returns an access token. */
async function getToken(): Promise<string> {
    if (!CLIENT_ID) throw new CalendarError("unavailable");
    const gsi = await loadGsi();
    return new Promise((resolve, reject) => {
        const client = gsi.accounts.oauth2.initTokenClient({
            client_id: CLIENT_ID,
            scope: SCOPE,
            callback: (r) => (r.access_token ? resolve(r.access_token) : reject(new CalendarError("denied"))),
            error_callback: () => reject(new CalendarError("denied")),
        });
        client.requestAccessToken({ prompt: "" });
    });
}

interface GoogleEvent {
    summary?: string;
    status?: string;
    start?: { date?: string; dateTime?: string };
    transparency?: string;
}

/** Map Google events to plans. Exported for tests. */
export function fromGoogleEvents(items: GoogleEvent[]): Omit<PlanEvent, "id">[] {
    const out: Omit<PlanEvent, "id">[] = [];
    for (const e of items) {
        if (!e.summary || e.status === "cancelled" || !e.start) continue;
        if (e.start.dateTime) {
            const d = new Date(e.start.dateTime);
            const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            out.push(calendarEvent(e.summary, date, d.getHours()));
        } else if (e.start.date) {
            out.push(calendarEvent(e.summary, e.start.date, null));
        }
    }
    return out;
}

/** Ask for permission (first time) and read the next 60 days from the primary calendar. */
export async function readGoogleCalendar(): Promise<Omit<PlanEvent, "id">[]> {
    const token = await getToken();
    const now = new Date();
    const params = new URLSearchParams({
        timeMin: now.toISOString(),
        timeMax: new Date(now.getTime() + DAYS_AHEAD * 86_400_000).toISOString(),
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "250",
        fields: "items(summary,status,start)",
    });
    let res: Response;
    try {
        res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`, {
            headers: { Authorization: `Bearer ${token}` },
        });
    } catch {
        throw new CalendarError("network");
    }
    if (res.status === 401 || res.status === 403) throw new CalendarError("denied");
    if (!res.ok) throw new CalendarError("network");
    const data = (await res.json()) as { items?: GoogleEvent[] };
    return fromGoogleEvents(data.items ?? []);
}
