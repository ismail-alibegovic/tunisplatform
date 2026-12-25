import { expect, test, type Page } from "@playwright/test";
import { toCircuitContact } from "./helpers/booking";
import excursions from "../data/excursions.json";
import { showWholeList, waitForInteractive } from "./helpers/ready";

// The journeys adapted from the December 2026 catalogue review, and the
// multi-day detail every circuit page now carries.
const NEW = excursions.filter((tour) => "circuit" in tour && tour.circuit);
const AUTHENTIC = "five-day-authentic-tunisia-zaghouan-carthage-cap-bon";
const COAST = "eight-day-coast-and-oasis-from-your-hotel";
const SEVEN = "seven-day-north-to-south-grand-circuit";

const fillContact = async (page: Page, prefix: string) => {
  await page.locator(`#${prefix}-firstName`).fill("Amira");
  await page.locator(`#${prefix}-lastName`).fill("Ben Salem");
  await page.locator(`#${prefix}-email`).fill("amira@example.com");
  await page.locator(`#${prefix}-phone`).fill("+216 55 123 456");
};
const storedQuote = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem("adaymore_custom_trip_quotes_v1") ?? "[]")[0],
  );
const plus = (page: Page, id: string) =>
  page.getByTestId(id).locator("xpath=following-sibling::button").click();
const noOverflow = async (page: Page, label: string) => {
  const width = page.viewportSize()!.width;
  expect(await page.evaluate(() => document.body.scrollWidth), label).toBeLessThanOrEqual(width);
};

test.describe("Journeys from the catalogue review", () => {
  test("there are four, all proposed", () => {
    expect(NEW.map((tour) => tour.slug).sort()).toEqual(
      [
        AUTHENTIC,
        COAST,
        "eleven-day-classic-grand-tour-cap-bon-zaghouan",
        // Added after the full Carrefour and FRAM re-review.
        "eight-day-roman-north-west-bizerte-dougga-sbeitla",
      ].sort(),
    );
    for (const tour of NEW) expect(tour.confirmationStatus).toBe("sample-unconfirmed");
  });

  for (const lang of ["en", "pl"] as const) {
    for (const tour of NEW) {
      test(`${tour.durationDays}-day page shows stays, meals, ends and options (${lang}, ${tour.slug})`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(`/${lang}/circuits/${tour.slug}`);
        await expect(page.locator("h1")).not.toHaveText(/^\s*$/);
        await expect(page.getByTestId("circuit-notice")).toHaveAttribute("data-proposed", "true");
        await expect(page.getByTestId("circuit-gallery")).toBeVisible();
        await expect(page.getByTestId("circuit-days").locator("> li")).toHaveCount(tour.durationDays);
        await expect(page.getByTestId("circuit-stay-card")).toHaveCount(tour.circuit!.accommodations.length);
        for (const stay of await page.getByTestId("circuit-stay-card").all()) {
          await expect(stay).not.toHaveAttribute("data-status", "operator-confirmed");
        }
        await expect(page.getByTestId("circuit-meals").locator("tbody tr")).toHaveCount(tour.durationDays);
        await expect(page.getByTestId("circuit-endpoints")).toBeVisible();
        await expect(page.getByTestId("circuit-important")).toBeVisible();
        await expect(page.getByTestId("circuit-tier-table")).toBeVisible();
        if (lang === "pl") {
          await expect(page.getByTestId("circuit-meals")).toContainText(/Śniadanie/);
          await expect(page.locator("main")).not.toContainText(/Shared departure|Price on request|Night:/);
        }
        await expect(page.locator("body")).not.toContainText(/(?<![\d.,\s])\s?0\s?€|€\s?0(?![\d.,])/);
        expect(errors).toEqual([]);
        await noOverflow(page, `${lang} ${tour.slug}`);
      });
    }
  }

  test("the 5-day journey follows the agreed order of nights", async ({ page }) => {
    await page.goto(`/en/circuits/${AUTHENTIC}`);
    const days = page.getByTestId("circuit-days");
    await expect(days).toContainText("Arrival and Hammamet");
    await expect(days).toContainText("Zaghouan, the guesthouse and Zriba El Oulia");
    await expect(days).toContainText("Carthage, Sidi Bou Saïd and the medina of Tunis");
    await expect(days).toContainText("Korbous, Nabeul and Hammamet");
    const stays = page.getByTestId("circuit-stay-card");
    await expect(stays.nth(0)).toContainText("Nights 1, 4");
    await expect(stays.nth(1)).toContainText("Nights 2–3");
    await expect(stays.nth(1)).toContainText(/Illustrative photo/);
    await expect(page.locator("body")).not.toContainText("Dar Zaghouan");
  });

  test("older circuits settle lunch and leave the other meals to the offer", async ({ page }) => {
    await page.goto(`/en/circuits/${SEVEN}`);
    await expect(page.getByTestId("circuit-meals")).toContainText("Your offer lists every meal.");
    await expect(page.getByTestId("circuit-meals")).toContainText("Lunch not included");
    await expect(page.getByTestId("circuit-meals").locator("table")).toHaveCount(0);
  });
});

test.describe("Requesting a whole journey", () => {
  test("arrival, rooms, language, stay, pickup place and beach nights reach the request, with no optional extras", async ({ page }) => {
    const wide = (page.viewportSize()?.width ?? 1280) >= 1024;
    await page.goto(`/en/circuits/${AUTHENTIC}`);
    await waitForInteractive(page);
    // Where it starts and ends stands beside town and date, on the page or in the sheet's first step.
    const setEnds = async (scope: string) => {
      await page.locator(`#${scope}-arrival`).selectOption("enfidha-airport");
      await page.locator(`#${scope}-departure`).selectOption("hotel");
    };
    if (wide) {
      await expect(page.getByTestId("panel-total")).toContainText(/request/i);
      await setEnds("panel");
      await page.getByTestId("circuit-request").click();
    } else {
      await page.getByTestId("circuit-request-mobile").click();
    }
    const sheet = page.getByTestId("circuit-request-sheet");
    if (!wide) await setEnds("sheet");
    await toCircuitContact(page);
    // The journey settings are optional and arrive folded, already filled in.
    await expect(sheet.getByTestId("journey-options")).toBeHidden();
    await expect(sheet.getByTestId("journey-options-toggle")).toContainText(/Optional, already filled in/);
    await sheet.getByTestId("journey-options-toggle").locator("summary").click();
    await expect(sheet.getByTestId("journey-options")).toBeVisible();
    await plus(page, "sheet-room-single");
    await expect(sheet.getByTestId("sheet-rooms-hint")).toContainText("Beds: 3");
    await sheet.locator("#sheet-language").selectOption("pl");
    await sheet.locator("#sheet-stay").selectOption("upgrade");
    // Optional extras are withdrawn; the pickup is a place, and the guide sets the time.
    await expect(sheet.locator("[data-testid^='sheet-experience-']")).toHaveCount(0);
    await expect(sheet.locator("input[type='time']")).toHaveCount(0);
    await sheet.getByTestId("sheet-pickup").fill("Hotel Royal Thalassa, Monastir");
    await plus(page, "sheet-beach");
    await plus(page, "sheet-beach");
    await fillContact(page, "circuit");
    await page.getByTestId("circuit-send").click();
    const receipt = page.getByTestId("journey-receipt");
    await expect(receipt).toContainText(/DYQ-\d{4}-/);
    await expect(receipt).toContainText("Enfidha airport / Hotel");
    await expect(receipt).toContainText("Hotel Royal Thalassa, Monastir");
    await expect(receipt).not.toContainText(/pottery|optional extra/i);
    const quote = await storedQuote(page);
    expect(quote.pickupHotel).toBe("Hotel Royal Thalassa, Monastir");
    expect(quote.journey.experiences).toBeUndefined();
    expect(quote.journey).toMatchObject({
      kind: "circuit",
      arrival: "enfidha-airport",
      departure: "hotel",
      guideLanguage: "pl",
      beachNights: 2,
      stay: "finest",
      rooms: { double: 1, twin: 0, single: 1, triple: 0 },
    });
  });

  test("customising keeps the original route beside the changes", async ({ page }) => {
    await page.goto(`/en/circuits/${AUTHENTIC}`);
    await page.getByTestId("circuit-personalise").click();
    await expect(page.getByTestId("journey-based-on")).toBeVisible();
    await expect(page.getByTestId("journey-days")).toHaveValue("5");
    await plus(page, "journey-leisure");
    await plus(page, "journey-beach");
    await plus(page, "journey-beach");
    await page.getByTestId("journey-add-places").fill("Bizerte");
    const compare = page.getByTestId("journey-compare");
    await expect(compare).toContainText("Original route");
    await expect(compare).toContainText("5 days");
    await expect(compare).toContainText("8 days");
    await expect(compare).toContainText("Bizerte");
    await expect(page.getByTestId("journey-summary")).toContainText("Extra free days: +1");
    await expect(page.getByTestId("journey-summary")).toContainText("Beach nights: +2");
  });
});

test.describe("Finding a journey", () => {
  test("collections, start point and kind of night narrow the list and stay in the address", async ({ page }) => {
    await page.goto("/en/circuits");
    await waitForInteractive(page);
    await page.getByTestId("circuit-collection-first-visit").click();
    await expect(page.getByTestId(`circuit-card-${AUTHENTIC}`)).toBeVisible();
    await expect(page).toHaveURL(/collection=first-visit/);
    await page.getByTestId("circuit-collection-first-visit").click();
    await expect(page.getByTestId("circuit-stay")).toBeVisible();
    await page.getByTestId("circuit-stay").selectOption("guesthouse");
    // Zaghouan guesthouse (5 and 11 days).
    await expect(page.getByTestId("circuits-list").locator("[data-testid^='circuit-card-']")).toHaveCount(2);
    await page.getByTestId("circuit-start").selectOption("enfidha-airport");
    await expect(page).toHaveURL(/stay=guesthouse/);
    await expect(page).toHaveURL(/from=enfidha-airport/);
    await page.reload();
    await expect(page.getByTestId("circuits-list").locator("[data-testid^='circuit-card-']")).toHaveCount(2);
    await page.getByTestId("circuit-budget").selectOption("to-500");
    await expect(page.getByTestId("circuits-none")).toBeVisible();
  });

  test("a new journey can be compared with an older one", async ({ page }) => {
    await page.goto("/en/circuits");
    await showWholeList(page, "circuits-show-more");
    await page.getByTestId(`compare-toggle-${AUTHENTIC}`).first().click();
    await page.getByTestId(`compare-toggle-${SEVEN}`).first().click();
    await page.goto(`/en/compare?kind=circuits&circuits=${AUTHENTIC},${SEVEN}`);
    await expect(page.locator("main")).toContainText("Zaghouan");
  });
});
