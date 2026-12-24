import { currentUserId } from "./auth";
import { MEET_MAX_PEOPLE, type EventRecord } from "./event-data";

/** What "Create an event" asks, what it needs before an event can go live, and how it becomes an event. */

export type Form = {
  title: string;
  category: string;
  language: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm, 24h
  venue: string;
  neighbourhood: string;
  price: string; // euros, "0" = Free
  description: string;
  image: string; // data URL or /path
  soloFriendly: boolean;
  meetSpot: string; // where the host meets the people who come alone
  capacity: string; // how many people fit; asked only with soloFriendly
};
export type Field = keyof Form;
export type Errors = Partial<Record<Field, string>>;

export const EMPTY_FORM: Form = {
  title: "",
  category: "",
  language: "",
  date: "",
  time: "",
  venue: "",
  neighbourhood: "",
  price: "",
  description: "",
  image: "",
  soloFriendly: false,
  meetSpot: "",
  capacity: "",
};

const pad = (n: number) => String(n).padStart(2, "0");
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
export const priceNumber = (v: string) => Number(v.trim().replace(",", "."));

export function validate(f: Form, publishing: boolean): Errors {
  const e: Errors = {};
  if (!f.title.trim()) e.title = "Give it a name.";
  if (!publishing) return e;
  if (!f.category) e.category = "Pick a category.";
  if (!f.language) e.language = "Pick the language people will hear.";
  if (!f.date) e.date = "Pick a date.";
  else if (f.date < today()) e.date = "Pick today or a later date.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time))
    e.time = "Use 24h time, like 20:30.";
  else if (!e.date && new Date(`${f.date}T${f.time}`) <= new Date())
    e.time = "That time has passed. Pick a later one.";
  if (!f.venue.trim()) e.venue = "Where is it happening?";
  if (!f.neighbourhood) e.neighbourhood = "Pick a neighbourhood.";
  if (!/^\d+([.,]\d{1,2})?$/.test(f.price.trim()))
    e.price = "Enter a price in euros. 0 means Free.";
  if (f.description.trim().length < 20)
    e.description = "Tell people what to expect (20+ characters).";
  if (!f.image) e.image = "Add a cover photo.";
  if (f.soloFriendly) {
    const people = Number(f.capacity);
    if (!Number.isInteger(people) || people < 2) e.capacity = "How many people fit?";
    else if (people > MEET_MAX_PEOPLE)
      e.capacity = `Introductions work for up to ${MEET_MAX_PEOPLE} people. Switch this off for a bigger event.`;
    if (!f.meetSpot.trim()) e.meetSpot = "Where do you meet them?";
  }
  return e;
}

/** Turns the form into the same record Explore, details and checkout read. */
export function toEvent(
  f: Form,
  id: string,
  status: "Published" | "Draft",
  base?: EventRecord,
): EventRecord {
  const price = f.price.trim() ? String(priceNumber(f.price)) : base?.price;
  return {
    ...base,
    id,
    title: f.title.trim() || "Untitled event",
    category: f.category || base?.category,
    language: f.language || base?.language,
    start: f.date && f.time ? `${f.date}T${f.time}` : base?.start,
    venue: f.venue.trim() || undefined,
    neighbourhood: f.neighbourhood || undefined,
    price: price && Number.isFinite(Number(price)) ? price : undefined,
    summary: f.description.trim().split(/(?<=[.!?])\s/)[0] || undefined,
    description: f.description.trim() || undefined,
    image: f.image || undefined,
    soloFriendly: f.soloFriendly || undefined,
    meetSpot: (f.soloFriendly && f.meetSpot.trim()) || undefined,
    capacity: f.soloFriendly ? Number(f.capacity) || undefined : base?.capacity,
    status,
    ownerId: base?.ownerId || currentUserId(),
    deleted: false,
  };
}

/** An event back in the form, for "Edit". */
export function toForm(event: EventRecord): Form {
  const [date = "", time = ""] = (event.start || "").split("T");
  return {
    title: event.title || "",
    category: event.category || "",
    language: event.language || "",
    date,
    time: time.slice(0, 5),
    venue: event.venue || event.location || "",
    neighbourhood: event.neighbourhood || "",
    price: event.price ?? "",
    description: event.description || event.summary || "",
    image: event.image || "",
    soloFriendly: Boolean(event.soloFriendly),
    meetSpot: event.meetSpot || "",
    capacity: event.capacity ? String(event.capacity) : "",
  };
}

/** A draft can be saved half empty, so it is checked again before it goes live. */
export const readyToPublish = (event: EventRecord) =>
  Object.keys(validate(toForm(event), true)).length === 0;
