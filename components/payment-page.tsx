"use client";
import { useEffect, useState } from "react";
import { canBook, findEvent, eventPriceValue, type EventRecord } from "./event-data";
import { BookingPage, BookingEmpty, maxTickets, Payment } from "./booking";
import { requireAccount } from "./auth";

/** /checkout/payment?event=ID&tickets=N: simulated card payment for a paid event. */
export default function PaymentPage() {
  const [state, setState] = useState<{
    event: EventRecord | null;
    tickets: number;
    alone: boolean;
  } | null>(null);
  useEffect(() => {
    // Tickets need an account (e.g. someone opened this URL directly).
    if (!requireAccount()) return;
    const params = new URLSearchParams(window.location.search);
    setState({
      event: findEvent(params.get("event") || "") ?? null,
      tickets: Number(params.get("tickets")) || 0,
      alone: params.get("alone") === "1",
    });
  }, []);

  if (!state)
    return (
      <BookingPage flow>
        <p className="el-details__loading">Loading…</p>
      </BookingPage>
    );
  const { event, tickets, alone } = state;
  const price = event ? eventPriceValue(event) : null;
  if (!event || !price || !canBook(event) || !Number.isInteger(tickets) || tickets < 1 || tickets > maxTickets(event))
    return (
      <BookingEmpty
        title="Nothing to pay for yet."
        text="Pick an event and your tickets first."
        href={event ? `/events/${event.id}` : "/"}
        label={event ? "Back to event" : "Explore events"}
      />
    );
  return <Payment event={event} unitPrice={price} tickets={tickets} alone={alone} />;
}
