"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { ArrowLeft, Bookmark } from "lucide-react";
import SiteNav from "./site-nav";
import SiteFooter from "./site-footer";
import {
  bookingLabel,
  eventDate,
  eventTiming,
  eventImage,
  eventImageAlt,
  eventLocation,
  eventPrice,
  findEvent,
  formatDuration,
  getSavedIds,
  soonChip,
  spotsLeft,
  type EventRecord,
} from "./event-data";
import { authUrl, isSignedIn, toggleSave } from "./auth";
import { eventHost, isMine } from "./host";
import { ComingAlone } from "./meet-up";
import Going from "./going";

/** "4 spots left" shows from here down; more than that is no news. */
const FEW_SPOTS = 10;

/** Back returns to the same filtered list when the visitor came from Explore. */
function backToExplore(e: React.MouseEvent) {
  try {
    const from = new URL(document.referrer);
    if (from.origin === location.origin && from.pathname === "/" && history.length > 1) {
      e.preventDefault();
      history.back();
    }
  } catch {}
}

/**
 * Event page: one large photo with the title on it, one bar with when, where, price and the button,
 * then a short text and, next to it, what happens if you come alone. A line without data is left out.
 * Styles: app/event-page.css.
 */
export default function EventDetails({ id }: { id: string }) {
  // undefined = still reading localStorage, null = no event with this id
  const [event, setEvent] = useState<EventRecord | null | undefined>();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const event = findEvent(id);
    // Only its host can open a draft.
    const found = event && (event.status !== "Draft" || isMine(event)) ? event : null;
    setEvent(found);
    if (found) setSaved(getSavedIds().includes(String(found.id)));
  }, [id]);

  if (event === undefined)
    return (
      <main className="event-details-page">
        <SiteNav showSearch={false} />
        <div className="ev" aria-busy="true">
          <div className="ev__hero" />
          <p className="el-details__loading">Loading…</p>
        </div>
      </main>
    );

  if (event === null)
    return (
      <main className="event-details-page">
        <SiteNav showSearch={false} />
        <div className="el-details">
          <div className="el-empty">
            <h1>Event not found</h1>
            <p>It may have ended or moved. Plenty more is on.</p>
            <a className="el-empty__cta" href="/">
              Back to Explore
            </a>
          </div>
        </div>
      </main>
    );

  const checkoutHref = `/checkout?event=${encodeURIComponent(String(event.id))}`;
  const timing = eventTiming(event);
  const chip = soonChip(event);
  const left = spotsLeft(event);
  const place =
    event.address ||
    [event.venue, event.neighbourhood].filter(Boolean).join(", ") ||
    event.location;
  const mapUrl =
    place && !event.online
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place + ", Madrid")}`
      : "";
  // The price already says "free entry" or "ticket required"; anything else is worth a line.
  const entry = /^(free entry|ticket required)$/i.test(event.entry || "") ? "" : event.entry;
  const about = event.description || event.summary;
  const host = eventHost(event);
  /** A draft, started, over or full: the button stays in place but says why it can't be used. */
  const closed =
    event.status === "Draft"
      ? "Not published yet"
      : timing.state === "ended"
      ? "This event has ended"
      : timing.state === "started"
        ? "This event has started"
        : left === 0
          ? "Sold out"
          : "";

  return (
    <main className="event-details-page">
      <SiteNav showSearch={false} />
      <article className="ev">
        <header className="ev__hero">
          <Image
            src={eventImage(event)}
            alt={eventImageAlt(event)}
            fill
            sizes="(max-width: 1440px) 100vw, 1392px"
            className="object-cover"
            // A missing photo leaves the dark placeholder behind it, so the title stays readable.
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
            preload
          />
          <div className="ev__top">
            <a className="ev__back" href="/" onClick={backToExplore}>
              <ArrowLeft aria-hidden="true" />
              Explore
            </a>
            <button
              type="button"
              className={"el-card__save" + (saved ? " el-card__save--active" : "")}
              aria-label={saved ? `Remove ${event.title} from saved` : `Save ${event.title}`}
              aria-pressed={saved}
              onClick={() => setSaved(toggleSave(event.id).includes(String(event.id)))}
            >
              <Bookmark fill={saved ? "currentColor" : "none"} aria-hidden="true" />
            </button>
          </div>
          <div className="ev__title">
            {chip && (
              <span className={"ev__chip" + (chip.soon ? " ev__chip--live" : "")}>{chip.label}</span>
            )}
            <h1>{event.title}</h1>
            <div className="ev__meta">
              {host && <span>Hosted by {host.name}</span>}
              {event.language && <span>{event.language}</span>}
              <Going event={event} />
            </div>
          </div>
        </header>

        {/* When, where and the button in one bar. It stays in view while the text scrolls;
            on phones only the price and the button do, at the bottom. */}
        <div className="ev__bar">
          <dl className="ev__facts">
            <div>
              <dt className="sr-only">When</dt>
              <dd>
                {eventDate(event)}
                {event.durationMinutes && <small>{formatDuration(event.durationMinutes)}</small>}
              </dd>
            </div>
            <div>
              <dt className="sr-only">Where</dt>
              <dd>
                {eventLocation(event)}
                {mapUrl && (
                  <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                    Open map
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </dd>
            </div>
          </dl>
          <div className="ev__book" role="group" aria-label="Booking">
            <p className="ev__price">
              {eventPrice(event)}
              {!closed && left !== null && left <= FEW_SPOTS && (
                <small>
                  {left} {left === 1 ? "spot" : "spots"} left
                </small>
              )}
            </p>
            {closed ? (
              <button type="button" className="ev__cta" disabled>
                {closed}
              </button>
            ) : (
              <a
                className="ev__cta"
                href={checkoutHref}
                onClick={(e) => {
                  // Booking needs an account; after signing in they land on checkout.
                  if (!isSignedIn()) {
                    e.preventDefault();
                    window.location.assign(authUrl(checkoutHref));
                  }
                }}
              >
                {bookingLabel(event)}
              </a>
            )}
          </div>
        </div>

        <div className="ev__text">
          <div className="ev__about">
            {about && <p>{about}</p>}
            {event.plan && event.plan.length > 0 && (
              <p>{event.plan.map((line) => `${line}.`).join(" ")}</p>
            )}
            {entry && <p>{entry}</p>}
          </div>
          {/* It says "tick it when you book", so not once booking is impossible: started or sold out */}
          {timing.state === "upcoming" && left !== 0 && <ComingAlone event={event} />}
        </div>
      </article>
      <SiteFooter />
    </main>
  );
}
