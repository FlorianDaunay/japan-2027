import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Avatar } from "@/avatars/Avatar";
import { newId } from "@/core/paths";
import { normalizePoint, type PlaceResult, type Point } from "@/core/points";
import { useLang, useT } from "@/i18n";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { useActiveTheme } from "@/themes";
import { CloseIcon, LocateIcon, PlusIcon } from "@/ui/icons";
import { newItinerary, newStop, useItineraries } from "@/features/trips/useItineraries";
import { MapView, type MapHandle, type TripLine } from "./MapView";
import { PointSheet } from "./PointSheet";
import { SearchBar } from "./SearchBar";
import { usePoints } from "./usePoints";

export function MapScreen() {
  const t = useT();
  const scheme = useActiveTheme().scheme;
  const lang = useLang((s) => s.lang);
  const map = useRef<MapHandle>(null);
  const points = usePoints();
  const profiles = useData((s) => s.data.profiles);
  const { save, remove } = useData();
  const { profileId, photos } = useMe();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** A point being created, not saved yet. */
  const [draft, setDraft] = useState<Point | null>(null);
  const [placing, setPlacing] = useState(false);
  const [ownerFilter, setOwnerFilter] = useState<string | null>(null);

  // Itineraries: all drawn faintly; `?trip=<id>` focuses one (only its places, numbered, framed).
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const trips = useItineraries();
  const focusTrip = trips.find((it) => it.id === params.get("trip")) ?? null;
  const pointById = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);
  const tripLines = useMemo<TripLine[]>(
    () =>
      trips.map((it) => ({
        id: it.id,
        color: it.color,
        coords: it.stops.flatMap((s) => {
          const p = pointById.get(s.pointId);
          return p ? [[p.lng, p.lat] as [number, number]] : [];
        }),
      })),
    [trips, pointById]
  );
  const stopNumbers = useMemo(() => {
    const numbers = new Map<string, string>();
    focusTrip?.stops.forEach((s, i) => numbers.set(s.pointId, numbers.has(s.pointId) ? `${numbers.get(s.pointId)}·${i + 1}` : String(i + 1)));
    return numbers;
  }, [focusTrip]);
  const focusCoords = tripLines.find((l) => l.id === focusTrip?.id)?.coords;
  useEffect(() => {
    if (focusCoords?.length) map.current?.fitTo(focusCoords);
    // Frame once when the focused itinerary changes, not on every data refresh.
  }, [focusTrip?.id]);

  const byOwner = ownerFilter ? points.filter((p) => p.ownerId === ownerFilter) : points;
  const visible = focusTrip ? points.filter((p) => stopNumbers.has(p.id)) : byOwner;
  const selected = draft ?? points.find((p) => p.id === selectedId) ?? null;
  const people = Object.values(profiles).filter((p) => points.some((pt) => pt.ownerId === p.id));

  const startDraft = (fields: Partial<Point> & { lat: number; lng: number }) => {
    const now = Date.now();
    setPlacing(false);
    setSelectedId(null);
    setDraft(normalizePoint({ id: newId(), ownerId: profileId!, createdAt: now, updatedAt: now, updatedBy: profileId!, ...fields }));
    map.current?.flyTo(fields.lat, fields.lng, 15);
  };

  const pickPlace = ({ ref: _ref, ...place }: PlaceResult) => startDraft(place);

  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      (pos) => map.current?.showMe(pos.coords.latitude, pos.coords.longitude),
      () => undefined,
      { enableHighAccuracy: true, timeout: 10_000 }
    );

  return (
    <div className="relative h-full overflow-hidden">
      <MapView
        ref={map}
        points={draft ? [...visible.filter((p) => p.id !== draft.id), draft] : visible}
        profiles={profiles}
        selectedId={selected?.id ?? null}
        scheme={scheme}
        lang={lang}
        trips={tripLines}
        focusTripId={focusTrip?.id ?? null}
        stopNumbers={stopNumbers}
        onSelect={(id) => {
          if (draft || placing) return;
          setSelectedId(id);
          const point = id && points.find((p) => p.id === id);
          if (point) map.current?.flyTo(point.lat, point.lng, 0);
        }}
        onLongPress={(lat, lng) => !draft && startDraft({ lat, lng })}
      />

      {/* Top: search + people filter */}
      <div className="pointer-events-none pt-safe absolute inset-x-0 top-0 z-20 space-y-2 px-3">
        <SearchBar near={() => map.current?.center()} onPick={pickPlace} />
        {focusTrip && !draft && (
          <div className="pointer-events-auto flex">
            <div className="surface flex min-w-0 items-center gap-2 rounded-pill py-1.5 pl-3 pr-1.5 shadow-card">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: focusTrip.color }} />
              <button className="min-w-0 truncate text-sm font-bold" onClick={() => navigate(`/trips/${focusTrip.id}`)}>
                {focusTrip.name || t("trips.new")}
              </button>
              <button className="flex shrink-0 items-center gap-1 rounded-pill bg-surface-hover px-2.5 py-1 text-xs font-semibold text-text-secondary" onClick={() => setParams({})}>
                <CloseIcon width={14} height={14} />
                {t("map.showAll")}
              </button>
            </div>
          </div>
        )}
        {people.length > 1 && !draft && !focusTrip && (
          <div className="pointer-events-auto -mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
            <button
              onClick={() => setOwnerFilter(null)}
              className={`surface shrink-0 rounded-pill px-3 py-1.5 text-xs font-bold shadow-card ${!ownerFilter ? "!bg-accent text-accent-foreground" : "text-text-secondary"}`}
            >
              {t("map.everyone")} · {points.length}
            </button>
            {people.map((p) => (
              <button
                key={p.id}
                onClick={() => setOwnerFilter(ownerFilter === p.id ? null : p.id)}
                className={`surface flex shrink-0 items-center gap-1.5 rounded-pill py-1 pl-1 pr-3 text-xs font-bold shadow-card ${
                  ownerFilter === p.id ? "!bg-accent text-accent-foreground" : "text-text-secondary"
                }`}
              >
                <Avatar avatar={p.avatar} color={p.color} photo={photos[p.id]} size={22} />
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Placing mode: crosshair pin at the centre */}
      {placing && (
        <>
          <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
            <div className="map-pin" style={{ ["--pin" as string]: "rgb(var(--color-accent))" }}>
              <span>📍</span>
            </div>
          </div>
          <div className="absolute inset-x-3 bottom-4 z-10 space-y-2">
            <p className="surface rounded-tile px-3 py-2 text-center text-xs text-text-secondary shadow-card">{t("map.placeHint")}</p>
            <div className="flex gap-2">
              <button className="btn-ghost flex-1 shadow-overlay" onClick={() => setPlacing(false)}>
                {t("common.cancel")}
              </button>
              <button className="btn-primary flex-1 shadow-overlay" onClick={() => startDraft(map.current!.center())}>
                {t("map.placeHere")}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Floating actions */}
      {!placing && !selected && (
        <div className="absolute bottom-5 right-3 z-10 flex flex-col items-end gap-3">
          <button onClick={locate} className="surface flex h-12 w-12 items-center justify-center rounded-full text-text-secondary shadow-overlay" aria-label={t("map.locate")}>
            <LocateIcon width={22} height={22} />
          </button>
          <button onClick={() => setPlacing(true)} className="flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-overlay" aria-label={t("map.add")}>
            <PlusIcon width={28} height={28} />
          </button>
        </div>
      )}

      {/* Point details / editor */}
      {selected && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">
          <PointSheet
            key={selected.id + (draft ? ":new" : "")}
            point={selected}
            isNew={!!draft}
            owner={profiles[selected.ownerId]}
            trips={trips}
            onAddToTrip={(tripId) => {
              const trip = tripId ? trips.find((it) => it.id === tripId) : newItinerary(profileId!, trips.length);
              if (!trip) return undefined;
              save("itineraries", { ...trip, stops: [...trip.stops, newStop(selected.id)] }, profileId!);
              if (!tripId) navigate(`/trips/${trip.id}?edit=1`);
              return trip;
            }}
            onSave={(p) => {
              save("points", p, profileId!);
              setDraft(null);
              setSelectedId(p.id);
            }}
            onDelete={(p) => {
              remove("points", p.id, profileId!);
              setSelectedId(null);
            }}
            onClose={() => {
              setDraft(null);
              setSelectedId(null);
            }}
          />
        </div>
      )}
    </div>
  );
}
