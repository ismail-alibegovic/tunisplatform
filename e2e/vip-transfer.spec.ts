import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

for (const [name, viewport] of [["laptop", { width: 1366, height: 850 }], ["phone", { width: 390, height: 844 }]] as const) {
  test(`VIP transfer: airport, town, then the hotels of that town (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/en/build-your-trip?tab=transfer");
    await waitForInteractive(page);
    for (const code of ["MIR", "NBE", "TUN", "DJE"]) {
      await expect(page.getByTestId(`transfer-airport-${code}`)).toBeVisible();
    }
    await page.getByTestId("transfer-airport-NBE").click();
    await page.getByTestId("transfer-to-town").selectOption("hammamet");

    // The hotels stand there before a single letter is typed.
    const hotel = page.getByTestId("transfer-to-hotel");
    await hotel.click();
    const options = page.getByTestId("transfer-to-hotel-option");
    expect(await options.count()).toBeGreaterThan(30);
    await hotel.fill("steig");
    await expect(options).toHaveCount(1);
    await options.first().click();
    await expect(hotel).toHaveValue("Steigenberger");

    // Another town empties the hotel: it is not there.
    await page.getByTestId("transfer-to-town").selectOption("monastir");
    await expect(hotel).toHaveValue("");
    await hotel.fill("Hab");
    await options.filter({ hasText: /^Habib$/ }).click();

    await page.locator("#transfer-name").fill("Amira Mansour");
    await page.locator("#transfer-email").fill("amira@example.com");
    await page.locator("#transfer-phone").fill("+44 7700 900123");
    await page.getByTestId("transfer-enquiry-submit").click();
    const receipt = page.getByTestId("transfer-enquiry-receipt");
    await expect(receipt).toContainText("Enfidha-Hammamet (NBE)");
    await expect(receipt).toContainText("Habib, Monastir");
  });
}

test("a hotel that is not on the list is taken as typed, and the town is asked for", async ({ page }) => {
  await page.goto("/en/build-your-trip?tab=transfer");
  await waitForInteractive(page);
  await page.locator("#transfer-name").fill("Amira Mansour");
  await page.locator("#transfer-email").fill("amira@example.com");
  await page.locator("#transfer-phone").fill("+44 7700 900123");
  await page.getByTestId("transfer-enquiry-submit").click();
  await expect(page.getByTestId("transfer-to-error")).toBeVisible();
  await page.getByTestId("transfer-to-town").selectOption("djerba");
  await page.getByTestId("transfer-to-hotel").fill("Dar Imaginaire");
  await page.getByTestId("transfer-enquiry-submit").click();
  await expect(page.getByTestId("transfer-enquiry-receipt")).toContainText("Dar Imaginaire, Djerba");
});

test("from town to town: both ends offer the town and its hotels", async ({ page }) => {
  await page.goto("/en/build-your-trip?tab=transfer");
  await waitForInteractive(page);
  await page.getByTestId("transfer-type-private-transfer").click();
  await expect(page.getByTestId("transfer-airport-MIR")).toHaveCount(0);
  await page.getByTestId("transfer-from-town").selectOption("sousse");
  await page.getByTestId("transfer-from-hotel").click();
  expect(await page.getByTestId("transfer-from-hotel-option").count()).toBeGreaterThan(20);
  await page.getByTestId("transfer-from-hotel-option").first().click();
  await expect(page.getByTestId("transfer-from-hotel-option")).toHaveCount(0);
  await page.getByTestId("transfer-to-town").selectOption("tunis");
  await page.getByTestId("transfer-to-hotel").click();
  expect(await page.getByTestId("transfer-to-hotel-option").count()).toBeGreaterThan(5);
});

test.describe("VIP page", () => {
  for (const lang of ["en", "bs", "pl", "de", "fr", "it"]) {
    test(`says what every VIP package includes, without a price or Standard (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/vip`);
      const includes = page.getByTestId("vip-includes");
      await expect(includes).toBeVisible();
      await expect(includes).not.toContainText("€");
      await expect(page.locator("main")).not.toContainText(/standard/i);
      await expect(page.locator("main")).not.toContainText(/demo rates|demo cijene|demo-preise|stawki demo|tarifs (de )?démo|prezzi demo|tariffe demo/i);
      await expect(includes.getByTestId("vip-point")).toHaveCount(6);
    });
  }

  test("the homepage explains VIP without a price too", async ({ page }) => {
    await page.goto("/en");
    const block = page.getByTestId("home-vip");
    await expect(block).toContainText("For a day of your own");
    await expect(block).not.toContainText("€");
  });

  test("its transfer form suggests the hotels too", async ({ page }) => {
    await page.goto("/en/vip");
    await waitForInteractive(page);
    await page.getByRole("tab", { name: "VIP Transfer" }).click();
    await page.getByTestId("vip-transfer-to-town").selectOption("mahdia");
    await page.getByTestId("vip-transfer-to-hotel").click();
    await expect(page.getByTestId("vip-transfer-to-hotel-option").first()).toBeVisible();
  });
});
