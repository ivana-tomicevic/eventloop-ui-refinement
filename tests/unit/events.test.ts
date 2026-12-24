import { describe, expect, it } from "vitest";
import {
  TICKETS_KEY,
  canBook,
  eventPrice,
  eventTiming,
  goingCount,
  hasUpcomingTickets,
  isPastForExplore,
  meetUp,
  spotsLeft,
  timePill,
  type EventRecord,
} from "@/components/event-data";

const event = (more: Partial<EventRecord> = {}): EventRecord => ({
  id: "x",
  title: "Patio Poetry",
  start: "2026-12-24T20:00",
  price: "10",
  status: "Published",
  ...more,
});
const book = (tickets: number, more = {}) =>
  localStorage.setItem(TICKETS_KEY, JSON.stringify([{ id: "b", eventId: "x", tickets, ...more }]));
const pill = (e: EventRecord, timeOnly = false) => {
  const p = timePill(e, timeOnly);
  return p.lead + p.main + p.rest;
};

describe("time pill", () => {
  it("says when it is", () => {
    expect(pill(event())).toBe("Tonight 20:00");
    expect(pill(event(), true)).toBe("20:00");
    expect(pill(event({ start: "2026-12-25T18:00" }))).toBe("Tomorrow 18:00");
    expect(pill(event({ start: "2026-12-27T13:00" }))).toBe("Sun 27 Dec 13:00");
    expect(pill(event({ start: undefined }))).toBe("Date TBA");
  });
  it("counts down in the last hour", () => {
    expect(pill(event({ start: "2026-12-24T18:30" }))).toBe("18:30 · In 20 min");
    expect(pill(event({ start: "2026-12-24T18:12" }))).toBe("18:12 · Starting now");
  });
  it("says how long ago it started, in hours past the first one", () => {
    expect(pill(event({ start: "2026-12-24T17:58" }))).toBe("Started 12 min ago");
    expect(pill(event({ start: "2026-12-24T17:00" }))).toBe("Started 1 h 10 min ago");
  });
});

describe("an event in time", () => {
  it("ends after its duration, two hours without one", () => {
    expect(eventTiming(event({ start: "2026-12-24T16:30" })).state).toBe("started");
    expect(eventTiming(event({ start: "2026-12-24T16:10" })).state).toBe("ended");
    expect(eventTiming(event({ start: "2026-12-24T16:10", durationMinutes: 180 })).state).toBe("started");
  });
  it("leaves Explore two hours after the start", () => {
    expect(isPastForExplore(event({ start: "2026-12-24T16:11", durationMinutes: 180 }))).toBe(false);
    expect(isPastForExplore(event({ start: "2026-12-24T16:10", durationMinutes: 180 }))).toBe(true);
  });
});

describe("price", () => {
  it("is in euros, or Free", () => {
    expect(eventPrice(event())).toBe("€10");
    expect(eventPrice(event({ price: "12.5" }))).toBe("€12.50");
    expect(eventPrice(event({ price: "0" }))).toBe("Free");
    expect(eventPrice(event({ price: undefined }))).toBe("Price TBA");
  });
});

describe("spots", () => {
  it("go down with bookings and come back when they are cancelled", () => {
    const e = event({ sold: 16, capacity: 20 });
    expect(spotsLeft(e)).toBe(4);
    book(3);
    expect(spotsLeft(e)).toBe(1);
    expect(goingCount(e)).toBe(19);
    book(3, { cancelled: { by: "guest", refund: 0 } });
    expect(spotsLeft(e)).toBe(4);
  });
  it("run out on an event made by a host too", () => {
    const e = event({ capacity: 2 });
    expect(spotsLeft(e)).toBe(2);
    book(2);
    expect(spotsLeft(e)).toBe(0);
    expect(canBook(e)).toBe(false);
  });
  it("have no limit without a capacity", () => {
    book(4);
    expect(spotsLeft(event())).toBeNull();
    expect(canBook(event())).toBe(true);
  });
  it("can't be booked on a draft or once it has started", () => {
    expect(canBook(event({ status: "Draft" }))).toBe(false);
    expect(canBook(event({ start: "2026-12-24T18:00" }))).toBe(false);
  });
  it("know when guests hold tickets", () => {
    expect(hasUpcomingTickets(event())).toBe(false);
    book(1);
    expect(hasUpcomingTickets(event())).toBe(true);
    expect(hasUpcomingTickets(event({ start: "2026-12-24T18:00" }))).toBe(false);
  });
});

describe("meet-up with the host", () => {
  it("is 15 minutes early at a named spot", () => {
    expect(meetUp(event({ soloFriendly: true, meetSpot: "By the bar." }))).toMatchObject({
      time: "19:45",
      spot: "by the bar",
    });
    expect(meetUp(event({ soloFriendly: true, meetSpot: "Terrace" }))?.spot).toBe("at terrace");
    expect(meetUp(event({ soloFriendly: true }))?.spot).toBe("at the entrance");
    expect(meetUp(event())).toBeNull();
  });
});
