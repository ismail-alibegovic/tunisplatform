import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";
import excursions from "../data/excursions.json";
import packages from "../data/packages.json";

// Excursion packages ("Discover more. Pay less.") and the 2026 price revision.
const ESSENTIAL = packages.find((p) => p.slug === "essential-tunisia")!;
const standardFrom = (slug: string, city: string) => {
  const tour = excursions.find((t) => t.slug === slug)!;
  const option = tour.departureOptions.find((o) => o.citySlug === city)!;
  return Math.min(
    ...option.variants
      .filter((v) => v.tourType === "group" && v.priceRule.adultPrice)
      .map((v) => v.priceRule.adultPrice as number),
  );
};
const combined = ESSENTIAL.tours.reduce((sum, slug) => sum + standardFrom(slug, "monastir"), 0);
const saving = Math.round((combined * (ESSENTIAL.discount as { value: number }).value) / 100);
const euro = (n: number) => `€${n.toLocaleString("en-GB")}`;
const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true }).first();

test.describe("Excursion packages", () => {
  for (const lang of ["en", "pl"] as const) {
    test(`the packages page lists every package with its saving (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/packages`);
      await expect(page.locator("h1")).toHaveText(lang === "pl" ? /Zobacz więcej/ : /Discover more/);
      const cards = page.getByTestId("packages-list").locator("[data-testid^='package-card-']");
      // Withdrawn packages (they lost an excursion) are not listed.
      await expect(cards).toHaveCount(packages.filter((p) => !("withdrawn" in p)).length);
      await expect(page.getByTestId(`package-book-${ESSENTIAL.slug}`)).toHaveAttribute(
        "href",
        new RegExp(`/${lang}/build-your-trip\\?package=${ESSENTIAL.slug}&city=`),
      );
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    });
  }

  test("the homepage shows three packages and links to all of them", async ({ page }) => {
    await page.goto("/en");
    const section = page.getByTestId("home-packages");
    await expect(section.locator("[data-testid^='package-card-']")).toHaveCount(3);
    await section.getByTestId("home-packages-all").click();
    await expect(page).toHaveURL(/\/en\/packages$/);
  });

  test("a package page shows its excursions and a price per town", async ({ page }) => {
    await page.goto(`/en/packages/${ESSENTIAL.slug}`);
    await expect(page.getByTestId("package-all-included")).toContainText(`all ${ESSENTIAL.tours.length} excursions included`);
    await expect(page.getByTestId("package-minimum")).toContainText("Minimum 4 adults");
    await expect(page.getByTestId("package-items").locator("> li")).toHaveCount(ESSENTIAL.tours.length);
    await expect(page.getByTestId("package-town-monastir")).toContainText(euro(combined - saving));
    await expect(page.locator("main")).toContainText(/proposed/i);
  });

  test("booking a package fills the planner and takes the discount off once", async ({ page }) => {
    await page.goto(`/en/build-your-trip?package=${ESSENTIAL.slug}&city=monastir`);
    await waitForInteractive(page);
    for (const slug of ESSENTIAL.tours) await expect(visible(page, `tb-item-${slug}`)).toBeVisible();
    // Two adults are below the package minimum: no discount, a quote instead.
    await expect(visible(page, "tb-package")).toHaveAttribute("data-eligible", "false");
    await expect(page.getByTestId("tb-breakdown-discount")).toHaveCount(0);
    await visible(page, "tb-package-set-minimum").click();
    await expect(visible(page, "tb-package")).toHaveAttribute("data-eligible", "true");
    await expect(visible(page, "tb-breakdown-subtotal")).toHaveText(euro(combined));
    await expect(visible(page, "tb-breakdown-discount")).toHaveText(`−${euro(saving)}`);
    await expect(visible(page, "tb-breakdown-total")).toHaveText(euro(combined - saving));

    // A camp night adds €20; the discount stays the same.
    await visible(page, "tb-item-option-two-day-sahara-express").selectOption("camp");
    await expect(visible(page, "tb-breakdown-supplements")).toHaveText("+€20");
    await expect(visible(page, "tb-breakdown-discount")).toHaveText(`−${euro(saving)}`);
    await expect(visible(page, "tb-breakdown-total")).toHaveText(euro(combined - saving + 20));

    // Taking the package away removes the discount.
    await visible(page, "tb-package-remove").click();
    await expect(page.getByTestId("tb-breakdown-discount")).toHaveCount(0);
  });

  test("the Sahara Express offers a hotel or a camp night", async ({ page }) => {
    await page.goto("/en/tours/two-day-sahara-express");
    await expect(page.locator("main")).toContainText(/hotel/i);
    await expect(page.locator("main")).toContainText(/camp/i);
    await expect(page.locator("main")).toContainText("€120");
  });

  test("removed products are gone", async ({ page }) => {
    for (const slug of [
      "private-mediterranean-yacht-charter",
      "mediterranean-catamaran-sailing",
    ]) {
      const response = await page.goto(`/en/tours/${slug}`);
      expect(response?.status(), slug).toBe(404);
    }
    for (const slug of ["four-day-new-year-in-the-sahara", "seven-day-sahara-camel-expedition"]) {
      const response = await page.goto(`/en/circuits/${slug}`);
      expect(response?.status(), slug).toBe(404);
    }
  });
});
