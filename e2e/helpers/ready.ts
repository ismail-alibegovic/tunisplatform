import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Waits until the page is interactive. Server-rendered controls are visible
 * before React attaches their handlers; acting earlier loses the input.
 */
export async function waitForInteractive(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true", { timeout: 15_000 });
}

/** Opens the rest of a long list: the first screenful, then "Show more". */
export async function showWholeList(page: Page, testId: "catalogue-show-more" | "circuits-show-more" | "tb-picker-show-all") {
  await waitForInteractive(page);
  const more = page.getByTestId(testId);
  while ((await more.count()) > 0) {
    const label = await more.textContent();
    await more.click();
    // Each step either ends the list or offers a different, smaller rest.
    await expect
      .poll(async () => ((await more.count()) > 0 ? await more.textContent() : null))
      .not.toBe(label)
      .catch(() => undefined);
    if (testId === "tb-picker-show-all") break;
  }
}

/** Picks a day in the excursion calendar, as a guest does: open, month, day. */
export async function pickBookingDate(scope: Locator, iso: string) {
  await waitForInteractive(scope.page());
  await scope.getByTestId("booking-date-button").click();
  await scope.getByTestId("booking-calendar-month").selectOption(iso.slice(0, 7));
  await scope.getByTestId(`booking-calendar-day-${iso}`).click();
  await expect(scope.getByTestId("booking-date-button")).toHaveAttribute("data-date", iso);
}
