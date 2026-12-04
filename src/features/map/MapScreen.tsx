import { useRef, useState } from "react";
import { Avatar } from "@/avatars/Avatar";
import { newId } from "@/core/paths";
import { normalizePoint, type PlaceResult, type Point } from "@/core/points";
import { useLang, useT } from "@/i18n";
import { useData } from "@/store/data";
import { useMe } from "@/store/me";
import { useActiveTheme } from "@/themes";
import { LocateIcon, PlusIcon } from "@/ui/icons";
import { MapView, type MapHandle } from "./MapView";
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

  const visible = ownerFilter ? points.filter((p) => p.ownerId === ownerFilter) : points;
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
        {people.length > 1 && !draft && (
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
