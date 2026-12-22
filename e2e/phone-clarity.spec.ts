import { expect, test, type Locator, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// What the client saw on an iPhone on 22 December 2026: popups that slide
// sideways under the finger, and choices hidden behind a swipe.
const PHONE = { width: 390, height: 844 };
test.use({ viewport: PHONE, hasTouch: true, isMobile: true });

async function open(page: Page, path: string) {
  await page.goto(path);
  await waitForInteractive(page);
}

/** Every choice of a group stands inside the screen, side to side. */
async function expectAllOnScreen(choices: Locator, count: number) {
  await expect(choices).toHaveCount(count);
  for (const box of await choices.evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { text: el.textContent, left: r.left, right: r.right, height: r.height };
    }),
  )) {
    expect(box.left, box.text ?? "").toBeGreaterThanOrEqual(0);
    expect(box.right, box.text ?? "").toBeLessThanOrEqual(PHONE.width);
    expect(box.height, box.text ?? "").toBeGreaterThanOrEqual(44);
  }
}

test.describe("popups stay still", () => {
  const popups: [string, (page: Page) => Promise<void>][] = [
    ["/en/tours", async (p) => p.getByTestId("mobile-filters-open").click()],
    ["/en/circuits", async (p) => p.getByTestId("circuit-filters-open").click()],
    ["/en/tours/el-jem-kairouan-day", async (p) => p.getByTestId("mobile-booking-open-btn").click()],
    ["/en/circuits/three-day-grand-sahara-tozeur-oases-circuit", async (p) => p.getByTestId("circuit-request-mobile").click()],
    ["/en", async (p) => p.locator('[aria-controls="mobile-nav-drawer"]').click()],
  ];
  for (const [path, openPopup] of popups) {
    test(`${path}: a finger moves the popup up and down only`, async ({ page }) => {
      await open(page, path);
      await openPopup(page);
      const body = page.getByTestId("popup-body").filter({ visible: true });
      await expect(body).toBeVisible();
      await page.waitForTimeout(400);
      // Safari gives some fields a width of their own. A field wider than the
      // popup must still not let the finger drag the popup sideways.
      await body.evaluate((el) => {
        const wide = document.createElement("div");
        wide.style.cssText = "width:900px;height:20px";
        el.prepend(wide);
      });
      const box = (await body.boundingBox())!;
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Input.synthesizeScrollGesture", {
        x: box.x + box.width / 2,
        y: box.y + box.height / 2,
        xDistance: -160,
        yDistance: 0,
        gestureSourceType: "touch",
      });
      expect(await body.evaluate((el) => el.scrollLeft)).toBe(0);
      expect(await page.evaluate(() => window.scrollX)).toBe(0);
    });

    test(`${path}: every field fits the popup`, async ({ page }) => {
      await open(page, path);
      await openPopup(page);
      const body = page.getByTestId("popup-body").filter({ visible: true });
      await expect(body).toBeVisible();
      await page.waitForTimeout(400);
      const fit = await body.evaluate((el) => ({
        over: el.scrollWidth - el.clientWidth,
        // Columns that can never grow past the popup, whatever stands in them.
        auto: [...el.querySelectorAll(".grid")].filter(
          (g) => getComputedStyle(g).gridAutoColumns === "auto",
        ).length,
      }));
      expect(fit).toEqual({ over: 0, auto: 0 });
    });
  }
});

test.describe("home: every choice is on the screen without a swipe", () => {
  test("the towns of the packages", async ({ page }) => {
    await open(page, "/en");
    await expectAllOnScreen(page.getByTestId("package-towns").getByRole("button"), 7);
  });

  test("the kinds of day", async ({ page }) => {
    await open(page, "/en");
    await expectAllOnScreen(page.getByTestId("theme-rail-list").getByRole("link"), 8);
  });

  test("the seasons, the present one first and marked", async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-22T09:00:00Z") });
    await open(page, "/en");
    const tabs = page.locator('[data-testid^="season-tab-"]');
    await expectAllOnScreen(tabs, 5);
    await expect(tabs.first()).toHaveAttribute("data-testid", "season-tab-winter");
    await expect(tabs.first()).toContainText(/now/i);
    await expect(tabs.first()).toHaveAttribute("aria-pressed", "true");
  });

  test("the regions of the guide and the hours back at the hotel", async ({ page }) => {
    await open(page, "/en");
    for (const id of ["home-guide-regions", "home-return-by"]) {
      const group = page.getByTestId(id);
      if ((await group.count()) === 0) continue;
      const over = await group.evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(over, id).toBeLessThanOrEqual(0);
    }
  });

  test("a shelf of cards says how many there are and moves with an arrow", async ({ page }) => {
    await open(page, "/en");
    const shelf = page.getByTestId("home-packages");
    const count = shelf.getByTestId("shelf-count");
    await expect(count).toHaveText("1 / 3");
    await shelf.getByTestId("shelf-next").click();
    await expect(count).toHaveText("2 / 3");
    await shelf.getByTestId("shelf-prev").click();
    await expect(count).toHaveText("1 / 3");
    await expect(shelf.getByTestId("shelf-prev")).toBeDisabled();
  });
});

test("the price list is gone from the menu, the footer and the site", async ({ page }) => {
  await open(page, "/bs/tours");
  await expect(page.locator('a[href*="price-list"]')).toHaveCount(0);
  await page.locator('[aria-controls="mobile-nav-drawer"]').click();
  await expect(page.locator("#mobile-nav-drawer")).toBeVisible();
  await expect(page.locator('a[href*="price-list"]')).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(/cjenovnik/i);
  // An old link lands on the excursions of the same town.
  await page.goto("/bs/price-list?region=sousse&hotel=x");
  await expect(page).toHaveURL(/\/bs\/tours\?city=sousse$/);
});
