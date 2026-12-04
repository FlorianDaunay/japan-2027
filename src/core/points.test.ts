import { describe, expect, it } from "vitest";
import { googleMapsUrl, guessCategory, japaneseShare, mergeLanguages, normalizePoint, parsePhoton, type PlaceResult } from "./points";

describe("normalizePoint", () => {
  it("fills defaults and drops empty properties", () => {
    const p = normalizePoint({ id: "a", name: "Kinkaku-ji", props: [{ key: "hours", value: " 9-17 " }, { key: "price", value: "" }, { key: "", value: "x" }] });
    expect(p.category).toBe("other");
    expect(p.notes).toBe("");
    expect(p.props).toEqual([{ key: "hours", value: "9-17" }]);
  });

  it("tolerates a file without props", () => {
    expect(normalizePoint({ id: "a" }).props).toEqual([]);
  });
});

describe("googleMapsUrl", () => {
  it("searches by name and address when known", () => {
    const url = googleMapsUrl({ name: "Ichiran", address: "Shibuya, Tokyo", lat: 35.66, lng: 139.7 });
    expect(url).toBe("https://www.google.com/maps/search/?api=1&query=Ichiran%2C%20Shibuya%2C%20Tokyo");
  });

  it("falls back to coordinates", () => {
    expect(googleMapsUrl({ name: "Spot", lat: 35.1, lng: 139.25 })).toContain("query=35.100000%2C139.250000");
  });
});

describe("guessCategory", () => {
  it.each([
    ["amenity", "restaurant", "food"],
    ["tourism", "hotel", "hotel"],
    ["railway", "station", "station"],
    ["landuse", "religious", "temple"],
    ["amenity", "place_of_worship", "temple"],
    ["tourism", "viewpoint", "view"],
    ["shop", "electronics", "shopping"],
    ["highway", "residential", "other"],
  ])("%s=%s → %s", (k, v, expected) => expect(guessCategory(k, v)).toBe(expected));
});

describe("parsePhoton", () => {
  it("maps features to places", () => {
    const [place] = parsePhoton({
      features: [
        {
          geometry: { coordinates: [135.7797, 34.9675] },
          properties: { name: "Fushimi Inari-taisha", osm_key: "landuse", osm_value: "religious", district: "Fushimi Ward", city: "Kyoto", state: "Kyoto Prefecture", country: "Japan" },
        },
      ],
    });
    expect(place).toEqual({
      name: "Fushimi Inari-taisha",
      lat: 34.9675,
      lng: 135.7797,
      address: "Fushimi Ward, Kyoto, Kyoto Prefecture, Japan",
      category: "temple",
      ref: "undefinedundefined",
    });
  });
});

describe("mergeLanguages", () => {
  const place = (name: string, address: string): PlaceResult => ({ ref: "W1", name, address, lat: 34.66, lng: 135.43, category: "hotel" });

  it("measures Japanese script", () => {
    expect(japaneseShare("Osaka")).toBe(0);
    expect(japaneseShare("大阪")).toBe(1);
    expect(japaneseShare("此花区, Osaka")).toBeGreaterThan(0);
  });

  it("prefers a readable name and keeps the Japanese one as secondary", () => {
    const fr = [place("ザ パーク フロント ホテル", "此花区, Osaka, Japon")];
    const en = [place("The Park Front Hotel", "Konohana Ward, Osaka, Japan")];
    const local = [place("ザ パーク フロント ホテル", "此花区, 大阪市, 日本")];
    expect(mergeLanguages([fr, en, local])[0]).toMatchObject({
      name: "The Park Front Hotel",
      localName: "ザ パーク フロント ホテル",
      address: "Konohana Ward, Osaka, Japan",
    });
  });

  it("keeps the UI language when it is already readable", () => {
    const fr = [place("Château d'Osaka", "Chūō, Osaka, Japon")];
    const en = [place("Osaka Castle", "Chuo Ward, Osaka, Japan")];
    const local = [place("大阪城", "中央区, 大阪市, 日本")];
    expect(mergeLanguages([fr, en, local])[0]).toMatchObject({ name: "Château d'Osaka", localName: "大阪城", address: "Chūō, Osaka, Japon" });
  });

  it("keeps Japanese when nothing else exists", () => {
    const only = [place("桜島北公園", "此花区")];
    const merged = mergeLanguages([only, only, only])[0];
    expect(merged.name).toBe("桜島北公園");
    expect(merged.localName).toBeUndefined();
  });
});
