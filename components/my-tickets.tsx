"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { CircleCheck, CircleX } from "lucide-react";
import SiteNav from "./site-nav";
import {
  eventDate,
  eventImage,
  eventImageAlt,
  eventLocation,
  findTicketEvent,
  formatPrice,
  type EventRecord,
} from "./event-data";
import { authUrl, isSignedIn } from "./auth";
import { cancelBooking, readMyBookings, ticketLabel, type Booking } from "./booking";
import { meetLine } from "./meet-up";
import AddToCalendar from "./add-to-calendar";
import CancelTicket from "./cancel-ticket";
import { canCancel, refundedLabel, refundNow } from "./refund";

type Item = { booking: Booking; event: EventRecord };

const readItems = (): Item[] =>
  readMyBookings().flatMap((booking) => {
    const event = findTicketEvent(booking.eventId);
    // A deleted event shows only when that cancelled the ticket, not when it was over anyway.
    return event && (!event.deleted || booking.cancelled) ? [{ booking, event }] : [];
  });

/** My Tickets: every demo booking made in this browser. Styles: app/tickets.css. */
export default function MyTickets() {
  const [items, setItems] = useState<Item[] | null>(null);
  /** The ticket in the "Cancel your ticket?" window, with the refund it promises. */
  const [asking, setAsking] = useState<(Item & { refund: number }) | null>(null);
  const [notice, setNotice] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const cancelledId = useRef("");
  useEffect(() => {
    const read = () => setItems(readItems());
    read();
    // "Cancel ticket" leaves by itself once the event starts.
    const timer = setInterval(read, 60_000);
    return () => clearInterval(timer);
  }, []);

  const confirmCancel = ({ booking, event, refund }: Item & { refund: number }) => {
    if (!canCancel(event)) setNotice("It has started, so it can't be cancelled any more.");
    else if (!cancelBooking(booking.id, refund))
      setNotice("Couldn't cancel. Your browser refused to save it.");
    else {
      cancelledId.current = booking.id;
      setNotice(
        [`${booking.tickets > 1 ? "Tickets" : "Ticket"} cancelled.`, refund && `${formatPrice(refund)} goes back to your card.`]
          .filter(Boolean)
          .join(" "),
      );
    }
    setItems(readItems());
  };
  /** The button that opened the window is gone after cancelling, so focus moves to that ticket. */
  const closeAsk = () => {
    setAsking(null);
    if (!cancelledId.current) return;
    const row = list.current?.querySelector<HTMLElement>(`[data-booking="${cancelledId.current}"]`);
    cancelledId.current = "";
    row?.querySelector<HTMLElement>(".el-ticket__link")?.focus();
  };

  return (
    <main className="event-details-page">
      <SiteNav showSearch={false} />
      <div className="el-details">
        <h1 className="el-tickets__title">My tickets</h1>
        <div role="status">{notice && <p className="el-org__notice el-tickets__notice">{notice}</p>}</div>
        {items === null ? (
          <p className="el-details__loading">Loading…</p>
        ) : items.length === 0 ? (
          <div className="el-empty">
            {isSignedIn() ? (
              <>
                <h2>No tickets yet.</h2>
                <p>Find something good and grab a spot.</p>
                <a className="el-empty__cta" href="/">
                  Explore events
                </a>
              </>
            ) : (
              <>
                <h2>Log in to see your tickets.</h2>
                <p>They wait in the account you booked with.</p>
                <a className="el-empty__cta" href={authUrl("/my-tickets", { mode: "login" })}>
                  Log in
                </a>
              </>
            )}
          </div>
        ) : (
          <ul className="el-tickets" ref={list}>
            {items.map(({ booking, event }) => (
              <li key={booking.id} data-booking={booking.id}>
                <article className={"el-ticket" + (booking.cancelled ? " el-ticket--cancelled" : "")}>
                  <div className="el-ticket__thumb">
                    <Image
                      src={eventImage(event)}
                      alt={eventImageAlt(event)}
                      fill
                      sizes="120px"
                      className="object-cover"
                      // A missing photo leaves the placeholder behind it visible.
                      onError={(e) => {
                        e.currentTarget.style.visibility = "hidden";
                      }}
                    />
                  </div>
                  <div className="el-ticket__body">
                    <h2>
                      {event.deleted ? (
                        event.title
                      ) : (
                        <a
                          className="el-ticket__link"
                          href={`/events/${event.id}`}
                        >
                          {event.title}
                        </a>
                      )}
                    </h2>
                    <p>{eventLocation(event)}</p>
                    <p>{eventDate(event)}</p>
                    <p>{ticketLabel(booking.tickets, booking.free)}</p>
                    {booking.cancelled?.by === "host" && (
                      <p className="el-ticket__meet">The host cancelled this event.</p>
                    )}
                    {!booking.cancelled && booking.alone && meetLine(event) && (
                      <p className="el-ticket__meet">{meetLine(event)}</p>
                    )}
                  </div>
                  <div className="el-ticket__side">
                    <span className="el-ticket__status">
                      {booking.cancelled ? (
                        <CircleX aria-hidden="true" />
                      ) : (
                        <CircleCheck aria-hidden="true" />
                      )}
                      {booking.cancelled ? "Cancelled" : "Confirmed"}
                    </span>
                    {booking.cancelled ? (
                      <span className="el-ticket__refund">
                        {refundedLabel(booking.total, booking.cancelled.refund)}
                      </span>
                    ) : (
                      <>
                        <span className="el-card__price">
                          {booking.free ? "Free" : formatPrice(booking.total)}
                        </span>
                        <div className="el-ticket__actions">
                          <AddToCalendar event={event} small />
                          {canCancel(event) && (
                            <button
                              type="button"
                              className="el-ticket__cancel"
                              aria-label={`Cancel ${booking.tickets > 1 ? "tickets" : "ticket"} for ${event.title}`}
                              onClick={() => {
                                setNotice("");
                                setAsking({
                                  booking,
                                  event,
                                  refund: refundNow(event, booking.total),
                                });
                              }}
                            >
                              Cancel {booking.tickets > 1 ? "tickets" : "ticket"}
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        )}
        {asking && (
          <CancelTicket
            {...asking}
            onConfirm={() => confirmCancel(asking)}
            onClose={closeAsk}
          />
        )}
      </div>
    </main>
  );
}
