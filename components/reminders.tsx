"use client";
import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";
import { readMyBookings } from "./booking";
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

/**
 * Reminders: every saved or booked event that hasn't started. Saving is what sets one, there is no
 * second switch. The demo has no backend, so they live inside the app: Explore shows a strip for
 * the next one when it is close, and "Saved" in the navbar gets a dot. No push, no email.
 * Styles: app/reminders.css.
 */
type Reminder = { event: EventRecord; minutes: number; booked: boolean; saved: boolean; meet: string };

/** The strip and the dot show up this long before the start. */
const SOON_MIN = 180;
const HIDDEN_KEY = "eventloop-reminder-hidden"; // ids of the strips that were closed

function readReminders(now = new Date()): Reminder[] {
  const booked = new Map(readMyBookings().filter((b) => !b.cancelled).map((b) => [b.eventId, b]));
  const saved = getSavedIds();
  const ids = new Set([...booked.keys(), ...saved]);
  return getEvents()
    .filter((e) => ids.has(String(e.id)) && e.start && eventTiming(e, now).state === "upcoming")
    .map((event) => {
      const booking = booked.get(String(event.id));
      const meet = booking?.alone ? meetUp(event) : null;
      return {
        event,
        minutes: Math.max(1, Math.round((new Date(event.start!).getTime() - now.getTime()) / 60000)),
        booked: Boolean(booking),
        saved: saved.includes(String(event.id)),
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

/** True while a saved event starts within three hours: the dot on "Saved" in the navbar. */
export const useSavedSoon = () => useReminders().some((r) => r.saved && r.minutes <= SOON_MIN);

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
  const { event } = next;
  /** Booked as "I'm coming alone": where the host waits. Otherwise when and where. */
  const details =
    next.meet ||
    [
      eventDate(event).split(" · ").pop(),
      event.online ? "Online" : event.venue || event.location || event.neighbourhood,
      next.booked ? "You're going" : "You saved this",
    ]
      .filter(Boolean)
      .join(" · ");
  const hide = () => {
    // Closing means "not now": the others that start soon don't take its place, Saved and Tickets still have them.
    const ids = [...readHidden(), ...list.filter((r) => r.minutes <= SOON_MIN).map((r) => String(r.event.id))];
    setHidden(ids);
    try {
      localStorage.setItem(HIDDEN_KEY, JSON.stringify(ids));
    } catch {}
  };
  return (
    <aside className="el-strip" aria-label="Reminder">
      <a href={`/events/${next.event.id}`}>
        <span className="el-strip__label">
          <Bell aria-hidden="true" />
          Reminder
        </span>
        <span className="el-strip__text">
          <strong>
            {next.event.title} starts in {formatDuration(next.minutes)}
          </strong>
          <span>{details}</span>
        </span>
        <span className="el-strip__view">View event</span>
      </a>
      <button type="button" aria-label={`Hide the reminder for ${next.event.title}`} onClick={hide}>
        <X aria-hidden="true" />
      </button>
    </aside>
  );
}
