import type { SharedDoc } from "./docs";
import type { Itinerary } from "./itineraries";
import type { Link } from "./links";
import type { Point } from "./points";

/** Every shared record lives in its own file: `data/<collection>/<id>.json`. */
export const COLLECTIONS = ["profiles", "points", "itineraries", "links", "docs"] as const;
export type Collection = (typeof COLLECTIONS)[number];

export interface Entity {
  id: string;
  createdAt: number;
  updatedAt: number;
  /** Profile id of the last writer. */
  updatedBy: string;
}

export interface Profile extends Entity {
  name: string;
  /** Preset animal id (see `src/avatars`). A photo, if any, stays on its owner's phone. */
  avatar: string;
  color: string;
}

export interface EntityMap {
  profiles: Profile;
  points: Point;
  itineraries: Itinerary;
  links: Link;
  docs: SharedDoc;
}

export type Store = { [C in Collection]: Record<string, EntityMap[C]> };

export const emptyStore = (): Store => ({ profiles: {}, points: {}, itineraries: {}, links: {}, docs: {} });
