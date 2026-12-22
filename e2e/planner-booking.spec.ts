import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

const DAY_TRIP = "el-jem-kairouan-monastir-heritage";
const SAHARA = "two-day-sahara-express";
const ON_REQUEST = "two-day-private-desert-camp-starlight";

const fillContact = async (page: Page) => {
  await page.locator("#tb-first-name").fill("Amira");
  await page.locator("#tb-last-name").fill("Ben Salem");
  await page.locator("#tb-email").fill("amira@example.com");
  await page.locator("#tb-phone").fill("+216 55 123 456");
};
const storedQuote = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem("adaymore_custom_trip_quotes_v1") ?? "[]")[0],
  );
const overflow = (page: Page) =>
  page.evaluate(() => document.body.scrollWidth - window.innerWidth);

test.describe("Booking straight from the planner's price", () => {
  for (const lang of ["en", "pl"]) {
    test(`the price card opens the request and keeps the whole plan (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/build-your-trip?tours=${DAY_TRIP}`);
      await page.getByTestId("tb-adults-increment").click();
      const hotel = "Hotel Les Palmiers";

      // The button sits inside the price card, not somewhere further down.
      const action = page.getByTestId("tb-price-estimate").getByTestId("tb-estimate-request");
      await expect(action).toHaveText(lang === "pl" ? /Poproś o rezerwację/ : /Request booking/);
      await action.click();

      const sheet = page.getByTestId("tb-request-sheet");
      await expect(sheet).toBeVisible();
      await expect(page).toHaveURL(/request=1/);
      // The hotel and pickup are asked for with the request, not on the plan.
      await sheet.getByTestId("tb-hotel-input").fill(hotel);
      await expect(sheet.getByTestId("tb-request-recap")).toContainText(
        lang === "pl" ? "El D" : "El Jem",
      );

      // Missing details lead to the first empty field.
      await page.getByTestId("tb-submit-quote").click();
      await expect(page.locator("#tb-first-name")).toBeFocused();
      await expect(page.locator("#tb-first-name")).toHaveAttribute("aria-invalid", "true");

      // Closing with the Back button loses nothing.
      await page.locator("#tb-first-name").fill("Amira");
      await page.goBack();
      await expect(sheet).toHaveCount(0);
      await expect(page.getByTestId(`tb-item-${DAY_TRIP}`)).toBeVisible();
      await page.getByTestId("tb-estimate-request").click();
      await expect(page.locator("#tb-first-name")).toHaveValue("Amira");

      await fillContact(page);
      await page.getByTestId("tb-submit-quote").click();
      await expect(page.getByTestId("tb-quote-confirmation")).toContainText(/DYQ-\d{4}-/);
      const quote = await storedQuote(page);
      expect(quote.selectedTourSlugs).toEqual([DAY_TRIP]);
      expect(quote.adults).toBe(3);
      expect(quote.pickupHotel).toBe(hotel);
      expect(quote.locale).toBe(lang);
    });
  }

  test("trips added together never land on the same day", async ({ page }) => {
    const tunis = "tunis-medina-carthage-sidi-bou-said";
    await page.goto(`/en/build-your-trip?tours=${DAY_TRIP},${SAHARA}`);
    await expect(page.getByTestId(`tb-item-${SAHARA}`)).toBeVisible();
    await page.getByTestId(`tb-add-${tunis}`).click();
    const dayOf = (slug: string) => page.getByTestId(`tb-item-move-day-${slug}`).inputValue();
    const sahara = await dayOf(SAHARA);
    const next = new Date(`${sahara}T12:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    const busy = [sahara, next.toISOString().slice(0, 10), await dayOf(DAY_TRIP), await dayOf(tunis)];
    expect(new Set(busy).size).toBe(4);
  });

  test("an empty plan points to the excursions instead of a form", async ({ page }) => {
    await page.goto("/en/build-your-trip");
    await expect(page.getByTestId("tb-estimate-start")).toBeVisible();
    await expect(page.getByTestId("tb-estimate-request")).toHaveCount(0);
    await expect(page.getByTestId("header-book")).not.toHaveAttribute("href", /request=1/);
  });

  test("a plan with a price on request asks for a quote", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${ON_REQUEST}`);
    await expect(page.getByTestId("tb-estimate-request")).toHaveText(/Request a quote/);
  });

  test("a taken day cannot be chosen, and a trip past the stay is flagged yet can be sent", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${SAHARA},${DAY_TRIP}`);
    // Choices made before the page is live are reset by it (slower in WebKit).
    await page.waitForLoadState("networkidle");
    const saharaDay = await page.getByTestId(`tb-item-move-day-${SAHARA}`).inputValue();
    if (saharaDay) {
      await expect(
        page.getByTestId(`tb-item-move-day-${DAY_TRIP}`).locator(`option[value="${saharaDay}"]`),
      ).toBeDisabled();
    }
    // Shorten the stay to the Sahara trip's first day: it now ends after the stay.
    if (saharaDay) {
      await page.getByTestId("tb-end-date").fill(saharaDay);
      const notes = page.getByTestId(`tb-item-notes-${SAHARA}`);
      await expect(notes).toContainText(/after the last day of your stay/);
      await expect(page.getByTestId(`tb-item-extend-${SAHARA}`)).toBeVisible();
    }
    await page.getByTestId("tb-estimate-request").click();
    await fillContact(page);
    await page.getByTestId("tb-submit-quote").click();
    await expect(page.getByTestId("tb-quote-confirmation")).toBeVisible();
  });

  test("Book in the header opens the same request from any page", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${DAY_TRIP}`);
    await expect(page.getByTestId(`tb-item-${DAY_TRIP}`)).toBeVisible();
    // The trip from the link is in the server-rendered page; the plan is only
    // kept once the page is interactive. Leave after it is stored.
    await waitForInteractive(page);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("adaymore_trip_draft_v1"))).not.toBeNull();
    await page.goto("/en/tours");
    await waitForInteractive(page);
    const book = page.getByTestId("header-book");
    await expect(book).toHaveText(/Book my plan/);
    await book.click();
    const sheet = page.getByTestId("tb-request-sheet");
    await expect(sheet).toBeVisible();
    await expect(sheet.getByTestId("tb-request-recap")).toContainText("El Jem");
  });

  for (const [width, height] of [[320, 640], [390, 844], [430, 932]]) {
    test(`the phone bar shows total and action without covering the form (${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(`/pl/build-your-trip?tours=${DAY_TRIP}`);
      const bar = page.getByTestId("tb-mobile-sticky-bar");
      await expect(bar).toBeVisible();
      await expect(bar).toContainText("€");
      const barBox = (await bar.boundingBox())!;
      const tabs = (await page.getByTestId("mobile-tab-bar").boundingBox())!;
      expect(barBox.y + barBox.height).toBeLessThanOrEqual(tabs.y);
      expect(barBox.height).toBeLessThanOrEqual(height * 0.16);

      // Once the card's own button is on screen the bar steps aside.
      await page.getByTestId("tb-estimate-request").scrollIntoViewIfNeeded();
      await expect(bar).toBeHidden();
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(bar).toBeVisible();

      await page.getByTestId("tb-mobile-sticky-submit").click();
      await expect(page.getByTestId("tb-request-sheet")).toBeVisible();
      // The open form lies on top of the bar.
      const covered = await page.evaluate(([x, y]) => {
        const top = document.elementFromPoint(x, y);
        return !top?.closest("[data-testid='tb-mobile-sticky-bar']");
      }, [barBox.x + barBox.width / 2, barBox.y + barBox.height / 2]);
      expect(covered).toBe(true);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await fillContact(page);
      await page.getByTestId("tb-submit-quote").click();
      await expect(page.getByTestId("tb-quote-confirmation")).toBeVisible();
    });
  }
});
