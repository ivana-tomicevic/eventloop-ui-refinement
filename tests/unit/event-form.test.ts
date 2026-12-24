import { describe, expect, it } from "vitest";
import { EMPTY_FORM, readyToPublish, toEvent, toForm, validate, type Form } from "@/components/event-form";

const full: Form = {
  ...EMPTY_FORM,
  title: "Patio Poetry",
  category: "learning",
  language: "English",
  date: "2026-12-27",
  time: "19:00",
  venue: "Casa Ana",
  neighbourhood: "Chueca",
  price: "7,50",
  description: "Read one poem. Stay for the soup.",
  image: "/photos/events/jazz.jpg",
};

describe("create an event", () => {
  it("a draft only needs a title, publishing needs the rest", () => {
    expect(validate({ ...EMPTY_FORM, title: "Soup" }, false)).toEqual({});
    expect(Object.keys(validate(EMPTY_FORM, true)).sort()).toEqual(
      ["category", "date", "description", "image", "language", "neighbourhood", "price", "time", "title", "venue"],
    );
    expect(validate(full, true)).toEqual({});
  });
  it("refuses a time that has passed", () => {
    expect(validate({ ...full, date: "2026-12-23" }, true).date).toBeTruthy();
    expect(validate({ ...full, date: "2026-12-24", time: "18:00" }, true).time).toBeTruthy();
    expect(validate({ ...full, date: "2026-12-24", time: "18:30" }, true)).toEqual({});
  });
  it("introductions need a spot and at most 30 people", () => {
    const solo = { ...full, soloFriendly: true, capacity: "31", meetSpot: "" };
    expect(Object.keys(validate(solo, true)).sort()).toEqual(["capacity", "meetSpot"]);
    expect(validate({ ...solo, capacity: "30", meetSpot: "By the bar" }, true)).toEqual({});
  });
  it("comes back into the form as it was", () => {
    const event = toEvent(full, "h1", "Published");
    expect(event).toMatchObject({ start: "2026-12-27T19:00", price: "7.5", summary: "Read one poem." });
    expect(toForm(event)).toEqual({ ...full, price: "7.5" });
  });
  it("knows when a draft is finished", () => {
    expect(readyToPublish(toEvent(full, "h1", "Draft"))).toBe(true);
    expect(readyToPublish(toEvent({ ...EMPTY_FORM, title: "Soup" }, "h2", "Draft"))).toBe(false);
  });
});
