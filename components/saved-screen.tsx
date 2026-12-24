"use client";
import { useEffect, useState } from "react";
import SiteNav from "./site-nav";
import SiteFooter from "./site-footer";
import EventCard from "./event-card";
import AddToCalendar from "./add-to-calendar";
import { toggleSave } from "./auth";
import { eventTiming, getEvents, getSavedIds, type EventRecord } from "./event-data";

type Group = { id: string; title: string; events: EventRecord[]; timeOnly?: boolean };

const startOf = (e: EventRecord) => (e.start ? new Date(e.start).getTime() : Number.POSITIVE_INFINITY);

/** Tonight first, then what's coming, and what is over at the end. Soonest first in each. */
function groupSaved(events: EventRecord[], now: Date): Group[] {
  const sorted = [...events].sort((a, b) => startOf(a) - startOf(b));
  const over = sorted.filter((e) => eventTiming(e, now).state === "ended");
  const open = sorted.filter((e) => !over.includes(e));
  const today = open.filter((e) => e.start && startOf(e) <= new Date(now).setHours(23, 59, 59, 999));
  return [
    // Same rule as Explore: before 17:00 it's "Today"
    { id: "today", title: now.getHours() < 17 ? "Today" : "Tonight", events: today, timeOnly: true },
    { id: "next", title: "Coming up", events: open.filter((e) => !today.includes(e)) },
    { id: "over", title: "Already over", events: over.reverse() },
  ].filter((g) => g.events.length > 0);
}

/** Saved: the events someone bookmarked in this browser. Styles: app/saved.css. */
export default function SavedScreen() {
  // null = localStorage isn't read yet, so neither the cards nor the empty state show
  const [events, setEvents] = useState<EventRecord[] | null>(null);
  /** The last one taken off the list: one tap brings it back. */
  const [removed, setRemoved] = useState<EventRecord | null>(null);
  const read = () => {
    const ids = getSavedIds();
    setEvents(getEvents().filter((e) => e.status !== "Draft" && ids.includes(String(e.id))));
  };
  useEffect(read, []);

  const remove = (event: EventRecord) => {
    toggleSave(event.id);
    setRemoved(event);
    read();
  };
  const undo = () => {
    if (removed && !getSavedIds().includes(String(removed.id))) toggleSave(removed.id);
    setRemoved(null);
    read();
  };

  const now = new Date();
  const groups = events ? groupSaved(events, now) : [];
  return (
    <main className="eventloop-shell">
      <SiteNav showSearch={false} />
      <div className="eventloop-content explore-content ex sv">
        <h1 className="sv__title">Saved</h1>
        {groups.map((g) => (
          <section key={g.id} className={g.id === "over" ? "sv__over" : undefined} aria-labelledby={`saved-${g.id}`}>
            <div className="ex-summary">
              <h2 id={`saved-${g.id}`}>{g.title}</h2>
              <p>
                {g.events.length} {g.events.length === 1 ? "event" : "events"}
              </p>
            </div>
            <div className="el-grid">
              {g.events.map((e) => (
                <div key={e.id} className="sv__item">
                  <EventCard event={e} saved onSave={() => remove(e)} timeOnly={g.timeOnly} />
                  {/* Saving is enough, no ticket needed. Too late once it has started. */}
                  {eventTiming(e, now).state === "upcoming" && <AddToCalendar event={e} small />}
                </div>
              ))}
            </div>
          </section>
        ))}
        {events?.length === 0 && (
          <div className="sv__empty">
            <h2>Nothing saved yet</h2>
            <p>Tap the bookmark on a photo. It stays here, and we&apos;ll remind you before it starts.</p>
            <a href="/">See what&apos;s on tonight</a>
          </div>
        )}
      </div>
      <SiteFooter />
      <div className="sv__undo" role="status">
        {removed && (
          <p>
            <span>Removed {removed.title}</span>
            <button type="button" onClick={undo}>
              Undo
            </button>
          </p>
        )}
      </div>
    </main>
  );
}
