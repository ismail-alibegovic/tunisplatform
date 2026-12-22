import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// A shared trip runs from four people on the departure. The guest reads it where they book.
const DAY_TRIP = "el-jem-kairouan-monastir-heritage";
const LINE = "Departures need at least 4 people";
const BELOW = "If fewer than 4 people book";
const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true }).first();

test("a Standard excursion states the rule, VIP does not", async ({ page }) => {
  await page.goto(`/en/tours/${DAY_TRIP}`);
  await waitForInteractive(page);
  const panel = page.getByTestId("desktop-booking-module");
  await expect(panel).toContainText(LINE);
  await panel.locator("[data-tour-type='private']").click();
  await expect(panel).not.toContainText(LINE);
});

test("the checkout says what happens below four, only to a smaller party", async ({ page }) => {
  await page.goto(`/en/tours/${DAY_TRIP}`);
  await waitForInteractive(page);
  await visible(page, "booking-submit-btn").click();
  await visible(page, "autofill-demo-guest").click();
  await visible(page, "checkout-continue-step5").click();
  const review = page.getByTestId("checkout-step-5");
  await expect(review).toContainText(LINE);
  await expect(review).toContainText(BELOW);

  await page.goto(`/en/tours/${DAY_TRIP}`);
  await waitForInteractive(page);
  for (let i = 0; i < 2; i += 1) await visible(page, "adults-increment").click();
  await visible(page, "booking-submit-btn").click();
  await visible(page, "autofill-demo-guest").click();
  await visible(page, "checkout-continue-step5").click();
  await expect(review).toContainText(LINE);
  await expect(review).not.toContainText(BELOW);
});

test("a plan's request states the rule for its Standard excursions only", async ({ page }) => {
  await page.goto(`/en/build-your-trip?tours=${DAY_TRIP}&city=monastir`);
  await waitForInteractive(page);
  await visible(page, "tb-estimate-request").click();
  const recap = page.getByTestId("tb-request-recap");
  await expect(recap).toContainText(LINE);
  await expect(recap).toContainText(BELOW);

  await page.goto(`/en/build-your-trip?tours=${DAY_TRIP}&city=monastir&format=vip`);
  await waitForInteractive(page);
  await visible(page, "tb-estimate-request").click();
  await expect(recap).toBeVisible();
  await expect(recap).not.toContainText(LINE);
});

test("a circuit does not mention it", async ({ page }) => {
  await page.goto("/en/circuits/ten-day-grand-tour-of-tunisia");
  await expect(page.locator("main")).not.toContainText(LINE);
});
