import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// A package is booked on its own page: town, stay and party are chosen, the excursions are not.
test.use({ viewport: { width: 390, height: 844 } });

const PAGE = "/en/packages/essential-tunisia";

/** Ten days that start on the first of a month at least two months away, so every excursion runs. */
function stay(days: number) {
  const now = new Date();
  const from = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 2, 1));
  const to = new Date(from);
  to.setUTCDate(to.getUTCDate() + days - 1);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { from: iso(from), to: iso(to) };
}

async function open(page: Page, url: string) {
  await page.goto(url);
  await waitForInteractive(page);
}

async function chooseStay(page: Page, days: number) {
  const { from, to } = stay(days);
  await page.getByTestId("package-from").fill(from);
  await page.getByTestId("package-to").fill(to);
}

async function fillContact(page: Page) {
  await page.getByLabel(/^First name/).fill("Test");
  await page.getByLabel(/^Last name/).fill("Guest");
  await page.getByLabel(/^Email/).fill("test@example.com");
  await page.getByLabel(/^Phone/).fill("+387 60 000 000");
}

test("a package is priced and requested on its own page, and edits keep what was typed", async ({ page }) => {
  await open(page, `${PAGE}?city=monastir`);
  const total = page.getByTestId("package-total");
  await expect(total).toContainText("€404");
  await expect(page.getByTestId("package-rule")).toContainText("Departures need at least 4 people");

  const children = page.getByRole("button", { name: "More: Children 0–12" });
  await children.click();
  await expect(total).toContainText("€505");
  await expect(total).toContainText("2 × €202 + 1 × €101");

  await chooseStay(page, 10);
  await page.getByTestId("package-continue").click();
  await expect(page.getByTestId("package-below-four")).toContainText("If fewer than 4 people book");
  await fillContact(page);

  // Another town has another price; the contact details stay.
  await page.getByTestId("package-change").click();
  await page.getByTestId("package-city").selectOption("sousse");
  const sousse = await total.innerText();
  await page.getByTestId("package-city").selectOption("hammamet");
  expect(await total.innerText()).not.toBe(sousse);
  await page.getByTestId("package-city").selectOption("monastir");
  await page.getByTestId("package-continue").click();
  await expect(page.getByLabel(/^First name/)).toHaveValue("Test");
  await expect(page.getByTestId("package-review")).toContainText("€505");

  await page.getByTestId("package-send").click();
  const receipt = page.getByTestId("package-receipt");
  await expect(receipt).toContainText("€505");
  await expect(receipt).toContainText("Essential Tunisia");
  await expect(receipt).toContainText(/preview/i);
  await expect(receipt).toContainText(/not sent to the operator/i);

  const stored = await page.evaluate(() =>
    Object.keys(localStorage).map((key) => localStorage.getItem(key) ?? "").find((text) => text.includes("packageOffer")),
  );
  const [request] = JSON.parse(stored!);
  expect(request).toMatchObject({
    departureCitySlug: "monastir",
    adults: 2,
    children: 1,
    packageOffer: { slug: "essential-tunisia", totalPerAdult: 202, perChild: 101, total: 505 },
  });
  expect(request.selectedTourSlugs).toHaveLength(3);
});

test("the browser's Back button returns from the contact step to the choice", async ({ page }) => {
  await open(page, PAGE);
  await chooseStay(page, 10);
  await page.getByTestId("package-continue").click();
  await fillContact(page);
  await page.goBack();
  await expect(page).toHaveURL(/\/packages\/essential-tunisia/);
  await expect(page.getByTestId("package-city")).toBeVisible();
  await page.getByTestId("package-continue").click();
  await expect(page.getByLabel(/^First name/)).toHaveValue("Test");
});

test("a stay that is too short, or without dates, says what to change", async ({ page }) => {
  await open(page, PAGE);
  await page.getByTestId("package-continue").click();
  await expect(page.getByTestId("package-stay-message")).toContainText("Choose the first and last day");
  await chooseStay(page, 2);
  await expect(page.getByTestId("package-stay-message")).toContainText("at least 4 days");
  await page.getByTestId("package-continue").click();
  await expect(page.getByTestId("package-send")).toBeHidden();
  await chooseStay(page, 10);
  await expect(page.getByTestId("package-stay-message")).toContainText("fit into these days");
});

test("a seasonal package names its months when the stay is outside them", async ({ page }) => {
  await open(page, "/en/packages/short-escapes");
  const now = new Date();
  const year = now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
  await page.getByTestId("package-from").fill(`${year}-01-10`);
  await page.getByTestId("package-to").fill(`${year}-01-20`);
  await expect(page.getByTestId("package-stay-message")).toContainText(/Apr.*Oct/);
});

test("a town the package does not leave from falls back to one it does", async ({ page }) => {
  await open(page, `${PAGE}?city=djerba`);
  await expect(page.getByTestId("package-city")).toHaveValue("monastir");
  await expect(page.getByTestId("package-city").locator("option[value='djerba']")).toHaveCount(0);
});

test("the guest cannot change the excursions, and a hotel may stay open", async ({ page }) => {
  await open(page, PAGE);
  await expect(page.getByTestId("package-items").locator("> li")).toHaveCount(3);
  await expect(page.locator("main a[href*='build-your-trip']")).toHaveCount(0);
  await expect(page.getByTestId("package-items")).toContainText(/hotel night/i);
  await chooseStay(page, 10);
  await page.getByTestId("package-continue").click();
  await fillContact(page);
  await page.getByTestId("package-hotel-later").check();
  await page.getByTestId("package-send").click();
  await expect(page.getByTestId("package-receipt")).toContainText("To be confirmed");
});

test("on a phone the price and button stay at hand until the form is in view", async ({ page }) => {
  await open(page, PAGE);
  const bar = page.getByTestId("package-mobile-bar");
  await expect(bar).toContainText("€202");
  await bar.getByRole("link").click();
  await expect(page.getByTestId("package-city")).toBeInViewport();
  await expect(bar).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
