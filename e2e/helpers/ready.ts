import { expect, type Page } from "@playwright/test";

/**
 * Waits until the page is interactive. Server-rendered controls are visible
 * before React attaches their handlers; acting earlier loses the input.
 */
export async function waitForInteractive(page: Page) {
  await expect(page.locator("html")).toHaveAttribute("data-hydrated", "true", { timeout: 15_000 });
}
