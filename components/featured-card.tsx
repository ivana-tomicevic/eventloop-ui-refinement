"use client";
import Image from "next/image";
import { Bookmark, Languages } from "lucide-react";
import {
  bookingLabel,
  eventCategory,
  eventDate,
  eventImage,
  eventImageAlt,
  eventLocation,
  eventPrice,
  isTonight,
  liveChipLabel,
  type EventRecord,
} from "./event-data";
import GoingLine from "./going-line";

/**
 * Featured "Pick of the night" card — docs/explore-reference.html (.card.feat).
 * Reuses the event card's chip, save button and price classes. The whole card is one link;
 * The booking label is only styled like a button (a link can't contain another interactive element),
 * and the heart is a separate button laid over the image.
 */
export default function FeaturedCard({
  event,
  saved,
  onSave,
}: {
  event: EventRecord;
  saved: boolean;
  onSave: (id: string | number) => void;
}) {
  const price = eventPrice(event);
  /** Lime chip while it starts within 2 hours or started less than 2 hours ago. */
  const live = liveChipLabel(event);
  const description = event.summary || event.description;
  return (
    <article className="el-card el-feat">
      <a className="el-card__link el-feat__link" href={`/events/${event.id}`}>
        <div className="el-card__media el-feat__media">
          <Image
            src={eventImage(event)}
            alt={eventImageAlt(event)}
            fill
            sizes="(max-width: 720px) 100vw, 600px"
            className="object-cover"
            preload
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
          <span
            className={
              "el-card__chip" +
              (live
                ? " el-card__chip--live" +
                  (live.startsWith("Started") ? " el-card__chip--started" : "")
                : isTonight(event)
                  ? " el-card__chip--hot"
                  : "")
            }
          >
            {live || eventDate(event)}
          </span>
        </div>
        <div className="el-card__body">
          <p className="el-card__category">{eventCategory(event)}</p>
          <h3 className="el-card__title el-feat__title">{event.title}</h3>
          <p className="el-card__meta el-feat__meta">{eventLocation(event)}</p>
          <GoingLine event={event} />
          {event.language && (
            <p className="el-card__lang el-feat__lang">
              <Languages aria-hidden="true" />
              <span className="sr-only">Language: </span>
              {event.language}
            </p>
          )}
          {description && <p className="el-feat__desc">{description}</p>}
          <div className="el-card__footer">
            {/* The price ("Free" or "€18") is the strongest thing in the footer: bold, tabular, 22px */}
            <span className="el-card__price el-feat__price">{price}</span>
            <span className="el-feat__cta">{bookingLabel(event)}</span>
          </div>
        </div>
      </a>
      <button
        className={
          "el-card__save el-feat__save" +
          (saved ? " el-card__save--active" : "")
        }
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
    </article>
  );
}
