import { describe, expect, it } from "vitest";
import { googleMapsUrl, guessCategory, normalizePoint, parsePhoton } from "./points";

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
    });
  });
});
