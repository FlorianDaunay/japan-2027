import { COLLECTIONS, type Collection } from "./types";

export const DATA_ROOT = "data";

export const pathFor = (collection: Collection, id: string) => `${DATA_ROOT}/${collection}/${id}.json`;

/** `data/points/abc.json` → `{collection: "points", id: "abc"}`; anything else → null. */
export function parsePath(path: string): { collection: Collection; id: string } | null {
  const match = /^data\/([a-z]+)\/([A-Za-z0-9_-]+)\.json$/.exec(path);
  if (!match || !(COLLECTIONS as readonly string[]).includes(match[1])) return null;
  return { collection: match[1] as Collection, id: match[2] };
}

export interface TreeEntry {
  path: string;
  sha: string;
}

/** What to download and what to forget, given the shas we already hold and the remote tree. */
export function diffTree(known: Record<string, string>, tree: TreeEntry[]) {
  const remote = new Map(tree.filter((e) => parsePath(e.path)).map((e) => [e.path, e.sha]));
  const toFetch = [...remote].filter(([path, sha]) => known[path] !== sha).map(([path, sha]) => ({ path, sha }));
  const removed = Object.keys(known).filter((path) => !remote.has(path));
  return { toFetch, removed };
}

/** Short random id, URL- and filename-safe. */
export function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_");
}
