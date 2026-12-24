import type { Page } from "@playwright/test";
import { expect, member, seed, test, ticket } from "./app";

async function payWithCard(page: Page, button: string) {
  await page.getByLabel("Card number").fill("4242424242424242");
  await page.getByLabel("Expiry").fill("1228");
  await page.getByLabel("CVC").fill("123");
  await page.getByRole("button", { name: button }).click();
}

test("a new guest buys tickets and cancels them for a full refund", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Late Jazz in the Basement/ }).click();
  await page.getByRole("link", { name: "Grab a spot" }).click();

  // Sign up on the way, and land on the booking itself
  await expect(page.getByText("Sign up to get your ticket.")).toBeVisible();
  await page.getByLabel("Name").fill("Ana Ruiz");
  await page.getByLabel("Email").fill("ana@example.com");
  await page.getByRole("textbox", { name: "Password" }).fill("secret1");
  await page.locator("form").getByRole("button", { name: "Sign up" }).click();

  await expect(page.getByRole("heading", { name: "Get your tickets" })).toBeVisible();
  await page.getByRole("button", { name: "One ticket more" }).click();
  await expect(page.getByText("€24")).toBeVisible();
  await expect(page.getByText("Free cancellation until 18:30")).toBeVisible();
  await page.getByRole("button", { name: "Continue to payment" }).click();

  await page.getByRole("button", { name: "Pay €24" }).click();
  await expect(page.getByText("Enter all 16 digits.")).toBeVisible();
  await payWithCard(page, "Pay €24");

  await expect(page.getByRole("heading", { name: "You're in." })).toBeVisible();
  await page.getByRole("link", { name: "See my tickets" }).click();
  await page.getByRole("button", { name: "Cancel tickets for Late Jazz" }).click();
  const box = page.getByRole("dialog");
  await expect(box).toContainText("You'll get €24 back to your card.");
  await box.getByRole("button", { name: "Cancel tickets" }).click();
  await expect(box).toContainText("Your tickets are cancelled.");
  await expect(box).toContainText("Your refund of €24 is on its way back to your card.");
  await box.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("€24 refund on its way")).toBeVisible();
  await expect(page.getByRole("button", { name: /^Cancel ticket/ })).toHaveCount(0);
});

test("Back after paying doesn't open the sent form again", async ({ page }) => {
  await seed(page, member);
  await page.goto("/events/15");
  await page.goto("/checkout/payment?event=15&tickets=1&alone=1");
  await payWithCard(page, "Pay €5");
  await expect(page.getByText("Sara will meet you at 19:45, by the game shelf.")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/events\/15$/);
  await expect(page.getByText("4 spots left")).toBeVisible();
});

test("a free spot takes one step, and Back from sign up leads to the event", async ({ page }) => {
  await page.goto("/events/1");
  await page.goto("/checkout?event=1");
  await expect(page).toHaveURL(/\/auth/);
  await page.goBack();
  await expect(page).toHaveURL(/\/events\/1$/);
  await page.getByRole("link", { name: "Grab a spot" }).click();
  await page.getByRole("button", { name: /Continue with Google/ }).click();
  await page.getByRole("checkbox", { name: /I'm coming alone/ }).check();
  await page.getByRole("button", { name: "Confirm my spot" }).click();
  await expect(page.getByText("Your spot is saved.")).toBeVisible();
  await expect(page.getByText(/Lucía will meet you at 19:45/)).toBeVisible();
});

test("less than three hours before the start there is no refund", async ({ page }) => {
  await seed(page, { ...member, "eventloop-demo-tickets": [ticket("t", 13, 1, 18)] });
  await page.goto("/my-tickets");
  await page.getByRole("button", { name: /Cancel ticket for Wine/ }).click();
  const box = page.getByRole("dialog");
  await expect(box).toContainText("No refund.");
  await box.getByRole("button", { name: "Keep ticket" }).click();
  await expect(page.getByText("Confirmed")).toBeVisible();
});

test("saving works without an account, with Undo and a reminder", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Save Wine & Tapas Crawl" }).click();
  await page.reload();
  await expect(page.getByRole("complementary", { name: "Reminder" })).toContainText(
    "Wine & Tapas Crawl starts in 50 min",
  );
  await page.goto("/saved");
  await page.getByRole("button", { name: "Remove Wine & Tapas Crawl from saved" }).click();
  await expect(page.getByRole("heading", { name: "Nothing saved yet" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("heading", { name: "Wine & Tapas Crawl" })).toBeVisible();
});

test("filters stay on after opening an event and coming back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Loud & late" }).click();
  await expect(page.getByRole("heading", { name: /2 events tonight/ })).toBeVisible();
  await page.getByRole("button", { name: /^Filters/ }).click();
  const panel = page.getByRole("dialog", { name: "Filters" });
  await panel.getByRole("button", { name: /Malasaña/ }).click();
  await panel.getByRole("button", { name: "Show 1 event" }).click();
  await page.getByRole("link", { name: /Indie Night/ }).click();
  await page.locator("article").getByRole("link", { name: "Explore" }).click();
  await expect(page).toHaveURL(/vibe=loud&where=/);
  await expect(page.getByRole("heading", { name: /1 event tonight/ })).toBeVisible();
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByRole("heading", { name: /Also tonight in Madrid/ })).toBeVisible();
});

test("an empty list offers one way out, on the page and in Filters", async ({ page }) => {
  await page.goto("/?where=Retiro&vibe=loud");
  await expect(page.getByRole("heading", { name: "Nothing like that in Retiro tonight." })).toBeVisible();
  await page.getByRole("button", { name: /^Filters/ }).click();
  const panel = page.getByRole("dialog");
  await panel.getByRole("button", { name: "Try all Madrid" }).click();
  await expect(panel.getByRole("button", { name: "Show 2 events" })).toBeVisible();
});

test("the calendar only opens days with events", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Pick a date", exact: true }).click();
  await expect(page.getByRole("button", { name: "Wednesday 30 December, no events" })).toBeDisabled();
  await page.getByRole("button", { name: /Saturday 26 December/ }).click();
  await expect(page.getByRole("heading", { name: /1 event on Sat 26 Dec/ })).toBeVisible();
});
