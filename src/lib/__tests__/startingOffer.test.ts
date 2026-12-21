import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { resolveBookingDisplayData } from "@/components/booking/bookingDisplay";
import { ACTIVE_LOCALES } from "@/config/locales";
import { getLocalizedCatalogService, getLocalizedCollections } from "@/lib/localizeData";
import { ALL_PACKAGES, PACKAGES, getPackage, pricePlan } from "@/lib/packages";
import { getPackageViews } from "@/lib/packagesServer";
import { DEMO_SEED_BOOKINGS } from "@/lib/storage";
import { isExcludedSupplierTour } from "@/lib/supplierPricing";
import { DJERBA_PRODUCT_SLUGS } from "@/lib/djerbaPricing";
import { scheduleSpanText } from "@/lib/pickupTime";

// Starting-offer cleanup, 2026-12-21: these offers left the public catalogue and booking.
const root = process.cwd();
const readJson = (file: string) => JSON.parse(readFileSync(path.join(root, file), "utf8"));

const ADAYMORE = [
  "mediterranean-watersports-jetski-parasail-bay",
  "mahdia-traditional-fishing-cove-swim",
  "coastal-horseback-riding",
  "camel-caravan-sunset-experience",
  "sahel-buggy-offroad-olive-safari",
  "sahel-olive-groves-quad-safari",
  "seven-day-sahara-camel-expedition",
  // Withdrawn in the second PR #7 step: quad and camel riding are its main activities.
  "quad-camel-coastal-hergla-combo",
];
const SUPPLIER = ["t810818", "t841243", "t814992", "t804712", "t1048555", "t816473", "t808314", "t816321", "t1336481"];
const WITHDRAWN = ["family-getaway", "family-land-adventure"];
const isSupplierGone = (slug: string) => SUPPLIER.some((id) => slug.endsWith(`-${id}`));

describe("starting offer cleanup", () => {
  it("removes the Adaymore offers from every data file and the Polish overlays", () => {
    const files = [
      "data/excursions.json",
      "data/routes.json",
      "data/collections.json",
      "data/i18n/pl/excursions.pl.json",
      "data/i18n/pl/collections.pl.json",
    ];
    for (const file of files) {
      const text = readFileSync(path.join(root, file), "utf8");
      for (const slug of ADAYMORE) expect(text, `${file}: ${slug}`).not.toContain(slug);
    }
  });

  it("keeps the supplier listings on record as excluded, with the reason, and drops their pages", () => {
    const sources = readJson("data/tours-sans-soucis-sources.json") as {
      exclusionRule: string;
      listings: { listingId: string; stage: string; route: string | null; exclusion?: { reason: string } }[];
    };
    expect(sources.exclusionRule).toMatch(/t1378063/);
    expect(sources.listings.filter((l) => l.stage === "excluded").map((l) => l.listingId).sort()).toEqual(
      [...SUPPLIER].sort(),
    );
    for (const listing of sources.listings.filter((l) => l.stage === "excluded")) {
      expect(listing.exclusion?.reason, listing.listingId).toMatch(/starting offer/);
      expect(listing.route).toBeNull();
    }
    const pages = readJson("data/tours-sans-soucis.json") as { slug: string }[];
    expect(pages.filter((t) => isSupplierGone(t.slug))).toEqual([]);
    expect(Object.keys(readJson("data/i18n/pl/tours-sans-soucis.pl.json")).filter(isSupplierGone)).toEqual([]);
    // A later import that brings a page back under a new title stays hidden.
    expect(isExcludedSupplierTour({ slug: "renamed-djerba-quad-t804712" })).toBe(true);
    expect(isExcludedSupplierTour({ slug: "ksar-ghilane-oasis-4x4-and-camel-ride-t1068236" })).toBe(false);
  });

  it("withdraws the packages that lost an excursion, unchanged, without a replacement or a price", async () => {
    for (const slug of WITHDRAWN) {
      const pkg = ALL_PACKAGES.find((p) => p.slug === slug)!;
      expect(pkg.withdrawn?.reason, slug).toMatch(/camel-caravan-sunset-experience/);
      expect(pkg.tours, slug).toContain("camel-caravan-sunset-experience");
      expect(pkg.tours, slug).toHaveLength(3);
      expect(getPackage(slug)).toBeUndefined();
      expect(PACKAGES.some((p) => p.slug === slug)).toBe(false);
    }
    // A plan saved with a withdrawn package keeps its excursions at their own prices.
    const tours = new Map((await getLocalizedCatalogService("en")).getAllTours().map((t) => [t.slug, t]));
    const plan = pricePlan({
      trips: [{ id: "a", slug: "friguia-animal-park-family-safari", city: "monastir" }],
      tours,
      tier: "standard",
      adults: 4,
      packageSlug: "family-getaway",
    });
    expect(plan.package).toBeNull();
    expect(plan.discount).toBe(0);
  });

  for (const locale of ACTIVE_LOCALES) {
    it(`shows none of them in ${locale}: catalogue, search, collections, packages`, async () => {
      const catalog = await getLocalizedCatalogService(locale);
      const slugs = catalog.getAllTours().map((t) => t.slug);
      for (const slug of ADAYMORE) {
        expect(slugs, slug).not.toContain(slug);
        expect(catalog.getTourBySlug(slug)).toBeUndefined();
      }
      expect(slugs.filter(isSupplierGone)).toEqual([]);
      // Sahara programmes where a ride or a quad is one stop of a longer day stay.
      expect(slugs).toEqual(expect.arrayContaining([
        "ksar-ghilane-oasis-4x4-and-camel-ride-t1068236",
        "djerba-ksar-ghilane-sunset-4x4",
      ]));
      const items = (await getLocalizedCollections(locale)).flatMap((c) => c.items.map((i) => i.tourSlug));
      for (const slug of ADAYMORE) expect(items).not.toContain(slug);
      const views = await getPackageViews(locale);
      expect(views.map((v) => v.pkg.slug).filter((s) => WITHDRAWN.includes(s))).toEqual([]);
      for (const view of views) for (const t of view.tours) expect(ADAYMORE).not.toContain(t.slug);
    });
  }

  it("keeps a booking saved for a removed offer readable from its own record", () => {
    const booking = { ...DEMO_SEED_BOOKINGS[0], tourSlug: "camel-caravan-sunset-experience", tourTitle: "Camel Caravan Sunset Experience" };
    for (const locale of ACTIVE_LOCALES) {
      const view = resolveBookingDisplayData(booking, locale, undefined);
      expect(view.displayTourTitle, locale).toBe("Camel Caravan Sunset Experience");
    }
  });
});

describe("catalogue refinement, 2026-12-21", () => {
  it("shows Guellala with photos of Guellala, not Nabeul pottery or the Korbous sunset", async () => {
    const tour = (await getLocalizedCatalogService("en")).getTourBySlug("djerba-guellala-pottery-museum-sunset")!;
    const used = [...tour.images.map((i) => i.src), ...tour.checkpoints.map((c) => c.imageId ?? "")].join(" ");
    expect(used).not.toMatch(/nabeul|korbous/);
    expect(used).toMatch(/guellala/);
  });

  it("gives the operator prices the same amount in every language", async () => {
    const expected = [
      ["djerba-crocodile-park-heritage-museum", "djerba", 45],
      ["djerba-cultural-and-berber-heritage-day", "djerba", 35],
      ["zriba-el-oulia-zaghouan", "hammamet", 40],
      ["zaghouan-zriba-el-oulia-mountain-hike", "hammamet", 52],
    ] as const;
    for (const locale of ACTIVE_LOCALES) {
      const catalog = await getLocalizedCatalogService(locale);
      for (const [slug, city, price] of expected) {
        const option = catalog.getTourBySlug(slug)!.departureOptions.find((o) => o.citySlug === city)!;
        const rule = option.variants[0].priceRule;
        expect([rule.adultPrice, rule.priceStatus], `${locale} ${slug}`).toEqual([price, "client-confirmed"]);
      }
    }
  });

  it("confirms Zriba only at EUR 40 from Hammamet; other towns and VIP stay proposals", async () => {
    const tour = (await getLocalizedCatalogService("en")).getTourBySlug("zriba-el-oulia-zaghouan")!;
    expect(tour.primaryDepartureCity).toBe("hammamet");
    for (const option of tour.departureOptions) {
      for (const v of option.variants) {
        const confirmed = v.id === "zza-hammamet-standard";
        expect(v.priceRule.priceStatus, v.id).toBe(confirmed ? "client-confirmed" : "proposed");
      }
    }
  });

  it("shows no unconfirmed clock time on the Djerba supplier pages", async () => {
    const catalog = await getLocalizedCatalogService("en");
    for (const slug of DJERBA_PRODUCT_SLUGS) {
      const tour = catalog.getTourBySlug(slug)!;
      for (const option of tour.departureOptions) {
        expect([option.schedule.departureTime, option.schedule.returnTime], slug).toEqual(["—", "—"]);
        expect(option.checkpointTimes, slug).toBeUndefined();
      }
      expect(tour.checkpoints.filter((c) => c.illustrativeTime), slug).toEqual([]);
    }
    expect(scheduleSpanText("—", "—", "en")).toBe("Your guide confirms the pickup time");
    expect(scheduleSpanText("07:45", "17:15", "en")).toBe("07:45 – 17:15");
  });

  it("keeps only the park photo on the crocodile park page", async () => {
    const tour = (await getLocalizedCatalogService("en")).getTourBySlug("djerba-crocodile-park-heritage-museum")!;
    expect(tour.images.map((i) => i.id)).toEqual(["djerba-crocodile-park-pool"]);
  });
});
