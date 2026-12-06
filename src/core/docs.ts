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

export type DocKind = "image" | "pdf";

/** A document stored on this phone only: it never goes to the repo. */
export interface LocalDoc {
  id: string;
  title: string;
  category: string;
  note?: string;
  mime: string;
  /** Bytes. */
  size: number;
  createdAt: number;
  /** File name inside the app's private folder. */
  file: string;
}

export const ACCEPTED = "image/*,application/pdf";

export function kindOf(mime: string): DocKind | null {
  if (mime === "application/pdf") return "pdf";
  if (mime.startsWith("image/")) return "image";
  return null;
}

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/heic": "heic", "application/pdf": "pdf" };
export const extensionFor = (mime: string) => EXTENSIONS[mime] ?? mime.split("/")[1]?.replace(/[^a-z0-9]/g, "") ?? "bin";

/** `IMG_2041.PNG` → `IMG_2041`, as a default title. */
export const titleFromFileName = (name: string) => name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || name;

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} Mo`;
}

/** Sections: built-in categories first in their order, custom ones alphabetically, newest first inside. */
export function groupDocs(docs: LocalDoc[]): { category: string; docs: LocalDoc[] }[] {
  const map = new Map<string, LocalDoc[]>();
  for (const d of docs) map.set(d.category, [...(map.get(d.category) ?? []), d]);
  const builtIn = DOC_CATEGORIES.map((c) => c.id as string).filter((c) => map.has(c));
  const custom = [...map.keys()].filter((c) => !isDefaultDocCategory(c)).sort((a, b) => a.localeCompare(b));
  return [...builtIn, ...custom].map((category) => ({ category, docs: map.get(category)!.sort((a, b) => b.createdAt - a.createdAt) }));
}

export function allDocCategories(docs: LocalDoc[]): string[] {
  const custom = [...new Set(docs.map((d) => d.category))].filter((c) => !isDefaultDocCategory(c)).sort((a, b) => a.localeCompare(b));
  return [...DOC_CATEGORIES.map((c) => c.id as string), ...custom];
}

/** Case- and accent-insensitive search on title and note. */
export function matchesQuery(doc: LocalDoc, query: string): boolean {
  const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = fold(query.trim());
  return !q || fold(`${doc.title} ${doc.note ?? ""}`).includes(q);
}
