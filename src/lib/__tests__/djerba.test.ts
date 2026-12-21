import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { detectTripConflicts, type PlannedTripItem } from "@/lib/availability";
import {
  DJERBA_PRODUCTS,
  DJERBA_REDUCTION_EUR,
  djerbaProposals,
  proposeDjerbaPrice,
} from "@/lib/djerbaPricing";
import { hubRegion, isIslandTour, tourServesRegion } from "@/lib/hubRegion";
import { getLocalizedCatalogService, getLocalizedCircuits } from "@/lib/localizeData";
import { PACKAGES, packageCities } from "@/lib/packages";
import { getPlaceIds, recommendTours } from "@/lib/recommend";
import { MAINLAND_HUB_SLUGS } from "@/types/domain";

const readRawJson = (file: string) => JSON.parse(readFileSync(path.join(process.cwd(), file), "utf8")) as unknown;
const catalog = await getLocalizedCatalogService("en");
// Djerba's two circuits belong to its offer; mainland circuits are checked in circuitPlan.test.ts.
const tours = [...catalog.getAllTours(), ...(await getLocalizedCircuits("en")).filter(isIslandTour)];
const bySlug = new Map(tours.map((t) => [t.slug, t]));
const places = Object.fromEntries(tours.map((t) => [t.slug, getPlaceIds(t)]));
const djerbaTours = tours.filter((t) => t.departureCitySlugs.includes("djerba"));

describe("Djerba pricing: exactly EUR 10 below a verified competitor price", () => {
  it("takes EUR 10 off a verified price in the same unit", () => {
    expect(DJERBA_REDUCTION_EUR).toBe(10);
    expect(proposeDjerbaPrice({ amountEur: 29, unit: "per-person", verifiedOn: "2026-12-20" }, "per-person")).toEqual({
      status: "proposed",
      amountEur: 19,
      unit: "per-person",
      competitorEur: 29,
    });
    expect(proposeDjerbaPrice({ amountEur: 65.5, unit: "per-vehicle", verifiedOn: "2026-12-20" }, "per-vehicle")).toMatchObject({
      status: "proposed",
      amountEur: 55.5,
    });
  });

  it("never takes a per-person amount off a per-buggy or per-group price", () => {
    expect(proposeDjerbaPrice({ amountEur: 70, unit: "per-vehicle", verifiedOn: "2026-12-20" }, "per-person")).toEqual({
      status: "pending",
      reason: "unit-mismatch",
    });
    expect(proposeDjerbaPrice({ amountEur: 120, unit: "per-group", verifiedOn: "2026-12-20" }, "per-person")).toEqual({
      status: "pending",
      reason: "unit-mismatch",
    });
  });

  it("never invents, zeroes or goes negative", () => {
    expect(proposeDjerbaPrice(null, "per-person")).toEqual({ status: "pending", reason: "no-verified-price" });
    for (const amountEur of [10, 9.99, 0, -5]) {
      const proposal = proposeDjerbaPrice({ amountEur, unit: "per-person", verifiedOn: "2026-12-20" }, "per-person");
      expect(proposal.status, String(amountEur)).toBe("pending");
    }
    expect(proposeDjerbaPrice({ amountEur: Number.NaN, unit: "per-person", verifiedOn: "2026-12-20" }, "per-person").status).toBe("pending");
    expect(proposeDjerbaPrice({ amountEur: 40, unit: "per-person", verifiedOn: "" }, "per-person").status).toBe("pending");
  });

  it("publishes a Djerba price as the operator's own price, or only as an approved-pending proposal in its own unit", () => {
    for (const { product, proposal } of djerbaProposals()) {
      if (product.verifiedPriceEur === null) expect(proposal, product.slug).toEqual({ status: "pending", reason: "no-verified-price" });
      const variant = bySlug
        .get(product.slug)!
        .departureOptions.flatMap((o) => o.variants)
        .find((v) => v.id === product.variantId);
      expect(variant, product.variantId).toBeDefined();
      const rule = variant!.priceRule;
      if (product.operatorPriceEur) {
        expect(rule.basis, product.slug).toBe("per-person");
        expect(rule.adultPrice, product.slug).toBe(product.operatorPriceEur);
        expect(rule.priceStatus, product.slug).toBe("client-confirmed");
      } else if (proposal.status === "proposed" && product.unit === "per-person") {
        expect(rule.basis).toBe("per-person");
        expect(rule.adultPrice).toBe(proposal.amountEur);
        expect(rule.priceStatus).toBe("proposed");
      } else {
        // No verified price, or a per-buggy / per-group proposal: never shown as a per-person price.
        expect(rule.basis, product.slug).toBe("on-request");
        expect(rule.adultPrice, product.slug).toBeNull();
        expect(rule.priceStatus, product.slug).toBe("on-request");
        if (proposal.status === "proposed") expect(rule.priceNote).toContain(`EUR ${proposal.amountEur}`);
      }
    }
  });

  it("prices Djerba products with operator-confirmed prices or EUR 10 less than verified supplier prices, never promises private transport, and excludes specialist activities", () => {
    expect(bySlug.get("djerba-cultural-and-berber-heritage-day")!.tourTypes).toEqual(["group"]);
    expect(DJERBA_PRODUCTS).toHaveLength(24);
    const operatorPriced = Object.fromEntries(
      DJERBA_PRODUCTS.filter((p) => p.operatorPriceEur).map((p) => [p.slug, p.operatorPriceEur]),
    );
    expect(operatorPriced).toEqual({
      "djerba-crocodile-park-heritage-museum": 45,
      "djerba-cultural-and-berber-heritage-day": 35,
    });
    for (const product of DJERBA_PRODUCTS) {
      expect(product.listingUrl, product.slug).toMatch(/^https:\/\/(www\.getyourguide\.com\/.+-t\d+|tours-sans-soucis\.com\/voyage\/[a-z0-9-]+)\/$/);
      if (product.operatorPriceEur) {
        expect(product.status, product.slug).toBe("operator-confirmed");
        expect(product.operatorConfirmedOn, product.slug).toBeTruthy();
      } else if (product.verifiedPriceEur !== null) {
        expect(product.status, product.slug).toBe("proposed");
        expect(product.verifiedOn, product.slug).toBeTruthy();
      } else {
        expect(product.status, product.slug).toBe("pending-verification");
        expect(product.missing?.length ?? 0, product.slug).toBeGreaterThan(0);
      }
    }
    expect(JSON.stringify(djerbaTours.find((t) => t.slug === "djerba-cultural-and-berber-heritage-day"))).not.toMatch(
      /private (transport|tour|vehicle|driver)/i,
    );
    // Buggy, quad, boat and other specialist activities are not sold on any surface.
    const plExcursions = readRawJson("data/i18n/pl/excursions.pl.json") as Record<string, unknown>;
    const hub = (readRawJson("data/destinations.json") as { slug: string }[]).find((d) => d.slug === "djerba");
    const plHub = (readRawJson("data/i18n/pl/destinations.pl.json") as Record<string, unknown>).djerba;
    const surfaces = JSON.stringify([
      djerbaTours,
      hub,
      plHub,
      Object.entries(plExcursions).filter(([slug]) => slug.startsWith("djerba-")),
      readRawJson("data/djerba-pricing.json"),
    ]);
    expect(Object.keys(plExcursions)).not.toContain("djerba-buggy-beach-and-off-road");
    // The addresses of the source listings are records, not copy.
    expect(surfaces.replace(/"listingUrl":"[^"]+"/g, "")).not.toMatch(/buggy|quad|jet-?ski|parasail|horse/i);
  });
});

describe("Djerba stays geographically separate", () => {
  it("treats Djerba as the island and the six towns as the mainland", () => {
    expect(hubRegion("djerba")).toBe("island");
    for (const city of MAINLAND_HUB_SLUGS) expect(hubRegion(city)).toBe("mainland");
    expect(djerbaTours).toHaveLength(24);
    for (const tour of djerbaTours) expect(isIslandTour(tour), tour.slug).toBe(true);
    for (const tour of tours.filter((t) => !djerbaTours.includes(t))) {
      for (const city of MAINLAND_HUB_SLUGS) {
        if (tour.departureCitySlugs.includes(city)) expect(tourServesRegion(tour, "djerba"), tour.slug).toBe(false);
      }
    }
  });

  it("never recommends a Djerba trip to a mainland guest, or a mainland trip on Djerba", () => {
    const mainlandBase = bySlug.get("monastir-ribat-medina-half-day")!;
    for (const city of MAINLAND_HUB_SLUGS) {
      const found = recommendTours(mainlandBase, tours, { city }, places, 10);
      for (const { tour } of found) expect(tour.departureCitySlugs, `${city}: ${tour.slug}`).not.toContain("djerba");
    }
    const islandBase = djerbaTours[0];
    const onIsland = recommendTours(islandBase, tours, { city: "djerba" }, places, 10);
    expect(onIsland.length).toBeGreaterThan(0);
    for (const { tour } of onIsland) expect(tour.departureCitySlugs).toEqual(["djerba"]);
  });

  it("refuses a plan that mixes a Djerba pickup with a mainland pickup", () => {
    const item = (id: string, slug: string, city: PlannedTripItem["departureCitySlug"], date: string): PlannedTripItem => ({
      id,
      tourSlug: slug,
      tourTitle: bySlug.get(slug)!.title,
      date,
      durationDays: 1,
      durationHours: bySlug.get(slug)!.durationHours,
      departureCitySlug: city,
    });
    const island = item("a", "djerba-crocodile-park-heritage-museum", "djerba", "2027-02-10");
    const mainland = item("b", "monastir-ribat-medina-half-day", "monastir", "2027-02-12");

    const pair = detectTripConflicts([island, mainland]);
    expect(pair.filter((c) => c.code === "ISLAND_MAINLAND_MIX")).toHaveLength(1);
    expect(pair.find((c) => c.code === "ISLAND_MAINLAND_MIX")!.severity).toBe("error");

    const mainlandStay = detectTripConflicts([island, mainland], { stayCity: "sousse" });
    const mixes = mainlandStay.filter((c) => c.code === "ISLAND_MAINLAND_MIX");
    expect(mixes).toHaveLength(1);
    expect(mixes[0].itemIds).toEqual(["a"]);

    const islandStay = detectTripConflicts([island], { stayCity: "djerba" });
    expect(islandStay.filter((c) => c.code === "ISLAND_MAINLAND_MIX")).toHaveLength(0);

    const mainlandOnly = detectTripConflicts([mainland, item("c", "monastir-ribat-medina-half-day", "sousse", "2027-02-14")], {
      stayCity: "monastir",
    });
    expect(mainlandOnly.filter((c) => c.code === "ISLAND_MAINLAND_MIX")).toHaveLength(0);
  });

  it("keeps packages on one side of the water: Djerba packages hold only island trips", () => {
    for (const pkg of PACKAGES) {
      const cities = packageCities(pkg, bySlug);
      if (cities.includes("djerba")) expect(cities, pkg.slug).toEqual(["djerba"]);
      const island = pkg.tours.map((slug) => isIslandTour(bySlug.get(slug)!));
      expect(new Set(island).size, pkg.slug).toBe(1);
    }
    expect(PACKAGES.filter((p) => packageCities(p, bySlug).includes("djerba")).map((p) => p.slug)).toEqual([
      "djerba-culture-and-crocodiles",
      "djerba-essential-experience",
      "djerba-culture-and-traditions",
      "djerba-family-discovery",
      "djerba-sahara-adventure",
      "djerba-star-wars-experience",
      "djerba-grand-discovery",
    ]);
  });
});
