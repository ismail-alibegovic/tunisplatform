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
      await expect(page.getByTestId(`package-view-${ESSENTIAL.slug}`)).toHaveAttribute("href", `/${lang}/packages/${ESSENTIAL.slug}`);
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    });
  }

  test("the homepage shows three packages in full and links to all of them", async ({ page }) => {
    await page.goto("/en");
    const section = page.getByTestId("home-packages");
    await expect(section.locator("[data-testid^='package-card-']")).toHaveCount(3);
    await section.getByTestId("home-packages-all").click();
    await expect(page).toHaveURL(/\/en\/packages$/);
  });

  test("a package page shows its excursions, the rule and the price from the chosen town", async ({ page }) => {
    await page.goto(`/en/packages/${ESSENTIAL.slug}`);
    await expect(page.getByTestId("package-all-included")).toContainText(`all ${ESSENTIAL.tours.length} excursions included`);
    await expect(page.getByTestId("package-minimum")).toContainText("at least 4 people");
    await expect(page.getByTestId("package-items").locator("> li")).toHaveCount(ESSENTIAL.tours.length);
    await page.getByTestId("package-city").selectOption("monastir");
    await expect(page.getByTestId("package-summary-price")).toContainText(euro(combined - saving));
    await expect(page.locator("main")).toContainText(/proposed/i);
  });

  test("an old planner link to a package opens the package page", async ({ page }) => {
    await page.goto(`/en/build-your-trip?package=${ESSENTIAL.slug}&city=monastir`);
    await expect(page).toHaveURL(new RegExp(`/en/packages/${ESSENTIAL.slug}\\?city=monastir$`));
    for (const slug of ["family-getaway", "no-such-package"]) {
      const response = await page.goto(`/en/build-your-trip?package=${slug}`);
      expect(response?.status(), slug).toBe(200);
      await expect(page, slug).toHaveURL(/\/en\/build-your-trip/);
    }
  });

  test("a plan of one's own keeps the normal prices and points to the matching package", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${ESSENTIAL.tours.join(",")}&city=monastir`);
    await waitForInteractive(page);
    await expect(visible(page, "tb-price-estimate")).toContainText(euro(combined));
    const offer = visible(page, "tb-package-offer");
    await expect(offer).toContainText(euro(combined - saving));
    await expect(offer).toHaveAttribute("href", `/en/packages/${ESSENTIAL.slug}?city=monastir`);
    // Without one of the excursions there is no such package.
    await visible(page, `tb-item-remove-${ESSENTIAL.tours[0]}`).click();
    await expect(page.getByTestId("tb-package-offer")).toHaveCount(0);
  });

  test("an option adds its own supplement in the planner", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${ESSENTIAL.tours.join(",")}&city=monastir`);
    await waitForInteractive(page);
    await visible(page, "tb-item-option-two-day-sahara-express").selectOption("camp");
    await expect(visible(page, "tb-breakdown-supplements")).toHaveText("+€20");
    await expect(visible(page, "tb-breakdown-total")).toHaveText(euro(combined + 20));
  });

  test("a plan saved with a package opens at the normal prices", async ({ page }) => {
    await page.goto("/en/packages");
    await page.evaluate((tours) => {
      const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
      localStorage.setItem("adaymore_trip_draft_v1", JSON.stringify({
        start: day(30), end: day(40), city: "monastir", adults: 4, children: 0, tier: "standard", hotel: "", pickupId: "",
        trips: tours.map((slug, i) => ({ slug, date: day(31 + i * 2), city: "monastir" })), places: [], freeDates: [], package: "essential-tunisia",
      }));
    }, ESSENTIAL.tours);
    await page.goto("/en/build-your-trip");
    await waitForInteractive(page);
    await expect(visible(page, "tb-price-estimate")).toContainText(euro(combined));
    await expect(visible(page, "tb-price-estimate")).toContainText(euro(combined * 4));
    await expect(page.getByTestId("tb-package")).toHaveCount(0);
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
