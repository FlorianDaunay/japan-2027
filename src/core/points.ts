import type { Entity } from "./types";

export const CATEGORIES = [
  { id: "temple", emoji: "⛩️" },
  { id: "food", emoji: "🍜" },
  { id: "cafe", emoji: "🍵" },
  { id: "hotel", emoji: "🏨" },
  { id: "station", emoji: "🚉" },
  { id: "sight", emoji: "🏯" },
  { id: "museum", emoji: "🏛️" },
  { id: "nature", emoji: "🌸" },
  { id: "view", emoji: "🗻" },
  { id: "onsen", emoji: "♨️" },
  { id: "shopping", emoji: "🛍️" },
  { id: "nightlife", emoji: "🏮" },
  { id: "other", emoji: "📍" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const categoryOf = (id: string) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

/** Properties offered on every point; all optional. Any other key is a free-form one typed by the user. */
export const DEFAULT_PROPS = ["hours", "price", "booking", "website", "duration", "phone", "date"] as const;
export type DefaultProp = (typeof DEFAULT_PROPS)[number];
export const isDefaultProp = (key: string): key is DefaultProp => (DEFAULT_PROPS as readonly string[]).includes(key);

export interface PointProp {
  key: string;
  value: string;
}

export interface Point extends Entity {
  name: string;
  lat: number;
  lng: number;
  category: CategoryId;
  notes: string;
  props: PointProp[];
  address?: string;
  /** Profile that created it. */
  ownerId: string;
}

/** Fills fields missing from older or hand-edited files, and drops empty properties. */
export function normalizePoint(raw: Partial<Point> & { id: string }): Point {
  return {
    createdAt: 0,
    updatedAt: 0,
    updatedBy: "",
    ownerId: "",
    name: "",
    notes: "",
    category: "other",
    lat: 0,
    lng: 0,
    ...raw,
    props: (raw.props ?? [])
      .map((p) => ({ key: String(p.key ?? "").trim(), value: String(p.value ?? "").trim() }))
      .filter((p) => p.key && p.value),
  };
}

/** Google Maps link: by name and address when we have them (opens the place card), else by coordinates. */
export function googleMapsUrl(point: Pick<Point, "name" | "lat" | "lng" | "address">): string {
  const query = point.name && point.address ? `${point.name}, ${point.address}` : `${point.lat.toFixed(6)},${point.lng.toFixed(6)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export const googleDirectionsUrl = (point: Pick<Point, "lat" | "lng">) =>
  `https://www.google.com/maps/dir/?api=1&destination=${point.lat.toFixed(6)},${point.lng.toFixed(6)}`;

/** A place found by the search, ready to become a point. */
export interface PlaceResult {
  name: string;
  lat: number;
  lng: number;
  address: string;
  category: CategoryId;
}

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: Record<string, string | undefined>;
}

/** Best-effort category from OpenStreetMap tags. */
export function guessCategory(key = "", value = ""): CategoryId {
  const tag = `${key}:${value}`;
  if (/restaurant|fast_food|food_court|izakaya/.test(tag)) return "food";
  if (/cafe|tea|bakery|ice_cream/.test(tag)) return "cafe";
  if (/hotel|hostel|guest_house|motel|ryokan|apartment/.test(tag)) return "hotel";
  if (/station|halt|subway|railway|public_transport|bus_station|aerodrome/.test(tag)) return "station";
  if (/place_of_worship|religious|shrine|temple|monastery/.test(tag)) return "temple";
  if (/museum|gallery|arts_centre/.test(tag)) return "museum";
  if (/viewpoint|peak|volcano|observation/.test(tag)) return "view";
  if (/public_bath|onsen|hot_spring|spa/.test(tag)) return "onsen";
  if (/castle|historic|attraction|monument|theme_park|zoo|aquarium/.test(tag)) return "sight";
  if (/park|garden|nature_reserve|natural|forest|beach|wood/.test(tag)) return "nature";
  if (key === "shop" || /mall|marketplace|department_store/.test(tag)) return "shopping";
  if (/bar|pub|nightclub/.test(tag)) return "nightlife";
  return "other";
}

export function parsePhoton(json: { features?: PhotonFeature[] }): PlaceResult[] {
  return (json.features ?? []).map(({ geometry, properties: p }) => {
    const street = [p.housenumber, p.street].filter(Boolean).join(" ");
    const address = [street, p.district ?? p.locality, p.city ?? p.county, p.state, p.country].filter(Boolean);
    return {
      name: p.name ?? street ?? p.city ?? "?",
      lng: geometry.coordinates[0],
      lat: geometry.coordinates[1],
      address: [...new Set(address)].join(", "),
      category: guessCategory(p.osm_key, p.osm_value),
    };
  });
}

/** Photon (OpenStreetMap) search, biased to Japan. Free, no key. */
export async function searchPlaces(query: string, lang: string, near?: { lat: number; lng: number }, signal?: AbortSignal) {
  const params = new URLSearchParams({ q: query, limit: "8", lang: lang === "fr" ? "fr" : "en", bbox: "122,24,154,46" });
  if (near) {
    params.set("lat", String(near.lat));
    params.set("lon", String(near.lng));
  }
  const response = await fetch(`https://photon.komoot.io/api/?${params}`, { signal });
  if (!response.ok) throw new Error(`photon ${response.status}`);
  return parsePhoton(await response.json());
}
