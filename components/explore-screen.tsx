"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import SiteNav from "./site-nav";
import SiteFooter from "./site-footer";
import EventCard from "./event-card";
import PlusOne from "./plus-one";
import PlusOneInfo from "./plus-one-info";
import { ReminderStrip } from "./reminders";
import DatePicker from "./date-picker";
import FilterPanel from "./filter-panel";
import { CATEGORIES } from "./vibes";
import { toggleSave } from "./auth";
import {
  getEvents,
  getSavedIds,
  isPastForExplore,
  meetUp,
  type EventRecord,
} from "./event-data";
import {
  EXPLORE_VIBES,
  NO_FILTERS,
  dayKey,
  dayLabel,
  eventDays,
  filterEvents,
  isDay,
  onOtherDays,
  panelCount,
  readFilters,
  whereOptions,
  writeFilters,
  type ExploreFilters,
  type When,
} from "./explore-filters";

const WHEN: { id: When; label: string; title: string; phrase: string }[] = [
  { id: "tonight", label: "Tonight", title: "Tonight", phrase: "tonight" },
  { id: "tomorrow", label: "Tomorrow", title: "Tomorrow", phrase: "tomorrow" },
  { id: "weekend", label: "Weekend", title: "This weekend", phrase: "this weekend" },
];
/** What "Clear all" in the panel takes off: all it shows, the picked vibe too. */
const PANEL_OFF = {
  vibe: "",
  what: [],
  where: [],
  solo: false,
  price: "",
  language: "",
} satisfies Partial<ExploreFilters>;
/** Events in "No plus-one needed", where the host meets the people who come alone. */
const MAX_MEET = 4;
const names = (list: string[]) =>
  list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} or ${list.at(-1)}`;

/**
 * Explore. The search is in the navbar. One row holds the days with "Pick a date", six vibes and
 * Filters. Then the evenings where the host introduces the people who come alone, and the other
 * events, soonest first. Everything else lives in the Filters panel.
 */
export default function ExploreScreen() {
  const [all, setEvents] = useState<EventRecord[]>([]);
  /** False until localStorage and the URL are read, so the server render shows no results and no empty state. */
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [filters, setFilters] = useState<ExploreFilters>({ when: "tonight", ...NO_FILTERS });
  const [panelOpen, setPanelOpen] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  /** Footer "Host an event": sign up as a host, the host profile, or the workspace. */

  useEffect(() => {
    const today = new Date();
    const list = getEvents().filter(
      (e) => e.status !== "Draft" && !isPastForExplore(e, today),
    );
    const { when: asked, ...rest } = readFilters(window.location.search);
    // An old link to a day that has passed opens like a link without a day.
    const when = asked && isDay(asked) && asked < dayKey(today) ? undefined : asked;
    // Without a day in the link: the first one with something on, never an empty first view.
    const first = (["tonight", "tomorrow", "weekend"] as const).find(
      (w) => filterEvents(list, { when: w, ...NO_FILTERS }, today).length,
    );
    setEvents(list);
    setNow(today);
    setFilters({ ...NO_FILTERS, ...rest, when: when || first || "all" });
    setSaved(getSavedIds());
    setLoaded(true);
  }, []);
  // An open page keeps up with the evening: "In 20 min" counts down and what is over leaves.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  // The filters live in the address, so Back from an event returns to the same list.
  useEffect(() => {
    if (loaded)
      window.history.replaceState(window.history.state, "", window.location.pathname + writeFilters(filters));
  }, [loaded, filters]);

  const change = useCallback(
    (next: Partial<ExploreFilters>) => setFilters((f) => ({ ...f, ...next })),
    [],
  );
  const closePanel = useCallback(() => setPanelOpen(false), []);
  const clock = useMemo(() => now || new Date(0), [now]);
  const events = useMemo(() => all.filter((e) => !isPastForExplore(e, clock)), [all, clock]);
  const results = useMemo(() => filterEvents(events, filters, clock), [events, filters, clock]);
  /** Only while searching: what fits on the days that aren't picked, in a list of its own. */
  const others = useMemo(() => onOtherDays(events, filters, clock), [events, filters, clock]);
  const places = useMemo(() => whereOptions(events, filters, clock), [events, filters, clock]);
  const resultsWith = (next: Partial<ExploreFilters>) =>
    filterEvents(events, { ...filters, ...next }, clock).length;

  // Before 17:00 the first tab covers the whole day, so it reads "Today".
  const early = now ? now.getHours() < 17 : false;
  const tabs = WHEN.map((w) =>
    w.id === "tonight" && early ? { ...w, label: "Today", title: "Today", phrase: "today" } : w,
  );
  const day = isDay(filters.when) ? filters.when : "";
  const { title, phrase } = day
    ? { title: dayLabel(day), phrase: `on ${dayLabel(day)}` }
    : tabs.find((w) => w.id === filters.when) || { title: "Coming up", phrase: "coming up" };
  const days = useMemo(() => eventDays(events, clock), [events, clock]);
  /** Today and tomorrow have a name of their own, so the calendar picks those. */
  const pickDay = (key: string) => {
    if (key === "all") return change({ when: "all" });
    const tomorrow = new Date(clock.getFullYear(), clock.getMonth(), clock.getDate() + 1);
    if (key === dayKey(clock)) change({ when: "tonight" });
    else if (key === dayKey(tomorrow)) change({ when: "tomorrow" });
    else if (isDay(key)) change({ when: key });
  };
  const vibe = EXPLORE_VIBES.find((v) => v.id === filters.vibe);
  const inPanel = panelCount(filters);
  const oneDay = filters.when === "tonight" || filters.when === "tomorrow" || Boolean(day);
  const query = filters.query.trim();
  const active = [
    query && `“${query}”`,
    vibe?.label,
    ...CATEGORIES.filter((c) => filters.what.includes(c.id)).map((c) => c.label),
    ...filters.where,
    filters.solo && "Host introduces you",
    filters.price && (filters.price === "free" ? "Free" : "Up to €10"),
    filters.language && (filters.language === "english" ? "In English" : "In Spanish"),
  ].filter(Boolean);
  /** On top until something is filtered; then every match is in one list. An event is never in both. */
  const alone = active.length
    ? []
    : results.filter((e) => (meetUp(e)?.at ?? 0) > clock).slice(0, MAX_MEET);
  const rest = results.filter((e) => !alone.includes(e));
  /** What "See all" opens: every such event on any date */
  const aloneTotal = filterEvents(events, { ...NO_FILTERS, when: "all", solo: true }, clock).length;
  /** Only those events and nothing else filtered: the page opens with what "No plus-one needed" is. */
  const onlyMeet = filters.solo && active.length === 1;
  const clearAll = () => change(NO_FILTERS);

  /** The empty state names one thing to drop that brings events back; then it tries another day. */
  const wayOut = () => {
    const what = CATEGORIES.filter((c) => filters.what.includes(c.id)).map((c) => c.label.toLowerCase());
    // With more than one filter on, "No sports tonight" could be untrue: there are none that also fit the rest.
    const on = [filters.where.length, filters.language, filters.price, filters.solo, what.length, vibe, query];
    const like = on.filter(Boolean).length > 1 ? " like that" : "";
    const drops: { on: boolean; title: string; label: string; next: Partial<ExploreFilters> }[] = [
      { on: !!filters.where.length, title: `Nothing${like} in ${names(filters.where)} ${phrase}.`, label: "Try all Madrid", next: { where: [] } },
      { on: !!filters.language, title: `Nothing${like} in ${filters.language === "english" ? "English" : "Spanish"} ${phrase}.`, label: "Try any language", next: { language: "" } },
      { on: !!filters.price, title: `Nothing${like} at this price ${phrase}.`, label: "Try any price", next: { price: "" } },
      { on: filters.solo, title: `No host introductions${like} ${phrase}.`, label: "Show everything else", next: { solo: false } },
      { on: !!filters.what.length, title: `No ${names(what)}${like} ${phrase}.`, label: "Try any category", next: { what: [] } },
      { on: !!vibe, title: `Nothing${like} for “${vibe?.label}” ${phrase}.`, label: "Try any vibe", next: { vibe: "" } },
      { on: !!query, title: `Nothing${like} for “${query}” ${phrase}.`, label: "Clear search", next: { query: "" } },
    ];
    const days = [
      { when: "tomorrow" as const, label: "See tomorrow" },
      { when: "weekend" as const, label: "See the weekend" },
      { when: "all" as const, label: "See everything coming up" },
    ].filter((d) => d.when !== filters.when);
    const otherDay = days.find((d) => resultsWith({ when: d.when }));
    const drop = drops.find((d) => d.on && resultsWith(d.next));
    if (drop) return { title: drop.title, label: drop.label, go: () => change(drop.next) };
    if (otherDay)
      return {
        title: active.length ? `Nothing like that ${phrase}.` : `Quiet ${filters.when === "weekend" ? "weekend" : day ? "day" : "night"}.`,
        label: otherDay.label,
        go: () => change({ when: otherDay.when }),
      };
    return active.length
      ? { title: "Nothing matches all of that.", label: "Clear all", go: clearAll }
      : { title: "Nothing on right now. New events drop every week." };
  };
  const card = (e: EventRecord, timeOnly: boolean) => (
    <EventCard
      key={e.id}
      event={e}
      timeOnly={timeOnly}
      saved={saved.includes(String(e.id))}
      onSave={(id) => setSaved(toggleSave(id))}
    />
  );
  /** In the navbar: a pill on wide screens, a round button that opens over the navbar on phones. */
  const search = (
    <form
      className={"ex-search" + (query ? " ex-search--on" : "")}
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur();
      }}
    >
      <label>
        <Search aria-hidden="true" />
        <input
          type="search"
          aria-label="Search events"
          autoComplete="off"
          enterKeyHint="search"
          placeholder="What are you up for?"
          value={filters.query}
          onChange={(e) => change({ query: e.target.value })}
        />
      </label>
    </form>
  );
  const empty = loaded && !results.length && !others.length ? wayOut() : null;

  return (
    <main className="eventloop-shell">
      <div className="el-hero-band">
        <SiteNav showSearch={false} search={search} />
      </div>
      <div className="eventloop-content explore-content ex">
        <ReminderStrip />
        <h1 className="sr-only">{title} in Madrid</h1>
        {/* One row: when, vibes, Filters. Phones: when on its own line, the rest scrolls sideways. */}
        <div className="ex-bar">
          <div className="ex-when" role="group" aria-label="When">
            {tabs.map((w) => (
              <button
                key={w.id}
                type="button"
                className="ex-when__day"
                aria-pressed={filters.when === w.id}
                onClick={() => change({ when: w.id })}
              >
                {w.label}
              </button>
            ))}
            <DatePicker value={day || (filters.when === "all" ? "all" : "")} days={days} onPick={pickDay} />
          </div>
          <div className="ex-controls">
            <div className="ex-vibes" role="group" aria-label="Pick a vibe">
              <span className="ex-vibes__label" aria-hidden="true">
                Pick a vibe
              </span>
              {EXPLORE_VIBES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className="ex-chip"
                  aria-pressed={filters.vibe === v.id}
                  onClick={() => change({ vibe: filters.vibe === v.id ? "" : v.id })}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ex-filters"
              aria-haspopup="dialog"
              onClick={() => setPanelOpen(true)}
            >
              <SlidersHorizontal aria-hidden="true" />
              Filters{inPanel > 0 && ` · ${inPanel}`}
            </button>
          </div>
        </div>

        {alone.length > 0 && (
          <PlusOne key={alone.map((e) => e.id).join()} events={alone} total={aloneTotal} timeOnly={oneDay} />
        )}

        {loaded && onlyMeet && <PlusOneInfo />}

        {loaded && (
          <section aria-labelledby="results-title">
            {(rest.length > 0 || others.length > 0) && (
              <div className="ex-summary">
                <h2 id="results-title" aria-live="polite">
                  {alone.length > 0
                    ? `Also ${phrase} in Madrid`
                    : rest.length > 0
                      ? `${rest.length} ${rest.length === 1 ? "event" : "events"} ${phrase}`
                      : `Nothing ${phrase}`}
                  {active.length > 0 && !onlyMeet && <span> · {active.join(" · ")}</span>}
                </h2>
                {active.length > 0 ? (
                  <button type="button" className="ex-text-button" onClick={clearAll}>
                    Clear all
                  </button>
                ) : (
                  <p>{alone.length > 0 ? `${rest.length} ${rest.length === 1 ? "event" : "events"}` : "Soonest first"}</p>
                )}
              </div>
            )}
            {empty && (
              <div className="el-empty" role="status">
                <h2 id="results-title">{empty.title}</h2>
                {empty.go && (
                  <button type="button" className="el-empty__cta" onClick={empty.go}>
                    {empty.label}
                  </button>
                )}
              </div>
            )}
            <div className="el-grid">
              {rest.map((e) => card(e, oneDay))}
            </div>
          </section>
        )}
        {others.length > 0 && (
          <section className="ex-others" aria-labelledby="others-title">
            <div className="ex-summary">
              <h2 id="others-title">On other days</h2>
              <p>
                {others.length} {others.length === 1 ? "event" : "events"}
              </p>
            </div>
            <div className="el-grid">{others.map((e) => card(e, false))}</div>
          </section>
        )}
      </div>
      <FilterPanel
        open={panelOpen}
        onClose={closePanel}
        filters={filters}
        onChange={change}
        onClear={() => change(PANEL_OFF)}
        places={places}
        count={results.length + others.length}
        wayOut={empty}
      />
      <SiteFooter />
    </main>
  );
}
