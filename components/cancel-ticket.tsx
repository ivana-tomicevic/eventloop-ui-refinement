"use client";
import { useEffect, useRef } from "react";
import { eventDate, formatPrice, type EventRecord } from "./event-data";
import type { Booking } from "./booking";
import { REFUND_HOURS } from "./refund";

/**
 * "Cancel your ticket?": says what comes back before anything happens. A native modal <dialog>, like
 * Filters: focus stays inside, Escape closes it and focus returns to the button.
 * The refund is fixed when it opens, so nobody gets less than they were told.
 * Styles: .el-cancel in app/tickets.css.
 */
export default function CancelTicket({
  event,
  booking,
  refund,
  onConfirm,
  onClose,
}: {
  event: EventRecord;
  booking: Booking;
  refund: number;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const close = () => dialog.current?.close();
  const many = booking.tickets > 1;
  const noun = many ? "tickets" : "ticket";
  return (
    <dialog
      ref={dialog}
      className="el-cancel"
      aria-labelledby="cancel-title"
      aria-describedby="cancel-text"
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog itself.
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="el-cancel__box">
        <h2 id="cancel-title">
          Cancel your {many ? `${booking.tickets} tickets` : "ticket"}?
        </h2>
        <p className="el-cancel__event">
          {event.title}
          <span>{eventDate(event)}</span>
        </p>
        <p id="cancel-text">
          {booking.free ? (
            `Your ${many ? "spots open" : "spot opens"} up for someone else.`
          ) : refund ? (
            <>
              You&apos;ll get <strong>{formatPrice(refund)}</strong> back to your card.
            </>
          ) : (
            <>
              <strong>No refund.</strong> It starts in less than {REFUND_HOURS} hours. You can still
              free your {many ? "spots" : "spot"} for someone else.
            </>
          )}
        </p>
        <div className="el-cancel__actions">
          <button type="button" className="el-org__btn" onClick={close}>
            Keep {noun}
          </button>
          <button
            type="button"
            className="el-details__cta"
            onClick={() => {
              onConfirm();
              close();
            }}
          >
            Cancel {noun}
          </button>
        </div>
        {refund > 0 && <p className="el-pay__demo">Demo. No real money moves.</p>}
      </div>
    </dialog>
  );
}
