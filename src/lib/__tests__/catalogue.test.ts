import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { DJERBA_PRODUCT_SLUGS } from "@/lib/djerbaPricing";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { resolveBrandConfig } from "@/config/brand";
import {
  getActiveCountries,
  getAllCountries,
  getCountryBySlug,
  getRegionsForCountry,
} from "@/config/countries";
import {
  isDateAvailableForTour,
  isTourAvailableInSeason,
} from "@/lib/availability";
import {
  getAttractions,
  getDestinationDossiers,
  getExtendedCollections,
  getGuides,
  getMediaManifest,
  getRoadRoutes,
  getTourFaqs,
} from "@/lib/data";
import { getStartingPriceForTour } from "@/lib/pricing";
import { LocalBookingService } from "@/lib/services/bookingService";
import {
  getServerCatalogService,
  loadCatalogDatasetFromDisk,
} from "@/lib/services/catalogServer";
import { DEMO_SEED_BOOKINGS, migrateStoredBookings } from "@/lib/storage";
import {
  CollectionSchema,
  DEPARTURE_HUB_SLUGS,
  DepartureCitySchema,
  EXPERIENCE_CATEGORY_SLUGS,
  TourSchema,
} from "@/types/domain";

const ROOT = process.cwd();

async function readRawJson(relPath: string): Promise<unknown> {
  const raw = await readFile(path.join(ROOT, relPath), "utf8");
  return JSON.parse(raw) as unknown;
}

function parseClockMinutes(clock: string): number {
  const match = clock.match(/^(\d{1,2}):(\d{2})/);
  expect(match, `Invalid clock format: ${clock}`).not.toBeNull();
  return Number(match![1]) * 60 + Number(match![2]);
}

describe("catalogue data integrity & schema conformance", () => {
  it("validates excursions.json (78 tours: 62 excursions, 16 circuits), destinations.json (6 mainland towns + Djerba), and collections.json (15 collections)", async () => {
    const [rawTours, rawDestinations, rawCollections] = await Promise.all([
      readRawJson("data/excursions.json"),
      readRawJson("data/destinations.json"),
      readRawJson("data/collections.json"),
    ]);

    const tours = z.array(TourSchema).parse(rawTours);
    const destinations = z.array(DepartureCitySchema).parse(rawDestinations);
    const collections = z.array(CollectionSchema).parse(rawCollections);

    expect(tours).toHaveLength(78);
    expect(destinations).toHaveLength(7);
    expect(collections).toHaveLength(15);

    const dataset = await loadCatalogDatasetFromDisk();
    expect(dataset.tours).toHaveLength(78);
    expect(dataset.departureCities).toHaveLength(7);
    expect(dataset.collections).toHaveLength(15);
    expect(dataset.pickupLocations.length).toBeGreaterThanOrEqual(12);
    expect(tours.every((t) => t.countrySlug === "tunisia")).toBe(true);
    expect(destinations.every((d) => d.countrySlug === "tunisia")).toBe(true);
  });

  it("enforces 6 mainland towns plus the Djerba island hub, Monastir as primary (>= 19 excursions), Djerba only on its own products, and zero Zarzis", async () => {
    const catalog = await getServerCatalogService();
    const cities = catalog.getAllDepartureCities();
    const citySlugs = cities.map((c) => c.slug);

    expect(new Set(citySlugs)).toEqual(new Set(DEPARTURE_HUB_SLUGS));
    expect(cities.filter((c) => c.isPrimaryHub).map((c) => c.slug)).toEqual([
      "monastir",
    ]);

    const serialized = JSON.stringify(catalog.getAllTours()).toLowerCase();
    expect(serialized).not.toContain('"zarzis"');
    const fromDjerba = catalog.getToursByDepartureCity("djerba").map((t) => t.slug).sort();
    // Its circuits of three days and more are listed with the circuits.
    expect(fromDjerba).toEqual(DJERBA_PRODUCT_SLUGS.filter((slug) => !/three-day/.test(slug)).sort());

    const monastirTours = catalog.getToursByDepartureCity("monastir");
    expect(monastirTours.length).toBeGreaterThanOrEqual(19);

    const slugs = new Set(catalog.getAllTours().map((t) => t.slug));
    expect(slugs.size).toBe(62);
  });

  it("enforces exact duration vs departure/return time consistency across EVERY tour and departure option", async () => {
    const catalog = await getServerCatalogService();
    const tours = catalog.getAllTours();

    for (const tour of tours) {
      const primaryOption = tour.departureOptions.find(
        (opt) => opt.citySlug === tour.primaryDepartureCity,
      );
      expect(
        primaryOption,
        `Primary departure option missing on ${tour.slug}`,
      ).toBeDefined();

      expect(
        tour.durationHours,
        `${tour.slug}: top-level durationHours must match primary option`,
      ).toBeCloseTo(primaryOption!.schedule.durationHours, 2);

      // Verify first and last checkpoint illustrative times align with primary departure/return
      const firstCpTime = (tour.checkpoints[0].illustrativeTime ?? "").replace(/^~/, "");
      const lastCpTime = (tour.checkpoints[tour.checkpoints.length - 1].illustrativeTime ?? "").replace(/^~/, "");
      // No confirmed timetable: all of Djerba, and two trips taken from the supplier's list.
      const untimed =
        tour.primaryDepartureCity === "djerba" ||
        ["carthage-sidi-bou-said-at-dusk", "takrouna-zriba-el-oulia-lunch-day"].includes(tour.slug);
      if (untimed) {
        expect([firstCpTime, lastCpTime], tour.slug).toEqual(["", ""]);
        for (const { schedule } of tour.departureOptions) {
          expect([schedule.departureTime, schedule.returnTime], tour.slug).toEqual([undefined, undefined]);
        }
        continue;
      }
      const primaryReturnClock = primaryOption!.schedule.returnTime!.replace(
        /\s*\(\+\d+ days?\)\s*/i,
        "",
      );
      expect(firstCpTime, `${tour.slug} first checkpoint`).toBe(
        primaryOption!.schedule.departureTime,
      );
      expect(lastCpTime, `${tour.slug} last checkpoint`).toBe(
        primaryReturnClock,
      );

      for (const opt of tour.departureOptions) {
        expect(opt.schedule.durationDays).toBe(tour.durationDays);
        const depMin = parseClockMinutes(opt.schedule.departureTime!);
        const retMin = parseClockMinutes(opt.schedule.returnTime!);

        const expectedHours =
          opt.schedule.durationDays === 1
            ? ((retMin - depMin + 1440) % 1440 || 1440) / 60
            : (opt.schedule.durationDays - 1) * 24 + (retMin - depMin) / 60;

        expect(
          opt.schedule.durationHours,
          `${tour.slug} (${opt.citySlug}): ${opt.schedule.departureTime} -> ${opt.schedule.returnTime} should be ${expectedHours}h`,
        ).toBeCloseTo(expectedHours, 2);
      }
    }

    // Specific regression check for El Jem / Kairouan / Monastir (07:45 -> 17:15 = 9h 30m)
    const elJem = catalog.getTourBySlug("el-jem-kairouan-monastir-heritage")!;
    expect(elJem.durationHours).toBe(9.5);
    expect(elJem.durationLabel).toBe("Full-Day · 9h 30m");
  });

  it("removes all misleading source-verified claims and validates the 3 vetted sample-unconfirmed additions", async () => {
    const catalog = await getServerCatalogService();
    const tours = catalog.getAllTours();

    for (const tour of tours) {
      expect(tour.verificationStatus).not.toBe("source-verified");
      expect(tour.availableSeasons.length).toBeGreaterThanOrEqual(1);
      expect(tour.recommendedSeasons.length).toBeGreaterThanOrEqual(1);
      expect(tour.weatherDependency.note.length).toBeGreaterThan(5);
    }

    // The eco-farm now has the client's price (December 2026 revision).
    const expectedSampleSlugs = [
      "sahel-family-leisure-centre-session",
      "hammamet-medina-nabeul-korba-wetlands",
    ];

    for (const slug of expectedSampleSlugs) {
      const tour = catalog.getTourBySlug(slug);
      expect(tour, `Missing vetted sample tour: ${slug}`).toBeDefined();
      expect(tour!.confirmationStatus).toBe("sample-unconfirmed");
      expect(tour!.verificationStatus).toBe("requires-client-confirmation");
      expect(tour!.sourceUrls).toEqual([]);

      const startPrice = getStartingPriceForTour(tour!);
      expect(startPrice.isOnRequest).toBe(true);
      expect(startPrice.amount).toBeNull();
      expect(startPrice.priceScopeLabel).toBe("Price on request");

      for (const opt of tour!.departureOptions) {
        expect(opt.availability.instantConfirmation).toBe(false);
        for (const variant of opt.variants) {
          expect(variant.priceRule.basis).toBe("on-request");
        }
      }
    }
  });

  it("offers day trips and two-day Sahara trips across all five interests", async () => {
    const catalog = await getServerCatalogService();
    const tours = catalog.getAllTours();

    for (const category of EXPERIENCE_CATEGORY_SLUGS) {
      const catTours = tours.filter((t) => t.category === category);
      expect(catTours.length).toBeGreaterThanOrEqual(3);
    }

    for (const tour of tours) {
      expect(tour.durationDays).toBeGreaterThanOrEqual(1);
      expect(tour.durationDays).toBeLessThanOrEqual(2);
      if (tour.durationDays === 2) {
        expect(tour.category).toBe("sahara-desert");
      }
      const days = new Set(tour.checkpoints.map((cp) => cp.day));
      expect([...days].sort(), tour.slug).toEqual(
        Array.from({ length: tour.durationDays }, (_, i) => i + 1),
      );
    }
    const archived = (await loadCatalogDatasetFromDisk()).tours.filter(
      (tour) => tour.durationDays >= 3,
    );
    expect(archived).toHaveLength(16);
    expect(archived.map((tour) => catalog.getTourBySlug(tour.slug))).toEqual(
      Array(16).fill(undefined),
    );
  });

  it("verifies every tour has 3-8 distinct local .webp images that exist on disk and match media-manifest.json", async () => {
    const [catalog, manifest, dossiers] = await Promise.all([
      getServerCatalogService(),
      getMediaManifest(),
      getDestinationDossiers(),
    ]);
    const manifestIds = new Set(manifest.map((m) => m.id));

    for (const asset of manifest) {
      const diskPath = path.join(ROOT, "public", asset.path.replace(/^\//, ""));
      expect(existsSync(diskPath), `Missing image on disk: ${diskPath}`).toBe(
        true,
      );
    }

    for (const tour of catalog.getAllTours()) {
      // Three where no fourth authentic photo of the route exists yet; never a stand-in.
      expect(tour.images.length, tour.slug).toBeGreaterThanOrEqual(tour.primaryDepartureCity === "djerba" ? 3 : 4);
      expect(tour.images.length).toBeLessThanOrEqual(8);

      const uniqueIds = new Set(tour.images.map((img) => img.id));
      expect(uniqueIds.size).toBe(tour.images.length);

      for (const img of tour.images) {
        expect(img.src.startsWith("/images/")).toBe(true);
        expect(img.src.endsWith(".webp")).toBe(true);
        expect(manifestIds.has(img.id)).toBe(true);
        const diskPath = path.join(ROOT, "public", img.src.replace(/^\//, ""));
        expect(existsSync(diskPath), `Missing tour image: ${diskPath}`).toBe(
          true,
        );
      }

      for (const cp of tour.checkpoints) {
        if (cp.imageId) {
          expect(manifestIds.has(cp.imageId)).toBe(true);
        }
      }
    }

    for (const dossier of dossiers) {
      if (dossier.heroImageId) {
        expect(manifestIds.has(dossier.heroImageId)).toBe(true);
      }
      for (const gid of dossier.galleryImageIds) {
        expect(manifestIds.has(gid)).toBe(true);
      }
    }
  });

  it("verifies genuine Tunisia coordinates (lat 30..38, lng 7..12) across destinations, pickup zones, and checkpoints", async () => {
    const [catalog, dossiers] = await Promise.all([
      getServerCatalogService(),
      getDestinationDossiers(),
    ]);

    for (const city of catalog.getAllDepartureCities()) {
      const [lat, lng] = city.coordinates;
      expect(lat).toBeGreaterThanOrEqual(30);
      expect(lat).toBeLessThanOrEqual(38);
      expect(lng).toBeGreaterThanOrEqual(7);
      expect(lng).toBeLessThanOrEqual(12);
    }

    for (const dossier of dossiers) {
      for (const pickup of dossier.pickupZones) {
        if (pickup.coordinates) {
          const [lat, lng] = pickup.coordinates;
          expect(lat).toBeGreaterThanOrEqual(30);
          expect(lat).toBeLessThanOrEqual(38);
          expect(lng).toBeGreaterThanOrEqual(7);
          expect(lng).toBeLessThanOrEqual(12);
        }
      }
    }

    for (const tour of catalog.getAllTours()) {
      for (const cp of tour.checkpoints) {
        const [lat, lng] = cp.coordinates;
        expect(lat).toBeGreaterThanOrEqual(30);
        expect(lat).toBeLessThanOrEqual(38);
        expect(lng).toBeGreaterThanOrEqual(7);
        expect(lng).toBeLessThanOrEqual(12);
      }
    }
  });

  it("guarantees zero €0 prices, per-person and on-request rules, winter marine seasonality, and blackoutDates", async () => {
    const catalog = await getServerCatalogService();
    const tours = catalog.getAllTours();

    let onRequestCount = 0;
    let blackoutCount = 0;

    for (const tour of tours) {
      const faqs = await getTourFaqs(tour.slug);
      expect(faqs.length).toBeGreaterThanOrEqual(1);

      // Optional extras were withdrawn from sale: none may come back, and
      // no text may still offer one (English or Polish).
      expect(tour).not.toHaveProperty("optionalExtras");

      for (const opt of tour.departureOptions) {
        if (opt.availability.blackoutDates.length > 0) {
          blackoutCount += 1;
        }
        const validPickupIds = new Set(
          catalog.getPickupLocationsForCity(opt.citySlug).map((p) => p.id),
        );
        for (const pid of opt.pickupLocationIds) {
          expect(validPickupIds.has(pid)).toBe(true);
        }

        for (const variant of opt.variants) {
          const rule = variant.priceRule;
          if (rule.basis === "on-request") {
            onRequestCount += 1;
            expect(rule.adultPrice).toBeNull();
            expect(rule.childPrice).toBeNull();
          } else {
            expect(rule.basis).toBe("per-person");
            expect(rule.adultPrice).toBeGreaterThan(0);
            if (rule.childPrice !== null) {
              expect(rule.childPrice).toBeGreaterThan(0);
            }
          }
        }
      }
    }

    expect(onRequestCount).toBeGreaterThanOrEqual(4);
    expect(blackoutCount).toBeGreaterThanOrEqual(1);

    // The yacht day was removed by the client in the December 2026 revision.
    expect(catalog.getTourBySlug("private-mediterranean-yacht-charter")).toBeUndefined();

    // On-request tour starting price must return isOnRequest=true and null amount (never 0)
    const starlightTour = catalog.getTourBySlug(
      "two-day-private-desert-camp-starlight",
    );
    expect(starlightTour).toBeDefined();
    const startPrice = getStartingPriceForTour(starlightTour!, "monastir");
    expect(startPrice.isOnRequest).toBe(true);
    expect(startPrice.amount).toBeNull();

    // Blackout date & winter out-of-season validation on Kuriat Islands Sea Escape
    const kuriatTour = catalog.getTourBySlug("kuriat-islands-sea-escape")!;
    const refMay = new Date(2026, 4, 1, 9, 0, 0);
    const blockedRes = isDateAvailableForTour(
      kuriatTour,
      "2026-06-25",
      "monastir",
      refMay,
    );
    expect(blockedRes.available).toBe(false);
    expect(blockedRes.code).toBe("BLACKOUT_DATE");
    expect(blockedRes.status).toBe("no-scheduled-departure");

    const refJan = new Date(2026, 0, 5, 9, 0, 0);
    const winterRes = isDateAvailableForTour(
      kuriatTour,
      "2026-01-15",
      "monastir",
      refJan,
    );
    expect(winterRes.available).toBe(false);
    expect(winterRes.status).toBe("out-of-season");
    expect(winterRes.statusLabel).toBe("Not operating in this season");
    expect(isTourAvailableInSeason(kuriatTour, "winter")).toBe(false);
    expect(isTourAvailableInSeason(kuriatTour, "summer")).toBe(true);
  });

  it("validates all 14 public collections including Short Experiences, Summer in Tunisia, Tunisia Beyond Summer, The VIP Collection, and Perfect for Your Hotel Holiday", async () => {
    const [catalog, extendedCollections] = await Promise.all([
      getServerCatalogService(),
      getExtendedCollections(),
    ]);

    const expectedSlugs = [
      "short-experiences",
      "summer-in-tunisia",
      "tunisia-beyond-summer",
      "into-the-sahara",
      "mediterranean-escapes",
      "through-the-centuries",
      "authentic-tunisia",
      "family-adventures",
      "adventure-seekers",
      "the-vip-collection",
      "perfect-for-your-hotel-holiday",
      "best-of-monastir",
      "tunisia-essentials",
      "culinary-artisan-tunisia",
    ];

    expect(extendedCollections.map((c) => c.slug).sort()).toEqual(
      [...expectedSlugs].sort(),
    );

    const summerCol = extendedCollections.find(
      (c) => c.slug === "summer-in-tunisia",
    )!;
    expect(summerCol.seasonFocus).toEqual(["summer"]);
    expect(summerCol.filteredToursHref).toBe("/summer");

    const beyondSummerCol = extendedCollections.find(
      (c) => c.slug === "tunisia-beyond-summer",
    )!;
    expect(beyondSummerCol.seasonFocus).toEqual(["autumn", "winter", "spring"]);
    expect(beyondSummerCol.filteredToursHref).toBe("/tours?season=autumn");

    for (const col of extendedCollections) {
      for (const item of col.items) {
        expect(
          catalog.getTourBySlug(item.tourSlug),
          `Collection ${col.slug} references missing tour ${item.tourSlug}`,
        ).toBeDefined();
      }
    }
  });

  it("validates adaymore brandConfig, country hierarchy, and ADM-2026-* / legacy TNY-2026-* booking lookup", async () => {
    const cfg = resolveBrandConfig("adaymore");
    expect(cfg.name).toBe("adaymore");
    expect(cfg.domain).toBe("adaymore.com");
    expect(cfg.tagline).toBe("Make more of every day.");
    expect(cfg.supportPhone).toBeNull();
    expect(cfg.supportEmail).toBeNull();
    expect(cfg.whatsappNumber).toBeNull();
    expect(cfg.hasConfiguredContact).toBe(false);
    expect(cfg.demoContactNotice.length).toBeGreaterThan(10);
    expect(cfg.workingBrandNote.toLowerCase()).not.toContain("tunaya");

    const activeCountries = getActiveCountries();
    expect(activeCountries).toHaveLength(1);
    expect(activeCountries[0].slug).toBe("tunisia");
    expect(getAllCountries().some((c) => c.status === "planned")).toBe(true);
    expect(getCountryBySlug("tunisia")?.regionSlugs).toEqual(
      Array.from(DEPARTURE_HUB_SLUGS),
    );
    expect(getRegionsForCountry("tunisia")).toHaveLength(7);
    expect(getRegionsForCountry("greece")).toEqual([]);

    const catalog = await getServerCatalogService();
    expect(catalog.getActiveCountries()).toHaveLength(1);
    expect(catalog.getRegionsForCountry("tunisia")).toHaveLength(7);
    expect(catalog.filterTours({ countrySlug: "tunisia" })).toHaveLength(62);

    expect(DEMO_SEED_BOOKINGS.map((b) => b.reference)).toEqual([
      "ADM-2026-MON01",
      "ADM-2026-SAH02",
      "ADM-2026-VIP03",
    ]);

    const bookingSvc = new LocalBookingService();
    expect(bookingSvc.getBookingByReference("ADM-2026-MON01")?.reference).toBe(
      "ADM-2026-MON01",
    );
    expect(bookingSvc.getBookingByReference("TNY-2026-MON01")?.reference).toBe(
      "ADM-2026-MON01",
    );
    expect(bookingSvc.getBookingByReference("TNY-2026-SAH02")?.reference).toBe(
      "ADM-2026-SAH02",
    );
    expect(bookingSvc.getBookingByReference("TNY-2026-PVT03")?.reference).toBe(
      "ADM-2026-VIP03",
    );
  });

  it("prices every VIP variant above its Standard equivalent, per person", async () => {
    const catalog = await getServerCatalogService();
    let compared = 0;
    for (const tour of catalog.getAllTours()) {
      for (const option of tour.departureOptions) {
        const price = (type: "group" | "private") =>
          option.variants
            .filter(
              (v) => v.tourType === type && v.priceRule.adultPrice !== null,
            )
            .map((v) => v.priceRule.adultPrice as number);
        const standard = price("group");
        const vip = price("private");
        if (standard.length === 0 || vip.length === 0) continue;
        compared += 1;
        expect(
          Math.min(...vip),
          `${tour.slug} / ${option.citySlug}`,
        ).toBeGreaterThan(Math.max(...standard));
      }
    }
    expect(compared).toBeGreaterThan(20);
  });

  it("has no flat-rate or per-vehicle price copy in customer-facing content", () => {
    const flatPriceCopy =
      /flat[- ]rate|per[- ](vehicle|group|boat|car)\b|stał[aąeiy]+ stawk\w*|za (pojazd|auto|łódź|grupę)\b/i;
    const files = [
      "data/excursions.json",
      "data/collections.json",
      "data/i18n/pl/excursions.pl.json",
      "data/i18n/pl/collections.pl.json",
      "data/i18n/pl/editorial.pl.json",
      "src/lib/i18n/messages.en.ts",
      "src/lib/i18n/messages.pl.ts",
    ];
    for (const file of files) {
      const hit = readFileSync(path.resolve(process.cwd(), file), "utf8")
        .split("\n")
        .find((line) => flatPriceCopy.test(line));
      expect(hit, file).toBeUndefined();
    }
  });

  it("replaces stored per-vehicle sample bookings and drops unknown stale ones", () => {
    const [seed] = DEMO_SEED_BOOKINGS;
    const stale = {
      ...seed,
      pricingSummary: { ...seed.pricingSummary, basis: "per-vehicle" },
    };
    expect(
      migrateStoredBookings([stale, { ...stale, id: "mine" }, null]),
    ).toEqual([seed]);
  });

  it("offers all nine summer excursions with both tiers on every departure", async () => {
    const catalog = await getServerCatalogService();
    const summer = (await getExtendedCollections()).find(
      (c) => c.slug === "summer-in-tunisia",
    )!;
    expect(summer.items).toHaveLength(9);
    for (const { tourSlug } of summer.items) {
      const tour = catalog.getTourBySlug(tourSlug)!;
      expect(tour, tourSlug).toBeDefined();
      expect(tour.images.length).toBeGreaterThanOrEqual(5);
      for (const option of tour.departureOptions) {
        expect(
          option.variants.map((v) => v.tourType).sort(),
          `${tourSlug} / ${option.citySlug}`,
        ).toEqual(["group", "private"]);
      }
    }
  });

  it("links attractions, images and checkpoints without dangling ids", async () => {
    const [attractions, manifest, catalog] = await Promise.all([
      getAttractions(),
      getMediaManifest(),
      getServerCatalogService(),
    ]);
    const ids = new Set(attractions.map((a) => a.id));
    const media = new Set(manifest.map((m) => m.id));
    expect(ids.size).toBe(attractions.length);
    for (const a of attractions) {
      for (const image of [a.coverImageId, ...a.imageIds]) {
        expect(media.has(image), `${a.id}: ${image}`).toBe(true);
      }
    }
    for (const tour of catalog.getAllTours()) {
      const checkpoints = new Set(tour.checkpoints.map((c) => c.id));
      for (const c of tour.checkpoints) {
        if (c.attractionId) expect(ids.has(c.attractionId)).toBe(true);
      }
      for (const option of tour.departureOptions) {
        if (!option.checkpointOrder) continue;
        expect(new Set(option.checkpointOrder)).toEqual(checkpoints);
      }
    }
  });

  it("stores road routes with one leg between each pair of stops", async () => {
    const catalog = await getServerCatalogService();
    for (const tour of catalog.getAllTours()) {
      const routes = await getRoadRoutes(tour.slug);
      for (const [city, route] of Object.entries(routes)) {
        expect(route!.legs.length, `${tour.slug} / ${city}`).toBe(
          tour.checkpoints.length - 1,
        );
      }
    }
    expect(await getRoadRoutes("kuriat-islands-sea-escape")).toEqual({});
  });

  it("describes both guides as supplied, with no invented surname or photo", async () => {
    const guides = await getGuides();
    expect(guides.map((g) => [g.name, g.languages])).toEqual([
      ["Maher Sghair", ["pl", "de", "en", "fr"]],
      ["Zouhaier", ["bs", "sr", "en", "fr"]],
    ]);
    expect(guides.every((g) => g.photoImageId === null)).toBe(true);
    expect(guides.every((g) => g.tourSlugs.length === 0)).toBe(true);
  });
});

describe("withdrawn optional extras", () => {
  const EXTRA_WORDING = /optional extra|\badd-ons?\b|\bextra at checkout|opcja dodatkowa|opcjonalny dodatek|można dokupić/i;
  const texts = (value: unknown): string[] =>
    typeof value === "string"
      ? [value]
      : Array.isArray(value)
        ? value.flatMap(texts)
        : value && typeof value === "object"
          ? Object.values(value).flatMap(texts)
          : [];

  it("no excursion or circuit text still offers an extra, in English or Polish", () => {
    for (const file of ["data/excursions.json", "data/i18n/pl/excursions.pl.json"]) {
      const offending = texts(JSON.parse(readFileSync(path.join(process.cwd(), file), "utf8"))).filter((t) =>
        EXTRA_WORDING.test(t),
      );
      expect(offending, file).toEqual([]);
    }
  });
});


describe("Bosnian formatting locale", () => {
  it("formats Bosnian dates and amounts with a tag every runtime supports", async () => {
    const { LOCALE_REGISTRY } = await import("@/config/locales");
    const tag = LOCALE_REGISTRY.bs.intlLocale;
    expect(tag).toBe("sr-Latn-BA");
    expect(new Intl.DateTimeFormat(tag, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 2, 1)))).toBe("mart");
    expect(new Intl.DateTimeFormat(tag, { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2024, 0, 10)))).toBe("srijeda");
  });
});
