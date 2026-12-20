import { describe, expect, it } from "vitest";
import { detectTripConflicts, type PlannedTripItem } from "@/lib/availability";
import {
  DJERBA_PRODUCTS,
  DJERBA_REDUCTION_EUR,
  djerbaProposals,
  proposeDjerbaPrice,
} from "@/lib/djerbaPricing";
import { hubRegion, isIslandTour, tourServesRegion } from "@/lib/hubRegion";
import { getLocalizedCatalogService } from "@/lib/localizeData";
import { PACKAGES, packageCities } from "@/lib/packages";
import { getPlaceIds, recommendTours } from "@/lib/recommend";
import { MAINLAND_HUB_SLUGS } from "@/types/domain";

const catalog = await getLocalizedCatalogService("en");
const tours = catalog.getAllTours();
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

  it("publishes a Djerba price only as an approved-pending proposal, in its own unit", () => {
    for (const { product, proposal } of djerbaProposals()) {
      if (product.verifiedPriceEur === null) expect(proposal, product.slug).toEqual({ status: "pending", reason: "no-verified-price" });
      const variant = bySlug
        .get(product.slug)!
        .departureOptions.flatMap((o) => o.variants)
        .find((v) => v.id === product.variantId);
      expect(variant, product.variantId).toBeDefined();
      const rule = variant!.priceRule;
      if (proposal.status === "proposed" && product.unit === "per-person") {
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

  it("records the buggy per vehicle, never per person, and the cultural day as private only", () => {
    const buggy = DJERBA_PRODUCTS.find((p) => p.slug === "djerba-buggy-beach-and-off-road")!;
    expect(buggy.unit).toBe("per-vehicle");
    const buggyVariant = bySlug.get(buggy.slug)!.departureOptions[0].variants[0];
    expect(buggyVariant.priceRule.maxParticipants).toBe(2);
    expect(buggyVariant.priceRule.priceNote).toMatch(/per buggy/i);
    expect(bySlug.get("djerba-cultural-and-berber-heritage-day")!.tourTypes).toEqual(["private"]);
    for (const product of DJERBA_PRODUCTS) {
      expect(product.listingUrl, product.slug).toMatch(/^https:\/\/www\.getyourguide\.com\/.+-t\d+\/$/);
    }
  });
});

describe("Djerba stays geographically separate", () => {
  it("treats Djerba as the island and the six towns as the mainland", () => {
    expect(hubRegion("djerba")).toBe("island");
    for (const city of MAINLAND_HUB_SLUGS) expect(hubRegion(city)).toBe("mainland");
    expect(djerbaTours).toHaveLength(3);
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

  it("adds no Djerba trip to any package, so no package is offered from Djerba", () => {
    for (const pkg of PACKAGES) {
      expect(packageCities(pkg, bySlug), pkg.slug).not.toContain("djerba");
    }
  });
});
