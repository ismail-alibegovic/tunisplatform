import { expect, test, type Page } from "@playwright/test";
import { continueFromDetails, fillGuest } from "./helpers/booking";
import { showWholeList, waitForInteractive } from "./helpers/ready";

// Acceptance corrections of 21 December 2026: the
// hotel's own pickup time from the excursion to the voucher, circuit dates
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

test.describe("hotel pickup", () => {
  test("one hotel, one time: detail, checkout, payment, voucher, booking", async ({ page }) => {
    const slug = "el-jem-kairouan-day"; // KAIR/ELJEM, Habib: 05:45
    await open(page, `/en/tours/${slug}?city=monastir`);
    await chooseHotel(page, "booking", "habib", "monastir-habib");
    await expect(page.getByTestId("booking-time")).toHaveText("05:45");
    await switchLanguage(page, "de");
    await expect(page.getByTestId("booking-time")).toHaveText("05:45");
    await switchLanguage(page, "en");

    await page.getByTestId("booking-submit-btn").first().click();
    await expect(page.getByTestId("checkout-summary-pickup-time")).toContainText("05:45");
    await fillGuest(page);
    await continueFromDetails(page);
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

  test("another town clears the hotel on the detail page and in the planner", async ({ page }) => {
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
    await open(page, "/en/tours/el-jem-kairouan-day?city=monastir&hotelName=Villa%20Imaginaire");
    await expect(page.getByTestId("booking-hotel-input")).toHaveValue("Villa Imaginaire");
    await expect(page.getByTestId("booking-guide-confirms")).toBeVisible();
  });

  test("Djerba: €35 and €45 per person and both departures on every surface", async ({ page }) => {
    const culture = "djerba-cultural-and-berber-heritage-day";
    const park = "djerba-crocodile-park-heritage-museum";
    for (const [slug, price] of [[culture, "€35"], [park, "€45"]]) {
      await open(page, `/en/tours/${slug}`);
      await expect(page.locator("main")).toContainText(price);
      await expect(page.locator("main")).not.toContainText(/private transfer|pickup at 09:30/i);
    }
    // Every Djerba excursion now shows a price; none asks for a VIP quote.
    await open(page, `/en/tours?city=djerba`);
    await showWholeList(page, "catalogue-show-more");
    const cards = page.locator("main article");
    expect(await cards.count()).toBeGreaterThan(10);
    await expect(cards.filter({ hasNotText: "€" })).toHaveCount(0);
    await expect(page.locator("main article a").filter({ hasText: "Request VIP quote" })).toHaveCount(0);
    await open(page, "/en/packages/djerba-culture-and-crocodiles");
    await expect(page.getByTestId("package-items")).toContainText("€35");
    await expect(page.getByTestId("package-items")).toContainText("€45");
    await open(page, `/en/build-your-trip?tours=${culture},${park}&city=djerba`);
    await expect(visible(page, "tb-per-person")).toContainText("€80");
  });
});

test.describe("circuit dates", () => {
  for (const [slug, days, camp] of [
    ["three-day-grand-sahara-tozeur-oases-circuit", 3, true],
    ["four-day-berber-ksour-tataouine-ghilane-circuit", 4, true],
    ["seven-day-north-to-south-grand-circuit", 7, true],
    ["eleven-day-classic-grand-tour-cap-bon-zaghouan", 11, false],
  ] as const) {
    // A night in a desert camp is possible from December to March only.
    const [today, endsBy, reopens] = camp ? ["2027-02-10", 3, 12] : ["2027-03-20", 4, 11];
    test(`${days} days: only starts that end by ${camp ? "31 March" : "30 April"}, kept when the language changes`, async ({ page }) => {
      await page.clock.install({ time: new Date(`${today}T08:00:00Z`) });
      await open(page, `/en/circuits/${slug}`);
      const calendar = page.getByTestId("panel-date").filter({ visible: true });
      const next = calendar.getByTestId("panel-date-next");
      const starts: string[] = [];
      while (true) {
        starts.push(...(await calendar.locator("[data-testid^='panel-date-day-']").evaluateAll((els) => els.map((el) => el.getAttribute("data-iso")!))));
        if (starts.some((iso) => iso >= `2027-${reopens}-01`) || (await next.isDisabled())) break;
        await next.click();
      }
      const spring = starts.filter((iso) => iso < "2027-07-01");
      expect(spring.length).toBeGreaterThan(0);
      for (const iso of starts) {
        const end = new Date(`${iso}T00:00:00Z`);
        end.setUTCDate(end.getUTCDate() + days - 1);
        const month = end.getUTCMonth() + 1;
        expect(iso > today && (month <= endsBy || month >= reopens), iso).toBe(true);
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
