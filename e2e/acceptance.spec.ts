import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// Acceptance corrections of 21 December 2026: one-town package prices, the
// hotel's own pickup time from the price list to the voucher, circuit dates
// across languages. Times are typed from the operator's printed sheets.
const visible = (page: Page, id: string) => page.getByTestId(id).filter({ visible: true }).first();

async function open(page: Page, url: string) {
  await page.goto(url);
  await waitForInteractive(page);
}

async function chooseHotel(page: Page, testId: string, query: string, hotelId: string) {
  const input = page.getByTestId(`${testId}-hotel-input`);
  await input.click();
  await input.fill(query);
  await page.locator(`[data-testid="${testId}-hotel-option"][data-hotel-id="${hotelId}"]`).click();
}

async function switchLanguage(page: Page, code: string) {
  await visible(page, "lang-switcher-desktop-button").click();
  await visible(page, `lang-option-${code}`).click();
  await page.waitForURL(new RegExp(`/${code}/`));
  await waitForInteractive(page);
}

const storedRequest = (page: Page) =>
  page.evaluate(() => {
    for (const key of Object.keys(localStorage)) {
      const text = localStorage.getItem(key) ?? "";
      if (!text.includes("packageOffer")) continue;
      const list = JSON.parse(text);
      return Array.isArray(list) ? list[0] : list;
    }
    return null;
  });

test.describe("package price", () => {
  test("a town changed by hand takes the package price away and asks for a quote", async ({ page }) => {
    await open(page, "/en/build-your-trip?package=essential-tunisia&city=monastir");
    await expect(visible(page, "tb-package-minimum")).toContainText("Minimum 4 adults");
    await expect(visible(page, "tb-package-minimum")).toContainText("Proposed minimum");
    // Below the minimum: a quote, not a booking.
    await expect(visible(page, "tb-estimate-request")).toContainText(/quote/i);
    await visible(page, "tb-package-set-minimum").click();
    await expect(visible(page, "tb-package")).toHaveAttribute("data-eligible", "true");
    await expect(visible(page, "tb-package")).toContainText("all 3 excursions included");
    await expect(visible(page, "tb-estimate-request")).toContainText(/Request booking/);

    await visible(page, "tb-item-city-el-jem-kairouan-day").selectOption("sousse");
    await expect(visible(page, "tb-package")).toHaveAttribute("data-eligible", "false");
    await expect(page.getByTestId("tb-breakdown-discount")).toHaveCount(0);
    await expect(visible(page, "tb-package-issues")).toContainText("Monastir");
    await expect(visible(page, "tb-estimate-request")).toContainText(/quote/i);

    await visible(page, "tb-package-one-town").click();
    await expect(visible(page, "tb-package")).toHaveAttribute("data-eligible", "true");

    // Moving the whole stay moves the package with it and prices it there.
    await visible(page, "tb-departure-city").selectOption("sousse");
    await expect(visible(page, "tb-package")).toHaveAttribute("data-eligible", "true");
    // A town the package does not serve gets a quote, not a package price.
    await visible(page, "tb-departure-city").selectOption("djerba");
    await expect(visible(page, "tb-package")).toHaveAttribute("data-eligible", "false");
  });

  test("the request and its confirmation repeat what the package price covers", async ({ page }) => {
    await open(page, "/en/build-your-trip?package=djerba-culture-and-crocodiles&city=djerba");
    await visible(page, "tb-package-set-minimum").click();
    await visible(page, "tb-estimate-request").click();
    const recap = page.getByTestId("tb-request-recap").getByTestId("package-recap");
    for (const text of ["€72", "per person", "both excursions included", "€80 booked separately", "Save €8", "Djerba", "Minimum 4 adults", "Proposed minimum"]) {
      await expect(recap).toContainText(text);
    }
    await expect(page.getByTestId("tb-recap-party")).toContainText("€288");
    await page.locator("#tb-first-name").fill("Amira");
    await page.locator("#tb-last-name").fill("Test");
    await page.locator("#tb-email").fill("amira@example.com");
    await page.locator("#tb-phone").fill("+48123456789");
    await page.getByTestId("tb-submit-quote").click();
    await expect(page.getByTestId("tb-quote-confirmation").getByTestId("package-recap")).toContainText("both excursions included");
    const offer = (await storedRequest(page)).packageOffer;
    expect(offer).toMatchObject({ slug: "djerba-culture-and-crocodiles", eligible: true, discountPerAdult: 8, totalPerAdult: 72, minAdults: 4, minAdultsStatus: "proposed" });
  });

  test("a package link moves a plan in progress to its town, and a removed package stays removed", async ({ page }) => {
    await open(page, "/en/build-your-trip?tours=el-jem-kairouan-day&city=sousse");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("adaymore_trip_draft_v1"))).not.toBeNull();
    await open(page, "/en/build-your-trip?package=essential-tunisia&city=monastir");
    await expect(visible(page, "tb-departure-city")).toHaveValue("monastir");
    await visible(page, "tb-package-set-minimum").click();
    await expect(visible(page, "tb-package")).toHaveAttribute("data-eligible", "true");
    await visible(page, "tb-package-remove").click();
    await page.reload();
    await waitForInteractive(page);
    await expect(visible(page, "tb-item-el-jem-kairouan-day")).toBeVisible();
    await expect(page.getByTestId("tb-package")).toHaveCount(0);
  });
});

test.describe("hotel pickup", () => {
  test("one hotel, one time: price list, weekly schedule, detail, checkout, payment, voucher, booking", async ({ page }) => {
    const slug = "el-jem-kairouan-day"; // KAIR/ELJEM, Habib: 05:45
    await open(page, "/en/price-list?region=monastir");
    const times = page.locator(`[data-slug="${slug}"]`).getByTestId("row-times").filter({ visible: true });
    await expect(times).toContainText("exact time for your hotel");
    await chooseHotel(page, "price-list", "habib", "monastir-habib");
    await expect(times).toHaveText(/Planned pickup 05:45/);
    await expect(page.getByTestId("price-list-listed")).toBeVisible();

    await page.getByTestId("price-list-view-week").click();
    await expect(page.locator(`[data-testid="week-time"][data-slug="${slug}"]`).first()).toHaveText("Planned pickup 05:45");
    // An excursion without a printed column never borrows a time.
    await expect(page.locator('[data-testid="week-time"][data-slug="camel-caravan-sunset-experience"]').first()).toContainText("confirmed by your guide");

    // The hotel stays when the language changes and after a reload.
    await switchLanguage(page, "pl");
    await expect(page.locator(`[data-testid="week-time"][data-slug="${slug}"]`).first()).toHaveText("Planowany odbiór 05:45");
    await page.reload();
    await waitForInteractive(page);
    await expect(page.getByTestId("price-list-hotel-input")).toHaveValue("Habib");
    await switchLanguage(page, "en");

    await page.getByTestId("price-list-view-list").click();
    await page.locator(`[data-slug="${slug}"]`).getByRole("link", { name: "View and book" }).filter({ visible: true }).click();
    await page.waitForURL(/\/en\/tours\/el-jem-kairouan-day/);
    await waitForInteractive(page);
    await expect(page.getByTestId("booking-time")).toHaveText("05:45");
    await switchLanguage(page, "de");
    await expect(page.getByTestId("booking-time")).toHaveText("05:45");
    await switchLanguage(page, "en");

    await page.getByTestId("booking-submit-btn").first().click();
    await page.getByTestId("checkout-continue-step2").click();
    await page.getByTestId("autofill-demo-guest").click();
    await page.getByTestId("checkout-continue-step3").click();
    await expect(page.getByTestId("checkout-time")).toHaveText("05:45");
    await page.getByTestId("checkout-continue-step5").click();
    await expect(page.getByTestId("checkout-summary-pickup-time")).toContainText("05:45");
    await page.getByTestId("terms-consent-checkbox").check();
    await page.getByTestId("checkout-proceed-payment").click();
    await expect(visible(page, "payment-summary-pickup-time")).toContainText("05:45");
    await page.getByTestId("simulate-payment-success").click();
    await expect(page).toHaveURL(/\/booking\/confirmation\//, { timeout: 15_000 });
    await expect(visible(page, "voucher-pickup-time")).toContainText("05:45");

    const reference = new URL(page.url()).pathname.split("/").at(-1)!;
    await open(page, "/en/booking/manage");
    await page.getByTestId("lookup-reference-input").fill(reference);
    await page.getByTestId("lookup-submit-btn").click();
    await expect(page.getByTestId("manage-booking-detail")).toContainText(reference);
    await expect(visible(page, "manage-pickup-time")).toContainText("05:45");
  });

  test("another town clears the hotel in the price list, on the detail page and in the planner", async ({ page }) => {
    await open(page, "/en/price-list?region=monastir&hotel=monastir-habib");
    await expect(page.getByTestId("price-list-hotel-input")).toHaveValue("Habib");
    await page.getByTestId("price-list-region").selectOption("sousse");
    await expect(page.getByTestId("price-list-hotel-input")).toHaveValue("");
    await expect(page).not.toHaveURL(/hotel=/);
    await expect(page.locator('[data-slug="el-jem-kairouan-day"]').getByTestId("row-times").filter({ visible: true })).toContainText("exact time for your hotel");
    // A Monastir hotel in a Sousse link gives no time.
    await open(page, "/en/tours/el-jem-kairouan-day?city=sousse&hotel=monastir-habib");
    await expect(page.getByTestId("booking-time-card")).toHaveCount(0);

    await open(page, "/en/build-your-trip?tours=el-jem-kairouan-day&city=monastir");
    await visible(page, "tb-estimate-request").click();
    await chooseHotel(page, "tb", "habib", "monastir-habib");
    await page.goBack();
    await expect(visible(page, "tb-item-pickup-el-jem-kairouan-day")).toContainText("05:45");
    await visible(page, "tb-departure-city").selectOption("sousse");
    await expect(visible(page, "tb-item-pickup-el-jem-kairouan-day")).not.toContainText("05:45");
    await visible(page, "tb-estimate-request").click();
    await expect(page.getByTestId("tb-hotel-input")).toHaveValue("");
  });

  test("a hotel that is not listed: the guide confirms, everywhere", async ({ page }) => {
    await open(page, "/en/price-list?region=monastir");
    await page.getByTestId("price-list-hotel-input").fill("Villa Imaginaire");
    await page.getByTestId("price-list-hotel-not-listed").click();
    const row = page.locator('[data-slug="el-jem-kairouan-day"]');
    await expect(row.getByTestId("row-times").filter({ visible: true })).toContainText("confirmed by your guide");
    await row.getByRole("link", { name: "View and book" }).filter({ visible: true }).click();
    await page.waitForURL(/hotelName=Villa/);
    await waitForInteractive(page);
    await expect(page.getByTestId("booking-hotel-input")).toHaveValue("Villa Imaginaire");
    await expect(page.getByTestId("booking-guide-confirms")).toBeVisible();
  });

  test("Djerba: €35 and €45 per person and both departures on every surface", async ({ page }) => {
    const culture = "djerba-cultural-and-berber-heritage-day";
    const park = "djerba-crocodile-park-heritage-museum";
    await open(page, "/en/price-list?region=djerba&hotel=g01-sun-club");
    for (const [slug, price] of [[culture, "€35"], [park, "€45"]]) {
      const row = page.locator(`[data-slug="${slug}"]`).filter({ visible: true }).first();
      await expect(row.getByTestId("price-standard")).toHaveText(price);
    }
    await expect(page.locator('[data-slug="djerba-hidden-gems-half-day"]').getByTestId("row-times").filter({ visible: true })).toContainText("Morning 07:00 · Afternoon 13:15");
    for (const [slug, price] of [[culture, "€35"], [park, "€45"]]) {
      await open(page, `/en/tours/${slug}`);
      await expect(page.locator("main")).toContainText(price);
      await expect(page.locator("main")).not.toContainText(/private transfer|pickup at 09:30/i);
    }
    // A group tour without a price asks for a quote, not a VIP quote.
    await open(page, `/en/tours/${culture}`);
    await expect(page.locator("main article a").filter({ hasText: "Request a quote" }).first()).toBeVisible();
    await expect(page.locator("main article a").filter({ hasText: "Request VIP quote" })).toHaveCount(0);
    await open(page, "/en/packages/djerba-culture-and-crocodiles");
    await expect(page.getByTestId("package-items")).toContainText("€35");
    await expect(page.getByTestId("package-items")).toContainText("€45");
    await open(page, `/en/build-your-trip?tours=${culture},${park}&city=djerba`);
    await expect(visible(page, "tb-per-person")).toContainText("€80");
  });
});

test.describe("circuit dates", () => {
  for (const [slug, days] of [
    ["three-day-grand-sahara-tozeur-oases-circuit", 3],
    ["four-day-berber-ksour-tataouine-ghilane-circuit", 4],
    ["seven-day-north-to-south-grand-circuit", 7],
    ["eleven-day-classic-grand-tour-cap-bon-zaghouan", 11],
  ] as const) {
    test(`${days} days: only starts that end by 30 April, kept when the language changes`, async ({ page }) => {
      await page.clock.install({ time: new Date("2027-03-20T08:00:00Z") });
      await open(page, `/en/circuits/${slug}`);
      const calendar = page.getByTestId("panel-date").filter({ visible: true });
      const next = calendar.getByTestId("panel-date-next");
      const starts: string[] = [];
      while (true) {
        starts.push(...(await calendar.locator("[data-testid^='panel-date-day-']").evaluateAll((els) => els.map((el) => el.getAttribute("data-iso")!))));
        if (starts.some((iso) => iso >= "2027-11-01") || (await next.isDisabled())) break;
        await next.click();
      }
      const spring = starts.filter((iso) => iso < "2027-07-01");
      expect(spring.length).toBeGreaterThan(0);
      for (const iso of starts) {
        const end = new Date(`${iso}T00:00:00Z`);
        end.setUTCDate(end.getUTCDate() + days - 1);
        const month = end.getUTCMonth() + 1;
        expect(iso > "2027-03-20" && (month <= 4 || month >= 11), iso).toBe(true);
      }
      const last = spring.at(-1)!;
      // The date from the link, then the same date in Italian.
      await open(page, `/en/circuits/${slug}?date=${last}&adults=3`);
      await expect(calendar.getByTestId(`panel-date-day-${last}`)).toHaveAttribute("aria-pressed", "true");
      await switchLanguage(page, "it");
      await expect(calendar.getByTestId(`panel-date-day-${last}`)).toHaveAttribute("aria-pressed", "true");
      // A summer date in a link is not taken.
      await open(page, `/en/circuits/${slug}?date=2027-07-15`);
      await expect(calendar.locator("[aria-pressed='true'][data-iso='2027-07-15']")).toHaveCount(0);
    });
  }
});
