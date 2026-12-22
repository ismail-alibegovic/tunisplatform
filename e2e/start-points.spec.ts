import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// Excursions leave from a hotel; circuits run from arrival to departure, so
// they start and end at an airport unless the guest says otherwise.
test("an excursion asks for the hotel, also in Tunis, and never for an airport", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/tours/dougga-bulla-regia-testour-roman-day?city=tunis");
  await waitForInteractive(page);
  const card = page.getByTestId("desktop-booking-module");
  const hotel = card.getByTestId("booking-hotel-input");
  await expect(hotel).toBeVisible();
  await expect(card).not.toContainText(/airport/i);
  await hotel.fill("carlton");
  await card.getByTestId("booking-hotel-option").first().click();
  await expect(hotel).toHaveValue("Hotel Carlton");
  await expect(card.getByTestId("booking-guide-confirms")).toBeVisible();
  await card.getByTestId("booking-submit-btn").click();
  await expect(page).toHaveURL(/\/en\/checkout/);
  await expect(page.locator("main")).toContainText("Hotel Carlton");
});

test("a circuit shows its airports next to the town, and the hotel when asked", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/circuits/four-day-northern-roman-coral-coast-unesco-circuit?city=tunis");
  await waitForInteractive(page);
  const panel = page.getByTestId("circuit-panel");
  await expect(panel.locator("#panel-arrival")).toHaveValue("tunis-airport");
  await expect(panel.locator("#panel-departure")).toHaveValue("tunis-airport");
  await expect(panel.getByTestId("panel-transfer")).toHaveText("Transfers at the start and end are included.");
  await expect(page.getByTestId("circuit-included")).toContainText("Transfer from the airport or your hotel, and back at the end");
  await panel.locator("#panel-city").selectOption("monastir");
  await expect(panel.locator("#panel-arrival")).toHaveValue("monastir-airport");
  await panel.locator("#panel-departure").selectOption("enfidha-airport");
  await panel.getByTestId("circuit-request").click();
  const sheet = page.getByTestId("circuit-request-sheet");
  await expect(sheet.getByTestId("sheet-choice")).toContainText("Monastir airport");
  await expect(sheet.getByTestId("sheet-choice")).toContainText("Enfidha airport");
});

test("the camp night is offered from December to March, the hotel night all year", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/tours/two-day-sahara-express?city=monastir&date=2027-07-06");
  await waitForInteractive(page);
  const card = page.getByTestId("desktop-booking-module");
  await expect(card.getByTestId("booking-submit-btn")).toBeEnabled();
  const camp = card.getByTestId("booking-variant-mon-sah-grp-camp");
  await expect(camp).toContainText("December to March");
  await camp.click();
  await expect(card).toContainText("Nights in a desert camp are available from December to March only.");
  await expect(card.getByTestId("booking-submit-btn")).toBeDisabled();
});
