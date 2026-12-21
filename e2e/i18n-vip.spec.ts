import { expect, test, type Page } from "@playwright/test";

/**
 * WebKit reports a Next.js page prefetch it cancelled, because the test moved
 * to another page, as "...?_rsc=... due to access control checks". Nothing
 * failed in the app; every other error still counts.
 */
const cancelledPrefetch = (message: string) =>
  /[?&]_rsc=\S* due to access control checks/.test(message);

const SUMMER_DATE = "2027-07-15"; // Thursday — operating for Mon/Tue/Thu/Sat, Tue/Thu/Sat, daily

const RESPONSIVE_WIDTHS = [
  { width: 320, height: 568 },
  { width: 360, height: 800 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
] as const;

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    scrollWidth,
    `Horizontal overflow on ${contextLabel}: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`,
  ).toBeLessThanOrEqual(innerWidth + 1);
}

async function assertCleanTranslatedPage(page: Page, route: string) {
  const bodyText = await page.locator("body").innerText();
  expect(bodyText, `Raw translation key on ${route}`).not.toMatch(
    /\b(?:nav|tourDetail|catalogue|checkout|booking|tripBuilder)\.[a-zA-Z0-9_]+\b/,
  );
  expect(bodyText, `Undefined or object string on ${route}`).not.toMatch(
    /\bundefined\b|\[object Object\]/,
  );
  expect(bodyText, `Customer-facing 'Private Tour' string on ${route}`).not.toMatch(
    /\bPrivate Tour\b|\bPrivate Option\b|\bPrivate Booking\b|\bPrywatna wycieczka\b|\bOpcja prywatna\b/i,
  );
  expect(bodyText, `Legacy 'Tunaya' brand on ${route}`).not.toMatch(/tunaya/i);
}

async function completeCheckoutSteps1to5(page: Page) {
  await expect(page.getByTestId("checkout-step-2")).toBeVisible();
  await page.getByTestId("autofill-demo-guest").click();
  await expect(page.getByTestId("checkout-pickup-section")).toBeVisible();
  await page.getByTestId("checkout-continue-step5").click();
  await expect(page.getByTestId("checkout-step-5")).toBeVisible();
  await page.getByTestId("terms-consent-checkbox").check();
  await page.getByTestId("checkout-proceed-payment").click();
}

test.describe("adaymore Full EN/PL Localization, Short Excursions & VIP Experiences", () => {
  test("01-02: EN and PL homepages load with exact positioning, Short Experiences, and Polish diacritics", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. English homepage (/en)
    await page.goto("/en");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    // The headline follows the season (docs/SEASONAL-PRODUCT-STRATEGY.md).
    await expect(page.locator("h1")).toContainText(/Make more of every day\.|coast to desert\.|Ruins, oases and the sea\./);
    const shortSectionEn = page.getByTestId("short-experiences-section");
    await expect(shortSectionEn).toBeVisible();
    await expect(shortSectionEn).toContainText(
      "A little adventure. Plenty of time to relax.",
    );
    await assertCleanTranslatedPage(page, "/en");

    // 2. Polish homepage (/pl)
    await page.goto("/pl");
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.locator("h1")).toContainText(
      /Wykorzystaj każdy dzień w pełni\.|od wybrzeża po pustynię\.|Ruiny, oazy i morze\./,
    );
    const shortSectionPl = page.getByTestId("short-experiences-section");
    await expect(shortSectionPl).toBeVisible();
    await expect(shortSectionPl).toContainText(
      "Odrobina przygody. Mnóstwo czasu na relaks.",
    );
    const plBody = await page.locator("body").innerText();
    for (const char of ["ą", "ć", "ę", "ł", "ń", "ó", "ś", "ż"]) {
      expect(plBody.toLowerCase()).toContain(char);
    }
    await assertCleanTranslatedPage(page, "/pl");
  });

  test("03-04: Language switching (EN <-> PL) preserves route & query params and persists across reload & root /", async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    const routesToTest = [
      "/en",
      "/en/tours?city=monastir&season=summer",
      "/en/tours/two-day-sahara-express",
      "/en/vip",
      "/en/collections/summer-in-tunisia",
      "/en/destinations/monastir",
    ];

    for (const enUrl of routesToTest) {
      await page.goto(enUrl);
      await page.getByTestId("lang-switcher-desktop-button").click();
      await page
        .getByTestId("lang-switcher-desktop")
        .getByRole("menuitemradio", { name: "Polski" })
        .click();

      const expectedPlUrl = enUrl.replace(/^\/en/, "/pl");
      await page.waitForURL((url) => `${url.pathname}${url.search}` === expectedPlUrl);
      await expect(page.locator("html")).toHaveAttribute("lang", "pl");

      // Switch back to EN and verify exact route & query preservation
      await page.getByTestId("lang-switcher-desktop-button").click();
      await page
        .getByTestId("lang-switcher-desktop")
        .getByRole("menuitemradio", { name: "English" })
        .click();
      await page.waitForURL((url) => `${url.pathname}${url.search}` === enUrl);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
    }

    // 4. Persistence across page.reload() and unprefixed "/" via adaymore_locale cookie
    await page.goto("/en/tours?city=monastir");
    await page.getByTestId("lang-switcher-desktop-button").click();
    await page
      .getByTestId("lang-switcher-desktop")
      .getByRole("menuitemradio", { name: "Polski" })
      .click();
    await page.waitForURL(/\/pl\/tours\?city=monastir/);

    const cookies = await context.cookies();
    const localeCookie = cookies.find((c) => c.name === "adaymore_locale");
    expect(localeCookie?.value).toBe("pl");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    expect(page.url()).toContain("/pl/tours?city=monastir");

    await page.goto("/");
    await page.waitForURL(/\/pl$/);
    await expect(page.locator("h1")).toContainText(
      /Wykorzystaj każdy dzień w pełni\.|od wybrzeża po pustynię\.|Ruiny, oazy i morze\./,
    );
  });

  test("05-06: Polish excursion details 100% translated (Sahara Express & Kuriat Islands), zero raw keys or mixed English headings", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // Sahara Express in PL
    await page.goto("/pl/tours/two-day-sahara-express");
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByTestId("day-at-a-glance")).toBeVisible();
    await expect(page.getByTestId("day-at-a-glance")).toContainText(
      "Plan wycieczki w skrócie",
    );
    await expect(page.getByTestId("itinerary-timeline")).toBeVisible();
    await expect(page.getByTestId("quick-facts")).toContainText(
      "Szczegóły wycieczki",
    );

    const saharaText = await page.locator("main").innerText();
    expect(saharaText).toContain("W cenie");
    expect(saharaText).toContain("Cena nie obejmuje");
    expect(saharaText).toContain("Odbiór z hotelu");
    expect(saharaText).not.toMatch(
      /\b(Your day at a glance|Tour details|What is included|Not included|Pickup & meeting|Frequently Asked Questions|Select departure city)\b/,
    );
    await assertCleanTranslatedPage(page, "/pl/tours/two-day-sahara-express");

    // Kuriat Islands in PL
    await page.goto("/pl/tours/kuriat-islands-sea-escape");
    await expect(page.getByTestId("day-at-a-glance")).toContainText(
      "Plan wycieczki w skrócie",
    );
    const kuriatText = await page.locator("main").innerText();
    expect(kuriatText).toContain("Kuriat");
    expect(kuriatText).toContain("W cenie");
    expect(kuriatText).not.toMatch(
      /\b(Your day at a glance|Tour details|What is included|Not included)\b/,
    );
    await assertCleanTranslatedPage(page, "/pl/tours/kuriat-islands-sea-escape");

    // Also verify EN "Your day at a glance"
    await page.goto("/en/tours/two-day-sahara-express");
    await expect(page.getByTestId("day-at-a-glance")).toContainText(
      "Your day at a glance",
    );
  });

  test("07-09: Duration filters, 6 mainland cities plus the Djerba island hub (no Zarzis), and seasonal filtering work in EN and PL", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const locale of ["en", "pl"]) {
      await page.goto(`/${locale}/tours?city=monastir`);
      const options = page.getByTestId("public-duration-categories").getByRole("button");
      await expect(options).toHaveCount(3);
      for (const duration of ["half-day", "full-day", "two-day"]) {
        const button = page.getByTestId(`catalogue-duration-${duration}`);
        await button.click();
        await expect(button).toHaveAttribute("aria-pressed", "true");
        await expect(page).toHaveURL(new RegExp(`duration=${duration}`));
        const cards = page.getByTestId("catalogue-results-grid").locator("article");
        await expect(cards.first()).toBeVisible();
        if (duration === "half-day") {
          await expect(cards.filter({
            has: page.locator('h3 a[href*="monastir-ribat-medina-half-day"]'),
          }).getByTestId("tour-card-duration")).toHaveText(locale === "pl" ? "3 godz. 30 min" : "3h 30m");
        }
      }
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/pl/tours");

    // 8. 6 mainland cities plus the Djerba island hub (Monastir default, never Zarzis)
    const cityOptions = await page
      .getByTestId("filter-city")
      .filter({ visible: true })
      .locator("option")
      .allTextContents();
    expect(cityOptions.join(" ")).toMatch(/Monastir|Monastyr/);
    expect(cityOptions.join(" ")).toMatch(/Dżerba/);
    expect(cityOptions.join(" ")).not.toMatch(/Zarzis/i);
    // 6 mainland hubs + Djerba + "All cities" = 8 options
    expect(cityOptions.length).toBe(8);

    // 9. Seasonal filtering in EN and PL
    await page.goto("/en/tours");
    await expect(
      page.getByTestId("season-filter-summer").first(),
    ).toContainText("Summer");
    await expect(
      page.getByTestId("season-filter-off-season").first(),
    ).toContainText("Outside summer");
    await expect(
      page.getByTestId("season-filter-year-round").first(),
    ).toContainText("All year");
    await page.getByTestId("season-filter-summer").first().click();
    await page.waitForURL(/\/en\/tours\?.*season=summer/);
    await expect(
      page.getByTestId("catalogue-results-grid").first(),
    ).toContainText("Kuriat");

    await page.goto("/pl/tours");
    await expect(
      page.getByTestId("season-filter-summer").first(),
    ).toContainText("Lato");
    await expect(
      page.getByTestId("season-filter-off-season").first(),
    ).toContainText("Poza latem");
    await expect(
      page.getByTestId("season-filter-year-round").first(),
    ).toContainText("Cały rok");
    await page.getByTestId("season-filter-summer").first().click();
    await page.waitForURL(/\/pl\/tours\?.*season=summer/);
    await expect(
      page.getByTestId("catalogue-results-grid").first(),
    ).toContainText("Kuriat");
  });

  test("10-11: VIP navigation, legacy redirects, VIP Collection & Hotel Holiday Collection work in EN & PL", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 10. VIP pages EN & PL
    await page.goto("/en/vip");
    await expect(page.locator("h1")).toContainText("Your journey. Your way.");
    await assertCleanTranslatedPage(page, "/en/vip");

    await page.goto("/pl/vip");
    await expect(page.locator("h1")).toContainText(
      "Twoja podróż. Na Twoich zasadach.",
    );
    await assertCleanTranslatedPage(page, "/pl/vip");

    // Legacy redirects
    await page.goto("/private-tours");
    await page.waitForURL(/\/(?:en|pl)\/vip$/);

    await page.goto("/collections/private-experiences");
    await page.waitForURL(/\/(?:en|pl)\/collections\/the-vip-collection$/);

    // 11. VIP Collection & Hotel Holiday Collection
    for (const [url, expectedHeading] of [
      ["/en/collections/the-vip-collection", /The VIP Collection/i],
      ["/pl/collections/the-vip-collection", /Kolekcja VIP/i],
      [
        "/en/collections/perfect-for-your-hotel-holiday",
        /Perfect for Your Hotel Holiday/i,
      ],
      [
        "/pl/collections/perfect-for-your-hotel-holiday",
        /Idealne uzupełnienie wakacji/i,
      ],
    ] as const) {
      await page.goto(url);
      await expect(page.locator("h1")).toContainText(expectedHeading);
      await assertCleanTranslatedPage(page, url);
    }
  });

  test("12-16: Standard vs VIP selection, VIP Price on request quote, maps, and accurate EUR pricing in PL & EN", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 12 & 14 & 16. Standard vs VIP selection on El Jem (PL)
    await page.goto("/pl/tours/el-jem-kairouan-monastir-heritage");
    const mod = page.getByTestId("desktop-booking-module");
    await mod.getByTestId("booking-date-input").fill(SUMMER_DATE);

    // Default Standard Experience (Wycieczka standardowa): €49 x 2 = €98
    const standardBtn = mod.locator('[data-tour-type="group"]').first();
    const vipBtn = mod.locator('[data-tour-type="private"]').first();
    await expect(standardBtn).toContainText("Wycieczka standardowa");
    await expect(vipBtn).toContainText("Wycieczka VIP");
    await expect(mod.getByTestId("booking-total-price")).toContainText("98 €");

    // Switch to VIP Experience: €75 per person, so 2 adults = €150 and 3 = €225
    await vipBtn.click();
    await expect(vipBtn).toHaveAttribute("aria-pressed", "true");
    await expect(mod.getByTestId("booking-total-price")).toContainText("150 €");
    await mod.getByTestId("adults-increment").click();
    await expect(mod.getByTestId("booking-total-price")).toContainText("225 €");

    // Switch back to Standard Experience: €49 x 3 = €147 (no EUR->PLN conversion!)
    await standardBtn.click();
    await expect(mod.getByTestId("booking-total-price")).toContainText("147 €");
    expect(await mod.innerText()).not.toMatch(/\bPLN\b|\bzł\b/i);

    // 15. Interactive map & checkpoints in PL and EN
    const focusMapBtn = page.locator('[data-testid^="focus-map-"]').nth(1);
    await focusMapBtn.scrollIntoViewIfNeeded();
    await focusMapBtn.click();
    await expect(page.getByTestId("map-active-checkpoint-banner")).toContainText(
      /El Jem|Amfiteatr|Kairouan|Kairuan|Monastir/i,
    );

    // 13. VIP Quote Request when VIP pricing is "Cena na zapytanie" / "Price on request" (never €0)
    await page.goto("/pl/tours/sahel-family-leisure-centre-session");
    const zagMod = page.getByTestId("desktop-booking-module");
    await expect(zagMod.getByTestId("booking-total-price")).toContainText(
      "Cena na zapytanie",
    );
    expect(await zagMod.innerText()).not.toMatch(/€\s*0\b|\b0\s*€/);

    await page.goto("/pl/tours/kuriat-islands-sea-escape");
    const kuriatMod = page.getByTestId("desktop-booking-module");
    await kuriatMod.getByTestId("booking-variant-vip-enquiry").click();
    await expect(kuriatMod.getByTestId("booking-total-price")).toContainText(
      "Cena na zapytanie",
    );
    expect(await kuriatMod.innerText()).not.toMatch(/€\s*0\b|\b0\s*€/);
    await kuriatMod.getByTestId("booking-submit-btn").click();
    const modal = page.getByTestId("vip-request-modal");
    await expect(modal).toBeVisible();
    await modal.locator('input[type="text"]').nth(0).fill("Anna");
    await modal.locator('input[type="text"]').nth(1).fill("Nowak");
    await modal.locator('input[type="email"]').fill("anna.nowak@example.test");
    await modal.locator('input[type="tel"]').fill("+48 600 123 456");
    await modal.locator('button[type="submit"]').click();
    await expect(page.getByTestId("vip-request-confirmation")).toBeVisible();
  });

  test("17: Complete EN checkout -> simulated payment -> localized confirmation & downloadable voucher (Standard & VIP)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto("/en/tours/el-jem-kairouan-monastir-heritage");
    const mod = page.getByTestId("desktop-booking-module");
    await mod.getByTestId("booking-date-input").fill(SUMMER_DATE);
    await mod.locator('[data-tour-type="private"]').first().click();
    await mod.getByTestId("booking-submit-btn").click();
    await page.waitForURL(/\/en\/checkout$/);

    await completeCheckoutSteps1to5(page);
    await page.waitForURL(/\/en\/checkout\/payment$/);

    await page.getByTestId("simulate-payment-success").click();
    await page.waitForURL(/\/en\/booking\/confirmation\/ADM-2026-/);

    await expect(page.getByTestId("booking-confirmation-banner")).toBeVisible();
    await expect(page.getByTestId("voucher-experience-tier")).toContainText(
      "VIP Experience",
    );

    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("download-voucher-btn").click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    let html = "";
    if (stream) {
      for await (const chunk of stream) {
        html += chunk.toString("utf-8");
      }
    }
    expect(html).toContain('<html lang="en">');
    expect(html).toContain("VIP Experience");
    expect(html).toContain("Make more of every day.");
    expect(html).not.toMatch(/tunaya/i);
  });

  test("18: Complete PL checkout (with Polish validation errors) -> simulated payment -> Polish confirmation & voucher", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto("/pl/tours/el-jem-kairouan-monastir-heritage");
    const mod = page.getByTestId("desktop-booking-module");
    await mod.getByTestId("booking-date-input").fill(SUMMER_DATE);
    await mod.getByTestId("booking-submit-btn").click();
    await page.waitForURL(/\/pl\/checkout$/);

    // The checkout opens on the details; the review is one tap back.
    await expect(page.getByTestId("checkout-step-2")).toBeVisible();
    await page.getByTestId("checkout-back-review").click();
    await expect(page.getByTestId("checkout-variant-group")).toContainText(
      /Opcja standardowa/i,
    );
    await expect(page.getByTestId("checkout-variant-private")).toContainText(
      /Opcja VIP/i,
    );

    await page.getByTestId("checkout-continue-step2").click();

    // Test Polish validation errors by submitting empty Step 2
    await page.getByTestId("checkout-continue-step5").click();
    const step2Text = await page.getByTestId("checkout-step-2").innerText();
    expect(step2Text).toMatch(/Podaj|Wpisz|Wymagane/i);

    // Autofill and complete checkout in PL (7-step flow)
    await page.getByTestId("autofill-demo-guest").click();
    await expect(page.getByTestId("checkout-companions")).toContainText("opcjonalnie");
    await expect(page.getByTestId("checkout-pickup-section")).toBeVisible();
    await page.getByTestId("checkout-continue-step5").click();
    await expect(page.getByTestId("checkout-step-5")).toContainText("Podsumowanie");
    await page.getByTestId("terms-consent-checkbox").check();
    await page.getByTestId("checkout-proceed-payment").click();
    await page.waitForURL(/\/pl\/checkout\/payment$/);

    await page.getByTestId("simulate-payment-success").click();
    await page.waitForURL(/\/pl\/booking\/confirmation\/ADM-2026-/);

    await expect(page.getByTestId("booking-confirmation-banner")).toBeVisible();
    await expect(page.getByTestId("voucher-experience-tier")).toContainText(
      "Wycieczka standardowa",
    );
    await assertCleanTranslatedPage(page, page.url());

    const downloadPromise = page.waitForEvent("download");
    await page.getByTestId("download-voucher-btn").click();
    const download = await downloadPromise;
    const stream = await download.createReadStream();
    let html = "";
    if (stream) {
      for await (const chunk of stream) {
        html += chunk.toString("utf-8");
      }
    }
    expect(html).toContain('<html lang="pl">');
    expect(html).toContain("Wycieczka standardowa");
    expect(html).toContain("Wykorzystaj każdy dzień w pełni.");
    expect(html).not.toMatch(/tunaya/i);
  });

  test("19-20: Mobile drawer, language switcher, Polish mobile booking sheet, and zero overflow across 9 widths", async ({
    page,
  }) => {
    test.setTimeout(120_000);

    // 19. Mobile nav drawer + language switcher + zero overflow across all 9 widths
    const plRoutes = [
      "/pl",
      "/pl/tours",
      "/pl/tours/two-day-sahara-express",
      "/pl/vip",
      "/pl/sahara",
      "/pl/checkout",
    ];

    for (const vp of RESPONSIVE_WIDTHS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of plRoutes) {
        await page.goto(route, { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(60);
        await assertNoHorizontalOverflow(page, `${vp.width}px ${route}`);
      }
    }

    // Check desktop header height at 1024px & 1440px in PL (no awkward wrapping)
    for (const desktopWidth of [1024, 1440]) {
      await page.setViewportSize({ width: desktopWidth, height: 900 });
      await page.goto("/pl");
      const headerMetrics = await page.evaluate(() => {
        const header = document.querySelector("header");
        const links = Array.from(document.querySelectorAll("header nav a"));
        const multiLineLinks = links.filter((a) => a.getBoundingClientRect().height > 36);
        return {
          headerHeight: header?.getBoundingClientRect().height ?? 0,
          multiLineCount: multiLineLinks.length,
        };
      });
      expect(headerMetrics.headerHeight).toBeLessThanOrEqual(80);
      expect(headerMetrics.multiLineCount).toBe(0);
    }

    // Mobile drawer + mobile language switcher at 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pl/vip");
    await page.getByRole("button", { name: "Otwórz menu nawigacji" }).click();
    const drawer = page.locator("#mobile-nav-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByTestId("lang-switcher-mobile")).toBeVisible();
    await drawer
      .getByTestId("lang-switcher-mobile")
      .getByRole("button", { name: /English/i })
      .click();
    await page.waitForURL(/\/en\/vip$/);
    await expect(page.locator("h1")).toContainText("Your journey. Your way.");

    // 20. Polish mobile booking bottom sheet at 390x844
    await page.goto("/pl/tours/el-jem-kairouan-monastir-heritage");
    await expect(page.getByTestId("mobile-booking-bar")).toBeVisible();
    await page.getByTestId("mobile-booking-open-btn").click();
    const sheet = page.getByTestId("mobile-booking-sheet");
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText("Wycieczka standardowa");
    await expect(sheet).toContainText("Wycieczka VIP");
    await assertNoHorizontalOverflow(page, "PL mobile booking sheet 390x844");
  });

  test("21: All images load (naturalWidth > 0), zero broken internal links (HTTP 200), zero console/page errors, zero Private Tour strings", async ({
    page,
    request,
  }) => {
    test.setTimeout(90_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error" && !cancelledPrefetch(msg.text())) consoleErrors.push(`[${page.url()}] ${msg.text()}`);
    });
    page.on("pageerror", (err) => {
      if (!cancelledPrefetch(err.message)) pageErrors.push(`[${page.url()}] ${err.message}`);
    });

    await page.setViewportSize({ width: 1440, height: 900 });

    const auditUrls = [
      "/en",
      "/pl",
      "/en/tours",
      "/pl/tours",
      "/en/vip",
      "/pl/vip",
      "/pl/tours/two-day-sahara-express",
      "/pl/sahara",
      "/pl/collections/the-vip-collection",
      "/pl/collections/perfect-for-your-hotel-holiday",
      "/pl/destinations/monastir",
      "/pl/booking/manage",
    ];

    for (const url of auditUrls) {
      const res = await page.goto(url);
      expect(res?.status(), `Non-200 on ${url}`).toBe(200);
      await assertCleanTranslatedPage(page, url);

      // Verify images load
      const pending: string[] = await page.evaluate(async () => {
        const imgs = Array.from(document.querySelectorAll("img")).filter((img) => {
          const style = window.getComputedStyle(img);
          if (style.display === "none" || style.visibility === "hidden") return false;
          const r = img.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && !img.classList.contains("leaflet-tile");
        });
        // Each one is waited for while on screen: WebKit starts lazy images
        // in sideways rails only once they are actually in view.
        for (const img of imgs) {
          img.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
          for (let n = 0; n < 40 && !img.complete; n += 1) {
            await new Promise((r) => setTimeout(r, 50));
          }
        }
        for (let n = 0; n < 50 && imgs.some((img) => !img.complete); n += 1) {
          await new Promise((r) => setTimeout(r, 100));
        }
        return imgs
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute("src") ?? "");
      });
      // Any still pending get a second look from outside the page: brought on
      // screen in a real rendering pass (WebKit starts lazy images in sideways
      // rails only then), each must arrive within 10 s, which a deployed site
      // also needs.
      for (const src of [...pending]) {
        const img = page.locator(`img[src="${src}"]`).first();
        await img.scrollIntoViewIfNeeded().catch(() => undefined);
        const loaded = await expect
          .poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 10_000 })
          .toBe(true)
          .then(() => true, () => false);
        if (loaded) pending.splice(pending.indexOf(src), 1);
      }
      const broken = pending;
      expect(broken, `Broken images on ${url}`).toEqual([]);
    }

    // Check every header & footer link on /pl returns HTTP 200
    await page.goto("/pl");
    const hrefs = await page.evaluate(() =>
      Array.from(
        new Set(
          Array.from(document.querySelectorAll("header a[href], footer a[href]"))
            .map((a) => a.getAttribute("href"))
            .filter((h): h is string => Boolean(h && h.startsWith("/"))),
        ),
      ),
    );
    expect(hrefs.length).toBeGreaterThan(10);
    for (const href of hrefs) {
      const resp = await request.get(href);
      expect(resp.status(), `Broken link ${href}`).toBe(200);
    }

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
