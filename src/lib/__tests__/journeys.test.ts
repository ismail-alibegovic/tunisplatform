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
      expect(circuits).toHaveLength(14);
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
      departure: "monastir-airport" as const,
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

describe("customising a circuit", () => {
  const plan = {
    start: "2027-05-01",
    end: "2027-05-10",
    city: "sousse" as const,
    adults: 2,
    children: 0,
    tier: "standard" as const,
    hotel: "",
    pickupId: "",
    trips: [{ slug: "el-jem", date: "2027-05-04", city: "sousse" as const }],
    places: [{ id: "medina", date: "2027-05-09" }],
    freeDates: [],
  };

  it("says when the journey is shorter than the route it came from", async () => {
    const { checkJourneyFit } = await import("@/lib/journeyFit");
    expect(
      checkJourneyFit({ days: 5, regions: [], pace: "balanced", routeDays: 7 }),
    ).toEqual([{ kind: "shorter", days: 5, routeDays: 7 }]);
    expect(
      checkJourneyFit({ days: 9, regions: [], pace: "balanced", routeDays: 7 }),
    ).toEqual([]);
  });

  it("counts a day of driving between the coast and the Sahara", async () => {
    const { getDaysNeeded } = await import("@/lib/journeyFit");
    expect(getDaysNeeded([], "balanced")).toBe(0);
    expect(getDaysNeeded(["sahel"], "balanced")).toBe(3);
    expect(getDaysNeeded(["tunis", "north", "sahel", "dunes", "ksour"], "balanced")).toBe(6);
    expect(getDaysNeeded(["tunis", "north", "sahel", "dunes", "ksour"], "calm")).toBe(8);
    expect(getDaysNeeded(["tunis", "north", "sahel", "dunes", "ksour"], "full")).toBe(5);
  });

  it("flags too many places for the days, at the chosen pace", async () => {
    const { checkJourneyFit } = await import("@/lib/journeyFit");
    const all = ["tunis", "north", "cap-bon", "sahel", "kairouan", "oases", "dunes", "ksour"] as const;
    expect(
      checkJourneyFit({ days: 4, regions: [...all], pace: "balanced" }),
    ).toEqual([{ kind: "crowded", days: 4, need: 9 }]);
    expect(checkJourneyFit({ days: 12, regions: [...all], pace: "balanced" })).toEqual([]);
  });

  it("finds the days already taken in the hotel day plan", async () => {
    const { checkJourneyFit, getJourneyDates } = await import("@/lib/journeyFit");
    expect(getJourneyDates("2027-05-03", 7)).toEqual({
      start: "2027-05-03",
      end: "2027-05-09",
    });
    expect(
      checkJourneyFit({ days: 7, regions: [], pace: "balanced", arrival: "2027-05-03", plan }),
    ).toEqual([{ kind: "plan", dates: ["2027-05-04", "2027-05-09"] }]);
    expect(
      checkJourneyFit({ days: 3, regions: [], pace: "balanced", arrival: "2027-05-05", plan }),
    ).toEqual([]);
    expect(
      checkJourneyFit({ days: 3, regions: [], pace: "balanced", arrival: "2027-05-05", plan: null }),
    ).toEqual([]);
  });

  it("keeps the route and the skipped stops in the request", () => {
    const parsed = CustomTripRequestSchema.shape.journey.parse({
      kind: "tailor-made",
      tier: "standard",
      basedOn: "seven-day-north-to-south-grand-circuit",
      skip: ["Dougga"],
    });
    expect(parsed?.basedOn).toBe("seven-day-north-to-south-grand-circuit");
    expect(parsed?.skip).toEqual(["Dougga"]);
  });
});
