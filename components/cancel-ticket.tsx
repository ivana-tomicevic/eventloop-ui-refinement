"use client";
import { useEffect, useRef, useState } from "react";
import { CircleCheck } from "lucide-react";
import { eventDate, formatPrice, type EventRecord } from "./event-data";
import type { Booking } from "./booking";
import { REFUND_HOURS } from "./refund";

/**
 * "Cancel your ticket?": says what comes back before anything happens. A native modal <dialog>, like
 * Filters: focus stays inside, Escape closes it and focus returns to the button.
 * The refund is fixed when it opens, so nobody gets less than they were told.
 * Afterwards the same window says that it worked and what comes back, until "Done".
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
  /** Returns false when it could not be cancelled; the page then says why. */
  onConfirm: () => boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const doneButton = useRef<HTMLButtonElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  // The pressed button is gone, so focus moves on; the window's new title and text are read out with it.
  useEffect(() => {
    if (done) doneButton.current?.focus();
  }, [done]);
  const close = () => dialog.current?.close();
  const many = booking.tickets > 1;
  const noun = many ? "tickets" : "ticket";
  const spots = many ? "spots are" : "spot is";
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
      <div className={"el-cancel__box" + (done ? " el-cancel__box--done" : "")}>
        {done && <CircleCheck className="el-cancel__check" aria-hidden="true" />}
        <h2 id="cancel-title">
          {done
            ? `Your ${many ? "tickets are" : "ticket is"} cancelled.`
            : `Cancel your ${many ? `${booking.tickets} tickets` : "ticket"}?`}
        </h2>
        <p className="el-cancel__event">
          {event.title}
          <span>{eventDate(event)}</span>
        </p>
        <p id="cancel-text">
          {done ? (
            refund ? (
              <>
                Your refund of <strong>{formatPrice(refund)}</strong> is on its way back to your card.
              </>
            ) : (
              `Your ${spots} free for someone else.${booking.free ? "" : " No refund this time."}`
            )
          ) : booking.free ? (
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
        {done ? (
          <button type="button" className="el-details__cta" ref={doneButton} aria-describedby="cancel-title cancel-text" onClick={close}>
            Done
          </button>
        ) : (
          <div className="el-cancel__actions">
            <button type="button" className="el-org__btn" onClick={close}>
              Keep {noun}
            </button>
            <button
              type="button"
              className="el-details__cta"
              onClick={() => {
                if (onConfirm()) setDone(true);
                else close();
              }}
            >
              Cancel {noun}
            </button>
          </div>
        )}
        {refund > 0 && <p className="el-pay__demo">Demo. No real money moves.</p>}
      </div>
    </dialog>
  );
}
