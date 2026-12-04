import { useState } from "react";
import type { Itinerary } from "@/core/itineraries";
import { Avatar } from "@/avatars/Avatar";
import { CATEGORIES, DEFAULT_PROPS, categoryOf, googleDirectionsUrl, googleMapsUrl, isDefaultProp, type Point, type PointProp } from "@/core/points";
import type { Profile } from "@/core/types";
import { useT, type MessageKey } from "@/i18n";
import { useMe } from "@/store/me";
import { CloseIcon, DirectionsIcon, ExternalIcon, PencilIcon, PlusIcon, TrashIcon } from "@/ui/icons";

interface Props {
  point: Point;
  isNew: boolean;
  owner?: Profile;
  trips: Itinerary[];
  /** Appends the point to an itinerary (or to a new one when `tripId` is null). */
  onAddToTrip: (tripId: string | null) => Itinerary | undefined;
  onSave: (point: Point) => void;
  onDelete: (point: Point) => void;
  onClose: () => void;
}

/** Bottom sheet over the map: shows a point, or edits it (always edits a new one). */
export function PointSheet({ point, isNew, owner, trips, onAddToTrip, onSave, onDelete, onClose }: Props) {
  const [editing, setEditing] = useState(isNew);
  return (
    <div className="pointer-events-auto card max-h-[72vh] overflow-y-auto rounded-b-none p-5 pb-6 shadow-overlay">
      {editing ? (
        <PointForm
          key={point.id}
          point={point}
          isNew={isNew}
          onSave={(p) => {
            onSave(p);
            setEditing(false);
          }}
          onCancel={() => (isNew ? onClose() : setEditing(false))}
        />
      ) : (
        <PointDetails point={point} owner={owner} trips={trips} onAddToTrip={onAddToTrip} onEdit={() => setEditing(true)} onDelete={() => onDelete(point)} onClose={onClose} />
      )}
    </div>
  );
}

const propLabel = (t: ReturnType<typeof useT>, key: string) => (isDefaultProp(key) ? t(`prop.${key}` as MessageKey) : key);

function PropValue({ prop }: { prop: PointProp }) {
  if (/^https?:\/\//i.test(prop.value))
    return (
      <a href={prop.value} target="_blank" rel="noopener noreferrer" className="break-all font-semibold text-accent">
        {prop.value.replace(/^https?:\/\/(www\.)?/i, "")}
      </a>
    );
  if (prop.key === "phone")
    return (
      <a href={`tel:${prop.value.replace(/\s/g, "")}`} className="font-semibold text-accent">
        {prop.value}
      </a>
    );
  return <span className="whitespace-pre-wrap">{prop.value}</span>;
}

interface DetailsProps {
  point: Point;
  owner?: Profile;
  trips: Itinerary[];
  onAddToTrip: Props["onAddToTrip"];
  onEdit: () => void;
  onDelete: () => void;
  onClose: () => void;
}

function PointDetails({ point, owner, trips, onAddToTrip, onEdit, onDelete, onClose }: DetailsProps) {
  const t = useT();
  const [choosing, setChoosing] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const inTrips = trips.filter((it) => it.stops.some((s) => s.pointId === point.id));
  const photo = useMe((s) => (owner ? s.photos[owner.id] : undefined));
  const category = categoryOf(point.category);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-tile bg-accent/10 text-2xl">{category.emoji}</div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-extrabold leading-tight">{point.name}</h2>
          {point.localName && <p className="text-sm text-text-secondary">{point.localName}</p>}
          <p className="text-sm text-text-muted">{t(`cat.${category.id}` as MessageKey)}</p>
        </div>
        <button onClick={onClose} className="-mr-2 -mt-1 p-2 text-text-muted" aria-label={t("common.cancel")}>
          <CloseIcon width={20} height={20} />
        </button>
      </div>

      {point.address && <p className="text-sm text-text-secondary">{point.address}</p>}

      <div className="flex gap-2">
        <a href={googleMapsUrl(point)} target="_blank" rel="noopener noreferrer" className="btn-primary flex-1 text-sm">
          <ExternalIcon width={16} height={16} />
          {t("point.googleMaps")}
        </a>
        <a href={googleDirectionsUrl(point)} target="_blank" rel="noopener noreferrer" className="btn-ghost flex-1 text-sm">
          <DirectionsIcon width={16} height={16} />
          {t("point.directions")}
        </a>
        <button onClick={onEdit} className="btn-ghost px-3" aria-label={t("point.edit")}>
          <PencilIcon width={18} height={18} />
        </button>
      </div>

      <div>
        {inTrips.length > 0 && (
          <p className="mb-2 text-xs text-text-muted">{t("point.inTrips", { names: inTrips.map((it) => it.name || t("trips.new")).join(", ") })}</p>
        )}
        {added ? (
          <p className="rounded-tile bg-success/10 px-3 py-2 text-sm font-semibold text-success">{t("point.added", { name: added })}</p>
        ) : choosing ? (
          <div className="flex flex-wrap gap-2">
            {trips.map((it) => (
              <button
                key={it.id}
                onClick={() => {
                  onAddToTrip(it.id);
                  setAdded(it.name || t("trips.new"));
                }}
                className="flex items-center gap-1.5 rounded-pill border border-border px-3 py-1.5 text-sm font-semibold"
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: it.color }} />
                {it.name || t("trips.new")}
              </button>
            ))}
            <button onClick={() => onAddToTrip(null)} className="rounded-pill border border-dashed border-border px-3 py-1.5 text-sm font-semibold text-accent">
              + {t("trips.new")}
            </button>
          </div>
        ) : (
          <button onClick={() => setChoosing(true)} className="btn-ghost w-full text-sm">
            <PlusIcon width={16} height={16} />
            {t("point.addToTrip")}
          </button>
        )}
      </div>

      {point.notes && <p className="whitespace-pre-wrap rounded-tile bg-surface-hover p-3 text-[15px]">{point.notes}</p>}

      {point.props.length > 0 && (
        <dl className="divide-y divide-border rounded-tile border border-border">
          {point.props.map((prop, i) => (
            <div key={i} className="flex gap-3 px-3 py-2.5 text-sm">
              <dt className="w-28 shrink-0 text-text-muted">{propLabel(t, prop.key)}</dt>
              <dd className="min-w-0 flex-1">
                <PropValue prop={prop} />
              </dd>
            </div>
          ))}
        </dl>
      )}

      <div className="flex items-center justify-between pt-1">
        {owner ? (
          <span className="flex items-center gap-2 text-xs text-text-muted">
            <Avatar avatar={owner.avatar} color={owner.color} photo={photo} size={22} />
            {t("point.addedBy", { name: owner.name })}
          </span>
        ) : (
          <span />
        )}
        <button
          onClick={() => window.confirm(t("point.confirmDelete", { name: point.name })) && onDelete()}
          className="flex items-center gap-1 p-1 text-xs font-semibold text-danger"
        >
          <TrashIcon width={16} height={16} />
          {t("point.delete")}
        </button>
      </div>
    </div>
  );
}

function PointForm({ point, isNew, onSave, onCancel }: { point: Point; isNew: boolean; onSave: (p: Point) => void; onCancel: () => void }) {
  const t = useT();
  const [draft, setDraft] = useState(point);
  const [customKey, setCustomKey] = useState<string | null>(null);
  const set = (patch: Partial<Point>) => setDraft((d) => ({ ...d, ...patch }));
  const setProp = (index: number, value: string) => set({ props: draft.props.map((p, i) => (i === index ? { ...p, value } : p)) });
  const removeProp = (index: number) => set({ props: draft.props.filter((_, i) => i !== index) });
  const addProp = (key: string) => set({ props: [...draft.props, { key, value: "" }] });
  const unusedDefaults = DEFAULT_PROPS.filter((k) => !draft.props.some((p) => p.key === k));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold">{isNew ? t("point.new") : t("point.edit")}</h2>
        <button onClick={onCancel} className="-mr-2 p-2 text-text-muted" aria-label={t("common.cancel")}>
          <CloseIcon width={20} height={20} />
        </button>
      </div>

      <div>
        <label className="label" htmlFor="point-name">
          {t("point.name")}
        </label>
        <input id="point-name" className="input" value={draft.name} onChange={(e) => set({ name: e.target.value })} autoFocus={isNew && !draft.name} />
        <input
          className="input mt-2 py-2 text-sm"
          value={draft.localName ?? ""}
          placeholder={t("point.localName")}
          onChange={(e) => set({ localName: e.target.value || undefined })}
          aria-label={t("point.localName")}
        />
      </div>

      <div>
        <span className="label">{t("point.category")}</span>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => set({ category: c.id })}
              aria-pressed={draft.category === c.id}
              className={`flex shrink-0 items-center gap-1.5 rounded-pill border px-3 py-1.5 text-sm font-semibold transition ${
                draft.category === c.id ? "border-accent bg-accent/15 text-accent" : "border-border text-text-secondary"
              }`}
            >
              <span>{c.emoji}</span>
              {t(`cat.${c.id}` as MessageKey)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="point-notes">
          {t("point.notes")}
        </label>
        <textarea id="point-notes" className="input min-h-[88px] resize-y" value={draft.notes} placeholder={t("point.notesPlaceholder")} onChange={(e) => set({ notes: e.target.value })} />
      </div>

      <div>
        <span className="label">{t("point.props")}</span>
        <div className="space-y-2">
          {draft.props.map((prop, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-24 shrink-0 truncate text-sm text-text-muted">{propLabel(t, prop.key)}</span>
              <input className="input py-2" value={prop.value} onChange={(e) => setProp(i, e.target.value)} autoFocus={!prop.value} />
              <button onClick={() => removeProp(i)} className="p-1.5 text-text-muted" aria-label={t("point.delete")}>
                <CloseIcon width={16} height={16} />
              </button>
            </div>
          ))}
          {customKey !== null && (
            <div className="flex items-center gap-2">
              <input
                className="input py-2"
                placeholder={t("point.propName")}
                value={customKey}
                autoFocus
                onChange={(e) => setCustomKey(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && customKey.trim()) {
                    addProp(customKey.trim());
                    setCustomKey(null);
                  }
                }}
              />
              <button
                className="btn-ghost px-3 py-2"
                disabled={!customKey.trim()}
                onClick={() => {
                  addProp(customKey.trim());
                  setCustomKey(null);
                }}
              >
                <PlusIcon width={16} height={16} />
              </button>
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {unusedDefaults.map((key) => (
            <button key={key} onClick={() => addProp(key)} className="rounded-pill border border-dashed border-border px-3 py-1 text-xs font-semibold text-text-secondary">
              + {t(`prop.${key}` as MessageKey)}
            </button>
          ))}
          {customKey === null && (
            <button onClick={() => setCustomKey("")} className="rounded-pill border border-dashed border-border px-3 py-1 text-xs font-semibold text-text-secondary">
              + {t("point.addProp")}
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-3 pt-1">
        <button className="btn-ghost flex-1" onClick={onCancel}>
          {t("common.cancel")}
        </button>
        <button className="btn-primary flex-1" disabled={!draft.name.trim()} onClick={() => onSave({ ...draft, name: draft.name.trim() })}>
          {t("point.save")}
        </button>
      </div>
    </div>
  );
}
