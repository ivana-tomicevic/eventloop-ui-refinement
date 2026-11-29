"use client";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import {
  Calendar,
  Check,
  ChevronDown,
  MapPin,
  Smile,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import SiteNav from "./site-nav";
import { CATEGORIES, NEIGHBOURHOODS } from "./vibes";
import {
  VIBES,
  findVibe,
  hasVibe,
  readSessionVibe,
  saveSessionVibe,
} from "./moods";
import { authUrl, isSignedIn, toggleSave, startHosting } from "./auth";
import { readHostProfile } from "./host";
import MadridIllustration from "./madrid-illustration";
import EventTimeline from "./event-timeline";
import ViewToggle, { type ExploreView } from "./view-toggle";
import { useDismiss } from "./use-dismiss";
import EventCard from "./event-card";
import FeaturedCard from "./featured-card";
import ExploreRows from "./explore-rows";
import {
  eventTiming,
  getEvents,
  getSavedIds,
  isPastForExplore,
  isStartingSoon,
  type EventRecord,
} from "./event-data";
const VIEW_KEY = "eventloop-view";
/** The Area segment's value when no neighbourhood is picked. */
const ALL_MADRID = "All Madrid";
/** Words the text search skips, so "jazz and wine" doesn't need the word "and" on the event. */
const FILLER_WORDS = new Set(["and", "the", "for", "with", "near", "some", "any", "event", "events"]);
type SegmentOption = {
  value: string;
  label: string;
  /** Small second line in the list, e.g. the date under "Tomorrow". */
  meta?: string;
  icon?: LucideIcon;
};
/**
 * One segment of the Explore search bar (When, Area, Vibe): a button that shows the current value
 * and opens a small listbox. Arrows / Home / End move, Enter or Space picks, Escape or a click
 * outside closes (focus back on the segment), Tab closes and stays on the segment.
 * Styles: app/explore-header.css (.el-search-card__seg).
 */
function SearchSegment({
  id,
  icon: Icon,
  label,
  value,
  options,
  selected,
  onPick,
}: {
  id: string;
  /** Leading icon (decorative). */
  icon: LucideIcon;
  label: string;
  value: string;
  options: SegmentOption[];
  selected: string;
  onPick: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close, button);
  const listId = `search-${id}-list`;

  // Opening puts focus on the picked option (or the first one).
  useEffect(() => {
    if (!open) return;
    (
      list.current?.querySelector<HTMLElement>('[aria-selected="true"]') ||
      list.current?.querySelector<HTMLElement>('[role="option"]')
    )?.focus();
  }, [open]);

  const choose = (next: string) => {
    onPick(next);
    setOpen(false);
    button.current?.focus();
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const items = [
      ...(list.current?.querySelectorAll<HTMLElement>('[role="option"]') || []),
    ];
    const at = items.indexOf(document.activeElement as HTMLElement);
    const go = (i: number) => {
      e.preventDefault();
      items[(i + items.length) % items.length]?.focus();
    };
    if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(items.length - 1);
    else if ((e.key === "Enter" || e.key === " ") && at >= 0) {
      e.preventDefault();
      choose(items[at].dataset.value || "");
    } else if (e.key === "Tab") {
      // A listbox isn't a stop of its own: Tab closes it and leaves focus on the segment.
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
    }
  };

  return (
    <div ref={root} className="el-search-card__seg">
      <button
        ref={button}
        type="button"
        className="el-search-card__seg-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          // Enter / Space open it as a click; the arrow keys open it too.
          if (!open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Icon aria-hidden="true" />
        <span className="el-search-card__seg-text">
          <span className="el-search-card__seg-label">{label}</span>
          <span className="el-search-card__seg-value">{value}</span>
        </span>
        <ChevronDown
          className="el-search-card__seg-chevron"
          aria-hidden="true"
        />
      </button>
      {open && (
        <ul
          ref={list}
          id={listId}
          className="el-area-list el-search-card__list"
          role="listbox"
          aria-label={label}
          onKeyDown={onKeyDown}
        >
          {options.map((o) => (
            <li
              key={o.value || "any"}
              role="option"
              tabIndex={-1}
              aria-selected={o.value === selected}
              data-value={o.value}
              className="el-area-list__option"
              onClick={() => choose(o.value)}
            >
              <span className="el-search-card__option">
                {o.icon && <o.icon aria-hidden="true" />}
                <span>
                  {o.label}
                  {o.meta && <small>{o.meta}</small>}
                </span>
              </span>
              {o.value === selected && <Check aria-hidden="true" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
type EmptyStateProps = {
  title: string;
  text: string;
  action?: { label: string; onClick?: () => void; href?: string };
};
/** Empty state (.empty in the reference) shown instead of the results. */
function EmptyState({ title, text, action }: EmptyStateProps) {
  return (
    <div className="el-empty" role="status">
      <h2>{title}</h2>
      <p>{text}</p>
      {action &&
        (action.href ? (
          <a className="el-empty__cta" href={action.href}>
            {action.label}
          </a>
        ) : (
          <button
            type="button"
            className="el-empty__cta"
            onClick={action.onClick}
          >
            {action.label}
          </button>
        ))}
    </div>
  );
}
type TimeFilter = "tonight" | "tomorrow" | "weekend" | "all";
const timeOptions: {
  id: TimeFilter;
  label: string;
  title: string;
  /** Empty-state heading; the description line is picked in the render. */
  empty: string;
  /** Grid title under "Starting soon", grid title when nothing is featured. */
  more: string;
  on: string;
  /** End of the vibe empty state: "Nothing for Date night tonight." */
  when: string;
}[] = [
  {
    id: "tonight",
    label: "Tonight",
    title: "Tonight in Madrid",
    empty: "Quiet night.",
    more: "More tonight",
    on: "Tonight",
    when: "tonight",
  },
  {
    id: "tomorrow",
    label: "Tomorrow",
    title: "Tomorrow in Madrid",
    empty: "Nothing on tomorrow. Yet.",
    more: "More tomorrow",
    on: "Tomorrow",
    when: "tomorrow",
  },
  {
    id: "weekend",
    label: "Weekend",
    title: "This weekend in Madrid",
    empty: "Quiet weekend so far.",
    more: "More this weekend",
    on: "This weekend",
    when: "this weekend",
  },
  {
    id: "all",
    label: "All",
    title: "All events in Madrid",
    empty: "",
    more: "More events",
    on: "All events",
    when: "right now",
  },
];
const dayStart = (d: Date, offset = 0, hour = 0) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, hour);
/** Half-open local-time range [from, to), or null for "All". */
function timeRange(filter: TimeFilter, now: Date): [Date, Date] | null {
  // Before 17:00 the first tab reads "Today" and covers the whole day; from 17:00 it is "Tonight".
  if (filter === "tonight")
    return [dayStart(now, 0, now.getHours() < 17 ? 0 : 17), dayStart(now, 1)];
  if (filter === "tomorrow") return [dayStart(now, 1), dayStart(now, 2)];
  if (filter === "weekend") {
    // Nearest Saturday and Sunday; on a Sunday that is the current weekend.
    const day = now.getDay();
    const saturday = dayStart(now, day === 0 ? -1 : 6 - day);
    return [saturday, dayStart(saturday, 2)];
  }
  return null;
}
const dayFormat = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
});
const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "short" });
/** The small date line under a When pill: "Thu 26 Nov", "28–29 Nov", "Any day". */
function dateLabel(filter: TimeFilter, now: Date): string {
  const range = timeRange(filter, now);
  if (!range) return "Any day";
  if (filter !== "weekend") return dayFormat.format(range[0]);
  const sat = range[0];
  const sun = dayStart(sat, 1);
  return sat.getMonth() === sun.getMonth()
    ? `${sat.getDate()}–${sun.getDate()} ${monthFormat.format(sun)}`
    : `${sat.getDate()} ${monthFormat.format(sat)} – ${sun.getDate()} ${monthFormat.format(sun)}`;
}
function matchesTime(e: EventRecord, range: [Date, Date] | null) {
  if (!range) return true;
  const start = e.start ? new Date(e.start) : null;
  if (!start || Number.isNaN(start.getTime())) return false;
  return start >= range[0] && start < range[1];
}
export default function EventloopScreen({
  savedOnly = false,
}: {
  savedOnly?: boolean;
}) {
  const [events, setEvents] = useState<EventRecord[]>([]);
  /** False until localStorage is read, so the server render shows no results and no empty state. */
  const [loaded, setLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [vibe, setVibe] = useState("");
  const [activeVibe, setActiveVibe] = useState("");
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");
  /** The filter Explore opened on; "Clear filters" in the empty state returns to it. */
  const [defaultTime, setDefaultTime] = useState<TimeFilter>("all");
  /** True before 17:00: "Tonight" reads "Today". Set after mount so the server and browser agree. */
  const [early, setEarly] = useState(false);
  /** Today's date for the small date line under each When pill; set after mount (same reason). */
  const [today, setToday] = useState<Date | null>(null);
  /** From 17:00 to 06:00 the Madrid illustration shows the night. Set after mount (same reason). */
  const [night, setNight] = useState(false);
  const options = timeOptions.map((o) =>
    o.id === "tonight" && early
      ? {
          ...o,
          label: "Today",
          title: "Today in Madrid",
          more: "More today",
          on: "Today",
          when: "today",
        }
      : o,
  );
  const activeTime = options.find((o) => o.id === timeFilter)!;
  /** One category chip and one neighbourhood at a time ("" = none / anywhere). They filter. */
  const [category, setCategory] = useState("");
  const [area, setArea] = useState("");
  /** The vibe in the title (one at a time, "" = any vibe). Kept for this session only. */
  const [vibeId, setVibeId] = useState("");
  /** "List | Timeline" (Tonight only). Remembered for this session; List by default. */
  const [view, setView] = useState<ExploreView>("list");
  const [saved, setSaved] = useState<string[]>([]);
  /** Footer "Host an event": sign up as a host, the host profile, or the workspace. */
  const [hostLink, setHostLink] = useState(
    authUrl("/", { mode: "signup", host: true }),
  );
  useEffect(() => {
    const list = getEvents();
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") || "";
    const when = params.get("when");
    setEvents(list);
    setEarly(new Date().getHours() < 17);
    setToday(new Date());
    setNight(new Date().getHours() >= 17 || new Date().getHours() < 6);
    setLoaded(true);
    // Explore opens on "Tonight" when something is on tonight, otherwise "All" — never an empty first view.
    // A search handed over from another page (?q=) starts on "All" so its results aren't hidden.
    if (!savedOnly && !q) {
      const tonight = timeRange("tonight", new Date());
      if (
        when === "tonight" ||
        list.some((e) => e.status !== "Draft" && matchesTime(e, tonight))
      ) {
        setTimeFilter("tonight");
        setDefaultTime("tonight");
      }
      setVibeId(readSessionVibe());
      try {
        if (sessionStorage.getItem(VIEW_KEY) === "timeline")
          setView("timeline");
      } catch {}
      if (isSignedIn())
        setHostLink(readHostProfile() ? "/organizer" : "/organizer/setup");
    }
    setSearch(q);
    setSaved(getSavedIds());
  }, []);
  const pickView = (next: ExploreView) => {
    setView(next);
    try {
      sessionStorage.setItem(VIEW_KEY, next);
    } catch {}
  };
  const pickVibe = (id: string) => {
    setVibeId(id);
    saveSessionVibe(id);
  };
  const picked = savedOnly ? null : findVibe(vibeId);
  useEffect(() => {
    const handle = (e: Event) =>
      setSearch((e as CustomEvent<string>).detail || "");
    window.addEventListener("eventloop-search", handle);
    return () => window.removeEventListener("eventloop-search", handle);
  }, []);
  // Saving works without an account (guests keep their saves in this browser).
  const toggle = (id: string | number) => setSaved(toggleSave(id));
  const searchable = (e: EventRecord) =>
    [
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
      .join(" ")
      .toLowerCase();
  /** Every word of the query has to appear somewhere on the event ("chill jazz" = chill AND jazz).
   *  Words under 3 letters and filler words ("and", "the", ...) are skipped. */
  const matchesQuery = (e: EventRecord, query: string) => {
    const text = searchable(e);
    return query
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((word) => word.length > 2 && !FILLER_WORDS.has(word))
      .every((word) => text.includes(word));
  };
  /** What the results are for, shown above them: the typed search, or one handed over with ?q=. */
  const query = (activeVibe || search).trim();
  /** How many events each day filter has (ignoring vibe and search) — the empty state points to a busy day. */
  const dayCounts = useMemo(() => {
    const now = new Date();
    const count = (f: TimeFilter) =>
      events.filter(
        (e) =>
          e.status !== "Draft" &&
          !isPastForExplore(e, now) &&
          matchesTime(e, timeRange(f, now)),
      ).length;
    return { tomorrow: count("tomorrow"), weekend: count("weekend") };
  }, [events]);
  /** Search button / Enter: once the results have rendered, scroll to the first results block
   *  (section, row or empty state) and move focus to its heading. Counter so every press jumps. */
  const [jump, setJump] = useState(0);
  useEffect(() => {
    if (!jump) return;
    const target = document.querySelector<HTMLElement>(
      ".explore-content :is(.el-results-section, .el-rows, .el-empty)",
    );
    if (!target) return;
    const heading =
      target.querySelector<HTMLElement>("h2, h3") || target;
    if (!heading.hasAttribute("tabindex")) heading.setAttribute("tabindex", "-1");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // "instant", not "auto": html has scroll-behavior: smooth, which "auto" would follow.
    target.scrollIntoView({ behavior: reduce ? "instant" : "smooth", block: "start" });
    heading.focus({ preventScroll: true });
  }, [jump]);
  const clearSearch = () => {
    setSearch("");
    setActiveVibe("");
    setVibe("");
  };
  const chipFilter = Boolean(category || area);
  const clearChips = () => {
    setCategory("");
    setArea("");
  };
  /** Everything that narrows the list right now: the search, a day other than the one Explore
   *  opened on, an area, a category and a vibe. "Clear all" resets them in one go. */
  const activeFilters = [
    query && `\u201c${query}\u201d`,
    timeFilter !== defaultTime && activeTime.label,
    area,
    CATEGORIES.find((c) => c.id === category)?.label,
    picked?.label,
  ].filter(Boolean) as string[];
  const clearAll = () => {
    clearSearch();
    clearChips();
    setTimeFilter(defaultTime);
    if (picked) pickVibe("");
  };
  // Single choice: another chip replaces it, the selected one switches it off.
  const toggleCategoryChip = (id: string) =>
    setCategory((c) => (c === id ? "" : id));
  const chipsRef = useRef<HTMLDivElement>(null);
  const [chipsFade, setChipsFade] = useState(false);
  useEffect(() => {
    const row = chipsRef.current;
    if (!row) return;
    const update = () =>
      setChipsFade(row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(row);
    row.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", update);
    };
  }, [savedOnly]);
  const filtered = useMemo(() => {
    const now = new Date();
    const range = timeRange(timeFilter, now);
    const startOf = (e: EventRecord) =>
      e.start ? new Date(e.start).getTime() : Number.POSITIVE_INFINITY;
    // Soonest first, so "Starting soon" is always the first event of the tab.
    return events
      .filter(
        (e) =>
          e.status !== "Draft" &&
          matchesTime(e, range) &&
          // Explore drops events that ended or started 2+ hours ago (Saved keeps them).
          (savedOnly || !isPastForExplore(e, now)) &&
          (!savedOnly || saved.includes(String(e.id))) &&
          (!category || e.category === category) &&
          (!area || e.neighbourhood === area) &&
          (!picked || hasVibe(e, picked.id, now)) &&
          (!search || matchesQuery(e, search)) &&
          (!activeVibe || matchesQuery(e, activeVibe)),
      )
      .sort((a, b) => startOf(a) - startOf(b));
    // matchesQuery only reads the event
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    events,
    search,
    activeVibe,
    saved,
    savedOnly,
    timeFilter,
    category,
    area,
    picked,
  ]);
  // Same rule on every tab: the first event that hasn't started yet is "Starting soon", the rest
  // (started ones too) go below, without duplicates.
  // Tomorrow, Weekend and All show rows by intent instead of one grid, unless a search, vibe or
  // chip is narrowing the list. Tonight keeps "Starting soon" and the List / Timeline.
  const showRows =
    !savedOnly &&
    timeFilter !== "tonight" &&
    !search &&
    !activeVibe &&
    !chipFilter &&
    !picked;
  const featured = savedOnly || showRows
    ? null
    : filtered.find((e) => eventTiming(e).state === "upcoming") || null;
  const others = featured ? filtered.filter((e) => e !== featured) : filtered;
  const gridEvents = others;
  // The view switch only exists on Tonight; every other tab is the List.
  const showViewToggle = !savedOnly && timeFilter === "tonight";
  const timeline = showViewToggle && view === "timeline";
  const viewToggle = showViewToggle ? (
    <ViewToggle value={view} onChange={pickView} />
  ) : null;
  // One empty state that replaces both sections. The most specific cause wins: search, chips,
  // then day. With a vibe picked (and no search) the header says it instead.
  const vibeEmpty = Boolean(picked) && !search && !activeVibe;
  const showAll = {
    label: "Show all events",
    onClick: () => setTimeFilter("all"),
  };
  // Saved: a search or day with no match isn't "nothing saved" — offer to clear the filters instead.
  const savedFiltered =
    savedOnly &&
    Boolean(search || activeVibe || timeFilter !== "all") &&
    events.some((e) => e.status !== "Draft" && saved.includes(String(e.id)));
  const empty: EmptyStateProps = savedFiltered
    ? {
        title: "Nothing matches that.",
        text: "Try another word or day.",
        action: {
          label: "Clear filters",
          onClick: () => {
            clearSearch();
            setTimeFilter("all");
          },
        },
      }
    : savedOnly
    ? {
        title: "No saved events yet.",
        text: "Tap the bookmark on any event to keep it here.",
        action: { label: "Explore events", href: "/" },
      }
    : search || activeVibe
      ? {
          title: "Nothing matches that.",
          text: "Try fewer words or another vibe.",
          action: { label: "Clear search", onClick: clearSearch },
        }
      : chipFilter
        ? {
            title: "No matches.",
            text: "Try another vibe or time.",
            action: {
              label: "Clear filters",
              onClick: () => {
                clearChips();
                setTimeFilter(defaultTime);
              },
            },
          }
        : timeFilter === "tonight"
          ? dayCounts.tomorrow
            ? {
                title: "Quiet night.",
                text: "Tomorrow is packed.",
                action: {
                  label: "See tomorrow",
                  onClick: () => setTimeFilter("tomorrow"),
                },
              }
            : {
                title: "Quiet night.",
                text: "There's more later this week.",
                action: showAll,
              }
          : timeFilter === "tomorrow"
            ? dayCounts.weekend
              ? {
                  title: "Nothing on tomorrow. Yet.",
                  text: "The weekend is looking good.",
                  action: {
                    label: "See the weekend",
                    onClick: () => setTimeFilter("weekend"),
                  },
                }
              : {
                  title: "Nothing on tomorrow. Yet.",
                  text: "There's more later this week.",
                  action: showAll,
                }
            : timeFilter === "weekend"
              ? {
                  title: "Quiet weekend so far.",
                  text: "The week has plenty going on.",
                  action: showAll,
                }
              : {
                  title: "Nothing on right now.",
                  text: "New events drop every week. Check back soon.",
                };
  const count = (n: number) => `${n} ${n === 1 ? "event" : "events"}`;
  const grid = (list: EventRecord[]) => (
    <div className="el-grid">
      {list.map((e) => (
        <EventCard
          key={e.id}
          event={e}
          saved={saved.includes(String(e.id))}
          onSave={toggle}
        />
      ))}
    </div>
  );
  /* Title + vibe. A picked vibe puts them on a card tinted for that vibe. */
  const hero = (
    <div
      className={"el-hero" + (picked ? " el-hero--tinted" : "")}
      data-vibe={picked?.id}
    >
      {/* Explore: a small live line above the title, "Sun 29 Nov · 20:30 · 11 events tonight" */}
      {!savedOnly && today && (
        <p className="el-hero__eyebrow">
          <strong>
            {today.toLocaleDateString("en-GB", {
              weekday: "short",
              day: "numeric",
              month: "short",
            })}
          </strong>
          <span className="el-hero__eyebrow-dot" aria-hidden="true" />
          {today.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })}
          {loaded && !picked && filtered.length > 0 && (
            <>
              <span className="el-hero__eyebrow-dot" aria-hidden="true" />
              {activeTime.id === "all"
                ? count(filtered.length)
                : `${count(filtered.length)} ${activeTime.when}`}
            </>
          )}
        </p>
      )}
      <h1 id="explore-title" aria-live="polite">
        {savedOnly ? (
          "Your saved events"
        ) : (
          `${activeTime.title}.`
        )}
      </h1>
      {/* "Any vibe": a second title line instead of a subtitle */}
      {!savedOnly && !picked && (
        <p className="el-hero__aside">{"Don't stay in."}</p>
      )}
      {loaded && picked && (
        <p className="el-hero__sub" aria-live="polite">
          {filtered.length > 0 ? (
            `${count(filtered.length)}. ${picked.hint}.`
          ) : (
            <>
              Nothing {activeTime.when}. Try another vibe.{" "}
              <button
                type="button"
                className="el-sec__clear"
                onClick={() => pickVibe("")}
              >
                Any vibe
              </button>
            </>
          )}
        </p>
      )}
    </div>
  );
  return (
    <main className="eventloop-shell">
      {savedOnly ? (
        <SiteNav showSearch={false} />
      ) : (
        /* Explore: the navbar, then a row with the title on the left and a hand-drawn Madrid
           illustration on the right (hidden on phones), all on the flat page colour. */
        <div className="el-hero-band">
          <SiteNav showSearch={false} />
          <div className="el-hero-band__inner">
            <div className="el-hero-row">
              {hero}
              <MadridIllustration night={night} />
            </div>
          </div>
        </div>
      )}
      <div className="eventloop-content explore-content">
        <section className="el-explore-header" aria-labelledby="explore-title">
          {savedOnly && hero}
          {/* Search bar: the text search, then When | Area | Vibe segments, then Search. */}
          <form
            className="el-search-card"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setActiveVibe(vibe.trim());
              setJump((n) => n + 1);
            }}
          >
            <div className="el-search-card__field">
              <label htmlFor="explore-search">Search</label>
              <input
                id="explore-search"
                type="search"
                autoComplete="off"
                value={vibe}
                onChange={(e) => setVibe(e.target.value)}
                placeholder='Try "chill jazz" or "free rooftop"'
              />
            </div>
            <div className="el-search-card__segs">
              <SearchSegment
                id="when"
                icon={Calendar}
                label="When"
                value={timeFilter === "all" ? "Any day" : activeTime.label}
                options={options.map((o) => ({
                  value: o.id,
                  label: o.label,
                  meta: today ? dateLabel(o.id, today) : undefined,
                }))}
                selected={timeFilter}
                onPick={(v) => setTimeFilter(v as TimeFilter)}
              />
              {!savedOnly && (
                <>
                  <SearchSegment
                    id="area"
                    icon={MapPin}
                    label="Area"
                    value={area || ALL_MADRID}
                    options={["", ...NEIGHBOURHOODS].map((n) => ({
                      value: n,
                      label: n || ALL_MADRID,
                    }))}
                    selected={area}
                    onPick={setArea}
                  />
                  {/* Picking the selected vibe again switches it off ("Any vibe") */}
                  <SearchSegment
                    id="vibe"
                    icon={Smile}
                    label="Vibe"
                    value={picked?.label || "Any vibe"}
                    options={[
                      { value: "", label: "Any vibe", icon: Sparkles },
                      ...VIBES.map((v) => ({
                        value: v.id,
                        label: v.label,
                        icon: v.icon,
                      })),
                    ]}
                    selected={vibeId}
                    onPick={(id) => pickVibe(id === vibeId ? "" : id)}
                  />
                </>
              )}
            </div>
            <button type="submit" className="el-search-card__submit">
              Search
            </button>
          </form>
        </section>
        {/* Categories: one quiet row right above the first section heading (phones: scrolls sideways) */}
        {!savedOnly && (
          <div
            ref={chipsRef}
            className="el-category-row"
            data-fade={chipsFade}
            role="group"
            aria-label="Category"
          >
            {CATEGORIES.map((v) => (
              <button
                type="button"
                key={v.id}
                className={`el-vibe el-vibe--${v.tone}`}
                aria-pressed={category === v.id}
                onClick={() => toggleCategoryChip(v.id)}
              >
                <v.icon aria-hidden="true" />
                {v.label}
              </button>
            ))}
          </div>
        )}
        {/* What the results below are for: the search the person ran and the filters that are on,
            with one "Clear all" for the lot. */}
        {loaded && activeFilters.length > 0 && (
          <div className="el-results-for" role="status">
            <p>
              {query ? (
                <>
                  Results for <strong>&ldquo;{query}&rdquo;</strong>
                  {activeFilters.length > 1 &&
                    ` \u00b7 ${activeFilters.slice(1).join(" \u00b7 ")}`}
                </>
              ) : (
                <>
                  Filtered by <strong>{activeFilters.join(" \u00b7 ")}</strong>
                </>
              )}
            </p>
            <button type="button" className="el-sec__clear" onClick={clearAll}>
              Clear all
            </button>
          </div>
        )}
        {/* First section: "Starting soon / Next up / Best match" in the List, or the Timeline on
            Tonight. One section, so the "List | Timeline" switch stays the same element (and keeps
            focus) when the view changes. */}
        {loaded && (timeline || featured) && (
          <section
            className="el-results-section"
            aria-labelledby={timeline ? "timeline-title" : "pick-title"}
          >
            <div className="el-sec">
              {timeline ? (
                <h2 id="timeline-title">The night, hour by hour</h2>
              ) : (
                <h2 id="pick-title">
                  {picked
                    ? "Best match"
                    : featured && isStartingSoon(featured)
                      ? "Starting soon"
                      : "Next up"}
                </h2>
              )}
              {viewToggle}
            </div>
            {!timeline && featured ? (
              <FeaturedCard
                event={featured}
                saved={saved.includes(String(featured.id))}
                onSave={toggle}
              />
            ) : filtered.length ? (
              <EventTimeline events={filtered} saved={saved} onSave={toggle} />
            ) : (
              <div className="el-tl-empty" role="status">
                <h3>{"Don't stay in."}</h3>
                <p>Nothing tonight yet. Try tomorrow.</p>
                <button
                  type="button"
                  className="el-empty__cta"
                  onClick={() => setTimeFilter("tomorrow")}
                >
                  See tomorrow
                </button>
              </div>
            )}
          </section>
        )}
        {loaded && !timeline && !filtered.length && !vibeEmpty && (
          <EmptyState {...empty} />
        )}
        {loaded && showRows && filtered.length > 0 && (
          <ExploreRows events={filtered} saved={saved} onSave={toggle} />
        )}
        {loaded && !showRows && !timeline && gridEvents.length > 0 && (
          <section className="el-results-section" aria-labelledby="grid-title">
            <div className="el-sec">
              <h2 id="grid-title">
                {savedOnly
                  ? "Saved events"
                  : picked
                    ? "More events"
                    : featured
                      ? activeTime.more
                      : search || activeVibe
                        ? "Matches for your search"
                        : activeTime.on}
              </h2>
              <span className="el-sec__aside">
                {count(gridEvents.length)}
                {(search || activeVibe) && (
                  <button
                    type="button"
                    className="el-sec__clear"
                    onClick={clearSearch}
                  >
                    Clear search
                  </button>
                )}
                {!featured && viewToggle}
              </span>
            </div>
            {grid(gridEvents)}
          </section>
        )}
      </div>
      {!savedOnly && (
        <footer className="el-explore-footer">
          <p>
            Running something?{" "}
            <a
              className="el-details__map"
              href={hostLink}
              onClick={(e) => {
                // With a host profile the link opens the workspace, which needs the hosting role.
                if (hostLink === "/organizer") {
                  e.preventDefault();
                  startHosting();
                  window.location.assign(hostLink);
                }
              }}
            >
              Host an event
            </a>
          </p>
        </footer>
      )}
    </main>
  );
}
