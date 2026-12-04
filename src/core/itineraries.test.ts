import { describe, expect, it } from "vitest";
import { dateRange, groupByDate, moveStop, normalizeItinerary, sortStops, type Stop } from "./itineraries";

const stop = (id: string, extra: Partial<Stop> = {}): Stop => ({ id, pointId: `p${id}`, ...extra });

describe("normalizeItinerary", () => {
  it("fills defaults and drops malformed timing and broken stops", () => {
    const it = normalizeItinerary({
      id: "t",
      stops: [
        { id: "a", pointId: "p", date: "2027-04-02", time: "9h", moment: "brunch" as never, note: "  " },
        { id: "", pointId: "x" },
        { id: "b", pointId: "q", time: "08:30", moment: "morning", note: " early " },
      ],
    });
    expect(it.name).toBe("");
    expect(it.stops).toEqual([
      { id: "a", pointId: "p", date: "2027-04-02" },
      { id: "b", pointId: "q", time: "08:30", moment: "morning", note: "early" },
    ]);
  });
});

describe("moveStop", () => {
  const stops = [stop("a"), stop("b"), stop("c")];
  it("moves up and down", () => {
    expect(moveStop(stops, 2, 0).map((s) => s.id)).toEqual(["c", "a", "b"]);
    expect(moveStop(stops, 0, 1).map((s) => s.id)).toEqual(["b", "a", "c"]);
  });
  it("ignores out-of-range moves and keeps the input intact", () => {
    expect(moveStop(stops, 0, -1)).toBe(stops);
    expect(moveStop(stops, 5, 0)).toBe(stops);
    expect(stops.map((s) => s.id)).toEqual(["a", "b", "c"]);
  });
});

describe("sortStops", () => {
  it("orders by date, then time or moment, undated last in their order", () => {
    const stops = [
      stop("free1"),
      stop("d2-evening", { date: "2027-04-02", moment: "evening" }),
      stop("d1-noon", { date: "2027-04-01", moment: "noon" }),
      stop("free2"),
      stop("d2-0830", { date: "2027-04-02", time: "08:30" }),
      stop("d2-nothing", { date: "2027-04-02" }),
      stop("d1-1000", { date: "2027-04-01", time: "10:00" }),
    ];
    expect(sortStops(stops).map((s) => s.id)).toEqual(["d1-1000", "d1-noon", "d2-0830", "d2-evening", "d2-nothing", "free1", "free2"]);
  });
});

describe("dateRange / groupByDate", () => {
  const stops = [stop("a", { date: "2027-04-03" }), stop("b", { date: "2027-04-03" }), stop("c"), stop("d", { date: "2027-04-01" })];
  it("finds the range", () => {
    expect(dateRange(stops)).toEqual({ from: "2027-04-01", to: "2027-04-03" });
    expect(dateRange([stop("x")])).toBeNull();
  });
  it("groups consecutive stops by date and keeps indexes", () => {
    expect(groupByDate(stops).map((g) => [g.date, g.stops.map((s) => s.index)])).toEqual([
      ["2027-04-03", [0, 1]],
      [undefined, [2]],
      ["2027-04-01", [3]],
    ]);
  });
});
