import { expect, test } from "@playwright/test";
import excursions from "../data/excursions.json";
import { waitForInteractive } from "./helpers/ready";

const circuits = excursions.filter((tour) => tour.durationDays >= 3);
const publicTour = "monastir-ribat-medina-half-day";
// Six mainland towns and, separately, Djerba (island excursions only).
const hubs = ["monastir", "tunis", "hammamet", "mahdia", "sousse", "port-el-kantaoui", "djerba"];
const twoDay = new Set(excursions.filter((tour) => tour.durationDays === 2).map((tour) => tour.slug));

/** The requests behind this page: book at once, by season, with the map. */
test.describe("Homepage booking card, season planner and map", () => {
  for (const [width, height] of [
    [360, 740],
    [390, 844],
    [430, 932],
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
        if (width < 640) {
          const hero = page.getByTestId("hero-search-form");
          const firstScreen = { ratio: 1 };
          await expect(page.locator("h1")).toBeInViewport(firstScreen);
          await expect(page.getByTestId("hero-photo")).toBeInViewport(firstScreen);
          // Where, how long, when and who are on the first screen; the
          // counters open from the travellers field, the extras wait.
          await expect(hero.getByTestId("hero-date-input")).toBeVisible();
          await expect(hero.getByTestId("hero-guests-toggle")).toBeVisible();
          await expect(hero.getByTestId("hero-season-select")).toBeHidden();
          await expect(hero.getByTestId("hero-adults-count")).toBeHidden();
          await expect(hero.getByTestId("hero-children-count")).toBeHidden();
          await expect(hero.getByTestId("hero-category-select")).toBeHidden();
          expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
        }
      }
    });
  }

  test("the count on the card is the count in the catalogue, and the party reaches the booking panel", async ({
    page,
  }) => {
    await page.goto("/en");
    await page.getByTestId("hero-city-select").selectOption("sousse");
    await page.getByTestId("hero-duration-select").selectOption("half-day");
    // Time of year, return time and interest sit behind "More filters".
    await expect(page.getByTestId("hero-season-select")).toBeHidden();
    await page.getByTestId("hero-more-toggle").click();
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

  test("the length list leads to the circuits too", async ({ page }) => {
    await page.goto("/en");
    await waitForInteractive(page);
    await page.getByTestId("hero-city-select").selectOption("hammamet");
    await page.getByTestId("hero-duration-select").selectOption("circuit");
    await expect(page.getByTestId("hero-results-preview")).toContainText(/\d+ circuits? from €/);
    await expect(page.getByTestId("hero-more-toggle")).toHaveCount(0);
    await page.getByTestId("hero-search-submit").click();
    await page.waitForURL(/\/en\/circuits\?from=hammamet/);
  });

  test("mobile filters keep the party, interest and season when collapsed", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pl");
    const more = page.getByRole("button", { name: "Więcej filtrów" });
    await more.click();
    const year = new Date().getFullYear() + 1;
    await page.getByTestId("hero-date-input").fill(`${year}-07-15`);
    await expect(page.getByTestId("hero-season-select")).toHaveValue(
      "peak-summer",
    );
    await page.getByTestId("hero-season-select").selectOption("winter");
    await expect(page.getByTestId("hero-date-input")).toHaveValue("");
    await page.getByTestId("hero-date-input").fill(`${year}-04-15`);
    await expect(page.getByTestId("hero-season-select")).toHaveValue("spring");
    await page.getByTestId("hero-category-select").selectOption("cultural-historical");
    await page.getByTestId("hero-guests-toggle").click();
    await page.getByTestId("hero-adults-count").locator("..").getByRole("button").last().click();
    await page.getByTestId("hero-children-count").locator("..").getByRole("button").last().click();
    await page.getByRole("button", { name: "Gotowe" }).click();
    await expect(page.getByTestId("hero-adults-count")).toBeHidden();
    await expect(page.getByTestId("hero-guests-toggle")).toContainText("3");
    await more.click();
    await expect(page.getByTestId("hero-season-select")).toBeHidden();
    await page.getByTestId("hero-search-submit").click();
    await page.waitForURL(/\/pl\/tours\?/);
    const params = new URL(page.url()).searchParams;
    expect(Object.fromEntries(params)).toMatchObject({
      city: "monastir", season: "spring", date: `${year}-04-15`,
      category: "cultural-historical", adults: "3", children: "1",
    });
  });

  test("season planner keeps peak summer to hotel days with a two-day Sahara trip, and winter to the desert", async ({
    page,
  }) => {
    await page.goto("/en");
    await page.getByTestId("season-tab-peak-summer").click();
    await expect(page.getByTestId("season-pick")).toHaveCount(4);
    await expect(page.getByTestId("season-guide")).toContainText(
      "very hot",
    );
    // Circuits run November–April; in summer the only desert trips offered are
    // the two-day Sahara trips, which keep their own (summer) availability.
    const summer = await page
      .getByTestId("season-pick")
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    expect(summer.filter((href) => href.includes("/circuits/"))).toEqual([]);
    const desert = summer.filter((href) => /sahara|desert|ghilane|star-wars/.test(href));
    expect(desert.length).toBeGreaterThan(0);
    for (const href of desert) expect(twoDay.has(href.split("/").pop()!), href).toBe(true);
    await page.getByTestId("season-tab-winter").click();
    const winter = await page
      .getByTestId("season-pick")
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href")).join());
    expect(winter).toMatch(/sahara|desert|star-wars|berber/);
  });

  test("the map draws a two-day Sahara trip with its stops and opens the trip", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    // The map moved off the homepage, which links to it; /map has the same map.
    await page.goto("/en/map");
    await page.getByTestId("tunisia-discovery-map").scrollIntoViewIfNeeded();
    await expect(page.getByTestId("map-marker-monastir")).toBeVisible({ timeout: 12_000 });
    await page.getByTestId("map-duration").selectOption("two-day");
    await page
      .getByTestId("map-trip-two-day-sahara-express")
      .click();
    const card = page.getByTestId("tunisia-map-detail-card");
    await expect(card).toContainText("Day 2");
    await expect(card).toContainText("Child 0–12");
    expect(
      await page
        .getByTestId("tunisia-discovery-map")
        .locator(".leaflet-marker-icon")
        .count(),
    ).toBeGreaterThan(3);
    await page.getByTestId("map-open-trip").click();
    await page.waitForURL(/two-day-sahara-express/);
  });

  test("a two-day trip lists one day at a time and can show both days", async ({
    page,
  }) => {
    await page.goto("/en/tours/two-day-sahara-express");
    const stops = page
      .getByTestId("itinerary-timeline")
      .locator('li[data-testid^="checkpoint-"]');
    const firstDay = await stops.count();
    await page.getByTestId("timeline-day-tab-2").click();
    await expect(page.getByTestId("itinerary-timeline")).toContainText("Chott El Jerid");
    await page.getByTestId("timeline-day-tab-all").click();
    expect(await stops.count()).toBeGreaterThan(firstDay);
    await expect(page.getByTestId("itinerary-timeline")).toContainText("Matmata");
  });
  for (const lang of ["en", "pl"]) {
    test(`every departure point shows the same count in the hero and results (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`/${lang}`);
      const city = page.getByTestId("hero-city-select");
      await expect(city).toHaveValue("monastir");
      expect(await city.locator("option").evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value).sort(),
      )).toEqual([...hubs].sort());
      for (const hub of hubs) {
        const more = page.getByRole("button", { name: lang === "pl" ? "Więcej filtrów" : "More filters" });
        await more.click();
        await expect(more).toHaveAttribute("aria-expanded", "true");
        await more.click();
        await city.selectOption(hub);
        await expect(city).toHaveValue(hub);
        const preview = page.getByTestId("hero-results-preview");
        await expect(preview).toHaveText(/^\d+/);
        const count = (await preview.textContent())!.match(/^\d+/)![0];
        await page.getByTestId("hero-search-submit").click();
        await page.waitForURL((url) =>
          url.pathname === `/${lang}/tours` && url.searchParams.get("city") === hub,
        );
        await expect(page.getByTestId("catalogue-results-count")).toHaveText(new RegExp(`^${count}\\b`));
        await page.goto(`/${lang}`);
      }
    });

    test(`circuits stay out of the short-excursion catalogue (${lang})`, async ({ page, request }) => {
      const root = `/${lang}`;
      const circuitPattern = new RegExp(circuits.map((tour) => tour.slug).join("|"));
      for (const circuit of circuits) {
        const route = await request.get(`${root}/tours/${circuit.slug}`);
        expect(route.status()).toBe(404);
      }
      expect((await request.get(`${root}/collections/multi-day-mainland-circuits`)).status()).toBe(404);
      const response = await request.get(`${root}/map-data`);
      const map = await response.json();
      expect(Object.keys(map.trips)).toHaveLength(excursions.length - circuits.length);
      expect(Object.keys(map.trips).join()).not.toMatch(circuitPattern);

      for (const path of ["", "/tours?duration=multi-day", "/collections", "/sahara", "/saved"]) {
        await page.goto(root + path);
        const links = await page.getByRole("link").evaluateAll((nodes) =>
          nodes.map((link) => link.getAttribute("href")).join(),
        );
        // In autumn and winter the homepage recommends journeys, but only at
        // their own address, never as an excursion.
        expect(links).not.toMatch(new RegExp(`/tours/(${circuitPattern.source})`));
        for (const found of links.match(new RegExp(`[^,]*(${circuitPattern.source})[^,]*`, "g")) ?? []) {
          expect(found).toMatch(new RegExp(`^${root}/circuits/`));
        }
        expect(links).not.toContain("multi-day-mainland-circuits");
        expect(links).not.toContain("duration=multi-day");
        // The way to the longer journeys is always there.
        expect(links).toContain(`${root}/circuits`);
      }
      await page.goto(`${root}/build-your-trip?tours=${circuits[0].slug},${publicTour}`);
      await expect(page.getByTestId(`tb-item-${circuits[0].slug}`)).toHaveCount(0);
      await expect(page.getByTestId(`tb-item-${publicTour}`)).toBeVisible();

      // Each circuit is listed once, under its own address.
      const sitemap = await (await request.get("/sitemap.xml")).text();
      for (const circuit of circuits) {
        expect(sitemap).toContain(`${root}/circuits/${circuit.slug}<`);
        expect(sitemap).not.toContain(`/tours/${circuit.slug}`);
      }
    });
  }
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
