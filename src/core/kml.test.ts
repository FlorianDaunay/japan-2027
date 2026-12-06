import { describe, expect, it } from "vitest";
import { KmlError, categoryFromText, distance, htmlToText, parseKml, planImport } from "./kml";
import { normalizePoint } from "./points";

/** Shape of a Google My Maps export (two layers, a line, a spreadsheet-imported place). */
const MY_MAPS = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <name>Japon 2027</name>
    <description/>
    <Style id="icon-1899-0288D1-normal"><IconStyle><scale>1</scale></IconStyle></Style>
    <Folder>
      <name>Temples</name>
      <Placemark>
        <name>Fushimi Inari-taisha</name>
        <description><![CDATA[Y aller tôt le matin<br>Montée ~2 h<br><img src="https://mymaps.usercontent.google.com/x.jpg" height="200" width="auto" />]]></description>
        <styleUrl>#icon-1899-0288D1</styleUrl>
        <ExtendedData>
          <Data name="gx_media_links"><value><![CDATA[https://mymaps.usercontent.google.com/x.jpg]]></value></Data>
        </ExtendedData>
        <Point>
          <coordinates>
            135.7726745,34.9671402,0
          </coordinates>
        </Point>
      </Placemark>
      <Placemark>
        <name>Kiyomizu-dera</name>
        <Point><coordinates>135.7850463,34.9948561,0</coordinates></Point>
      </Placemark>
    </Folder>
    <Folder>
      <name>Restos &amp; cafés</name>
      <Placemark>
        <name>Ichiran Shibuya</name>
        <description><![CDATA[Adresse: 1-22-7 Jinnan, Shibuya<br>Prix: ~1500 ¥<br>Commander le œuf]]></description>
        <ExtendedData>
          <Data name="Adresse"><value>1-22-7 Jinnan, Shibuya</value></Data>
          <Data name="Prix"><value>~1500 ¥</value></Data>
          <Data name="Ambiance"><value>Comptoir solo</value></Data>
        </ExtendedData>
        <Point><coordinates>139.7004,35.6614,0</coordinates></Point>
      </Placemark>
      <Placemark>
        <name>Trajet Kyoto → Nara</name>
        <LineString><coordinates>135.75,34.98,0 135.83,34.68,0</coordinates></LineString>
      </Placemark>
      <Placemark>
        <name></name>
        <Point><coordinates>135.0,35.0,0</coordinates></Point>
      </Placemark>
    </Folder>
    <Placemark>
      <name>Séoul (escale)</name>
      <Point><coordinates>126.978,37.5665,0</coordinates></Point>
    </Placemark>
  </Document>
</kml>`;

describe("parseKml", () => {
  const file = parseKml(MY_MAPS);

  it("reads the map title, the places with their layer, and counts what it skips", () => {
    expect(file.title).toBe("Japon 2027");
    expect(file.places.map((p) => [p.folder, p.name])).toEqual([
      ["Temples", "Fushimi Inari-taisha"],
      ["Temples", "Kiyomizu-dera"],
      ["Restos & cafés", "Ichiran Shibuya"],
      [undefined, "Séoul (escale)"],
    ]);
    expect(file.ignored).toBe(2); // the line and the nameless place
  });

  it("reads coordinates as lat/lng (KML writes lng first)", () => {
    expect(file.places[0]).toMatchObject({ lat: 34.9671402, lng: 135.7726745 });
  });

  it("turns the HTML description into notes, without images", () => {
    expect(file.places[0].notes).toBe("Y aller tôt le matin\nMontée ~2 h");
    expect(file.places[0].props).toEqual([]);
  });

  it("maps spreadsheet fields and removes them from the notes", () => {
    const ichiran = file.places[2];
    expect(ichiran.address).toBe("1-22-7 Jinnan, Shibuya");
    expect(ichiran.props).toEqual([
      { key: "price", value: "~1500 ¥" },
      { key: "Ambiance", value: "Comptoir solo" },
    ]);
    expect(ichiran.notes).toBe("Commander le œuf");
  });

  it("rejects KMZ and non-KML files", () => {
    expect(() => parseKml("PK\u0003\u0004...")).toThrow(KmlError);
    expect(() => parseKml("<html></html>")).toThrow(KmlError);
  });

  it("decodes entities in plain text", () => {
    expect(htmlToText("Caf&eacute;? no: Caf&#233; &amp; th&#xE9;")).toBe("Caf&eacute;? no: Café & thé");
  });
});

describe("categoryFromText", () => {
  it.each([
    [["Temples", "Fushimi Inari-taisha"], "temple"],
    [[undefined, "Kinkaku-ji"], "temple"],
    [["Restos & cafés", "Ichiran"], "food"],
    [[undefined, "Matcha café near Kiyomizu-dera"], "cafe"],
    [[undefined, "Ichiran Ramen"], "food"],
    [["À voir", "Osaka-jō"], "sight"],
    [[undefined, "Tokyo Skytree"], "view"],
    [[undefined, "Kyoto Station"], "station"],
    [[undefined, "Arashiyama bamboo grove"], "nature"],
    [[undefined, "Hotel Gracery"], "hotel"],
    [[undefined, "Chez Taro"], "other"],
  ])("%j → %s", (texts, expected) => {
    expect(categoryFromText(...texts)).toBe(expected);
  });
});

describe("planImport", () => {
  const { places } = parseKml(MY_MAPS);
  const onMap = normalizePoint({ id: "old", name: "Kiyomizu Dera", lat: 34.9949, lng: 135.7851 });

  it("flags points already on the map, outside Japan, and leaves them unchecked", () => {
    const rows = planImport(places, [onMap], "me", 1000);
    expect(rows.map((r) => [r.point.name, r.issue ?? "ok", r.selected])).toEqual([
      ["Fushimi Inari-taisha", "ok", true],
      ["Kiyomizu-dera", "onMap", false],
      ["Ichiran Shibuya", "ok", true],
      ["Séoul (escale)", "outsideJapan", false],
    ]);
    expect(rows[1].existing?.id).toBe("old");
    expect(rows[0].point).toMatchObject({ ownerId: "me", updatedBy: "me", createdAt: 1000, category: "temple" });
    expect(new Set(rows.map((r) => r.point.id)).size).toBe(4);
  });

  it("flags a place listed twice in the file", () => {
    const rows = planImport([places[0], { ...places[0], name: "Fushimi Inari", lat: places[0].lat + 0.0001 }], [], "me");
    expect(rows.map((r) => r.issue)).toEqual([undefined, "inFile"]);
  });

  it("measures distances in metres", () => {
    expect(Math.round(distance({ lat: 35, lng: 135 }, { lat: 35.001, lng: 135 }))).toBe(111);
  });
});
