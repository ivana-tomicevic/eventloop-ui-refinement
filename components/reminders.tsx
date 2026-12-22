"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { readBookings } from "./booking";
import {
  eventDate,
  eventTiming,
  formatDuration,
  getEvents,
  getSavedIds,
  meetUp,
  type EventRecord,
} from "./event-data";
import { meetLine } from "./meet-up";
import { useDismiss } from "./use-dismiss";

/**
 * Reminders: every saved or booked event that hasn't started. Saving is what sets one, there is no
 * second switch. The demo has no backend, so they live inside the app: the bell in the navbar lists
 * them, and Explore shows a strip for the next one when it is close. No push, no email.
 * Styles: app/reminders.css.
 */
type Reminder = { event: EventRecord; minutes: number; booked: boolean; meet: string };

/** The strip and the dot on the bell show up this long before the start. */
const SOON_MIN = 180;
const MAX_LISTED = 4;
const HIDDEN_KEY = "eventloop-reminder-hidden"; // ids of the strips that were closed

function readReminders(now = new Date()): Reminder[] {
  const booked = new Map(readBookings().map((b) => [b.eventId, b]));
  const ids = new Set([...booked.keys(), ...getSavedIds()]);
  return getEvents()
    .filter((e) => ids.has(String(e.id)) && e.start && eventTiming(e, now).state === "upcoming")
    .map((event) => {
      const booking = booked.get(String(event.id));
      const meet = booking?.alone ? meetUp(event) : null;
      return {
        event,
        minutes: Math.max(1, Math.round((new Date(event.start!).getTime() - now.getTime()) / 60000)),
        booked: Boolean(booking),
        // Booked as "I'm coming alone": when and where the host waits, until that moment has passed
        meet: meet && meet.at > now ? meetLine(event) : "",
      };
    })
    .sort((a, b) => a.minutes - b.minutes);
}

/** Follows saving and unsaving right away, and the clock every half a minute. */
function useReminders() {
  const [list, setList] = useState<Reminder[]>([]);
  useEffect(() => {
    const read = () => setList(readReminders());
    read();
    const timer = setInterval(read, 30_000);
    window.addEventListener("eventloop-saved-changed", read);
    window.addEventListener("storage", read);
    return () => {
      clearInterval(timer);
      window.removeEventListener("eventloop-saved-changed", read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return list;
}

const startsIn = (r: Reminder) =>
  r.minutes <= SOON_MIN ? `In ${formatDuration(r.minutes)}` : eventDate(r.event).replace(" · ", " ");
const placeOf = (e: EventRecord) => (e.online ? "Online" : e.venue || e.location || e.neighbourhood || "");

/** The bell in the navbar, with a dot while something starts within three hours. */
export function ReminderBell() {
  const list = useReminders();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, ref, close, buttonRef);
  const soon = list.filter((r) => r.minutes <= SOON_MIN).length;

  return (
    <div className="el-bell" ref={ref}>
      <button
        ref={buttonRef}
        type="button"
        className="el-bell__button"
        aria-expanded={open}
        aria-controls="reminders"
        aria-label={soon ? `Reminders, ${soon} starting soon` : "Reminders"}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell aria-hidden="true" />
        {soon > 0 && <span className="el-bell__dot" aria-hidden="true" />}
      </button>
      {open && (
        <section className="el-bell__panel" id="reminders" aria-labelledby="reminders-title">
          <h2 id="reminders-title">Coming up for you</h2>
          {list.length ? (
            <ul>
              {list.slice(0, MAX_LISTED).map((r) => (
                <li key={r.event.id}>
                  <a href={`/events/${r.event.id}`}>
                    <strong>{r.event.title}</strong>
                    <span className={"el-bell__when" + (r.minutes <= SOON_MIN ? " el-bell__when--soon" : "")}>
                      {startsIn(r)}
                    </span>
                    <span className="el-bell__place">
                      {r.meet || [r.booked ? "You're going" : "Saved", placeOf(r.event)].filter(Boolean).join(" · ")}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>Save an event and we&apos;ll remind you here before it starts.</p>
          )}
          <a className="el-bell__all" href="/saved">
            All saved events
          </a>
        </section>
      )}
    </div>
  );
}

const readHidden = (): string[] => {
  try {
    const ids = JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]");
    return Array.isArray(ids) ? ids.map(String) : [];
  } catch {
    return [];
  }
};

/** Explore: one slim line for the next saved or booked event that starts within three hours. */
export function ReminderStrip() {
  const list = useReminders();
  const [hidden, setHidden] = useState<string[]>([]);
  useEffect(() => setHidden(readHidden()), []);
  const next = list.find((r) => r.minutes <= SOON_MIN && !hidden.includes(String(r.event.id)));
  if (!next) return null;
  const hide = () => {
    // Closing means "not now": the others that start soon don't take its place, the bell still has them.
    const ids = [...readHidden(), ...list.filter((r) => r.minutes <= SOON_MIN).map((r) => String(r.event.id))];
    setHidden(ids);
    try {
      localStorage.setItem(HIDDEN_KEY, JSON.stringify(ids));
    } catch {}
  };
  return (
    <aside className="el-strip" aria-label="Reminder">
      <a href={`/events/${next.event.id}`}>
        <span className="el-strip__when">{startsIn(next)}</span>
        <strong>{next.event.title}</strong>
        <span className="el-strip__place">
          {next.meet || (next.booked ? "You're going" : "You saved this")}
        </span>
      </a>
      <button type="button" aria-label={`Hide the reminder for ${next.event.title}`} onClick={hide}>
        <X aria-hidden="true" />
      </button>
    </aside>
  );
}
