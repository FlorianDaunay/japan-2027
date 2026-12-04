import { useMemo } from "react";
import { normalizePoint, type Point } from "@/core/points";
import { useData } from "@/store/data";

/** Every shared point, normalized (files may come from older versions or hand edits). */
export function usePoints(): Point[] {
  const raw = useData((s) => s.data.points);
  return useMemo(() => Object.values(raw).map(normalizePoint), [raw]);
}
