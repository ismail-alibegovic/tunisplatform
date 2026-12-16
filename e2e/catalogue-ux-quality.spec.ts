import { expect, test, type Page } from "@playwright/test";

// Regressions for the catalogue, planner and homepage corrections of
// December 2026 (docs/UX-QUALITY-AUDIT.md, docs/PLANNER-CORRECTIONS.md).

const noOverflow = async (page: Page, label: string) => {
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth), label).toBeLessThanOrEqual(width);
};

const addExcursion = async (page: Page, slug: string) => {
  const button = page.getByTestId(`tb-add-${slug}`);
  if ((await button.count()) === 0) await page.getByTestId("tb-picker-show-all").click();
  await button.click();
};

test.describe("Circuits catalogue", () => {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    test(`compact cards with a short title, nights and what sets them apart (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/en/circuits");
      const card = page.getByTestId("circuit-card-eight-day-roman-north-west-bizerte-dougga-sbeitla");
      await expect(card.locator("h3")).toHaveText("8-Day Roman North-West");
      await expect(card.getByTestId("circuit-length")).toHaveText(/7 nights/i);
      await expect(card.getByTestId("circuit-signature")).not.toBeEmpty();
      // Collections are a finer choice, behind "More choices".
      await expect(page.getByTestId("circuit-collection-five-days")).toBeHidden();
      await noOverflow(page, `circuits ${width}`);
      if (width >= 1280) {
        // Two cards share a row.
        const boxes = await page.locator("[data-testid='circuits-list'] > li").evaluateAll((items) =>
          items.slice(0, 2).map((item) => item.getBoundingClientRect().top),
        );
        expect(Math.abs(boxes[0] - boxes[1])).toBeLessThan(2);
      }
    });
  }

  test("no circuit names Djerba or Zarzis to the guest", async ({ page }) => {
    for (const lang of ["en", "pl"]) {
      await page.goto(`/${lang}/circuits`);
      await expect(page.locator("main")).not.toContainText(/djerba|dżerb|zarzis/i);
    }
  });
});

test.describe("Plan your own", () => {
  test("a new excursion goes to the first day it runs, says so, and never stretches the stay silently", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/build-your-trip");
    const end = await page.getByTestId("tb-end-date").inputValue();
    for (const slug of [
      "el-jem-kairouan-monastir-heritage",
      "two-day-sahara-express",
      "monastir-ribat-medina-half-day",
      "tunis-medina-carthage-sidi-bou-said",
    ]) {
      await addExcursion(page, slug);
    }
    await expect(page.getByTestId("tb-item-placement-el-jem-kairouan-monastir-heritage")).toHaveAttribute("data-kind", "in-range");
    // The last day of the stay is unchanged by adding excursions.
    await expect(page.getByTestId("tb-end-date")).toHaveValue(end);
    // Two days of the Sahara trip are named as such in the day list.
    await expect(page.locator("[data-testid^='tb-day-kind-'][data-kind='multi-day']")).toHaveCount(2);
    const outside = page.locator("[data-testid^='tb-item-placement-'][data-kind='after-range']");
    if ((await outside.count()) > 0) {
      await expect(page.locator("[data-testid^='tb-item-extend-']").first()).toBeVisible();
    }
    // The request sits right under the total, and can be reached.
    const request = page.getByTestId("tb-estimate-request");
    await request.scrollIntoViewIfNeeded();
    await expect(request).toBeInViewport();
    // Inside the estimate panel, below the total.
    await expect(page.getByTestId("tb-price-estimate").getByTestId("tb-estimate-request")).toBeVisible();
    await noOverflow(page, "planner 1440");
  });

  test("a child under 3 travels free where the excursion allows it", async ({ page }) => {
    await page.goto("/en/build-your-trip");
    await addExcursion(page, "el-jem-kairouan-monastir-heritage");
    const estimate = page.getByTestId("tb-price-estimate");
    const before = await estimate.innerText();
    await page.getByTestId("tb-infants-increment").click();
    await expect(page.getByTestId("tb-infants-count")).toHaveText("1");
    await expect(estimate).toContainText(/infant|under/i);
    // Free on this Standard excursion, so the money lines do not change.
    const money = (text: string) => text.match(/€[\d,.]+/g)?.slice(0, 2);
    expect(money(await estimate.innerText())).toEqual(money(before));
  });

  test("clashes are offered only related alternatives", async ({ page }) => {
    await page.goto("/en/build-your-trip");
    await addExcursion(page, "el-jem-kairouan-monastir-heritage");
    const date = await page.getByTestId("tb-item-date-el-jem-kairouan-monastir-heritage").inputValue();
    await addExcursion(page, "tunis-medina-carthage-sidi-bou-said");
    await page.getByTestId("tb-item-date-tunis-medina-carthage-sidi-bou-said").fill(date);
    const notes = page.getByTestId("tb-item-conflict-tunis-medina-carthage-sidi-bou-said");
    await expect(notes.first()).toBeVisible();
    await expect(notes.first()).not.toContainText(/jet|quad|buggy|parasail/i);
  });
});

test.describe("Homepage", () => {
  test("the search leads with where, how long, when and who; the rest waits behind More filters", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    for (const id of ["hero-city-select", "hero-duration-select", "hero-date-input", "hero-adults-count", "hero-children-count"]) {
      await expect(page.getByTestId(id)).toBeVisible();
    }
    await expect(page.getByTestId("hero-season-select")).toBeHidden();
    await page.getByTestId("hero-more-toggle").click();
    await expect(page.getByTestId("hero-season-select")).toBeVisible();
  });

  test("the Standard and VIP comparison shows the route it prices", async ({ page }) => {
    await page.goto("/en");
    const img = page.locator("img[src*='el-jem-arena']");
    await expect(img.first()).toBeAttached();
    // The large comparison photo is no longer the yacht.
    const large = await page.locator("main img[src*='el-jem-arena']").first().evaluate((img) => img.getBoundingClientRect().width);
    expect(large).toBeGreaterThan(300);
  });
});
