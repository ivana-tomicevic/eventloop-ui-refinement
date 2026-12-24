import { eventPriceValue, eventTiming, type EventRecord } from "./event-data";
import { CATEGORIES, NEIGHBOURHOODS } from "./vibes";

/** Everything that narrows Explore. Pure functions, so the count in the Filters panel and the list always agree. */
/** A named time, or one picked day as YYYY-MM-DD. */
export type When = "tonight" | "tomorrow" | "weekend" | "all" | `${number}-${number}-${number}`;
export type Price = "" | "free" | "low";
export type Language = "" | "english" | "spanish";
export type ExploreFilters = {
  when: When;
  query: string;
  /** One of EXPLORE_VIBES, "" = any. */
  vibe: string;
  /** Category ids; several at once widen the list. */
  what: string[];
  /** Neighbourhoods; several at once widen the list. */
  where: string[];
  solo: boolean;
  price: Price;
  language: Language;
};
export const NO_FILTERS: Omit<ExploreFilters, "when"> = {
  query: "",
  vibe: "",
  what: [],
  where: [],
  solo: false,
  price: "",
  language: "",
};

const LOW_PRICE = 10;
export const PRICES: { id: Price; label: string }[] = [
  { id: "", label: "Any" },
  { id: "free", label: "Free" },
  { id: "low", label: `Up to €${LOW_PRICE}` },
];
export const LANGUAGES: { id: Language; label: string }[] = [
  { id: "", label: "Any" },
  { id: "english", label: "English" },
  { id: "spanish", label: "Spanish" },
];

/** Hosts don't pick a vibe in the form, so without mood tags the category gives the event one. */
const CATEGORY_VIBE: Record<string, string> = {
  music: "loud",
  culture: "solo",
  sports: "sweat",
  nature: "fresh-air",
  workshops: "solo",
  learning: "solo",
  social: "easy-to-talk",
  food: "date-night",
};
const hasMood = (e: EventRecord, id: string) =>
  e.moods ? e.moods.includes(id) : CATEGORY_VIBE[e.category || ""] === id;
/** The vibes on Explore, picked with one tap. Every demo event has at least one.
    They read the mood tags of the events ("solo" is the old id for calm). */
export const EXPLORE_VIBES: {
  id: string;
  label: string;
  match: (e: EventRecord) => boolean;
}[] = [
  {
    id: "meet-people",
    label: "Meet people",
    match: (e) => Boolean(e.soloFriendly) || hasMood(e, "easy-to-talk"),
  },
  { id: "date-night", label: "Date night", match: (e) => hasMood(e, "date-night") },
  { id: "loud", label: "Loud & late", match: (e) => hasMood(e, "loud") },
  // Runs and basketball are easy to join alone, but they are not chill.
  { id: "chill", label: "Chill", match: (e) => hasMood(e, "solo") && !hasMood(e, "get-moving") },
  { id: "fresh-air", label: "Fresh air", match: (e) => hasMood(e, "fresh-air") },
  { id: "get-moving", label: "Get moving", match: (e) => hasMood(e, "sweat") },
];

/* ---------- Time ---------- */
const dayStart = (d: Date, offset = 0, hour = 0) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, hour);
/** Local day as YYYY-MM-DD, and back. */
export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` as `${number}-${number}-${number}`;
export function keyToDate(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export const isDay = (when: string): when is `${number}-${number}-${number}` =>
  /^\d{4}-\d{2}-\d{2}$/.test(when) && dayKey(keyToDate(when)) === when;
/** "Thu 24 Dec" */
export const dayLabel = (key: string) =>
  keyToDate(key)
    .toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
    .replace(",", "");
/** Days that have events, from today on -> how many. */
export function eventDays(events: EventRecord[], now: Date) {
  const days = new Map<string, number>();
  for (const e of events) {
    const start = e.start ? new Date(e.start) : null;
    if (!start || Number.isNaN(start.getTime()) || start < dayStart(now)) continue;
    days.set(dayKey(start), (days.get(dayKey(start)) || 0) + 1);
  }
  return days;
}
/** Half-open local-time range [from, to), or null for "all". Before 17:00 "tonight" covers the whole day. */
export function whenRange(when: When, now: Date): [Date, Date] | null {
  if (when === "tonight")
    return [dayStart(now, 0, now.getHours() < 17 ? 0 : 17), dayStart(now, 1)];
  if (when === "tomorrow") return [dayStart(now, 1), dayStart(now, 2)];
  if (when === "weekend") {
    // Nearest Saturday and Sunday; on a Sunday that is the current weekend.
    const day = now.getDay();
    const saturday = dayStart(now, day === 0 ? -1 : 6 - day);
    return [saturday, dayStart(saturday, 2)];
  }
  if (isDay(when)) return [keyToDate(when), dayStart(keyToDate(when), 1)];
  return null;
}
function matchesWhen(e: EventRecord, when: When, now: Date) {
  const range = whenRange(when, now);
  if (!range) return true;
  const start = e.start ? new Date(e.start) : null;
  if (!start || Number.isNaN(start.getTime())) return false;
  return start >= range[0] && start < range[1];
}

/* ---------- Search ---------- */
/** Words that say nothing about the event, so "what to do in Madrid tonight" doesn't come back empty. */
const FILLER = new Set(
  "and the for with near some any event events activity activities what things thing something madrid tonight today getting going good new nice find want to do in at on is it my me we go of or be so up no de la el en".split(" "),
);
/** Everyday words -> what they mean here. "Eating" has to find food, "sport" has to find a run club. */
const MEANS: { words: string[]; match: (e: EventRecord) => boolean }[] = [
  {
    words: ["eat", "eating", "food", "dinner", "drink", "drinks", "bar", "wine"],
    match: (e) => e.category === "food",
  },
  { words: ["sport", "sports", "fitness", "gym"], match: (e) => e.category === "sports" },
  {
    words: ["social", "people", "meet", "meeting", "friends"],
    match: EXPLORE_VIBES[0].match,
  },
  { words: ["concert", "concerts", "gig", "gigs", "music"], match: (e) => e.category === "music" },
  { words: ["club", "party", "dance", "dancing"], match: (e) => hasMood(e, "dance") },
  { words: ["art", "arts", "culture", "museum"], match: (e) => e.category === "culture" },
  { words: ["chill", "relax", "relaxed", "relaxing", "calm"], match: EXPLORE_VIBES[3].match },
  { words: ["movie", "movies", "film", "films"], match: (e) => e.subcategory === "Cinema" },
  { words: ["date", "romantic"], match: (e) => hasMood(e, "date-night") },
  { words: ["outside", "outdoor", "outdoors"], match: (e) => hasMood(e, "fresh-air") },
  { words: ["walk", "walking", "hike", "hiking"], match: (e) => e.category === "nature" },
  { words: ["espanol", "castellano"], match: (e) => /spanish/i.test(e.language || "") },
  { words: ["free"], match: (e) => eventPriceValue(e) === 0 },
];
/** Lower case and without accents: "malasana" finds Malasaña. */
const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
/** The words of a query (already `plain`) that say something about an event. */
const meaningful = (text: string) =>
  text.split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 1 && !FILLER.has(word));
/** Every meaningful word of the query has to fit the event ("chill jazz" = chill AND jazz). */
export function matchesQuery(e: EventRecord, query: string) {
  // The name of a vibe means that vibe, not its separate words.
  let asked = plain(query);
  for (const v of EXPLORE_VIBES) {
    const name = plain(v.label);
    if (!asked.includes(name)) continue;
    if (!v.match(e)) return false;
    asked = asked.replaceAll(name, " ");
  }
  const text = plain([
    e.title,
    e.category,
    e.subcategory,
    e.summary,
    e.description,
    e.location,
    e.venue,
    e.neighbourhood,
    e.language,
    ...(e.tags || []),
  ]
    .filter(Boolean)
    .join(" "));
  return meaningful(asked).every(
    (word) =>
      text.includes(word) ||
      MEANS.some((m) => m.words.includes(word) && m.match(e)),
  );
}

/* ---------- All together ---------- */
const speaks = (e: EventRecord, language: Language) => {
  // Subtitles don't make it an event in that language.
  const spoken = (e.language || "").toLowerCase().replace(/ with .*subtitles/, "");
  return spoken.includes(language);
};
/** Published events that fit, soonest first; events that already started go last. */
export function filterEvents(events: EventRecord[], f: ExploreFilters, now: Date) {
  const vibe = EXPLORE_VIBES.find((v) => v.id === f.vibe);
  const startOf = (e: EventRecord) =>
    e.start ? new Date(e.start).getTime() : Number.POSITIVE_INFINITY;
  const started = (e: EventRecord) => Number(eventTiming(e, now).state !== "upcoming");
  return events
    .filter((e) => {
      const price = eventPriceValue(e);
      return (
        matchesWhen(e, f.when, now) &&
        (!vibe || vibe.match(e)) &&
        (!f.what.length || f.what.includes(e.category || "")) &&
        (!f.where.length || f.where.includes(e.neighbourhood || "")) &&
        (!f.solo || Boolean(e.soloFriendly)) &&
        (!f.price ||
          (price !== null && (f.price === "free" ? price === 0 : price <= LOW_PRICE))) &&
        (!f.language || speaks(e, f.language)) &&
        matchesQuery(e, f.query)
      );
    })
    .sort((a, b) => started(a) - started(b) || startOf(a) - startOf(b));
}
/** A search also looks past the picked day: the same filters, on every other day. Empty without a real
    search word ("a", "tonight"), so the day someone picked stays the day they see. */
export function onOtherDays(events: EventRecord[], f: ExploreFilters, now: Date) {
  const range = whenRange(f.when, now);
  if (!range || !meaningful(plain(f.query)).length) return [];
  // From midnight: something from this afternoon is not "another day" when "Tonight" is picked.
  const from = dayStart(range[0]);
  return filterEvents(events, { ...f, when: "all" }, now).filter((e) => {
    const start = e.start ? new Date(e.start) : null;
    return !!start && !Number.isNaN(start.getTime()) && (start < from || start >= range[1]);
  });
}
/** How many choices are on in the panel (time, vibe and search have their own place on the screen). */
export const panelCount = (f: ExploreFilters) =>
  f.what.length + f.where.length + Number(f.solo) + Number(!!f.price) + Number(!!f.language);

/** Neighbourhoods that have events with the other filters on, with how many. Picked ones always stay. */
export function whereOptions(events: EventRecord[], f: ExploreFilters, now: Date) {
  const list = filterEvents(events, { ...f, where: [] }, now);
  const extra = events.map((e) => e.neighbourhood || "").filter((n) => n && !NEIGHBOURHOODS.includes(n));
  return [...NEIGHBOURHOODS, ...new Set(extra)]
    .map((name) => ({ name, count: list.filter((e) => e.neighbourhood === name).length }))
    .filter((o) => o.count > 0 || f.where.includes(o.name));
}

/* ---------- URL: filters survive opening an event and coming back ---------- */
export function readFilters(search: string): Partial<ExploreFilters> {
  const p = new URLSearchParams(search);
  const list = (key: string) => (p.get(key) || "").split(",").filter(Boolean);
  const pick = <T extends string>(value: string | null, allowed: readonly T[]) =>
    allowed.find((a) => a === value);
  const when = p.get("when") || "";
  return {
    when: isDay(when) ? when : pick(when, ["tonight", "tomorrow", "weekend", "all"] as const),
    query: p.get("q") || "",
    vibe: pick(p.get("vibe"), EXPLORE_VIBES.map((v) => v.id)) || "",
    what: list("what").filter((id) => CATEGORIES.some((c) => c.id === id)),
    where: list("where"),
    solo: p.get("solo") === "1",
    price: pick(p.get("price"), ["free", "low"] as const) || "",
    language: pick(p.get("language"), ["english", "spanish"] as const) || "",
  };
}
export function writeFilters(f: ExploreFilters) {
  const p = new URLSearchParams();
  if (f.when !== "tonight") p.set("when", f.when);
  if (f.query.trim()) p.set("q", f.query.trim());
  if (f.vibe) p.set("vibe", f.vibe);
  if (f.what.length) p.set("what", f.what.join(","));
  if (f.where.length) p.set("where", f.where.join(","));
  if (f.solo) p.set("solo", "1");
  if (f.price) p.set("price", f.price);
  if (f.language) p.set("language", f.language);
  const query = p.toString();
  return query ? `?${query}` : "";
}
