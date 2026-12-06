import { newId } from "./paths";
import { normalizePoint, type CategoryId, type Point, type PointProp } from "./points";

/**
 * Import of a Google My Maps export (KML). Only placemarks with a point are places; lines and
 * areas are counted as ignored. Parsed with regexes: My Maps files are machine-written and flat
 * (Document > Folder > Placemark), and this keeps the parser testable without a DOM.
 */
export interface KmlPlace {
  name: string;
  notes: string;
  lat: number;
  lng: number;
  /** My Maps layer the place was in. */
  folder?: string;
  address?: string;
  props: PointProp[];
}

export interface KmlFile {
  title?: string;
  places: KmlPlace[];
  /** Placemarks that are not usable places (lines, areas, no coordinates, no name). */
  ignored: number;
}

export class KmlError extends Error {
  constructor(public reason: "kmz" | "notKml") {
    super(reason);
  }
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e: string) =>
    e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENTITIES[e.toLowerCase()] ?? all)
  );

/** Text of an element's content: CDATA kept as is, entities decoded. */
const text = (raw = "") => raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>|([^<]+)/g, (_, cdata?: string, plain?: string) => cdata ?? decode(plain ?? "")).trim();

const tag = (xml: string, name: string) => new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i").exec(xml)?.[1];

/** My Maps descriptions are HTML: keep the words and line breaks, drop images and tags. */
export function htmlToText(html: string): string {
  return decode(
    html
      .replace(/<br\s*\/?>|<\/p>|<\/div>|<\/li>/gi, "\n")
      .replace(/<img\b[^>]*>/gi, "")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Spreadsheet columns or My Maps fields → point fields. Unknown ones become free properties. */
const FIELDS: [RegExp, "address" | PointProp["key"] | null][] = [
  [/^(name|nom|title|titre|description|gx_media_links)$/i, null],
  [/^(address|adresse|addr)$/i, "address"],
  [/^(website|site|site web|url|lien|link)$/i, "website"],
  [/^(phone|t[ée]l[ée]phone|t[ée]l)$/i, "phone"],
  [/^(hours|horaires|heures|opening hours)$/i, "hours"],
  [/^(price|prix|tarif)$/i, "price"],
  [/^(booking|r[ée]servation)$/i, "booking"],
  [/^(duration|dur[ée]e)$/i, "duration"],
  [/^date$/i, "date"],
];

function extendedData(xml: string): { key: string; value: string }[] {
  const block = tag(xml, "ExtendedData") ?? "";
  const out: { key: string; value: string }[] = [];
  for (const m of block.matchAll(/<Data\b[^>]*\bname="([^"]*)"[^>]*>([\s\S]*?)<\/Data>/gi)) out.push({ key: decode(m[1]).trim(), value: text(tag(m[2], "value")) });
  for (const m of block.matchAll(/<SimpleData\b[^>]*\bname="([^"]*)"[^>]*>([\s\S]*?)<\/SimpleData>/gi)) out.push({ key: decode(m[1]).trim(), value: text(m[2]) });
  return out.filter((d) => d.key && d.value);
}

function parsePlacemark(xml: string, folder?: string): KmlPlace | null {
  const point = tag(xml, "Point");
  const coords = point && text(tag(point, "coordinates")).split(/\s+/)[0]?.split(",").map(Number);
  if (!coords || coords.length < 2) return null;
  const [lng, lat] = coords;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  const name = htmlToText(text(tag(xml, "name"))).replace(/\s+/g, " ");
  if (!name) return null;

  let notes = htmlToText(text(tag(xml, "description")));
  let address = text(tag(xml, "address")) || undefined;
  const props: PointProp[] = [];
  for (const { key, value } of extendedData(xml)) {
    // My Maps repeats spreadsheet columns in the description as "Column: value" lines.
    notes = notes
      .split("\n")
      .filter((line) => line.trim() !== `${key}: ${value}`)
      .join("\n")
      .trim();
    const field = FIELDS.find(([re]) => re.test(key));
    if (field?.[1] === null) continue;
    if (field?.[1] === "address") address ??= value;
    else props.push({ key: field?.[1] ?? key, value });
  }
  return { name, notes, lat, lng, ...(folder ? { folder } : {}), ...(address ? { address } : {}), props };
}

export function parseKml(input: string): KmlFile {
  if (input.startsWith("PK")) throw new KmlError("kmz");
  const xml = input.replace(/<!--[\s\S]*?-->/g, "");
  if (!/<kml\b/i.test(xml)) throw new KmlError("notKml");

  const places: KmlPlace[] = [];
  let total = 0;
  const collect = (block: string, folder?: string) => {
    for (const m of block.matchAll(/<Placemark\b[^>]*>([\s\S]*?)<\/Placemark>/gi)) {
      total++;
      const place = parsePlacemark(m[1], folder);
      if (place) places.push(place);
    }
  };
  const loose = xml.replace(/<Folder\b[^>]*>([\s\S]*?)<\/Folder>/gi, (_, body: string) => {
    collect(body, text(tag(body.split(/<Placemark\b/i)[0], "name")) || undefined);
    return "";
  });
  collect(loose);

  const title = text(tag(loose.split(/<Placemark\b/i)[0], "name")) || undefined;
  return { ...(title ? { title } : {}), places, ignored: total - places.length };
}

/**
 * Keywords (FR / EN / romaji) per category, tried on the layer, then the name, then the notes.
 * In one text the earliest keyword wins ("Restos & cafés" is food); list order breaks ties.
 */
const KEYWORDS: [CategoryId, RegExp][] = [
  ["onsen", /onsen|sent[oō](?![a-z])|hot spring|\bspa\b|bains? /],
  ["temple", /temple|shrine|sanctuaire|jinja|jing[uū]|taisha|\w-ji\b|\w-dera\b|pagod|torii|inari/],
  ["hotel", /h[oô]tel|ryokan|hostel|auberge|logement|h[ée]bergement|airbnb|guest ?house|capsule|accommodation/],
  ["station", /station|\bgare\b|\beki\b|airport|a[ée]roport|terminal|shinkansen|m[ée]tro|subway/],
  ["museum", /museum|mus[ée]e|gallery|galerie|exposition/],
  ["cafe", /caf[eé]|coffee|tea ?house|salon de th[ée]|matcha|kissaten|p[aâ]tisserie|bakery|boulangerie|dessert/],
  ["food", /restaurant|\bresto|ramen|sushi|izakaya|udon|soba|yakitori|tonkatsu|okonomiyaki|takoyaki|gyoza|tempura|kaiseki|wagyu|bento|food|manger|cuisine|yokoch[oō]/],
  ["nightlife", /\bbars?\b|\bpubs?\b|club|nightlife|karaok[eé]|golden gai/],
  ["shopping", /shop|boutique|magasin|\bmall|market|march[ée]|store|depato|don quijote|shotengai/],
  ["view", /\bview|\bvue\b|panorama|observ|tower|\btour\b|sky ?tree|\bmont\b|mount|fuji|peak|sommet|belv[ée]d[eè]re/],
  ["nature", /\bpark|\bparc|garden|jardin|for[eê]st|bamboo|bambou|\blake|\blac\b|beach|plage|cascade|waterfall|river|rivi[eè]re|gorge|island|\b[iî]le\b|sakura|nature|randonn[ée]e|hike/],
  ["sight", /castle|ch[aâ]teau|\w-j[oō](?![a-z])|palace|palais|district|quartier|street|\brue\b|bridge|\bpont\b|crossing|monument|m[ée]morial|historic|village|statue|aquarium|\bzoo\b|disney|universal|theme park/],
];

export function categoryFromText(...texts: (string | undefined)[]): CategoryId {
  for (const t of texts) {
    const lower = (t ?? "").toLowerCase();
    if (!lower) continue;
    let best: { id: CategoryId; at: number } | null = null;
    for (const [id, re] of KEYWORDS) {
      const at = lower.search(re);
      if (at >= 0 && (!best || at < best.at)) best = { id, at };
    }
    if (best) return best.id;
  }
  return "other";
}

/** Distance in metres between two coordinates (haversine). */
export function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

/** Same place: practically the same spot, or the same name close by. */
export const isSamePlace = (a: { name: string; lat: number; lng: number }, b: { name: string; lat: number; lng: number }) => {
  const d = distance(a, b);
  return d < 30 || (d < 300 && fold(a.name) === fold(b.name));
};

/** Rough outline of Japan in boxes, tight enough to leave out Korea and Vladivostok. */
const JAPAN: [south: number, north: number, west: number, east: number][] = [
  [30.9, 41.3, 130, 142.2], // Honshu, Shikoku, Kyushu
  [41.3, 45.6, 139.3, 146], // Hokkaido
  [32.5, 34.75, 128.5, 130], // Nagasaki, Goto, Iki, Tsushima
  [24, 30.9, 122.9, 131.4], // Okinawa and the Ryukyu islands
];
export const inJapan = (p: { lat: number; lng: number }) => JAPAN.some(([s, n, w, e]) => p.lat >= s && p.lat <= n && p.lng >= w && p.lng <= e);

export type ImportIssue = "onMap" | "inFile" | "outsideJapan";

export interface ImportRow {
  point: Point;
  folder?: string;
  issue?: ImportIssue;
  /** The point already on the map this one duplicates. */
  existing?: Point;
  /** Rows with an issue start unchecked. */
  selected: boolean;
}

/** Turns parsed places into points to review, flagging what probably should not be imported. */
export function planImport(places: KmlPlace[], existing: Point[], ownerId: string, now = Date.now()): ImportRow[] {
  const rows: ImportRow[] = [];
  for (const place of places) {
    const point = normalizePoint({
      id: newId(),
      ownerId,
      createdAt: now,
      updatedAt: now,
      updatedBy: ownerId,
      name: place.name,
      lat: place.lat,
      lng: place.lng,
      category: categoryFromText(place.folder, place.name, place.notes),
      notes: place.notes,
      props: place.props,
      ...(place.address ? { address: place.address } : {}),
    });
    const onMap = existing.find((p) => isSamePlace(p, point));
    const issue: ImportIssue | undefined = onMap
      ? "onMap"
      : rows.some((r) => !r.issue && isSamePlace(r.point, point))
        ? "inFile"
        : !inJapan(point)
          ? "outsideJapan"
          : undefined;
    rows.push({ point, ...(place.folder ? { folder: place.folder } : {}), ...(issue ? { issue } : {}), ...(onMap ? { existing: onMap } : {}), selected: !issue });
  }
  return rows;
}
