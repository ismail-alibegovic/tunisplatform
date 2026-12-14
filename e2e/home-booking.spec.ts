import { expect, test } from "@playwright/test";

/** The requests behind this page: book at once, by season, with the map. */
test.describe("Homepage booking card, season planner and map", () => {
  for (const [width, height] of [
    [390, 844],
    [1024, 768],
    [1280, 720],
    [1440, 900],
  ]) {
    test(`booking card and its button are above the fold at ${width}x${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      for (const lang of ["en", "pl"]) {
        await page.goto(`/${lang}`);
        const button = await page
          .getByTestId("hero-search-submit")
          .boundingBox();
        expect(button!.y + button!.height).toBeLessThanOrEqual(height);
        await expect(page.getByTestId("header-book")).toBeVisible();
      }
    });
  }

  test("the count on the card is the count in the catalogue, and the party reaches the booking panel", async ({
    page,
  }) => {
    await page.goto("/en");
    await page.getByTestId("hero-city-select").selectOption("sousse");
    await page.getByTestId("hero-duration-select").selectOption("half-day");
    await page.getByTestId("hero-season-select").selectOption("autumn");
    await page.getByRole("button", { name: "More: Children" }).click();
    await expect(page.getByTestId("hero-children-count")).toHaveText("1");
    const preview = await page
      .getByTestId("hero-results-preview")
      .textContent();
    const count = /^\d+/.exec(preview!)![0];
    await page.getByTestId("hero-search-submit").click();
    await page.waitForURL(/\/en\/tours\?.*children=1/);
    await expect(page.getByTestId("catalogue-results-count")).toContainText(
      count,
    );
    await expect(
      page.getByTestId("tour-card-child-price").first(),
    ).toBeVisible();

    await page
      .getByTestId("catalogue-results-grid")
      .locator("h3 a")
      .first()
      .click();
    await page.waitForURL(/\/en\/tours\/[a-z-]+\?.*children=1/);
    await expect(page.getByTestId("children-count").first()).toHaveText("1");
  });

  test("date and season stay in step", async ({ page }) => {
    await page.goto("/en");
    const year = new Date().getFullYear() + 1;
    await page.getByTestId("hero-date-input").fill(`${year}-07-15`);
    await expect(page.getByTestId("hero-season-select")).toHaveValue(
      "peak-summer",
    );
    await page.getByTestId("hero-season-select").selectOption("winter");
    await expect(page.getByTestId("hero-date-input")).toHaveValue("");
  });

  test("season planner offers sea trips in peak summer and the Sahara in winter", async ({
    page,
  }) => {
    await page.goto("/en");
    await page.getByTestId("season-tab-peak-summer").click();
    await expect(page.getByTestId("season-pick")).toHaveCount(4);
    await expect(page.getByTestId("season-guide")).toContainText(
      "very hot",
    );
    for (const link of await page
      .getByTestId("season-pick")
      .getByRole("link")
      .all()) {
      expect(await link.getAttribute("href")).not.toMatch(/sahara|desert/);
    }
    await page.getByTestId("season-tab-winter").click();
    const winter = await page
      .getByTestId("season-pick")
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href")).join());
    expect(winter).toMatch(/sahara|desert/);
  });

  test("the map draws a seven-day circuit with its stops and opens the trip", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en");
    await page.getByTestId("tunisia-discovery-map").scrollIntoViewIfNeeded();
    await expect(page.getByTestId("map-marker-monastir")).toBeVisible();
    await page.getByTestId("map-duration").selectOption("multi-day");
    await page
      .getByTestId("map-trip-seven-day-north-to-south-grand-circuit")
      .click();
    const card = page.getByTestId("tunisia-map-detail-card");
    await expect(card).toContainText("Day 7");
    await expect(card).toContainText("Child 0–12");
    expect(
      await page
        .getByTestId("tunisia-discovery-map")
        .locator(".leaflet-marker-icon")
        .count(),
    ).toBeGreaterThan(7);
    await page.getByTestId("map-open-trip").click();
    await page.waitForURL(/seven-day-north-to-south-grand-circuit/);
  });

  test("a seven-day trip lists one day at a time and shows its sights on request", async ({
    page,
  }) => {
    await page.goto("/en/tours/seven-day-north-to-south-grand-circuit");
    const stops = page
      .getByTestId("itinerary-timeline")
      .locator('li[data-testid^="checkpoint-"]');
    const firstDay = await stops.count();
    await page.getByTestId("timeline-day-tab-7").click();
    await expect(page.getByTestId("itinerary-timeline")).toContainText("El Jem");
    await page.getByTestId("timeline-day-tab-all").click();
    expect(await stops.count()).toBeGreaterThan(firstDay * 2);

    await page.getByTestId("show-all-sights").click();
    await expect(page.getByTestId("show-all-sights")).toBeHidden();
  });
});

test("nothing is cut off at the edge of a phone screen", async ({ page }) => {
  // The page hides sideways overflow, so the document width alone misses it.
  await page.setViewportSize({ width: 390, height: 844 });
  for (const lang of ["en", "pl"]) {
    for (const path of ["", "/vip", "/tours", "/build-your-trip", "/contact"]) {
      await page.goto(`/${lang}${path}`);
      await page.waitForLoadState("load");
      const width = await page.evaluate(() => document.body.scrollWidth);
      expect(width, `/${lang}${path}`).toBeLessThanOrEqual(390);
    }
  }
});
