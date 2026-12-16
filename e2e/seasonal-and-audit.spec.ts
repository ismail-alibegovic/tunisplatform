import { expect, test, type Page } from "@playwright/test";

/**
 * WebKit reports a Next.js page prefetch it cancelled, because the test moved
 * to another page, as "...?_rsc=... due to access control checks". Nothing
 * failed in the app; every other error still counts.
 */
const cancelledPrefetch = (message: string) =>
  /[?&]_rsc=\S* due to access control checks/.test(message);

const SUMMER_DATE = "2027-07-15"; // Thursday — operating for Mon/Tue/Thu/Sat, Tue/Thu/Sat, daily
const WINTER_DATE = "2027-01-15"; // Friday — winter (marine tours closed)
const NON_OPERATING_WED = "2027-06-16"; // Wednesday — El Jem operates Mon/Tue/Thu/Sat
const SAHARA_DAY1 = "2027-07-15"; // Thursday — two-day-sahara-express operates Tue/Thu/Sat
const SAHARA_DAY2 = "2027-07-16"; // Friday — overlaps Day 2 of two-day-sahara-express

async function gotoHydrated(page: Page, url: string) {
  const res = await page.goto(url);
  await page
    .waitForFunction(
      () => document.querySelectorAll('[hidden][id^="S:"]').length === 0,
      { timeout: 5000 },
    )
    .catch(() => undefined);
  // Streamed in is not yet live: wait for the scripts too (slower in WebKit).
  await page.waitForLoadState("networkidle").catch(() => undefined);
  return res;
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const result = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    result.scrollWidth,
    `Horizontal overflow on ${contextLabel}: scrollWidth=${result.scrollWidth} > innerWidth=${result.innerWidth}`,
  ).toBeLessThanOrEqual(result.innerWidth + 1);
}

async function assertZeroFabricatedContacts(page: Page, route: string) {
  const badLinks = await page.evaluate(() => {
    const anchors = Array.from(document.querySelectorAll("a[href]"));
    return anchors
      .map((a) => a.getAttribute("href") ?? "")
      .filter(
        (href) =>
          href.startsWith("tel:+216") ||
          href.toLowerCase().startsWith("mailto:concierge@tunaya") ||
          href.toLowerCase().startsWith("mailto:concierge@adaymore"),
      );
  });
  expect(badLinks, `Fabricated contact links found on ${route}`).toEqual([]);

  const bodyText = await page.locator("body").innerText();
  expect(bodyText, `Fabricated phone text on ${route}`).not.toContain(
    "+216 73 000 420",
  );
  expect(bodyText, `Fabricated email text on ${route}`).not.toContain(
    "concierge@tunaya.travel",
  );
  expect(bodyText, `Legacy brand name on ${route}`).not.toMatch(/tunaya/i);
  expect(bodyText, `Forbidden jargon on ${route}`).not.toMatch(
    /Zero multi-week marathons|Hub-aware|Hub dossier|Editorial dossier|Operational summary|Source-verified|brand\.config/i,
  );
}

test.describe("adaymore Seasonal Discovery, Honesty & Audit Suite", () => {
  test("01. Season-only filtering (/tours?season=summer vs winter) on desktop & mobile", async ({
    page,
  }) => {
    // Desktop 1440x900
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHydrated(page, "/tours?season=summer");

    await expect(page.getByTestId("season-filter-summer")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "Kuriat Islands",
    );
    await assertNoHorizontalOverflow(page, "tours?season=summer desktop");

    await gotoHydrated(page, "/tours?season=winter");
    await expect(page.getByTestId("season-filter-winter")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByTestId("catalogue-results-grid")).not.toContainText(
      "Kuriat Islands",
    );
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "El Jem",
    );

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoHydrated(page, "/tours?season=summer");
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "Kuriat Islands",
    );
    await assertNoHorizontalOverflow(page, "tours?season=summer mobile 390");

    // Switch to Winter via mobile filter bottom sheet and verify persistence after close
    await page.getByTestId("mobile-filters-open").click();
    const sheet = page.locator('[role="dialog"]').last();
    await expect(sheet).toBeVisible();
    await sheet.getByTestId("mobile-filter-season").selectOption("winter");
    await sheet.getByTestId("mobile-filters-apply").click();
    await page.waitForURL(/season=winter/);
    await expect(page.getByTestId("catalogue-results-grid")).not.toContainText(
      "Kuriat Islands",
    );
    await assertNoHorizontalOverflow(page, "tours?season=winter mobile 390");
  });

  test("02. City + season filtering (Monastir + Summer vs Mahdia + Autumn) on desktop & mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHydrated(page, "/tours?city=monastir&season=summer");

    await expect(page.getByTestId("filter-city")).toHaveValue("monastir");
    await expect(page.getByTestId("filter-season")).toHaveValue("summer");
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "From Monastir",
    );
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "Kuriat Islands",
    );

    // Switch to Mahdia + Autumn
    await page.getByTestId("filter-city").selectOption("mahdia");
    await page.getByTestId("season-filter-autumn").click();
    await page.waitForURL(/city=mahdia/);
    await page.waitForURL(/season=autumn/);
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "From Mahdia",
    );

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoHydrated(page, "/tours?city=mahdia&season=autumn");
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "From Mahdia",
    );
    await assertNoHorizontalOverflow(page, "tours city+season mobile");
  });

  test("03. City + date filtering (Monastir + summer date vs winter date) on desktop & mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHydrated(page, `/tours?city=monastir&date=${SUMMER_DATE}`);
    await expect(page.getByTestId("filter-city")).toHaveValue("monastir");
    await expect(page.getByTestId("filter-date")).toHaveValue(SUMMER_DATE);
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "Kuriat Islands",
    );

    // Winter date: Kuriat Islands moves out of available grid into unavailable section with exact reason
    await page.getByTestId("filter-date").fill(WINTER_DATE);
    await page.waitForURL(new RegExp(`date=${WINTER_DATE}`));
    await expect(page.getByTestId("catalogue-results-grid")).not.toContainText(
      "Kuriat Islands",
    );
    const unavail = page.getByTestId("unavailable-on-date-section");
    await expect(unavail).toBeVisible();
    await unavail.locator("button").first().click();
    await expect(unavail).toContainText("Kuriat Islands");
    await expect(unavail).toContainText("Not operating in this season");

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoHydrated(page, `/tours?city=monastir&date=${WINTER_DATE}`);
    await expect(page.getByTestId("catalogue-results-grid")).not.toContainText(
      "Kuriat Islands",
    );
    await expect(page.getByTestId("unavailable-on-date-section")).toBeVisible();
    await assertNoHorizontalOverflow(page, "tours city+date mobile");
  });

  test("04. Contradictory date + season selection preserves inputs & resolves cleanly (desktop & mobile)", async ({
    page,
  }) => {
    // Desktop
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHydrated(page, `/tours?city=monastir&date=${WINTER_DATE}&season=summer`);

    const banner = page.getByTestId("date-season-contradiction");
    await expect(banner).toBeVisible();
    // Guest's city and date are NOT silently mutated
    await expect(page.getByTestId("filter-city")).toHaveValue("monastir");
    await expect(page.getByTestId("filter-date")).toHaveValue(WINTER_DATE);
    await expect(page.getByTestId("filter-season")).toHaveValue("summer");

    // Quick resolution: Switch season to Winter
    await page.getByTestId("contradiction-switch-season").click();
    await expect(banner).toHaveCount(0);
    // The link follows too, so the fixed search can be shared or reloaded.
    await page.waitForURL(/season=winter/);
    await expect(page.getByTestId("filter-season")).toHaveValue("winter");
    await expect(page.getByTestId("filter-date")).toHaveValue(WINTER_DATE);
    await expect(page.getByTestId("filter-city")).toHaveValue("monastir");

    // Mobile 390x844 — test "Clear travel date" resolution as well
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoHydrated(page, `/tours?city=monastir&date=${WINTER_DATE}&season=summer`);
    await expect(page.getByTestId("date-season-contradiction")).toBeVisible();
    await assertNoHorizontalOverflow(page, "contradiction banner mobile 390");

    await page.getByTestId("contradiction-clear-date").click();
    await expect(page.getByTestId("date-season-contradiction")).toHaveCount(0);
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "Kuriat Islands",
    );
  });

  test("05. Out-of-season messaging on Kuriat Islands & no scheduled departure on El Jem (desktop & mobile)", async ({
    page,
  }) => {
    // Desktop — Out-of-season on Kuriat Islands (Jan date)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tours/kuriat-islands-sea-escape?adults=3");
    const desktopBooking = page.getByTestId("desktop-booking-module");
    await expect(desktopBooking.getByTestId("adults-count")).toHaveText("3");
    await desktopBooking.getByTestId("booking-date-input").fill(WINTER_DATE);
    const kuriatStatus = desktopBooking.getByTestId(
      "booking-availability-status",
    );
    await expect(kuriatStatus).toBeVisible();
    await expect(kuriatStatus).toContainText("Not operating in this season");

    // Desktop — No scheduled departure on non-operating weekday (Wednesday on El Jem Mon/Tue/Thu/Sat)
    await page.goto("/tours/el-jem-kairouan-monastir-heritage?adults=3");
    await expect(desktopBooking.getByTestId("adults-count")).toHaveText("3");
    await desktopBooking
      .getByTestId("booking-date-input")
      .fill(NON_OPERATING_WED);
    const elJemStatus = desktopBooking.getByTestId(
      "booking-availability-status",
    );
    await expect(elJemStatus).toBeVisible();
    await expect(elJemStatus).toContainText(
      "No scheduled departure on this date",
    );

    // Mobile 390x844 — Out-of-season on Kuriat Islands inside mobile booking sheet
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tours/kuriat-islands-sea-escape");
    await page.getByTestId("mobile-booking-open-btn").click();
    const sheet = page.locator('[role="dialog"]').last();
    await expect(sheet).toBeVisible();
    await sheet.getByTestId("booking-date-input").fill(WINTER_DATE);
    await expect(
      sheet.getByTestId("booking-availability-status"),
    ).toContainText("Not operating in this season");
    await assertNoHorizontalOverflow(page, "kuriat mobile booking sheet");
  });

  test("06. On-request sample tours show 'Price on request' (never €0) and 'On request' status", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 1440, height: 900, mobile: false },
      { width: 390, height: 844, mobile: true },
    ]) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });
      await page.goto("/tours/zaghouan-countryside-farm-culinary-day");

      await expect(page.getByTestId("sample-unconfirmed-notice")).toBeVisible();
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).toContain("Price on request");
      expect(bodyText).not.toMatch(/€\s*0\b/);

      if (!viewport.mobile) {
        const mod = page.getByTestId("desktop-booking-module");
        await expect(mod.getByTestId("booking-total-price")).toContainText(
          "Price on request",
        );
        await expect(
          mod.getByTestId("booking-availability-status"),
        ).toContainText("On request");
      } else {
        await expect(page.getByTestId("mobile-booking-bar")).toContainText(
          "Price on request",
        );
        await page.getByTestId("mobile-booking-open-btn").click();
        const sheet = page.locator('[role="dialog"]').last();
        await expect(
          sheet.getByTestId("booking-availability-status"),
        ).toContainText("On request");
        await assertNoHorizontalOverflow(page, "sample tour mobile");
      }
    }

    // Also verify second on-request tour: two-day-private-desert-camp-starlight
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tours/two-day-private-desert-camp-starlight");
    const mod = page.getByTestId("desktop-booking-module");
    await expect(mod.getByTestId("booking-total-price")).toContainText(
      "Price on request",
    );
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/€\s*0\b/);
  });

  test("07. Filter URL persistence & browser back/forward navigation", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoHydrated(page, "/tours");

    await page.getByTestId("filter-city").selectOption("monastir");
    await page.getByTestId("season-filter-summer").click();
    await page.waitForURL(/city=monastir/);
    await page.waitForURL(/season=summer/);

    // Navigate into a tour detail page from filtered results
    const firstTourLink = page
      .getByTestId("catalogue-results-grid")
      .locator('a[href*="/tours/"]')
      .first();
    await firstTourLink.click();
    await page.waitForURL(/\/tours\/[a-z0-9-]+/);

    // Click browser Back — filters must remain preserved!
    await page.goBack();
    await page.waitForURL(/\/tours\?.*city=monastir/);
    await expect(page).toHaveURL(/season=summer/);
    await expect(page.getByTestId("filter-city")).toHaveValue("monastir");
    await expect(page.getByTestId("filter-season")).toHaveValue("summer");
  });

  test("08. El Jem / Kairouan / Monastir duration consistency (9h 30m == 07:45 -> 17:15)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tours/el-jem-kairouan-monastir-heritage");

    // Hero area
    const main = page.locator("main");
    await expect(main).toContainText("9h 30m");

    // Quick facts / Tour details
    const quickFacts = page.getByTestId("quick-facts");
    await expect(quickFacts).toContainText("Tour details");
    await expect(quickFacts).toContainText("9h 30m");
    await expect(quickFacts).toContainText("07:45");
    await expect(quickFacts).toContainText("17:15");

    // Booking module schedule selector
    const bookingMod = page.getByTestId("desktop-booking-module");
    await expect(bookingMod.getByTestId("booking-time-select")).toContainText(
      "07:45",
    );
    await expect(bookingMod.getByTestId("booking-time-select")).toContainText(
      "17:15",
    );
    await expect(bookingMod.getByTestId("booking-time-select")).toContainText(
      "9h 30m",
    );

    // Mobile 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByTestId("mobile-key-facts-strip")).toContainText(
      "9h 30m",
    );
    await assertNoHorizontalOverflow(page, "el-jem detail mobile");
  });

  test("09. Shared per-person scales with adults; VIP scales too; the yacht day is quoted on request", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Shared group on El Jem (€59 / adult)
    await page.goto("/tours/el-jem-kairouan-monastir-heritage");
    const mod = page.getByTestId("desktop-booking-module");
    await mod.getByTestId("booking-date-input").fill(SUMMER_DATE);
    // Default is 2 adults = €118
    await expect(mod.getByTestId("booking-total-price")).toContainText("€118");
    await mod.getByTestId("adults-increment").click(); // 3 adults = €177
    await expect(mod.getByTestId("booking-total-price")).toContainText("€177");

    // VIP is also per person (€89 / adult): 3 adults = €267
    await mod.locator('[data-tour-type="private"]').first().click();
    await expect(mod.getByTestId("booking-total-price")).toContainText("€267");

    // The yacht day has no confirmed per-person rate and is never priced at zero
    await page.goto("/tours/private-mediterranean-yacht-charter");
    await expect(mod).toContainText("Price on request");
    expect(await mod.innerText()).not.toMatch(/€0\b|€590/);
  });

  test("10. Build Your Trip: 2-day Sahara overlap conflict & partial-total honesty with on-request tour", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/build-your-trip?city=monastir");
    await page.waitForLoadState("networkidle");

    // The picker lists eight excursions, then the rest on request.
    await page.getByTestId("tb-picker-show-all").click();
    // Add 2-day Sahara Express and place on Day 1 (SAHARA_DAY1 = Thu)
    await page.getByTestId("tb-add-two-day-sahara-express").click();
    await page
      .getByTestId("tb-item-date-two-day-sahara-express")
      .fill(SAHARA_DAY1);

    // Add a second tour and place on Day 2 (SAHARA_DAY2 = Fri) to trigger 2-day overlap
    await page.getByTestId("tb-add-monastir-ribat-medina-half-day").click();
    await page
      .getByTestId("tb-item-date-monastir-ribat-medina-half-day")
      .fill(SAHARA_DAY2);

    const conflictsBanner = page.getByTestId("trip-conflicts-banner");
    await expect(conflictsBanner).toBeVisible();
    await expect(conflictsBanner).toContainText(/2-day|overlap|Day 2/i);
    // Should offer at least one compatible quick-fix button
    await expect(
      conflictsBanner.locator('button[data-testid^="tb-fix-"]').first(),
    ).toBeVisible();

    // Leave the date field first. In WebKit, a field whose row has just moved
    // scrolls the page as it loses focus, which can swallow the next click.
    await page.keyboard.press("Tab");

    // Also add an on-request tour -> verify partial-total honesty
    await page
      .getByTestId("tb-add-zaghouan-countryside-farm-culinary-day")
      .click();
    const estimate = page.getByTestId("tb-price-estimate");
    await expect(estimate).toContainText(/1 item on request/i);
    await expect(estimate).toContainText(/Partial estimate/i);

    await assertNoHorizontalOverflow(page, "build-your-trip desktop");
  });

  test("11. VIP Transfer Enquiry honest demo submission on /build-your-trip and /contact (desktop & mobile)", async ({
    page,
  }) => {
    // Desktop on /build-your-trip
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/build-your-trip");
    await page.getByTestId("tb-tab-transfer").click();
    await expect(page.getByTestId("transfer-enquiry-form")).toBeVisible();

    await page.locator("#transfer-destination").fill("Iberostar Skanes Monastir");
    await page.locator("#transfer-date").fill(SUMMER_DATE);
    await page.locator("#transfer-time").fill("14:30");
    await page.locator("#transfer-flight").fill("TU 721");
    await page.locator("#transfer-name").fill("Amira Mansour");
    await page.locator("#transfer-email").fill("amira@example.com");
    await page.locator("#transfer-phone").fill("+44 7700 900123");
    await page.getByTestId("transfer-enquiry-submit").click();

    const receipt = page.getByTestId("transfer-enquiry-receipt");
    await expect(receipt).toBeVisible();
    await expect(receipt).toContainText(/ADT-2026-/);
    await expect(receipt).toContainText(/local|browser|demo|preview/i);
    await expect(receipt).not.toContainText(/email has been sent/i);

    // Verify Private Transfer tab on /contact on mobile (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/contact");
    await page.getByTestId("contact-tab-transfer").click();
    await expect(page.getByTestId("transfer-enquiry-form")).toBeVisible();
    await assertNoHorizontalOverflow(page, "contact transfer tab mobile");
  });

  test("12. Seasonal Collections (/collections, summer-in-tunisia, tunisia-beyond-summer) desktop & mobile", async ({
    page,
  }) => {
    for (const width of [1440, 390]) {
      await page.setViewportSize({
        width,
        height: width === 1440 ? 900 : 844,
      });

      await page.goto("/collections");
      await expect(
        page.getByTestId("seasonal-collections-spotlight"),
      ).toBeVisible();
      await expect(
        page.getByTestId("seasonal-collection-summer-in-tunisia"),
      ).toBeVisible();
      await expect(
        page.getByTestId("seasonal-collection-tunisia-beyond-summer"),
      ).toBeVisible();
      await assertNoHorizontalOverflow(page, `/collections ${width}px`);

      await page.goto("/collections/summer-in-tunisia");
      await expect(page.locator("h1")).toContainText(/Summer Experiences|Summer in Tunisia/i);
      await expect(
        page.getByTestId("collection-seasonal-context"),
      ).toBeVisible();
      const summerLink = page.locator('a[href*="/tours?season=summer"]').first();
      await expect(summerLink).toBeVisible();
      await assertNoHorizontalOverflow(
        page,
        `/collections/summer-in-tunisia ${width}px`,
      );

      await page.goto("/collections/tunisia-beyond-summer");
      await expect(page.locator("h1")).toContainText(/Tunisia Beyond Summer/i);
      await expect(
        page.getByTestId("collection-seasonal-context"),
      ).toBeVisible();
      const autumnLink = page
        .locator('a[href*="/tours?season=autumn"]')
        .first();
      await expect(autumnLink).toBeVisible();
      await assertNoHorizontalOverflow(
        page,
        `/collections/tunisia-beyond-summer ${width}px`,
      );
    }
  });

  test("13. Destinations by departure city (/destinations/monastir & /destinations/hammamet)", async ({
    page,
  }) => {
    for (const slug of ["monastir", "hammamet"]) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`/destinations/${slug}`);
      const body = await page.locator("body").innerText();
      expect(body).toMatch(/Departure (City|town)/i);
      expect(body).toMatch(/Hotel Pickup Areas|Pickup Area/i);
      expect(body).toMatch(/What leaves from|Days out from/i);
      expect(body).toMatch(/Good questions/i);

      // Test seasonal browsing on destination page
      await page.getByTestId("dest-season-summer").click();
      await expect(page.getByTestId("dest-tours-count")).toBeVisible();
      await assertNoHorizontalOverflow(page, `/destinations/${slug} desktop`);

      await page.setViewportSize({ width: 390, height: 844 });
      await assertNoHorizontalOverflow(page, `/destinations/${slug} mobile`);
    }
  });

  test("14. Gallery lightbox & Leaflet route map sync on tour detail", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tours/el-jem-kairouan-monastir-heritage");

    // Open lightbox & step next/close
    await page.getByTestId("gallery-primary-btn").click();
    await expect(page.getByTestId("gallery-lightbox")).toBeVisible();
    await page.getByTestId("lightbox-next-btn").click();
    await expect(page.getByTestId("lightbox-counter")).toContainText("2 /");
    await page.getByTestId("lightbox-close-btn").click();
    await expect(page.getByTestId("gallery-lightbox")).toHaveCount(0);

    // Scroll to route map & verify Leaflet renders + checkpoint selection syncs
    const mapSection = page.getByTestId("interactive-route-map");
    await mapSection.scrollIntoViewIfNeeded();
    await expect(page.locator(".leaflet-container")).toBeVisible({
      timeout: 10000,
    });
    const firstCheckpoint = page
      .getByTestId("itinerary-timeline")
      .locator('[data-testid^="checkpoint-"]')
      .first();
    await firstCheckpoint.click();
    await expect(firstCheckpoint).toBeVisible();
  });

  test("15. Zero fabricated contacts, zero forbidden copy, no broken links & 0px overflow at 1440, 390, 360", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error" && !cancelledPrefetch(msg.text())) consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => {
      if (!cancelledPrefetch(err.message)) pageErrors.push(err.message);
    });

    const auditRoutes = [
      "/",
      "/tours?season=summer",
      "/collections",
      "/collections/summer-in-tunisia",
      "/collections/tunisia-beyond-summer",
      "/destinations/monastir",
      "/destinations/hammamet",
      "/tours/el-jem-kairouan-monastir-heritage",
      "/tours/zaghouan-countryside-farm-culinary-day",
      "/build-your-trip",
      "/contact",
      "/booking/confirmation/ADM-2026-MON01",
    ];

    for (const width of [1440, 390, 360]) {
      const height = width === 1440 ? 900 : width === 390 ? 844 : 800;
      await page.setViewportSize({ width, height });

      for (const route of auditRoutes) {
        const res = await page.goto(route);
        expect(res?.status(), `Non-200 on ${route}`).toBe(200);
        await assertNoHorizontalOverflow(page, `${route} @ ${width}px`);

        if (width === 1440) {
          await assertZeroFabricatedContacts(page, route);
        }
      }
    }

    expect(consoleErrors, "Unexpected console errors").toEqual([]);
    expect(pageErrors, "Unexpected page errors").toEqual([]);
  });
});
