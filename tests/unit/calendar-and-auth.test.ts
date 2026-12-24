import { describe, expect, it } from "vitest";
import { icsFile, googleCalendarUrl } from "@/lib/calendar";
import { safeNext } from "@/components/auth";

describe("add to calendar", () => {
  const event = { id: 4, title: "Wine, Tapas; & more", start: "2026-12-24T23:00", venue: "Bodega", summary: "ñ".repeat(80) };
  it("writes a valid file with Madrid clock times", () => {
    const ics = icsFile(event);
    expect(ics).toContain("DTSTART:20261224T230000\r\n");
    expect(ics).toContain("DTEND:20261225T010000\r\n");
    expect(ics).toContain("SUMMARY:Wine\\, Tapas\\; & more\r\n");
    for (const line of ics.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });
  it("needs a start", () => {
    expect(icsFile({ id: 1, title: "x" })).toBe("");
    expect(googleCalendarUrl({ id: 1, title: "x" })).toBe("");
  });
});

it("after log in, only pages of this site open", () => {
  expect(safeNext("/checkout?event=1")).toBe("/checkout?event=1");
  for (const bad of ["https://evil.example", "//evil.example", "/\\evil.example", "/\t/evil.example", "", null])
    expect(safeNext(bad)).toBe("/");
});
