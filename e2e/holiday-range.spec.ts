import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

/** A Monday-to-Sunday stay in winter, when fewer excursions run each day. */
const FIRST = "2027-01-04";
const LAST = "2027-01-10";

async function gotoHydrated(page: Page, url: string) {
  await page.goto(url);
  await waitForInteractive(page);
}

async function resultCount(page: Page): Promise<number> {
  const text = await page.getByTestId("catalogue-results-count").innerText();
  return Number(text.match(/\d+/)?.[0] ?? 0);
}

test.describe("Holiday date range in the catalogue", () => {
  test("asks for the last day only after a date, and widens the list to the whole stay", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHydrated(page, "/en/tours");
    // The default search stays as simple as before.
    await expect(page.getByTestId("filter-until")).toHaveCount(0);

    await gotoHydrated(page, `/en/tours?date=${FIRST}`);
    const oneDay = await resultCount(page);
    const until = page.getByTestId("filter-until");
    await expect(until).toBeVisible();
    await until.fill(LAST);
    await page.waitForURL(new RegExp(`until=${LAST}`));

    await expect
      .poll(() => resultCount(page))
      .toBeGreaterThan(oneDay);
    const badge = page.getByTestId("tour-card-availability-badge").first();
    await expect(badge).toContainText(/of your 7 days/);

    // Each card opens the excursion on the first day of the stay it runs.
    const href = await page
      .getByTestId("catalogue-results-grid")
      .locator("a[href*='/tours/']")
      .first()
      .getAttribute("href");
    const date = new URL(href ?? "", "http://x").searchParams.get("date") ?? "";
    expect(date >= FIRST && date <= LAST).toBe(true);

    // Clearing the date chip clears the whole stay.
    await page.getByRole("button", { name: /4 Jan.*10 Jan/ }).first().click();
    await page.waitForURL((url) => !url.search.includes("until="));
    await expect(page.getByTestId("filter-until")).toHaveCount(0);
  });

  test("works in Polish on a phone without sideways scrolling", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoHydrated(page, `/pl/tours?date=${FIRST}&until=${LAST}`);
    await expect(
      page.getByTestId("tour-card-availability-badge").first(),
    ).toContainText(/z 7 dni pobytu/);

    await page.getByTestId("mobile-filters-open").click();
    await expect(page.getByTestId("mobile-filter-until")).toHaveValue(LAST);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });
});
