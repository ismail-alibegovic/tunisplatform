import { describe, expect, it } from "vitest";
import {
  detectTripConflicts,
  getNextAvailableDates,
  isDateAvailableForTour,
  validateAvailabilityForDate,
  type PlannedTripItem,
} from "@/lib/availability";
import type { Tour, TourAvailability } from "@/types/domain";

const referenceNow = new Date(2026, 5, 1, 10, 0, 0); // 2026-06-01 10:00 local

const baseAvailability: TourAvailability = {
  availableDaysOfWeek: [1, 3, 5], // Mon, Wed, Fri
  blackoutDates: ["2026-06-10"], // Wednesday
  seasonStart: "2026-05-01",
  seasonEnd: "2026-10-31",
  minAdvanceHours: 12,
  maxAdvanceDays: 120,
  instantConfirmation: true,
};

describe("availability engine - date validation", () => {
  it("accepts a valid operating date within season and not blacked out", () => {
    // 2026-06-03 is Wednesday
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-03",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(true);
  });

  it("rejects malformed date strings", () => {
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "03-06-2026",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("INVALID_DATE");
  });

  it("rejects dates in the past", () => {
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-05-29",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("PAST_DATE");
  });

  it("rejects dates outside the seasonal window", () => {
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-11-04",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("OUT_OF_SEASON");
  });

  it("rejects blackout dates even when the day of week matches", () => {
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-10",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("BLACKOUT_DATE");
  });

  it("rejects non-operating days of the week", () => {
    // 2026-06-04 is Thursday
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-04",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("DAY_OF_WEEK_UNAVAILABLE");
  });

  it("enforces minimum advance hours for same-day departures", () => {
    // Same day 2026-06-01 (Monday) at 10:00 -> 08:00 departure already passed
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-01",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("MIN_ADVANCE_NOT_MET");
  });

  it("enforces maxAdvanceDays", () => {
    const res = validateAvailabilityForDate({
      availability: { ...baseAvailability, seasonEnd: undefined },
      date: "2026-12-02",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("MAX_ADVANCE_EXCEEDED");
  });
});

describe("availability engine - tour lookup and next available dates", () => {
  const mockTour: Pick<Tour, "departureOptions"> = {
    departureOptions: [
      {
        citySlug: "monastir",
        cityName: "Monastir",
        isAvailable: true,
        schedule: {
          departureTime: "08:00",
          returnTime: "16:30",
          durationHours: 8.5,
          durationDays: 1,
          overnightIncluded: false,
        },
        availability: baseAvailability,
        pickupLocationIds: [],
        variants: [
          {
            id: "mon-group",
            tourType: "group",
            title: "Group",
            description: "Shared coach",
            languages: ["English"],
            priceRule: {
              id: "r1",
              basis: "per-person",
              currency: "EUR",
              adultPrice: 55,
              childPrice: 35,
              flatPrice: null,
              childMaxAge: 11,
              minParticipants: 1,
              maxParticipants: 30,
              depositPercentage: 30,
            },
          },
        ],
      },
    ],
  };

  it("rejects unsupported departure cities", () => {
    const res = isDateAvailableForTour(
      mockTour,
      "2026-06-03",
      "tunis",
      referenceNow,
    );
    expect(res.available).toBe(false);
    expect(res.code).toBe("CITY_NOT_SUPPORTED");
  });

  it("computes the next available dates skipping blackout dates", () => {
    const nextDates = getNextAvailableDates(
      mockTour,
      "monastir",
      4,
      referenceNow,
    );
    // 2026-06-03 (Wed), 2026-06-05 (Fri), 2026-06-08 (Mon), skips 2026-06-10 (blackout), 2026-06-12 (Fri)
    expect(nextDates).toEqual([
      "2026-06-03",
      "2026-06-05",
      "2026-06-08",
      "2026-06-12",
    ]);
  });
});

describe("availability engine - detectTripConflicts", () => {
  it("returns no conflicts for clean non-overlapping days from the same hub", () => {
    const items: PlannedTripItem[] = [
      {
        id: "i1",
        tourSlug: "el-jem-kairouan",
        tourTitle: "El Jem & Kairouan",
        date: "2026-06-15",
        durationDays: 1,
        durationHours: 8,
        departureCitySlug: "monastir",
        departureTime: "08:00",
        returnTime: "16:00",
      },
      {
        id: "i2",
        tourSlug: "kuriat-islands-catamaran",
        tourTitle: "Kuriat Islands Catamaran",
        date: "2026-06-16",
        durationDays: 1,
        durationHours: 6,
        departureCitySlug: "monastir",
        departureTime: "09:00",
        returnTime: "15:00",
      },
    ];

    expect(detectTripConflicts(items)).toEqual([]);
  });

  it("detects duplicate excursions on the same day", () => {
    const items: PlannedTripItem[] = [
      {
        id: "i1",
        tourSlug: "kuriat-islands-catamaran",
        tourTitle: "Kuriat Islands Catamaran",
        date: "2026-06-16",
        durationDays: 1,
        durationHours: 6,
        departureCitySlug: "monastir",
      },
      {
        id: "i2",
        tourSlug: "kuriat-islands-catamaran",
        tourTitle: "Kuriat Islands Catamaran",
        date: "2026-06-16",
        durationDays: 1,
        durationHours: 6,
        departureCitySlug: "monastir",
      },
    ];

    const conflicts = detectTripConflicts(items);
    expect(conflicts.some((c) => c.code === "DUPLICATE_TOUR_SAME_DAY")).toBe(
      true,
    );
  });

  it("detects 2-day Sahara collision with an excursion scheduled on the second day", () => {
    const items: PlannedTripItem[] = [
      {
        id: "sahara",
        tourSlug: "2-day-express-sahara",
        tourTitle: "2-Day Express Sahara",
        date: "2026-06-20",
        durationDays: 2,
        durationHours: 36,
        departureCitySlug: "monastir",
      },
      {
        id: "next-day",
        tourSlug: "monastir-quad-safari",
        tourTitle: "Monastir Olive-Grove Quad Safari",
        date: "2026-06-21",
        durationDays: 1,
        durationHours: 3,
        departureCitySlug: "monastir",
      },
    ];

    const conflicts = detectTripConflicts(items);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].code).toBe("MULTI_DAY_OVERLAP");
    expect(conflicts[0].affectedDates).toEqual(["2026-06-21"]);
  });

  it("detects same-day time overlap and incompatible same-day departure cities", () => {
    const items: PlannedTripItem[] = [
      {
        id: "a",
        tourSlug: "monastir-ribat-half-day",
        tourTitle: "Monastir Ribat Walk",
        date: "2026-06-18",
        durationDays: 1,
        durationHours: 3.5,
        departureCitySlug: "monastir",
        departureTime: "09:00",
        returnTime: "12:30",
      },
      {
        id: "b",
        tourSlug: "tunis-medina-carthage",
        tourTitle: "Tunis & Carthage",
        date: "2026-06-18",
        durationDays: 1,
        durationHours: 8,
        departureCitySlug: "tunis",
        departureTime: "10:00",
        returnTime: "18:00",
      },
    ];

    const conflicts = detectTripConflicts(items);
    const codes = conflicts.map((c) => c.code);
    expect(codes).toContain("INCOMPATIBLE_DEPARTURE_CITY");
    expect(codes).toContain("SAME_DAY_OVERLAP");
  });

  it("allows well-separated morning and late-afternoon excursions on the same day from the same hub", () => {
    const items: PlannedTripItem[] = [
      {
        id: "morning",
        tourSlug: "monastir-morning-medina",
        tourTitle: "Monastir Medina Morning",
        date: "2026-06-18",
        durationDays: 1,
        durationHours: 3,
        departureCitySlug: "monastir",
        departureTime: "08:30",
        returnTime: "11:30",
      },
      {
        id: "evening",
        tourSlug: "monastir-sunset-horse-ride",
        tourTitle: "Sunset Coastal Ride",
        date: "2026-06-18",
        durationDays: 1,
        durationHours: 2.5,
        departureCitySlug: "monastir",
        departureTime: "16:30",
        returnTime: "19:00",
      },
    ];

    expect(detectTripConflicts(items)).toEqual([]);
  });

  it("warns when multi-day itinerary mixes northern and Sahel departure hubs", () => {
    const items: PlannedTripItem[] = [
      {
        id: "north",
        tourSlug: "tunis-carthage",
        tourTitle: "Tunis & Carthage",
        date: "2026-06-15",
        durationDays: 1,
        durationHours: 8,
        departureCitySlug: "tunis",
      },
      {
        id: "south",
        tourSlug: "el-jem-monastir",
        tourTitle: "El Jem & Monastir",
        date: "2026-06-17",
        durationDays: 1,
        durationHours: 8,
        departureCitySlug: "monastir",
      },
    ];

    const conflicts = detectTripConflicts(items);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].code).toBe("INCOMPATIBLE_DEPARTURE_CITY");
    expect(conflicts[0].severity).toBe("warning");
  });
});
