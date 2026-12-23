import { expect, test, type Page } from "@playwright/test";

const fits = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

async function signUp(page: Page) {
  const email = `${crypto.randomUUID()}@example.com`;
  await page.getByLabel("Name").fill("Asha Rao");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("a-long-password");
  await page.getByRole("button", { name: "Create account" }).click();
  return email;
}

test("the programme filters and searches", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".card")).toHaveCount(19);
  await fits(page);
  await page.getByRole("button", { name: /^Talk/ }).click();
  await expect(page.locator(".card")).toHaveCount(2);
  await page.getByRole("button", { name: /^All \d/ }).click();
  await page.getByRole("searchbox").fill("swanand");
  await expect(page.locator(".card")).toHaveCount(2);
  await page.getByRole("searchbox").fill("zzz");
  await page.getByRole("button", { name: "Show all events" }).click();
  await expect(page.locator(".card")).toHaveCount(19);
});

test("a scheduled event has times, directions and a calendar file", async ({ page, request }) => {
  await page.goto("/calendar");
  await fits(page);
  await expect(page.getByRole("heading", { name: "Thursday 24 December" })).toBeVisible();
  await page.getByRole("link", { name: "Knockers" }).click();
  await expect(page.locator(".facts")).toContainText("7:00 pm to 8:30 pm");
  await expect(page.getByRole("link", { name: "Get directions" })).toHaveAttribute("href", /google\.com\/maps\/dir\/.*Test%20Road/);
  await fits(page);
  const file = await request.get("/events/knockers/calendar.ics");
  expect(file.headers()["content-type"]).toContain("text/calendar");
  expect(await file.text()).toContain("DTSTART:20261224T133000Z");
});

test("an unscheduled event says so and offers no calendar file", async ({ page, request }) => {
  await page.goto("/events/lappoojhanna");
  await expect(page.locator(".facts .tbc")).toHaveCount(2);
  await expect(page.getByRole("link", { name: "Add to calendar" })).toHaveCount(0);
  expect((await request.get("/events/lappoojhanna/calendar.ics")).status()).toBe(404);
  expect((await request.get("/events/no-such-event")).status()).toBe(404);
});

test("saving while signed out leads to sign-up, then the event is saved", async ({ page }) => {
  await page.goto("/events/knockers");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sign up" })).toBeVisible();
  await fits(page);
  const email = await signUp(page);
  await expect(page).toHaveURL(/events\/knockers/);
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();

  await page.goto("/saved");
  await fits(page);
  const reminder = page.getByLabel("Email reminder");
  await expect(reminder).toHaveValue("180");
  const changed = page.waitForResponse((r) => r.url().includes("favourites") && r.request().method() === "POST");
  await reminder.selectOption("1 day before");
  await changed;
  await page.reload();
  await expect(reminder).toHaveValue("1440");

  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("button", { name: "I have an account" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator(".error")).toHaveText("Invalid login credentials");
  await page.getByLabel("Password").fill("a-long-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/saved/);
  await expect(page.locator(".saved li")).toHaveCount(1);
  await page.getByRole("button", { name: "Save Knockers" }).click();
  await expect(page.getByText("Nothing saved yet")).toBeVisible();
});

test("a save that fails is taken back and explained", async ({ page }) => {
  await page.goto("/account?next=/events/silhouettes");
  await signUp(page);
  await expect(page).toHaveURL(/silhouettes/);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("That change was not saved")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toHaveAttribute("aria-pressed", "false");
});

test("visitors can explore by day, and see what is on now", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-24T19:30:00+05:30"));
  await page.goto("/");
  await expect(page.getByRole("link", { name: /On now, 1 h left Knockers/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Next, in 16 h 30 min Mogrā/ })).toBeVisible();
  await page.getByRole("group", { name: "Show photos from one day" }).getByRole("button", { name: "Friday 25 December" }).click();
  await expect(page.locator(".window").getByRole("link", { name: "Mogrā" })).toBeVisible();
  await fits(page);
  await page.getByRole("group", { name: "Filter by day" }).getByRole("button", { name: "Fri 25" }).click();
  await expect(page.locator(".card")).toHaveCount(1);

  await page.getByRole("link", { name: "See all of Friday" }).click();
  await expect(page.getByRole("tab", { name: "Friday 25 December" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("link", { name: "Mogrā" })).toBeVisible();
  await page.keyboard.press("Tab");
  await page.getByRole("tab", { name: "Friday 25 December" }).press("ArrowLeft");
  await expect(page.getByRole("tab", { name: "Thursday 24 December" })).toBeFocused();
  await expect(page.locator(".day .live")).toContainText("On now");
  await expect(page.getByRole("link", { name: "Mogrā" })).toBeHidden();
  await fits(page);
});

test("an event's photo and pages move without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("/");
  await page.evaluate(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (update) => {
      const transition = start(update);
      transition.ready.then(() => {
        for (const a of document.getAnimations()) document.body.dataset.moved += ` ${(a.effect as KeyframeEffect).pseudoElement}`;
      }).catch(() => {});
      return transition;
    };
  });
  await page.locator(".card").getByRole("link", { name: /Silhouettes/ }).click();
  await expect(page.locator("body")).toHaveAttribute("data-moved", /group\(photo-silhouettes\)/);
  await expect(page.getByRole("heading", { level: 1, name: "Silhouettes" })).toBeVisible();
  await page.getByRole("navigation", { name: "More events" }).getByRole("link", { name: /^Next/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "We Push The Sky" })).toBeVisible();
  await page.getByRole("link", { name: "Back to programme" }).click();
  await expect(page.locator(".card")).toHaveCount(19);
  expect(errors).toEqual([]);
});
