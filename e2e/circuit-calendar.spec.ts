import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// The circuit date is chosen on a month calendar. Only starts whose whole trip
// ends by 30 April (and from 1 November) can be picked.
test.describe("circuit departure calendar", () => {
  test("an eleven-day circuit cannot start after 20 April, and shows its end date", async ({ page }) => {
    await page.clock.install({ time: new Date("2027-03-20T08:00:00Z") });
    await page.goto("/en/circuits/eleven-day-classic-grand-tour-cap-bon-zaghouan");
    await waitForInteractive(page);
    const calendar = page.getByTestId("panel-date").filter({ visible: true });
    await expect(calendar).toBeVisible();
    // It opens on the first month with a bookable start (notice and weekday rules).
    await expect(calendar.getByTestId("panel-date-month")).toHaveValue("2027-04");
    await expect(calendar.getByTestId("panel-date-prev")).toBeDisabled();
    const april = await calendar.locator("[data-testid^='panel-date-day-2027-04-']").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-iso")!),
    );
    expect(april.length).toBeGreaterThan(0);
    for (const iso of april) expect(iso <= "2027-04-20", iso).toBe(true);
    // The next month with departures is November: May to October are skipped.
    await calendar.getByTestId("panel-date-next").click();
    await expect(calendar.getByTestId("panel-date-month")).toHaveValue("2027-11");

    await calendar.getByTestId("panel-date-prev").click();
    const last = april[april.length - 1];
    await calendar.getByTestId(`panel-date-day-${last}`).click();
    await expect(calendar.getByTestId(`panel-date-day-${last}`)).toHaveAttribute("aria-pressed", "true");
    await expect(calendar.getByTestId("panel-date-summary")).toContainText(/Starts .*, ends .*Apr 2027/);

    // Keyboard: the arrow keys move between bookable dates.
    await calendar.getByTestId(`panel-date-day-${april[0]}`).focus();
    await page.keyboard.press("ArrowRight");
    await expect(calendar.getByTestId(`panel-date-day-${april[1]}`)).toBeFocused();

    await calendar.getByTestId("panel-date-other").click();
    await expect(calendar.getByTestId("panel-date-other")).toHaveAttribute("aria-pressed", "true");
    await expect(calendar.getByTestId("panel-date-summary")).toContainText("We will suggest a date");
  });

  test("a circuit with a desert night opens in December and is over by 31 March", async ({ page }) => {
    await page.clock.install({ time: new Date("2027-03-20T08:00:00Z") });
    await page.goto("/en/circuits/ten-day-grand-tour-of-tunisia");
    await waitForInteractive(page);
    const calendar = page.getByTestId("panel-date").filter({ visible: true });
    await expect(calendar.getByTestId("panel-date-month")).toHaveValue("2027-12");
    await calendar.getByTestId("panel-date-month").selectOption("2028-03");
    const march = await calendar.locator("[data-testid^='panel-date-day-2028-03-']").evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-iso")!),
    );
    expect(march.length).toBeGreaterThan(0);
    for (const iso of march) expect(iso <= "2028-03-22", iso).toBe(true);
  });

  test("the calendar speaks the page's language, weeks from Monday", async ({ page }) => {
    await page.clock.install({ time: new Date("2027-01-10T08:00:00Z") });
    await page.goto("/pl/circuits/three-day-grand-sahara-tozeur-oases-circuit");
    await waitForInteractive(page);
    const calendar = page.getByTestId("panel-date").filter({ visible: true });
    await expect(calendar.locator("th").first()).toHaveAttribute("abbr", "poniedziałek");
    await expect(calendar).toContainText(/stycze[nń] 2027/i);
    await expect(calendar.getByTestId("panel-date-other")).toHaveText("Zaproponuj inny termin");
  });
});
