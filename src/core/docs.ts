import type { Entity } from "./types";

/** Built-in sections, in display order; any other value is a custom one. */
export const DOC_CATEGORIES = [
  { id: "transport", emoji: "🚄" },
  { id: "stay", emoji: "🏨" },
  { id: "tickets", emoji: "🎟️" },
  { id: "identity", emoji: "🛂" },
  { id: "other", emoji: "📄" },
] as const;
export type DocCategoryId = (typeof DOC_CATEGORIES)[number]["id"];

export const isDefaultDocCategory = (c: string): c is DocCategoryId => DOC_CATEGORIES.some((d) => d.id === c);
export const docCategoryEmoji = (c: string) => DOC_CATEGORIES.find((d) => d.id === c)?.emoji ?? "📁";

/** Largest PDF that can be shared with the group (images are compressed instead). */
export const MAX_SHARED_PDF = 10 * 1024 * 1024;

export type DocKind = "image" | "pdf";

/** Fields every document has, local or shared. */
interface DocInfo {
  id: string;
  title: string;
  category: string;
  note?: string;
  mime: string;
  /** Bytes. */
  size: number;
  createdAt: number;
}

/** A document stored on this phone. Never leaves it unless `shared` is set. */
export interface LocalDoc extends DocInfo {
  /** File name inside the app's private folder. */
  file: string;
  shared?: boolean;
}

/** The group copy of a document someone made public: metadata here, file at `path` in the repo. */
export interface SharedDoc extends Entity, Omit<DocInfo, "id" | "createdAt"> {
  ownerId: string;
  path: string;
}

export const ACCEPTED = "image/*,application/pdf";

export function kindOf(mime: string): DocKind | null {
  if (mime === "application/pdf") return "pdf";
  if (mime.startsWith("image/")) return "image";
  return null;
}

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/heic": "heic", "application/pdf": "pdf" };
export const extensionFor = (mime: string) => EXTENSIONS[mime] ?? mime.split("/")[1]?.replace(/[^a-z0-9]/g, "") ?? "bin";

/** Repo path of a shared file. */
export const sharedFilePath = (id: string, mime: string) => `data/files/${id}.${extensionFor(mime)}`;

/** `IMG_2041.PNG` → `IMG_2041`, as a default title. */
export const titleFromFileName = (name: string) => name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || name;

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} Mo`;
}

/** Byte length of base64 content, without decoding it. */
export const base64Size = (b64: string) => Math.floor((b64.length * 3) / 4) - (b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0);

export function normalizeSharedDoc(raw: Partial<SharedDoc> & { id: string }): SharedDoc {
  return { createdAt: 0, updatedAt: 0, updatedBy: "", ownerId: "", title: "", mime: "application/octet-stream", size: 0, path: "", ...raw, category: raw.category?.trim() || "other" };
}

/**
 * One list for the screen: my local documents, plus group documents I do not have locally.
 * A document I shared appears once (as mine).
 */
export type DocEntry = { source: "local"; doc: LocalDoc } | { source: "group"; doc: SharedDoc };

export function mergeDocs(local: LocalDoc[], shared: SharedDoc[]): DocEntry[] {
  const mine = new Set(local.map((d) => d.id));
  return [
    ...local.map((doc): DocEntry => ({ source: "local", doc })),
    ...shared.filter((d) => !mine.has(d.id)).map((doc): DocEntry => ({ source: "group", doc })),
  ];
}

/** Sections: built-in categories first in their order, custom ones alphabetically, newest first inside. */
export function groupDocs(entries: DocEntry[]): { category: string; entries: DocEntry[] }[] {
  const map = new Map<string, DocEntry[]>();
  for (const e of entries) map.set(e.doc.category, [...(map.get(e.doc.category) ?? []), e]);
  const builtIn = DOC_CATEGORIES.map((c) => c.id as string).filter((c) => map.has(c));
  const custom = [...map.keys()].filter((c) => !isDefaultDocCategory(c)).sort((a, b) => a.localeCompare(b));
  return [...builtIn, ...custom].map((category) => ({ category, entries: map.get(category)!.sort((a, b) => b.doc.createdAt - a.doc.createdAt) }));
}

export function allDocCategories(entries: DocEntry[]): string[] {
  const custom = [...new Set(entries.map((e) => e.doc.category))].filter((c) => !isDefaultDocCategory(c)).sort((a, b) => a.localeCompare(b));
  return [...DOC_CATEGORIES.map((c) => c.id as string), ...custom];
}

/** Case- and accent-insensitive search on title and note. */
export function matchesQuery(entry: DocEntry, query: string): boolean {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = fold(query.trim());
  return !q || fold(`${entry.doc.title} ${entry.doc.note ?? ""}`).includes(q);
}
