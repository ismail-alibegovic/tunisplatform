import { expect, test } from "@playwright/test";
import inventory from "../data/supplier-inventory.json";

test("Djerba links to all 65 source cards, with multiplicity and no unconfirmed sale", async ({ page }) => {
  await page.goto("/en/destinations/djerba");
  await page.getByTestId("open-supplier-catalogue").click();
  await expect(page).toHaveURL(/\/en\/supplier-catalogue$/);
  const cards = page.getByTestId("supplier-card");
  await expect(cards).toHaveCount(65);
  await expect(page.getByTestId("supplier-count")).toHaveText("65");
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
  await formerExclusion.locator("summary").click();
  await expect(formerExclusion.getByTestId("supplier-source")).toHaveAttribute("href", /t811692/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test("Bosnian catalogue has the same cards and localized catalogue controls", async ({ page }) => {
  await page.goto("/bs/destinations/djerba");
  await page.getByTestId("open-supplier-catalogue").click();
  await expect(page).toHaveURL(/\/bs\/supplier-catalogue$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Katalog dobavljača");
  await expect(page.getByTestId("supplier-card")).toHaveCount(65);
  await expect(page.getByTestId("supplier-on-request").first()).toHaveText("Na upit");
});
