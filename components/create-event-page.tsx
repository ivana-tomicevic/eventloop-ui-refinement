"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ChevronDown, ImagePlus } from "lucide-react";
import OrganizerNav from "./organizer-nav";
import EventCard from "./event-card";
import { CATEGORIES, NEIGHBOURHOODS } from "./vibes";
import { findEvent, saveEvent, type EventRecord } from "./event-data";
import { currentUserId } from "./auth";
import { isMine } from "./host";
import FieldError from "./field-error";

const MAX_PHOTO_BYTES = 1_500_000;
/** Same values the demo events use; shown on the card and on event details. */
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
};
const ORDER: Field[] = [
  "title",
  "category",
  "language",
  "date",
  "time",
  "venue",
  "neighbourhood",
  "price",
  "description",
  "image",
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
  if (!f.venue.trim()) e.venue = "Where is it happening?";
  if (!f.neighbourhood) e.neighbourhood = "Pick a neighbourhood.";
  if (!/^\d+([.,]\d{1,2})?$/.test(f.price.trim()))
    e.price = "Enter a price in euros. 0 means Free.";
  if (f.description.trim().length < 20)
    e.description = "Tell people what to expect (20+ characters).";
  if (!f.image) e.image = "Add a cover photo.";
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
  const idRef = useRef(`ev-${Date.now().toString(36)}`);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("edit");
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

  return (
    <main className="event-details-page">
      <OrganizerNav />
      <div className="el-org">
        <a className="el-details__map el-create__back" href="/organizer">
          <span aria-hidden="true">←</span> My events
        </a>
        <header className="el-create__head">
          <h1 className="el-create__title">
            {editing ? "Edit your event" : "Create an event"}
          </h1>
          <p className="el-create__lead">
            Four quick parts. Watch your card come together on the right.
          </p>
        </header>
        <div className="el-create">
          <form
            id="ev-form"
            className="el-create__form"
            onSubmit={submit("Published")}
            noValidate
          >
            <section
              className="el-create__section"
              aria-labelledby="ev-sec-basics"
            >
              <div className="el-create__section-head">
                <h2 id="ev-sec-basics">The basics</h2>
                <p>A clear name, the right category and the language people will hear.</p>
              </div>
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

              <fieldset
                className="el-create__fieldset"
                aria-describedby={
                  errors.category ? "ev-category-error" : undefined
                }
              >
                <legend>Category</legend>
                <div className="el-vibes__row el-create__vibes">
                  {CATEGORIES.map((v, i) => (
                    <button
                      type="button"
                      key={v.id}
                      id={i === 0 ? "ev-category" : undefined}
                      className={`el-vibe el-vibe--${v.tone}`}
                      aria-pressed={form.category === v.id}
                      onClick={() => set("category", v.id)}
                    >
                      <v.icon aria-hidden="true" />
                      {v.label}
                    </button>
                  ))}
                </div>
                {error("category")}
              </fieldset>

              <fieldset
                className="el-create__fieldset"
                aria-describedby={
                  errors.language ? "ev-language-error" : undefined
                }
              >
                <legend>Language</legend>
                <div className="el-vibes__row el-create__vibes">
                  {LANGUAGES.map((l, i) => (
                    <button
                      type="button"
                      key={l}
                      id={i === 0 ? "ev-language" : undefined}
                      className="el-vibe"
                      aria-pressed={form.language === l}
                      onClick={() => set("language", l)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                {error("language")}
              </fieldset>
            </section>

            <section
              className="el-create__section"
              aria-labelledby="ev-sec-when"
            >
              <div className="el-create__section-head">
                <h2 id="ev-sec-when">When &amp; where</h2>
                <p>Times are 24h. Pick the neighbourhood people search for.</p>
              </div>
              <div className="el-create__row">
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
                  Start time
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
              <div className="el-create__row">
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

            <section
              className="el-create__section"
              aria-labelledby="ev-sec-details"
            >
              <div className="el-create__section-head">
                <h2 id="ev-sec-details">Tickets &amp; details</h2>
                <p>Set a price and tell people why they should come.</p>
              </div>
              <label className="el-join__field el-create__price">
                Price
                <span className="el-create__affix">
                  <span aria-hidden="true">€</span>
                  <input
                    {...described("price")}
                    inputMode="decimal"
                    placeholder="12"
                    value={form.price}
                    onChange={(e) => set("price", e.target.value)}
                  />
                </span>
                {error("price") || (
                  <span className="el-join__hint">
                    {free ? "Shows as Free." : "Euros. 0 shows as Free."}
                  </span>
                )}
              </label>
              <label className="el-join__field">
                Description
                <textarea
                  {...described("description")}
                  rows={5}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="What's the vibe? Who should come?"
                />
                {error("description")}
              </label>
            </section>

            <section
              className="el-create__section"
              aria-labelledby="ev-sec-extra"
            >
              <div className="el-create__section-head">
                <h2 id="ev-sec-extra">Make it stand out</h2>
                <p>A good photo is the first thing people notice.</p>
              </div>
              <div className="el-join__field">
                <span id="ev-image-label">Cover photo</span>
                <label className="el-create__upload" htmlFor="ev-image">
                  <span className="el-create__upload-icon">
                    <ImagePlus aria-hidden="true" />
                  </span>
                  <span className="el-create__upload-text">
                    <strong>{form.image ? "Change photo" : "Add a photo"}</strong>
                    <span className="el-join__hint">
                      JPG, PNG or WebP, up to 1.5 MB
                    </span>
                  </span>
                </label>
                <input
                  {...described("image")}
                  className="sr-only"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-labelledby="ev-image-label"
                  onChange={(e) => onPhoto(e.target.files?.[0])}
                />
                {error("image")}
              </div>

              <label className="el-create__check">
                <input
                  type="checkbox"
                  checked={form.soloFriendly}
                  onChange={(e) => set("soloFriendly", e.target.checked)}
                />
                <span>
                  <strong>Welcome people coming alone</strong>
                  <span className="el-join__hint">
                    Guests can come on their own and meet people who share the
                    interest. Your event also shows in &ldquo;No plus-one
                    needed&rdquo;.
                  </span>
                </span>
              </label>
            </section>
          </form>

          <aside className="el-create__side" aria-label="Card preview">
            <div className="el-create__preview">
              <p className="el-create__eyebrow">Live preview</p>
              <EventCard event={preview} href={null} />
              <p className="el-join__hint">This is how it shows up on Explore.</p>
            </div>
            <div className="el-create__actions">
              <div role="alert">
                {saveFailed && (
                  <FieldError id="ev-save-error">
                    {"Couldn't save. Your browser storage is full."}
                  </FieldError>
                )}
              </div>
              <button
                type="submit"
                form="ev-form"
                className="el-details__cta el-create__publish"
              >
                Publish
              </button>
              <button
                type="button"
                className="el-org__btn el-create__draft"
                onClick={submit("Draft")}
              >
                Save draft
              </button>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
