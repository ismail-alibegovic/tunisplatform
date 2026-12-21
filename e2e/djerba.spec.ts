import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

const DJERBA = [
  "djerba-crocodile-park-heritage-museum",
  "djerba-hidden-gems-half-day",
  "djerba-cultural-and-berber-heritage-day",
  "djerba-ksar-ghilane-matmata-jeep-day",
  "djerba-tataouine-chenini-berber-villages-day",
  "djerba-south-tunisia-two-day",
  "djerba-tozeur-matmata-douz-two-day",
  "djerba-douz-matmata-toujane-jeep-day",
  "djerba-matmata-toujane-berber-day",
  "djerba-houmt-souk-night-walk-street-food",
  "djerba-guellala-pottery-museum-sunset",
  "djerba-lac-sale-douiret-berber-day",
  "djerba-sahara-camp-overnight-4x4",
  "djerba-ksar-ghilane-sunset-4x4",
  "djerba-tataouine-chenini-half-day",
  "djerba-tataouine-chenini-sunset-dinner",
  "djerba-three-deserts-tataouine-day",
  "djerba-star-wars-tataouine-matmata-private",
];

test.describe("Djerba island hub", () => {
  for (const lang of ["en", "pl"]) {
    test(`Djerba lists all eighteen island excursions (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/tours?city=djerba`);
      const cards = page.getByTestId("catalogue-results-grid").locator("article");
      await expect(cards).toHaveCount(DJERBA.length);
      for (const slug of DJERBA) {
        await expect(cards.locator(`h3 a[href*="${slug}"]`)).toHaveCount(1);
      }
      await expect(page.locator("main")).not.toContainText(/zarzis|buggy|quad/i);
    });

    test(`the Djerba page and a Djerba excursion show valid pricing, never EUR 0 (${lang})`, async ({ page }) => {
      const hub = await page.goto(`/${lang}/destinations/djerba`);
      expect(hub?.status()).toBe(200);
      await expect(page.locator("h1")).toContainText(lang === "pl" ? "Dżerba" : "Djerba");

      const tour = await page.goto(`/${lang}/tours/${DJERBA[1]}`);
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
    await page.goto(`/en/build-your-trip?city=monastir&tours=${DJERBA[0]}`);
    await waitForInteractive(page);
    const conflict = page.getByTestId(`tb-item-conflict-${DJERBA[0]}`);
    await expect(conflict).toBeVisible();
    await expect(conflict).toContainText(/Djerba/);
    await expect(conflict).toContainText(/mainland/i);
  });

  test("a Djerba stay plans a Djerba excursion without the island warning", async ({ page }) => {
    await page.goto(`/en/build-your-trip?city=djerba&tours=${DJERBA[0]}`);
    await waitForInteractive(page);
    await expect(page.getByTestId(`tb-item-${DJERBA[0]}`)).toBeVisible();
    await expect(page.getByTestId(`tb-item-conflict-${DJERBA[0]}`).filter({ hasText: /mainland/i })).toHaveCount(0);
  });
});
