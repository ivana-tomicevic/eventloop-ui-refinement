"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Going from "./going";
import LanguageCode from "./language-code";
import {
  eventDate,
  eventImage,
  eventImageAlt,
  eventPrice,
  soonChip,
  type EventRecord,
} from "./event-data";

/** What happens when you come without company; the same for every event in this section. */
const STEPS = [
  { title: "Come 15 minutes early", text: "The host waits for you at a set spot." },
  { title: "Meet the others", text: "The host introduces everyone who came solo." },
  { title: "Go in together", text: "You already know a few faces." },
];

/**
 * "No plus-one needed" on Explore: the evenings where the host introduces the people who come
 * alone. How it works and "See all" on the left, one large photo at a time on the right, with the event's
 * facts over it. The photos are one sideways scrolling row, so phones can swipe; the arrows do the
 * same and go round. Styles: .ex-plus in app/explore-screen.css.
 */
export default function PlusOne({
  events,
  timeOnly,
}: {
  events: EventRecord[];
  /** The whole page is about one day: "19:30", not "Sat 26 Dec 19:30" */
  timeOnly: boolean;
}) {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLUListElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const go = (step: number) => {
    const next = (index + step + events.length) % events.length;
    setIndex(next);
    const row = track.current;
    row?.scrollTo({ left: next * row.clientWidth });
  };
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
        <p>You don&apos;t have to bring anyone. Just come, you&apos;re welcome.</p>
        <ol className="ex-plus__steps">
          {STEPS.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        <a className="ex-plus__all" href="/?when=all&solo=1" aria-label="See all events with a host introduction">
          See all
        </a>
      </div>
      <div className="ex-plus__show">
        <ul className="ex-plus__track" ref={track} onScroll={onScroll}>
          {events.map((event, i) => {
            const chip = soonChip(event);
            const [day, time] = eventDate(event).split(" · ");
            const when = time ? (timeOnly ? time : `${day} ${time}`) : day;
            const place = event.online ? "Online" : event.venue || event.location || event.neighbourhood;
            return (
              <li key={event.id}>
                <a className="ex-plus__slide" href={`/events/${event.id}`}>
                  <Image
                    src={eventImage(event)}
                    alt={eventImageAlt(event)}
                    fill
                    priority={i === 0}
                    sizes="(max-width: 900px) 100vw, 900px"
                    className="object-cover"
                    onError={(e) => {
                      e.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <span className="ex-plus__tags">
                    {chip && <span className={chip.soon ? "ex-plus__soon" : undefined}>{chip.label}</span>}
                    {event.language && <LanguageCode className="ex-plus__lang" language={event.language} />}
                  </span>
                  <span className="ex-plus__facts">
                    <strong className="ex-plus__title">{event.title}</strong>
                    <span>{[when, place].filter(Boolean).join(" · ")}</span>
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
            <button type="button" aria-label="Previous event" onClick={() => go(-1)}>
              <ChevronLeft aria-hidden="true" />
            </button>
            <p aria-live="polite">
              <span className="sr-only">{events[index]?.title}, </span>
              {index + 1} / {events.length}
            </p>
            <button type="button" aria-label="Next event" onClick={() => go(1)}>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
