import { expect, test } from "@playwright/test";
import inventory from "../data/supplier-inventory.json";
import { waitForInteractive } from "./helpers/ready";

const DJERBA = [
  "djerba-crocodile-park-heritage-museum",
  "djerba-hidden-gems-half-day",
  "djerba-cultural-and-berber-heritage-day",
  "djerba-ksar-ghilane-matmata-jeep-day",
  "djerba-tataouine-chenini-berber-villages-day",
  "djerba-south-tunisia-two-day",
  "djerba-tozeur-matmata-douz-two-day",
  "djerba-douz-matmata-toujane-jeep-day",
  "djerba-matmata-toujane-berber-day",
  "djerba-houmt-souk-night-walk-street-food",
  "djerba-guellala-pottery-museum-sunset",
  "djerba-lac-sale-douiret-berber-day",
  "djerba-sahara-camp-overnight-4x4",
  "djerba-ksar-ghilane-sunset-4x4",
  "djerba-tataouine-chenini-half-day",
  "djerba-tataouine-chenini-sunset-dinner",
  "djerba-three-deserts-tataouine-day",
  "djerba-star-wars-tataouine-matmata-private",
  "djerba-ksar-ghilane-hallouf-camel-day",
  "djerba-ksar-ghilane-oasis-dinner-4x4-day",
  "djerba-tataouine-and-island-highlights-day",
  "djerba-home-cooking-class",
];
const sourcedDjerba = inventory.listings.filter((entry) => entry.cards && entry.departsFrom.includes("Djerba"));
const directPaths = sourcedDjerba.flatMap((entry) => Array<string>(entry.cards).fill(`/tours/adaymore-${entry.id.slice(1)}`));
/** Three days: listed on the Djerba page and among the circuits. */
const CIRCUITS = ["djerba-star-wars-three-day-circuit", "djerba-desert-camps-three-day-circuit"];

test.describe("Djerba island hub", () => {
  for (const lang of ["en", "pl"]) {
    test(`Djerba lists every excursion from the island (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/tours?city=djerba`);
      const cards = page.getByTestId("catalogue-results-grid").getByTestId("supplier-tour");
      await expect(cards).toHaveCount(directPaths.length);
      expect((await cards.evaluateAll((all) => all.map((a) => a.getAttribute("href")))).sort())
        .toEqual(directPaths.map((path) => `/${lang}${path}`).sort());
      await expect(page.locator("main")).toContainText(/buggy|quad/i);
    });

    test(`the Djerba page and a Djerba excursion show valid pricing, never EUR 0 (${lang})`, async ({ page }) => {
      const hub = await page.goto(`/${lang}/destinations/djerba`);
      expect(hub?.status()).toBe(200);
      await expect(page.locator("h1")).toContainText(lang === "pl" ? "Dżerba" : "Djerba");

      const tour = await page.goto(`/${lang}/tours/${DJERBA[1]}`);
      expect(tour?.status()).toBe(200);
      await expect(page.locator("main")).toContainText(/€25|25\s*€|EUR\s*25/);
      await expect(page.locator("main")).not.toContainText(/€\s?0(?![\d,.])|EUR\s?0(?![\d,.])/);
    });
  }

  for (const lang of ["en", "bs"]) {
    test(`the Djerba page shows the whole offer in groups, and its counts match the cards (${lang})`, async ({ page }) => {
      await page.goto(`/${lang}/destinations/djerba`);
      await waitForInteractive(page);
      const total = await page.getByTestId("dest-results").locator("article").count();
      await expect(page.getByTestId("dest-tours-count")).toContainText(String(total));
      const seen: string[] = [];
      for (const [group, size] of [["island", 6], ["days", 13], ["journeys", 5]] as const) {
        const section = page.getByTestId(`dest-group-${group}`);
        const rendered = await section.locator("article").count();
        expect(rendered).toBeGreaterThanOrEqual(size);
        await expect(page.getByTestId(`dest-group-count-${group}`)).toHaveText(String(rendered));
        await expect(page.getByTestId("dest-jump").locator(`a[href="#dest-${group}"]`)).toContainText(String(rendered));
        const links = section.getByTestId("supplier-tour");
        seen.push(...(await links.evaluateAll((all) => all.map((a) => a.getAttribute("href")!.split("?")[0]))));
      }
      expect(seen.sort()).toEqual(directPaths.map((path) => `/${lang}${path}`).sort());

      // The cards are already visible in the existing groups; packages still expand here.
      await expect(page).toHaveURL(new RegExp(`/${lang}/destinations/djerba`));
      await page.getByTestId("dest-packages-show-all").click();
      const packages = page.getByTestId("dest-packages-list").locator("article");
      await expect(packages).toHaveCount(7);
      for (const card of await packages.all()) await expect(card.locator("a")).toHaveCount(1);
    });
  }

  test("the page filter hides empty groups and never leaves a wrong count", async ({ page }) => {
    await page.goto("/en/destinations/djerba");
    await waitForInteractive(page);
    await page.getByTestId("dest-duration").selectOption("two-day");
    const visible = page.getByTestId("dest-results").locator("article");
    const expected = sourcedDjerba.filter((entry) => entry.duration === "2 days").length;
    await expect(visible).toHaveCount(expected);
    await expect(page.getByTestId("dest-tours-count")).toContainText(String(expected));
  });

  test("three-day tours from Djerba are found among the circuits by their start", async ({ page }) => {
    await page.goto("/en/circuits?from=djerba");
    await waitForInteractive(page);
    await expect(page.getByTestId("circuits-list").locator("[data-testid^='circuit-card-']")).toHaveCount(CIRCUITS.length);
    for (const slug of CIRCUITS) await expect(page.getByTestId(`circuit-card-${slug}`)).toBeVisible();
  });

  test("no Djerba tour promises an hour, and El Jem is no stop of the Sahara Express", async ({ page }) => {
    for (const path of [`/tours/${DJERBA[0]}`, `/tours/${DJERBA[3]}`, `/circuits/${CIRCUITS[0]}`]) {
      await page.goto(`/en${path}`);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator("main"), path).not.toContainText(/\b\d{1,2}:\d{2}\b/);
    }
    await page.goto("/en/tours/two-day-sahara-express");
    await expect(page.locator("main")).toContainText("A stop at the amphitheatre is not confirmed yet");
  });

  test("the operator's two Djerba prices are shown per adult", async ({ page }) => {
    for (const [slug, price] of [
      ["djerba-crocodile-park-heritage-museum", "€45"],
      ["djerba-cultural-and-berber-heritage-day", "€35"],
    ]) {
      await page.goto(`/en/tours/${slug}`);
      await expect(page.locator("main"), slug).toContainText(price);
    }
    await expect(page.locator("main")).not.toContainText(/private (transport|vehicle|driver)/i);
  });

  test("mainland catalogues never offer a Djerba excursion", async ({ page }) => {
    for (const city of ["monastir", "sousse", "hammamet", "tunis", "mahdia", "port-el-kantaoui"]) {
      await page.goto(`/en/tours?city=${city}`);
      await expect(page.getByTestId("catalogue-results-grid").locator("article").first()).toBeVisible();
      for (const slug of DJERBA) {
        await expect(page.locator(`main a[href*="${slug}"]`), `${city}: ${slug}`).toHaveCount(0);
      }
    }
  });

  test("the planner refuses a Djerba excursion for a mainland stay", async ({ page }) => {
    await page.goto(`/en/build-your-trip?city=monastir&tours=${DJERBA[0]}`);
    await waitForInteractive(page);
    const conflict = page.getByTestId(`tb-item-conflict-${DJERBA[0]}`);
    await expect(conflict).toBeVisible();
    await expect(conflict).toContainText(/Djerba/);
    await expect(conflict).toContainText(/mainland/i);
  });

  test("a Djerba stay plans a Djerba excursion without the island warning", async ({ page }) => {
    await page.goto(`/en/build-your-trip?city=djerba&tours=${DJERBA[0]}`);
    await waitForInteractive(page);
    await expect(page.getByTestId(`tb-item-${DJERBA[0]}`)).toBeVisible();
    await expect(page.getByTestId(`tb-item-conflict-${DJERBA[0]}`).filter({ hasText: /mainland/i })).toHaveCount(0);
  });
});
