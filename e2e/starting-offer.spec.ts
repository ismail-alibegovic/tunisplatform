import { expect, test } from "@playwright/test";
import { waitForInteractive } from "./helpers/ready";

// Starting-offer cleanup, 2026-12-21: removed offers and withdrawn packages, in every language.
const LOCALES = ["en", "pl", "fr", "de", "it", "bs"] as const;
const ADAYMORE = [
  "mediterranean-watersports-jetski-parasail-bay",
  "mahdia-traditional-fishing-cove-swim",
  "coastal-horseback-riding",
  "camel-caravan-sunset-experience",
  "sahel-buggy-offroad-olive-safari",
  "sahel-olive-groves-quad-safari",
  "quad-camel-coastal-hergla-combo",
];
const SUPPLIER = [
  "djerba-jet-ski-and-dolphin-search-t810818",
  "djerba-beach-and-trail-buggy-ride-t841243",
  "djerba-quad-tour-to-the-flamingo-peninsula-t814992",
  "half-day-djerba-quad-trails-t804712",
  "djerba-swincar-off-road-tour-t1048555",
  "djerba-horseback-ride-on-coastal-trails-t816473",
  "djerba-horse-and-camel-ride-t808314",
  "djerba-carriage-ride-and-seafood-lunch-t816321",
  "ksar-ghilane-sunset-with-quad-camel-and-dinner-t1336481",
];
const GONE = [...ADAYMORE, ...SUPPLIER];
const WITHDRAWN = ["family-getaway", "family-land-adventure"];
// Pages that list offers: their HTML (cards and the data behind search) names none of the removed ones.
const LISTINGS = ["", "/tours", "/packages", "/price-list", "/collections", "/collections/short-experiences", "/experiences/adventure-outdoor", "/destinations/djerba", "/map-data"];

for (const lang of LOCALES) {
  test(`${lang}: removed offers and withdrawn packages are gone`, async ({ request }) => {
    for (const slug of [...GONE, "seven-day-sahara-camel-expedition"]) {
      const path = slug.startsWith("seven-day") ? "circuits" : "tours";
      expect((await request.get(`/${lang}/${path}/${slug}`)).status(), slug).toBe(404);
    }
    for (const slug of WITHDRAWN) {
      expect((await request.get(`/${lang}/packages/${slug}`)).status(), slug).toBe(404);
    }
    for (const page of LISTINGS) {
      const response = await request.get(`/${lang}${page}`);
      expect(response.status(), page).toBe(200);
      const body = await response.text();
      for (const slug of [...GONE, ...WITHDRAWN]) expect(body.includes(slug), `${lang}${page}: ${slug}`).toBe(false);
    }
  });
}

test("a removed offer's address shows the standard not-found page", async ({ page }) => {
  const response = await page.goto("/bs/tours/camel-caravan-sunset-experience");
  expect(response?.status()).toBe(404);
  await expect(page.locator("body")).toContainText(/404|not be found|could not be found/i);
});

test("saved offers, comparison, planner and an old booking still open with removed offers in storage", async ({ page }) => {
  const errors: string[] = [];
  // WebKit reports prefetches cut short by the next navigation; they are not app errors.
  page.on("pageerror", (error) => {
    if (!/_rsc=|^Load failed$/.test(error.message)) errors.push(error.message);
  });

  await page.goto("/en/booking/manage");
  await waitForInteractive(page);
  const reference = await page.evaluate(
    ({ removed }) => {
      const date = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
      const plan = {
        start: date, end: date, city: "monastir", adults: 4, children: 0, tier: "standard", hotel: "", pickupId: "",
        trips: [
          { slug: removed, date, city: "monastir" },
          { slug: "friguia-animal-park-family-safari", date, city: "monastir" },
        ],
        places: [], freeDates: [], package: "family-getaway",
      };
      localStorage.setItem("adaymore_saved_tour_slugs_v1", JSON.stringify([removed, "el-jem-roman-amphitheatre-half-day"]));
      localStorage.setItem("adaymore_compare_tour_slugs_v1", JSON.stringify([removed, "el-jem-roman-amphitheatre-half-day"]));
      localStorage.setItem("adaymore_recent_tour_slugs_v1", JSON.stringify([removed]));
      localStorage.setItem("adaymore_trip_draft_v1", JSON.stringify(plan));
      localStorage.setItem(
        "adaymore_saved_plans_v1",
        JSON.stringify([{ ...plan, id: "plan-old", name: "Old family plan", savedAt: new Date().toISOString() }]),
      );
      const bookings = JSON.parse(localStorage.getItem("adaymore_bookings_v1") ?? "[]");
      const old = {
        ...bookings[0],
        id: "booking-old-camel",
        reference: "ADM-2026-OLD01",
        tourSlug: removed,
        tourTitle: "Camel Caravan Sunset Experience",
        isDemoSeed: false,
      };
      localStorage.setItem("adaymore_bookings_v1", JSON.stringify([...bookings, old]));
      return old.reference;
    },
    { removed: "camel-caravan-sunset-experience" },
  );

  for (const lang of ["en", "bs"]) {
    await page.goto(`/${lang}/booking/confirmation/${reference}`);
    await waitForInteractive(page);
    await expect(page.locator("main")).toContainText("Camel Caravan Sunset Experience");
    await expect(page.locator("main")).toContainText(reference);
  }

  for (const path of ["/en/saved", "/en/compare", "/en/build-your-trip"]) {
    await page.goto(path);
    await waitForInteractive(page);
    // Compare writes its list into the address; let that settle before moving on.
    await page.waitForLoadState("networkidle");
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator(`main a[href*="camel-caravan-sunset-experience"]`)).toHaveCount(0);
  }
  await page.goto("/en/saved");
  await waitForInteractive(page);
  await expect(page.locator("main")).toContainText(/Roman Amphitheatre|El Jem/i);
  expect(errors).toEqual([]);
});
