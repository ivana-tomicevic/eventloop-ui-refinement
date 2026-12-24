import { EMAIL, expect, host, hosted, seed, test, ticket } from "./app";

test("a new host publishes an event and it shows on Explore", async ({ page }) => {
  await page.goto("/auth?host=1");
  await page.getByRole("button", { name: /Continue with Google/ }).click();
  await page.getByLabel("Who's hosting?").fill("Casa Ana");
  await page.getByRole("button", { name: "Chueca" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Create your first event" })).toBeVisible();

  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Give it a name.")).toBeVisible();

  await page.getByLabel("Cover photo").setInputFiles("public/photos/events/tapas-table.jpg");
  await page.getByLabel("Title").fill("Patio Jazz");
  await page.getByRole("button", { name: "Music" }).click();
  await page.getByLabel("Description").fill("Two sets on the patio. Bring a scarf.");
  await page.getByLabel("Date").fill("2026-12-24");
  await page.getByLabel("Starts at").fill("2130");
  await page.getByLabel("Venue").fill("Casa Ana");
  await page.getByLabel("Neighbourhood").selectOption("Chueca");
  await page.getByLabel("Price in euros").fill("7.5");
  await page.getByRole("button", { name: "English", exact: true }).click();
  await page.getByRole("switch").check();
  await page.getByLabel("How many people fit?").fill("2");
  await page.getByLabel("Where do you meet?").fill("By the bar");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published. It's live on Explore.")).toBeVisible();

  await page.goto("/?q=patio");
  await page.getByRole("link", { name: /Patio Jazz/ }).click();
  await expect(page.getByText("Casa Ana will meet you at 21:15, by the bar.")).toBeVisible();
  await expect(page.getByText("€7.50")).toBeVisible();
  await expect(page.getByText("2 spots left")).toBeVisible();
});

test("an event made by a host sells out", async ({ page }) => {
  await seed(page, {
    ...host,
    "eventloop-events": [{ ...hosted, capacity: 2 }],
    "eventloop-demo-tickets": [ticket("t", "h1", 2, 20)],
  });
  await page.goto("/events/h1");
  await expect(page.getByRole("button", { name: "Sold out" })).toBeDisabled();
  await page.goto("/checkout?event=h1");
  await expect(page.getByRole("heading", { name: "Booking is closed." })).toBeVisible();
});

test("an unfinished draft can't go live", async ({ page }) => {
  await seed(page, {
    ...host,
    "eventloop-events": [{ id: "d", title: "Soup Swap", status: "Draft", ownerId: EMAIL }],
  });
  await page.goto("/organizer");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByRole("heading", { name: "Edit your event" })).toBeVisible();
  await expect(page.getByText("Pick a date.")).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Soup Swap");
});

test("a finished draft goes live in one tap, and back", async ({ page }) => {
  await seed(page, { ...host, "eventloop-events": [{ ...hosted, status: "Draft" }] });
  await page.goto("/organizer");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Patio Poetry is live on Explore.")).toBeVisible();
  await page.getByRole("button", { name: "More actions for Patio Poetry" }).click();
  await page.getByRole("button", { name: "Move to drafts" }).click();
  await expect(page.getByText("Patio Poetry is back in drafts.")).toBeVisible();
});

test("an event with sold tickets can't become a draft; deleting it refunds everyone", async ({ page }) => {
  await seed(page, {
    ...host,
    "eventloop-events": [hosted],
    "eventloop-demo-tickets": [ticket("t", "h1", 2, 20)],
  });
  await page.goto("/organizer/create?edit=h1");
  await expect(page.getByLabel("Title")).toHaveValue("Patio Poetry");
  await expect(page.getByRole("button", { name: "Save draft" })).toHaveCount(0);

  await page.goto("/organizer");
  await page.getByRole("button", { name: "More actions for Patio Poetry" }).click();
  await expect(page.getByRole("button", { name: "Move to drafts" })).toHaveCount(0);
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Delete and cancel 2 tickets?")).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText(/Everyone who booked gets a full refund/)).toBeVisible();

  await page.goto("/my-tickets");
  await expect(page.getByText("The host cancelled this event.")).toBeVisible();
  await expect(page.getByText("€20 refund on its way")).toBeVisible();
});
