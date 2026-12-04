import { useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Avatar } from "@/avatars/Avatar";
import { TRIP_COLORS, groupByDate, moveStop, sortStops, type Itinerary, type Stop } from "@/core/itineraries";
import { categoryOf } from "@/core/points";
import { useLang, useT } from "@/i18n";
import { usePoints } from "@/features/map/usePoints";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronUpIcon, MapIcon, PencilIcon, PlusIcon, SortIcon, TrashIcon } from "@/ui/icons";
import { PointPicker } from "./PointPicker";
import { StopEditor } from "./StopEditor";
import { formatDate, newStop, timingLabel, useItineraries } from "./useItineraries";

export function TripScreen() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const trip = useItineraries().find((it) => it.id === id);
  const points = usePoints();
  const profiles = useData((s) => s.data.profiles);
  const { save, remove } = useData();
  const { profileId, photos } = useMe();
  const [picking, setPicking] = useState(false);
  const [editingStop, setEditingStop] = useState<Stop | null>(null);
  const editingHeader = params.get("edit") === "1";

  if (!trip)
    return (
      <div className="pt-safe px-5">
        <BackLink />
        <p className="mt-10 text-center text-text-muted">{t("trips.notFound")}</p>
      </div>
    );

  const update = (patch: Partial<Itinerary>) => save("itineraries", { ...trip, ...patch }, profileId!);
  const setStops = (stops: Stop[]) => update({ stops });
  const pointById = new Map(points.map((p) => [p.id, p]));
  const owner = profiles[trip.ownerId];
  const hasDates = trip.stops.some((s) => s.date);
  const groups = hasDates ? groupByDate(trip.stops) : [{ date: undefined, stops: trip.stops.map((stop, index) => ({ stop, index })) }];

  return (
    <div className="pt-safe mx-auto max-w-md px-5 pb-28">
      <BackLink />

      {editingHeader ? (
        <HeaderForm trip={trip} onSave={(patch) => (update(patch), setParams({}, { replace: true }))} />
      ) : (
        <div className="mb-5 mt-2">
          <div className="flex items-start gap-3">
            <span className="mt-2 h-4 w-4 shrink-0 rounded-full" style={{ background: trip.color }} />
            <h1 className="min-w-0 flex-1 text-2xl font-extrabold leading-tight">{trip.name || t("trips.new")}</h1>
            <button className="btn-ghost px-3 py-2" onClick={() => setParams({ edit: "1" }, { replace: true })} aria-label={t("trips.edit")}>
              <PencilIcon width={18} height={18} />
            </button>
          </div>
          {trip.notes && <p className="mt-2 whitespace-pre-wrap text-text-secondary">{trip.notes}</p>}
          {owner && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-text-muted">
              <Avatar avatar={owner.avatar} color={owner.color} photo={photos[owner.id]} size={18} />
              {t("trips.by", { name: owner.name })}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <Link to={`/map?trip=${trip.id}`} className="btn-primary flex-1 text-sm" aria-disabled={!trip.stops.length}>
              <MapIcon width={18} height={18} />
              {t("trips.showOnMap")}
            </Link>
            {hasDates && (
              <button className="btn-ghost text-sm" onClick={() => setStops(sortStops(trip.stops))}>
                <SortIcon width={18} height={18} />
                {t("trips.sortByDate")}
              </button>
            )}
          </div>
        </div>
      )}

      {!trip.stops.length && <p className="py-6 text-center text-text-muted">{t("trips.noStops")}</p>}

      <div className="space-y-4">
        {groups.map((group, g) => (
          <section key={g}>
            {hasDates && <h2 className="section-title">{group.date ? formatDate(group.date, lang, true) : t("trips.noDate")}</h2>}
            <ol className="card divide-y divide-border">
              {group.stops.map(({ stop, index }) => {
                const point = pointById.get(stop.pointId);
                const timing = timingLabel(stop, t);
                return (
                  <li key={stop.id} className="flex items-center gap-3 py-3 pl-3 pr-1">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white" style={{ background: trip.color }}>
                      {index + 1}
                    </span>
                    <button className="min-w-0 flex-1 text-left" onClick={() => setEditingStop(stop)}>
                      <span className={`block truncate font-semibold ${point ? "" : "text-text-muted line-through"}`}>
                        {point ? `${categoryOf(point.category).emoji} ${point.name}` : t("trips.missingPoint")}
                      </span>
                      {(timing || stop.note) && (
                        <span className="block truncate text-xs text-text-secondary">
                          {timing && <span className="font-semibold text-accent">{timing}</span>}
                          {timing && stop.note && " · "}
                          {stop.note}
                        </span>
                      )}
                    </button>
                    <span className="flex shrink-0 flex-col">
                      <button className="p-1 text-text-muted disabled:opacity-30" disabled={index === 0} onClick={() => setStops(moveStop(trip.stops, index, index - 1))} aria-label={t("stop.up")}>
                        <ChevronUpIcon width={18} height={18} />
                      </button>
                      <button
                        className="p-1 text-text-muted disabled:opacity-30"
                        disabled={index === trip.stops.length - 1}
                        onClick={() => setStops(moveStop(trip.stops, index, index + 1))}
                        aria-label={t("stop.down")}
                      >
                        <ChevronDownIcon width={18} height={18} />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>

      <button className="btn-ghost mt-4 w-full border-dashed" onClick={() => setPicking(true)}>
        <PlusIcon width={18} height={18} />
        {t("trips.addStop")}
      </button>

      {trip.stops.length > 1 && <p className="mt-3 text-center text-xs text-text-muted">{t("trips.lineHint")}</p>}

      <button
        className="mx-auto mt-8 flex items-center gap-1.5 py-2 text-sm font-semibold text-danger"
        onClick={() => {
          if (!window.confirm(t("trips.confirmDelete", { name: trip.name || t("trips.new") }))) return;
          remove("itineraries", trip.id, profileId!);
          navigate("/trips", { replace: true });
        }}
      >
        <TrashIcon width={16} height={16} />
        {t("trips.delete")}
      </button>

      {picking && (
        <PointPicker
          points={points}
          onClose={() => setPicking(false)}
          onPick={(p) => {
            setStops([...trip.stops, newStop(p.id)]);
            setPicking(false);
          }}
        />
      )}
      {editingStop && (
        <StopEditor
          stop={editingStop}
          placeName={pointById.get(editingStop.pointId)?.name ?? t("trips.missingPoint")}
          onClose={() => setEditingStop(null)}
          onSave={(s) => {
            setStops(trip.stops.map((x) => (x.id === s.id ? s : x)));
            setEditingStop(null);
          }}
          onRemove={() => {
            setStops(trip.stops.filter((x) => x.id !== editingStop.id));
            setEditingStop(null);
          }}
        />
      )}
    </div>
  );
}

function BackLink() {
  const t = useT();
  return (
    <Link to="/trips" className="-ml-2 inline-flex items-center gap-1 p-2 font-semibold text-text-secondary">
      <ChevronLeftIcon width={20} height={20} />
      {t("trips.title")}
    </Link>
  );
}

function HeaderForm({ trip, onSave }: { trip: Itinerary; onSave: (patch: Partial<Itinerary>) => void }) {
  const t = useT();
  const [name, setName] = useState(trip.name);
  const [notes, setNotes] = useState(trip.notes);
  const [color, setColor] = useState(trip.color);
  return (
    <div className="card mb-5 mt-2 space-y-4 p-4">
      <div>
        <label className="label" htmlFor="trip-name">
          {t("trips.name")}
        </label>
        <input id="trip-name" className="input" value={name} placeholder={t("trips.namePlaceholder")} onChange={(e) => setName(e.target.value)} autoFocus={!trip.name} />
      </div>
      <div>
        <span className="label">{t("trips.color")}</span>
        <div className="flex justify-between">
          {TRIP_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              aria-label={c}
              aria-pressed={color === c}
              className={`flex h-8 w-8 items-center justify-center rounded-full ${color === c ? "ring-2 ring-accent ring-offset-2" : ""}`}
              style={{ background: c }}
            >
              {color === c && <CheckIcon width={16} height={16} color="#FFFFFF" />}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="trip-notes">
          {t("trips.notes")}
        </label>
        <textarea id="trip-notes" className="input min-h-[64px]" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>
      <button className="btn-primary w-full" onClick={() => onSave({ name: name.trim(), notes: notes.trim(), color })}>
        {t("point.save")}
      </button>
    </div>
  );
}
