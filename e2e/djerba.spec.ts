import { expect, test } from "@playwright/test";
import { EXCURSIONS, isIslandOnly } from "./helpers/catalogue";
import { showWholeList, waitForInteractive } from "./helpers/ready";

const own = "djerba-crocodile-park-heritage-museum";
// Every excursion that only leaves from the island, ours and the supplier's.
const DJERBA = EXCURSIONS.filter(isIslandOnly).map((tour) => tour.slug);

test.describe("Djerba island hub", () => {
  for (const lang of ["en", "pl"]) {
    test(`Djerba lists every island excursion (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/tours?city=djerba`);
      const cards = page.getByTestId("catalogue-results-grid").locator("article");
      await showWholeList(page, "catalogue-show-more");
      await expect(cards).toHaveCount(DJERBA.length);
      for (const slug of DJERBA) {
        await expect(cards.locator(`h3 a[href*="${slug}"]`)).toHaveCount(1);
      }
      await expect(page.locator("main")).not.toContainText(/buggy|quad/i);
    });

    test(`the Djerba page and a Djerba excursion show valid pricing, never EUR 0 (${lang})`, async ({ page }) => {
      const hub = await page.goto(`/${lang}/destinations/djerba`);
      expect(hub?.status()).toBe(200);
      await expect(page.locator("h1")).toContainText(lang === "pl" ? "Dżerba" : "Djerba");

      const tour = await page.goto(`/${lang}/tours/djerba-hidden-gems-half-day`);
      expect(tour?.status()).toBe(200);
      await expect(page.locator("main")).toContainText(/€25|25\s*€|EUR\s*25/);
      await expect(page.locator("main")).not.toContainText(/€\s?0(?![\d,.])|EUR\s?0(?![\d,.])/);
    });
  }

  test("the operator's two Djerba prices are shown per adult", async ({ page }) => {
    for (const [slug, price] of [
      ["djerba-crocodile-park-heritage-museum", "€45"],
      ["djerba-cultural-and-berber-heritage-day", "€35"],
    ]) {
      await page.goto(`/en/tours/${slug}`);
      await expect(page.locator("main"), slug).toContainText(price);
    }
    await expect(page.locator("main")).not.toContainText(/private (transport|vehicle|driver)/i);
  });

  test("mainland catalogues never offer a Djerba excursion", async ({ page }) => {
    for (const city of ["monastir", "sousse", "hammamet", "tunis", "mahdia", "port-el-kantaoui"]) {
      await page.goto(`/en/tours?city=${city}`);
      await expect(page.getByTestId("catalogue-results-grid").locator("article").first()).toBeVisible();
      for (const slug of DJERBA) {
        await expect(page.locator(`main a[href*="${slug}"]`), `${city}: ${slug}`).toHaveCount(0);
      }
    }
  });

  test("the planner refuses a Djerba excursion for a mainland stay", async ({ page }) => {
    await page.goto(`/en/build-your-trip?city=monastir&tours=${own}`);
    await waitForInteractive(page);
    const conflict = page.getByTestId(`tb-item-conflict-${own}`);
    await expect(conflict).toBeVisible();
    await expect(conflict).toContainText(/Djerba/);
    await expect(conflict).toContainText(/mainland/i);
  });

  test("a Djerba stay plans a Djerba excursion without the island warning", async ({ page }) => {
    await page.goto(`/en/build-your-trip?city=djerba&tours=${own}`);
    await waitForInteractive(page);
    await expect(page.getByTestId(`tb-item-${own}`)).toBeVisible();
    await expect(page.getByTestId(`tb-item-conflict-${own}`).filter({ hasText: /mainland/i })).toHaveCount(0);
  });
});
