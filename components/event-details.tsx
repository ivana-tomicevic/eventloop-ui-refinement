"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  Bookmark,
  CalendarDays,
  ExternalLink,
  Languages,
  MapPin,
  Ticket,
  Users,
} from "lucide-react";
import SiteNav from "./site-nav";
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
import { eventHost } from "./host";
import { ComingAlone } from "./meet-up";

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
 * Event page: the photo and the facts, then what makes it easy to show up alone: what you'll do,
 * who hosts, how many are going. Price, Save and "Grab a spot" stay in view in a bar
 * that floats at the bottom. A line without data is left out. Styles: app/event-page.css.
 */
export default function EventDetails({ id }: { id: string }) {
  // undefined = still reading localStorage, null = no event with this id
  const [event, setEvent] = useState<EventRecord | null | undefined>();
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const found = findEvent(id) ?? null;
    setEvent(found);
    if (found) setSaved(getSavedIds().includes(String(found.id)));
  }, [id]);

  if (event === undefined)
    return (
      <main className="event-details-page">
        <SiteNav showSearch={false} />
        <div className="ev" aria-busy="true">
          <div className="ev__frame">
            <div className="ev__photo" />
          </div>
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
  /** Started, over or full: the button stays in place but says why it can't be used. */
  const closed =
    timing.state === "ended"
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
        <a className="ev__back" href="/" onClick={backToExplore}>
          <ArrowLeft aria-hidden="true" />
          Explore
        </a>
        <div className="ev__main">
          <header>
            <h1>{event.title}</h1>
            {host && (
              <p className="ev__by">
                Hosted by <strong>{host.name}</strong>
                {event.soloFriendly && <span className="el-card__solo">Host introduces you</span>}
              </p>
            )}
          </header>
          {about && <p className="ev__about">{about}</p>}

          {timing.state === "upcoming" && <ComingAlone event={event} />}

          {event.plan && event.plan.length > 0 && (
            <section aria-labelledby="plan-title">
              <h2 id="plan-title" className="ev__drawn">
                What you&apos;ll do
                <svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 6C36 2 80 2 118 5" />
                </svg>
              </h2>
              <ol className="ev__plan">
                {event.plan.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          )}

          {host && (
            <section aria-labelledby="host-title">
              <h2 id="host-title">Your host</h2>
              <div className="ev__host">
                <span className="ev__avatar" aria-hidden="true">
                  {host.name.charAt(0)}
                </span>
                <p>
                  <strong>{host.name}</strong>
                  {host.line}
                </p>
              </div>
            </section>
          )}
        </div>

        <div className="ev__side">
          <div className="ev__frame">
            <div className="ev__photo">
              <Image
                src={eventImage(event)}
                alt={eventImageAlt(event)}
                fill
                sizes="(max-width: 900px) 100vw, 500px"
                className="object-cover"
                // A missing photo leaves the placeholder behind it visible.
                onError={(e) => {
                  e.currentTarget.style.visibility = "hidden";
                }}
                preload
              />
              {chip && (
                <span className={"el-card__chip" + (chip.soon ? " el-card__chip--live" : "")}>
                  {chip.label}
                </span>
              )}
            </div>
          </div>
          <section className="ev__card" aria-label="When and where">
            <ul className="ev__facts">
              <li>
                <span className="ev__icon ev__icon--time">
                  <CalendarDays aria-hidden="true" />
                </span>
                <span>
                  {eventDate(event)}
                  {event.durationMinutes && <small>{formatDuration(event.durationMinutes)}</small>}
                </span>
              </li>
              <li>
                <span className="ev__icon ev__icon--time">
                  <MapPin aria-hidden="true" />
                </span>
                <span>
                  {eventLocation(event)}
                  {mapUrl && (
                    <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                      Open map <ExternalLink aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </span>
              </li>
              {Boolean(event.sold) && (
                <li>
                  <span className="ev__icon ev__icon--people">
                    <Users aria-hidden="true" />
                  </span>
                  <span>{event.sold} going</span>
                </li>
              )}
              {event.language && (
                <li>
                  <span className="ev__icon ev__icon--people">
                    <Languages aria-hidden="true" />
                  </span>
                  <span>
                    <span className="sr-only">Language: </span>
                    {event.language}
                  </span>
                </li>
              )}
              {entry && (
                <li>
                  <span className="ev__icon ev__icon--time">
                    <Ticket aria-hidden="true" />
                  </span>
                  <span>{entry}</span>
                </li>
              )}
            </ul>
          </section>
        </div>

        {/* Floats at the bottom of the screen, so booking is always one tap away. */}
        <div className="ev__book" role="group" aria-label="Booking">
          <p className="ev__name" aria-hidden="true">
            <strong>{event.title}</strong>
            {eventDate(event)}
          </p>
          <p className="ev__price">
            {eventPrice(event)}
            {!closed && left !== null && left <= FEW_SPOTS && (
              <small>
                {left} {left === 1 ? "spot" : "spots"} left
              </small>
            )}
          </p>
          <button
            type="button"
            className="ev__save"
            aria-label={saved ? `Remove ${event.title} from saved` : `Save ${event.title}`}
            aria-pressed={saved}
            onClick={() => setSaved(toggleSave(event.id).includes(String(event.id)))}
          >
            <Bookmark fill={saved ? "currentColor" : "none"} aria-hidden="true" />
          </button>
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
      </article>
    </main>
  );
}
