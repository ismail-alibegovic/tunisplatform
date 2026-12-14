import { expect, test } from "@playwright/test";

const excursion = "monastir-ribat-medina-half-day";

for (const locale of ["en", "pl"]) {
  test(`the mobile group path reaches a comparable tour and adds it to the planner (${locale})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}`);

    const paths = page.getByTestId("home-trip-paths");
    await expect(paths.getByRole("link")).toHaveCount(4);
    await paths.locator('a[href$="format=standard"]').click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/tours\\?format=standard`));

    await page.getByTestId("catalogue-quick-city").selectOption("monastir");
    const halfDay = page.getByTestId("catalogue-duration-half-day");
    await halfDay.click();
    await expect(halfDay).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/city=monastir.*duration=half-day.*format=standard/);

    const catalogue = page.getByTestId("catalogue-results-grid");
    const tourLink = `h3 a[href*="/tours/${excursion}"]`;
    const title = catalogue.locator(tourLink);
    const card = catalogue.locator("article").filter({ has: page.locator(tourLink) });
    await expect(card.getByTestId("tour-card-price")).toContainText("26");
    await title.click();
    await expect(page).toHaveURL(/tier=standard.*city=monastir/);
    const comparison = page.getByTestId("tour-option-comparison");
    await expect(comparison).toContainText("26");
    await expect(comparison).toContainText("39");
    await expect(comparison.getByRole("listitem")).toHaveCount(2);

    await page.getByTestId("tour-add-to-plan").click();
    await expect(page.getByTestId(`tb-item-${excursion}`)).toBeVisible();
    await expect(page.getByTestId("tb-departure-city")).toHaveValue("monastir");
  });
}

test("VIP cards show the VIP fare and the homepage links open the planner and transfer form", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  const paths = page.getByTestId("home-trip-paths");
  await paths.getByRole("link", { name: "VIP excursions" }).click();

  const catalogue = page.getByTestId("catalogue-results-grid");
  const tourLink = `h3 a[href*="/tours/${excursion}"]`;
  const title = catalogue.locator(tourLink);
  const card = catalogue.locator("article").filter({ has: page.locator(tourLink) });
  await expect(card.getByTestId("tour-card-price")).toContainText("39");
  await title.click();
  await expect(page.getByTestId("mobile-key-facts-strip")).toContainText("39");
  await expect(page.getByTestId("tour-add-to-plan")).toHaveAttribute(
    "href",
    /format=vip$/,
  );

  await page.goto("/en");
  await paths.getByRole("link", { name: "Build your trip" }).click();
  await expect(page.getByTestId("tb-tab-excursions")).toHaveAttribute("aria-selected", "true");
  await page.goto("/en");
  await paths.getByRole("link", { name: "Transfers" }).click();
  await expect(page.getByTestId("tb-tab-transfer")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("transfer-enquiry-form")).toBeVisible();
});
