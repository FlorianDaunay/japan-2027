import { describe, expect, it } from "vitest";
import { allCategories, domainOf, groupLinks, normalizeLink, normalizeUrl } from "./links";

describe("normalizeUrl", () => {
  it.each([
    ["japan-rail-pass.com", "https://japan-rail-pass.com/"],
    [" https://www.jreast.co.jp/e/ ", "https://www.jreast.co.jp/e/"],
    ["http://example.org/a?b=1", "http://example.org/a?b=1"],
    ["mailto:hotel@example.jp", "mailto:hotel@example.jp"],
    ["tel:+81312345678", "tel:+81312345678"],
  ])("%s → %s", (input, expected) => expect(normalizeUrl(input)).toBe(expected));

  it.each(["", "   ", "javascript:alert(1)", "data:text/html,hi", "not a url", "localhost"])("rejects %j", (input) => expect(normalizeUrl(input)).toBeNull());
});

describe("domainOf", () => {
  it("shows a short domain", () => {
    expect(domainOf("https://www.jreast.co.jp/e/")).toBe("jreast.co.jp");
    expect(domainOf("mailto:hotel@example.jp")).toBe("hotel@example.jp");
  });
});

describe("groupLinks", () => {
  const link = (id: string, category: string, order: number) => normalizeLink({ id, category, order, title: id, url: "https://x.jp" });

  it("puts built-in sections first in their order, custom ones after alphabetically, sorted inside", () => {
    const groups = groupLinks([link("a", "Visas", 0), link("b", "stay", 2), link("c", "transport", 0), link("d", "stay", 1), link("e", "Anniversaire", 0)]);
    expect(groups.map((g) => [g.category, g.links.map((l) => l.id)])).toEqual([
      ["transport", ["c"]],
      ["stay", ["d", "b"]],
      ["Anniversaire", ["e"]],
      ["Visas", ["a"]],
    ]);
  });

  it("lists every category for the picker", () => {
    expect(allCategories([link("a", "Visas", 0), link("b", "stay", 0)])).toEqual(["transport", "stay", "tickets", "food", "practical", "other", "Visas"]);
  });

  it("defaults missing category and order", () => {
    const l = normalizeLink({ id: "x", createdAt: 5 });
    expect(l.category).toBe("other");
    expect(l.order).toBe(5);
  });
});
