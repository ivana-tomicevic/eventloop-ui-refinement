"use client";
import Image from "next/image";
import type { ReactNode } from "react";
import { Bookmark } from "lucide-react";
import {
  eventDate,
  eventImage,
  eventImageAlt,
  eventPrice,
  eventTiming,
  meetUp,
  soonChip,
  type EventRecord,
} from "./event-data";
import { eventHost } from "./host";

/**
 * Event card: photo, title, time and neighbourhood, price; with a host meet-up also "Meet Sara at 19:45".
 * The whole card is one link; the save heart is a separate button laid over the image
 * (a button can't live inside a link).
 * Organizer screens reuse it: without `onSave` there is no heart, and `href={null}` makes a
 * non-clickable card (the live preview in Create an event). `actions` adds a bottom row inside
 * the card, outside the link (the organizer's status + Edit / Publish / Delete).
 */
export default function EventCard({
  event,
  saved = false,
  onSave,
  href,
  actions,
  note,
  timeOnly = false,
}: {
  event: EventRecord;
  saved?: boolean;
  onSave?: (id: string | number) => void;
  href?: string | null;
  actions?: ReactNode;
  /** Small line under the price (the organizer's sales) */
  note?: ReactNode;
  /** Leave out the day when the whole list is about one day ("19:30", not "Tonight 19:30") */
  timeOnly?: boolean;
}) {
  const price = eventPrice(event);
  /** Peach "In 20 min" in the last hour before the start; a plain chip once it has started. */
  const chip = soonChip(event);
  const [day, time] = eventDate(event).split(" · ");
  const when = time ? (timeOnly ? time : `${day} ${time}`) : day;
  const place = event.online ? "Online" : event.neighbourhood || event.venue || event.location;
  /** "Meet Sara at 19:45": the host introduces the people who come alone. */
  const meet = eventTiming(event).state === "upcoming" ? meetUp(event) : null;
  const host = eventHost(event)?.name || "the host";
  const Wrapper = href === null ? "div" : "a";
  const link = href === null ? {} : { href: href ?? `/events/${event.id}` };
  return (
    <article className="el-card">
      <Wrapper className="el-card__link" {...link}>
        <div className="el-card__media">
          <Image
            src={eventImage(event)}
            alt={eventImageAlt(event)}
            fill
            sizes="(max-width: 720px) 100vw, (max-width: 900px) 50vw, 340px"
            className="object-cover"
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
          {chip && (
            <span className={"el-card__chip" + (chip.soon ? " el-card__chip--live" : "")}>
              {chip.label}
            </span>
          )}
        </div>
        <div className="el-card__body">
          <h3 className="el-card__title">{event.title}</h3>
          <p className="el-card__meta">{[when, place].filter(Boolean).join(" · ")}</p>
          {meet && (
            <p className="el-card__meet">
              <span aria-hidden="true">{host.replace(/^the /, "").charAt(0).toUpperCase()}</span>
              Meet {host} at {meet.time}
            </p>
          )}
          <div className="el-card__footer">
            {/* "Free" or "€18": the same bold ink price either way */}
            <span className="el-card__price">{price}</span>
          </div>
          {note && <p className="el-card__note">{note}</p>}
        </div>
      </Wrapper>
      {actions && <div className="el-card__actions">{actions}</div>}
      {onSave && (
        <button
          className={"el-card__save" + (saved ? " el-card__save--active" : "")}
          type="button"
          aria-label={
            saved ? `Remove ${event.title} from saved` : `Save ${event.title}`
          }
          aria-pressed={saved}
          onClick={() => onSave(event.id)}
        >
          <Bookmark
            size={17}
            strokeWidth={2}
            fill={saved ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      )}
    </article>
  );
}
