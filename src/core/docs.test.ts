import { describe, expect, it } from "vitest";
import {
  allDocCategories,
  extensionFor,
  formatSize,
  groupDocs,
  kindOf,
  matchesQuery,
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
    expect(titleFromFileName("Billet_Shinkansen-Kyoto.PDF")).toBe("Billet Shinkansen Kyoto");
  });
  it("formats sizes", () => {
    expect(formatSize(900)).toBe("900 o");
    expect(formatSize(300 * 1024)).toBe("300 Ko");
    expect(formatSize(2.5 * 1024 * 1024)).toBe("2.5 Mo");
  });
});

describe("groupDocs", () => {
  const docs = [local("mine", "tickets", 3), local("p", "Visas", 1), local("q", "tickets", 5), local("ins", "identity", 9)];

  it("groups built-in categories first, then custom, newest first", () => {
    expect(groupDocs(docs).map((g) => [g.category, g.docs.map((d) => d.id)])).toEqual([
      ["tickets", ["q", "mine"]],
      ["identity", ["ins"]],
      ["Visas", ["p"]],
    ]);
    expect(allDocCategories(docs)).toEqual(["transport", "stay", "tickets", "identity", "other", "Visas"]);
  });

  it("searches title and note without accents or case", () => {
    const e = local("x", "other", 0, { title: "Réservation Ryokan", note: "Code 4812" });
    expect(matchesQuery(e, "reservation")).toBe(true);
    expect(matchesQuery(e, "4812")).toBe(true);
    expect(matchesQuery(e, "musée")).toBe(false);
    expect(matchesQuery(e, "  ")).toBe(true);
  });
});
