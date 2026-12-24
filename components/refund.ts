import { eventTiming, formatEventDate, formatPrice, type EventRecord } from "./event-data";

/**
 * One refund rule for every paid event: the full price back until this many hours before the start,
 * nothing after that. Free events can be cancelled until they start. A host who cancels always
 * refunds everything (cancelEventBookings in booking.tsx).
 */
export const REFUND_HOURS = 3;

/** The last moment for a full refund, or null when the event has no valid start. */
function refundDeadline(event: EventRecord): Date | null {
  const start = event.start ? new Date(event.start).getTime() : NaN;
  return Number.isNaN(start) ? null : new Date(start - REFUND_HOURS * 3_600_000);
}

/** Euros a guest gets back if they cancel now. */
export function refundNow(event: EventRecord, total: number, now = new Date()) {
  const deadline = refundDeadline(event);
  return !deadline || now < deadline ? total : 0;
}

/** Tickets can be cancelled until the event starts. */
export const canCancel = (event: EventRecord, now = new Date()) =>
  !event.deleted && eventTiming(event, now).state === "upcoming";

/** Said before paying: "Free cancellation until 17:00", with the day when it isn't today. */
export function refundLine(event: EventRecord, now = new Date()) {
  const deadline = refundDeadline(event);
  if (!deadline) return "Free cancellation until it starts.";
  if (now >= deadline)
    return `Starts in less than ${REFUND_HOURS} hours, so no refund if you cancel.`;
  const [day, time] = formatEventDate(deadline, now).split(" · ");
  if (day === "Today" || day === "Tonight") return `Free cancellation until ${time}`;
  return `Free cancellation until ${day === "Tomorrow" ? "tomorrow" : day} at ${time}`;
}

/** What a cancelled booking gave back: "€12 refund on its way", "No refund", "" for a free one. */
export const refundedLabel = (total: number, refund: number) =>
  total === 0 ? "" : refund ? `${formatPrice(refund)} refund on its way` : "No refund";
