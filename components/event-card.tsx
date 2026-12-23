"use client";
import Image from "next/image";
import type { ReactNode } from "react";
import { Bookmark } from "lucide-react";
import {
  eventDate,
  eventImage,
  eventImageAlt,
  eventPrice,
  soonChip,
  type EventRecord,
} from "./event-data";
import Going from "./going";
import LanguageCode from "./language-code";

/**
 * Event card: photo with the language over its darkened bottom edge, then title, time and venue, and a row with
 * who is going and the price.
 * No box around it: the photo is the card. The whole card is one link; the save bookmark is a separate button laid over the image
 * (a button can't live inside a link).
 * Organizer screens reuse it: without `onSave` there is no heart, and `href={null}` makes a
 * non-clickable card (the live preview in Create an event). `actions` adds a bottom row inside
 * the card, outside the link (the organizer's status + Edit / Publish / Delete), and a white box.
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
  /** Creamy yellow "In 20 min" in the last hour before the start; a plain chip once it has started. */
  const chip = soonChip(event);
  const [day, time] = eventDate(event).split(" · ");
  const when = time ? (timeOnly ? time : `${day} ${time}`) : day;
  const place = event.online ? "Online" : event.venue || event.location || event.neighbourhood;
  /** "Started 25 min ago" is cut to "Started" on the small phone cards. */
  const [chipStart, chipRest] = chip?.label.match(/^(Started)( .+)$/)?.slice(1) || [chip?.label];
  const Wrapper = href === null ? "div" : "a";
  const link = href === null ? {} : { href: href ?? `/events/${event.id}` };
  return (
    <article className={"el-card" + (actions ? " el-card--boxed" : "")}>
      <Wrapper className="el-card__link" {...link}>
        <div className="el-card__media">
          <Image
            src={eventImage(event)}
            alt={eventImageAlt(event)}
            fill
            sizes="(max-width: 720px) 50vw, (max-width: 1000px) 33vw, 340px"
            className="object-cover"
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
          {chip && (
            <span className={"el-card__chip" + (chip.soon ? " el-card__chip--live" : "")}>
              {chipStart}
              {chipRest && <span className="el-card__chip-rest">{chipRest}</span>}
            </span>
          )}
          {event.language && <LanguageCode className="el-card__lang" language={event.language} />}
        </div>
        <div className="el-card__body">
          <h3 className="el-card__title">{event.title}</h3>
          <p className="el-card__meta">{[when, place].filter(Boolean).join(" · ")}</p>
          <div className="el-card__footer">
            <Going event={event} />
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
