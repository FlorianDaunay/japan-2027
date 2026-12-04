import { useState } from "react";
import { MOMENTS, type Stop } from "@/core/itineraries";
import { useT } from "@/i18n";
import { Sheet } from "@/ui/Sheet";
import { TrashIcon } from "@/ui/icons";

interface Props {
  stop: Stop;
  placeName: string;
  onSave: (stop: Stop) => void;
  onRemove: () => void;
  onClose: () => void;
}

/** Timing and note of one stop. Every field is optional. */
export function StopEditor({ stop, placeName, onSave, onRemove, onClose }: Props) {
  const t = useT();
  const [draft, setDraft] = useState(stop);
  const set = (patch: Partial<Stop>) => setDraft((d) => ({ ...d, ...patch }));
  const field = (key: "date" | "time", value: string) => {
    const next = { ...draft };
    if (value) next[key] = value;
    else delete next[key];
    setDraft(next);
  };

  return (
    <Sheet title={placeName} onClose={onClose}>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="stop-date">
              {t("stop.date")}
            </label>
            <input id="stop-date" type="date" className="input" value={draft.date ?? ""} onChange={(e) => field("date", e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="stop-time">
              {t("stop.time")}
            </label>
            <input id="stop-time" type="time" className="input" value={draft.time ?? ""} onChange={(e) => field("time", e.target.value)} />
          </div>
        </div>

        <div>
          <span className="label">{t("stop.moment")}</span>
          <div className="flex flex-wrap gap-2">
            {MOMENTS.map((m) => (
              <button
                key={m}
                aria-pressed={draft.moment === m}
                onClick={() => set({ moment: draft.moment === m ? undefined : m })}
                className={`rounded-pill border px-3 py-1.5 text-sm font-semibold transition ${
                  draft.moment === m ? "border-accent bg-accent/15 text-accent" : "border-border text-text-secondary"
                }`}
              >
                {t(`moment.${m}`)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label" htmlFor="stop-note">
            {t("stop.note")}
          </label>
          <textarea id="stop-note" className="input min-h-[72px]" value={draft.note ?? ""} placeholder={t("stop.notePlaceholder")} onChange={(e) => set({ note: e.target.value })} />
        </div>

        <div className="flex gap-3">
          <button className="btn-ghost flex-1" onClick={onClose}>
            {t("common.cancel")}
          </button>
          <button
            className="btn-primary flex-1"
            onClick={() => {
              const { moment, note, ...rest } = draft;
              onSave({ ...rest, ...(moment ? { moment } : {}), ...(note?.trim() ? { note: note.trim() } : {}) });
            }}
          >
            {t("point.save")}
          </button>
        </div>

        <button className="flex w-full items-center justify-center gap-1.5 py-2 text-sm font-semibold text-danger" onClick={onRemove}>
          <TrashIcon width={16} height={16} />
          {t("stop.remove")}
        </button>
      </div>
    </Sheet>
  );
}
