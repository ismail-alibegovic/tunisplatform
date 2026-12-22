import { expect, test, type Page } from "@playwright/test";
import { continueFromDetails, fillGuest } from "./helpers/booking";
import { waitForInteractive } from "./helpers/ready";

// The operator's timetable (data/djerba-pickup.json), column by column. Times
// here are typed from the printed document, not read back from the data.
const HALF_DAY = "djerba-hidden-gems-half-day"; // Island Tour morning / afternoon
const EXPLORE = "djerba-crocodile-park-heritage-museum"; // Djerba Explore morning / afternoon
const JEEP = "djerba-ksar-ghilane-matmata-jeep-day"; // Ksar Ghilane
const CULTURE = "djerba-cultural-and-berber-heritage-day"; // no timetable row

async function chooseHotel(page: Page, testId: string, query: string, hotelId: string) {
  const input = page.getByTestId(`${testId}-hotel-input`);
  await input.click();
  await input.fill(query);
  await page.locator(`[data-testid="${testId}-hotel-option"][data-hotel-id="${hotelId}"]`).click();
}

test.describe("Djerba hotel pickup", () => {
  test("a half-day excursion needs morning or afternoon, then shows the hotel's time", async ({ page }) => {
    await page.goto(`/en/tours/${HALF_DAY}`);
    await waitForInteractive(page);
    const section = page.getByTestId("booking-pickup-section").first();
    await expect(section).toBeVisible();

    await chooseHotel(page, "booking", "sun club", "g01-sun-club");
    await expect(page.getByTestId("booking-needs-session")).toBeVisible();
    await expect(page.getByTestId("booking-time-card")).toHaveCount(0);

    await page.getByTestId("booking-session-morning").click();
    await expect(page.getByTestId("booking-time")).toHaveText("07:00");
    await page.getByTestId("booking-session-afternoon").click();
    await expect(page.getByTestId("booking-time")).toHaveText("13:15");

    // Column 4 (Aldiana): 07:15 in the morning, 13:30 in the afternoon.
    await chooseHotel(page, "booking", "aldiana", "g04-aldiana");
    await expect(page.getByTestId("booking-time")).toHaveText("13:30");
    await page.getByTestId("booking-session-morning").click();
    await expect(page.getByTestId("booking-time")).toHaveText("07:15");
  });

  test("a hotel that is not listed gets no time: the guide confirms it", async ({ page }) => {
    await page.goto(`/en/tours/${EXPLORE}`);
    await waitForInteractive(page);
    const input = page.getByTestId("booking-hotel-input");
    await input.click();
    await input.fill("Hotel Imaginaire Plage");
    await page.getByTestId("booking-hotel-not-listed").click();
    await expect(page.getByTestId("booking-guide-confirms")).toContainText(/guide will confirm/i);
    await expect(page.getByTestId("booking-time-card")).toHaveCount(0);
  });

  test("a near name is only suggested, never chosen for the guest", async ({ page }) => {
    await page.goto(`/en/tours/${JEEP}`);
    await waitForInteractive(page);
    const input = page.getByTestId("booking-hotel-input");
    await input.click();
    await input.fill("vincci");
    await expect(page.getByTestId("booking-hotel-options")).toBeVisible();
    await expect(page.getByTestId("booking-time-card")).toHaveCount(0);
  });

  test("Ksar Ghilane shows the early pickup of its column", async ({ page }) => {
    await page.goto(`/en/tours/${JEEP}`);
    await waitForInteractive(page);
    await chooseHotel(page, "booking", "calimera", "g08-calimera");
    // Column 8: 06:45.
    await expect(page.getByTestId("booking-time")).toHaveText("06:45");
  });

  test("the private cultural day has no timetable: the hotel is chosen, the guide confirms the time", async ({ page }) => {
    await page.goto(`/en/tours/${CULTURE}`);
    await waitForInteractive(page);
    await page.getByTestId("booking-hotel-input").click();
    await page.getByTestId("booking-hotel-option").first().click();
    await expect(page.getByTestId("booking-guide-confirms")).toBeVisible();
    await expect(page.getByTestId("booking-time")).toHaveCount(0);
    await expect(page.getByTestId("pickup-hotel-finder")).toHaveCount(0);
  });

  test("keyboard: arrows and Enter pick a hotel", async ({ page }) => {
    await page.goto(`/en/tours/${JEEP}`);
    await waitForInteractive(page);
    const input = page.getByTestId("booking-hotel-input");
    await input.click();
    await input.fill("calimera");
    await input.press("ArrowDown");
    await input.press("ArrowUp");
    await input.press("Enter");
    await expect(page.getByTestId("booking-time")).toHaveText("06:45");
  });

  test("the time follows the hotel into checkout and the summary", async ({ page }) => {
    await page.goto(`/en/tours/${JEEP}`);
    await waitForInteractive(page);
    await chooseHotel(page, "booking", "calimera", "g08-calimera");
    await page.getByTestId("booking-submit-btn").first().click();

    await expect(page.getByTestId("checkout-summary-pickup-time")).toContainText("06:45");
    // The hotel is known, so it is not asked for again.
    await expect(page.getByTestId("checkout-pickup-section")).toHaveCount(0);
    await fillGuest(page);
    await continueFromDetails(page);
    await expect(page.getByTestId("payment-summary-pickup-time")).toContainText("06:45");
  });

  test("a hotel first named at the checkout gets its time there", async ({ page }) => {
    await page.goto(`/en/tours/${JEEP}`);
    await waitForInteractive(page);
    await page.getByTestId("booking-submit-btn").first().click();
    await chooseHotel(page, "checkout", "calimera", "g08-calimera");
    await expect(page.getByTestId("checkout-time")).toHaveText("06:45");
    await expect(page.getByTestId("checkout-summary-pickup-time")).toContainText("06:45");
  });

  test("the Djerba page finds a pickup time by hotel", async ({ page }) => {
    await page.goto(`/en/destinations/djerba`);
    await waitForInteractive(page);
    await page.getByTestId("djerba-finder-tour").selectOption(JEEP);
    await chooseHotel(page, "djerba-finder", "calimera", "g08-calimera");
    await expect(page.getByTestId("djerba-finder-time")).toHaveText("06:45");
  });

  test("Plan Your Own on Djerba lists each excursion's pickup for the chosen hotel", async ({ page }) => {
    await page.goto(`/en/build-your-trip?city=djerba&tours=${JEEP}`);
    await waitForInteractive(page);
    await page.getByTestId("tb-estimate-request").click();
    await chooseHotel(page, "tb", "calimera", "g08-calimera");
    await page.goBack();
    await expect(page.getByTestId(`tb-item-pickup-${JEEP}`)).toContainText("06:45");
  });

  test("the pickup selector works in every language", async ({ page }) => {
    for (const lang of ["en", "pl", "fr", "de", "it", "bs"]) {
      await page.goto(`/${lang}/tours/${JEEP}`);
      await waitForInteractive(page);
      await chooseHotel(page, "booking", "calimera", "g08-calimera");
      await expect(page.getByTestId("booking-time"), lang).toHaveText("06:45");
      await expect(page.getByTestId("booking-time-note"), lang).toContainText("2025");
    }
  });

  test("mainland excursions without a timetable ask for the hotel too, and promise no time", async ({ page }) => {
    await page.goto(`/en/tours/monastir-ribat-medina-half-day`);
    await waitForInteractive(page);
    await page.getByTestId("booking-hotel-input").click();
    await page.getByTestId("booking-hotel-option").first().click();
    await expect(page.getByTestId("booking-guide-confirms")).toBeVisible();
    await expect(page.getByTestId("booking-time")).toHaveCount(0);
  });
});
