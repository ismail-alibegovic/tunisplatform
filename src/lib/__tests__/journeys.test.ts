import { describe, expect, it } from "vitest";
import { getCircuitCover, toCircuitSummary } from "@/lib/circuitView";
import { getLocalizedCatalogService, getLocalizedCircuits } from "@/lib/localizeData";
import { getTourPath, isCircuit } from "@/lib/publicCatalogue";
import { LocalQuoteService } from "@/lib/services/quoteService";
import { CustomTripRequestSchema } from "@/types/domain";

describe("circuits", () => {
  it("keeps every tour in exactly one of the two lists", async () => {
    for (const locale of ["en", "pl"] as const) {
      const circuits = await getLocalizedCircuits(locale);
      const short = (await getLocalizedCatalogService(locale)).getAllTours();
      expect(circuits).toHaveLength(6);
      expect(circuits.every(isCircuit)).toBe(true);
      expect(short.some(isCircuit)).toBe(false);
      const slugs = [...circuits, ...short].map(({ slug }) => slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });

  it("gives each kind of tour its own address", () => {
    expect(getTourPath({ slug: "a", durationDays: 1 })).toBe("/tours/a");
    expect(getTourPath({ slug: "b", durationDays: 2 })).toBe("/tours/b");
    expect(getTourPath({ slug: "c", durationDays: 3 })).toBe("/circuits/c");
  });

  it("sums up a circuit from its own record", async () => {
    for (const tour of await getLocalizedCircuits("pl")) {
      const summary = toCircuitSummary(tour);
      const prices = tour.departureOptions.flatMap((option) =>
        option.variants.map(({ priceRule }) => priceRule.adultPrice),
      );
      expect(summary.path).toBe(`/circuits/${tour.slug}`);
      expect(summary.days).toBe(tour.durationDays);
      for (const price of [summary.standard, summary.vip]) {
        if (price !== null) expect(prices).toContain(price);
      }
      expect(tour.images).toContain(getCircuitCover(tour));
    }
  });

  it("has a Polish text of its own for each circuit", async () => {
    const en = await getLocalizedCircuits("en");
    const pl = await getLocalizedCircuits("pl");
    for (const [index, tour] of en.entries()) {
      expect(pl[index].slug).toBe(tour.slug);
      expect(pl[index].title).not.toBe(tour.title);
      expect(pl[index].checkpoints).toHaveLength(tour.checkpoints.length);
    }
  });
});

describe("journey requests", () => {
  const request = {
    departureCitySlug: "monastir" as const,
    preferredStartDate: "2027-04-10",
    durationDays: 7,
    adults: 2,
    children: 1,
    preferredStyle: "private-standard" as const,
    interests: ["sahara-desert" as const],
    selectedTourSlugs: [],
    budgetBand: "comfort" as const,
    leadTraveller: {
      type: "adult" as const,
      firstName: "Amira",
      lastName: "Ben Salem",
      email: "amira@example.com",
      phone: "+216 55 123 456",
    },
  };

  it("still accepts a planner request without journey details", () => {
    expect(CustomTripRequestSchema.parse(request).journey).toBeUndefined();
  });

  it("stores every journey choice with the request", () => {
    const journey = {
      kind: "tailor-made" as const,
      tier: "vip" as const,
      arrival: "tunis-airport" as const,
      departure: "djerba-airport" as const,
      regions: ["dunes" as const, "ksour" as const],
      stay: "camp" as const,
      pace: "calm" as const,
      budget: "900-1500" as const,
      dateOpen: false,
    };
    const created = new LocalQuoteService().submitCustomTripRequest({
      ...request,
      journey,
    });
    expect(created.journey).toEqual(journey);
    expect(created.reference).toMatch(/^ADQ-/);
  });

  it("refuses places and budgets it does not know", () => {
    const parse = (journey: object) =>
      CustomTripRequestSchema.safeParse({ ...request, journey }).success;
    expect(parse({ kind: "circuit", tier: "standard" })).toBe(true);
    expect(parse({ kind: "circuit", tier: "gold" })).toBe(false);
    expect(parse({ kind: "circuit", tier: "vip", regions: ["atlantis"] })).toBe(false);
  });
});
