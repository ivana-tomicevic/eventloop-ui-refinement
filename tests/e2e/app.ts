import { test as base, expect, type Page } from "@playwright/test";

/** Thursday 24 December 2026, 18:10 in Madrid: the demo events count from today, so every test sees the same evening. */
const NOW = new Date("2026-12-24T18:10:00+01:00");
export const EMAIL = "ana@example.com";

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.clock.setFixedTime(NOW);
    // Vercel's visitor counter only exists on Vercel.
    await page.route(/_vercel/, (route) => route.fulfill({ contentType: "text/javascript", body: "" }));
    const problems: string[] = [];
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("404")) problems.push(m.text());
    });
    await use(page);
    expect(problems, "errors in the browser console").toEqual([]);
  },
});
export { expect };

/** Fills the browser's storage once, before the first page opens. */
export async function seed(page: Page, data: Record<string, unknown>) {
  const entries = Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)] as const);
  await page.addInitScript((list) => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    for (const [key, value] of list) localStorage.setItem(key, value);
  }, entries);
}
export const member = {
  "eventloop-demo-accounts": { [EMAIL]: { name: "Ana Ruiz", lastRole: null } },
  "eventloop-demo-current": EMAIL,
  "eventloop-demo-user": "Ana",
};
export const host = {
  ...member,
  "eventloop-demo-role": "organizer",
  "eventloop-host-profiles": { [EMAIL]: { name: "Casa Ana", area: "Chueca" } },
};
export const hosted = {
  id: "h1",
  title: "Patio Poetry",
  start: "2026-12-27T19:00",
  venue: "Casa Ana",
  neighbourhood: "Chueca",
  price: "10",
  category: "learning",
  language: "English",
  summary: "Read one poem.",
  description: "Read one poem. Stay for the soup.",
  image: "/photos/events/literary-circle.jpg",
  status: "Published",
  ownerId: EMAIL,
};
export const ticket = (id: string, eventId: string | number, tickets: number, total: number, more = {}) => ({
  id,
  eventId: String(eventId),
  tickets,
  total,
  ownerId: EMAIL,
  confirmed: true,
  ...more,
});
