import { expect, test, type Page } from "@playwright/test";
import excursions from "../data/excursions.json";
import { showWholeList } from "./helpers/ready";

const circuits = excursions.filter((tour) => tour.durationDays >= 3);
const SEVEN = "seven-day-north-to-south-grand-circuit";
const [A, B, C, D] = circuits.map(({ slug }) => slug);
const sevenTitle = circuits.find(({ slug }) => slug === SEVEN)!.title;
const saveSeven = (page: Page) =>
  page.getByRole("button", { name: `Save ${sevenTitle} to wishlist`, exact: true });

const noSideScroll = async (page: Page) => {
  const { scroll, width } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    width: window.innerWidth,
  }));
  expect(scroll).toBeLessThanOrEqual(width);
};

test.describe("Saved circuits", () => {
  test("a circuit saved from its card and its page stays saved in both languages", async ({ page }) => {
    await page.goto("/en/circuits");
    await showWholeList(page, "circuits-show-more");
    const card = page.getByTestId(`circuit-card-${A}`);
    await card.getByRole("button", { name: /^Save/ }).click();
    // Saving does not open the circuit behind the button.
    await expect(page).toHaveURL(/\/en\/circuits$/);
    await expect(card.getByRole("button", { name: /^Remove/ })).toHaveAttribute("aria-pressed", "true");

    await page.goto(`/en/circuits/${SEVEN}`);
    await saveSeven(page).click();

    await page.goto("/en/saved");
    const section = page.getByTestId("saved-circuits");
    await expect(section).toBeVisible();
    await expect(section.locator("li[data-testid^='saved-circuit-']")).toHaveCount(2);
    await expect(page.getByTestId("saved-circuits-count")).toContainText("2 circuits");

    // Same list after switching language and reloading.
    await page.goto("/pl/saved");
    await page.reload();
    await expect(page.getByTestId("saved-circuits")).toContainText("Zapisane objazdy");
    await expect(page.getByTestId(`saved-circuit-${SEVEN}`)).toBeVisible();

    await page.getByTestId(`saved-circuit-remove-${SEVEN}`).click();
    await expect(page.getByTestId(`saved-circuit-${SEVEN}`)).toHaveCount(0);
    await expect(page.getByTestId(`saved-circuit-${A}`)).toBeVisible();
  });

  test("saved circuits are counted in the phone tab bar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/en/circuits/${SEVEN}`);
    await saveSeven(page).click();
    await page.goto("/en/tours");
    const tab = page.getByTestId("tab-saved");
    await expect(tab).toHaveAttribute("aria-label", /1/);
    await tab.click();
    await expect(page).toHaveURL(/\/en\/saved/);
    await expect(page.getByTestId(`saved-circuit-${SEVEN}`)).toBeVisible();
  });
});

test.describe("Comparing circuits", () => {
  test("up to three circuits, apart from the excursion list", async ({ page }) => {
    await page.goto("/en/circuits");
    await showWholeList(page, "circuits-show-more");
    for (const slug of [A, B, C]) {
      await page.getByTestId(`compare-toggle-${slug}`).click();
    }
    await expect(page).toHaveURL(/\/en\/circuits$/);
    await expect(page.getByTestId("compare-tray")).toContainText("3 of 3 routes");
    await page.getByTestId(`compare-toggle-${D}`).click();
    await expect(page.getByTestId(`compare-toggle-${D}`)).toHaveAttribute("aria-pressed", "false");

    await page.getByTestId("compare-open").click();
    await expect(page).toHaveURL(/compare\?kind=circuits&circuits=/);
    await expect(page.locator("[data-testid^='compare-column-']")).toHaveCount(3);
    await expect(page.getByTestId("compare-kind-circuits")).toHaveAttribute("aria-current", "page");
    for (const row of ["adult", "child", "tiers", "length", "start", "departs", "season", "places", "sights", "nights", "transport", "included", "excluded"]) {
      await expect(page.getByTestId(`compare-row-${row}`)).toBeVisible();
    }
    await expect(page.getByTestId("compare-row-nights")).toContainText(/Night 1:/);
    await expect(page.getByTestId("circuit-compare-notice")).toContainText(/operator/);
    await expect(page.getByTestId(`compare-customise-${A}`)).toBeVisible();

    // The excursion comparison is untouched by it.
    await page.getByTestId("compare-kind-tours").click();
    await expect(page.locator("[data-testid^='compare-column-']")).toHaveCount(0);

    // Removing one keeps the rest, also after a reload.
    await page.goto("/en/compare?kind=circuits");
    await expect(page).toHaveURL(/circuits=/);
    await page.getByTestId(`compare-remove-${B}`).click();
    await expect(page.locator("[data-testid^='compare-column-']")).toHaveCount(2);
    await page.reload();
    await expect(page.locator("[data-testid^='compare-column-']")).toHaveCount(2);
  });

  for (const lang of ["en", "pl"]) {
    test(`a shared comparison reads on a phone (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      await page.goto(`/${lang}/compare?kind=circuits&circuits=${A},${SEVEN}`);
      await expect(page.locator("[data-testid^='compare-column-']")).toHaveCount(2);
      await expect(page.getByTestId("compare-row-adult")).toBeVisible();
      await noSideScroll(page);
    });
  }

  test("a circuit page links to the comparison once two are picked", async ({ page }) => {
    await page.goto(`/en/circuits/${SEVEN}`);
    await page.getByTestId(`compare-toggle-${SEVEN}`).click();
    await expect(page.getByTestId("circuit-compare-open")).toHaveCount(0);
    await page.goto(`/en/circuits/${A}`);
    await page.getByTestId(`compare-toggle-${A}`).click();
    await page.getByTestId("circuit-compare-open").click();
    await expect(page.locator("[data-testid^='compare-column-']")).toHaveCount(2);
  });

  test("an empty circuit comparison says what to do", async ({ page }) => {
    await page.goto("/pl/compare?kind=circuits");
    await expect(page.getByRole("heading", { name: "Nie ma jeszcze tras do porównania" })).toBeVisible();
  });
});

test.describe("Customize this journey", () => {
  test("the circuit's choices come along and changes are summed up", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/en/circuits/${SEVEN}`);
    await page.getByTestId("panel-tier-vip").click();
    await page.getByTestId("circuit-personalise").click();
    await expect(page).toHaveURL(new RegExp(`circuit=${SEVEN}.*format=vip`));
    await expect(page.getByTestId("journey-based-on")).toBeVisible();
    await expect(page.getByTestId("journey-days")).toHaveValue("7");

    const stops = page.getByTestId("journey-stops").getByRole("button");
    expect(await stops.count()).toBeGreaterThan(3);
    await stops.first().click();
    await expect(stops.first()).toHaveAttribute("aria-pressed", "false");

    await page.getByTestId("journey-days").fill("5");
    await expect(page.getByTestId("journey-fit-shorter")).toContainText("7 days");
    const summary = page.getByTestId("journey-summary");
    await expect(summary).toContainText("7 → 5 days");
    await expect(summary).toContainText("1 stop skipped");
    await expect(summary).toContainText("VIP");
    await expect(summary).toContainText("–");
  });

  test("dates on top of the hotel day plan are pointed out", async ({ page }) => {
    await page.goto("/en/tailor-made");
    const day = await page.evaluate(() => {
      const date = new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10);
      localStorage.setItem(
        "adaymore_trip_draft_v1",
        JSON.stringify({
          start: date, end: date, city: "sousse", adults: 2, children: 0,
          tier: "standard", hotel: "", pickupId: "",
          trips: [{ slug: "el-jem-kairouan-monastir-heritage", date, city: "sousse" }],
          places: [], freeDates: [],
        }),
      );
      return date;
    });
    await page.reload();
    await page.locator("#journey-date").fill(day);
    await expect(page.getByTestId("journey-fit-plan")).toBeVisible();
  });

  test("too many places for the days are pointed out, without blocking", async ({ page }) => {
    await page.goto("/en/tailor-made?days=3#request");
    await page.getByTestId("journey-next").click();
    for (const region of ["tunis", "north", "sahel", "dunes", "ksour"]) {
      await page.getByTestId(`journey-region-${region}`).click();
    }
    await expect(page.getByTestId("journey-fit-crowded")).toBeVisible();
    await page.getByTestId("journey-next").click();
    await expect(page.getByTestId("journey-step-3")).toBeVisible();
  });
});

test.describe("Maps without their background", () => {
  for (const path of ["/en/map", "/pl/map", "/en/destinations/sousse"]) {
    test(`the page still works when map tiles fail (${path})`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.route(/tile\.openstreetmap\.org/, (route) => route.abort());
      await page.goto(path);
      // Some maps are only built once they come near the screen.
      const map = page.locator(".leaflet-container").first();
      for (let i = 0; i < 30 && !(await map.count()); i += 1) {
        await page.evaluate(() => window.scrollBy(0, 600));
        await page.waitForTimeout(150);
      }
      await map.scrollIntoViewIfNeeded();
      const status = page.getByTestId("map-tile-status").first();
      await expect(status).toHaveAttribute("data-state", "offline", { timeout: 15_000 });
      await expect(status).toContainText(path.startsWith("/pl") ? /Tło mapy/ : /map background/);
      await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test("a slow map shows it is loading", async ({ page }) => {
    await page.route(/tile\.openstreetmap\.org/, () => {
      /* never answered */
    });
    await page.goto("/en/map");
    await expect(page.getByTestId("map-tile-status").first()).toHaveAttribute("data-state", "loading");
  });
});

test.describe("Same page on the server and in the browser", () => {
  // Safari wrote Polish month initials in lower case while the server wrote
  // capitals, so React threw the page away and drew it again (error 418).
  for (const path of ["/pl/tours/two-day-sahara-express", `/pl/circuits/${SEVEN}`, "/en/sahara"]) {
    test(`no hydration error on ${path}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(errors.filter((m) => /#418|#423|#425|hydrat/i.test(m))).toEqual([]);
    });
  }
});
