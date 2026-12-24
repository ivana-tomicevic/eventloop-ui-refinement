import { describe, expect, it } from "vitest";
import { demoEvents } from "@/components/demo-events";
import {
  EXPLORE_VIBES,
  NO_FILTERS,
  filterEvents,
  onOtherDays,
  readFilters,
  whenRange,
  whereOptions,
  writeFilters,
  type ExploreFilters,
} from "@/components/explore-filters";

const now = new Date("2026-12-24T18:10:00"); // a Thursday
const find = (more: Partial<ExploreFilters>) =>
  filterEvents(demoEvents, { ...NO_FILTERS, when: "all", ...more }, now);
const titles = (more: Partial<ExploreFilters>) => find(more).map((e) => e.title);
const day = (d: Date) => `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}h`;

describe("days", () => {
  it("Tonight starts at 17:00, and covers the whole day before that", () => {
    expect(whenRange("tonight", now)?.map(day)).toEqual(["12/24 17h", "12/25 0h"]);
    expect(whenRange("tonight", new Date("2026-12-24T11:00"))?.map(day)).toEqual(["12/24 0h", "12/25 0h"]);
  });
  it("Weekend is the next one, and the current one on a Sunday", () => {
    expect(whenRange("weekend", now)?.map(day)).toEqual(["12/26 0h", "12/28 0h"]);
    expect(whenRange("weekend", new Date("2026-12-27T11:00"))?.map(day)).toEqual(["12/26 0h", "12/28 0h"]);
  });
  it("soonest first, and what has started goes last", () => {
    const list = find({ when: "tonight" });
    expect(list[0].title).toBe("Rooftop Run Club");
    expect(list.at(-1)?.title).toBe("Christmas Market in the Centre");
  });
});

describe("filters", () => {
  it("every demo event has a vibe", () => {
    expect(demoEvents.filter((e) => !EXPLORE_VIBES.some((v) => v.match(e))).map((e) => e.title)).toEqual([]);
  });
  it("an event made by a host gets a vibe from its category", () => {
    const hosted = [{ id: "h", title: "Patio Gig", category: "music", start: "2026-12-24T21:00" }];
    expect(filterEvents(hosted, { ...NO_FILTERS, when: "all", vibe: "loud" }, now)).toHaveLength(1);
  });
  it("price, barrio and language narrow the list", () => {
    expect(find({ price: "free" }).every((e) => e.price === "0")).toBe(true);
    expect(find({ price: "low" }).every((e) => Number(e.price) <= 10)).toBe(true);
    expect(find({ where: ["Chueca", "Retiro"] }).every((e) => /Chueca|Retiro/.test(e.neighbourhood!))).toBe(true);
    // Spanish subtitles don't make it an event in Spanish
    expect(titles({ language: "spanish" })).not.toContain("Rooftop Cinema");
    expect(titles({ language: "english" })).toContain("Rooftop Cinema");
  });
  it("the number next to a barrio is what picking it shows", () => {
    const f: ExploreFilters = { ...NO_FILTERS, when: "tonight", vibe: "meet-people" };
    for (const { name, count } of whereOptions(demoEvents, f, now))
      expect(filterEvents(demoEvents, { ...f, where: [name] }, now)).toHaveLength(count);
  });
});

describe("search", () => {
  it("doesn't mind accents or filler words", () => {
    expect(titles({ query: "malasana" })).toEqual(titles({ where: ["Malasaña"] }));
    expect(titles({ query: "jazz in madrid tonight" })).toEqual(["Late Jazz in the Basement"]);
  });
  it("understands everyday words and the names of vibes", () => {
    expect(titles({ query: "sport" })).toContain("Rooftop Run Club");
    expect(titles({ query: "Loud & late" })).toEqual(titles({ vibe: "loud" }));
  });
  it("looks at other days too, but only with a real word", () => {
    const f: ExploreFilters = { ...NO_FILTERS, when: "tonight", query: "cinema" };
    expect(onOtherDays(demoEvents, f, now).map((e) => e.title)).toEqual(["Rooftop Cinema"]);
    expect(onOtherDays(demoEvents, { ...f, query: "tonight" }, now)).toEqual([]);
  });
});

describe("address", () => {
  it("keeps every filter", () => {
    const f: ExploreFilters = {
      when: "2026-12-26",
      query: "jazz",
      vibe: "chill",
      what: ["music", "food"],
      where: ["La Latina"],
      solo: true,
      price: "low",
      language: "spanish",
    };
    expect(readFilters(writeFilters(f))).toEqual(f);
    expect(writeFilters({ ...NO_FILTERS, when: "tonight" })).toBe("");
  });
  it("drops what doesn't exist", () => {
    expect(readFilters("?when=2026-13-45&vibe=x&what=x,music&price=x&language=x")).toEqual({
      ...NO_FILTERS,
      when: undefined,
      what: ["music"],
    });
  });
});
