import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

const LAPTOP = { width: 1366, height: 850 };
const PHONE = { width: 390, height: 844 };

/** How many screens a guest scrolls, footer left out. */
async function screens(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main")!.getBoundingClientRect();
    return main.height / window.innerHeight;
  });
}

/** Cards that share the first row of a grid. */
async function firstRow(page: Page, grid: string, card: string) {
  const tops = await page
    .getByTestId(grid)
    .locator(card)
    .evaluateAll((cards) => cards.map((el) => Math.round(el.getBoundingClientRect().top)));
  return tops.filter((top) => Math.abs(top - tops[0]) < 3).length;
}

test.describe("Excursions and circuits: filters at the side, small cards", () => {
  for (const [path, side, grid, card] of [
    ["/en/tours", "catalogue-side-filters", "catalogue-results-grid", "article"],
    ["/en/circuits", "circuit-side-filters", "circuits-list", "article"],
  ] as const) {
    test(`${path}: three cards in a row beside the filters, four on a wide screen`, async ({ page }) => {
      await page.setViewportSize(LAPTOP);
      await page.goto(path);
      const filters = await page.getByTestId(side).boundingBox();
      const list = await page.getByTestId(grid).boundingBox();
      expect(filters!.x + filters!.width).toBeLessThanOrEqual(list!.x);
      expect(Math.abs(filters!.y - list!.y)).toBeLessThan(140);
      expect(await firstRow(page, grid, card)).toBe(3);
      await page.setViewportSize({ width: 1720, height: 950 });
      await expect.poll(() => firstRow(page, grid, card)).toBe(4);
    });

    test(`${path}: on a phone the filters open in a sheet and the first card is on screen`, async ({ page }) => {
      await page.setViewportSize(PHONE);
      await page.goto(path);
      await expect(page.getByTestId(side)).toBeHidden();
      const first = await page.getByTestId(grid).locator(card).first().boundingBox();
      expect(first!.y).toBeLessThan(PHONE.height * 0.75);
      expect(first!.height).toBeLessThan(200);
      await page.getByTestId(path === "/en/tours" ? "mobile-filters-open" : "circuit-filters-open").click();
      await expect(page.getByRole("dialog")).toBeVisible();
    });
  }

  test("the list opens with a page of excursions and a button for more, kept in the address", async ({ page }) => {
    await page.setViewportSize(LAPTOP);
    await page.goto("/en/tours");
    const cards = page.getByTestId("catalogue-results-grid").locator("article");
    await expect(cards).toHaveCount(24);
    await page.getByTestId("catalogue-show-more").click();
    await expect(cards).toHaveCount(48);
    await expect(page).toHaveURL(/show=48/);
    // Coming back from an excursion finds the list as long as it was.
    await cards.nth(30).getByRole("heading").getByRole("link").click();
    await expect(page).toHaveURL(/\/en\/tours\/[a-z]/);
    await page.goBack();
    await expect(cards).toHaveCount(48);
  });

  test("a new choice starts the list from the top again", async ({ page }) => {
    await page.setViewportSize(LAPTOP);
    await page.goto("/en/tours?show=48");
    await waitForInteractive(page);
    await page.getByTestId("filter-city").selectOption("monastir");
    await expect(page).toHaveURL(/city=monastir/);
    await expect(page).not.toHaveURL(/show=/);
    await expect(page.getByTestId("catalogue-results-grid").locator("article")).toHaveCount(24);
  });
});

test.describe("Pages stay short", () => {
  for (const [path, laptop, phone] of [
    ["/en", 10, 11],
    // Half a screen more since every card states lunch and tickets (package rule, December 2026).
    ["/en/tours", 5, 6.5],
    ["/en/circuits", 5, 6.5],
    ["/en/packages/roman-tunisia", 1.8, 2.8],
    ["/en/packages", 4.5, 6],
    // The package comparison lists lunch and tickets.
    ["/en/tours/el-jem-kairouan-day", 7, 7.7],
    ["/en/circuits/four-day-berber-ksour-tataouine-ghilane-circuit", 9, 10],
    ["/en/build-your-trip", 2.2, 2.6],
  ] as const) {
    test(path, async ({ page }) => {
      await page.setViewportSize(LAPTOP);
      await page.goto(path);
      expect(await screens(page), "laptop").toBeLessThanOrEqual(laptop);
      await page.setViewportSize(PHONE);
      await page.goto(path);
      expect(await screens(page), "phone").toBeLessThanOrEqual(phone);
    });
  }
});
