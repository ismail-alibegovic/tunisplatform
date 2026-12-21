import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

/**
 * The only Djerba timetable we have is another company's, for 2025. Until the
 * operator confirms one for the new season (`confirmation` in
 * data/djerba-pickup.json), no page may show or keep a pickup time.
 */
const TOURS = [
  "djerba-hidden-gems-half-day",
  "djerba-crocodile-park-heritage-museum",
  "djerba-ksar-ghilane-matmata-jeep-day",
  "djerba-cultural-and-berber-heritage-day",
];
const JEEP = TOURS[2];
const CLOCK = /\b\d{1,2}:\d{2}\b/;

test.describe("Djerba hotel pickup, timetable not confirmed", () => {
  test("tour pages ask for the hotel and give no hour", async ({ page }) => {
    for (const slug of TOURS) {
      await page.goto(`/en/tours/${slug}`);
      await waitForInteractive(page);
      await expect(page.getByTestId("booking-pickup-section"), slug).toHaveCount(0);
      await expect(page.getByTestId("pickup-hotel-finder"), slug).toHaveCount(0);
      await expect(page.locator("main"), slug).toContainText(/confirmed by your guide|guide confirms/i);
      await expect(page.locator("main"), slug).not.toContainText(CLOCK);
    }
  });

  test("a link with a listed hotel cannot bring an hour into checkout", async ({ page }) => {
    await page.goto(`/en/tours/${JEEP}?hotel=g08-calimera`);
    await waitForInteractive(page);
    await page.getByTestId("booking-submit-btn").first().click();
    await expect(page.getByTestId("checkout-step-1")).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/06:45|2025/);
    await page.getByTestId("checkout-continue-step2").click();
    await page.getByTestId("autofill-demo-guest").click();
    await page.getByTestId("checkout-continue-step3").click();
    await expect(page.getByTestId("checkout-step-4")).toBeVisible();
    await page.getByTestId("checkout-continue-step5").click();
    await expect(page.getByTestId("checkout-step-5")).toBeVisible();
    await expect(page.locator("main")).not.toContainText(CLOCK);
  });

  test("the price list and the Djerba page give no pickup range", async ({ page }) => {
    await page.goto("/en/price-list?region=djerba&hotel=g01-sun-club");
    await waitForInteractive(page);
    await expect(page.getByTestId("price-list-guide-confirms")).toContainText("not confirmed yet");
    await expect(page.locator("main")).not.toContainText(/exact time for your hotel/i);
    for (const cell of await page.getByTestId("row-times").filter({ visible: true }).all()) {
      await expect(cell).not.toContainText(CLOCK);
    }
    await page.goto("/en/destinations/djerba");
    await expect(page.getByTestId("djerba-pickup-finder")).toHaveCount(0);
    await expect(page.locator("main")).not.toContainText(CLOCK);
  });

  test("the planner keeps the chosen hotel and says the guide confirms the hour, in every language", async ({ page }) => {
    for (const lang of ["en", "pl", "fr", "de", "it", "bs"]) {
      await page.goto(`/${lang}/build-your-trip?city=djerba&tours=${JEEP}`);
      await waitForInteractive(page);
      await page.getByTestId("tb-estimate-request").click();
      const input = page.getByTestId("tb-hotel-input");
      await input.click();
      await input.fill("calimera");
      await page.locator('[data-testid="tb-hotel-option"][data-hotel-id="g08-calimera"]').click();
      await expect(input, lang).toHaveValue(/calimera/i);
      await expect(page.getByTestId("tb-guide-confirms"), lang).toBeVisible();
      await expect(page.locator("main"), lang).not.toContainText("06:45");
    }
  });
});
