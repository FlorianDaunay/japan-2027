import { useState } from "react";
import { categoryOf, type Point } from "@/core/points";
import { useT } from "@/i18n";
import { Sheet } from "@/ui/Sheet";
import { SearchIcon } from "@/ui/icons";

/** Choose a point of the shared map to add as a stop. */
export function PointPicker({ points, onPick, onClose }: { points: Point[]; onPick: (point: Point) => void; onClose: () => void }) {
  const t = useT();
  const [filter, setFilter] = useState("");
  const q = filter.trim().toLowerCase();
  const shown = points
    .filter((p) => !q || `${p.name} ${p.localName ?? ""} ${p.address ?? ""}`.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Sheet title={t("trips.pickPoint")} onClose={onClose}>
      {points.length ? (
        <>
          <div className="input mb-3 flex items-center gap-2 py-0">
            <SearchIcon width={18} height={18} className="shrink-0 text-text-muted" />
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={t("trips.filterPoints")} className="min-w-0 flex-1 bg-transparent py-2.5 outline-none" />
          </div>
          <div className="divide-y divide-border">
            {shown.map((p) => (
              <button key={p.id} onClick={() => onPick(p)} className="flex w-full items-center gap-3 py-3 text-left">
                <span className="text-xl">{categoryOf(p.category).emoji}</span>
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{p.name}</span>
                  {p.address && <span className="block truncate text-xs text-text-muted">{p.address}</span>}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="py-6 text-center text-text-secondary">{t("trips.noPoints")}</p>
      )}
    </Sheet>
  );
}
