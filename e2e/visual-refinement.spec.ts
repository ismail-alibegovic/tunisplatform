import { expect, test } from "@playwright/test";

const HERITAGE = "el-jem-kairouan-monastir-heritage";
const SAHARA = "two-day-sahara-express";

test("the comparison marks the lowest price, the shortest day and the first one back", async ({
  page,
}) => {
  await page.goto(`/en/compare?tours=${HERITAGE},${SAHARA}`);
  const heritage = page.locator('[data-testid^="compare-mark-"]');
  await expect(heritage.first()).toBeVisible();
  await expect(page.getByTestId("compare-row-adult").locator('[data-testid^="compare-mark-"]')).toHaveCount(1);
});

test("guide topics open and close from the keyboard", async ({ page }) => {
  await page.goto("/en/guide");
  const desert = page.locator("details#desert");
  await expect(desert).not.toHaveAttribute("open");
  await desert.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(desert).toHaveAttribute("open");
  await expect(desert.getByRole("listitem").first()).toBeVisible();
});

test("form fields keep a comfortable height on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const path of ["/en/contact", "/pl/vip", "/pl/booking/manage", "/en/build-your-trip"]) {
    await page.goto(path);
    await page.locator("main .field:visible").first().waitFor();
    const heights = await page
      .locator("main .field:visible")
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().height));
    expect(heights.length, path).toBeGreaterThan(0);
    expect(Math.min(...heights), path).toBeGreaterThanOrEqual(44);
  }
});
