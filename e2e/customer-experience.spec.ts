import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

const HERITAGE = "el-jem-kairouan-monastir-heritage";
const SAHARA = "two-day-sahara-express";
const RIBAT = "monastir-ribat-medina-half-day";
const PHONE = { width: 390, height: 844 };

async function noOverflow(page: Page, width: number, label: string) {
  expect(
    await page.evaluate(() => document.body.scrollWidth),
    label,
  ).toBeLessThanOrEqual(width);
}

const boxOf = async (page: Page, testId: string) =>
  (await page.getByTestId(testId).boundingBox())!;

test.describe("phone navigation", () => {
  test("the tab bar marks where you are and reaches all five places", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/pl");
    const bar = page.getByTestId("mobile-tab-bar");
    await expect(bar.getByRole("link")).toHaveCount(5);
    for (const [tab, path] of [
      ["explore", "/pl/tours"],
      ["map", "/pl/map"],
      ["saved", "/pl/saved"],
      ["trip", "/pl/build-your-trip"],
      ["home", "/pl"],
    ]) {
      await page.getByTestId(`tab-${tab}`).click();
      await page.waitForURL((url) => url.pathname === path);
      await expect(page.getByTestId(`tab-${tab}`)).toHaveAttribute("aria-current", "page");
      const box = await boxOf(page, `tab-${tab}`);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(bar).toBeHidden();
  });

  test("the booking bar and the tab bar sit on each other, not on the page end", async ({ page }) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 740 });
      await page.goto(`/en/tours/${HERITAGE}`);
      const booking = await boxOf(page, "mobile-booking-bar");
      const tabs = await boxOf(page, "mobile-tab-bar");
      expect(booking.y + booking.height).toBeLessThanOrEqual(tabs.y + 1);
      // Jump rather than glide (WebKit animates smooth scrolling), then measure.
      await page.evaluate(() => {
        document.documentElement.style.scrollBehavior = "auto";
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      const footer = (await page.locator("footer").last().boundingBox())!;
      const after = await boxOf(page, "mobile-booking-bar");
      expect(footer.y + footer.height).toBeLessThanOrEqual(after.y + 1);
    }
  });
});

test.describe("finding a day", () => {
  test("a return time on the home page and in the catalogue shows only trips back by then", async ({ page }) => {
    await page.goto("/en/tours?city=sousse");
    await page.getByTestId("return-by-14").click();
    await expect(page).toHaveURL(/backBy=14/);
    const grid = page.getByTestId("catalogue-results-grid");
    const backs = async () =>
      (await grid.innerText()).match(/back by (\d{1,2}):(\d{2})/g)!.map((text) => {
        const [h, m] = text.match(/\d+/g)!.map(Number);
        return h * 60 + m;
      });
    const times = await backs();
    expect(times.length).toBeGreaterThan(0);
    expect(Math.max(...times)).toBeLessThanOrEqual(14 * 60);
    await page.reload();
    await expect(page.getByTestId("return-by-14")).toHaveAttribute("aria-pressed", "true");
    expect(await backs()).toEqual(times);
  });

  test("every theme on the home page opens a list that is not empty", async ({ page }) => {
    await page.goto("/en");
    const hrefs = await page
      .getByTestId("theme-rail")
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href")!));
    expect(hrefs).toHaveLength(8);
    for (const href of hrefs) {
      await page.goto(href);
      await expect(page.getByTestId("catalogue-results-count"), href).toHaveText(/^[1-9]\d*/);
    }
  });

  test("the hotel stays on this device and reaches the planner and the enquiry", async ({ page }) => {
    await page.goto("/en");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("stay-hotel").fill("Test Resort");
    await page.goto(`/en/build-your-trip?tours=${HERITAGE}`);
    await page.getByTestId("tb-estimate-request").click();
    await expect(page.getByTestId("tb-request-sheet").getByTestId("tb-hotel-input")).toHaveValue("Test Resort");
    await page.goto(`/en/tours/${HERITAGE}`);
    await page.getByTestId("assist-hotel-pickup").click();
    await expect(page.locator("#contact-topic")).toHaveValue("hotel-pickup");
    await expect(page.locator("#contact-message")).toHaveValue(/El Jem[\s\S]*Test Resort/);
  });
});

test.describe("comparing and remembering", () => {
  test("three excursions line up, survive a reload and follow the language", async ({ page }) => {
    // Cards on a laptop carry the compare button; a phone card is too small for it.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/en/tours?city=monastir");
    await waitForInteractive(page);
    const buttons = page.locator('[data-testid^="compare-toggle-"]');
    for (let i = 0; i < 3; i += 1) await buttons.nth(i).click();
    await expect(page.getByTestId("compare-tray")).toContainText("3 of 3");
    await buttons.nth(3).click();
    await expect(buttons.nth(3)).toHaveAttribute("aria-pressed", "false");
    await page.getByTestId("compare-open").click();
    await expect(page).toHaveURL(/compare\?tours=/);
    const columns = page.locator('[data-testid^="compare-column-"]');
    await expect(columns).toHaveCount(3);
    await page.setViewportSize(PHONE);
    await noOverflow(page, 390, "comparison");
    await page.goto("/pl/compare");
    await expect(columns).toHaveCount(3);
    await page.locator('[data-testid^="compare-remove-"]').first().click();
    await expect(columns).toHaveCount(2);
    await page.reload();
    await expect(columns).toHaveCount(2);
  });

  test("the comparison shows the same prices and times as the excursion", async ({ page }) => {
    await page.goto(`/en/compare?tours=${HERITAGE},${SAHARA}`);
    const view = page.getByTestId("compare-view");
    await expect(view.getByTestId("compare-row-adult")).toContainText("€49");
    await expect(view.getByTestId("compare-row-child")).toContainText("€24.50");
    await expect(view.getByTestId("compare-row-tiers")).toContainText("€75");
    await expect(view.getByTestId("compare-row-back")).toContainText("17:15");
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await noOverflow(page, width, `comparison ${width}`);
    }
  });

  test("recently viewed keeps the order, one can go, and all can go", async ({ page }) => {
    await page.goto(`/en/tours/${HERITAGE}`);
    await expect(page.getByTestId("related-tours")).toBeVisible();
    // The visit is remembered once the page is interactive; leave only then.
    await waitForInteractive(page);
    await page.goto(`/en/tours/${RIBAT}`);
    await expect(page.getByTestId("related-tours")).toBeVisible();
    await waitForInteractive(page);
    // The homepage no longer repeats them; the saved page keeps the list.
    await page.goto("/pl");
    await waitForInteractive(page);
    await expect(page.getByTestId("recently-viewed")).toHaveCount(0);
    await page.goto("/pl/saved");
    // The list is read from this device after the page is live; act once it is.
    await page.waitForLoadState("networkidle");
    const recent = page.getByTestId("recently-viewed");
    await expect(recent.locator(`a[href*="/tours/"]`).first()).toHaveAttribute(
      "href",
      new RegExp(RIBAT),
    );
    await recent.getByRole("button", { name: /Usuń/ }).first().click();
    await expect(recent.locator(`a[href*="${RIBAT}"]`)).toHaveCount(0);
    await page.getByTestId("recent-clear").click();
    await expect(recent).toHaveCount(0);
  });

  test("suggestions never include the excursion itself and say why", async ({ page }) => {
    await page.goto(`/en/tours/${HERITAGE}?city=sousse`);
    const related = page.getByTestId("related-tours");
    await expect(related.locator("article")).toHaveCount(3);
    await expect(related.locator(`a[href*="${HERITAGE}"]`)).toHaveCount(0);
    await expect(related.getByTestId("tour-card-note").first()).not.toBeEmpty();
  });
});

test.describe("map page", () => {
  test("a place shows its photo and the trips that stop there", async ({ page }) => {
    await page.setViewportSize(PHONE);
    await page.goto("/en/map");
    await expect(page.getByTestId("map-marker-monastir")).toBeVisible({ timeout: 12_000 });
    // Dougga is now reached from Hammamet only, so the Monastir map uses El Jem.
    await page.getByTestId("map-place").selectOption("el-jem-amphitheatre");
    await expect(page).toHaveURL(/place=el-jem-amphitheatre/);
    const card = page.getByTestId("map-place-card");
    await expect(card).toContainText("El Jem");
    const trips = page.locator('[data-testid^="map-trip-"]:not([data-testid="map-trip-count"])');
    expect(await trips.count()).toBeGreaterThan(0);
    await trips.first().click();
    await expect(page.getByTestId("map-open-trip")).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("map-open-trip")).toBeVisible({ timeout: 12_000 });
  });

  test("a return time narrows the trips on the map", async ({ page }) => {
    await page.goto("/en/map");
    await waitForInteractive(page);
    const count = page.getByTestId("map-trip-count");
    const all = Number(await count.innerText());
    await page.getByTestId("map-return-by").selectOption("14");
    await expect.poll(async () => Number(await count.innerText())).toBeLessThan(all);
  });
});

test.describe("planner", () => {
  test("the plan survives a reload, a language change and a second excursion", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${HERITAGE}&city=monastir`);
    await expect(page.getByTestId(`tb-item-${HERITAGE}`)).toHaveCount(1);
    await expect(page).toHaveURL(/build-your-trip$/);
    await page.reload();
    await expect(page.getByTestId(`tb-item-${HERITAGE}`)).toHaveCount(1);
    await page.goto(`/pl/tours/${SAHARA}`);
    await page.getByTestId("tour-add-to-plan").click();
    await expect(page.getByTestId(`tb-item-${SAHARA}`)).toBeVisible();
    await expect(page.getByTestId(`tb-item-${HERITAGE}`)).toHaveCount(1);
    await expect(page.getByTestId("trip-conflicts-banner")).toHaveCount(0);
    await page.goto("/pl/build-your-trip?place=hergla");
    await expect(page.getByTestId("tb-attraction-item-hergla")).toBeVisible();
    await expect(page.getByTestId(`tb-item-${SAHARA}`)).toBeVisible();
  });

  test("a day kept free warns when something is moved onto it", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${HERITAGE}`);
    // The excursion lands on its next departure, so which days are open depends on today.
    await expect(page.getByTestId(`tb-item-${HERITAGE}`)).toBeVisible();
    // An open day on which the excursion runs: days it does not run cannot be chosen.
    const select = page.getByTestId(`tb-item-move-day-${HERITAGE}`);
    await page.getByTestId("tb-free-days").locator("summary").click();
    const ids = await page.locator("[data-testid^='tb-free-day-']").evaluateAll((els) => els.map((el) => el.getAttribute("data-testid")!));
    let id = "";
    for (const candidate of ids) {
      const n = Number(candidate.split("-").pop());
      if (await select.locator("option").nth(n - 1).isEnabled()) {
        id = candidate;
        break;
      }
    }
    expect(id, "an open day on which the excursion runs").not.toBe("");
    const day = Number(id.split("-").pop());
    await page.getByTestId(id).click();
    await expect(page.getByTestId(id)).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("tb-plan-notes")).toHaveCount(0);
    await page.getByTestId(`tb-item-move-day-${HERITAGE}`).selectOption({ index: day - 1 });
    await expect(page.getByTestId("tb-plan-notes")).toContainText("free day");
  });

  test("places at opposite ends of the country on one day give a warning", async ({ page }) => {
    await page.goto("/en/build-your-trip");
    await page.getByTestId("tb-picker-attractions").click();
    // The picker lists eight places, then the rest on request.
    await page.getByTestId("tb-picker-show-all").click();
    await page.getByTestId("tb-attraction-add-dougga").click();
    await page.getByTestId("tb-attraction-add-tozeur").click();
    await expect(page.getByTestId("tb-plan-notes")).toContainText("km apart");
  });

  test("a copied link opens the same plan elsewhere, without the hotel", async ({ page, context, browser, browserName }) => {
    test.skip(
      browserName === "webkit",
      "Playwright cannot grant clipboard permissions in WebKit; copying is covered in Chromium.",
    );
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`/en/build-your-trip?tours=${HERITAGE}`);
    // The button is in the server-rendered page before it can open the sheet.
    await waitForInteractive(page);
    await page.getByTestId("tb-estimate-request").click();
    await page.getByTestId("tb-request-sheet").getByTestId("tb-hotel-input").fill("Private Palace");
    await page.goBack();
    await expect(page.getByTestId("tb-request-sheet")).toHaveCount(0);
    await page.getByTestId("tb-children-increment").click();
    await page.getByTestId("plan-link").click();
    await expect(page.getByTestId("plan-status")).toHaveText("Copied");
    const link = await page.evaluate(() => navigator.clipboard.readText());
    expect(link).not.toMatch(/palace/i);

    await page.getByTestId("plan-copy").click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toMatch(/Nothing here is booked/);

    const other = await browser.newContext();
    const guest = await other.newPage();
    await guest.goto(link);
    await waitForInteractive(guest);
    await expect(guest.getByTestId(`tb-item-${HERITAGE}`)).toBeVisible();
    await expect(guest.getByTestId("plan-notice")).toContainText("shared link");
    await expect(guest.getByTestId("tb-price-estimate")).toContainText("1 Child");
    await guest.getByTestId("tb-estimate-request").click();
    await expect(guest.getByTestId("tb-request-sheet").getByTestId("tb-hotel-input")).toHaveValue("");
    await other.close();
  });

  test("someone else's link does not push out the plan in progress", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${RIBAT}`);
    await expect(page.getByTestId(`tb-item-${RIBAT}`)).toBeVisible();
    // The plan is stored once the page is interactive, not when it is first drawn.
    await waitForInteractive(page);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("adaymore_trip_draft_v1"))).toContain(RIBAT);
    await page.goto(
      `/en/build-your-trip?plan=1&start=2027-05-03&days=4&city=sousse&adults=3&format=vip&trips=${HERITAGE}.1`,
    );
    await expect(page.getByTestId(`tb-item-${HERITAGE}`)).toBeVisible();
    await waitForInteractive(page);
    await expect(page.getByTestId("tb-departure-city")).toHaveValue("sousse");
    // The plan in progress was kept aside under its own name.
    await expect.poll(() => page.evaluate(() => localStorage.getItem("adaymore_saved_plans_v1") ?? "")).toContain(RIBAT);
    await page.goto("/en/saved");
    await waitForInteractive(page);
    await page.locator('[data-testid^="plan-open-"]').first().click();
    await expect(page.getByTestId(`tb-item-${RIBAT}`)).toBeVisible();
    await page.goto("/en/build-your-trip?plan=1&start=nonsense");
    await expect(page.getByTestId("plan-notice")).toContainText("incomplete");
  });

  test("saved plans open, update under the same name and can be deleted", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${HERITAGE}`);
    // Typed before the planner is live, the name would be reset (slower in WebKit).
    await page.waitForLoadState("networkidle");
    await page.getByTestId("plan-name").fill("Our week");
    await page.getByTestId("plan-save").click();
    await page.getByTestId("plan-save").click();
    const saved = page.getByTestId("saved-plans").getByRole("listitem");
    await expect(saved).toHaveCount(1);
    await page.reload();
    await expect(saved).toContainText("Our week");
    await page.goto("/pl/saved");
    await page.getByRole("button", { name: /Usuń plan Our week/ }).click();
    await expect(page.getByTestId("saved-plans")).toHaveCount(0);
  });

  for (const lang of ["en", "pl"]) {
    test(`the PDF downloads (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/build-your-trip?tours=${HERITAGE}`);
      const download = page.waitForEvent("download");
      await page.getByTestId("plan-pdf").click();
      const file = await download;
      expect(file.suggestedFilename()).toMatch(/^discoveryourtrip-.+\.pdf$/);
      const bytes = await readFile(await file.path());
      expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
      expect(bytes.length).toBeGreaterThan(8_000);
    });
  }

  test("the plan is drawn on a map with a colour per day", async ({ page }) => {
    await page.goto(`/en/build-your-trip?tours=${SAHARA}`);
    const map = page.getByTestId("plan-map");
    await map.scrollIntoViewIfNeeded();
    await expect(map.getByTestId("plan-pin-home")).toBeVisible({ timeout: 12_000 });
    await expect(map.getByRole("listitem")).toHaveCount(2);
    expect(await map.locator('[data-testid^="plan-pin-"]').count()).toBeGreaterThan(3);
  });
});

test("the guide names its sources and leads to excursions", async ({ page }) => {
  await page.goto("/en/guide");
  await expect(page.getByTestId("guide-topics").locator('a[href*="gov.uk"]').first()).toBeVisible();
  await page.goto("/pl/guide/dougga");
  await expect(page.getByTestId("place-sources").getByRole("link").first()).toBeVisible();
  await expect(page.getByTestId("place-trips").locator('a[href*="/tours/"]').first()).toBeVisible();
  await page.getByTestId("place-add-to-plan").click();
  await expect(page.getByTestId("tb-attraction-item-dougga")).toBeVisible();
});

test("new pages fit nine widths in both languages", async ({ page }) => {
  test.setTimeout(120_000);
  const paths = [
    "/map",
    "/guide",
    "/guide/el-jem-amphitheatre",
    `/compare?tours=${HERITAGE},${SAHARA},${RIBAT}`,
    `/build-your-trip?tours=${HERITAGE}`,
    `/tours/${HERITAGE}`,
    "/contact?topic=group",
  ];
  for (const width of [320, 360, 375, 390, 430, 768, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    for (const lang of ["en", "pl"]) {
      for (const path of paths) {
        await page.goto(`/${lang}${path}`);
        await noOverflow(page, width, `/${lang}${path} at ${width}`);
      }
    }
  }
});
