import { expect, type Page } from "@playwright/test";

/** The one of several copies (panel, sheet, bar) that is on screen. */
export const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true }).first();

export const GUEST = {
  firstName: "Amira",
  lastName: "Ben Salem",
  email: "amira@example.com",
  phone: "+216 55 123 456",
};

/** The four things a booking needs from a guest. */
export async function fillGuest(page: Page, guest = GUEST) {
  await expect(page.getByTestId("checkout-details")).toBeVisible();
  await page.getByTestId("input-first-name").fill(guest.firstName);
  await page.getByTestId("input-last-name").fill(guest.lastName);
  await page.getByTestId("input-email").fill(guest.email);
  await page.getByTestId("input-phone").fill(guest.phone);
}

/** From the filled details to the payment page (or, on request, to the confirmation). */
export async function continueFromDetails(page: Page) {
  await page.getByTestId("terms-consent-checkbox").check();
  await visible(page, "checkout-continue").click();
}

/** A circuit's request asks for the contact in a second step on phones; wide screens show both. */
export async function toCircuitContact(page: Page) {
  const next = page.getByTestId("circuit-next");
  await expect(page.getByTestId("circuit-request-sheet")).toBeVisible();
  if (await next.isVisible()) await next.click();
  await expect(page.locator("#circuit-firstName")).toBeVisible();
}
