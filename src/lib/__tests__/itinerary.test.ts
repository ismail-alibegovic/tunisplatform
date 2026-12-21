import { describe, expect, it } from "vitest";
import { getRoadRoutes } from "@/lib/data";
import { parseClock } from "@/lib/dayline";
import {
  decodePolyline,
  getCityItinerary,
  getMatchingRoad,
  splitLineAtStops,
} from "@/lib/itinerary";
import { getServerCatalogService, loadCatalogDatasetFromDisk } from "@/lib/services/catalogServer";

const getAllTours = async () => (await loadCatalogDatasetFromDisk()).tours;
const getAllCities = async () =>
  (await getServerCatalogService()).getAllDepartureCities();

describe("itinerary by departure city", () => {
  it("keeps every stop in time order and starts and ends in the chosen city", async () => {
    const cities = await getAllCities();
    for (const tour of await getAllTours()) {
      for (const option of tour.departureOptions) {
        const city = cities.find((c) => c.slug === option.citySlug)!;
        const stops = getCityItinerary(tour, option, city);
        const label = `${tour.slug} from ${option.citySlug}`;
        expect(stops, label).toHaveLength(tour.checkpoints.length);
        expect(stops.map((s) => s.order)).toEqual(stops.map((_, i) => i + 1));
        expect(stops[0].locationName, label).toBe(city.name);
        if (tour.durationDays >= 3 || !option.schedule.departureTime) {
          // Circuits, and trips without a confirmed timetable: the guide confirms the timings, so no stop has a clock time.
          expect(stops.every((s) => s.illustrativeTime === undefined), label).toBe(true);
          continue;
        }
        const minutes = stops.map(
          (s) => (s.day - 1) * 1440 + parseClock(s.illustrativeTime)!,
        );
        expect(minutes, label).toEqual([...minutes].sort((a, b) => a - b));
        expect(minutes[0], label).toBe(parseClock(option.schedule.departureTime));
      }
    }
  });

  it("draws a stored road only for the stops it was routed for", async () => {
    const cities = await getAllCities();
    let drawn = 0;
    for (const tour of await getAllTours()) {
      const roads = await getRoadRoutes(tour.slug);
      for (const option of tour.departureOptions) {
        const road = roads[option.citySlug];
        if (!road) continue;
        const city = cities.find((c) => c.slug === option.citySlug)!;
        const stops = getCityItinerary(tour, option, city);
        expect(
          getMatchingRoad(road, stops),
          `${tour.slug} from ${option.citySlug}`,
        ).toBe(road);
        expect(getMatchingRoad(road, stops.slice(1))).toBeUndefined();
        const [lat, lng] = decodePolyline(road.geometry)[0];
        expect(Math.abs(lat - city.coordinates[0])).toBeLessThan(0.05);
        expect(Math.abs(lng - city.coordinates[1])).toBeLessThan(0.05);
        drawn += 1;
      }
    }
    expect(drawn).toBeGreaterThan(150);
  });

  it("cuts a road into one part per leg, in order", async () => {
    const tour = (await getAllTours()).find(
      (t) => t.slug === "seven-day-north-to-south-grand-circuit",
    )!;
    const roads = await getRoadRoutes(tour.slug);
    const road = roads[tour.primaryDepartureCity]!;
    const line = decodePolyline(road.geometry);
    const parts = splitLineAtStops(
      line,
      tour.checkpoints.map((cp) => cp.coordinates),
      road.legs.map((leg) => leg.km),
    );
    expect(parts).toHaveLength(tour.checkpoints.length - 1);
    expect(parts[0][0]).toEqual(line[0]);
    expect(parts.at(-1)!.at(-1)).toEqual(line.at(-1));
    parts.slice(1).forEach((part, i) => {
      expect(part[0]).toEqual(parts[i].at(-1));
    });
  });
});
