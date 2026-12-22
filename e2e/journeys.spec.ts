import { expect, test, type Page } from "@playwright/test";
import { toCircuitContact } from "./helpers/booking";
import { CIRCUITS as circuits, OFFER, isIslandOnly } from "./helpers/catalogue";
import { showWholeList } from "./helpers/ready";

const SEVEN = "seven-day-north-to-south-grand-circuit";

const fillContact = async (page: Page, prefix: string) => {
  await page.locator(`#${prefix}-firstName`).fill("Amira");
  await page.locator(`#${prefix}-lastName`).fill("Ben Salem");
  await page.locator(`#${prefix}-email`).fill("amira@example.com");
  await page.locator(`#${prefix}-phone`).fill("+216 55 123 456");
};
const storedQuote = (page: Page) =>
  page.evaluate(
    () => JSON.parse(localStorage.getItem("adaymore_custom_trip_quotes_v1") ?? "[]")[0],
  );

test.describe("Circuits across Tunisia", () => {
  for (const lang of ["en", "pl"]) {
    test(`every circuit can be found by its length (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/circuits`);
      await expect(page.getByTestId("circuits-notice")).toBeVisible();
      await showWholeList(page, "circuits-show-more");
      for (const circuit of circuits) {
        await expect(page.getByTestId(`circuit-card-${circuit.slug}`)).toBeVisible();
      }
      for (const days of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) {
        await page.getByTestId(`circuit-days-${days}`).click();
        // Two-day trips from Djerba are island excursions, not mainland circuits.
        const expected = OFFER.filter(
          (tour) => tour.durationDays === days && (days > 2 || !isIslandOnly(tour)),
        );
        await expect(page.getByTestId("circuits-list").locator("[data-testid^='circuit-card-']")).toHaveCount(expected.length);
        for (const tour of expected) {
          await expect(page.getByTestId(`circuit-card-${tour.slug}`)).toBeVisible();
        }
      }
      // A length without a route is no choice in the list; a link asking for it
      // still leads to a tailor-made request.
      await expect(page.getByTestId("circuit-days-12")).toHaveCount(0);
      await page.goto(`/${lang}/circuits?days=12`);
      const none = page.getByTestId("circuits-none");
      await expect(none).toBeVisible();
      await none.getByRole("link").click();
      await expect(page).toHaveURL(new RegExp(`/${lang}/tailor-made\\?days=12`));
      await expect(page.getByTestId("journey-days")).toHaveValue("12");
    });

    test(`each circuit page shows route, days, prices and its open questions (${lang})`, async ({ page }) => {
      for (const circuit of circuits) {
        const response = await page.goto(`/${lang}/circuits/${circuit.slug}`);
        expect(response!.status()).toBe(200);
        await expect(page.locator("h1")).toHaveCount(1);
        await expect(page.getByTestId("circuit-facts")).toBeVisible();
        await expect(page.getByTestId("circuit-notice")).toContainText(
          lang === "pl" ? /organizator/ : /operator/,
        );
        await expect(page.locator("[data-testid^='circuit-day-toggle-']")).toHaveCount(circuit.durationDays);
        // Beside the price on a wide screen, in the bar at the foot on a phone.
        const wide = page.viewportSize()!.width >= 1024;
        await expect(page.getByTestId(wide ? "circuit-request" : "circuit-request-mobile")).toBeVisible();
        if (wide) await expect(page.getByTestId("panel-total")).toContainText(/€|request|zapytanie/i);
      }
    });
  }

  test("an unknown circuit and a short excursion have no circuit page", async ({ request }) => {
    expect((await request.get("/en/circuits/nowhere")).status()).toBe(404);
    expect((await request.get("/en/circuits/two-day-sahara-express")).status()).toBe(404);
  });

  test("days open and close, from the keyboard too", async ({ page }) => {
    await page.goto(`/en/circuits/${SEVEN}`);
    const toggle = page.getByTestId("circuit-day-toggle-5");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
  });

  for (const [lang, width, height] of [["en", 1280, 800], ["pl", 390, 844]] as const) {
    test(`a circuit request keeps the choices made beside the price (${lang}, ${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(`/${lang}/circuits/${SEVEN}`);
      if (width >= 1024) {
        await page.getByTestId("panel-tier-vip").click();
        await page.getByTestId("circuit-request").click();
        // The panel choice is repeated as a short list, not asked again.
        await expect(page.getByTestId("sheet-choice")).toBeVisible();
        await expect(page.getByTestId("sheet-tier-vip")).toBeHidden();
      } else {
        await expect(page.getByTestId("circuit-mobile-bar")).toBeVisible();
        const bar = (await page.getByTestId("circuit-mobile-bar").boundingBox())!;
        const tabs = (await page.getByTestId("mobile-tab-bar").boundingBox())!;
        expect(bar.y + bar.height).toBeLessThanOrEqual(tabs.y);
        await page.getByTestId("circuit-request-mobile").click();
        await page.getByTestId("sheet-tier-vip").click();
      }
      await toCircuitContact(page);
      await page.getByTestId("circuit-send").click();
      await expect(page.locator("#circuit-firstName")).toBeFocused();
      await fillContact(page, "circuit");
      await page.getByTestId("circuit-send").click();
      await expect(page.getByTestId("journey-receipt")).toContainText(/ADQ-\d{4}-/);
      const quote = await storedQuote(page);
      expect(quote.selectedTourSlugs).toEqual([SEVEN]);
      expect(quote.durationDays).toBe(7);
      expect(quote.journey).toMatchObject({ kind: "circuit", tier: "vip" });
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }

  test("the page and its request work while map tiles are unavailable", async ({ page }) => {
    await page.route(/tile\.openstreetmap\.org/, (route) => route.abort());
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(`/en/circuits/${SEVEN}`);
    await page.getByTestId("circuit-day-toggle-3").click();
    const wide = page.viewportSize()!.width >= 1024;
    await page.getByTestId(wide ? "circuit-request" : "circuit-request-mobile").click();
    await toCircuitContact(page);
    await fillContact(page, "circuit");
    await page.getByTestId("circuit-send").click();
    await expect(page.getByTestId("journey-receipt")).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("Tailor-made journeys", () => {
  for (const [lang, width, height] of [["en", 1280, 800], ["pl", 360, 740]] as const) {
    test(`a journey is described in three steps and stored (${lang}, ${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(`/${lang}/tailor-made`);
      await expect(page.getByTestId("journey-step-1")).toBeVisible();
      await page.getByTestId("journey-days").fill("9");
      await page.getByTestId("journey-next").click();
      await page.getByTestId("journey-region-dunes").click();
      await page.getByTestId("journey-region-tunis").click();
      await page.getByTestId("journey-next").click();
      await page.getByTestId("journey-next").click();
      await expect(page.locator("#journey-firstName")).toBeFocused();
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
      await fillContact(page, "journey");
      await page.getByTestId("journey-next").click();
      await expect(page.getByTestId("journey-receipt")).toContainText(/ADQ-\d{4}-/);
      const quote = await storedQuote(page);
      expect(quote.durationDays).toBe(9);
      expect(quote.journey.kind).toBe("tailor-made");
      expect([...quote.journey.regions].sort()).toEqual(["dunes", "tunis"]);
    });
  }

  test("starting from a circuit fills in its length and places", async ({ page }) => {
    await page.goto(`/en/circuits/${SEVEN}`);
    await page.getByTestId("circuit-personalise").click();
    await expect(page).toHaveURL(new RegExp(`circuit=${SEVEN}`));
    await expect(page.getByTestId("journey-based-on")).toBeVisible();
    await expect(page.getByTestId("journey-days")).toHaveValue("7");
  });
});

test.describe("From a hotel, or across the country", () => {
  for (const lang of ["en", "pl"]) {
    test(`the homepage leads to both kinds of trip (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}`);
      const links = await page
        .getByTestId("home-journey-split")
        .getByRole("link")
        .evaluateAll((all) => all.map((link) => link.getAttribute("href")));
      expect(links).toEqual(
        ["/tours", "/build-your-trip", "/circuits", "/tailor-made"].map((path) => `/${lang}${path}`),
      );
    });

    test(`menu, drawer and footer lead to circuits and tailor-made journeys (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`/${lang}/tours`);
      await page.getByRole("button", { name: lang === "pl" ? "Objazdy" : "Circuits", exact: true }).click();
      const panel = page.locator("#nav-panel-journeys");
      await expect(panel.locator(`a[href='/${lang}/tailor-made']`)).toBeVisible();
      await panel.locator(`a[href='/${lang}/circuits']`).first().click();
      await expect(page).toHaveURL(new RegExp(`/${lang}/circuits$`));
      for (const path of ["circuits", "tailor-made"]) {
        await expect(page.locator(`footer a[href='/${lang}/${path}']`)).toHaveCount(1);
      }

      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: /menu/i }).first().click();
      await page.locator(`#mobile-nav-drawer a[href='/${lang}/tailor-made']`).click();
      await expect(page).toHaveURL(new RegExp(`/${lang}/tailor-made$`));
    });

    test(`tailor-made separates a hotel holiday from a complete journey (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/tailor-made`);
      const choice = page.getByTestId("journey-choice");
      await expect(choice.locator(`a[href='/${lang}/build-your-trip']`)).toBeVisible();
      await expect(choice.locator("a[href$='#request']")).toBeVisible();
    });
  }

  test("new pages fit every screen width in both languages", async ({ page }) => {
    test.setTimeout(120_000);
    for (const width of [320, 360, 375, 390, 430, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      for (const lang of ["en", "pl"]) {
        for (const path of ["circuits", `circuits/${SEVEN}`, "tailor-made"]) {
          await page.goto(`/${lang}/${path}`);
          const body = await page.evaluate(() => document.body.scrollWidth);
          expect(body, `/${lang}/${path} at ${width}px`).toBeLessThanOrEqual(width);
        }
      }
    }
  });
});
