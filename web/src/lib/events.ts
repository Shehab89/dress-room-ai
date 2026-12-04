// Plans: events from the user's calendar (.ics import) or added by hand.

import { tempBand, type Mood, type Setting, type StyleContext, type TempBand } from "./stylist";
import type { Level, Profile } from "./wardrobe";
import type { DayForecast } from "./weather";

export type EventType =
    | "work" | "interview" | "dinner" | "party" | "wedding" | "family" | "sport" | "travel" | "casual" | "religious"
    | "eid" | "ramadan" | "graduation" | "other";

export const EVENT_TYPES: EventType[] = ["work", "interview", "dinner", "party", "wedding", "eid", "ramadan", "graduation", "family", "religious", "casual", "sport", "travel", "other"];

/** "Get me ready for…": the big occasions people buy clothes for, with a suggested date when it's fixed. */
export const READY_FOR: EventType[] = ["eid", "ramadan", "wedding", "graduation", "interview", "travel"];

// Approximate dates (the exact day follows the moon sighting).
const SEASON_DATES: Partial<Record<EventType, string[]>> = {
    ramadan: ["2027-02-08", "2028-01-28", "2029-01-16"],
    eid: ["2027-03-10", "2027-05-16", "2028-02-27", "2028-05-05", "2029-02-14", "2029-04-24"],
};

/** The next date for a seasonal occasion (Ramadan, Eid), or a week from today. */
export function nextOccasionDate(type: EventType, todayIso = addDays(0)): { date: string; approx: boolean } {
    const next = SEASON_DATES[type]?.find((d) => d >= todayIso);
    return next ? { date: next, approx: true } : { date: addDays(7), approx: false };
}

/** Default dressiness per event type; the user's dress-code answer overrides it. */
export const EVENT_FORMALITY: Record<EventType, Level> = {
    work: 2, interview: 3, dinner: 2, party: 2, wedding: 3, family: 2, sport: 1, travel: 1, casual: 1, religious: 2,
    eid: 3, ramadan: 2, graduation: 3, other: 1,
};

/** Sensible feeling to aim for when the user hasn't said. */
export const EVENT_MOOD: Record<EventType, Mood> = {
    work: "polished", interview: "polished", dinner: "polished", party: "standout", wedding: "polished",
    family: "comfortable", sport: "comfortable", travel: "comfortable", casual: "comfortable", religious: "lowkey",
    eid: "polished", ramadan: "lowkey", graduation: "polished", other: "comfortable",
};

export type TimeOfDay = "morning" | "afternoon" | "evening";

export interface PlanEvent {
    id: string;
    title: string;
    date: string; // YYYY-MM-DD
    time: TimeOfDay;
    type: EventType;
    setting: Setting;
    dressCode: Level | null; // null = "not sure", use the event type's default
    mood: Mood;
    source: "manual" | "calendar";
    /** Items the user picked for this event. */
    chosen?: string[];
}

export const eventFormality = (e: Pick<PlanEvent, "type" | "dressCode">): Level => e.dressCode ?? EVENT_FORMALITY[e.type];

/** Temperature to dress for, given the time of day. */
export function eventTemp(f: DayForecast, time: TimeOfDay): number {
    if (time === "morning") return Math.round(f.minC + (f.maxC - f.minC) * 0.35);
    if (time === "afternoon") return f.maxC;
    return Math.round((f.minC + f.maxC) / 2 - 1);
}

/** Rough seasonal fallback for dates beyond the 16-day forecast (northern Europe). */
export function seasonalBand(date: string, lat?: number): TempBand {
    const m = Number(date.slice(5, 7));
    // The Gulf, Egypt and North Africa: mild winters, hot the rest of the year.
    if (lat !== undefined && Math.abs(lat) < 32) return m >= 11 || m <= 3 ? "mild" : "hot";
    if (m === 12 || m <= 2) return "cold";
    if (m <= 4 || m >= 10) return "cool";
    if (m === 7 || m === 8) return "mild";
    return "mild";
}

const KEYWORDS: [EventType, RegExp][] = [
    ["interview", /interview|sollicitatie|مقابلة/i],
    ["wedding", /wedding|bruiloft|huwelijk|عرس|زفاف|خطوبة|engagement/i],
    ["eid", /\beid\b|عيد الفطر|عيد الأضحى|^عيد$|العيد/i],
    ["ramadan", /ramadan|iftar|suhoor|taraweeh|رمضان|إفطار|افطار|فطور|سحور|تراويح/i],
    ["graduation", /graduation|diploma|uitreiking|تخرج|حفل التخرج/i],
    ["religious", /mosque|church|synagogue|temple|kerk|moskee|christmas|kerst|مسجد|كنيسة|صلاة/i],
    ["party", /party|feest|birthday|verjaardag|borrel|drinks|حفلة|عيد ميلاد/i],
    ["dinner", /dinner|diner|lunch|brunch|date|restaurant|عشاء|غداء|مطعم/i],
    ["sport", /gym|run|football|voetbal|padel|tennis|yoga|hike|sport|swim|رياضة|نادي|جري/i],
    ["travel", /flight|vlucht|trip|train|airport|travel|reis|سفر|رحلة|مطار/i],
    ["family", /family|familie|mom|mum|dad|ouders|parents|عائلة|أهل|ماما|بابا/i],
    ["work", /meeting|standup|stand-up|sync|call|office|kantoor|werk|work|review|presentation|client|lecture|class|college|اجتماع|عمل|مكتب|محاضرة|عرض/i],
];

export function classifyTitle(title: string): EventType {
    for (const [type, re] of KEYWORDS) if (re.test(title)) return type;
    return "other";
}

export const timeOfDayFromHour = (h: number): TimeOfDay => (h < 12 ? "morning" : h < 17 ? "afternoon" : "evening");

/** Minimal iCalendar parser: enough for exports from Google, Apple and Outlook calendars. */
export function parseIcs(text: string, now = new Date(), daysAhead = 60): Omit<PlanEvent, "id">[] {
    const unfolded = text.replace(/\r?\n[ \t]/g, "");
    const blocks = unfolded.split("BEGIN:VEVENT").slice(1);
    const until = new Date(now.getTime() + daysAhead * 86_400_000);
    const todayStr = now.toISOString().slice(0, 10);
    const out: Omit<PlanEvent, "id">[] = [];

    for (const block of blocks) {
        const body = block.split("END:VEVENT")[0];
        const summary = /^SUMMARY[^:]*:(.*)$/m.exec(body)?.[1]?.trim().replace(/\\,/g, ",").replace(/\\n/g, " ") ?? "";
        const start = /^DTSTART([^:]*):(\d{8})(T(\d{2})(\d{2})\d{2}(Z?))?/m.exec(body);
        if (!summary || !start) continue;
        const [, , ymd, hasTime, hh, mm, z] = start;
        const date = `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;
        let hour = 12;
        if (hasTime) {
            hour = Number(hh);
            if (z) hour = new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6, 8), hour, Number(mm))).getHours();
        }
        const d = new Date(`${date}T12:00:00`);
        if (date < todayStr || d > until) continue;
        out.push(calendarEvent(summary, date, hasTime ? hour : null));
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** A plan from a calendar entry. `hour` is null for all-day events. */
export function calendarEvent(title: string, date: string, hour: number | null): Omit<PlanEvent, "id"> {
    const type = classifyTitle(title);
    // All-day events: assume the evening for social occasions, otherwise the afternoon.
    const time = hour !== null ? timeOfDayFromHour(hour) : (["wedding", "party", "dinner"].includes(type) ? "evening" : "afternoon");
    return {
        title: title.slice(0, 80), date, time, type,
        setting: type === "sport" ? "outdoor" : "indoor", dressCode: null, mood: EVENT_MOOD[type], source: "calendar",
    };
}

/** Add calendar plans that aren't in the list yet (same day and title). */
export function mergeCalendar(events: PlanEvent[], incoming: Omit<PlanEvent, "id">[], newId: () => string): { events: PlanEvent[]; added: number } {
    const fresh = incoming.filter((p) => !events.some((e) => e.date === p.date && e.title === p.title));
    return { events: [...events, ...fresh.map((p) => ({ ...p, id: newId() }))], added: fresh.length };
}

export const addDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

/** Everything the stylist needs to dress for an event. */
export function eventContext(
    e: Pick<PlanEvent, "type" | "dressCode" | "mood" | "setting" | "date" | "time">,
    forecast: Record<string, DayForecast> | null,
    profile: Pick<Profile, "modest" | "headwear"> & { city?: Profile["city"] },
    bandOverride?: TempBand,
): { ctx: StyleContext; tempC: number | null; rain: boolean; fromForecast: boolean } {
    const day = forecast?.[e.date];
    const tempC = day ? eventTemp(day, e.time) : null;
    const band = bandOverride ?? (tempC !== null ? tempBand(tempC) : seasonalBand(e.date, profile.city?.lat));
    return {
        ctx: { band, formality: eventFormality(e), purposeKey: `why.event.${e.type}`, mood: e.mood, setting: e.setting, profile },
        tempC,
        rain: !!day && day.rainChance >= 50 && e.setting !== "indoor",
        fromForecast: !!day,
    };
}
