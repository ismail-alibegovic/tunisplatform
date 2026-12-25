import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

const SLUG = "el-jem-kairouan-monastir-heritage";
const CIRCUIT = "three-day-grand-sahara-tozeur-oases-circuit";

/** No word for the Standard package, in any language of the site. */
async function expectNoStandard(page: Page) {
  await expect(page.locator("main")).not.toContainText(/standard/i);
}

async function toPayment(page: Page) {
  await page.getByTestId("checkout-continue-step2").click();
  await page.getByTestId("autofill-demo-guest").click();
  await expect(page.getByTestId("input-first-name")).not.toHaveValue("");
  await expectNoStandard(page);
  await page.getByTestId("checkout-continue-step3").click();
  await expect(page.getByTestId("checkout-step-4")).toBeVisible();
  await expectNoStandard(page);
  await page.getByTestId("checkout-continue-step5").click();
  await expect(page.getByTestId("checkout-step-5")).toBeVisible();
  await expectNoStandard(page);
  await page.getByTestId("terms-consent-checkbox").check();
  await page.getByTestId("checkout-proceed-payment").click();
  await page.waitForURL(/\/checkout\/payment$/);
}

for (const locale of ["en", "pl", "fr", "de", "it", "bs"]) {
  test(`VIP pages in ${locale} never offer Standard`, async ({ page }) => {
    for (const path of ["", `/${SLUG}`, `/${CIRCUIT}`]) {
      await page.goto(`/${locale}/vip${path}`);
      await expect(page.locator("h1").first()).toBeVisible();
      await expectNoStandard(page);
    }
  });
}

test("every card in the VIP section stays in the VIP section", async ({ page }) => {
  await page.goto("/en/vip");
  const cards = page.locator('main a[href*="/vip/"]');
  expect(await cards.count()).toBeGreaterThan(20);
  await expect(page.locator('main a[href*="/en/tours/"], main a[href*="/en/circuits/"]')).toHaveCount(0);
});

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
  test(`a VIP booking stays VIP to the voucher at ${viewport.width}px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    await page.goto(`/en/vip/${SLUG}`);
    await waitForInteractive(page);
    await expect(page.getByTestId("inclusions-vip").first()).toContainText("Lunch included");
    await expect(page.getByTestId("inclusions-vip").first()).toContainText("Entrance tickets included");
    if (viewport.width < 1024) await page.getByTestId("mobile-booking-open-btn").click();
    await page.getByTestId("booking-submit-btn").first().click();
    await page.waitForURL(/\/checkout/);
    await expect(page.getByTestId("checkout-step-1")).toBeVisible();
    await expectNoStandard(page);
    await toPayment(page);
    await expectNoStandard(page);
    await page.getByTestId("simulate-payment-success").click();
    await page.waitForURL(/\/booking\/confirmation\//);
    const panel = page.getByTestId("voucher-inclusions");
    await expect(panel).toContainText("Lunch included");
    await expect(panel).toContainText("Entrance tickets included");
    await expectNoStandard(page);
  });
}

test("a Standard booking says lunch and tickets are not included, to the voucher", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto(`/en/tours/${SLUG}`);
  await waitForInteractive(page);
  await page.getByTestId("booking-submit-btn").first().click();
  await page.waitForURL(/\/checkout/);
  await expect(page.getByTestId("inclusions-standard").first()).toContainText("Lunch not included");
  await page.getByTestId("checkout-continue-step2").click();
  await page.getByTestId("autofill-demo-guest").click();
  await expect(page.getByTestId("input-first-name")).not.toHaveValue("");
  await page.getByTestId("checkout-continue-step3").click();
  await page.getByTestId("checkout-continue-step5").click();
  await page.getByTestId("terms-consent-checkbox").check();
  await page.getByTestId("checkout-proceed-payment").click();
  await page.getByTestId("simulate-payment-success").click();
  await page.waitForURL(/\/booking\/confirmation\//);
  const panel = page.getByTestId("voucher-inclusions");
  await expect(panel).toContainText("Lunch not included");
  await expect(panel).toContainText("Entrance tickets not included");
});
