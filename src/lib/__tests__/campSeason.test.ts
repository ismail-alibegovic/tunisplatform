import { describe, expect, it } from "vitest";
import { getNextAvailableDates, isDateAvailableForTour } from "@/lib/availability";
import { campNightOf, CAMP_MONTHS } from "@/lib/campSeason";
import { getCircuitPlan } from "@/lib/circuitPlan";
import { tripEndDate } from "@/lib/circuitSeason";
import { loadCatalogDatasetFromDisk } from "@/lib/data";
import { getListedHotel, searchPickupHotels } from "@/lib/hotelPickup";
import { packageMonths, PACKAGES } from "@/lib/packages";
import { DEPARTURE_HUB_SLUGS } from "@/types/domain";

const tours = (await loadCatalogDatasetFromDisk()).tours;
const bySlug = new Map(tours.map((t) => [t.slug, t]));
const inCampSeason = (iso: string) => (CAMP_MONTHS as readonly number[]).includes(Number(iso.slice(5, 7)));
const now = new Date("2027-01-10T08:00:00");

describe("nights in a desert camp: December to March only", () => {
  const camps = tours.filter((t) => t.campNight);

  it("marks every trip whose programme includes a camp night", () => {
    const CAMP_NIGHT = /\bcamps?\b|bivouac|tented/i;
    for (const tour of tours) {
      const nights = tour.checkpoints.filter((c) => c.type === "overnight");
      const text = [...nights.flatMap((n) => [n.title, n.summary]), ...tour.included].join(" ");
      const choice = /camp or|or a camp|camp transfer|in a camp from December/i.test(text) || tour.departureOptions.some((o) => o.variants.some((v) => v.option === "hotel"));
      if (tour.durationDays > 1 && CAMP_NIGHT.test(text) && !choice) expect(tour.campNight, tour.slug).toBe(true);
    }
    expect(camps.length).toBeGreaterThan(15);
  });

  it("marks every circuit that shows a night in the desert", () => {
    for (const tour of tours.filter((t) => t.durationDays >= 3)) {
      const camp = getCircuitPlan(tour, "en").stays.some((stay) => stay.type === "desert-camp");
      if (camp) expect(tour.campNight, tour.slug).toBe(true);
    }
  });

  it("never offers a camp trip that is not over by 31 March", () => {
    for (const tour of camps) {
      // New Year programmes run on fewer months, never on others.
      expect((tour.operatingMonths ?? []).every((m) => [1, 2, 3, 12].includes(m)), tour.slug).toBe(true);
      expect(tour.operatingMonths, tour.slug).toContain(12);
      for (const option of tour.departureOptions.filter((o) => o.isAvailable)) {
        const dates = getNextAvailableDates(tour, option.citySlug, 400, now);
        expect(dates.length, tour.slug).toBeGreaterThan(0);
        for (const date of dates) {
          expect(inCampSeason(date) && inCampSeason(tripEndDate(date, tour.durationDays)!), `${tour.slug} ${date}`).toBe(true);
        }
      }
    }
  });

  it("keeps the hotel night all year and the camp night from December to March", () => {
    const tour = bySlug.get("two-day-sahara-express")!;
    const variants = tour.departureOptions[0].variants;
    const months = (option: string) => {
      const variant = variants.find((v) => v.option === option)!;
      const dates = getNextAvailableDates(campNightOf(tour, variant.option), "monastir", 400, now);
      return new Set(dates.map((d) => Number(d.slice(5, 7))));
    };
    expect(months("hotel").size).toBe(12);
    expect([...months("camp")].sort((a, b) => a - b)).toEqual([1, 2, 3, 12]);
  });

  it("says why a camp date is refused", () => {
    const tour = bySlug.get("two-day-ksar-ghilane-matmata")!;
    const july = isDateAvailableForTour(tour, "2027-07-05", "monastir", now);
    expect(july.available).toBe(false);
    expect(july.campSeason).toBe("starts-out-of-season");
    expect(july.reason).toMatch(/December to March/);
  });

  it("opens packages with a camp from December to March and leaves the others alone", () => {
    const months = (slug: string) => packageMonths(PACKAGES.find((p) => p.slug === slug)!, bySlug);
    expect(months("sahara-and-beyond")).toEqual([1, 2, 3, 12]);
    expect(months("djerba-sahara-adventure")).toEqual([1, 2, 3, 12]);
    expect(months("essential-tunisia")).toHaveLength(12);
  });
});

describe("where a trip starts", () => {
  it("has hotels to choose from in every town excursions leave from", () => {
    for (const town of DEPARTURE_HUB_SLUGS) {
      const [first] = searchPickupHotels(town, "", 500);
      expect(first, town).toBeDefined();
      expect(getListedHotel(first.hotel.id, town)?.display, town).toBe(first.hotel.display);
    }
  });

  it("lets every circuit start and end at an airport, Djerba circuits at Djerba's own", () => {
    for (const tour of tours.filter((t) => t.durationDays >= 3)) {
      const plan = getCircuitPlan(tour, "en");
      const airports = tour.primaryDepartureCity === "djerba"
        ? ["djerba-airport"]
        : ["monastir-airport", "enfidha-airport", "tunis-airport"];
      expect(plan.arrival, tour.slug).toEqual([...airports, "hotel"]);
      expect(plan.departure, tour.slug).toEqual([...airports, "hotel"]);
      // Agreed in December 2026: the airport transfer is part of the circuit's price.
      expect(plan.endpointNote, tour.slug).toMatch(/both transfers are included/);
      expect(getCircuitPlan(tour, "pl").endpointNote, tour.slug).toMatch(/Oba transfery są w cenie/);
      expect(JSON.stringify(tour.checkpoints), tour.slug).not.toMatch(/airport[^"]*on request/i);
    }
  });
});
