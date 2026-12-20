import { expect, test, type Page } from "@playwright/test";

const MOBILE_PROFILES = [
  { name: "iPhone 14 (390x844)", width: 390, height: 844 },
  { name: "Android Compact (360x800)", width: 360, height: 800 },
] as const;

const ALL_VIEWPORTS = [
  { name: "320x568", width: 320, height: 568 },
  { name: "360x800", width: 360, height: 800 },
  { name: "375x667", width: 375, height: 667 },
  { name: "390x844", width: 390, height: 844 },
  { name: "393x852", width: 393, height: 852 },
  { name: "430x932", width: 430, height: 932 },
  { name: "844x390-landscape", width: 844, height: 390 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1920x1080", width: 1920, height: 1080 },
] as const;

const MAJOR_ROUTES = [
  "/",
  "/tours",
  "/tours/two-day-sahara-express",
  "/destinations",
  "/destinations/monastir",
  "/experiences",
  "/sahara",
  "/vip",
  "/collections",
  "/collections/into-the-sahara",
  "/build-your-trip",
  "/checkout",
  "/booking/confirmation/ADM-2026-MON01",
  "/booking/manage",
  "/saved",
  "/about",
  "/contact",
  "/faq",
  "/terms",
] as const;

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    scrollWidth,
    `Horizontal overflow detected on ${contextLabel}: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`,
  ).toBeLessThanOrEqual(innerWidth);
}

test.describe("adaymore Mobile UX — End-to-End Mobile Journeys & Viewport Sweep", () => {
  for (const profile of MOBILE_PROFILES) {
    test(`Full mobile booking journey on ${profile.name}`, async ({ page }) => {
      test.setTimeout(90_000);
      await page.setViewportSize({ width: profile.width, height: profile.height });

      // 1. Homepage -> select Monastir -> search
      await page.goto("/");
      await assertNoHorizontalOverflow(page, `${profile.name} /`);
      await expect(page.getByTestId("hero-search-form")).toBeVisible();
      await page.getByTestId("hero-duration-select").selectOption("two-day");
      await page.getByTestId("hero-city-select").selectOption("monastir");
      await page.getByTestId("hero-search-submit").click();
      await page.waitForURL(/\/tours/);
      await assertNoHorizontalOverflow(page, `${profile.name} /tours`);

      // 2. Browse & filter via mobile filter sheet
      await expect(page.getByTestId("mobile-filters-open")).toBeVisible();
      await page.getByTestId("mobile-filters-open").click();
      await expect(page.getByTestId("mobile-filters-apply")).toBeVisible();
      await page.getByTestId("mobile-filter-category").selectOption("sahara-desert");
      await page.getByTestId("mobile-filters-apply").click();
      await page.waitForURL(/category=sahara-desert/);
      await expect(page.getByTestId("catalogue-results-grid")).toBeVisible();

      // 3. Open 2-Day Sahara Express tour
      await page.goto("/tours/two-day-sahara-express");
      await assertNoHorizontalOverflow(page, `${profile.name} /tours/two-day-sahara-express`);

      // 4. Swipe gallery carousel & verify counter changes
      const carousel = page.getByTestId("gallery-mobile-carousel");
      await expect(carousel).toBeVisible();
      const counter = page.getByTestId("gallery-mobile-counter");
      await expect(counter).toContainText("1 /");
      await carousel.evaluate((el) => {
        el.scrollTo({ left: el.clientWidth, behavior: "instant" });
      });
      await expect(counter).toContainText("2 /", { timeout: 5000 });

      // Open & close fullscreen lightbox
      await page.getByTestId("gallery-view-all-btn").click();
      await expect(page.getByTestId("gallery-lightbox")).toBeVisible();
      await page.getByTestId("lightbox-close-btn").click();
      await expect(page.getByTestId("gallery-lightbox")).toBeHidden();

      // 5. Expand itinerary checkpoint notes & switch Day tab
      const timeline = page.getByTestId("itinerary-timeline");
      await timeline.scrollIntoViewIfNeeded();
      const firstNotesToggle = page.locator("[data-testid^='checkpoint-notes-toggle-']").first();
      await firstNotesToggle.click();
      await expect(page.locator("[data-testid^='checkpoint-notes-']").nth(1)).toBeVisible();

      const day2Tab = page.getByTestId("timeline-day-tab-day2");
      if (await day2Tab.isVisible().catch(() => false)) {
        await day2Tab.click();
        await page.getByTestId("timeline-day-tab-all").click();
      }

      // 6. Scroll to route map -> unlock touch -> tap map marker (or focus-map) -> verify banner
      const routeMap = page.getByTestId("interactive-route-map");
      await routeMap.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      const unlockBtn = page.getByTestId("map-unlock-touch-btn");
      if (await unlockBtn.isVisible().catch(() => false)) {
        await unlockBtn.click();
      }
      const markerBtn = page.locator("button[aria-label^='Checkpoint 2:']").first();
      if (await markerBtn.isVisible().catch(() => false)) {
        await markerBtn.click({ force: true });
      } else {
        await page.locator("[data-testid^='focus-map-']").nth(1).click();
      }
      await expect(page.getByTestId("map-active-checkpoint-banner")).toBeVisible();

      // 7. Open mobile booking sheet -> change city -> pick date & travellers -> verify price changes
      await expect(page.getByTestId("mobile-booking-bar")).toBeVisible();
      await page.getByTestId("mobile-booking-open-btn").click();
      const sheet = page.getByTestId("mobile-booking-sheet");
      await expect(sheet).toBeVisible();

      await sheet.getByTestId("booking-city-select").selectOption("sousse");
      await sheet.getByTestId("booking-city-select").selectOption("monastir");

      const priceEl = sheet.getByTestId("booking-total-price");
      const initialPriceText = (await priceEl.textContent())?.trim() ?? "";

      await sheet.getByTestId("adults-increment").click();
      await expect(priceEl).not.toHaveText(initialPriceText);
      const afterAdultsPrice = (await priceEl.textContent())?.trim() ?? "";

      // Optional extras were withdrawn: the sheet offers none.
      await expect(sheet.locator("[data-testid^='extra-checkbox-']")).toHaveCount(0);
      await expect(priceEl).toHaveText(afterAdultsPrice);

      // Submit to /checkout
      await sheet.getByTestId("booking-submit-btn").click();
      await page.waitForURL(/\/checkout$/);
      await assertNoHorizontalOverflow(page, `${profile.name} /checkout`);

      // 8. Checkout mobile flow: collapsible summary + 7-step flow (Steps 1-5 -> Payment)
      await expect(page.getByTestId("mobile-summary-toggle")).toBeVisible();
      await page.getByTestId("mobile-summary-toggle").click();
      await expect(page.getByTestId("mobile-summary-panel")).toBeVisible();
      await page.getByTestId("mobile-summary-toggle").click();

      await page.getByTestId("checkout-continue-step2").click();
      await expect(page.getByTestId("checkout-step-2")).toBeVisible();
      await page.getByTestId("autofill-demo-guest").click();
      await page.getByTestId("checkout-companions").locator("summary").click();
      await assertNoHorizontalOverflow(page, `${profile.name} /checkout companions`);
      await page.getByTestId("checkout-continue-step3").click();

      await expect(page.getByTestId("checkout-step-4")).toBeVisible();
      // A town with an operator pickup sheet asks for the hotel in the hotel picker.
  await expect(page.getByTestId("input-pickup-hotel").or(page.getByTestId("checkout-hotel-input"))).not.toHaveValue("");
      await page.getByTestId("checkout-continue-step5").click();

      await expect(page.getByTestId("checkout-step-5")).toBeVisible();
      await assertNoHorizontalOverflow(page, `${profile.name} /checkout step 5`);
      await page.getByTestId("terms-consent-checkbox").check();
      await page.getByTestId("checkout-proceed-payment").click();
      await page.waitForURL(/\/checkout\/payment/);
      await assertNoHorizontalOverflow(page, `${profile.name} /checkout/payment`);

      // 9. Simulated payment: decline -> retry -> success
      await page.getByTestId("simulate-payment-decline").click();
      await expect(page.getByTestId("payment-declined-banner")).toBeVisible();
      await page.getByTestId("retry-payment-btn").click();
      await page.getByTestId("simulate-payment-success").click();

      await page.waitForURL(/\/booking\/confirmation\//);
      await assertNoHorizontalOverflow(page, `${profile.name} /booking/confirmation`);
      await expect(page.getByTestId("booking-confirmation-banner")).toBeVisible();
      await expect(page.getByTestId("booking-reference-code")).toBeVisible();

      // 10. Download voucher and verify responsive HTML output
      const downloadPromise = page.waitForEvent("download");
      await page.getByTestId("download-voucher-btn").click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/^adaymore-(?:demo-)?voucher-ADM-2026-.*\.html$/i);
      const stream = await download.createReadStream();
      let htmlContent = "";
      if (stream) {
        for await (const chunk of stream) {
          htmlContent += chunk.toString("utf-8");
        }
      }
      expect(htmlContent).toContain('name="viewport"');
      expect(htmlContent).toContain("@media (max-width: 600px)");
      expect(htmlContent).toContain("adaymore");
      expect(htmlContent).not.toMatch(/tunaya/i);
    });
  }

  test("Build Your Trip mobile flow with day choice & quote submission (390x844)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/build-your-trip");
    await assertNoHorizontalOverflow(page, "390x844 /build-your-trip");

    // Adjust travellers with 44px steppers
    await page.getByTestId("tb-adults-increment").click();

    // Add two excursions
    const addButtons = page.locator("[data-testid^='tb-add-']");
    await addButtons.nth(0).click();
    await addButtons.nth(1).click();

    // Sticky bottom bar appears with estimate
    await expect(page.getByTestId("tb-mobile-sticky-bar")).toBeVisible();

    // Trips are ordered by their day; the day select offers only days that work.
    const firstMoveDay = page.locator("[data-testid^='tb-item-move-day-']").first();
    await expect(firstMoveDay).toBeVisible();
    const dayOptions = await firstMoveDay.locator("option").allTextContents();
    expect(dayOptions.length).toBeGreaterThan(1);
    const current = await firstMoveDay.inputValue();
    const another = await firstMoveDay
      .locator("option:not([disabled])")
      .evaluateAll((options, now) => options.map((o) => (o as HTMLOptionElement).value).find((v) => v && v !== now), current);
    if (another) await firstMoveDay.selectOption(another);

    // Submit quote request via form
    await page.getByTestId("tb-mobile-sticky-submit").click();
    await page.getByLabel(/first name/i).fill("Amina");
    await page.getByLabel(/last name/i).fill("Mansouri");
    await page.getByLabel(/email/i).fill("amina@example.test");
    await page.getByLabel(/phone/i).fill("+216 98 111 222");
    await page.getByTestId("tb-submit-quote").click();

    await expect(page.getByTestId("tb-quote-confirmation")).toBeVisible();
    await assertNoHorizontalOverflow(page, "390x844 /build-your-trip confirmation");
  });

  test("Mobile menu drawer navigation across major pages (390x844)", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const routesToVisit = [
      { linkName: /all excursions|explore/i, expectedPath: /\/tours$/ },
      { linkName: /sahara/i, expectedPath: /\/sahara$/ },
      { linkName: /vip/i, expectedPath: /\/vip$/ },
      { linkName: /collections/i, expectedPath: /\/collections$/ },
      { linkName: /plan your own|build your trip/i, expectedPath: /\/build-your-trip$/ },
      { linkName: /monastir/i, expectedPath: /\/destinations\/monastir$/ },
    ];

    for (const target of routesToVisit) {
      const menuBtn = page.getByRole("button", { name: /open navigation menu|menu/i }).first();
      await menuBtn.click();
      const drawer = page.locator("[role='dialog']").first();
      await expect(drawer).toBeVisible();
      await drawer.getByRole("link", { name: target.linkName }).first().click();
      await page.waitForURL(target.expectedPath);
      await expect(drawer).toBeHidden();
      await assertNoHorizontalOverflow(page, `mobile-nav ${target.expectedPath}`);
    }
  });

  test("Zero horizontal overflow sweep across all major routes and 12 viewports", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    for (const vp of ALL_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of MAJOR_ROUTES) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(80);
        await assertNoHorizontalOverflow(page, `${vp.name} ${route}`);
      }
    }
  });
});
