import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isIslandTour } from "@/lib/hubRegion";
import {
  countBeds,
  defaultRooms,
  formatNights,
  getCircuitPlan,
  maxBeachNights,
} from "@/lib/circuitPlan";
import {
  CIRCUIT_COLLECTIONS,
  collectionsForSeason,
  filterCircuits,
  inCollection,
  NO_CIRCUIT_FILTERS,
} from "@/lib/circuitFilters";
import { toCircuitSummary } from "@/lib/circuitView";
import { getLocalizedCircuits } from "@/lib/localizeData";
import { TourSchema, type Tour } from "@/types/domain";

const NEW = [
  "five-day-authentic-tunisia-zaghouan-carthage-cap-bon",
  "eight-day-coast-and-oasis-from-your-hotel",
  "eleven-day-classic-grand-tour-cap-bon-zaghouan",
  "eight-day-roman-north-west-bizerte-dougga-sbeitla",
];

const PRICED_NEW: Record<string, number> = {
  "eight-day-coast-and-oasis-from-your-hotel": 950,
  "eleven-day-classic-grand-tour-cap-bon-zaghouan": 1250,
  "eight-day-roman-north-west-bizerte-dougga-sbeitla": 950,
};

const raw = JSON.parse(
  readFileSync(path.join(process.cwd(), "data/excursions.json"), "utf8"),
) as unknown[];
const tours = raw.map((record) => TourSchema.parse(record));
const circuits = tours.filter((tour) => tour.durationDays >= 3);
const overlays = JSON.parse(
  readFileSync(path.join(process.cwd(), "data/i18n/pl/excursions.pl.json"), "utf8"),
) as Record<string, Record<string, unknown>>;

describe("circuit plans", () => {
  it("resolves a plan for every circuit in both languages", () => {
    for (const tour of circuits) {
      for (const locale of ["en", "pl"] as const) {
        const plan = getCircuitPlan(tour, locale);
        expect(plan.days).toHaveLength(tour.durationDays);
        expect(plan.nights).toBe(tour.durationDays - 1);
        const nights = plan.stays.flatMap((stay) => stay.nights);
        expect(new Set(nights).size).toBe(nights.length);
        expect(plan.guideLanguages.length).toBeGreaterThan(0);
        expect(plan.arrival).toContain("hotel");
      }
    }
  });

  it("gives every night of the new journeys a place to sleep and ends on the last day", () => {
    for (const slug of NEW) {
      const tour = circuits.find((t) => t.slug === slug)!;
      const plan = getCircuitPlan(tour, "en");
      expect(plan.explicit).toBe(true);
      plan.days.forEach((day) => {
        if (day.day < tour.durationDays) {
          expect(plan.stays.some((stay) => stay.id === day.stayId)).toBe(true);
        } else {
          expect(day.stayId).toBeNull();
        }
      });
      expect(plan.stays.flatMap((s) => s.nights)).toHaveLength(tour.durationDays - 1);
    }
  });

  it("claims no confirmed property, partner, price or guaranteed departure", () => {
    for (const slug of NEW) {
      const tour = circuits.find((t) => t.slug === slug)!;
      expect(tour.confirmationStatus).toBe("sample-unconfirmed");
      for (const stay of tour.circuit!.accommodations) {
        expect(stay.status).not.toBe("operator-confirmed");
        expect(stay.name).toBeNull();
      }
      expect(tour.circuit).not.toHaveProperty("optionalExperiences");
      expect(tour.circuit!.pricing.singleSupplement).toBeNull();
      // Standard is priced only where the client set a price (or an 8-day rule);
      // VIP stays on request on every new journey.
      for (const variant of tour.departureOptions.flatMap((o) => o.variants)) {
        if (variant.tourType === "private" || !PRICED_NEW[slug]) {
          expect(variant.priceRule.basis).toBe("on-request");
          expect(variant.priceRule.adultPrice).toBeNull();
        } else {
          expect(variant.priceRule.adultPrice).toBe(PRICED_NEW[slug]);
        }
      }
      const text = JSON.stringify({ en: tour, pl: overlays[slug] });
      // A disclaimer such as "not a guaranteed departure" is fine; a promise is not.
      expect(text).not.toMatch(/Dar Zaghouan|(?<!not a )guaranteed departure|départ garanti/i);
      // The reference is kept in the data for the operator, never in the visible text.
      expect(JSON.stringify({ ...tour, circuit: undefined, sourceUrls: [] })).not.toMatch(/carrefour/i);
    }
  });

  it("starts and ends Djerba's own circuits at the hotel, with no airport or beach stay", () => {
    const island = circuits.filter(isIslandTour);
    expect(island).toHaveLength(2);
    for (const tour of island) {
      const plan = getCircuitPlan(tour, "en");
      expect(plan.arrival).toEqual(["hotel"]);
      expect(plan.departure).toEqual(["hotel"]);
      expect(plan.beachNights).toBeNull();
      expect(plan.endpointNote).toMatch(/Djerba/);
    }
  });

  it("keeps Djerba and Zarzis out of the mainland circuits' start and end points", () => {
    for (const tour of circuits.filter((c) => !isIslandTour(c))) {
      const plan = getCircuitPlan(tour, "en");
      expect([...plan.arrival, ...plan.departure].join()).not.toMatch(/djerba|zarzis/);
      expect(tour.departureCitySlugs.join()).not.toMatch(/djerba|zarzis/);
    }
  });

  it("never advertises Djerba or Zarzis as a stop, stay or destination of a mainland circuit", () => {
    // Competitor source links stay in the operator data; everything a guest reads must not name them.
    for (const tour of circuits.filter((c) => !isIslandTour(c))) {
      const visible = { ...tour, sourceUrls: [], circuit: tour.circuit ? { ...tour.circuit, sources: [] } : undefined };
      expect(JSON.stringify(visible), tour.slug).not.toMatch(/djerba|d[żz]erb|zarzis/i);
    }
  });

  it("translates every new journey into Polish", async () => {
    const pl = await getLocalizedCircuits("pl");
    for (const slug of NEW) {
      const en = circuits.find((t) => t.slug === slug)!;
      const local = pl.find((t) => t.slug === slug)!;
      expect(local.title).not.toBe(en.title);
      expect(local.summary).not.toBe(en.summary);
      local.checkpoints.forEach((cp, i) => {
        expect(cp.title === en.checkpoints[i].title && cp.summary === en.checkpoints[i].summary).toBe(false);
      });
      for (const variant of local.departureOptions.flatMap((o) => o.variants)) {
        expect(variant.description).not.toMatch(/^(Shared|A private)/);
      }
      const plan = getCircuitPlan(local, "pl");
      const planEn = getCircuitPlan(en, "en");
      // Place names such as "Cap Bon" may read the same in both languages.
      const same = plan.days.filter((day, i) => day.title === planEn.days[i].title);
      expect(same.length).toBeLessThanOrEqual(1);
    }
  });

  it("leaves meals of older circuits to be confirmed rather than guessed", () => {
    const old = circuits.find((t) => t.slug === "seven-day-north-to-south-grand-circuit")!;
    const plan = getCircuitPlan(old, "en");
    expect(plan.explicit).toBe(false);
    expect(plan.days.every((d) => Object.values(d.meals).every((m) => m === "to-confirm"))).toBe(true);
    expect(plan.stays.every((s) => s.status === "illustrative" && s.name === null)).toBe(true);
  });

  it("writes nights, beach nights and rooms the way a guest reads them", () => {
    expect(formatNights([1, 4])).toBe("1, 4");
    expect(formatNights([2, 3, 4, 6])).toBe("2–4, 6");
    expect(maxBeachNights(11)).toBe(3);
    expect(maxBeachNights(14)).toBe(0);
    expect(defaultRooms(3, 0)).toEqual({ double: 1, twin: 0, single: 1, triple: 0 });
    expect(countBeds({ double: 1, twin: 1, single: 1, triple: 1 })).toBe(8);
    for (const tour of circuits) {
      const beach = getCircuitPlan(tour, "en").beachNights;
      if (beach) expect(tour.durationDays + beach.max).toBeLessThanOrEqual(14);
    }
  });
});

describe("circuit discovery", () => {
  const summaries = circuits.map((tour: Tour) => toCircuitSummary(tour));

  it("finds journeys by start point, kind of night and budget", () => {
    const fromAirport = filterCircuits(summaries, { ...NO_CIRCUIT_FILTERS, start: "enfidha-airport" });
    expect(fromAirport.map((c) => c.slug)).toContain(NEW[0]);
    const guesthouses = filterCircuits(summaries, { ...NO_CIRCUIT_FILTERS, stay: "guesthouse" });
    expect(guesthouses.map((c) => c.slug).sort()).toEqual([NEW[0], NEW[2]].sort());
    expect(filterCircuits(summaries, { ...NO_CIRCUIT_FILTERS, stay: "camp" }).length).toBeGreaterThan(0);
    const cheap = filterCircuits(summaries, { ...NO_CIRCUIT_FILTERS, budget: "to-500" });
    expect(cheap.every((c) => (c.standard ?? c.vip)! <= 500)).toBe(true);
  });

  it("builds every collection from existing routes, never empty", () => {
    for (const id of CIRCUIT_COLLECTIONS) {
      const list = summaries.filter((c) => inCollection(c, id));
      expect(list.length, id).toBeGreaterThan(0);
    }
    expect(summaries.filter((c) => inCollection(c, "first-visit")).map((c) => c.slug)).toContain(NEW[0]);
    // Each collection adds something the length filter does not: none is just "N days".
    for (const id of CIRCUIT_COLLECTIONS) {
      const days = new Set(summaries.filter((c) => inCollection(c, id)).map((c) => c.days));
      expect(days.size, id).toBeGreaterThan(1);
    }
  });

  it("orders collections by season: desert first in winter, the sea in summer", () => {
    expect(collectionsForSeason("winter")[0]).toBe("sahara");
    expect(collectionsForSeason("summer")[0]).toBe("beach");
    expect([...collectionsForSeason("spring")].sort()).toEqual([...CIRCUIT_COLLECTIONS].sort());
  });
});

describe("circuit cards", () => {
  it("use the name before the colon and a signature line without a day prefix", async () => {
    const { getShortCircuitTitle, getCircuitSignature } = await import("@/lib/circuitView");
    expect(getShortCircuitTitle("8-Day Roman North-West: Bizerte, Dougga & Sbeitla")).toBe("8-Day Roman North-West");
    expect(getShortCircuitTitle("3-Day Sahara Walk with Camels & Dune Camps")).toBe("3-Day Sahara Walk with Camels & Dune Camps");
    expect(getCircuitSignature({ highlights: ["Day 1: El Jem and Matmata"] })).toBe("El Jem and Matmata");
    for (const tour of circuits) {
      const card = toCircuitSummary(tour);
      expect(card.shortTitle.length, tour.slug).toBeLessThanOrEqual(48);
      expect(card.signature.length, tour.slug).toBeGreaterThan(0);
      expect(card.nights, tour.slug).toBe(tour.durationDays - 1);
    }
  });
});
