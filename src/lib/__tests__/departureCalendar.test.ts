import { describe, expect, it } from "vitest";
import { getNextAvailableDates, isDateAvailableForTour } from "@/lib/availability";
import { circuitSeasonViolation, lastCircuitStartBeforeMay, tripEndDate } from "@/lib/circuitSeason";
import {
  calendarMonths,
  monthGrid,
  monthTitle,
  nearestAvailable,
  shiftIso,
  weekdayNames,
} from "@/lib/departureCalendar";
import { getLocalizedCircuits } from "@/lib/localizeData";

const circuits = await getLocalizedCircuits("en");
const byLength = (days: number) => circuits.find((t) => t.durationDays === days)!;
const at = (iso: string) => new Date(`${iso}T08:00:00Z`);
const month = (iso: string) => Number(iso.slice(5, 7));

describe("departure calendar grid", () => {
  it("starts weeks on Monday and pads the first and last week", () => {
    // 1 February 2027 is a Monday; 1 March 2027 a Monday; 1 April 2027 a Thursday.
    expect(monthGrid("2027-02")[0][0]).toBe("2027-02-01");
    expect(monthGrid("2027-02")).toHaveLength(4);
    const april = monthGrid("2027-04");
    expect(april[0].slice(0, 3)).toEqual([null, null, null]);
    expect(april[0][3]).toBe("2027-04-01");
    expect(april.flat().filter(Boolean)).toHaveLength(30);
    for (const week of april) expect(week).toHaveLength(7);
  });

  it("knows leap years", () => {
    expect(monthGrid("2028-02").flat().filter(Boolean)).toHaveLength(29);
    expect(monthGrid("2027-02").flat().filter(Boolean)).toHaveLength(28);
    expect(shiftIso("2028-02-28", 1)).toBe("2028-02-29");
    expect(shiftIso("2027-02-28", 1)).toBe("2027-03-01");
    expect(shiftIso("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("lists only months with departures, across the new year", () => {
    expect(calendarMonths(["2027-01-04", "2026-12-28", "2026-12-31", "2027-11-01"])).toEqual([
      "2026-12",
      "2027-01",
      "2027-11",
    ]);
  });

  it("moves keyboard focus to the nearest bookable date", () => {
    const set = new Set(["2027-01-04", "2027-01-07", "2027-01-11"]);
    expect(nearestAvailable("2027-01-04", 1, set)).toBe("2027-01-07");
    expect(nearestAvailable("2027-01-04", 7, set)).toBe("2027-01-11");
    expect(nearestAvailable("2027-01-04", -1, set)).toBeNull();
  });

  it("names weekdays and months in each language, Monday first", () => {
    expect(weekdayNames("en-GB")[0].long).toBe("Monday");
    expect(weekdayNames("pl-PL")[0].long).toBe("poniedziałek");
    expect(weekdayNames("de-DE")[6].long).toBe("Sonntag");
    expect(monthTitle("2027-04", "en-GB")).toBe("April 2027");
    expect(monthTitle("2027-04", "fr-FR").toLowerCase()).toBe("avril 2027");
  });
});

describe("circuit start dates: November to April, the whole trip ends by 30 April", () => {
  it("covers circuits of 3, 4, 7 and 11 days", () => {
    for (const days of [3, 4, 7, 11]) expect(byLength(days), `${days} days`).toBeDefined();
  });

  it.each([3, 4, 7, 11])("never offers a %i-day start that ends after 30 April", (days) => {
    const tour = byLength(days);
    for (const option of tour.departureOptions.filter((o) => o.isAvailable)) {
      const dates = getNextAvailableDates(tour, option.citySlug, 400, at("2027-03-01"));
      expect(dates.length, `${tour.slug} ${option.citySlug}`).toBeGreaterThan(0);
      const spring = dates.filter((d) => d < "2027-05-01");
      const last = spring[spring.length - 1];
      expect(last <= lastCircuitStartBeforeMay(2027, days), `${tour.slug} last ${last}`).toBe(true);
      for (const start of dates) {
        const end = tripEndDate(start, days)!;
        expect(circuitSeasonViolation(start, days), `${tour.slug} ${start}`).toBeNull();
        expect([5, 6, 7, 8, 9, 10], `${tour.slug} ${start}`).not.toContain(month(start));
        expect([5, 6, 7, 8, 9, 10], `${tour.slug} ends ${end}`).not.toContain(month(end));
      }
      // The next season opens on 1 November at the earliest.
      expect(dates.find((d) => d >= "2027-05-01")! >= "2027-11-01").toBe(true);
    }
  });

  it("refuses the last day that would spill into May, and accepts the day before", () => {
    // 28 April + 3 days ends 30 April; 29 April + 3 days ends 1 May.
    expect(circuitSeasonViolation("2027-04-28", 3)).toBeNull();
    expect(circuitSeasonViolation("2027-04-29", 3)).toBe("ends-out-of-season");
    expect(circuitSeasonViolation("2027-04-20", 11)).toBeNull();
    expect(circuitSeasonViolation("2027-04-21", 11)).toBe("ends-out-of-season");
    expect(circuitSeasonViolation("2027-10-31", 3)).toBe("starts-out-of-season");
    expect(circuitSeasonViolation("2027-11-01", 7)).toBeNull();
    // Leap year: a February trip may end on 29 February.
    expect(tripEndDate("2028-02-27", 3)).toBe("2028-02-29");
    expect(circuitSeasonViolation("2028-02-27", 3)).toBeNull();
  });

  it("lets a circuit cross the new year", () => {
    const tour = byLength(7);
    const city = tour.departureOptions.find((o) => o.isAvailable)!.citySlug;
    const dates = getNextAvailableDates(tour, city, 400, at("2027-12-01"));
    const crossing = dates.find((d) => d >= "2027-12-26" && d <= "2027-12-31");
    expect(crossing, "a late-December start").toBeDefined();
    expect(tripEndDate(crossing!, 7)! >= "2028-01-01").toBe(true);
  });

  it("never offers a past date, or one inside the notice period", () => {
    for (const tour of circuits) {
      const option = tour.departureOptions.find((o) => o.isAvailable)!;
      const dates = getNextAvailableDates(tour, option.citySlug, 30, at("2027-01-10"));
      expect(dates.every((d) => d > "2027-01-10"), tour.slug).toBe(true);
      expect(isDateAvailableForTour(tour, "2027-01-05", option.citySlug, at("2027-01-10")).available).toBe(false);
    }
  });
});
