import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getTourPath } from "@/lib/publicCatalogue";
import { getLocalizedCircuits, getLocalizedTours } from "@/lib/localizeData";

type SupplierListing = {
  listingId: string;
  slug: string;
  route: string;
  stage: "existing" | "proposed" | "operator-confirmation";
  indicativeStandardPrice?: number | null;
};
const source = JSON.parse(
  readFileSync(path.join(process.cwd(), "data/tours-sans-soucis-sources.json"), "utf8"),
) as {
  observedCards: number;
  uniqueListings: number;
  listings: SupplierListing[];
};

describe("Tours Sans Soucis catalogue", () => {
  it("maps all 60 distinct source IDs to distinct published preview routes", async () => {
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
      const tour = catalogue.get(row.slug);
      expect(tour, row.listingId).toBeDefined();
      if (!tour) continue;
      expect(getTourPath(tour), row.listingId).toBe(row.route);
      expect(tour.images.length, row.slug).toBeGreaterThanOrEqual(2);
      expect(tour.checkpoints.length, row.slug).toBeGreaterThanOrEqual(2);
      for (const image of tour.images) {
        expect(existsSync(path.join(process.cwd(), "public", image.src)), image.src).toBe(true);
      }

      if (row.stage === "existing") continue;
      expect(tour.confirmationStatus).toBe("sample-unconfirmed");
      for (const option of tour.departureOptions) {
        expect(option.availability.instantConfirmation, row.slug).toBe(false);
        expect(option.availability.availabilityStatusOverride).toBe("on-request");
        for (const { priceRule } of option.variants) {
          expect(priceRule.adultPrice, row.slug).toBe(row.indicativeStandardPrice);
          if (row.stage === "operator-confirmation") {
            expect(priceRule.basis, row.slug).toBe("on-request");
          }
        }
      }
    }
  });
});
