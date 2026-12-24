"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ChevronDown, ImagePlus } from "lucide-react";
import OrganizerNav from "./organizer-nav";
import EventCard from "./event-card";
import { CATEGORIES, NEIGHBOURHOODS } from "./vibes";
import {
  MEET_EARLY_MIN,
  MEET_MAX_PEOPLE,
  findEvent,
  hasUpcomingTickets,
  saveEvent,
  type EventRecord,
} from "./event-data";
import {
  EMPTY_FORM,
  priceNumber,
  toEvent,
  toForm,
  today,
  validate,
  type Errors,
  type Field,
  type Form,
} from "./event-form";
import { isMine } from "./host";
import FieldError from "./field-error";

const MAX_PHOTO_BYTES = 1_500_000;
/** Same values the demo events use; shown on the card and on the event page. */
const LANGUAGES = ["English", "Spanish", "Spanish & English"];

const ORDER: Field[] = [
  "image",
  "title",
  "category",
  "description",
  "date",
  "time",
  "venue",
  "neighbourhood",
  "price",
  "language",
  "capacity",
  "meetSpot",
];

export default function CreateEventPage() {
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [errors, setErrors] = useState<Errors>({});
  const [saveFailed, setSaveFailed] = useState(false);
  const [editing, setEditing] = useState<EventRecord | null>(null);
  /** ?first=1: right after the host profile */
  const [first, setFirst] = useState(false);
  const idRef = useRef(`ev-${Date.now().toString(36)}`);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setFirst(q.get("first") === "1");
    const id = q.get("edit");
    // Only your own events can be edited (not the demo host's).
    const found = id ? findEvent(id) : undefined;
    const existing = found && isMine(found) ? found : undefined;
    if (!existing) return;
    idRef.current = String(existing.id);
    setEditing(existing);
    const filled = toForm(existing);
    setForm(filled);
    // "Publish" on a draft that isn't finished opens it here, with what is still missing.
    if (q.get("publish") === "1") setErrors(validate(filled, true));
  }, []);

  const set = <K extends Field>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const preview = useMemo(
    () => ({
      ...toEvent(form, "preview", "Draft", editing ?? undefined),
      title: form.title.trim() || "Your event title",
      venue: form.venue.trim() || "Venue",
      neighbourhood: form.neighbourhood || "Neighbourhood",
      // Neutral placeholder until a photo is added (not another event's photo)
      image: form.image || "/photos/cover-placeholder.svg",
    }),
    [form, editing],
  );

  const submit = (status: "Published" | "Draft") => (e?: FormEvent) => {
    e?.preventDefault();
    const found = validate(form, status === "Published");
    setErrors(found);
    const first = ORDER.find((k) => found[k]);
    if (first) {
      document.getElementById(`ev-${first}`)?.focus();
      return;
    }
    const ok = saveEvent(
      toEvent(form, idRef.current, status, editing ?? undefined),
    );
    setSaveFailed(!ok);
    if (!ok) return;
    window.location.assign(
      `/organizer/events?${status === "Published" ? "published" : "saved"}=${encodeURIComponent(idRef.current)}`,
    );
  };

  const onPhoto = (file?: File) => {
    if (!file) return;
    if (file.size > MAX_PHOTO_BYTES) {
      setErrors((e) => ({ ...e, image: "Photo must be under 1.5 MB." }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => set("image", String(reader.result));
    reader.readAsDataURL(file);
  };

  // Shared props for a field with an inline error under it.
  const described = (k: Field) => ({
    id: `ev-${k}`,
    "aria-invalid": Boolean(errors[k]),
    "aria-describedby": errors[k] ? `ev-${k}-error` : undefined,
  });
  const error = (k: Field) =>
    errors[k] ? (
      <FieldError id={`ev-${k}-error`}>{errors[k]}</FieldError>
    ) : null;
  const free = form.price.trim() !== "" && priceNumber(form.price) === 0;

  /** One choice out of a few, as boxes: category and language. */
  const choices = (
    key: "category" | "language",
    legend: string,
    options: { id: string; label: string }[],
  ) => (
    <fieldset
      className="el-create__choices"
      aria-describedby={errors[key] ? `ev-${key}-error` : undefined}
    >
      <legend>{legend}</legend>
      {options.map((o, i) => (
        <button
          type="button"
          key={o.id}
          id={i === 0 ? `ev-${key}` : undefined}
          className="ex-chip ex-chip--box"
          aria-pressed={form[key] === o.id}
          onClick={() => set(key, o.id)}
        >
          {o.label}
        </button>
      ))}
      {error(key)}
    </fieldset>
  );

  return (
    <main className="event-details-page">
      <OrganizerNav />
      <div className="el-org">
        <a className="el-details__map el-create__back" href="/organizer">
          {first ? (
            "Skip for now"
          ) : (
            <>
              <span aria-hidden="true">←</span> My events
            </>
          )}
        </a>
        <h1 className="el-create__title">
          {editing
            ? "Edit your event"
            : first
              ? "Create your first event"
              : "Create an event"}
        </h1>
        <form className="el-create" onSubmit={submit("Published")} noValidate>
          {/* The card people see on Explore. The photo is added right on it, the rest fills in while you type. */}
          <section className="el-create__card" aria-labelledby="create-card">
            <h2 id="create-card" className="sr-only">
              Your card on Explore
            </h2>
            <div
              className={
                "el-join__field el-create__photo" +
                (preview.price ? "" : " el-create__photo--no-price")
              }
            >
              <EventCard event={preview} href={null} />
              <input
                {...described("image")}
                className="sr-only"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-label="Cover photo"
                onChange={(e) => onPhoto(e.target.files?.[0])}
              />
              <label
                className={
                  "el-create__drop" + (form.image ? " el-create__drop--filled" : "")
                }
                htmlFor="ev-image"
              >
                {form.image ? (
                  <span>Change photo</span>
                ) : (
                  <>
                    <ImagePlus aria-hidden="true" />
                    Add a cover photo
                    <small>JPG, PNG or WebP, up to 1.5 MB</small>
                  </>
                )}
              </label>
            </div>
            {error("image")}
            <p className="el-create__note">This is your card on Explore.</p>
          </section>

          <div className="el-create__fields">
            <section aria-labelledby="create-what">
              <h2 id="create-what">What&apos;s the plan?</h2>
              <label className="el-join__field">
                Title
                <input
                  {...described("title")}
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  placeholder="Rooftop Salsa Night"
                  maxLength={60}
                />
                {error("title")}
              </label>
              {choices("category", "Category", CATEGORIES)}
              <label className="el-join__field">
                Description
                <textarea
                  {...described("description")}
                  rows={4}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="What happens, and who should come?"
                />
                {error("description")}
              </label>
            </section>

            <section aria-labelledby="create-when">
              <h2 id="create-when">When and where?</h2>
              <div className="el-pay__row">
                <label className="el-join__field">
                  Date
                  <input
                    {...described("date")}
                    type="date"
                    min={today()}
                    value={form.date}
                    onChange={(e) => set("date", e.target.value)}
                  />
                  {error("date")}
                </label>
                <label className="el-join__field">
                  Starts at
                  <input
                    {...described("time")}
                    inputMode="numeric"
                    placeholder="20:30"
                    maxLength={5}
                    value={form.time}
                    onChange={(e) => {
                      const d = e.target.value.replace(/\D/g, "").slice(0, 4);
                      set(
                        "time",
                        d.length > 2 ? `${d.slice(0, 2)}:${d.slice(2)}` : d,
                      );
                    }}
                  />
                  {error("time")}
                </label>
              </div>
              <div className="el-pay__row">
                <label className="el-join__field">
                  Venue
                  <input
                    {...described("venue")}
                    value={form.venue}
                    onChange={(e) => set("venue", e.target.value)}
                    placeholder="Terraza Lumen"
                  />
                  {error("venue")}
                </label>
                <label className="el-join__field">
                  Neighbourhood
                  <span className="el-join__select">
                    <select
                      {...described("neighbourhood")}
                      value={form.neighbourhood}
                      onChange={(e) => set("neighbourhood", e.target.value)}
                    >
                      <option value="">Choose…</option>
                      {NEIGHBOURHOODS.map((n) => (
                        <option key={n}>{n}</option>
                      ))}
                    </select>
                    <ChevronDown aria-hidden="true" />
                  </span>
                  {error("neighbourhood")}
                </label>
              </div>
            </section>

            <section aria-labelledby="create-know">
              <h2 id="create-know">Good to know</h2>
              <div className="el-pay__row">
                <label className="el-join__field">
                  Price in euros
                  <input
                    {...described("price")}
                    inputMode="decimal"
                    placeholder="12"
                    value={form.price}
                    onChange={(e) => set("price", e.target.value)}
                  />
                  {error("price") || (
                    <span className="el-join__hint">
                      {free ? "Shows as Free." : "0 shows as Free."}
                    </span>
                  )}
                </label>
              </div>
              {choices(
                "language",
                "Language",
                LANGUAGES.map((l) => ({ id: l, label: l })),
              )}
              <label className="ex-switch">
                <span>
                  <strong>I introduce people who come alone</strong>
                  <small>
                    Be there {MEET_EARLY_MIN} minutes early and introduce them to each
                    other. For up to {MEET_MAX_PEOPLE} people.
                  </small>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={form.soloFriendly}
                  onChange={(e) => set("soloFriendly", e.target.checked)}
                />
              </label>
              {form.soloFriendly && (
                <div className="el-pay__row">
                  <label className="el-join__field">
                    How many people fit?
                    <input
                      {...described("capacity")}
                      inputMode="numeric"
                      placeholder="20"
                      value={form.capacity}
                      onChange={(e) =>
                        set("capacity", e.target.value.replace(/\D/g, ""))
                      }
                    />
                    {error("capacity")}
                  </label>
                  <label className="el-join__field">
                    Where do you meet?
                    <input
                      {...described("meetSpot")}
                      placeholder="By the bar"
                      value={form.meetSpot}
                      onChange={(e) => set("meetSpot", e.target.value)}
                    />
                    {error("meetSpot")}
                  </label>
                </div>
              )}
            </section>

            <div role="alert">
              {saveFailed && (
                <FieldError id="ev-save-error">
                  {"Couldn't save. Your browser storage is full."}
                </FieldError>
              )}
            </div>
            <div className="el-create__actions">
              {/* Not once tickets are sold: a draft would leave those guests with a ticket to nowhere. */}
              {!(editing && hasUpcomingTickets(editing)) && (
                <button
                  type="button"
                  className="ex-text-button"
                  onClick={submit("Draft")}
                >
                  Save draft
                </button>
              )}
              <button type="submit" className="el-details__cta el-create__publish">
                Publish
              </button>
            </div>
          </div>
        </form>
      </div>
    </main>
  );
}
