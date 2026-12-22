import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// The whole way from an offer to the confirmation, on a phone.
test.use({ viewport: { width: 390, height: 844 } });
const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true }).first();
const open = async (page: Page, url: string) => {
  await page.goto(url);
  await waitForInteractive(page);
};
const LATER = "To be confirmed";

// The first has a zone and a free hotel field, the second the list of hotels.
for (const [slug, city] of [["el-jem-kairouan-monastir-heritage", "hammamet"], ["el-jem-kairouan-day", "monastir"]]) {
  test(`${slug}: a guest without a hotel yet can still book`, async ({ page }) => {
    await open(page, `/en/tours/${slug}?city=${city}`);
    await visible(page, "mobile-booking-open-btn").click();
    await visible(page, "children-increment").click();
    const total = (await visible(page, "booking-total-price").innerText()).trim();
    await visible(page, "booking-submit-btn").click();
    await visible(page, "input-first-name").fill("Amira");
    await visible(page, "input-last-name").fill("Ben Salem");
    await visible(page, "input-email").fill("amira@example.com");
    await visible(page, "input-phone").fill("+216 55 123 456");
    await visible(page, "input-nationality").fill("Poland");
    await visible(page, "mobile-checkout-continue").click();

    const review = page.getByTestId("checkout-step-5");
    await expect(review).toContainText(LATER);
    await expect(review).toContainText("1 Child");
    await expect(page.getByTestId("mobile-checkout-bar")).toContainText(total);
    await page.getByTestId("terms-consent-checkbox").check();
    await visible(page, "mobile-checkout-continue").click();
    await expect(page.locator("main")).toContainText(LATER);
    await page.getByTestId("simulate-payment-success").click();
    await expect(page).toHaveURL(/\/booking\/confirmation\//, { timeout: 15_000 });
    await expect(page.locator("main")).toContainText(LATER);
  });
}

test("the header button opens the plan's request, and typed details survive leaving it", async ({ page }) => {
  await open(page, "/en/build-your-trip?tours=el-jem-kairouan-monastir-heritage&city=monastir");
  await expect(visible(page, "tb-item-el-jem-kairouan-monastir-heritage")).toBeVisible();
  await page.getByRole("link", { name: /adaymore/i }).first().click();
  await expect(page).toHaveURL(/\/en$/);
  await page.getByTestId("header-book").click();
  const sheet = page.getByTestId("tb-request-sheet");
  await expect(sheet).toBeVisible();
  await page.locator("#tb-first-name").fill("Amira");
  await page.locator("#tb-email").fill("amira@example.com");
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await page.getByTestId("header-book").click();
  await expect(page.locator("#tb-first-name")).toHaveValue("Amira");
  await expect(page.locator("#tb-email")).toHaveValue("amira@example.com");
});

test("a circuit keeps the typed details when the choice changes", async ({ page }) => {
  await open(page, "/en/circuits/ten-day-grand-tour-of-tunisia");
  await visible(page, "circuit-request-mobile").click();
  const sheet = page.getByTestId("circuit-request-sheet");
  await sheet.locator("#circuit-firstName").fill("Amira");
  await sheet.locator("#circuit-lastName").fill("Ben Salem");
  await sheet.locator("#circuit-email").fill("amira@example.com");
  await sheet.locator("#circuit-phone").fill("+216 55 123 456");
  const total = sheet.getByTestId("sheet-total");
  const before = await total.innerText();
  await sheet.getByRole("button", { name: /children/i }).last().click();
  await expect(total).not.toHaveText(before);
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/ten-day-grand-tour-of-tunisia/);
  await visible(page, "circuit-request-mobile").click();
  await expect(sheet.locator("#circuit-firstName")).toHaveValue("Amira");
  await page.getByTestId("circuit-send").click();
  await expect(sheet).toContainText(/ADQ-\d{4}-/);
});

test("on a laptop a circuit keeps its price and button on screen while the guest reads", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await open(page, "/en/circuits/ten-day-grand-tour-of-tunisia");
  for (const y of [500, 2500, 6000]) {
    await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
    await expect(page.getByTestId("circuit-request"), `at ${y}px`).toBeInViewport({ ratio: 1 });
    await expect(page.getByTestId("panel-total"), `at ${y}px`).toBeInViewport({ ratio: 1 });
  }
  // The choices above them stay within reach.
  await page.getByTestId("circuit-panel").getByRole("button", { name: /children/i }).last().click();
  await page.getByTestId("circuit-request").click();
  await expect(page.getByTestId("circuit-request-sheet")).toBeVisible();
});
