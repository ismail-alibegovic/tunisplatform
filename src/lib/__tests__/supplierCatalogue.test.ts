import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getTourPath } from "@/lib/publicCatalogue";
import { getLocalizedCircuits, getLocalizedTours } from "@/lib/localizeData";

type SupplierListing = {
  listingId: string;
  slug: string;
  route: string | null;
  stage: "existing" | "proposed" | "operator-confirmation" | "excluded";
  exclusion?: { decidedOn: string; scope: string; reason: string };
  pricing: { benchmarkEur: number; amountEur: number; unit: string; variantId?: string; operatorPriceEur?: number };
};
const source = JSON.parse(
  readFileSync(path.join(process.cwd(), "data/tours-sans-soucis-sources.json"), "utf8"),
) as {
  observedCards: number;
  uniqueListings: number;
  listings: SupplierListing[];
};

describe("Tours Sans Soucis catalogue", () => {
  it("keeps all 60 distinct source IDs and maps every one not excluded to a published preview route", async () => {
    const [excursions, circuits] = await Promise.all([
      getLocalizedTours("en"),
      getLocalizedCircuits("en"),
    ]);
    const catalogue = new Map([...excursions, ...circuits].map((tour) => [tour.slug, tour]));
    expect(source.observedCards).toBe(65);
    expect(source.uniqueListings).toBe(60);
    expect(source.listings).toHaveLength(60);
    expect(new Set(source.listings.map((row) => row.listingId)).size).toBe(60);
    expect(new Set(source.listings.map((row) => row.slug)).size).toBe(60);

    for (const row of source.listings) {
      if (row.stage === "excluded") {
        expect(row.exclusion?.reason, row.listingId).toBeTruthy();
        expect(row.route, row.listingId).toBeNull();
        expect([...catalogue.keys()].filter((slug) => slug.endsWith(`-${row.listingId}`)), row.listingId).toEqual([]);
        continue;
      }
      const tour = catalogue.get(row.slug);
      expect(tour, row.listingId).toBeDefined();
      if (!tour) continue;
      expect(getTourPath(tour), row.listingId).toBe(row.route);
      // Only photos of the listing's own stops: a short gallery beats an unrelated one.
      expect(tour.images.length, row.slug).toBeGreaterThanOrEqual(1);
      expect(tour.checkpoints.length, row.slug).toBeGreaterThanOrEqual(2);
      for (const image of tour.images) {
        expect(existsSync(path.join(process.cwd(), "public", image.src)), image.src).toBe(true);
      }

      expect(row.pricing.benchmarkEur - row.pricing.amountEur).toBe(10);
      expect(row.pricing.amountEur).toBeGreaterThan(0);
      if (row.stage !== "existing") expect(tour.confirmationStatus).toBe("sample-unconfirmed");
      for (const option of tour.departureOptions) {
        if (row.stage !== "existing") {
          expect(option.availability.instantConfirmation, row.slug).toBe(false);
          expect(option.availability.availabilityStatusOverride).toBe("on-request");
        }
        const variants = option.variants.filter(({ id }) => !row.pricing.variantId || row.pricing.variantId === id);
        expect(variants.length, row.slug).toBeGreaterThan(0);
        for (const { priceRule } of variants) {
          // An operator price (Ismail or Zohajr) wins over the EUR 10 rule.
          const shown = row.pricing.operatorPriceEur ?? row.pricing.amountEur;
          expect(priceRule.quotePrice?.amount ?? priceRule.adultPrice, row.slug).toBe(shown);
          if (priceRule.quotePrice) expect(priceRule.quotePrice.unit).toBe(row.pricing.unit);
          if (row.pricing.unit !== "per-person") expect(priceRule.adultPrice).toBeNull();
          if (row.stage === "operator-confirmation") {
            expect(priceRule.basis, row.slug).toBe("on-request");
          }
        }
      }
    }
  });
});
