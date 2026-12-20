import { expect, test, type Page } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

const NAMES = {
  en: "English",
  pl: "Polski",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  bs: "Bosanski",
} as const;

const menu = (page: Page) => page.getByTestId("lang-switcher-desktop");
const trigger = (page: Page) => page.getByTestId("lang-switcher-desktop-button");

test.describe("Compact language selector", () => {
  test("shows a globe, the current code and a menu of six native names", async ({ page }) => {
    await page.goto("/de/tours");
    await waitForInteractive(page);
    await expect(trigger(page)).toContainText("DE");
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "false");
    await expect(trigger(page)).toHaveAttribute("aria-haspopup", "menu");

    await trigger(page).click();
    await expect(trigger(page)).toHaveAttribute("aria-expanded", "true");
    const items = menu(page).getByRole("menuitemradio");
    await expect(items).toHaveCount(6);
    for (const [code, name] of Object.entries(NAMES)) {
      const item = menu(page).getByRole("menuitemradio", { name });
      await expect(item).toHaveAttribute("lang", code);
      await expect(item).toHaveAttribute("aria-checked", code === "de" ? "true" : "false");
    }
    // The current language has focus when the menu opens.
    await expect(menu(page).getByRole("menuitemradio", { name: "Deutsch" })).toBeFocused();
  });

  test("works from the keyboard and closes on Escape, Tab and an outside click", async ({ page }) => {
    await page.goto("/en");
    await waitForInteractive(page);
    await trigger(page).focus();
    await page.keyboard.press("Enter");
    const english = menu(page).getByRole("menuitemradio", { name: "English" });
    await expect(english).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(menu(page).getByRole("menuitemradio", { name: "Polski" })).toBeFocused();
    await page.keyboard.press("End");
    await expect(menu(page).getByRole("menuitemradio", { name: "Bosanski" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(english).toBeFocused();
    await page.keyboard.press("i");
    await expect(menu(page).getByRole("menuitemradio", { name: "Italiano" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(menu(page).getByRole("menu")).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(menu(page).getByRole("menu")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(menu(page).getByRole("menu")).toHaveCount(0);

    await trigger(page).click();
    await expect(menu(page).getByRole("menu")).toBeVisible();
    await page.locator("main").first().click({ position: { x: 5, y: 5 } });
    await expect(menu(page).getByRole("menu")).toHaveCount(0);

    await trigger(page).focus();
    await page.keyboard.press("ArrowDown");
    await expect(english).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(menu(page).getByRole("menuitemradio", { name: "Polski" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.waitForURL(/\/pl$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  });

  test("keeps the page, filters, saved trips and the booking choices", async ({ page }) => {
    await page.goto("/en/tours/el-jem-kairouan-monastir-heritage");
    await waitForInteractive(page);
    await page.evaluate(() =>
      window.localStorage.setItem(
        "adaymore_saved_tour_slugs_v1",
        JSON.stringify(["el-jem-kairouan-monastir-heritage"]),
      ),
    );
    const visible = (id: string) => page.locator(`[data-testid="${id}"]:visible`).first();
    await visible("adults-increment").click();
    await expect(visible("adults-count")).toHaveText("3");
    const price = (await visible("booking-total-price").textContent())?.trim();

    await trigger(page).click();
    await menu(page).getByRole("menuitemradio", { name: "Français" }).click();
    await page.waitForURL(/\/fr\/tours\/el-jem-kairouan-monastir-heritage\?.*adults=3/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(visible("adults-count")).toHaveText("3");
    // Same amount, written the French way.
    const digits = (text: string | null | undefined) => (text ?? "").replace(/\D/g, "");
    await expect.poll(async () => digits(await visible("booking-total-price").textContent())).toBe(digits(price));
    expect(
      await page.evaluate(() => window.localStorage.getItem("adaymore_saved_tour_slugs_v1")),
    ).toBe(JSON.stringify(["el-jem-kairouan-monastir-heritage"]));

    await page.goto("/en/tours?city=sousse&duration=full-day");
    await waitForInteractive(page);
    await trigger(page).click();
    await menu(page).getByRole("menuitemradio", { name: "Italiano" }).click();
    await page.waitForURL((url) => url.pathname === "/it/tours" && url.searchParams.get("city") === "sousse" && url.searchParams.get("duration") === "full-day");

    // The choice is remembered on the next visit to the bare address.
    await page.goto("/");
    await page.waitForURL(/\/it(\/|$)/);
  });

  test("on a phone, switching language keeps the filters and the menu stays reachable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/en/tours?city=sousse&duration=full-day");
    await waitForInteractive(page);
    await trigger(page).click();
    await menu(page).getByRole("menuitemradio", { name: "Deutsch" }).click();
    await page.waitForURL((url) => url.pathname === "/de/tours" && url.searchParams.get("city") === "sousse" && url.searchParams.get("duration") === "full-day");
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test("fits a phone header without overflow and stays one line in every language", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });
    for (const code of Object.keys(NAMES)) {
      await page.goto(`/${code}`);
      await waitForInteractive(page);
      await expect(trigger(page)).toBeVisible();
      await expect(trigger(page)).toContainText(code.toUpperCase());
      const size = async () => {
        const box = await trigger(page).boundingBox();
        return box ? Math.max(box.height - 48, box.width - 90) : Infinity;
      };
      // 48px tall and 90px wide at most: a compact control.
      await expect.poll(size).toBeLessThanOrEqual(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
      // Every header control stays on screen, in the longest languages too.
      const rightmost = await page.evaluate(() =>
        Math.max(
          ...[...document.querySelectorAll("header a, header button")].map((el) => {
            const r = el.getBoundingClientRect();
            return r.width && r.top < 60 ? r.right : 0;
          }),
        ),
      );
      expect(rightmost).toBeLessThanOrEqual(360);
      await trigger(page).click();
      const list = menu(page).getByRole("menu");
      await expect(list).toBeVisible();
      const listBox = await list.boundingBox();
      expect(listBox!.x).toBeGreaterThanOrEqual(0);
      expect(listBox!.x + listBox!.width).toBeLessThanOrEqual(360);
      await page.keyboard.press("Escape");
    }
  });
});
