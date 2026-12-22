import { expect, test, type Locator, type Page } from "@playwright/test";
import { continueFromDetails, fillGuest, visible } from "./helpers/booking";
import { waitForInteractive } from "./helpers/ready";

// Booking is short for everybody: few questions, little scrolling, one way on.
const PHONE = { width: 390, height: 844 };
const LAPTOP = { width: 1366, height: 768 };
const open = async (page: Page, url: string) => {
  await page.goto(url);
  await waitForInteractive(page);
};
/** How many screens tall the page's content is. */
const screens = (page: Page) =>
  page.locator("main").evaluate((el) => el.getBoundingClientRect().height / window.innerHeight);
/** Content of a sheet against what it shows at once: 1 means no scrolling. */
const sheetFill = (sheet: Locator) =>
  sheet.getByTestId("popup-body").evaluate((el) => el.scrollHeight / el.clientHeight);

test.describe("an excursion on a phone", () => {
  test.use({ viewport: PHONE });

  for (const [name, url] of [
    ["with a hotel timetable", "/en/tours/el-jem-kairouan-day?city=monastir"],
    ["with morning or afternoon", "/en/tours/djerba-crocodile-park-heritage-museum"],
    ["without a hotel list", "/en/tours/dougga-testour-heritage-day"],
  ]) {
    test(`the choice fits one screen: ${name}`, async ({ page }) => {
      await open(page, url);
      await visible(page, "mobile-booking-open-btn").click();
      const sheet = page.getByTestId("mobile-booking-sheet");
      await expect(sheet.getByTestId("booking-total-price")).toBeVisible();
      await expect(sheet.getByTestId("booking-submit-btn")).toBeInViewport({ ratio: 1 });
      expect(await sheetFill(sheet)).toBeLessThanOrEqual(1.08);
      // Everything that can wait is asked later, or not at all.
      for (const id of ["booking-promo-input", "booking-requests-input", "booking-language-select"]) {
        await expect(sheet.getByTestId(id)).toHaveCount(0);
      }
      await visible(page, "children-increment").click();
      await expect(sheet.locator("[data-testid^='child-age-']")).toHaveCount(0);
    });
  }

  test("the button leads to the missing choice instead of standing grey", async ({ page }) => {
    await open(page, "/en/tours/djerba-crocodile-park-heritage-museum");
    await visible(page, "mobile-booking-open-btn").click();
    const sheet = page.getByTestId("mobile-booking-sheet");
    await expect(sheet.getByTestId("booking-pickup-incomplete")).toHaveCount(0);
    await visible(page, "booking-submit-btn").click();
    await expect(sheet.getByTestId("booking-pickup-incomplete")).toBeInViewport({ ratio: 1 });
    await expect(sheet.getByTestId("booking-session-morning")).toBeFocused();
    await sheet.getByTestId("booking-session-morning").click();
    await expect(sheet.getByTestId("booking-pickup-incomplete")).toHaveCount(0);
    await visible(page, "booking-submit-btn").click();
    await expect(page.getByTestId("checkout-details")).toBeVisible();
  });

  test("three short steps: excursion, details, payment", async ({ page }) => {
    await open(page, "/en/tours/el-jem-kairouan-day?city=monastir");
    await visible(page, "mobile-booking-open-btn").click();
    const total = (await visible(page, "booking-total-price").innerText()).trim();
    await visible(page, "booking-submit-btn").click();
    await expect(page.getByTestId("checkout-details")).toBeVisible();
    await expect(page.getByTestId("checkout-progress")).toContainText("Step 2 of 3");
    expect(await screens(page)).toBeLessThanOrEqual(1.9);
    await expect(page.getByTestId("checkout-trip")).toContainText(total);
    await expect(page.getByTestId("mobile-checkout-bar")).toContainText(total);

    await fillGuest(page);
    await continueFromDetails(page);
    await expect(page).toHaveURL(/\/checkout\/payment$/);
    await expect(page.getByTestId("checkout-progress")).toContainText("Step 3 of 3");
    expect(await screens(page)).toBeLessThanOrEqual(1.35);
    await page.getByTestId("simulate-payment-success").click();
    await expect(page).toHaveURL(/\/booking\/confirmation\//, { timeout: 15_000 });
  });

  test("a guest sees what is missing and lands on the first empty field", async ({ page }) => {
    await open(page, "/en/tours/el-jem-kairouan-day?city=monastir");
    await visible(page, "mobile-booking-open-btn").click();
    await visible(page, "booking-submit-btn").click();
    await visible(page, "checkout-continue").click();
    await expect(page.getByTestId("input-first-name")).toBeFocused();
    await expect(page.getByTestId("checkout-details").getByRole("alert")).toHaveCount(4);
    await fillGuest(page);
    await visible(page, "checkout-continue").click();
    await expect(page.getByTestId("terms-consent-error")).toBeVisible();
    await expect(page).toHaveURL(/\/checkout$/);
  });

  test("changing the trip keeps every choice and every typed detail", async ({ page }) => {
    await open(page, "/en/tours/el-jem-kairouan-day?city=sousse");
    await visible(page, "mobile-booking-open-btn").click();
    await visible(page, "adults-increment").click();
    await visible(page, "children-increment").click();
    const total = (await visible(page, "booking-total-price").innerText()).trim();
    await visible(page, "booking-submit-btn").click();
    await fillGuest(page);
    await page.getByTestId("checkout-edit").click();

    const sheet = page.getByTestId("mobile-booking-sheet");
    await expect(sheet).toBeVisible();
    await expect(sheet.getByTestId("booking-city-select")).toHaveValue("sousse");
    await expect(sheet.getByTestId("adults-count")).toHaveText("3");
    await expect(sheet.getByTestId("children-count")).toHaveText("1");
    await expect(sheet.getByTestId("booking-total-price")).toHaveText(total);
    await visible(page, "booking-submit-btn").click();
    await expect(page.getByTestId("input-first-name")).toHaveValue("Amira");
    await expect(page.getByTestId("input-phone")).toHaveValue("+216 55 123 456");
  });

  test("language, code and note wait behind one line and reach the booking", async ({ page }) => {
    await open(page, "/en/tours/el-jem-kairouan-day?city=monastir");
    await visible(page, "mobile-booking-open-btn").click();
    await visible(page, "booking-submit-btn").click();
    await expect(page.getByTestId("checkout-note")).toBeHidden();
    await page.getByTestId("checkout-more").locator("summary").click();
    await page.getByTestId("checkout-language").selectOption("pl");
    await page.getByTestId("checkout-note").fill("One vegetarian lunch");
    await page.getByTestId("checkout-promo-input").fill("NOSUCHCODE");
    await page.getByTestId("checkout-promo-apply").click();
    await expect(page.getByTestId("checkout-promo-error")).toBeVisible();
    await fillGuest(page);
    await continueFromDetails(page);
    await page.getByTestId("simulate-payment-success").click();
    await expect(page).toHaveURL(/\/booking\/confirmation\//, { timeout: 15_000 });
    await expect(page.locator("main")).toContainText("One vegetarian lunch");
    await expect(page.locator("main")).toContainText("Polish");
  });
});

test.describe("an excursion on a laptop", () => {
  test.use({ viewport: LAPTOP });

  test("the whole choice and its button are on screen together", async ({ page }) => {
    await open(page, "/en/tours/el-jem-kairouan-day?city=monastir");
    const panel = page.getByTestId("desktop-booking-module");
    await panel.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 90, behavior: "instant" }));
    await expect(panel.getByTestId("booking-city-select")).toBeInViewport({ ratio: 1 });
    await expect(panel.getByTestId("booking-submit-btn")).toBeInViewport({ ratio: 1 });
  });

  test("details fit about one and a half screens, with the total beside them", async ({ page }) => {
    await open(page, "/en/tours/el-jem-kairouan-day?city=monastir");
    await visible(page, "booking-submit-btn").click();
    await expect(page.getByTestId("checkout-details")).toBeVisible();
    expect(await screens(page)).toBeLessThanOrEqual(1.6);
    await expect(page.getByTestId("checkout-total-price")).toBeInViewport();
  });
});

test.describe("other bookings on a phone", () => {
  test.use({ viewport: PHONE });

  test("a circuit: the choice, then the details, each about one screen", async ({ page }) => {
    await open(page, "/en/circuits/ten-day-grand-tour-of-tunisia");
    await visible(page, "circuit-request-mobile").click();
    const sheet = page.getByTestId("circuit-request-sheet");
    await expect(sheet.getByTestId("sheet-total")).toBeVisible();
    await expect(sheet.locator("#circuit-firstName")).toBeHidden();
    expect(await sheetFill(sheet)).toBeLessThanOrEqual(1.3);
    // The calendar opens from its field and closes with the choice.
    await expect(sheet.getByTestId("sheet-date")).toBeHidden();
    await sheet.getByTestId("sheet-date-button").click();
    const day = sheet.locator("[data-testid^='sheet-date-day-'][aria-pressed='false']").first();
    const iso = await day.getAttribute("data-iso");
    await day.click();
    await expect(sheet.getByTestId("sheet-date")).toBeHidden();
    await expect(sheet.getByTestId("sheet-date-button")).toHaveAttribute("data-date", iso!);
    await sheet.getByTestId("circuit-next").click();
    await expect(sheet.locator("#circuit-firstName")).toBeVisible();
    await expect(sheet.getByTestId("sheet-tier-standard")).toBeHidden();
    // Going on is not sending: nothing is marked as missing yet.
    await expect(sheet.getByRole("alert")).toHaveCount(0);
    await expect(sheet.getByTestId("circuit-send")).toBeInViewport({ ratio: 1 });
    expect(await sheetFill(sheet)).toBeLessThanOrEqual(1.3);
    // Back on the phone returns to the choice, not out of the booking.
    await sheet.locator("#circuit-firstName").fill("Amira");
    await page.goBack();
    await expect(sheet.getByTestId("sheet-tier-standard")).toBeVisible();
    await sheet.getByTestId("circuit-next").click();
    await expect(sheet.locator("#circuit-firstName")).toHaveValue("Amira");
  });

  test("a package: both steps of the card are about one screen", async ({ page }) => {
    await open(page, "/en/packages/essential-tunisia");
    const card = page.getByTestId("package-booking");
    const tall = () => card.evaluate((el) => el.getBoundingClientRect().height / window.innerHeight);
    expect(await tall()).toBeLessThanOrEqual(1);
    await card.getByTestId("package-from").fill("2027-02-01");
    await card.getByTestId("package-to").fill("2027-02-10");
    await page.getByTestId("package-continue").click();
    await expect(page.locator("#package-firstName")).toBeVisible();
    expect(await tall()).toBeLessThanOrEqual(1.3);
  });

  test("a plan's request needs at most half a screen of scrolling", async ({ page }) => {
    await open(page, "/en/build-your-trip?tours=el-jem-kairouan-day&city=monastir");
    await visible(page, "tb-estimate-request").click();
    const sheet = page.getByTestId("tb-request-sheet");
    await expect(page.locator("#tb-first-name")).toBeVisible();
    expect(await sheetFill(sheet)).toBeLessThanOrEqual(1.5);
  });
});
