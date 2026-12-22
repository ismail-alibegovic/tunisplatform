import { expect, test, type Page } from "@playwright/test";
import { CIRCUITS, isIslandOnly } from "./helpers/catalogue";
import { showWholeList, waitForInteractive } from "./helpers/ready";

// Regressions for the catalogue, planner and homepage corrections of
// December 2026 (docs/UX-QUALITY-AUDIT.md, docs/PLANNER-CORRECTIONS.md).

const noOverflow = async (page: Page, label: string) => {
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.documentElement.scrollWidth), label).toBeLessThanOrEqual(width);
};

const addExcursion = async (page: Page, slug: string) => {
  const button = page.getByTestId(`tb-add-${slug}`);
  // Phones list eight, then all on request; a wide screen lists all in its own column.
  if (!(await button.isVisible())) {
    const all = page.getByTestId("tb-picker-show-all");
    if (await all.isVisible()) await all.click();
  }
  await button.scrollIntoViewIfNeeded();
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
      await showWholeList(page, "circuits-show-more");
      const card = page.getByTestId("circuit-card-eight-day-roman-north-west-bizerte-dougga-sbeitla");
      await expect(card.locator("h3")).toHaveText("8-Day Roman North-West");
      await expect(card.getByTestId("circuit-length")).toHaveText(/7 nights/i);
      await expect(card.getByTestId("circuit-signature")).not.toBeEmpty();
      // Filters stand beside the list on a laptop and in a sheet on a phone.
      const collection = expect(page.getByTestId("circuit-collection-first-visit"));
      if (width >= 1280) await collection.toBeVisible();
      else await collection.toBeHidden();
      await noOverflow(page, `circuits ${width}`);
      if (width >= 1280) {
        // Three or four cards share a row.
        const boxes = await page.locator("[data-testid='circuits-list'] > li").evaluateAll((items) =>
          items.slice(0, 3).map((item) => item.getBoundingClientRect().top),
        );
        expect(Math.max(...boxes) - Math.min(...boxes)).toBeLessThan(2);
      }
    });
  }

  test("only a circuit that leaves from Djerba names the island", async ({ page }) => {
    const island = new Set(CIRCUITS.filter(isIslandOnly).map((circuit) => circuit.slug));
    expect(island.size).toBeGreaterThan(0);
    for (const lang of ["en", "pl"]) {
      await page.goto(`/${lang}/circuits`);
      await showWholeList(page, "circuits-show-more");
      for (const { slug } of CIRCUITS) {
        const card = expect(page.getByTestId(`circuit-card-${slug}`), slug);
        if (island.has(slug)) await card.toContainText(/djerba|dżerb/i);
        else await card.not.toContainText(/djerba|dżerb|zarzis/i);
      }
    }
  });

  test("Djerba is a start only for its own circuits, and Zarzis nowhere", async ({ page }) => {
    for (const lang of ["en", "pl"]) {
      await page.goto(`/${lang}/circuits`);
      await waitForInteractive(page);
      const starts = await page.getByTestId("circuit-start").locator("option").allTextContents();
      expect(starts.join(" ")).not.toMatch(/zarzis/i);
      await page.getByTestId("circuit-start").selectOption("djerba");
      const cards = page.getByTestId("circuits-list").locator("[data-testid^='circuit-card-']");
      await expect(cards).toHaveCount(CIRCUITS.filter(isIslandOnly).length);

      await page.goto(`/${lang}/tailor-made`);
      for (const id of ["#journey-arrival", "#journey-departure"]) {
        await expect(page.locator(`${id} option`)).not.toHaveCount(0);
        const points = await page.locator(`${id} option`).allTextContents();
        expect(points.join(" ")).not.toMatch(/djerba|dżerb|zarzis/i);
      }

      // Adapted from a Djerba-departing programme; removed in December 2026.
      const removed = await page.goto(`/${lang}/circuits/five-day-troglodytes-ksour-and-grand-erg`);
      expect(removed?.status()).toBe(404);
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
    // It sits on a day of the stay, so no placement note is needed.
    await expect(page.getByTestId("tb-item-placement-el-jem-kairouan-monastir-heritage")).toHaveCount(0);
    const elJemDay = page.locator("[data-testid^='tb-day-']", { has: page.getByTestId("tb-item-el-jem-kairouan-monastir-heritage") });
    await expect(elJemDay).not.toHaveAttribute("data-kind", "outside");
    // The last day of the stay is unchanged by adding excursions.
    await expect(page.getByTestId("tb-end-date")).toHaveValue(end);
    // Two days of the Sahara trip are named as such in the day list.
    await expect(page.locator("[data-testid^='tb-day-'][data-kind='multi-day']")).toHaveCount(2);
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

  test("a child adds half the adult price to the party total", async ({ page }) => {
    await page.goto("/en/build-your-trip");
    await addExcursion(page, "el-jem-kairouan-monastir-heritage");
    const perPerson = await page.getByTestId("tb-per-person").innerText();
    await expect(page.getByTestId("tb-party-total")).toContainText("€98 for 2 Adults");
    await page.getByTestId("tb-children-increment").click();
    await expect(page.getByTestId("tb-per-person")).toHaveText(perPerson);
    await expect(page.getByTestId("tb-party-total")).toContainText("€122.50 for 2 Adults, 1 Child");
  });

  test("a day already taken cannot be chosen for a second full-day trip", async ({ page }) => {
    await page.goto("/en/build-your-trip");
    await addExcursion(page, "el-jem-kairouan-monastir-heritage");
    const date = await page.getByTestId("tb-item-move-day-el-jem-kairouan-monastir-heritage").inputValue();
    await addExcursion(page, "tunis-medina-carthage-sidi-bou-said");
    const other = page.getByTestId("tb-item-move-day-tunis-medina-carthage-sidi-bou-said");
    const taken = other.locator(`option[value="${date}"]`);
    await expect(taken).toBeDisabled();
    await expect(taken).toHaveText(/busy/);
    // Nothing clashes, so no warning is shown.
    await expect(page.locator("[data-testid^='tb-item-conflict-']")).toHaveCount(0);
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
