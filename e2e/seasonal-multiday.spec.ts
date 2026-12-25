import { expect, test, type Page } from "@playwright/test";
import { toCircuitContact } from "./helpers/booking";
import excursions from "../data/excursions.json";
import { showWholeList, waitForInteractive } from "./helpers/ready";

// Seasonal emphasis on the homepage and the longer, proposed journeys.
const proposed = excursions.filter(
  (tour) => tour.confirmationStatus === "sample-unconfirmed" && tour.durationDays >= 3,
);
const GRAND = "ten-day-grand-tour-of-tunisia";
const UNESCO = "nine-day-unesco-heritage-journey";
// A three-day circuit: like every circuit it runs November to April only.
const CAMEL = "three-day-sahara-camel-bivouac-trek";

const picks = (page: Page) =>
  page
    .getByTestId("season-pick")
    .evaluateAll((all) => all.map((item) => item.querySelector("a")?.getAttribute("href") ?? ""));

const noOverflow = async (page: Page, label: string) => {
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.body.scrollWidth), label).toBeLessThanOrEqual(width);
};

test.describe("Routes added in December 2026", () => {
  for (const [slug, days] of [["seven-day-southern-tunisia-trek", 7], ["thirteen-day-all-tunisia-circuit", 13]] as const) {
    test(`${slug}: on request, every day listed, meals in one sentence`, async ({ page }) => {
      await page.goto(`/en/circuits/${slug}`);
      await expect(page.locator("main")).toContainText("Price on request");
      await expect(page.locator("main")).toContainText(`${days} days`);
      await expect(page.locator("#meals table")).toHaveCount(0);
      await expect(page.locator("#meals")).toContainText(/offer lists every meal/i);
      await expect(page.locator("#meals")).toContainText("Lunch not included");
      await noOverflow(page, slug);
      await page.setViewportSize({ width: 390, height: 844 });
      await expect(page.getByTestId("circuit-mobile-bar")).toContainText(new RegExp(`^${days} days\\s*Price on request`));
      await noOverflow(page, `${slug} phone`);
      await page.setViewportSize({ width: 1366, height: 850 });
      await page.goto("/en/circuits");
      await showWholeList(page, "circuits-show-more");
      await expect(page.locator(`main a[href="/en/circuits/${slug}"]`).first()).toBeVisible();
    });
  }
});

test.describe("Seasonal homepage", () => {
  test("winter puts journeys first, summer keeps to hotel excursions, and the choice is kept", async ({ page }) => {
    await page.goto("/en");
    await page.getByTestId("season-tab-winter").click();
    await expect(page.getByTestId("season-focus")).toContainText(/journeys/i);
    let hrefs = await picks(page);
    expect(hrefs.filter((href) => href.includes("/circuits/")).length).toBe(3);
    await expect(page.getByTestId("season-all")).toHaveAttribute("href", /\/en\/circuits\?season=winter/);
    await expect(page.getByTestId("journey-split-order")).toHaveAttribute("data-first", "journey");

    await page.getByTestId("season-tab-summer").click();
    await expect(page.getByTestId("season-focus")).toContainText(/hotel|excursion|day/i);
    hrefs = await picks(page);
    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs.some((href) => href.includes("/circuits/"))).toBe(false);
    await expect(page.getByTestId("season-all")).toHaveAttribute("href", /\/en\/tours\?/);
    await expect(page.getByTestId("journey-split-order")).not.toHaveAttribute("data-first", "journey");

    await page.reload();
    await expect(page.getByTestId("season-tab-summer")).toHaveAttribute("aria-pressed", "true");
    expect((await picks(page)).some((href) => href.includes("/circuits/"))).toBe(false);
  });

  test("holiday dates chosen in the catalogue set the season", async ({ page }) => {
    await page.goto("/en/tours?date=2027-01-10");
    await page.waitForFunction(() => localStorage.getItem("adaymore_travel_dates_v1")?.includes("2027-01-10"));
    await page.goto("/en");
    await expect(page.getByTestId("season-tab-winter")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("season-tab-winter")).toContainText(/your dates/i);
    expect((await picks(page)).some((href) => href.includes("/circuits/"))).toBe(true);
  });

  test("spring mixes both, in Polish on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pl");
    // The tabs are server-rendered; a click before the page is interactive is lost.
    await waitForInteractive(page);
    await page.getByTestId("season-tab-spring").click();
    await expect(page.getByTestId("season-tab-spring")).toHaveAttribute("aria-pressed", "true");
    // Wait for the picks to re-render after the tab change.
    await expect
      .poll(async () => (await picks(page)).filter((href) => href.includes("/circuits/")).length)
      .toBe(2);
    const hrefs = await picks(page);
    expect(hrefs.filter((href) => !href.includes("/circuits/")).length).toBe(2);
    await expect(page.getByTestId("season-other")).toHaveAttribute("href", /\/pl\/circuits/);
    await noOverflow(page, "pl home 390");
  });
});

test.describe("Finding a longer journey", () => {
  test("season, interest, length and date choices narrow the list and stay in the address", async ({ page }) => {
    await page.goto("/en/circuits");
    await waitForInteractive(page);
    for (const days of [8, 9, 10, 11]) {
      await page.getByTestId(`circuit-days-${days}`).click();
      await expect(page).toHaveURL(new RegExp(`days=${days}`));
      const expected = excursions.filter((tour) => tour.durationDays === days).length;
      expect(expected).toBeGreaterThan(0);
      await expect(page.getByTestId("circuits-list").locator("[data-testid^='circuit-card-']")).toHaveCount(expected);
    }
    // The chosen length, clicked again, lets every length back in.
    await page.getByTestId("circuit-days-11").click();
    await expect(page).not.toHaveURL(/days=/);

    // Circuits run November–April, so summer is not offered as a circuit season.
    await expect(page.getByTestId("circuit-season-summer")).toHaveCount(0);
    await page.getByTestId("circuit-season-winter").click();
    await expect(page).toHaveURL(/season=winter/);
    await expect(page.getByTestId(`circuit-card-${CAMEL}`)).toBeVisible();

    await page.getByTestId("circuit-theme").selectOption("heritage");
    await expect(page.getByTestId(`circuit-card-${UNESCO}`)).toBeVisible();
    await expect(page.getByTestId(`circuit-card-${CAMEL}`)).toHaveCount(0);

    await page.getByTestId("circuit-clear").click();
    await expect(page).toHaveURL(/\/en\/circuits(#.*)?$/);
    // A July start is outside the circuit season for every route of three days or more.
    await page.getByTestId("circuit-date").fill("2027-07-15");
    await expect(page.getByTestId(`circuit-card-${CAMEL}`)).toHaveCount(0);
    await expect(page.getByTestId(`circuit-card-${GRAND}`)).toHaveCount(0);
    // The whole trip must fit: ten days from 25 April end in May, four days do not.
    await page.getByTestId("circuit-date").fill("2027-04-25");
    await expect(page.getByTestId(`circuit-card-${GRAND}`)).toHaveCount(0);
    await expect(page.getByTestId("circuit-card-four-day-northern-roman-coral-coast-unesco-circuit")).toBeVisible();
    // Three days with a night in the desert are over by 31 March at the latest.
    await expect(page.getByTestId(`circuit-card-${CAMEL}`)).toHaveCount(0);
    await page.getByTestId("circuit-date").fill("2027-01-15");
    // The list has changed once this card is back; only then is the rest behind the button.
    await expect(page.getByTestId(`circuit-card-${CAMEL}`)).toBeVisible();
    await showWholeList(page, "circuits-show-more");
    await expect(page.getByTestId(`circuit-card-${GRAND}`)).toBeVisible();

    // The eleven-day classic has no camp night, so autumn stays open for it; the ten-day tour has one.
    await page.goto("/en/circuits?days=11&season=autumn");
    await expect(page.getByTestId("circuit-card-eleven-day-classic-grand-tour-cap-bon-zaghouan")).toBeVisible();
    await expect(page.getByTestId(`circuit-card-${GRAND}`)).toHaveCount(0);
    await expect(page.getByTestId("circuit-season-autumn")).toHaveAttribute("aria-pressed", "true");
  });

  test("filters that match nothing offer a tailor-made journey", async ({ page }) => {
    // Eleven days in July: outside the November–April circuit season.
    await page.goto("/en/circuits?days=11&date=2027-07-15");
    const none = page.getByTestId("circuits-none");
    await expect(none).toBeVisible();
    await expect(none.getByRole("link")).toHaveAttribute("href", /\/en\/tailor-made/);
  });

  test("proposed journeys are marked on the cards", async ({ page }) => {
    await page.goto("/en/circuits");
    await showWholeList(page, "circuits-show-more");
    for (const tour of proposed) {
      await expect(
        page.getByTestId(`circuit-card-${tour.slug}`).getByTestId("circuit-proposed"),
      ).toBeVisible();
    }
    await expect(
      page.getByTestId("circuit-card-seven-day-north-to-south-grand-circuit").getByTestId("circuit-proposed"),
    ).toHaveCount(0);
  });
});

test.describe("Proposed journey pages", () => {
  for (const lang of ["en", "pl"]) {
    test(`every proposed journey has its days, map, notice and a price on request (${lang})`, async ({ page }) => {
      for (const tour of proposed) {
        expect((await page.goto(`/${lang}/circuits/${tour.slug}`))!.status()).toBe(200);
        await expect(page.getByTestId("circuit-notice")).toHaveAttribute("data-proposed", "true");
        await expect(page.locator("[data-testid^='circuit-day-toggle-']")).toHaveCount(tour.durationDays);
        await expect(page.locator(".leaflet-container, [data-testid*='map']").first()).toBeVisible();
        const wide = page.viewportSize()!.width >= 1024;
        if (wide) {
          // Since the 2026 revision some proposals carry an indicative Standard price.
          const priced = tour.departureOptions.some((o) =>
            o.variants.some((v) => v.tourType === "group" && v.priceRule.adultPrice),
          );
          await expect(page.getByTestId("panel-total")).toContainText(
            priced ? /€/ : lang === "pl" ? /zapytanie/i : /request/i,
          );
          await expect(page.getByTestId("circuit-request")).toBeVisible();
        } else {
          await expect(page.getByTestId("circuit-request-mobile")).toBeVisible();
        }
        const images = await page.locator("main img").evaluateAll((all) =>
          all.filter((img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth === 0).length,
        );
        expect(images, `${tour.slug} broken images`).toBe(0);
      }
    });
  }

  test("a proposed journey can be saved, compared, customised and requested without saving", async ({ page }) => {
    await page.goto(`/en/circuits/${GRAND}`);
    const save = page.locator("button[aria-pressed]").filter({ hasText: /^Save/ }).first();
    await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "true");
    await page.getByTestId(`compare-toggle-${GRAND}`).click();
    await page.goto(`/en/circuits/${UNESCO}`);
    await page.getByTestId(`compare-toggle-${UNESCO}`).click();
    await page.getByTestId("circuit-compare-open").click();
    await expect(page).toHaveURL(/kind=circuits/);
    await expect(page.getByTestId("compare-view")).toContainText("10-Day Grand Tour");
    await expect(page.getByTestId("compare-view")).toContainText("9-Day UNESCO");

    await page.goto("/en/saved");
    await expect(page.getByTestId("saved-circuits")).toContainText("10-Day Grand Tour");

    await page.goto(`/en/circuits/${GRAND}`);
    await page.getByTestId("circuit-personalise").click();
    await expect(page).toHaveURL(new RegExp(`circuit=${GRAND}`));
    await expect(page.getByTestId("journey-days")).toHaveValue("10");

    await page.goto(`/en/circuits/${UNESCO}`);
    await waitForInteractive(page);
    const wide = page.viewportSize()!.width >= 1024;
    await page.getByTestId(wide ? "circuit-request" : "circuit-request-mobile").click();
    await toCircuitContact(page);
    await page.locator("#circuit-firstName").fill("Amira");
    await page.locator("#circuit-lastName").fill("Ben Salem");
    await page.locator("#circuit-email").fill("amira@example.com");
    await page.locator("#circuit-phone").fill("+216 55 123 456");
    await page.getByTestId("circuit-send").click();
    await expect(page.getByTestId("journey-receipt")).toContainText(/DYQ-\d{4}-/);
    const quote = await page.evaluate(
      () => JSON.parse(localStorage.getItem("adaymore_custom_trip_quotes_v1") ?? "[]")[0],
    );
    expect(quote.selectedTourSlugs).toEqual([UNESCO]);
    expect(quote.durationDays).toBe(9);
  });

  test("new pages fit narrow and wide screens in both languages", async ({ page }) => {
    test.setTimeout(120_000);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const lang of ["en", "pl"]) {
        for (const path of [`circuits/${GRAND}`, `circuits/${CAMEL}`, "circuits?season=winter&days=11"]) {
          await page.goto(`/${lang}/${path}`);
          await noOverflow(page, `/${lang}/${path} at ${width}px`);
        }
      }
    }
  });
});
