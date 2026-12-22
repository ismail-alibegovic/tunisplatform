import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";
import packages from "../data/packages.json";

// The homepage sells the packages: the hero names the offer, the packages follow at once.
const active = packages.filter((pkg) => !("withdrawn" in pkg));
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

test("each town opens its own packages, with that town's prices", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 850 });
  await page.goto("/en");
  await waitForInteractive(page);
  const section = page.getByTestId("home-packages");
  const towns = section.getByTestId("package-towns").getByRole("button");
  await expect(towns).toHaveText(["Monastir", "Tunis", "Hammamet", "Mahdia", "Sousse", "Port El Kantaoui", "Djerba"]);
  const links = section.locator("a[href*='/en/packages/']");
  const offered = async () =>
    (await links.evaluateAll((all) => all.map((a) => new URL((a as HTMLAnchorElement).href).pathname.split("/").pop()!))).sort();

  const seen = new Set<string>();
  for (const town of ["monastir", "hammamet", "djerba"]) {
    await section.getByTestId(`package-town-${town}`).click();
    await expect(section.getByTestId(`package-town-${town}`)).toHaveAttribute("aria-pressed", "true");
    const slugs = await offered();
    expect(slugs.length).toBeGreaterThan(0);
    slugs.forEach((slug) => seen.add(slug));
    // The island's packages never mix with the mainland's.
    expect(slugs.every((slug) => slug.startsWith("djerba-") === (town === "djerba"))).toBe(true);
    // Cards in a row are the same size, whatever they hold.
    const boxes = await section.locator("article").evaluateAll((cards) =>
      cards.map((card) => { const { width, height } = card.getBoundingClientRect(); return [Math.round(width), Math.round(height)]; }));
    for (const box of boxes) expect(box).toEqual(boxes[0]);
  }
  expect([...seen].sort()).toEqual(active.map((pkg) => pkg.slug).sort());

  // The card's price is the price of the page it opens.
  await section.getByTestId("package-town-hammamet").click();
  const card = section.locator("article").first();
  await expect(card.getByRole("link")).toHaveCount(1);
  // How many excursions the price covers, and how many people a departure needs.
  await expect(card.locator("[data-testid^='package-count-']")).toContainText("3 excursions");
  await expect(card.locator("[data-testid^='package-minimum-']")).toHaveText("Runs with at least 4 people");
  const price = euros(await card.locator("[data-testid^='package-amount-']").innerText());
  await card.getByRole("link").click();
  await expect(page).toHaveURL(/\/en\/packages\/[a-z-]+\?city=hammamet$/);
  await expect(page.getByTestId("package-city")).toHaveValue("hammamet");
  await expect(page.getByTestId("package-summary-price")).toContainText(`€${price}`);
});

test("the packages page can be narrowed to one town", async ({ page }) => {
  await page.goto("/en/packages");
  await waitForInteractive(page);
  const cards = page.getByTestId("packages-list").locator("article");
  await expect(cards).toHaveCount(active.length);
  await page.getByTestId("package-town-djerba").click();
  await expect(cards).toHaveCount(active.filter((pkg) => pkg.slug.startsWith("djerba-")).length);
});

test("the homepage keeps to the offer: no counts, no recently viewed, one clear way to the catalogue", async ({ page }) => {
  await page.goto("/en/tours/el-jem-kairouan-day");
  await waitForInteractive(page);
  await page.goto("/en");
  await waitForInteractive(page);
  await expect(page.getByTestId("recently-viewed")).toHaveCount(0);
  await expect(page.getByTestId("hero-search-form")).not.toContainText(/demo rates/i);
  // The count of results is there for screen readers only.
  expect((await page.getByTestId("hero-results-preview").boundingBox())!.width).toBeLessThanOrEqual(1);
  const picks = page.getByTestId("home-picks");
  await expect(picks.getByRole("link", { name: /whole catalogue/i }).filter({ visible: true })).toHaveCount(1);
  const heights = await picks.getByRole("listitem").evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().height)));
  expect(new Set(heights).size).toBe(1);
});
