import { expect, test } from "@playwright/test";
import inventory from "../data/supplier-inventory.json";
import { waitForInteractive } from "./helpers/ready";

test("regular excursions catalogue contains all 65 direct Adaymore offers", async ({ page }) => {
  await page.goto("/en/tours");
  const cards = page.getByTestId("catalogue-results-grid").getByTestId("supplier-card");
  await expect(cards).toHaveCount(65);
  expect(await cards.evaluateAll((els) => els.map((el) => el.getAttribute("data-source-id")).sort()))
    .toEqual(inventory.listings.flatMap(({ id, cards }) => Array<string>(cards).fill(id)).sort());
  await expect(page.locator('[data-source-id="t1054570"]')).toHaveCount(2);
  await expect(cards.locator('a[href*="getyourguide"]')).toHaveCount(0);
  await expect(cards.getByTestId("supplier-tour")).toHaveCount(65);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Djerba offer opens its own page, then its own inquiry", async ({ page }) => {
  await page.goto("/bs/destinations/djerba");
  const cards = page.getByTestId("dest-results").getByTestId("supplier-card");
  const djerbaCount = inventory.listings.filter((l) => l.departsFrom.includes("Djerba"))
    .reduce((sum, l) => sum + l.cards, 0);
  await expect(cards).toHaveCount(djerbaCount);
  await waitForInteractive(page);
  await page.getByTestId("dest-price").selectOption("50");
  await expect(cards.and(page.locator('[data-source-id="t876561"]'))).toHaveCount(0);
  const boat = cards.and(page.locator('[data-source-id="t811692"]'));
  await expect(boat.getByTestId("adaymore-proposed-price")).toContainText(/8\s*€/);
  await boat.getByTestId("supplier-tour").click();
  await expect(page).toHaveURL(/\/bs\/tours\/adaymore-811692$/);
  await expect(page.getByTestId("owned-estimate")).toContainText(/8\s*€/);
  await expect(page.locator('a[href*="getyourguide"]')).toHaveCount(0);
  await page.getByTestId("owned-inquiry").click();
  await expect(page).toHaveURL(/\/bs\/contact\?/);
  await expect(page.locator("textarea")).toHaveValue(/Gusarskim brodom/);
});
