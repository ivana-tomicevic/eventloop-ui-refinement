import { describe, expect, it } from "vitest";
import type { EventRecord } from "@/components/event-data";
import { canCancel, refundLine, refundNow, refundedLabel } from "@/components/refund";

const at = (start: string): EventRecord => ({ id: 1, title: "Jazz", start, price: "12" });

describe("refund", () => {
  it("is full until 3 hours before the start and nothing after", () => {
    expect(refundNow(at("2026-12-24T21:11"), 24)).toBe(24);
    expect(refundNow(at("2026-12-24T21:10"), 24)).toBe(0);
  });
  it("is said before paying", () => {
    expect(refundLine(at("2026-12-24T21:30"))).toBe("Free cancellation until 18:30");
    expect(refundLine(at("2026-12-25T21:30"))).toBe("Free cancellation until tomorrow at 18:30");
    expect(refundLine(at("2026-12-27T21:30"))).toBe("Free cancellation until Sun 27 Dec at 18:30");
    expect(refundLine(at("2026-12-24T20:00"))).toBe("Starts in less than 3 hours, so no refund if you cancel.");
  });
  it("is named on a cancelled ticket", () => {
    expect(refundedLabel(12, 12)).toBe("€12 refund on its way");
    expect(refundedLabel(12, 0)).toBe("No refund");
    expect(refundedLabel(0, 0)).toBe("");
  });
});

it("a ticket can be cancelled until the event starts", () => {
  expect(canCancel(at("2026-12-24T18:11"))).toBe(true);
  expect(canCancel(at("2026-12-24T18:10"))).toBe(false);
  expect(canCancel({ ...at("2026-12-25T18:10"), deleted: true })).toBe(false);
});
