import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { isDateAvailableForTour } from "@/lib/availability";
import {
  getDestinationDossiers,
  getExtendedCollections,
  getMediaManifest,
  getTourFaqs,
} from "@/lib/data";
import { calculateBookingPrice, getStartingPriceForTour } from "@/lib/pricing";
import {
  getServerCatalogService,
  loadCatalogDatasetFromDisk,
} from "@/lib/services/catalogServer";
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

describe("catalogue data integrity & schema conformance", () => {
  it("validates excursions.json, destinations.json, and collections.json against domain Zod schemas", async () => {
    const [rawTours, rawDestinations, rawCollections] = await Promise.all([
      readRawJson("data/excursions.json"),
      readRawJson("data/destinations.json"),
      readRawJson("data/collections.json"),
    ]);

    const tours = z.array(TourSchema).parse(rawTours);
    const destinations = z.array(DepartureCitySchema).parse(rawDestinations);
    const collections = z.array(CollectionSchema).parse(rawCollections);

    expect(tours).toHaveLength(24);
    expect(destinations).toHaveLength(6);
    expect(collections).toHaveLength(9);

    const dataset = await loadCatalogDatasetFromDisk();
    expect(dataset.tours).toHaveLength(24);
    expect(dataset.departureCities).toHaveLength(6);
    expect(dataset.collections).toHaveLength(9);
    expect(dataset.pickupLocations.length).toBeGreaterThanOrEqual(12);
  });

  it("enforces strictly 6 authorized departure hubs with Monastir as primary (>= 16 excursions) and zero Djerba/Zarzis", async () => {
    const catalog = await getServerCatalogService();
    const cities = catalog.getAllDepartureCities();
    const citySlugs = cities.map((c) => c.slug);

    expect(new Set(citySlugs)).toEqual(new Set(DEPARTURE_HUB_SLUGS));
    expect(cities.filter((c) => c.isPrimaryHub).map((c) => c.slug)).toEqual([
      "monastir",
    ]);

    const serialized = JSON.stringify(catalog.getAllTours()).toLowerCase();
    expect(serialized).not.toContain('"djerba"');
    expect(serialized).not.toContain('"zarzis"');

    const monastirTours = catalog.getToursByDepartureCity("monastir");
    expect(monastirTours.length).toBeGreaterThanOrEqual(16);

    const slugs = new Set(catalog.getAllTours().map((t) => t.slug));
    expect(slugs.size).toBe(24);
  });

  it("covers all 5 categories and strictly limits all durations to <= 2 days (2-day Sahara only)", async () => {
    const catalog = await getServerCatalogService();
    const tours = catalog.getAllTours();

    for (const category of EXPERIENCE_CATEGORY_SLUGS) {
      const catTours = tours.filter((t) => t.category === category);
      expect(catTours.length).toBeGreaterThanOrEqual(2);
    }

    for (const tour of tours) {
      expect(tour.durationDays).toBeGreaterThanOrEqual(1);
      expect(tour.durationDays).toBeLessThanOrEqual(2);
      if (tour.durationDays === 2) {
        expect(tour.category).toBe("sahara-desert");
      }
      for (const opt of tour.departureOptions) {
        expect(opt.schedule.durationDays).toBe(tour.durationDays);
      }
    }
  });

  it("verifies every tour has 4-6 distinct local .webp images that exist on disk and match media-manifest.json", async () => {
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
      expect(tour.images.length).toBeGreaterThanOrEqual(4);
      expect(tour.images.length).toBeLessThanOrEqual(6);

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

  it("guarantees zero €0 prices, validates per-group private yacht flat pricing, on-request quote rule, and blackoutDates", async () => {
    const catalog = await getServerCatalogService();
    const tours = catalog.getAllTours();

    let onRequestCount = 0;
    let blackoutCount = 0;

    for (const tour of tours) {
      const faqs = await getTourFaqs(tour.slug);
      expect(faqs.length).toBeGreaterThanOrEqual(1);

      for (const extra of tour.optionalExtras) {
        expect(extra.price).toBeGreaterThan(0);
      }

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
            expect(rule.flatPrice).toBeNull();
          } else if (rule.basis === "per-person") {
            expect(rule.adultPrice).toBeGreaterThan(0);
            if (rule.childPrice !== null) {
              expect(rule.childPrice).toBeGreaterThan(0);
            }
          } else {
            expect(rule.flatPrice).toBeGreaterThan(0);
          }
        }
      }
    }

    expect(onRequestCount).toBeGreaterThanOrEqual(1);
    expect(blackoutCount).toBeGreaterThanOrEqual(1);

    // Private Mediterranean Yacht Charter must use flat per-group/per-vehicle pricing
    const yachtTour = catalog.getTourBySlug(
      "private-mediterranean-yacht-charter",
    );
    expect(yachtTour).toBeDefined();
    const monYacht = yachtTour!.departureOptions.find(
      (o) => o.citySlug === "monastir",
    )!;
    const yachtRule = monYacht.variants[0].priceRule;
    expect(["per-group", "per-vehicle"]).toContain(yachtRule.basis);

    const priceForTwo = calculateBookingPrice({
      priceRule: yachtRule,
      adults: 2,
      children: 0,
    });
    const priceForSix = calculateBookingPrice({
      priceRule: yachtRule,
      adults: 4,
      children: 2,
    });
    expect(priceForTwo.total).toBe(priceForSix.total);
    expect(priceForTwo.total).toBe(590);

    // On-request tour starting price must return isOnRequest=true and null amount (never 0)
    const starlightTour = catalog.getTourBySlug(
      "two-day-private-desert-camp-starlight",
    );
    expect(starlightTour).toBeDefined();
    const startPrice = getStartingPriceForTour(starlightTour!, "monastir");
    expect(startPrice.isOnRequest).toBe(true);
    expect(startPrice.amount).toBeNull();

    // Blackout date validation on Kuriat Islands Sea Escape
    const kuriatTour = catalog.getTourBySlug("kuriat-islands-sea-escape");
    expect(kuriatTour).toBeDefined();
    const refMay = new Date(2026, 4, 1, 9, 0, 0);
    const blockedRes = isDateAvailableForTour(
      kuriatTour!,
      "2026-06-25",
      "monastir",
      refMay,
    );
    expect(blockedRes.available).toBe(false);
    expect(blockedRes.code).toBe("BLACKOUT_DATE");
  });

  it("validates all 9 curated collections map cleanly to existing excursion slugs", async () => {
    const [catalog, extendedCollections] = await Promise.all([
      getServerCatalogService(),
      getExtendedCollections(),
    ]);

    const expectedSlugs = [
      "into-the-sahara",
      "mediterranean-escapes",
      "through-the-centuries",
      "authentic-tunisia",
      "family-adventures",
      "adventure-seekers",
      "private-experiences",
      "best-of-monastir",
      "tunisia-essentials",
    ];

    expect(extendedCollections.map((c) => c.slug).sort()).toEqual(
      [...expectedSlugs].sort(),
    );

    const editorialCount = extendedCollections.filter(
      (c) => c.collectionKind === "editorial",
    ).length;
    const packageCount = extendedCollections.filter(
      (c) => c.collectionKind === "package",
    ).length;
    expect(editorialCount).toBeGreaterThanOrEqual(3);
    expect(packageCount).toBeGreaterThanOrEqual(4);

    for (const col of extendedCollections) {
      for (const item of col.items) {
        expect(
          catalog.getTourBySlug(item.tourSlug),
          `Collection ${col.slug} references missing tour ${item.tourSlug}`,
        ).toBeDefined();
      }
    }
  });
});
