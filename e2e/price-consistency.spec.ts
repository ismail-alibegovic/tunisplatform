import { expect, test } from "@playwright/test";

// One revised price, the same everywhere it is shown (from Monastir, Standard, per adult).
const PRICES = [
  { slug: "el-jem-kairouan-monastir-heritage", price: 49 },
  { slug: "kairouan-monastir-day", price: 45 },
  { slug: "two-day-sahara-express", price: 120 },
  { slug: "carthage-sidi-bou-said-half-day", price: 42 },
];
const euro = (n: number) => `€${n}`;

test.describe("Revised prices are the same on every page", () => {
  for (const { slug, price } of PRICES) {
    test(`${slug}: card, detail, compare, saved, planner and checkout show ${euro(price)}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: 1440, height: 900 });

      // Catalogue card.
      await page.goto("/en/tours?city=monastir");
      const card = page
        .getByTestId("catalogue-results-grid")
        .locator("article")
        .filter({ has: page.locator(`h3 a[href*="/tours/${slug}"]`) });
      await expect(card.getByTestId("tour-card-price")).toContainText(euro(price));

      // Detail page: the booking module, two adults by default.
      await page.goto(`/en/tours/${slug}?city=monastir`);
      const mod = page.getByTestId("desktop-booking-module");
      await expect(mod).toContainText(euro(price));
      await expect(mod.getByTestId("booking-total-price")).toContainText(euro(price * 2));

      // Checkout summary from the same choice.
      await mod.getByTestId("booking-submit-btn").click();
      await page.waitForURL(/\/checkout$/);
      await expect(page.getByTestId("checkout-base-total").first()).toContainText(euro(price * 2));

      // Compare.
      await page.goto(`/en/compare?tours=${slug},monastir-ribat-medina-half-day`);
      await expect(page.getByTestId("compare-view").getByTestId("compare-row-adult")).toContainText(euro(price));

      // Saved.
      await page.evaluate((s) => localStorage.setItem("adaymore_saved_tour_slugs_v1", JSON.stringify([s])), slug);
      await page.goto("/en/saved");
      await expect(page.locator("main").getByTestId("tour-card-price").first()).toContainText(euro(price));

      // Plan Your Own.
      await page.goto(`/en/build-your-trip?tours=${slug}&city=monastir`);
      await expect(page.getByTestId(`tb-item-${slug}`).filter({ visible: true }).first()).toContainText(euro(price));
      await expect(page.getByTestId("tb-price-estimate").filter({ visible: true }).first()).toContainText(
        `${euro(price)} / person`,
      );
    });
  }
});
