"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Going from "./going";
import LanguageCode from "./language-code";
import {
  eventImage,
  eventImageAlt,
  eventPrice,
  timePill,
  type EventRecord,
} from "./event-data";

/** How long each photo stays before the next one comes. */
const STAY = 6000;

/**
 * "No plus-one needed" on Explore: the evenings where the host introduces the people who come
 * alone. Heading with a quiet "See all" next to it and one sentence, then one large photo at a time over the full width,
 * with the event's facts on it. The photos are one sideways scrolling row, so phones can swipe; the arrows do the
 * same and go round. They also move on by themselves every few seconds: not while the mouse or the
 * keyboard is on them, not for people who ask for less motion, and never again after a pause, an
 * arrow or a swipe. Styles: .ex-plus in app/explore-screen.css.
 */
export default function PlusOne({
  events,
  total,
  timeOnly,
}: {
  events: EventRecord[];
  /** How many there are on any date, for "See all" */
  total: number;
  /** The whole page is about one day: "19:30", not "Sat 26 Dec 19:30" */
  timeOnly: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  /** The mouse or the keyboard is on the photos */
  const [held, setHeld] = useState(false);
  const track = useRef<HTMLUListElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const show = (next: number) => {
    setIndex(next);
    const row = track.current;
    row?.scrollTo({ left: next * row.clientWidth });
  };
  const step = (by: number) => {
    setPlaying(false);
    show((index + by + events.length) % events.length);
  };
  useEffect(() => {
    setPlaying(events.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [events.length]);
  useEffect(() => {
    if (!playing || held) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const row = track.current;
      const next = (index + 1) % events.length;
      setIndex(next);
      row?.scrollTo({ left: next * row.clientWidth });
    }, STAY);
    return () => clearInterval(timer);
  }, [playing, held, index, events.length]);
  /** After a swipe (or when an arrow's scroll has come to rest) the number follows the photo. */
  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const row = track.current;
      if (row) setIndex(Math.round(row.scrollLeft / row.clientWidth));
    }, 120);
  };

  return (
    <section className="ex-plus" aria-labelledby="plus-title">
      <div className="ex-plus__intro">
        <h2 id="plus-title">
          No <span className="whitespace-nowrap">plus-one</span> needed
        </h2>
        <a
          className="ex-plus__all"
          href="/?when=all&solo=1"
          aria-label={`See all ${total} events with a host introduction`}
        >
          See all {total}
        </a>
        <p>
          No one to go with? Come on your own and we&apos;ll find you the perfect spot and good
          company.
        </p>
      </div>
      <div
        className="ex-plus__show"
        onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
        onPointerLeave={() => setHeld(false)}
        onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
        onBlur={() => setHeld(false)}
      >
        <ul className="ex-plus__track" ref={track} onScroll={onScroll} onTouchStart={() => setPlaying(false)}>
          {events.map((event, i) => {
            const pill = timePill(event, timeOnly);
            const place = event.online ? "Online" : event.venue || event.location || event.neighbourhood;
            return (
              <li key={event.id}>
                <a className="ex-plus__slide" href={`/events/${event.id}`}>
                  <Image
                    src={eventImage(event)}
                    alt={eventImageAlt(event)}
                    fill
                    priority={i === 0}
                    sizes="(max-width: 1440px) 100vw, 1392px"
                    className="object-cover"
                    onError={(e) => {
                      e.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <span className="ex-plus__tags">
                    <span className={pill.ahead ? "ex-plus__soon" : undefined}>
                      {pill.lead && <span className="el-card__chip-rest">{pill.lead}</span>}
                      {pill.main}
                      {pill.rest}
                    </span>
                    <span className="ex-plus__why">Host introduces you</span>
                  </span>
                  <span className="ex-plus__facts">
                    <strong className="ex-plus__title">{event.title}</strong>
                    <span className="ex-plus__place">
                      <span>{place}</span>
                      {event.language && <LanguageCode className="ex-plus__lang" language={event.language} />}
                    </span>
                    <Going event={event} />
                    <strong className="ex-plus__price">{eventPrice(event)}</strong>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        {events.length > 1 && (
          <div className="ex-plus__browse" role="group" aria-label="Browse these events">
            <button
              type="button"
              className="ex-plus__play"
              aria-label={playing ? "Pause the photos" : "Play the photos"}
              onClick={() => setPlaying(!playing)}
            >
              {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            </button>
            <button type="button" aria-label="Previous event" onClick={() => step(-1)}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <p aria-live={playing ? "off" : "polite"}>
              <span className="sr-only">{events[index]?.title}, </span>
              {index + 1} / {events.length}
            </p>
            <button type="button" aria-label="Next event" onClick={() => step(1)}>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
