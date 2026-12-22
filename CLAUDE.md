# Eventloop

Web app for discovering small local events (by interest, mood, AI-style search). Demo/portfolio project. No backend: everything is demo state in localStorage/sessionStorage. Do not add real auth, payments or a backend unless explicitly asked.

## Stack
- Next.js (app router), React 19, TypeScript (strict), Tailwind 4, shadcn/ui, lucide-react
- Package manager: npm (use `npm install`, `npm run dev`, `npm run build`). The user is on Windows.

## Structure
- `app/` routes and global CSS (`explore.css`, `eventloop-polish.css`, `details.css`, ...)
- `components/explore-screen.tsx` Explore (title, days, search, vibes, results), `components/filter-panel.tsx` its Filters panel, `components/explore-filters.ts` the filter logic; `components/eventloop-screen.tsx` is only the Saved page now
- `components/event-data.ts` event type, demo events, helpers (`eventDate`, `eventPrice`, `eventLocation`, saved events)
- Other screens: event details, checkout/payment, booking success, auth, onboarding, organizer dashboard / my events / create event

## Rules for working here
- Work in small, separate tasks. One task = one logical change. Explain in 2-3 sentences what you changed and which files.
- Before finishing a task, run `npm run build` and fix errors you introduced.
- Do not rewrite or reorganize files that are not part of the task.
- Pilot city is Madrid; the target audience is students. All app text is in ENGLISH, no exceptions (UI, placeholders, empty states, demo data).
- Demo events are in Madrid: made-up venue names, real neighbourhoods (Malasaña, Lavapiés, La Latina, Chueca, Retiro, Chamberí). Prices in euros (€), "Free" for free events. Times in 24h format. Do not show distance in km.
- Copy tone: lively, cool, assertive and inviting. Short sentences, address the user directly, no corporate phrasing. Examples: "Tonight in Madrid", "What's your vibe?", "Pick of the night", "Quiet night. Tomorrow is packed."
- Visual direction: soft and light. Almost white page (`--color-page`), white cards with a very soft shadow and no beige edges, heavy (800) titles, ink buttons, neutral greys. Colour only on small areas; the one exception is the very light pink bubble around "Going alone tonight?". No purple, no emoji in headings, no gradients on buttons, no handwriting or drawn strokes. A photo in a white frame with a sheet askew behind it: only on the event page. Text contrast at least 4.5:1.
- Font: Urbanist everywhere (--font-sans).
- Explore header: one title that follows the picked time ("Tonight in Madrid", "This weekend in Madrid"). Under it the days as text with an underline (Tonight / Tomorrow / Weekend / Pick a date, "Today" before 17:00). The calendar (`components/date-picker.tsx`) offers only days with events, plus "Any date", then search + Filters, then the vibes. No card, no illustration.
- Shapes: pills ONLY for the vibes and small tags. Fields, buttons and the choices in the Filters panel have 12px corners.
- Peach (--color-live) ONLY for "In 20 min" (events starting within the hour) and the when/where icons on the event page. Pink (--color-solo) ONLY for "Host introduces you": the tag, the "Meet Sara at 19:45" row on a card and the meet-up box. Both are backgrounds with ink text, never text colours.
- Every event is open to people who come alone; never write copy that suggests otherwise (no "Solo-friendly"). The tag says what the host does: "Host introduces you" = the host is at a named spot 15 minutes early and introduces the people who came alone to each other. Only for events up to 30 people. Guests can tick "I'm coming alone" when booking; other guests never see that (`components/meet-up.tsx`, `meetUp` in `event-data.ts`).
- Explore order: title and days, search + Filters, vibes, "Going alone tonight?" (a row of up to 3 normal cards with a host meet-up; hidden when there are none or when something is filtered), then the other events. An event is never in both.
- Event card: photo, title, time + neighbourhood, price, Save, and "Meet Sara at 19:45" when the host introduces people. Nothing else.
- Event page: title, "Coming alone?", "What you'll do", host; framed photo and facts on the right (peach icons = when and where, pink = people); title, price, Save and "Grab a spot" in a bar that floats at the bottom. A line without data is left out. "spots left" only from 10 down. Hosts, plans and numbers of the demo events live in `components/demo-details.ts`.
- Explore filters: time, search and five vibes are on the screen; "What are you into?", "Which barrio?", "Going alone?", Price and Language are in the Filters panel, in that order. No Timeline and no category row.
- Price is the strongest element on a card (bold, tabular numbers).
- All styles (colors, radii, fonts) go through tokens defined in one place, never hard-coded per component.
- Match the existing visual style (colors, radii, spacing in the CSS files). Reuse existing classes and components before adding new ones.
- Accessibility basics: real buttons/links, aria-labels on icon buttons, visible focus states.
- Never commit or push; the user reviews the diff and commits herself.
