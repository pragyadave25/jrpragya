import { expect, test } from "@playwright/test";

test("the demo account saves events in the browser and contacts no account service", async ({ page }) => {
  const calls: string[] = [];
  page.on("request", (r) => { if (/auth\/v1|favourites/.test(r.url())) calls.push(r.url()); });

  await page.goto("/events/knockers");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Try a demo account" })).toBeVisible();
  await expect(page.locator("input")).toHaveCount(0);
  await page.getByRole("button", { name: "Use the demo account" }).click();
  await expect(page).toHaveURL(/events\/knockers/);
  await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();

  await page.goto("/saved");
  await expect(page.getByText("No email will be sent")).toBeVisible();
  await page.getByLabel("Email reminder").selectOption("1 day before");
  await page.reload();
  await expect(page.getByLabel("Email reminder")).toHaveValue("1440");

  await page.goto("/account");
  await page.getByRole("button", { name: "Leave the demo and clear it" }).click();
  await page.goto("/saved");
  await expect(page.locator(".saved li")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Try the demo account" })).toBeVisible();
  expect(calls).toEqual([]);
});
