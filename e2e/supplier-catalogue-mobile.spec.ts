import { expect, test } from "@playwright/test";
import inventory from "../data/supplier-inventory.json";
import { waitForInteractive } from "./helpers/ready";

test("Djerba shows all 65 cards in its existing excursion groups", async ({ page }) => {
  await page.goto("/en/destinations/djerba");
  await expect(page).toHaveURL(/\/en\/destinations\/djerba$/);
  await expect(page.locator('a[href*="/supplier-catalogue"]')).toHaveCount(0);
  const cards = page.getByTestId("supplier-card");
  await expect(cards).toHaveCount(65);
  await expect(page.getByTestId("dest-results").getByTestId("supplier-card")).toHaveCount(65);
  await expect(page.getByTestId("dest-tours-count")).toContainText("65");
  const shown = await cards.evaluateAll((elements) => elements
    .filter((element) => element.getClientRects().length > 0)
    .map((element) => element.getAttribute("data-source-id")).sort());
  expect(shown).toEqual(inventory.listings.flatMap(({ id, cards }) => Array(cards).fill(id)).sort());
  await expect(page.locator('[data-source-id="t1054570"]')).toHaveCount(2);
  await expect(page.locator('[data-source-id="t1175598"]')).toHaveCount(0);
  const held = page.locator('[data-testid="supplier-card"][data-linked="false"]');
  await expect(held).toHaveCount(26);
  await expect(held.getByTestId("supplier-on-request")).toHaveCount(26);
  await expect(held.getByTestId("supplier-tour")).toHaveCount(0);
  const formerExclusion = held.filter({ hasText: "Pirate Boat Trip in Djerba" });
  await expect(formerExclusion.getByTestId("supplier-source")).toHaveAttribute("href", /t811692/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Bosnian Djerba page has the same cards and preserves the filters", async ({ page }) => {
  await page.goto("/bs/destinations/djerba");
  await expect(page).toHaveURL(/\/bs\/destinations\/djerba$/);
  await expect(page.getByTestId("supplier-card")).toHaveCount(65);
  await expect(page.getByTestId("supplier-on-request").first()).toHaveText("Na upit");
  await waitForInteractive(page);
  await page.getByTestId("dest-price").selectOption("50");
  await expect(page.getByTestId("supplier-on-request")).toHaveCount(0);
  await page.getByTestId("dest-price").selectOption("");
  await expect(page.getByTestId("supplier-card")).toHaveCount(65);
});
