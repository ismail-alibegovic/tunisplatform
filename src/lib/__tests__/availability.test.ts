import { describe, expect, it } from "vitest";
import {
  AVAILABILITY_STATUS_MESSAGES,
  checkDateSeasonContradiction,
  detectTripConflicts,
  getNextAvailableDates,
  getSeasonForDate,
  getSeasonLabel,
  getSeasonShortLabel,
  isDateAvailableForTour,
  validateAvailabilityForDate,
  type PlannedTripItem,
} from "@/lib/availability";
import { LocalQuoteService } from "@/lib/services/quoteService";
import type { Tour, TourAvailability } from "@/types/domain";

const referenceNow = new Date(2026, 5, 1, 10, 0, 0); // 2026-06-01 10:00 local

const baseAvailability: TourAvailability = {
  availableDaysOfWeek: [1, 3, 5], // Mon, Wed, Fri
  blackoutDates: ["2026-06-10"], // Wednesday
  dateExceptions: ["2026-06-17"], // Wednesday
  seasonStart: "2026-05-01",
  seasonEnd: "2026-10-31",
  availableSeasons: ["spring", "summer", "autumn"],
  operatingMonths: [5, 6, 7, 8, 9, 10],
  minAdvanceHours: 12,
  maxAdvanceDays: 120,
  instantConfirmation: true,
};

describe("availability engine - seasonal mapping & date/season contradictions", () => {
  it("maps meteorological seasons cleanly from ISO dates", () => {
    expect(getSeasonForDate("2026-06-15")).toBe("summer");
    expect(getSeasonForDate("2026-08-31")).toBe("summer");
    expect(getSeasonForDate("2026-09-01")).toBe("autumn");
    expect(getSeasonForDate("2026-11-20")).toBe("autumn");
    expect(getSeasonForDate("2026-12-05")).toBe("winter");
    expect(getSeasonForDate("2026-01-15")).toBe("winter");
    expect(getSeasonForDate("2026-02-28")).toBe("winter");
    expect(getSeasonForDate("2026-03-01")).toBe("spring");
    expect(getSeasonForDate("2026-05-30")).toBe("spring");
    expect(getSeasonForDate("not-a-date")).toBeNull();

    expect(getSeasonLabel("summer")).toBe("Summer (Jun–Aug)");
    expect(getSeasonShortLabel("autumn")).toBe("Autumn");
    expect(getSeasonLabel("all")).toBe("All seasons");
  });

  it("detects date vs season filter contradictions without altering the date", () => {
    const mismatch = checkDateSeasonContradiction("2026-07-15", "winter");
    expect(mismatch.hasContradiction).toBe(true);
    expect(mismatch.dateSeason).toBe("summer");
    expect(mismatch.selectedSeason).toBe("winter");
    expect(mismatch.message).toContain("2026-07-15");
    expect(mismatch.message).toContain("Summer");
    expect(mismatch.message).toContain("Winter");

    const aligned = checkDateSeasonContradiction("2026-07-15", "summer");
    expect(aligned.hasContradiction).toBe(false);
    expect(aligned.message).toBeNull();

    const allFilter = checkDateSeasonContradiction("2026-07-15", "all");
    expect(allFilter.hasContradiction).toBe(false);
  });
});

describe("availability engine - date validation & canonical statuses", () => {
  it("accepts a valid operating date with canonical 'Available' status", () => {
    // 2026-06-03 is Wednesday
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-03",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(true);
    expect(res.status).toBe("available");
    expect(res.statusLabel).toBe(AVAILABILITY_STATUS_MESSAGES.available);
    expect(res.statusLabel).toBe("Available");
  });

  it("rejects malformed date strings", () => {
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "03-06-2026",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("INVALID_DATE");
    expect(res.status).toBe("no-scheduled-departure");
  });

  it("rejects dates in the past", () => {
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-05-29",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("PAST_DATE");
    expect(res.status).toBe("no-scheduled-departure");
  });

  it("returns canonical 'Not operating in this season' for out-of-season dates", () => {
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-11-04",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("OUT_OF_SEASON");
    expect(res.status).toBe("out-of-season");
    expect(res.statusLabel).toBe("Not operating in this season");

    // Also checks availableSeasons when seasonStart/seasonEnd are omitted
    const winterRes = validateAvailabilityForDate({
      availability: {
        ...baseAvailability,
        seasonStart: undefined,
        seasonEnd: undefined,
        operatingMonths: undefined,
        availableSeasons: ["spring", "summer", "autumn"],
      },
      date: "2026-12-09",
      referenceDate: new Date(2026, 10, 1, 10, 0, 0),
    });
    expect(winterRes.available).toBe(false);
    expect(winterRes.status).toBe("out-of-season");
    expect(winterRes.statusLabel).toBe("Not operating in this season");

    // Recurring annual seasonStart/seasonEnd must still allow next-year summer dates
    const nextYearSummer = validateAvailabilityForDate({
      availability: { ...baseAvailability, maxAdvanceDays: 365 },
      date: "2027-07-16", // Friday (operating day 5) inside May–Oct
      referenceDate: new Date(2026, 11, 10, 10, 0, 0),
    });
    expect(nextYearSummer.available).toBe(true);
    expect(nextYearSummer.status).toBe("available");

    const nextYearWinter = validateAvailabilityForDate({
      availability: { ...baseAvailability, maxAdvanceDays: 365 },
      date: "2027-01-15", // Friday in January — outside May–Oct
      referenceDate: new Date(2026, 11, 10, 10, 0, 0),
    });
    expect(nextYearWinter.available).toBe(false);
    expect(nextYearWinter.status).toBe("out-of-season");
    expect(nextYearWinter.statusLabel).toBe("Not operating in this season");
  });

  it("rejects blackoutDates and dateExceptions with canonical message", () => {
    const blackout = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-10",
      referenceDate: referenceNow,
    });
    expect(blackout.available).toBe(false);
    expect(blackout.code).toBe("BLACKOUT_DATE");
    expect(blackout.status).toBe("no-scheduled-departure");
    expect(blackout.statusLabel).toBe("No scheduled departure on this date");

    const exception = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-17",
      referenceDate: referenceNow,
    });
    expect(exception.available).toBe(false);
    expect(exception.code).toBe("BLACKOUT_DATE");
    expect(exception.status).toBe("no-scheduled-departure");
  });

  it("rejects non-operating days of the week with canonical message", () => {
    // 2026-06-04 is Thursday
    const res = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-04",
      referenceDate: referenceNow,
    });
    expect(res.available).toBe(false);
    expect(res.code).toBe("DAY_OF_WEEK_UNAVAILABLE");
    expect(res.status).toBe("no-scheduled-departure");
    expect(res.statusLabel).toBe("No scheduled departure on this date");
  });

  it("enforces minimum advance hours and maxAdvanceDays", () => {
    const sameDay = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-01",
      referenceDate: referenceNow,
    });
    expect(sameDay.available).toBe(false);
    expect(sameDay.code).toBe("MIN_ADVANCE_NOT_MET");

    const tooFar = validateAvailabilityForDate({
      availability: {
        ...baseAvailability,
        seasonEnd: undefined,
        operatingMonths: undefined,
        availableSeasons: ["summer", "autumn", "winter", "spring"],
      },
      date: "2026-12-02",
      referenceDate: referenceNow,
    });
    expect(tooFar.available).toBe(false);
    expect(tooFar.code).toBe("MAX_ADVANCE_EXCEEDED");
  });

  it("returns 'Sold out' ONLY when real capacity data exists and remainingSeats === 0", () => {
    // Without capacity data -> never sold out
    const noCapacity = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-03",
      referenceDate: referenceNow,
    });
    expect(noCapacity.status).toBe("available");

    // With remainingSeats > 0 -> available
    const seatsLeft = validateAvailabilityForDate({
      availability: {
        ...baseAvailability,
        capacityByDate: { "2026-06-03": 6 },
      },
      date: "2026-06-03",
      referenceDate: referenceNow,
    });
    expect(seatsLeft.available).toBe(true);
    expect(seatsLeft.status).toBe("available");
    expect(seatsLeft.remainingSeats).toBe(6);

    // With remainingSeats === 0 -> Sold out
    const soldOut = validateAvailabilityForDate({
      availability: {
        ...baseAvailability,
        capacityByDate: { "2026-06-03": 0 },
      },
      date: "2026-06-03",
      referenceDate: referenceNow,
    });
    expect(soldOut.available).toBe(false);
    expect(soldOut.code).toBe("SOLD_OUT");
    expect(soldOut.status).toBe("sold-out");
    expect(soldOut.statusLabel).toBe("Sold out");
  });

  it("returns canonical 'On request' and 'Availability to be confirmed' statuses accurately", () => {
    const onReq = validateAvailabilityForDate({
      availability: baseAvailability,
      date: "2026-06-03",
      referenceDate: referenceNow,
      isOnRequest: true,
    });
    expect(onReq.available).toBe(true);
    expect(onReq.status).toBe("on-request");
    expect(onReq.statusLabel).toBe("On request");

    const tbc = validateAvailabilityForDate({
      availability: { ...baseAvailability, instantConfirmation: false },
      date: "2026-06-03",
      referenceDate: referenceNow,
    });
    expect(tbc.available).toBe(true);
    expect(tbc.status).toBe("to-be-confirmed");
    expect(tbc.statusLabel).toBe("Availability to be confirmed");
  });
});

describe("availability engine - tour lookup and next available dates", () => {
  const mockTour: Pick<Tour, "departureOptions" | "availableSeasons"> = {
    availableSeasons: ["spring", "summer", "autumn"],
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
    expect(res.status).toBe("no-scheduled-departure");
  });

  it("computes the next available dates skipping blackout dates and date exceptions", () => {
    const nextDates = getNextAvailableDates(
      mockTour,
      "monastir",
      5,
      referenceNow,
    );
    // Skips 2026-06-10 (blackout) and 2026-06-17 (dateException)
    expect(nextDates).toEqual([
      "2026-06-03",
      "2026-06-05",
      "2026-06-08",
      "2026-06-12",
      "2026-06-15",
    ]);
  });
});

describe("availability engine - detectTripConflicts", () => {
  it("returns no conflicts for clean non-overlapping days from the same city", () => {
    const items: PlannedTripItem[] = [
      {
        id: "i1",
        tourSlug: "el-jem-kairouan",
        tourTitle: "El Jem & Kairouan",
        date: "2026-06-15",
        durationDays: 1,
        durationHours: 9.5,
        departureCitySlug: "monastir",
        departureTime: "07:45",
        returnTime: "17:15",
      },
      {
        id: "i2",
        tourSlug: "kuriat-islands-catamaran",
        tourTitle: "Kuriat Islands Catamaran",
        date: "2026-06-16",
        durationDays: 1,
        durationHours: 7.5,
        departureCitySlug: "monastir",
        departureTime: "09:15",
        returnTime: "16:45",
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

  it("detects 2-day Sahara collision with an excursion scheduled on Day 2 and provides suggestions", () => {
    const items: PlannedTripItem[] = [
      {
        id: "sahara",
        tourSlug: "two-day-sahara-express",
        tourTitle: "2-Day Sahara Express",
        date: "2026-06-20",
        durationDays: 2,
        durationHours: 37,
        departureCitySlug: "monastir",
        departureTime: "06:30",
        returnTime: "19:30 (+1 day)",
      },
      {
        id: "next-day",
        tourSlug: "sahel-olive-groves-quad-safari",
        tourTitle: "Monastir Olive-Grove Quad Safari",
        date: "2026-06-21",
        durationDays: 1,
        durationHours: 2.5,
        departureCitySlug: "monastir",
      },
    ];

    const conflicts = detectTripConflicts(items);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].code).toBe("MULTI_DAY_OVERLAP");
    expect(conflicts[0].affectedDates).toEqual(["2026-06-21"]);
    expect(conflicts[0].suggestions?.length).toBeGreaterThanOrEqual(1);
    expect(conflicts[0].suggestions?.[0].date).toBe("2026-06-22");
  });

  it("warns on tight turnaround after a late 2-day Sahara return before an early next-morning departure", () => {
    const items: PlannedTripItem[] = [
      {
        id: "sahara",
        tourSlug: "two-day-sahara-express",
        tourTitle: "2-Day Sahara Express",
        date: "2026-06-20",
        durationDays: 2,
        durationHours: 37,
        departureCitySlug: "monastir",
        departureTime: "06:30",
        returnTime: "19:30 (+1 day)",
      },
      {
        id: "early-tour",
        tourSlug: "tunis-medina-carthage-sidi-bou-said",
        tourTitle: "Tunis & Carthage",
        date: "2026-06-22",
        durationDays: 1,
        durationHours: 11,
        departureCitySlug: "monastir",
        departureTime: "07:00",
        returnTime: "18:00",
      },
    ];

    const conflicts = detectTripConflicts(items);
    expect(conflicts.some((c) => c.code === "TIGHT_TRANSFER_WINDOW")).toBe(
      true,
    );
    expect(
      conflicts.find((c) => c.code === "TIGHT_TRANSFER_WINDOW")?.severity,
    ).toBe("warning");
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

  it("allows well-separated morning and late-afternoon excursions on the same day from the same city", () => {
    const items: PlannedTripItem[] = [
      {
        id: "morning",
        tourSlug: "monastir-morning-medina",
        tourTitle: "Monastir Medina Morning",
        date: "2026-06-18",
        durationDays: 1,
        durationHours: 3.5,
        departureCitySlug: "monastir",
        departureTime: "09:00",
        returnTime: "12:30",
      },
      {
        id: "evening",
        tourSlug: "monastir-sunset-camel",
        tourTitle: "Sunset Camel Caravan",
        date: "2026-06-18",
        durationDays: 1,
        durationHours: 2.5,
        departureCitySlug: "monastir",
        departureTime: "15:30",
        returnTime: "18:00",
      },
    ];

    expect(detectTripConflicts(items)).toEqual([]);
  });

  it("warns when multi-day itinerary mixes northern and Sahel departure cities", () => {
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
        durationHours: 9.5,
        departureCitySlug: "monastir",
      },
    ];

    const conflicts = detectTripConflicts(items);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].code).toBe("INCOMPATIBLE_DEPARTURE_CITY");
    expect(conflicts[0].severity).toBe("warning");
  });

  it("validates seasonal, weekday, and city constraints with alternative suggestions when tours catalog is provided", () => {
    const winterTour = {
      slug: "cultural-year-round",
      title: "Year-Round Heritage",
      availableSeasons: ["summer", "autumn", "winter", "spring"],
      operatingMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      departureOptions: [
        {
          citySlug: "monastir",
          cityName: "Monastir",
          isAvailable: true,
          schedule: {
            departureTime: "08:30",
            returnTime: "13:30",
            durationHours: 5,
            durationDays: 1,
            overnightIncluded: false,
          },
          availability: {
            availableDaysOfWeek: [0, 1, 2, 3, 4, 5, 6],
            blackoutDates: [],
            dateExceptions: [],
            minAdvanceHours: 12,
            maxAdvanceDays: 365,
            instantConfirmation: true,
          },
          pickupLocationIds: [],
          variants: [
            {
              id: "v1",
              tourType: "group",
              title: "Group",
              description: "Group",
              languages: ["English"],
              priceRule: {
                id: "r1",
                basis: "per-person",
                currency: "EUR",
                adultPrice: 40,
                childPrice: 25,
                flatPrice: null,
                childMaxAge: 11,
                minParticipants: 1,
                maxParticipants: 20,
                depositPercentage: 30,
              },
            },
          ],
        },
      ],
    } as unknown as Tour;

    const summerOnlyTour = {
      ...winterTour,
      slug: "summer-boat",
      title: "Summer Boat",
      availableSeasons: ["spring", "summer", "autumn"],
      operatingMonths: [5, 6, 7, 8, 9, 10],
      departureOptions: [
        {
          ...winterTour.departureOptions[0],
          availability: {
            ...winterTour.departureOptions[0].availability,
            availableSeasons: ["spring", "summer", "autumn"],
            operatingMonths: [5, 6, 7, 8, 9, 10],
            availableDaysOfWeek: [1, 3, 5],
          },
        },
      ],
    } as unknown as Tour;

    const janRef = new Date(2026, 0, 5, 9, 0, 0);
    const items: PlannedTripItem[] = [
      {
        id: "boat-jan",
        tourSlug: "summer-boat",
        tourTitle: "Summer Boat",
        date: "2026-01-14",
        durationDays: 1,
        durationHours: 5,
        departureCitySlug: "monastir",
      },
    ];

    const conflicts = detectTripConflicts(items, {
      tours: [summerOnlyTour, winterTour],
      referenceDate: janRef,
    });

    expect(conflicts.some((c) => c.code === "OUT_OF_SEASON")).toBe(true);
    const outOfSeason = conflicts.find((c) => c.code === "OUT_OF_SEASON")!;
    expect(
      outOfSeason.suggestions?.some((s) => s.type === "alternative-tour"),
    ).toBe(true);
    expect(
      outOfSeason.suggestions?.some(
        (s) => s.tourSlug === "cultural-year-round",
      ),
    ).toBe(true);
  });
});

describe("quote service - transfer request schema and creation", () => {
  it("validates and creates demo-only transfer requests with TNT reference", () => {
    const svc = new LocalQuoteService();
    const created = svc.submitTransferRequest({
      direction: "airport-to-hotel",
      airport: "Monastir Habib Bourguiba International Airport (MIR)",
      destinationOrHotel: "Iberostar Selection Kuriat Palace, Skanes",
      date: "2026-07-12",
      time: "14:30",
      adults: 2,
      children: 1,
      luggage: 3,
      flightNumber: "TU 412",
      customerName: "Claire Bennett",
      email: "claire.bennett@example.test",
      phone: "+44 7700 900112",
      notes: "Child booster seat requested if available.",
    });

    expect(created.reference.startsWith("TNT-")).toBe(true);
    expect(created.demoOnly).toBe(true);
    expect(created.direction).toBe("airport-to-hotel");
    expect(created.adults).toBe(2);
    expect(created.children).toBe(1);
  });
});
