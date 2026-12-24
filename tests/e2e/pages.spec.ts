import AxeBuilder from "@axe-core/playwright";
import { EMAIL, expect, host, hosted, seed, test, ticket } from "./app";

/** Every page: no errors, one main heading, nothing scrolls sideways, all photos load, and axe finds nothing. */
const everything = {
  ...host,
  "eventloop-events": [hosted, { id: "h2", title: "Soup Swap", status: "Draft", ownerId: EMAIL }],
  "eventloop-saved": ["0", "15", "2", "11"],
  "eventloop-demo-tickets": [
    ticket("a", 0, 1, 12),
    ticket("b", 1, 1, 0, { alone: true }),
    ticket("c", 5, 1, 25, { cancelled: { by: "guest", refund: 25 } }),
    ticket("d", "h1", 2, 20),
  ],
  "eventloop-demo-order": ticket("a", 0, 1, 12),
};
const guestPages = [
  "/",
  "/?when=all&solo=1",
  "/?q=jazz",
  "/?where=Retiro&price=low",
  "/events/15",
  "/events/none",
  "/saved",
  "/my-tickets",
  "/auth?mode=signup",
  "/auth?mode=login",
  "/no-such-page",
];
const memberPages = [
  "/",
  "/events/h1",
  "/events/h2",
  "/saved",
  "/my-tickets",
  "/checkout?event=0",
  "/checkout?event=1",
  "/checkout?event=11",
  "/checkout/payment?event=0&tickets=2",
  "/checkout/payment",
  "/booking/success?event=0",
  "/booking/success",
  "/organizer",
  "/organizer/create",
  "/organizer/create?edit=h1",
  "/organizer/setup?edit=1",
  "/organizer/analytics",
];
const visits = [
  ...guestPages.map((path) => ({ who: "guest", path, data: {} })),
  ...memberPages.map((path) => ({ who: "member", path, data: everything })),
];

for (const { who, path, data } of visits)
  test(`${who} ${path}`, async ({ page }) => {
    await seed(page, data);
    await page.goto(path);
    await expect(page.getByText("Loading…")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveCount(1);
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(sideways, "sideways scroll in px").toBeLessThanOrEqual(0);
    const missing = await page.evaluate(async () => {
      const photos = [...document.images];
      for (const photo of photos) photo.loading = "eager";
      await Promise.all(photos.map((photo) => photo.decode().catch(() => {})));
      return photos.filter((photo) => !photo.naturalWidth).map((photo) => photo.src);
    });
    expect(missing, "photos that didn't load").toEqual([]);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  });

test("the old sign up links still lead somewhere", async ({ page }) => {
  for (const path of ["/welcome", "/onboarding", "/onboarding/done", "/all-set"]) {
    await page.goto(path);
    await expect(page).toHaveURL((url) => url.pathname === "/");
  }
});
