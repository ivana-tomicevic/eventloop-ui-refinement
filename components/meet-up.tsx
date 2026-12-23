"use client";
import { meetUp, type EventRecord } from "./event-data";
import { eventHost } from "./host";

/**
 * The promise behind "Host introduces you": the host comes 15 minutes early to a named spot and
 * introduces the people who came alone to each other. Only for small events (MEET_MAX_PEOPLE).
 * Styles: .el-meet in app/details.css.
 */

/** "Sara will meet you at 19:45, by the game shelf"; "" when the event has no meet-up. */
export function meetLine(event: EventRecord) {
  const meet = meetUp(event);
  return meet ? `${eventHost(event)?.name || "The host"} will meet you at ${meet.time}, ${meet.spot}` : "";
}

/** Event page: what happens if you come alone. */
export function ComingAlone({ event }: { event: EventRecord }) {
  const line = meetLine(event);
  if (!line) return null;
  const host = eventHost(event)?.name || "the host";
  return (
    <section className="el-meet" aria-labelledby="alone-title">
      <h2 id="alone-title">Coming alone?</h2>
      <p>
        <strong>{line}.</strong> You&apos;ll get a good spot and an introduction to the others who
        came alone.
      </p>
      <p className="el-meet__note">
        Tick &ldquo;I&apos;m coming alone&rdquo; when you book. Only {host} sees it.
      </p>
    </section>
  );
}

/** Booking: "I'm coming alone". Only for one spot, and only when the host does the introductions. */
export function AloneChoice({
  event,
  count,
  checked,
  onChange,
}: {
  event: EventRecord;
  count: number;
  checked: boolean;
  onChange: (on: boolean) => void;
}) {
  const line = meetLine(event);
  if (!line || count > 1) return null;
  return (
    <label className="el-meet el-meet--choice">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <strong>I&apos;m coming alone</strong>
        {line}, and find you a good spot. Only {eventHost(event)?.name || "the host"} sees this.
      </span>
    </label>
  );
}

/** Confirmation: when and where to find the host. */
export function MeetReminder({ event }: { event: EventRecord }) {
  const line = meetLine(event);
  if (!line) return null;
  return (
    <div className="el-meet">
      <p>
        <strong>{line}.</strong> You&apos;ll meet the others who came alone before it starts.
      </p>
    </div>
  );
}
