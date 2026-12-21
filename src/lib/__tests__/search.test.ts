import { describe, expect, it } from "vitest";
import {
  evaluateCatalogue,
  getFilterSuitability,
} from "@/components/tours/catalogueEngine";
import {
  getTourQuery,
  parseInitialCatalogueFilters,
  serializeCatalogueFilters,
} from "@/components/tours/catalogueFilters";
import { getSeasonSuitability } from "@/lib/availability";
import { countSeasonLimits, pickForSeason } from "@/lib/seasonPicks";
import { getServerCatalogService } from "@/lib/services/catalogServer";
import { toTourIndex } from "@/lib/tourIndex";
import { DEPARTURE_HUB_SLUGS, SEASONS } from "@/types/domain";

const getTours = async () => (await getServerCatalogService()).getAllTours();
const search = (
  tours: Awaited<ReturnType<typeof getTours>>,
  params: Record<string, string>,
) =>
  evaluateCatalogue(
    tours,
    parseInitialCatalogueFilters(params),
    "recommended",
    "en",
  ).availableTours.map(({ tour }) => tour.slug);

describe("booking card search", () => {
  it("finds the same trips in the slim index as in the full catalogue", async () => {
    const tours = await getTours();
    const index = toTourIndex(tours);
    for (const city of DEPARTURE_HUB_SLUGS) {
      for (const season of SEASONS) {
        for (const duration of ["all", "half-day", "full-day", "two-day"]) {
          const params = { city, season, duration, adults: "2", children: "1" };
          expect(search(index, params)).toEqual(search(tours, params));
        }
      }
    }
  });

  it("groups short outings with half-day trips and excludes longer circuits", async () => {
    const tours = await getTours();
    const days = (duration: string) =>
      new Set(
        search(tours, { duration }).map(
          (slug) => tours.find((t) => t.slug === slug)!.durationDays,
        ),
      );
    expect(days("two-day")).toEqual(new Set([2]));
    expect(days("full-day")).toEqual(new Set([1]));
    expect(days("multi-day")).toEqual(new Set([1, 2]));
    expect(search(tours, { duration: "half-day" })).toContain(
      "monastir-ribat-medina-half-day",
    );
  });

  it("applies the price limit to the chosen Standard or VIP option", async () => {
    const tours = await getTours();
    const params = { city: "monastir", duration: "half-day", maxPrice: "30" };
    const slug = "monastir-ribat-medina-half-day";

    expect(search(tours, { ...params, format: "standard" })).toContain(slug);
    expect(search(tours, { ...params, format: "vip" })).not.toContain(slug);
  });

  it("keeps the party in the address and hands it to the booking panel", () => {
    const filters = parseInitialCatalogueFilters({
      city: "sousse",
      date: "2027-05-04",
      adults: "2",
      children: "3",
    });
    expect(filters.travellers).toBe("5");
    const params = serializeCatalogueFilters(filters);
    expect(params.get("adults")).toBe("2");
    expect(params.get("children")).toBe("3");
    expect(getTourQuery(filters)).toBe("date=2027-05-04&adults=2&children=3&city=sousse");
  });

  it("puts trips that suit the season before trips in strong heat", async () => {
    const tours = await getTours();
    const filters = parseInitialCatalogueFilters({ season: "peak-summer" });
    const fits = evaluateCatalogue(
      tours,
      filters,
      "recommended",
      "en",
    ).availableTours.map(({ tour }) => getFilterSuitability(tour, filters));
    expect(fits).toContain("heat-caution");
    expect(fits).not.toContain("out-of-season");
    expect(fits.indexOf("heat-caution")).toBeGreaterThan(
      fits.lastIndexOf("ideal"),
    );
  });
});

describe("season planner", () => {
  it("offers four fitting trips from every mainland town in every season, and up to four fitting Djerba trips on the island", async () => {
    const tours = await getTours();
    for (const city of DEPARTURE_HUB_SLUGS) {
      for (const season of SEASONS) {
        const picks = pickForSeason(tours, season, city);
        const fitting = tours.filter(
          (t) =>
            t.departureCitySlugs.includes(city) &&
            ["ideal", "available"].includes(getSeasonSuitability(t, season, city)),
        );
        expect(picks, `${city} ${season}`).toHaveLength(
          city === "djerba" ? Math.min(fitting.length, 4) : 4,
        );
        expect(picks.length, `${city} ${season}`).toBeGreaterThan(0);
        for (const tour of picks) {
          expect(tour.departureCitySlugs).toContain(city);
          expect(["ideal", "available"]).toContain(
            getSeasonSuitability(tour, season, city),
          );
        }
      }
    }
  });

  it("never suggests a boat in winter or the desert in July", async () => {
    const tours = await getTours();
    const winter = tours.filter(
      (t) => getSeasonSuitability(t, "winter") === "out-of-season",
    );
    expect(winter.map((t) => t.slug)).toContain("kuriat-islands-sea-escape");
    for (const tour of tours.filter((t) => t.category === "sahara-desert")) {
      const july = tour.operatingMonths?.includes(7) ?? true;
      expect(getSeasonSuitability(tour, 7), tour.slug).toBe(july ? "heat-caution" : "out-of-season");
    }
    expect(countSeasonLimits(tours, "peak-summer", "monastir").heat).toBeGreaterThan(0);
    expect(countSeasonLimits(tours, "winter", "monastir").resting).toBeGreaterThan(0);
  });
});
