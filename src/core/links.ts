import type { Entity } from "./types";

/** Built-in sections, in display order. Any other `category` value is a custom section named by the group. */
export const LINK_CATEGORIES = [
  { id: "transport", emoji: "🚄" },
  { id: "stay", emoji: "🏨" },
  { id: "tickets", emoji: "🎟️" },
  { id: "food", emoji: "🍣" },
  { id: "practical", emoji: "ℹ️" },
  { id: "other", emoji: "🔗" },
] as const;
export type LinkCategoryId = (typeof LINK_CATEGORIES)[number]["id"];

export const isDefaultCategory = (c: string): c is LinkCategoryId => LINK_CATEGORIES.some((d) => d.id === c);
export const categoryEmoji = (c: string) => LINK_CATEGORIES.find((d) => d.id === c)?.emoji ?? "📁";

export interface Link extends Entity {
  title: string;
  url: string;
  category: string;
  emoji?: string;
  note?: string;
  /** Position within its category (lower first). */
  order: number;
  ownerId: string;
}

export function normalizeLink(raw: Partial<Link> & { id: string }): Link {
  return {
    createdAt: 0,
    updatedAt: 0,
    updatedBy: "",
    ownerId: "",
    title: "",
    url: "",
    ...raw,
    category: raw.category?.trim() || "other",
    order: Number.isFinite(raw.order) ? raw.order! : raw.createdAt ?? 0,
  };
}

/**
 * What the user typed → an openable URL, or null. Adds `https://` when missing; only web links,
 * mail and phone are accepted (no `javascript:` and friends).
 */
export function normalizeUrl(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol === "http:" || url.protocol === "https:") return url.hostname.includes(".") ? url.href : null;
    if (url.protocol === "mailto:" || url.protocol === "tel:") return url.href;
    return null;
  } catch {
    return null;
  }
}

/** `https://www.jreast.co.jp/e/` → `jreast.co.jp` */
export function domainOf(url: string): string {
  try {
    const u = new URL(url);
    return u.protocol.startsWith("http") ? u.hostname.replace(/^www\./, "") : u.href.replace(/^(mailto|tel):/, "");
  } catch {
    return url;
  }
}

/** Sections in display order: built-in ones first (fixed order), then custom ones alphabetically; empty ones are left out. */
export function groupLinks(links: Link[]): { category: string; links: Link[] }[] {
  const byCategory = new Map<string, Link[]>();
  for (const link of links) byCategory.set(link.category, [...(byCategory.get(link.category) ?? []), link]);
  const builtIn = LINK_CATEGORIES.map((c) => c.id as string).filter((id) => byCategory.has(id));
  const custom = [...byCategory.keys()].filter((c) => !isDefaultCategory(c)).sort((a, b) => a.localeCompare(b));
  return [...builtIn, ...custom].map((category) => ({
    category,
    links: byCategory.get(category)!.sort((a, b) => a.order - b.order || a.createdAt - b.createdAt),
  }));
}

/** Every category in use or built in, for the picker. */
export function allCategories(links: Link[]): string[] {
  const custom = [...new Set(links.map((l) => l.category))].filter((c) => !isDefaultCategory(c)).sort((a, b) => a.localeCompare(b));
  return [...LINK_CATEGORIES.map((c) => c.id as string), ...custom];
}
