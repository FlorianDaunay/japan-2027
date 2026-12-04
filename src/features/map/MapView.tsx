import maplibregl, { type GeoJSONSource, type Map as MlMap, type Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { categoryOf, type Point } from "@/core/points";
import type { Profile } from "@/core/types";
import type { Lang } from "@/i18n";
import type { ThemeScheme } from "@/themes";

const STYLES: Record<ThemeScheme, string> = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

/**
 * Labels in the app language first (then English, then romaji), with the Japanese name smaller
 * underneath. Labels that exist only in Japanese (many small streets) are hidden: we cannot read them.
 */
function localizeLabels(m: MlMap, lang: Lang) {
  const readable = ["coalesce", ["get", `name:${lang}`], ["get", "name:en"], ["get", "name:latin"]];
  const label = [
    "case",
    ["!", ["any", ["has", `name:${lang}`], ["has", "name:en"], ["has", "name:latin"]]],
    "",
    ["all", ["has", "name:nonlatin"], ["!=", readable, ["get", "name:nonlatin"]]],
    ["format", readable, {}, "\n", {}, ["get", "name:nonlatin"], { "font-scale": 0.8 }],
    readable,
  ];
  for (const layer of m.getStyle().layers) {
    if (layer.type !== "symbol") continue;
    const field = JSON.stringify(m.getLayoutProperty(layer.id, "text-field") ?? "");
    if (field.includes("name")) m.setLayoutProperty(layer.id, "text-field", label as never);
  }
}

export interface TripLine {
  id: string;
  color: string;
  coords: [number, number][];
}

/** Itinerary lines (straight segments between stops); the focused one stands out, the others fade. */
function drawTrips(m: MlMap, trips: TripLine[], focusId: string | null) {
  const data: GeoJSON.FeatureCollection = {
    type: "FeatureCollection",
    features: trips
      .filter((t) => t.coords.length > 1)
      .map((t) => {
        const focused = t.id === focusId;
        return {
          type: "Feature",
          properties: { color: t.color, width: focused ? 5 : 3, opacity: focusId ? (focused ? 1 : 0.15) : 0.75 },
          geometry: { type: "LineString", coordinates: t.coords },
        };
      }),
  };
  const source = m.getSource("trips") as GeoJSONSource | undefined;
  if (source) return source.setData(data);
  m.addSource("trips", { type: "geojson", data });
  m.addLayer({
    id: "trips-casing",
    type: "line",
    source: "trips",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": "#FFFFFF", "line-width": ["+", ["get", "width"], 3], "line-opacity": ["*", ["get", "opacity"], 0.8] },
  });
  m.addLayer({
    id: "trips-line",
    type: "line",
    source: "trips",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": ["get", "color"], "line-width": ["get", "width"], "line-opacity": ["get", "opacity"] },
  });
}

/** Where the map was left, so switching tabs does not reset it. */
let lastView = { center: [137.6, 36.4] as [number, number], zoom: 4.6 };

export interface MapHandle {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
  center: () => { lat: number; lng: number };
  showMe: (lat: number, lng: number) => void;
  /** Frames a set of [lng, lat] positions. */
  fitTo: (coords: [number, number][]) => void;
}

interface Props {
  points: Point[];
  profiles: Record<string, Profile>;
  selectedId: string | null;
  scheme: ThemeScheme;
  lang: Lang;
  trips: TripLine[];
  focusTripId: string | null;
  /** Stop numbers to show next to pins, by point id (focused itinerary). */
  stopNumbers: Map<string, string>;
  onSelect: (id: string | null) => void;
  onLongPress: (lat: number, lng: number) => void;
}

/** MapLibre positions the marker element with `transform`, so the pin itself lives one level down. */
function pinElement(point: Point, color: string) {
  const wrapper = document.createElement("div");
  const pin = document.createElement("button");
  pin.className = "map-pin";
  pin.style.setProperty("--pin", color);
  pin.setAttribute("aria-label", point.name);
  pin.textContent = categoryOf(point.category).emoji;
  wrapper.appendChild(pin);
  return wrapper;
}

export const MapView = forwardRef<MapHandle, Props>(function MapView({ points, profiles, selectedId, scheme, lang, trips, focusTripId, stopNumbers, onSelect, onLongPress }, ref) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const markers = useRef(new Map<string, { marker: Marker; key: string }>());
  const me = useRef<Marker | null>(null);
  const handlers = useRef({ onSelect, onLongPress });
  const langRef = useRef(lang);
  langRef.current = lang;
  const tripsRef = useRef({ trips, focusTripId });
  tripsRef.current = { trips, focusTripId };
  const numbers = useRef<Marker[]>([]);
  handlers.current = { onSelect, onLongPress };

  useImperativeHandle(ref, () => ({
    // The point is shown in the upper part of the screen, so the bottom sheet does not hide it.
    flyTo: (lat, lng, zoom = 15) =>
      map.current?.flyTo({ center: [lng, lat], zoom: Math.max(zoom, map.current.getZoom()), offset: [0, -window.innerHeight * 0.22], essential: true }),
    center: () => {
      const c = map.current!.getCenter();
      return { lat: c.lat, lng: c.lng };
    },
    fitTo: (coords) => {
      if (!map.current || !coords.length) return;
      const bounds = coords.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
      map.current.fitBounds(bounds, { padding: { top: 210, bottom: 130, left: 60, right: 80 }, maxZoom: 15, duration: 800 });
    },
    showMe: (lat, lng) => {
      if (!map.current) return;
      if (!me.current) {
        const el = document.createElement("div");
        el.className = "map-me";
        me.current = new maplibregl.Marker({ element: el });
      }
      me.current.setLngLat([lng, lat]).addTo(map.current);
      map.current.flyTo({ center: [lng, lat], zoom: Math.max(14, map.current.getZoom()) });
    },
  }));

  // Create the map once.
  useEffect(() => {
    const m = new maplibregl.Map({
      container: container.current!,
      style: STYLES[scheme],
      center: lastView.center,
      zoom: lastView.zoom,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
    m.touchZoomRotate.disableRotation();
    // Required credit, kept folded in the corner the floating buttons leave free.
    m.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-left");
    m.on("style.load", () => {
      localizeLabels(m, langRef.current);
      drawTrips(m, tripsRef.current.trips, tripsRef.current.focusTripId);
    });
    m.once("load", () => container.current?.querySelector(".maplibregl-compact-show")?.classList.remove("maplibregl-compact-show"));
    map.current = m;

    m.on("moveend", () => {
      const c = m.getCenter();
      lastView = { center: [c.lng, c.lat], zoom: m.getZoom() };
    });
    m.on("click", () => handlers.current.onSelect(null));

    // Long-press to drop a point (touch), right-click on desktop. Both can fire on Android: dedupe.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastPress = 0;
    const press = (lat: number, lng: number) => {
      if (Date.now() - lastPress < 800) return;
      lastPress = Date.now();
      handlers.current.onLongPress(lat, lng);
    };
    const cancel = () => clearTimeout(timer);
    m.on("touchstart", (e) => {
      cancel();
      if (e.originalEvent.touches.length !== 1) return;
      timer = setTimeout(() => press(e.lngLat.lat, e.lngLat.lng), 550);
    });
    m.on("touchend", cancel);
    m.on("touchcancel", cancel);
    m.on("movestart", cancel);
    m.on("contextmenu", (e) => press(e.lngLat.lat, e.lngLat.lng));

    return () => {
      cancel();
      m.remove();
      map.current = null;
      markers.current.clear();
      me.current = null;
    };
  }, []);

  // Light/dark basemap follows the theme.
  const firstScheme = useRef(scheme);
  useEffect(() => {
    if (scheme === firstScheme.current) return;
    firstScheme.current = scheme;
    map.current?.setStyle(STYLES[scheme]);
  }, [scheme]);

  useEffect(() => {
    if (map.current?.isStyleLoaded()) localizeLabels(map.current, lang);
  }, [lang]);

  useEffect(() => {
    if (map.current?.isStyleLoaded()) drawTrips(map.current, trips, focusTripId);
  }, [trips, focusTripId]);

  // Stop numbers of the focused itinerary, as small badges at the pins' top-right.
  useEffect(() => {
    const m = map.current;
    numbers.current.forEach((n) => n.remove());
    numbers.current = [];
    if (!m) return;
    const color = trips.find((t) => t.id === focusTripId)?.color ?? "#C8442D";
    for (const point of points) {
      const label = stopNumbers.get(point.id);
      if (!label) continue;
      const el = document.createElement("div");
      el.className = "map-stop-num";
      el.style.background = color;
      el.textContent = label;
      numbers.current.push(new maplibregl.Marker({ element: el, anchor: "bottom-left", offset: [8, -36] }).setLngLat([point.lng, point.lat]).addTo(m));
    }
  }, [points, stopNumbers, trips, focusTripId]);

  // Keep DOM markers in step with the points (only rebuild the ones that changed).
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    const seen = new Set<string>();
    for (const point of points) {
      seen.add(point.id);
      const color = profiles[point.ownerId]?.color ?? "#C8442D";
      const key = `${point.lat},${point.lng},${point.category},${point.name},${color}`;
      const existing = markers.current.get(point.id);
      if (existing?.key === key) continue;
      existing?.marker.remove();
      const el = pinElement(point, color);
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        handlers.current.onSelect(point.id);
      });
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([point.lng, point.lat]).addTo(m);
      markers.current.set(point.id, { marker, key });
    }
    for (const [id, { marker }] of markers.current) {
      if (!seen.has(id)) {
        marker.remove();
        markers.current.delete(id);
      }
    }
  }, [points, profiles]);

  useEffect(() => {
    for (const [id, { marker }] of markers.current) marker.getElement().firstElementChild?.classList.toggle("is-selected", id === selectedId);
  }, [selectedId, points]);

  return <div ref={container} className="absolute inset-0" />;
});
