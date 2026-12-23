"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { dayKey, dayLabel, keyToDate } from "./explore-filters";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const monthOf = (key: string) => key.slice(0, 7);

/**
 * "Pick a date" next to the days on Explore: a small month calendar (app/explore-screen.css).
 * Only days with events can be picked; they carry a dot. "Any date" shows
 * everything coming up. Escape or a click outside closes it.
 */
export default function DatePicker({
  value,
  days,
  onPick,
}: {
  /** The picked day (YYYY-MM-DD), "all" = any date, "" = neither */
  value: string;
  /** Upcoming days with events -> how many */
  days: Map<string, number>;
  onPick: (key: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const months = [...new Set([...days.keys()].map(monthOf))].sort();
  const prev = months.filter((m) => m < month).at(-1);
  const next = months.find((m) => m > month);

  useEffect(() => {
    if (!open) return;
    const cal = root.current?.querySelector<HTMLElement>(".ex-cal");
    (cal?.querySelector<HTMLElement>('[aria-pressed="true"]') || cal?.querySelector<HTMLElement>(".ex-cal__days button:enabled"))?.focus();
    const outside = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const first = month ? keyToDate(`${month}-01`) : null;
  const length = first ? new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate() : 0;
  const label = value === "all" ? "Any date" : value ? dayLabel(value) : "Pick a date";
  const pick = (key: string) => {
    onPick(key);
    setOpen(false);
    button.current?.focus();
  };
  return (
    <div className="ex-date" ref={root}>
      <button
        ref={button}
        type="button"
        className="ex-when__day ex-date__button"
        aria-label={value ? `${label}, pick another date` : label}
        aria-pressed={Boolean(value)}
        aria-expanded={open}
        disabled={!months.length}
        onClick={() => {
          setMonth(value && value !== "all" ? monthOf(value) : months[0]);
          setOpen(!open);
        }}
      >
        <CalendarDays aria-hidden="true" />
        <span>{label}</span>
      </button>
      {open && first && (
        <div className="ex-cal" role="group" aria-label="Pick a date">
          <div className="ex-cal__head">
            <button type="button" aria-label="Previous month" disabled={!prev} onClick={() => prev && setMonth(prev)}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <p aria-live="polite">
              {first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}
            </p>
            <button type="button" aria-label="Next month" disabled={!next} onClick={() => next && setMonth(next)}>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
          <div className="ex-cal__days">
            {WEEKDAYS.map((d) => (
              <span key={d} aria-hidden="true">
                {d}
              </span>
            ))}
            {Array.from({ length }, (_, i) => {
              const date = new Date(first.getFullYear(), first.getMonth(), i + 1);
              const key = dayKey(date);
              const count = days.get(key) || 0;
              const name = date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
              return (
                <button
                  key={key}
                  type="button"
                  style={i ? undefined : { gridColumnStart: ((date.getDay() + 6) % 7) + 1 }}
                  disabled={!count}
                  aria-label={`${name}, ${count || "no"} ${count === 1 ? "event" : "events"}`}
                  aria-pressed={key === value}
                  onClick={() => pick(key)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          <button type="button" className="ex-cal__any" aria-pressed={value === "all"} onClick={() => pick("all")}>
            Any date
          </button>
        </div>
      )}
    </div>
  );
}
