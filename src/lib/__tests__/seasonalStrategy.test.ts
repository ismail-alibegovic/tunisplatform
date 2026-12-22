import { describe, expect, it } from "vitest";
import { getLocalizedCatalogService, getLocalizedCircuits } from "@/lib/localizeData";
import {
  filterCircuits,
  getCircuitDateFit,
  getCircuitLengths,
  NO_CIRCUIT_FILTERS,
  parseCircuitFilters,
  serializeCircuitFilters,
} from "@/lib/circuitFilters";
import { isProposedJourney, toCircuitSummary } from "@/lib/circuitView";
import { getStartingPriceForTour } from "@/lib/pricing";
import { isCircuit } from "@/lib/publicCatalogue";
import {
  getSeasonFocus,
  pickSeasonalTrips,
  resolveTravelSeason,
} from "@/lib/seasonalStrategy";

const excursions = (await getLocalizedCatalogService("en")).getAllTours();
const circuits = await getLocalizedCircuits("en");
const twoDay = excursions.filter((t) => t.durationDays === 2);
const routes = [...twoDay, ...circuits].map(toCircuitSummary);

const PROPOSED = [
  "eight-day-deep-south-ksour-and-oases",
  "nine-day-unesco-heritage-journey",
  "ten-day-grand-tour-of-tunisia",
  "eleven-day-coast-to-coast-road-trip",
];

describe("multi-day catalogue", () => {
  it("offers circuits of 2 to 11 and 13 days, and no empty length", () => {
    const lengths = getCircuitLengths(routes);
    expect(lengths).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13]);
    for (const days of lengths) {
      expect(filterCircuits(routes, { ...NO_CIRCUIT_FILTERS, days })).not.toHaveLength(0);
    }
  });

  it("offers the two routes added in December 2026 on request, in season, day by day", () => {
    for (const [slug, days] of [["seven-day-southern-tunisia-trek", 7], ["thirteen-day-all-tunisia-circuit", 13]] as const) {
      const tour = circuits.find((c) => c.slug === slug)!;
      expect(tour.durationDays, slug).toBe(days);
      expect(getStartingPriceForTour(tour)?.isOnRequest, slug).toBe(true);
      // Both sleep in a desert camp, which is open from December to March only.
      expect(tour.operatingMonths, slug).toEqual([1, 2, 3, 12]);
      const covered = new Set(tour.checkpoints.map((c) => c.day));
      expect([...covered], slug).toEqual(Array.from({ length: days }, (_, i) => i + 1));
    }
  });

  // After the 2026 commercial revision: 10 and 11 days carry the client's price,
  // 8 days an indicative proposal; the 9-day route stays on request.
  const PRICED: Record<string, number> = {
    "eight-day-deep-south-ksour-and-oases": 950,
    "ten-day-grand-tour-of-tunisia": 1150,
    "eleven-day-coast-to-coast-road-trip": 1250,
  };

  it("marks the new routes as proposals from the six towns only, VIP on request", () => {
    for (const slug of PROPOSED) {
      const tour = circuits.find((c) => c.slug === slug)!;
      expect(tour, slug).toBeDefined();
      expect(isProposedJourney(tour)).toBe(true);
      expect(tour.verificationStatus).toBe("requires-client-confirmation");
      expect(tour.departureCitySlugs.sort()).toEqual(
        ["hammamet", "mahdia", "monastir", "port-el-kantaoui", "sousse", "tunis"],
      );
      expect(getStartingPriceForTour(tour, "monastir", "en").isOnRequest).toBe(!PRICED[slug]);
      for (const option of tour.departureOptions) {
        expect(option.availability.instantConfirmation).toBe(false);
        for (const variant of option.variants) {
          if (variant.tourType === "private" || !PRICED[slug]) {
            expect(variant.priceRule.basis).toBe("on-request");
          } else {
            expect(variant.priceRule.adultPrice).toBe(PRICED[slug]);
          }
        }
      }
    }
    // The routes the operator has already seen stay as they were.
    expect(circuits.filter((c) => !isProposedJourney(c))).toHaveLength(6);
  });

  it("keeps every day of a new route to a realistic drive", () => {
    for (const slug of PROPOSED) {
      const tour = circuits.find((c) => c.slug === slug)!;
      const days = new Set(tour.checkpoints.map((c) => c.day));
      expect([...days].sort((a, b) => a - b)).toEqual(
        Array.from({ length: tour.durationDays }, (_, i) => i + 1),
      );
      // Each day but the last ends with a night somewhere.
      for (let day = 1; day < tour.durationDays; day++) {
        const last = tour.checkpoints.filter((c) => c.day === day).at(-1)!;
        expect(last.type, `${slug} day ${day}`).toBe("overnight");
      }
    }
  });
});

describe("seasonal strategy", () => {
  it("puts journeys first from November to April and excursions from May to October", () => {
    for (const month of [11, 12, 1, 2, 3, 4]) {
      expect(getSeasonFocus("spring", month)).toBe("journeys");
      expect(getSeasonFocus("autumn", month)).toBe("journeys");
    }
    for (const month of [5, 6, 7, 8, 9, 10]) {
      expect(getSeasonFocus("autumn", month)).toBe("excursions");
      expect(getSeasonFocus("spring", month)).toBe("excursions");
    }
    // A season tab with no month: winter journeys, summer excursions, and the
    // two seasons that straddle the circuit season are balanced.
    expect(getSeasonFocus("summer")).toBe("excursions");
    expect(getSeasonFocus("peak-summer")).toBe("excursions");
    expect(getSeasonFocus("winter")).toBe("journeys");
    expect(getSeasonFocus("autumn")).toBe("balanced");
    expect(getSeasonFocus("spring")).toBe("balanced");
  });

  it("keeps an eligible two-day Sahara trip among the summer picks, never a circuit", () => {
    for (const month of [6, 7, 8, 9, 10]) {
      const season = month === 9 || month === 10 ? "autumn" : "summer";
      const picks = pickSeasonalTrips(excursions, circuits, season, "monastir", 4, month);
      expect(picks.some(isCircuit)).toBe(false);
      expect(picks.some((t) => t.durationDays === 2)).toBe(true);
    }
    const december = pickSeasonalTrips(excursions, circuits, "winter", "monastir", 4, 12);
    expect(december.filter(isCircuit)).toHaveLength(3);
  });

  it("recommends hotel excursions in summer and circuits in winter", () => {
    const summer = pickSeasonalTrips(excursions, circuits, "summer", "monastir");
    expect(summer).toHaveLength(4);
    expect(summer.some(isCircuit)).toBe(false);

    const winter = pickSeasonalTrips(excursions, circuits, "winter", "monastir");
    expect(winter).toHaveLength(4);
    expect(winter.filter(isCircuit)).toHaveLength(3);
    // One long journey, one middle-length and one short, not three of a kind.
    expect(winter.filter(isCircuit).some((t) => t.durationDays >= 8)).toBe(true);
    for (const tour of winter.filter(isCircuit)) {
      expect(tour.recommendedSeasons).toContain("winter");
    }

    const spring = pickSeasonalTrips(excursions, circuits, "spring", "tunis");
    expect(spring.filter(isCircuit)).toHaveLength(2);
    expect(spring.filter((t) => !isCircuit(t))).toHaveLength(2);
  });

  it("follows a chosen season, then the travel dates, then today", () => {
    expect(
      resolveTravelSeason({ chosen: "winter", travelFrom: "2027-07-10", today: "2027-04-01" }),
    ).toEqual({ season: "winter", source: "chosen", month: null });
    expect(
      resolveTravelSeason({ chosen: null, travelFrom: "2027-07-10", today: "2027-04-01" }),
    ).toEqual({ season: "peak-summer", source: "dates", month: 7 });
    expect(
      resolveTravelSeason({ chosen: null, travelFrom: null, today: "2027-11-03" }),
    ).toEqual({ season: "autumn", source: "today", month: 11 });
    expect(
      resolveTravelSeason({ chosen: "monsoon", travelFrom: "bad", today: null }),
    ).toEqual({ season: "spring", source: "default", month: null });
  });
});

describe("circuit discovery", () => {
  it("narrows by recommended season without closing routes that still run", () => {
    const winter = filterCircuits(routes, { ...NO_CIRCUIT_FILTERS, season: "winter" });
    expect(winter.map((c) => c.slug)).toContain("three-day-sahara-camel-bivouac-trek");
    expect(winter.map((c) => c.slug)).not.toContain("eleven-day-classic-grand-tour-cap-bon-zaghouan");

    const camel = routes.find((c) => c.slug === "three-day-sahara-camel-bivouac-trek")!;
    // Every circuit runs November–April only (operator rule, December 2026).
    expect(getCircuitDateFit(camel, "2027-07-15")).toBe("closed");
    expect(getCircuitDateFit(camel, "2027-01-15")).toBe("best");
    const grand = routes.find((c) => c.slug === "eleven-day-classic-grand-tour-cap-bon-zaghouan")!;
    expect(getCircuitDateFit(grand, "2027-07-15")).toBe("closed");
    expect(getCircuitDateFit(grand, "2027-10-31")).toBe("closed");
    expect(getCircuitDateFit(grand, "2027-11-01")).not.toBe("closed");
    // Eleven days from 20 April end on 30 April; from 21 April they would end in May.
    expect(getCircuitDateFit(grand, "2027-04-20")).not.toBe("closed");
    expect(getCircuitDateFit(grand, "2027-04-21")).toBe("closed");
    // With a night in a desert camp the season is December to March.
    const camp = routes.find((c) => c.slug === "ten-day-grand-tour-of-tunisia")!;
    expect(getCircuitDateFit(camp, "2027-11-30")).toBe("closed");
    expect(getCircuitDateFit(camp, "2027-12-01")).not.toBe("closed");
    expect(getCircuitDateFit(camp, "2027-03-22")).not.toBe("closed");
    expect(getCircuitDateFit(camp, "2027-03-23")).toBe("closed");
    expect(
      filterCircuits(routes, { ...NO_CIRCUIT_FILTERS, date: "2027-07-15" }).map((c) => c.slug),
    ).not.toContain("three-day-sahara-camel-bivouac-trek");
  });

  it("finds routes by interest, tier and price", () => {
    const north = filterCircuits(routes, { ...NO_CIRCUIT_FILTERS, theme: "north" });
    expect(north.map((c) => c.slug)).toEqual(
      expect.arrayContaining(["nine-day-unesco-heritage-journey", "eleven-day-coast-to-coast-road-trip"]),
    );
    const trek = filterCircuits(routes, { ...NO_CIRCUIT_FILTERS, theme: "trek" });
    expect(trek.every((c) => /camel|trek/.test(c.slug))).toBe(true);
    const onRequest = filterCircuits(routes, { ...NO_CIRCUIT_FILTERS, price: "on-request" });
    expect(onRequest.map((c) => c.slug)).toContain("nine-day-unesco-heritage-journey");
    expect(onRequest.every((c) => c.standard === null && c.vip === null)).toBe(true);
    const priced = filterCircuits(routes, { ...NO_CIRCUIT_FILTERS, price: "priced" });
    expect(priced.map((c) => c.slug)).toContain("ten-day-grand-tour-of-tunisia");
    expect(filterCircuits(routes, { ...NO_CIRCUIT_FILTERS, format: "vip" }).length).toBeGreaterThan(0);
  });

  it("reads and writes its choices in the address", () => {
    const parsed = parseCircuitFilters(
      new URLSearchParams("days=9&season=winter&theme=heritage&format=vip&price=on-request&date=2027-02-01&x=1"),
    );
    expect(parsed).toEqual({
      days: 9, season: "winter", theme: "heritage", format: "vip", price: "on-request", date: "2027-02-01",
      start: null, stay: null, budget: null, collection: null,
    });
    expect(serializeCircuitFilters(parsed)).toBe(
      "days=9&season=winter&theme=heritage&format=vip&price=on-request&date=2027-02-01",
    );
    expect(parseCircuitFilters(new URLSearchParams("days=99&season=x&date=soon"))).toEqual(NO_CIRCUIT_FILTERS);
    // Summer is outside the circuit season: an old summer link shows every route.
    expect(parseCircuitFilters(new URLSearchParams("season=peak-summer")).season).toBeNull();
    expect(parseCircuitFilters(new URLSearchParams("season=summer")).season).toBeNull();
  });
});
