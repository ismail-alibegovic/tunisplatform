import { expect, test } from "@playwright/test";

// The page ends with the guest's own question, where they stay, and a short list
// of links that fits on one screen.
const LOCALES = ["en", "pl", "fr", "de", "it", "bs"];

for (const [width, height, tallest] of [[390, 844, 844], [768, 1024, 720], [1280, 800, 640], [1950, 1130, 700]]) {
  test(`the footer is short and whole at ${width}px in six languages`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const lang of LOCALES) {
      await page.goto(`/${lang}/faq`);
      const footer = page.locator("footer");
      await expect(footer.getByTestId("footer-towns").getByRole("link")).toHaveCount(7);
      expect(await footer.getByRole("link").count(), lang).toBeLessThanOrEqual(20);
      expect((await footer.boundingBox())!.height, `${lang} height`).toBeLessThanOrEqual(tallest);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), lang).toBeLessThanOrEqual(width);
    }
  });
}

test("a town in the footer opens that town, and the language changes there", async ({ page }) => {
  await page.goto("/en/faq");
  const footer = page.locator("footer");
  await expect(footer.getByRole("heading", { name: "Where are you staying?" })).toBeVisible();
  await footer.getByRole("button", { name: "Deutsch" }).click();
  await expect(page).toHaveURL(/\/de\/faq/);
  await footer.getByRole("link", { name: "Djerba", exact: true }).click();
  await expect(page).toHaveURL(/\/de\/destinations\/djerba$/);
});
