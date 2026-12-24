"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ChevronDown, ImagePlus } from "lucide-react";
import OrganizerNav from "./organizer-nav";
import EventCard from "./event-card";
import { CATEGORIES, NEIGHBOURHOODS } from "./vibes";
import { MEET_EARLY_MIN, MEET_MAX_PEOPLE, findEvent, saveEvent, type EventRecord } from "./event-data";
import { currentUserId } from "./auth";
import { isMine } from "./host";
import FieldError from "./field-error";

const MAX_PHOTO_BYTES = 1_500_000;
/** Same values the demo events use; shown on the card and on the event page. */
const LANGUAGES = ["English", "Spanish", "Spanish & English"];

type Form = {
  title: string;
  category: string;
  language: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm, 24h
  venue: string;
  neighbourhood: string;
  price: string; // euros, "0" = Free
  description: string;
  image: string; // data URL or /path
  soloFriendly: boolean;
  meetSpot: string; // where the host meets the people who come alone
  capacity: string; // how many people fit; asked only with soloFriendly
};
type Field = keyof Form;
type Errors = Partial<Record<Field, string>>;

const empty: Form = {
  title: "",
  category: "",
  language: "",
  date: "",
  time: "",
  venue: "",
  neighbourhood: "",
  price: "",
  description: "",
  image: "",
  soloFriendly: false,
  meetSpot: "",
  capacity: "",
};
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

const pad = (n: number) => String(n).padStart(2, "0");
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const priceNumber = (v: string) => Number(v.trim().replace(",", "."));

function validate(f: Form, publishing: boolean): Errors {
  const e: Errors = {};
  if (!f.title.trim()) e.title = "Give it a name.";
  if (!publishing) return e;
  if (!f.category) e.category = "Pick a category.";
  if (!f.language) e.language = "Pick the language people will hear.";
  if (!f.date) e.date = "Pick a date.";
  else if (f.date < today()) e.date = "Pick today or a later date.";
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.time))
    e.time = "Use 24h time, like 20:30.";
  else if (!e.date && new Date(`${f.date}T${f.time}`) <= new Date())
    e.time = "That time has passed. Pick a later one.";
  if (!f.venue.trim()) e.venue = "Where is it happening?";
  if (!f.neighbourhood) e.neighbourhood = "Pick a neighbourhood.";
  if (!/^\d+([.,]\d{1,2})?$/.test(f.price.trim()))
    e.price = "Enter a price in euros. 0 means Free.";
  if (f.description.trim().length < 20)
    e.description = "Tell people what to expect (20+ characters).";
  if (!f.image) e.image = "Add a cover photo.";
  if (f.soloFriendly) {
    const people = Number(f.capacity);
    if (!Number.isInteger(people) || people < 2) e.capacity = "How many people fit?";
    else if (people > MEET_MAX_PEOPLE)
      e.capacity = `Introductions work for up to ${MEET_MAX_PEOPLE} people. Switch this off for a bigger event.`;
    if (!f.meetSpot.trim()) e.meetSpot = "Where do you meet them?";
  }
  return e;
}

/** Turns the form into the same record Explore, details and checkout read. */
function toEvent(
  f: Form,
  id: string,
  status: "Published" | "Draft",
  base?: EventRecord,
): EventRecord {
  const price = f.price.trim() ? String(priceNumber(f.price)) : base?.price;
  return {
    ...base,
    id,
    title: f.title.trim() || "Untitled event",
    category: f.category || base?.category,
    language: f.language || base?.language,
    start: f.date && f.time ? `${f.date}T${f.time}` : base?.start,
    venue: f.venue.trim() || undefined,
    neighbourhood: f.neighbourhood || undefined,
    price: price && Number.isFinite(Number(price)) ? price : undefined,
    summary: f.description.trim().split(/(?<=[.!?])\s/)[0] || undefined,
    description: f.description.trim() || undefined,
    image: f.image || undefined,
    soloFriendly: f.soloFriendly || undefined,
    meetSpot: (f.soloFriendly && f.meetSpot.trim()) || undefined,
    capacity: f.soloFriendly ? Number(f.capacity) || undefined : base?.capacity,
    status,
    ownerId: base?.ownerId || currentUserId(),
    deleted: false,
  };
}

export default function CreateEventPage() {
  const [form, setForm] = useState<Form>(empty);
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
    const [date = "", time = ""] = (existing.start || "").split("T");
    setForm({
      title: existing.title || "",
      category: existing.category || "",
      language: existing.language || "",
      date,
      time: time.slice(0, 5),
      venue: existing.venue || existing.location || "",
      neighbourhood: existing.neighbourhood || "",
      price: existing.price ?? "",
      description: existing.description || existing.summary || "",
      image: existing.image || "",
      soloFriendly: Boolean(existing.soloFriendly),
      meetSpot: existing.meetSpot || "",
      capacity: existing.capacity ? String(existing.capacity) : "",
    });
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
              <button
                type="button"
                className="ex-text-button"
                onClick={submit("Draft")}
              >
                Save draft
              </button>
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
