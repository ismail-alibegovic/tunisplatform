import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// The header's controls (language, saved, booking, menu) stay on screen in every
// language and width, also with a plan in progress, when "Book" points at the plan.
const LOCALES = ["en", "pl", "fr", "de", "it", "bs"];
const WIDTHS = [320, 360, 390, 400, 414, 430, 768, 1024, 1280, 1440];

const headerFits = async (page: Page, label: string) => {
  const width = page.viewportSize()!.width;
  const box = (await page.getByTestId("header-book").locator("xpath=..").boundingBox())!;
  expect(box.x + box.width, `${label}: header controls end inside the screen`).toBeLessThanOrEqual(width);
  expect(await page.evaluate(() => document.body.scrollWidth), `${label}: no sideways scroll`).toBeLessThanOrEqual(width);
};

for (const withPlan of [false, true]) {
  test(`header controls fit every width in six languages (${withPlan ? "with" : "without"} a plan)`, async ({ page }) => {
    test.setTimeout(120_000);
    if (withPlan) {
      await page.goto("/en/build-your-trip?tours=el-jem-kairouan-monastir-heritage");
      await waitForInteractive(page);
      await expect.poll(() => page.evaluate(() => localStorage.getItem("adaymore_trip_draft_v1"))).not.toBeNull();
    }
    for (const lang of LOCALES) {
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/${lang}/tours`);
        await waitForInteractive(page);
        const book = page.getByTestId("header-book");
        if (withPlan) await expect(book).toHaveAttribute("href", /request=1/);
        await headerFits(page, `${lang} ${width}px`);
      }
    }
  });
}

test("with a plan, Book keeps the full name for assistive technology", async ({ page }) => {
  await page.goto("/fr/build-your-trip?tours=el-jem-kairouan-monastir-heritage");
  await waitForInteractive(page);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("adaymore_trip_draft_v1"))).not.toBeNull();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/fr/tours");
  await waitForInteractive(page);
  const book = page.getByTestId("header-book");
  await expect(book).toHaveAccessibleName("Réserver mon programme");
  await expect(book).toHaveText("Réserver");
});

test("phone tab bar labels are never cut off, in six languages", async ({ page }) => {
  test.setTimeout(90_000);
  for (const lang of LOCALES) {
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 760 });
      await page.goto(`/${lang}/tours`);
      await waitForInteractive(page);
      const cut = await page.getByTestId("mobile-tab-bar").locator("li > a > span:last-child").evaluateAll((labels) =>
        labels
          .filter((label) => label.scrollWidth > label.clientWidth + 0.5 || label.scrollHeight > label.clientHeight + 1)
          .map((label) => label.textContent),
      );
      expect(cut, `${lang} ${width}px`).toEqual([]);
    }
  }
});
