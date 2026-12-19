import { expect, test, type Page } from "@playwright/test";

/**
 * WebKit reports a Next.js page prefetch it cancelled, because the test moved
 * to another page, as "...?_rsc=... due to access control checks". Nothing
 * failed in the app; every other error still counts.
 */
const cancelledPrefetch = (message: string) =>
  /[?&]_rsc=\S* due to access control checks/.test(message);

const SCREEN_WIDTHS = [360, 390, 768, 1024, 1440, 1920] as const;

const KEY_PAGES = [
  "/",
  "/tours",
  "/tours/two-day-sahara-express",
  "/destinations/monastir",
  "/collections/into-the-sahara",
  "/build-your-trip",
  "/sahara",
  "/experiences",
  "/booking/manage",
  "/about",
] as const;

async function assertAllImagesLoaded(page: Page) {
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img")).filter((img) => {
      const style = window.getComputedStyle(img);
      if (style.display === "none" || style.visibility === "hidden") return false;
      const r = img.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
    for (const img of imgs) {
      img.scrollIntoView({ behavior: "instant", block: "center" });
      await new Promise((r) => setTimeout(r, 40));
    }
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) return Promise.resolve();
        return new Promise<void>((resolve) => {
          const timer = setTimeout(resolve, 6000);
          img.addEventListener(
            "load",
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true },
          );
          img.addEventListener(
            "error",
            () => {
              clearTimeout(timer);
              resolve();
            },
            { once: true },
          );
        });
      }),
    );
  });

  const brokenImages = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("img"))
      .filter((img) => !img.classList.contains("leaflet-tile"))
      .filter((img) => {
        const style = window.getComputedStyle(img);
        if (style.display === "none" || style.visibility === "hidden") return false;
        const r = img.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      })
      .filter((img) => !img.complete || img.naturalWidth === 0)
      .map((img) => ({
        src: img.getAttribute("src"),
        alt: img.getAttribute("alt"),
        complete: img.complete,
        naturalWidth: img.naturalWidth,
      }));
  });

  expect(brokenImages).toEqual([]);
}

async function waitForPageSettled(page: Page) {
  await page.waitForLoadState("load").catch(() => undefined);
  await page.waitForTimeout(100);
}

/**
 * adaymore checkout: Step 1 Review -> Step 2 Contact (optional companions)
 * -> Step 4 Pickup -> Step 5 Summary & Terms -> /checkout/payment (Step 6).
 */
async function completeCheckoutSteps1to5(page: Page) {
  await expect(page.getByTestId("checkout-step-1")).toBeVisible();
  await page.getByTestId("checkout-continue-step2").click();

  await expect(page.getByTestId("checkout-step-2")).toBeVisible();
  await page.getByTestId("autofill-demo-guest").click();
  await expect(page.getByTestId("input-first-name")).not.toHaveValue("");
  // Companion names are optional and sit on the contact step.
  await page.getByTestId("checkout-continue-step3").click();

  await expect(page.getByTestId("checkout-step-4")).toBeVisible();
  await expect(page.getByTestId("input-pickup-hotel")).not.toHaveValue("");
  await page.getByTestId("checkout-continue-step5").click();

  await expect(page.getByTestId("checkout-step-5")).toBeVisible();
  await page.getByTestId("terms-consent-checkbox").check();
  await page.getByTestId("checkout-proceed-payment").click();
}

test.describe("adaymore Platform — Complete 30-Scenario E2E Suite", () => {
  test("01-04: Search from Monastir, switch hub to Mahdia, filter full-day & Sahara", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // 1. Search excursions from Monastir on homepage
    await expect(page.getByTestId("hero-search-form")).toBeVisible();
    await page.getByTestId("hero-city-select").selectOption("monastir");
    await page.getByTestId("hero-search-submit").click();

    await page.waitForURL(/\/tours\?.*city=monastir/);
    await expect(page.getByTestId("catalogue-results-count")).toBeVisible();
    const monastirCountText = await page
      .getByTestId("catalogue-results-count")
      .textContent();
    expect(monastirCountText).toMatch(/\d+/);

    // 2. Change departure city to Mahdia
    await page.getByTestId("filter-city").selectOption("mahdia");
    await page.waitForTimeout(200);
    await expect(page.getByTestId("filter-city")).toHaveValue("mahdia");
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "From Mahdia",
    );

    // 3. Filter full-day excursions
    await page.getByTestId("filter-duration").selectOption("full-day");
    await expect(page.getByTestId("filter-duration")).toHaveValue("full-day");
    const fullDayCards = await page
      .getByTestId("catalogue-results-grid")
      .locator("article")
      .count();
    expect(fullDayCards).toBeGreaterThan(0);

    // 4. Filter Sahara experiences (reset duration to all, select sahara-desert)
    await page.getByTestId("filter-duration").selectOption("all");
    await page.getByTestId("filter-category").selectOption("sahara-desert");
    await expect(page.getByTestId("catalogue-results-grid")).toContainText(
      "Sahara",
    );
    const saharaCards = await page
      .getByTestId("catalogue-results-grid")
      .locator("article")
      .count();
    expect(saharaCards).toBeGreaterThanOrEqual(2);
  });

  test("05-10: Tour detail gallery lightbox, keyboard nav, & bidirectional map-itinerary sync", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 5. Open an excursion detail page
    await page.goto("/tours/two-day-sahara-express");
    await expect(
      page.getByRole("heading", { level: 1 }),
    ).toContainText("Sahara");

    // 6. Open the full-screen image gallery
    await page.getByTestId("gallery-primary-btn").click();
    const lightbox = page.getByTestId("gallery-lightbox");
    await expect(lightbox).toBeVisible();
    await expect(page.getByTestId("lightbox-counter")).toContainText("1 /");

    // 7. Navigate gallery images (buttons + keyboard ArrowRight/Escape)
    await page.getByTestId("lightbox-next-btn").click();
    await expect(page.getByTestId("lightbox-counter")).toContainText("2 /");
    await page.getByTestId("lightbox-prev-btn").click();
    await expect(page.getByTestId("lightbox-counter")).toContainText("1 /");

    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("lightbox-counter")).toContainText("2 /");
    await page.keyboard.press("Escape");
    await expect(lightbox).toBeHidden();

    // 8. Expand itinerary checkpoints (cp-2se-2 starts expanded; expand cp-2se-3)
    const cp3Toggle = page.getByTestId("checkpoint-notes-toggle-cp-2se-3");
    await cp3Toggle.scrollIntoViewIfNeeded();
    await cp3Toggle.click();
    await expect(page.getByTestId("checkpoint-notes-cp-2se-3")).toBeVisible();

    // 9. Select a checkpoint and update the map
    await page.getByTestId("focus-map-cp-2se-2").click();
    const activeBanner = page.getByTestId("map-active-checkpoint-banner");
    await expect(activeBanner).toBeVisible();
    await expect(activeBanner).toContainText("Matmata");

    // 10. Select a map marker and update/expand the itinerary checkpoint (Day 2 marker)
    const day2Marker = page.getByTestId("map-marker-cp-2se-5");
    await expect(day2Marker).toBeVisible({ timeout: 10_000 });
    await day2Marker.dispatchEvent("click");
    await expect(activeBanner).toContainText(/Chott|Chebika|Tozeur|Oasis/i);
    await expect(page.getByTestId("checkpoint-notes-cp-2se-5")).toBeVisible();
  });

  test("11-15: Dynamic city pricing, pickup updates, per-person vs per-group pricing, and extras", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tours/two-day-sahara-express");

    // 11. Switch departure city on detail page and verify dynamic pricing & pickup update
    const citySelect = page.getByTestId("booking-city-select");
    await citySelect.selectOption("monastir");
    await expect(page.getByTestId("price-base-subtotal")).toContainText("€240");
    const pickupTextMonastir = await page
      .getByTestId("booking-pickup-select")
      .textContent();
    expect(pickupTextMonastir).toContain("Monastir");
    await expect(page.getByTestId("pickup-meeting-section")).toContainText(
      "Monastir",
    );

    await citySelect.selectOption("mahdia");
    await expect(page.getByTestId("price-base-subtotal")).toContainText("€240");
    const pickupTextMahdia = await page
      .getByTestId("booking-pickup-select")
      .textContent();
    expect(pickupTextMahdia).toContain("Mahdia");
    await expect(page.getByTestId("pickup-meeting-section")).toContainText(
      "Mahdia",
    );

    // Switch back to Monastir for per-person checks
    await citySelect.selectOption("monastir");

    // 12 & 13. Change traveller count and verify per-person pricing calculation
    // Monastir shared group: €120 per adult (hotel night). Child rates are not set, so a child
    // is not priced: the total stays the adults' and a line says so.
    await expect(page.getByTestId("adults-count")).toHaveText("2");
    await expect(page.getByTestId("booking-total-price")).toContainText("€240");

    await page.getByTestId("adults-increment").click();
    await expect(page.getByTestId("adults-count")).toHaveText("3");
    await expect(page.getByTestId("booking-total-price")).toContainText("€360");

    await page.getByTestId("adults-decrement").click();
    await expect(page.getByTestId("adults-count")).toHaveText("2");

    await page.getByTestId("children-increment").click();
    await expect(page.getByTestId("children-count")).toHaveText("1");
    await expect(page.getByTestId("booking-total-price")).toContainText("€240");
    await expect(page.getByTestId("price-child-pending")).toContainText(/rate with your quote/);

    await page.getByTestId("children-decrement").click();
    await expect(page.getByTestId("children-count")).toHaveText("0");
    await expect(page.getByTestId("booking-total-price")).toContainText("€240");

    // 15. Select optional extras and verify total updates
    // camel-sunset-douz: €18 per-person => +€36 for 2 adults
    // single-tent-supplement: €25 per-booking => +€25 flat
    await page.getByTestId("extra-checkbox-camel-sunset-douz").check();
    await expect(page.getByTestId("price-extras-subtotal")).toContainText("€36");
    await expect(page.getByTestId("booking-total-price")).toContainText("€276");

    await page.getByTestId("extra-checkbox-single-tent-supplement").check();
    await expect(page.getByTestId("price-extras-subtotal")).toContainText("€61");
    await expect(page.getByTestId("booking-total-price")).toContainText("€301");

    // 14. Verify the on-request private desert camp stays "Price on request" as adult count changes
    await page.goto("/tours/two-day-private-desert-camp-starlight");
    await page.getByTestId("booking-city-select").selectOption("monastir");
    await expect(page.getByTestId("booking-total-price")).toContainText(/Price on request/i);

    await page.getByTestId("adults-increment").click();
    await expect(page.getByTestId("adults-count")).toHaveText("3");
    await expect(page.getByTestId("booking-total-price")).toContainText(/Price on request/i);

    await page.getByTestId("adults-increment").click();
    await expect(page.getByTestId("adults-count")).toHaveText("4");
    await expect(page.getByTestId("booking-total-price")).toContainText(/Price on request/i);
  });

  test("16: Validate unavailable/blackout and winter out-of-season dates on Kuriat Islands", async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date("2026-06-01T12:00:00Z"));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tours/kuriat-islands-sea-escape?adults=3");
    await expect(page.getByTestId("adults-count")).toHaveText("3");

    const dateInput = page.getByTestId("booking-date-input");
    const submitBtn = page.getByTestId("booking-submit-btn");

    // Blackout date: 2026-07-14
    await dateInput.fill("2026-07-14");
    await expect(page.getByTestId("booking-availability-error")).toBeVisible();
    await expect(submitBtn).toBeDisabled();

    // Winter out-of-season date: 2026-12-20
    await dateInput.fill("2026-12-20");
    await expect(page.getByTestId("booking-availability-error")).toBeVisible();
    await expect(submitBtn).toBeDisabled();
  });

  test("17: Save and remove an excursion with persistence across page reload", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tours/two-day-sahara-express");

    const saveBtn = page
      .getByTestId("desktop-booking-module")
      .getByRole("button", { name: /save.*to wishlist/i });
    await saveBtn.click();

    await expect(
      page
        .getByTestId("desktop-booking-module")
        .getByRole("button", { name: /remove.*from saved list/i }),
    ).toBeVisible();

    // Reload and verify persistence
    await page.reload();
    await expect(
      page
        .getByTestId("desktop-booking-module")
        .getByRole("button", { name: /remove.*from saved list/i }),
    ).toBeVisible();

    // Verify in /saved and remove
    await page.goto("/saved");
    await expect(page.locator("main")).toContainText("Sahara");
    await page
      .getByRole("button", { name: /remove.*from saved list/i })
      .first()
      .click();

    // Reload /saved and verify stays removed
    await page.reload();
    await expect(page.locator("main")).not.toContainText(
      "Two-Day Sahara Express",
    );
  });

  test("18-20: Open curated collection, build custom trip, detect conflicts, and submit quote", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 18. Open curated collection
    await page.goto("/collections/into-the-sahara");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Into the Sahara",
    );
    await expect(page.getByTestId("collection-kind-callout")).toBeVisible();
    await expect(page.getByTestId("send-collection-to-builder")).toBeVisible();
    await page.getByTestId("send-collection-to-builder").click();
    await page.waitForURL(/\/build-your-trip/);

    // 20. A day already taken cannot be chosen for another trip, so no clash is made.
    const daySelects = page.locator('[data-testid^="tb-item-move-day-"]');
    await expect(daySelects.nth(1)).toBeVisible();
    const firstDate = await daySelects.nth(0).inputValue();
    if (firstDate) {
      await expect(daySelects.nth(1).locator(`option[value="${firstDate}"]`)).toBeDisabled();
    }
    await expect(page.locator('[data-testid^="tb-item-conflict-"]')).toHaveCount(0);

    // 19. Build clean custom trip and submit quote request
    await page.goto("/build-your-trip");
    await page.getByTestId("tb-departure-city").selectOption("monastir");
    await page.getByTestId("tb-add-el-jem-kairouan-monastir-heritage").click();
    await expect(
      page.getByTestId("tb-item-el-jem-kairouan-monastir-heritage"),
    ).toBeVisible();
    await expect(page.getByTestId("tb-price-estimate")).toBeVisible();

    await page.getByTestId("tb-estimate-request").click();
    await page.locator("#tb-first-name").fill("Amira");
    await page.locator("#tb-last-name").fill("Ben Salem");
    await page.locator("#tb-email").fill("amira.bensalem@example.com");
    await page.locator("#tb-phone").fill("+216 55 123 456");
    await page.getByTestId("tb-submit-quote").click();

    await expect(page.getByTestId("tb-quote-confirmation")).toBeVisible();
    await expect(page.getByTestId("tb-quote-confirmation")).toContainText(
      /ADQ-2026-/i,
    );
  });

  test("21-26: Checkout Steps 1-5, declined payment + retry -> success, confirmation voucher, download, and Manage Booking", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Start from tour detail to populate CheckoutDraft
    await page.goto("/tours/two-day-sahara-express");
    await page.getByTestId("booking-submit-btn").click();
    await page.waitForURL(/\/checkout$/);

    // 21. Complete 7-step checkout Steps 1-5
    await completeCheckoutSteps1to5(page);
    await page.waitForURL(/\/checkout\/payment$/);

    // 23. Simulate declined payment and retry -> success
    await expect(page.getByTestId("demo-payment-notice")).toBeVisible();
    await page.getByTestId("simulate-payment-decline").click();
    await expect(page.getByTestId("payment-declined-banner")).toBeVisible();
    await page.getByTestId("retry-payment-btn").click();
    await expect(page.getByTestId("simulate-payment-success")).toBeEnabled();

    // 22. Simulate successful payment -> /booking/confirmation/[ref]
    await page.getByTestId("simulate-payment-success").click();
    await page.waitForURL(/\/booking\/confirmation\/ADM-/);

    // 24. Verify booking confirmation details
    await expect(page.getByTestId("booking-confirmation-banner")).toBeVisible();
    await expect(page.getByTestId("voucher-demo-watermark")).toBeVisible();
    const createdRef = (
      await page.getByTestId("booking-reference-code").textContent()
    )?.trim();
    expect(createdRef).toMatch(/^ADM-2026-/);
    await expect(page.locator("article")).toContainText("Sahara");

    // 25. Trigger voucher download & print view
    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("download-voucher-btn").click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain(createdRef!);

    await page.evaluate(() => {
      (window as Window & { __printCalled?: boolean }).__printCalled = false;
      window.print = () => {
        (window as Window & { __printCalled?: boolean }).__printCalled = true;
      };
    });
    await page.getByTestId("print-voucher-btn").click();
    const printCalled = await page.evaluate(
      () => (window as Window & { __printCalled?: boolean }).__printCalled,
    );
    expect(printCalled).toBe(true);

    // 26. Retrieve existing demo booking (ADM-2026-MON01) and newly created booking on /booking/manage
    await page.goto("/booking/manage");
    await page.getByTestId("lookup-reference-input").fill("ADM-2026-MON01");
    await page.getByTestId("lookup-submit-btn").click();
    await expect(page.getByTestId("manage-booking-detail")).toContainText(
      "ADM-2026-MON01",
    );

    // Legacy TNY-2026-* links must transparently resolve to ADM-2026-*
    await page.getByTestId("lookup-reference-input").fill("TNY-2026-MON01");
    await page.getByTestId("lookup-submit-btn").click();
    await expect(page.getByTestId("manage-booking-detail")).toContainText(
      "ADM-2026-MON01",
    );

    await page.getByTestId("lookup-reference-input").fill(createdRef!);
    await page.getByTestId("lookup-submit-btn").click();
    await expect(page.getByTestId("manage-booking-detail")).toContainText(
      createdRef!,
    );
  });

  test("27: Complete mobile booking journey (390x844 via sticky bottom bar + mobile sheet -> /checkout)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tours/two-day-sahara-express");

    await expect(page.getByTestId("mobile-booking-bar")).toBeVisible();
    await page.getByTestId("mobile-booking-open-btn").click();

    await expect(page.getByTestId("mobile-booking-sheet")).toBeVisible();
    await page.getByTestId("booking-submit-btn").click();

    await page.waitForURL(/\/checkout$/);
    await expect(page.getByTestId("checkout-step-1")).toBeVisible();
  });

  test("28: Every header & footer navigation link returns HTTP 200 (zero 404s)", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const desktopHrefs = await page.evaluate(() => {
      const links = Array.from(
        document.querySelectorAll("header a[href], footer a[href]"),
      );
      return Array.from(
        new Set(
          links
            .map((a) => a.getAttribute("href"))
            .filter((href): href is string => Boolean(href && href.startsWith("/"))),
        ),
      );
    });

    // Also inspect mobile drawer links
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const drawerHrefs = await page.evaluate(() => {
      const links = Array.from(
        document.querySelectorAll("#mobile-nav-drawer a[href]"),
      );
      return Array.from(
        new Set(
          links
            .map((a) => a.getAttribute("href"))
            .filter((href): href is string => Boolean(href && href.startsWith("/"))),
        ),
      );
    });

    const allHrefs = Array.from(new Set([...desktopHrefs, ...drawerHrefs]));
    expect(allHrefs.length).toBeGreaterThan(10);

    for (const href of allHrefs) {
      const response = await request.get(href);
      expect(
        response.status(),
        `Expected ${href} to return 200`,
      ).toBe(200);
    }
  });

  test("29-30: All images load (naturalWidth > 0), zero console/page errors, and zero horizontal overflow across 6 widths", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error" && !cancelledPrefetch(msg.text())) {
        consoleErrors.push(`[${page.url()}] ${msg.text()}`);
      }
    });
    page.on("pageerror", (err) => {
      if (!cancelledPrefetch(err.message)) pageErrors.push(`[${page.url()}] ${err.message}`);
    });

    // 29. Check images load cleanly on every key page at desktop
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of KEY_PAGES) {
      await page.goto(route);
      await waitForPageSettled(page);
      await assertAllImagesLoaded(page);
    }

    // 30. Check zero horizontal overflow across 360, 390, 768, 1024, 1440, 1920
    const responsiveRoutes = [
      "/",
      "/tours",
      "/tours/two-day-sahara-express",
      "/destinations/monastir",
      "/collections/into-the-sahara",
      "/build-your-trip",
      "/booking/manage",
    ];

    for (const width of SCREEN_WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of responsiveRoutes) {
        await page.goto(route);
        await waitForPageSettled(page);
        const metrics = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          metrics.scrollWidth,
          `Overflow detected at ${width}px on ${route}: scrollWidth=${metrics.scrollWidth}, innerWidth=${metrics.innerWidth}`,
        ).toBeLessThanOrEqual(metrics.innerWidth + 1);
      }
    }

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
