# Eventloop

Web app for discovering small local events (by interest, mood, AI-style search). Demo/portfolio project. No backend: everything is demo state in localStorage/sessionStorage. Do not add real auth, payments or a backend unless explicitly asked.

## Stack
- Next.js (app router), React 19, TypeScript (strict), Tailwind 4, shadcn/ui, lucide-react
- Package manager: npm (use `npm install`, `npm run dev`, `npm run build`). The user is on Windows.

## Structure
- `app/` routes and global CSS (`explore.css`, `eventloop-polish.css`, `details.css`, ...)
- `components/explore-screen.tsx` Explore (title, days, search, vibes, results), `components/filter-panel.tsx` its Filters panel, `components/explore-filters.ts` the filter logic; `components/saved-screen.tsx` Saved
- `components/event-data.ts` event type, demo events, helpers (`eventDate`, `eventPrice`, `eventLocation`, saved events)
- Other screens: event details, checkout/payment, booking success, auth, onboarding, organizer dashboard / my events / create event

## Rules for working here
- Work in small, separate tasks. One task = one logical change. Explain in 2-3 sentences what you changed and which files.
- Before finishing a task, run `npm run build` and fix errors you introduced.
- Do not rewrite or reorganize files that are not part of the task.
- Pilot city is Madrid; the target audience is students. All app text is in ENGLISH, no exceptions (UI, placeholders, empty states, demo data).
- Demo events are in Madrid: made-up venue names, real neighbourhoods (Malasaña, Lavapiés, La Latina, Chueca, Retiro, Chamberí). Prices in euros (€), "Free" for free events. Times in 24h format. Do not show distance in km.
- Copy tone: lively, cool, assertive and inviting. Short sentences, address the user directly, no corporate phrasing. Examples: "Tonight in Madrid", "What's your vibe?", "Pick of the night", "Quiet night. Tomorrow is packed."
- Visual direction: light and calm. Light neutral grey page (`--color-page`, #f5f5f7; ecru, Cloud Dancer and a warm off-white were tried and dropped), white surfaces, black text, heavy (800) headings, ink buttons. Photos carry the colour; flat colour only on small areas. The one handwritten thing in the app is the Explore title (`--font-hand`, Caveat). No bright purple, no emoji in headings, no gradients except the dark shade under text on a photo, no drawn strokes. Text contrast at least 4.5:1.
- Font: Urbanist everywhere (--font-sans).
- Explore header: the search is a white pill in the navbar (phones: a round button that opens over the navbar). One handwritten title that follows the picked time ("Tonight in Madrid", "This weekend in Madrid"), with the days next to it as text (Tonight / Tomorrow / Weekend / Pick a date, "Today" before 17:00), the picked one underlined in wine. The calendar (`components/date-picker.tsx`) offers only days with events, plus "Any date". Then one row: the vibes, with Filters at the end (phones: Filters first).
- Shapes: on Explore the vibes, Filters, search, "See all" and Sign up are pills, and so are small tags. Fields, buttons on other pages and the choices in the Filters panel have 12px corners.
- Colours come from Ivana's moodboard, on small areas only. Buttons ("See all", "Grab a spot") and selected filters are BLACK with white letters; Sign up and the arrows on the big photo are WHITE with black. Dusty rose (`--color-solo`, a greyed, dirty rose, never candy pink) = people: "Host introduces you", the meet-up box, the avatar, the going circles, and in its pale form the "Coming alone?" box; letters on it are plum. Plum (`--color-plum`) = the "Reminder" pill, with rose letters. Mustard (`--color-live`) ONLY for time ("In 20 min"), with plum letters; never white on mustard (1.9:1). Wine (`--color-picked`) ONLY for the line under the picked day and the dot on Saved. Text over photos is white (`--color-on-photo`).
- Every event is open to people who come alone; never write copy that suggests otherwise (no "Solo-friendly"). The tag says what the host does: "Host introduces you" = the host is at a named spot 15 minutes early and introduces the people who came alone to each other. Only for events up to 30 people. Guests can tick "I'm coming alone" when booking; other guests never see that (`components/meet-up.tsx`, `meetUp` in `event-data.ts`).
- Explore order: title and days, vibes + Filters, "No plus-one needed" (`components/plus-one.tsx`: heading, one sentence and "See all" on the left, centred against the photo, up to 4 events with a host meet-up as one large photo at a time on the right; hidden when there are none or when something is filtered), then the other events, four in a row (phones: two). "See all" opens all such events on any date. The section tells people they are welcome without bringing anyone; keep it to one sentence, no steps and no colour. An event is never in both.
- Event card: no box, the photo is the card. On the photo: "In 20 min", Save (top right, a bare white bookmark, never in a circle or box; filled = saved) and the language over a dark shade (only when the event has one). Under it: title, time + venue, then "17 going" with three circles (`components/going.tsx`) and the price. No barrio, nothing else. On photos the language is a short code ("ES · EN", `components/language-code.tsx`); the event page writes it out. Explore and Saved go almost edge to edge (`--wide-max-width`). Only the organizer's cards sit in a white box.
- Reminders (`components/reminders.tsx`): saving or booking sets one, there is no second switch. No bell and no notification list, Saved already is that page. While something starts within 3 hours, Explore shows one white strip with black text for the next event ("Reminder", "Wine & Tapas Crawl starts in 20 min", then time and venue; no photo; it can be closed) and "Saved" in the navbar gets a wine dot (phones: a bookmark icon). Only inside the app: no push or email, and never claim otherwise.
- Saved: heavy "Saved" title, no search or filters. Groups Tonight / Coming up / Already over (grey photos), soonest first, same cards as Explore. Taking one off shows "Removed ... Undo" at the bottom.
- Event page: two columns. Left: title, host, about, "Coming alone?", "What to expect" (one short paragraph, never numbered steps), host. Right: ONE ticket, photo with Save on it, a tear line with notches, then label over value (When, Where, Who, Language). No icons, no coloured tiles, no framed photo. Everything in one column was tried and rejected. Title, price and "Grab a spot" in a pill that floats at the bottom. A line without data is left out. "spots left" only from 10 down. The "I'm coming alone" tick is in checkout, only for one spot and only when the host does the introductions; the host meets them 15 minutes early and finds them a spot. Hosts, plans and numbers of the demo events live in `components/demo-details.ts`.
- Explore filters: time, search and five vibes are on the screen; "What are you into?", "Which barrio?", "No plus-one needed", Price and Language are in the Filters panel, in that order. No Timeline and no category row.
- Price is the strongest element on a card (bold, tabular numbers).
- All styles (colors, radii, fonts) go through tokens defined in one place, never hard-coded per component.
- Match the existing visual style (colors, radii, spacing in the CSS files). Reuse existing classes and components before adding new ones.
- Accessibility basics: real buttons/links, aria-labels on icon buttons, visible focus states.
- Never commit or push; the user reviews the diff and commits herself.
