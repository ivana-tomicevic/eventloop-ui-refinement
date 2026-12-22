"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { CATEGORIES } from "./vibes";
import {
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
 * Every choice applies at once; the button at the bottom shows how many events are left.
 */
export default function FilterPanel({
  open,
  onClose,
  filters,
  onChange,
  onClear,
  places,
  count,
}: {
  open: boolean;
  onClose: () => void;
  filters: ExploreFilters;
  onChange: (next: Partial<ExploreFilters>) => void;
  onClear: () => void;
  places: { name: string; count: number }[];
  count: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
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
            <legend>Going alone?</legend>
            <label className="ex-switch">
              <span>
                Host introduces you to people
                <small>Every event is open to solo guests. Here the host makes the first introductions.</small>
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
                key={p.id}
                pressed={filters.price === p.id}
                onClick={() => onChange({ price: filters.price === p.id ? "" : p.id })}
              >
                {p.label}
              </Choice>
            ))}
          </fieldset>
          <fieldset>
            <legend>Language</legend>
            {LANGUAGES.map((l) => (
              <Choice
                key={l.id}
                pressed={filters.language === l.id}
                onClick={() => onChange({ language: filters.language === l.id ? "" : l.id })}
              >
                {l.label}
              </Choice>
            ))}
          </fieldset>
        </div>
        <div className="ex-panel__foot">
          <button type="button" className="ex-text-button" onClick={onClear}>
            Clear all
          </button>
          <button type="button" className="ex-panel__show" aria-live="polite" onClick={onClose}>
            {count ? `Show ${count} ${count === 1 ? "event" : "events"}` : "No events. Loosen up a bit."}
          </button>
        </div>
      </div>
    </dialog>
  );
}
