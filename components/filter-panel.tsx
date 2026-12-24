"use client";
import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { CATEGORIES } from "./vibes";
import {
  EXPLORE_VIBES,
  LANGUAGES,
  PRICES,
  type ExploreFilters,
} from "./explore-filters";

function Choice({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" className="ex-chip ex-chip--box" aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  );
}
const flip = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

/**
 * Explore's filters: a side panel on desktop, a bottom sheet on phones (app/explore-screen.css).
 * A native modal <dialog>, so focus stays inside, Escape closes it and focus returns to the button.
 * Every choice applies at once; the button at the bottom shows how many events are left. With none
 * left it says why and does the one thing that brings events back, like the empty state on Explore.
 * The vibes live on the screen; a picked one also shows here, because it narrows the count too.
 */
export default function FilterPanel({
  open,
  onClose,
  filters,
  onChange,
  onClear,
  places,
  count,
  wayOut,
}: {
  open: boolean;
  onClose: () => void;
  filters: ExploreFilters;
  onChange: (next: Partial<ExploreFilters>) => void;
  onClear: () => void;
  places: { name: string; count: number }[];
  count: number;
  /** Nothing left: why, and one tap that helps ("Try any price"). Null while there are events. */
  wayOut: { title: string; label?: string; go?: () => void } | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  /** The vibe that was on when the panel opened. It stays in view after a tap, so it can go back on. */
  const [vibeId, setVibeId] = useState("");
  useEffect(() => {
    if (open) setVibeId(filters.vibe);
    // Only the moment of opening counts.
  }, [open]);
  const vibe = EXPLORE_VIBES.find((v) => v.id === vibeId);
  return (
    <dialog
      ref={dialog}
      className="ex-panel"
      aria-labelledby="filters-title"
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog itself.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ex-panel__box">
        <div className="ex-panel__head">
          <h2 id="filters-title">Filters</h2>
          <button type="button" className="ex-panel__close" aria-label="Close filters" onClick={onClose}>
            <X aria-hidden="true" />
          </button>
        </div>
        <div className="ex-panel__body">
          {vibe && (
            <fieldset>
              <legend>Your vibe</legend>
              <Choice
                pressed={filters.vibe === vibe.id}
                onClick={() => onChange({ vibe: filters.vibe ? "" : vibe.id })}
              >
                {vibe.label}
              </Choice>
            </fieldset>
          )}
          <fieldset>
            <legend>What are you into?</legend>
            {CATEGORIES.map((c) => (
              <Choice
                key={c.id}
                pressed={filters.what.includes(c.id)}
                onClick={() => onChange({ what: flip(filters.what, c.id) })}
              >
                {c.label}
              </Choice>
            ))}
          </fieldset>
          {places.length > 0 && (
            <fieldset>
              <legend>Which barrio?</legend>
              {places.map((p) => (
                <Choice
                  key={p.name}
                  pressed={filters.where.includes(p.name)}
                  onClick={() => onChange({ where: flip(filters.where, p.name) })}
                >
                  {p.name} <span className="ex-chip__count">{p.count}</span>
                </Choice>
              ))}
            </fieldset>
          )}
          <fieldset>
            <legend>No plus-one needed</legend>
            <label className="ex-switch">
              <span>
                Host introduces you to people
                <small>Every event is open to solo guests. Here the host meets you 15 minutes early.</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={filters.solo}
                onChange={(e) => onChange({ solo: e.target.checked })}
              />
            </label>
          </fieldset>
          <fieldset>
            <legend>Price</legend>
            {PRICES.map((p) => (
              <Choice
                key={p.id || "any"}
                pressed={filters.price === p.id}
                onClick={() => onChange({ price: p.id })}
              >
                {p.label}
              </Choice>
            ))}
          </fieldset>
          <fieldset>
            <legend>Language</legend>
            {LANGUAGES.map((l) => (
              <Choice
                key={l.id || "any"}
                pressed={filters.language === l.id}
                onClick={() => onChange({ language: l.id })}
              >
                {l.label}
              </Choice>
            ))}
          </fieldset>
        </div>
        <div className="ex-panel__foot">
          <p className="ex-panel__none" role="status">
            {wayOut?.title}
          </p>
          <button type="button" className="ex-text-button" onClick={onClear}>
            Clear all
          </button>
          <button type="button" className="ex-panel__show" aria-live="polite" onClick={wayOut?.go || onClose}>
            {wayOut ? wayOut.label || "Close" : `Show ${count} ${count === 1 ? "event" : "events"}`}
          </button>
        </div>
      </div>
    </dialog>
  );
}
