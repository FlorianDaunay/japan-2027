import type { Entity } from "./types";

export const MOMENTS = ["morning", "noon", "afternoon", "evening", "night"] as const;
export type Moment = (typeof MOMENTS)[number];

/** Line colours for itineraries on the map (fixed illustration palette, readable on light and dark maps). */
export const TRIP_COLORS = ["#E4572E", "#2E86AB", "#8E44AD", "#2A9D8F", "#E9A23B", "#D62F7A", "#3A86FF", "#5B8C3A"];

/** One step of an itinerary: a shared point, with optional timing. */
export interface Stop {
  id: string;
  pointId: string;
  /** `YYYY-MM-DD` */
  date?: string;
  /** `HH:MM` */
  time?: string;
  moment?: Moment;
  note?: string;
}

export interface Itinerary extends Entity {
  name: string;
  color: string;
  notes: string;
  ownerId: string;
  /** In the order chosen by the group. */
  stops: Stop[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^\d{2}:\d{2}$/;

/** Fills fields missing from older or hand-edited files and drops malformed timing. */
export function normalizeItinerary(raw: Partial<Itinerary> & { id: string }): Itinerary {
  return {
    createdAt: 0,
    updatedAt: 0,
    updatedBy: "",
    ownerId: "",
    name: "",
    notes: "",
    color: TRIP_COLORS[0],
    ...raw,
    stops: (raw.stops ?? [])
      .filter((s) => s && s.id && s.pointId)
      .map((s) => ({
        id: s.id,
        pointId: s.pointId,
        ...(s.date && DATE.test(s.date) ? { date: s.date } : {}),
        ...(s.time && TIME.test(s.time) ? { time: s.time } : {}),
        ...(s.moment && (MOMENTS as readonly string[]).includes(s.moment) ? { moment: s.moment } : {}),
        ...(s.note?.trim() ? { note: s.note.trim() } : {}),
      })),
  };
}

/** Moves the item at `from` to `to` (clamped), without touching the input. Used for stops and links. */
export function moveStop<T>(stops: T[], from: number, to: number): T[] {
  const next = [...stops];
  const target = Math.max(0, Math.min(next.length - 1, to));
  if (from < 0 || from >= next.length || target === from) return stops;
  const [stop] = next.splice(from, 1);
  next.splice(target, 0, stop);
  return next;
}

/** Sort key within a day: an exact time wins, else the moment's usual hour, else end of day. */
const MOMENT_HOUR: Record<Moment, string> = { morning: "09:00", noon: "12:00", afternoon: "15:00", evening: "19:00", night: "22:00" };
const timeKey = (s: Stop) => s.time ?? (s.moment ? MOMENT_HOUR[s.moment] : "99:99");

/**
 * Chronological order: dated stops by date then time/moment; undated stops keep their relative
 * order at the end. Stable for ties.
 */
export function sortStops(stops: Stop[]): Stop[] {
  const dated = stops
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.date)
    .sort((a, b) => a.s.date!.localeCompare(b.s.date!) || timeKey(a.s).localeCompare(timeKey(b.s)) || a.i - b.i)
    .map(({ s }) => s);
  return [...dated, ...stops.filter((s) => !s.date)];
}

/** First and last date used by the stops, if any. */
export function dateRange(stops: Stop[]): { from: string; to: string } | null {
  const dates = stops.map((s) => s.date).filter((d): d is string => !!d).sort();
  return dates.length ? { from: dates[0], to: dates[dates.length - 1] } : null;
}

/** Consecutive stops sharing a date, for headers in the list (undated runs get `date: undefined`). */
export function groupByDate(stops: Stop[]): { date?: string; stops: { stop: Stop; index: number }[] }[] {
  const groups: { date?: string; stops: { stop: Stop; index: number }[] }[] = [];
  stops.forEach((stop, index) => {
    const last = groups[groups.length - 1];
    if (last && last.date === stop.date) last.stops.push({ stop, index });
    else groups.push({ date: stop.date, stops: [{ stop, index }] });
  });
  return groups;
}
