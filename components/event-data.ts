import { demoEvents } from "./demo-events";
export type EventRecord = {
  id: string | number;
  title: string;
  date?: string;
  start?: string;
  end?: string;
  location?: string;
  venue?: string;
  neighbourhood?: string;
  address?: string;
  online?: boolean;
  price?: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
  summary?: string;
  description?: string;
  status?: string;
  image?: string;
  tickets?: { name: string; price: string; quantity: string }[];
  sold?: number;
  capacity?: number;
  /** The host comes early and introduces the people who came alone (see meetUp): the "Host introduces you" tag and filter. Every event is open to solo guests. */
  soloFriendly?: boolean;
  /** Where the host meets them: "by the bar". */
  meetSpot?: string;
  /** Mood tags; the vibes on Explore are made of them (EXPLORE_VIBES in explore-filters.ts). */
  moods?: string[];
  /** Good to know (optional, shown only when set) */
  entry?: string;
  durationMinutes?: number;
  language?: string;
  /** Who runs it: a name and one line about them. */
  host?: { name: string; line?: string };
  /** What you'll do, in two or three short steps. */
  plan?: string[];
  /** Removed by its organizer */
  deleted?: boolean;
  /** Account that created it ("demo-host" for the demo events) */
  ownerId?: string;
};

const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });
const euro = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const euroCents = new Intl.NumberFormat("en-GB", { style: "currency", currency: "EUR" });
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** "Tonight · 20:00", "Today · 12:00", "Tomorrow · 19:30", otherwise "Sat 29 Nov · 21:00" (en-GB, 24h). */
export function formatEventDate(date: Date, now = new Date()) {
  const days = Math.round((startOfDay(date) - startOfDay(now)) / 86400000);
  const label =
    days === 0
      ? date.getHours() >= 17
        ? "Tonight"
        : "Today"
      : days === 1
        ? "Tomorrow"
        : dayFmt.format(date).replace(",", "");
  return `${label} · ${timeFmt.format(date)}`;
}

/** An event without a duration counts as 2 hours long. Explore keeps a started event for 2 hours. */
export const DEFAULT_DURATION_MIN = 120;
const STARTED_WINDOW_MIN = 120;

/** Where an event is in time: "upcoming", "started" (minutes ago) or "ended" (start + duration has passed). */
export function eventTiming(
  event: EventRecord,
  now = new Date(),
): { state: "upcoming" | "started" | "ended"; minutes: number } {
  const s = event.start ? new Date(event.start).getTime() : NaN;
  if (Number.isNaN(s) || now.getTime() < s) return { state: "upcoming", minutes: 0 };
  const minutes = Math.floor((now.getTime() - s) / 60000);
  return { state: minutes >= (event.durationMinutes || DEFAULT_DURATION_MIN) ? "ended" : "started", minutes };
}

/** Gone from Explore: it has ended, or it started 2 hours ago or more. */
export function isPastForExplore(event: EventRecord, now = new Date()) {
  const t = eventTiming(event, now);
  return t.state === "ended" || (t.state === "started" && t.minutes >= STARTED_WINDOW_MIN);
}

/** The chip on a photo: "In 20 min" (soon, in 5-minute steps) in the last hour, "Started 12 min ago" for two hours after the start, otherwise nothing. */
export function soonChip(event: EventRecord, now = new Date()): { label: string; soon: boolean } | null {
  const { state, minutes } = eventTiming(event, now);
  if (state === "started" && minutes < STARTED_WINDOW_MIN)
    return { label: `Started ${formatDuration(Math.max(1, minutes))} ago`, soon: false };
  if (state !== "upcoming" || !event.start) return null;
  const left = (new Date(event.start).getTime() - now.getTime()) / 60000;
  if (!(left <= 60)) return null;
  return { label: left < 5 ? "Starting now" : `In ${formatDuration(Math.round(left / 5) * 5)}`, soon: true };
}

/**
 * The time pill on every photo: "21:30", "Tomorrow 18:00", "Sat 29 Nov 21:00", "19:00 · In 20 min" in the last
 * hour, "Started 12 min ago" after the start. `lead` and `rest` are left out on small phone cards.
 * `ahead` is false once the event has started: pale coral means it is still coming.
 */
export function timePill(
  event: EventRecord,
  timeOnly = false,
  now = new Date(),
): { lead: string; main: string; rest: string; ahead: boolean } {
  const [day, time] = eventDate(event).split(" · ");
  const chip = soonChip(event, now);
  if (chip?.soon) return { lead: `${time} · `, main: chip.label, rest: "", ahead: true };
  if (chip) return { lead: "", main: "Started", rest: chip.label.slice("Started".length), ahead: false };
  const ahead = eventTiming(event, now).state === "upcoming";
  if (!time || timeOnly) return { lead: "", main: time || day, rest: "", ahead };
  const [, weekday, date] = day.match(/^(\w{3} )(\d.*)$/) || ["", "", day];
  return { lead: weekday, main: `${date} ${time}`, rest: "", ahead };
}

/** Short English category names, shared by the category grid and event cards. */
export const CATEGORY_LABELS: Record<string, string> = {
  music: "Music",
  culture: "Arts",
  sports: "Sports",
  nature: "Outdoors",
  workshops: "Workshops",
  learning: "Learning",
  social: "Social",
  food: "Food & Drink",
};

export function eventDate(event: EventRecord) {
  if (event.start) {
    const date = new Date(event.start);
    if (!Number.isNaN(date.getTime())) return formatEventDate(date);
  }
  return event.date || "Date TBA";
}

/** "Venue · Neighbourhood" — never a distance. */
export function eventLocation(event: EventRecord) {
  if (event.online) return "Online";
  const place = [event.venue || event.location, event.neighbourhood].filter(Boolean).join(" · ");
  return place || event.address || "Location TBA";
}

/** €12 / Free. Accepts numbers or numeric strings; any other legacy text is shown as-is. */
export function formatPrice(value: number) {
  return value === 0 ? "Free" : (Number.isInteger(value) ? euro : euroCents).format(value);
}

/** Ticket price in euros as a number (lowest ticket type), or null when it is unknown. */
export function eventPriceValue(event: EventRecord): number | null {
  if (event.tickets?.length) return Math.min(...event.tickets.map((t) => Number(t.price) || 0));
  if (!event.price) return null;
  const n = Number(event.price);
  return Number.isFinite(n) ? n : null;
}

/** Free events book a spot, paid ones sell tickets: one rule for every booking button. */
export const isFree = (event: EventRecord) => eventPriceValue(event) === 0;

/** The host's promise on "Host introduces you" events: there this many minutes early, and only when the group is small enough to introduce. */
export const MEET_EARLY_MIN = 15;
export const MEET_MAX_PEOPLE = 30;

/** When and where the host meets the people who come alone, or null. */
export function meetUp(event: EventRecord): { at: Date; time: string; spot: string } | null {
  const start = event.start ? new Date(event.start) : null;
  if (!event.soloFriendly || !start || Number.isNaN(start.getTime())) return null;
  const at = new Date(start.getTime() - MEET_EARLY_MIN * 60000);
  const said = (event.meetSpot || "").trim().replace(/\.$/, "");
  const spot = said ? said.charAt(0).toLowerCase() + said.slice(1) : "at the entrance";
  return {
    at,
    time: at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    spot: /^(at|by|in|on|next to|under|near|outside|inside|behind|in front of|opposite) /.test(spot)
      ? spot
      : `at ${spot}`,
  };
}

/** Every booking made in this browser (components/booking.tsx). */
export const TICKETS_KEY = "eventloop-demo-tickets";

/** Tickets booked in this browser that weren't cancelled. They come on top of the demo's `sold`, so a cancelled spot is free again. */
function bookedHere(event: EventRecord) {
  try {
    const list = JSON.parse(localStorage.getItem(TICKETS_KEY) || "[]");
    return Array.isArray(list)
      ? list
          .filter((b) => String(b?.eventId) === String(event.id) && !b.cancelled)
          .reduce((n, b) => n + (Number(b.tickets) || 1), 0)
      : 0;
  } catch {
    return 0;
  }
}

/** How many people go, or 0 when nobody is counted. */
export const goingCount = (event: EventRecord) => (event.sold ? event.sold + bookedHere(event) : 0);

/** Spots left, only when the event has a limit. */
export const spotsLeft = (event: EventRecord) =>
  event.capacity ? Math.max(0, event.capacity - (event.sold ?? 0) - bookedHere(event)) : null;

/** Guests hold tickets for it and it hasn't started: it can be deleted (they get a refund), but not go back to a draft. */
export const hasUpcomingTickets = (event: EventRecord) =>
  event.status !== "Draft" && eventTiming(event).state === "upcoming" && bookedHere(event) > 0;

/** Published, not started and not full: the only events that can be booked. A shared or old link gets the same answer as the event page. */
export const canBook = (event: EventRecord) =>
  event.status !== "Draft" && eventTiming(event).state === "upcoming" && spotsLeft(event) !== 0;
export function eventPrice(event: EventRecord) {
  if (event.tickets?.length) {
    const min = Math.min(...event.tickets.map((t) => Number(t.price) || 0));
    return min === 0 ? "Free" : `From ${formatPrice(min)}`;
  }
  if (!event.price) return "Price TBA";
  const n = Number(event.price);
  return Number.isFinite(n) ? formatPrice(n) : event.price;
}

export function getEvents() {
  if (typeof window === "undefined") return demoEvents;
  // Demo events belong to the demo host and are always published: ignore older local copies of them.
  const demoIds = new Set(demoEvents.map((d) => String(d.id)));
  const saved = readSavedEvents().filter((e) => !demoIds.has(String(e.id)));
  return [...saved, ...demoEvents.filter((d) => !saved.some((e) => e.title === d.title))].filter(
    (e) => !e.deleted,
  );
}

/** Events the organizer created or edited (localStorage). */
function readSavedEvents(): EventRecord[] {
  try {
    const data = JSON.parse(localStorage.getItem("eventloop-events") || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

/** Adds or replaces an event (by id) in localStorage. Works for demo events too: the saved copy wins.
 *  Returns false when the browser refuses the write (storage full, private mode). */
export function saveEvent(event: EventRecord): boolean {
  const rest = readSavedEvents().filter((e) => String(e.id) !== String(event.id));
  try {
    localStorage.setItem("eventloop-events", JSON.stringify([event, ...rest]));
    return true;
  } catch {
    return false;
  }
}

/** Like findEvent, but also finds one its host deleted: a ticket for it still has to say what happened. */
export function findTicketEvent(id: string | number) {
  return findEvent(id) ?? readSavedEvents().find((e) => String(e.id) === String(id));
}

/** The event with this id, or undefined (no fallback). */
export function findEvent(id: string | number) {
  return getEvents().find((e) => String(e.id) === String(id));
}

/** 90 -> "1 h 30 min", 120 -> "2 h", 45 -> "45 min" */
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60),
    m = minutes % 60;
  return [h && h + " h", m && m + " min"].filter(Boolean).join(" ");
}

/** What each demo photo shows, for its alt text. A photo that isn't listed stays decorative (alt=""). */
const PHOTO_ALT: Record<string, string> = {
  "/photos/events/ballet-evening.jpg":
    "A ballet dancer spinning on a dark stage, her skirt blurred with motion",
  "/photos/events/basketball.jpg": "Players running across an outdoor basketball court, seen through a fence",
  "/photos/events/board-game-table.jpg": "A board game with dice and wooden pieces on a table",
  "/photos/events/christmas-market.jpg": "Christmas market stalls with fairy lights next to a lit-up tree",
  "/photos/events/comedy.jpg": "A red neon sign reading LAUGH on a brick wall",
  "/photos/events/gallery-opening.jpg": "Visitors looking at paintings in a bright gallery",
  "/photos/events/indie.jpg": "A guitarist and a drummer on a dark stage in blue and red light",
  "/photos/events/jazz.jpg": "People at a dimly lit bar under a wall of colourful paintings",
  "/photos/events/language-swap.jpg": "Two women chatting across a café table outdoors",
  "/photos/events/literary-circle.jpg":
    "People sitting close together in a room full of pictures, listening to a speaker",
  "/photos/events/open-studio.jpg": "An artist painting at an easel in a busy studio",
  "/photos/events/pitch-mic.jpg": "A microphone in front of a lit room full of people",
  "/photos/events/pottery.jpg": "Hands shaping a clay pot on a potter's wheel",
  "/photos/events/retiro-walk.jpg": "People with bikes on a waterfront path at sunset",
  "/photos/events/rooftop-cinema.jpg": "Rows of deck chairs facing a big outdoor screen at dusk",
  "/photos/events/rooftop-lights.jpg": "A crowd on a terrace in the evening under string lights",
  "/photos/events/run-dusk.jpg": "Three people running together at dusk",
  "/photos/events/salsa-social.jpg": "Couples dancing salsa in a warmly lit room",
  "/photos/events/vermut.jpg": "A glass of vermouth with an orange slice and a small snack on a café table",
  "/photos/events/vinyl-disco-night.jpg": "A crowd dancing under pink and blue lights in a dark club",
  "/photos/events/tapas-table.jpg": "Friends talking around a long table with drinks and small plates",
  "/photos/events/wine-tapas-latina.jpg": "Tapas and glasses of red wine on a wooden table",
};

export function eventImageAlt(event: EventRecord) {
  return PHOTO_ALT[eventImage(event)] || "";
}

export function eventImage(event: EventRecord) {
  return event.image || "/photos/events/jazz.jpg";
}

export function getSavedIds() {
  try {
    const a = JSON.parse(localStorage.getItem("eventloop-saved") || "[]");
    return Array.isArray(a) ? a.map(String) : [];
  } catch {
    return [];
  }
}

export function toggleSaved(id: string | number) {
  const ids = getSavedIds();
  const next = ids.includes(String(id)) ? ids.filter((x) => x !== String(id)) : [...ids, String(id)];
  try {
    localStorage.setItem("eventloop-saved", JSON.stringify(next));
  } catch {
    return ids;
  }
  window.dispatchEvent(new Event("eventloop-saved-changed"));
  return next;
}
