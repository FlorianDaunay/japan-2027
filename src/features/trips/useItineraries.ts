import { useMemo } from "react";
import { newId } from "@/core/paths";
import { TRIP_COLORS, normalizeItinerary, type Itinerary, type Moment, type Stop } from "@/core/itineraries";
import type { Lang } from "@/i18n";
import { useData } from "@/store/data";

/** Every shared itinerary, normalized, newest first. */
export function useItineraries(): Itinerary[] {
  const raw = useData((s) => s.data.itineraries);
  return useMemo(() => Object.values(raw).map(normalizeItinerary).sort((a, b) => b.createdAt - a.createdAt), [raw]);
}

export function newItinerary(ownerId: string, existing: number): Itinerary {
  const now = Date.now();
  return { id: newId(), name: "", notes: "", color: TRIP_COLORS[existing % TRIP_COLORS.length], ownerId, stops: [], createdAt: now, updatedAt: now, updatedBy: ownerId };
}

export const newStop = (pointId: string): Stop => ({ id: newId(), pointId });

/** "lun. 5 avr." / "Mon, Apr 5" */
export const formatDate = (date: string, lang: Lang, long = false) =>
  new Date(`${date}T00:00:00`).toLocaleDateString(lang, long ? { weekday: "long", day: "numeric", month: "long" } : { weekday: "short", day: "numeric", month: "short" });

/** Short timing line for a stop: "Matin · 09:30", or nothing. */
export function timingLabel(stop: Stop, t: (key: `moment.${Moment}`) => string): string {
  return [stop.moment && t(`moment.${stop.moment}`), stop.time].filter(Boolean).join(" · ");
}
