import { describe, expect, it } from "vitest";
import {
  allDocCategories,
  base64Size,
  extensionFor,
  formatSize,
  groupDocs,
  kindOf,
  matchesQuery,
  mergeDocs,
  normalizeSharedDoc,
  sharedFilePath,
  titleFromFileName,
  type LocalDoc,
} from "./docs";

const local = (id: string, category: string, createdAt: number, extra: Partial<LocalDoc> = {}): LocalDoc => ({
  id,
  title: id,
  category,
  mime: "image/jpeg",
  size: 1,
  createdAt,
  file: `${id}.jpg`,
  ...extra,
});

describe("files", () => {
  it("recognises images and PDFs only", () => {
    expect(kindOf("image/png")).toBe("image");
    expect(kindOf("application/pdf")).toBe("pdf");
    expect(kindOf("text/plain")).toBeNull();
  });
  it("names files", () => {
    expect(extensionFor("image/jpeg")).toBe("jpg");
    expect(extensionFor("image/svg+xml")).toBe("svgxml");
    expect(sharedFilePath("abc", "application/pdf")).toBe("data/files/abc.pdf");
    expect(titleFromFileName("Billet_Shinkansen-Kyoto.PDF")).toBe("Billet Shinkansen Kyoto");
  });
  it("formats sizes and measures base64", () => {
    expect(formatSize(900)).toBe("900 o");
    expect(formatSize(300 * 1024)).toBe("300 Ko");
    expect(formatSize(2.5 * 1024 * 1024)).toBe("2.5 Mo");
    expect(base64Size(btoa("hello"))).toBe(5);
    expect(base64Size(btoa("hell"))).toBe(4);
  });
});

describe("mergeDocs / groupDocs", () => {
  const shared = [
    normalizeSharedDoc({ id: "mine", title: "mine", category: "tickets", createdAt: 3 }),
    normalizeSharedDoc({ id: "theirs", title: "Assurance", category: "identity", createdAt: 9 }),
  ];
  const entries = mergeDocs([local("mine", "tickets", 3, { shared: true }), local("p", "Visas", 1), local("q", "tickets", 5)], shared);

  it("shows my shared doc once, as local", () => {
    expect(entries.map((e) => `${e.source}:${e.doc.id}`)).toEqual(["local:mine", "local:p", "local:q", "group:theirs"]);
  });

  it("groups built-in categories first, then custom, newest first", () => {
    expect(groupDocs(entries).map((g) => [g.category, g.entries.map((e) => e.doc.id)])).toEqual([
      ["tickets", ["q", "mine"]],
      ["identity", ["theirs"]],
      ["Visas", ["p"]],
    ]);
    expect(allDocCategories(entries)).toEqual(["transport", "stay", "tickets", "identity", "other", "Visas"]);
  });

  it("searches title and note without accents or case", () => {
    const e = mergeDocs([local("x", "other", 0, { title: "Réservation Ryokan", note: "Code 4812" })], [])[0];
    expect(matchesQuery(e, "reservation")).toBe(true);
    expect(matchesQuery(e, "4812")).toBe(true);
    expect(matchesQuery(e, "musée")).toBe(false);
    expect(matchesQuery(e, "  ")).toBe(true);
  });
});
