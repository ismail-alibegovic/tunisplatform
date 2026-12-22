import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";
import packages from "../data/packages.json";

// The homepage sells the packages: the hero names the offer, the packages follow at once.
const active = packages.filter((pkg) => !("withdrawn" in pkg));
const djerba = active.filter((pkg) => pkg.slug.startsWith("djerba-"));
const coast = active.filter((pkg) => !pkg.slug.startsWith("djerba-"));
const euros = (text: string) => Number(/€\s?(\d+)/.exec(text)![1]);

test("on a phone the packages start right after the hero", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en");
  await waitForInteractive(page);
  const section = page.getByTestId("home-packages");
  const top = await section.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  expect(top).toBeLessThanOrEqual(844 * 1.5);

  const hero = page.getByTestId("hero-photo");
  await expect(hero).toContainText("10%");
  await hero.getByRole("link", { name: "See packages" }).click();
  await expect(section.locator("h2")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test("the hero's offer is the largest discount and the lowest price on the page", async ({ page }) => {
  await page.goto("/en/packages");
  const prices = (await page.locator("[data-testid^='package-amount-']").allInnerTexts()).map(euros);
  const largest = Math.max(...active.map((pkg) => (pkg.discount as { value: number }).value));
  await page.goto("/en");
  const hero = page.getByTestId("hero-package-offer");
  await expect(hero).toContainText(`${largest}%`);
  await expect(hero).toContainText(`€${Math.min(...prices)}`);
});

test("every active package of the chosen region is offered, each with one way in", async ({ page }) => {
  await page.goto("/en");
  await waitForInteractive(page);
  const section = page.getByTestId("home-packages");
  const links = section.locator("a[href*='/en/packages/']");
  const offered = async () =>
    (await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")!.split("/").pop()!))).sort();

  expect(await offered()).toEqual(coast.map((pkg) => pkg.slug).sort());
  await section.getByRole("button", { name: "Djerba" }).click();
  expect(await offered()).toEqual(djerba.map((pkg) => pkg.slug).sort());
  await section.getByRole("button", { name: "Coast" }).click();

  const card = section.getByTestId("package-card-essential-tunisia");
  await expect(card.getByRole("link")).toHaveCount(1);
  const price = euros(await card.getByTestId("package-amount-essential-tunisia").innerText());
  await card.getByRole("link").click();
  await expect(page).toHaveURL(/\/en\/packages\/essential-tunisia$/);
  await expect(page.getByTestId("package-summary-price")).toContainText(`€${price}`);
});
