import { describe, expect, it } from "vitest";
import {
  calculateBookingPrice,
  calculateTripSummaryTotal,
  getStartingPriceForTour,
} from "@/lib/pricing";
import type { OptionalExtra, Tour, TourPriceRule } from "@/types/domain";

const perPersonRule: TourPriceRule = {
  id: "rule-per-person",
  basis: "per-person",
  currency: "EUR",
  adultPrice: 65,
  childPrice: 40,
  flatPrice: null,
  freeUnderAge: 4,
  childMaxAge: 11,
  minParticipants: 1,
  maxParticipants: 30,
  depositPercentage: 30,
};

const perGroupRule: TourPriceRule = {
  id: "rule-per-group",
  basis: "per-group",
  currency: "EUR",
  adultPrice: null,
  childPrice: null,
  flatPrice: 280,
  childMaxAge: 11,
  minParticipants: 1,
  maxParticipants: 6,
  depositPercentage: 30,
};

const perVehicleRule: TourPriceRule = {
  id: "rule-per-vehicle",
  basis: "per-vehicle",
  currency: "EUR",
  adultPrice: null,
  childPrice: null,
  flatPrice: 320,
  childMaxAge: 11,
  minParticipants: 1,
  maxParticipants: 4,
  depositPercentage: 25,
};

const onRequestRule: TourPriceRule = {
  id: "rule-on-request",
  basis: "on-request",
  currency: "EUR",
  adultPrice: null,
  childPrice: null,
  flatPrice: null,
  childMaxAge: 11,
  minParticipants: 1,
  maxParticipants: 20,
  depositPercentage: 30,
};

const sampleExtras: OptionalExtra[] = [
  {
    id: "extra-camel",
    title: "Camel Ride",
    description: "45-minute sunset dune ride",
    pricingBasis: "per-person",
    price: 18,
    currency: "EUR",
  },
  {
    id: "extra-photo",
    title: "Private Photographer",
    description: "Dedicated photo package for the group",
    pricingBasis: "per-booking",
    price: 45,
    currency: "EUR",
  },
];

describe("pricing engine - calculateBookingPrice", () => {
  it("calculates per-person pricing for adults, children, and free infants", () => {
    const result = calculateBookingPrice({
      priceRule: perPersonRule,
      adults: 2,
      children: 2,
      infants: 1,
      paymentMode: "deposit",
    });

    expect(result.isOnRequest).toBe(false);
    expect(result.baseTotal).toBe(2 * 65 + 2 * 40);
    expect(result.total).toBe(210);
    expect(result.deposit.depositPercentage).toBe(30);
    expect(result.deposit.amountDueNow).toBe(63);
    expect(result.deposit.amountRemaining).toBe(147);
  });

  it("respects freeUnderAge when childAges are supplied", () => {
    const result = calculateBookingPrice({
      priceRule: perPersonRule,
      adults: 2,
      children: 2,
      childAges: [2, 8],
      paymentMode: "full",
    });

    expect(result.freeChildren).toBe(1);
    expect(result.chargeableChildren).toBe(1);
    expect(result.baseTotal).toBe(2 * 65 + 1 * 40);
    expect(result.total).toBe(170);
    expect(result.deposit.amountDueNow).toBe(170);
    expect(result.deposit.amountRemaining).toBe(0);
  });

  it("falls back to adultPrice when childPrice is null in per-person rules", () => {
    const result = calculateBookingPrice({
      priceRule: { ...perPersonRule, childPrice: null },
      adults: 1,
      children: 1,
    });

    expect(result.baseTotal).toBe(130);
  });

  it("keeps per-group price flat regardless of passenger count", () => {
    const twoGuests = calculateBookingPrice({
      priceRule: perGroupRule,
      adults: 2,
      children: 0,
    });
    const sixGuests = calculateBookingPrice({
      priceRule: perGroupRule,
      adults: 4,
      children: 2,
    });

    expect(twoGuests.baseTotal).toBe(280);
    expect(sixGuests.baseTotal).toBe(280);
    expect(sixGuests.capacityExceeded).toBe(false);
  });

  it("keeps per-vehicle price flat and flags capacityExceeded above maxParticipants", () => {
    const fourGuests = calculateBookingPrice({
      priceRule: perVehicleRule,
      adults: 3,
      children: 1,
    });
    expect(fourGuests.baseTotal).toBe(320);
    expect(fourGuests.capacityExceeded).toBe(false);

    const fiveGuests = calculateBookingPrice({
      priceRule: perVehicleRule,
      adults: 5,
      children: 0,
    });
    expect(fiveGuests.baseTotal).toBe(320);
    expect(fiveGuests.capacityExceeded).toBe(true);
    expect(fiveGuests.capacityWarning).toContain("4");
  });

  it("returns null totals (never 0) for on-request pricing and zero-priced rules", () => {
    const result = calculateBookingPrice({
      priceRule: onRequestRule,
      adults: 4,
      children: 2,
      selectedExtras: sampleExtras,
      paymentMode: "deposit",
    });

    expect(result.isOnRequest).toBe(true);
    expect(result.baseTotal).toBeNull();
    expect(result.total).toBeNull();
    expect(result.deposit.amountDueNow).toBeNull();
    expect(result.deposit.amountRemaining).toBeNull();

    const zeroGuard = calculateBookingPrice({
      priceRule: { ...perPersonRule, adultPrice: 0 },
      adults: 2,
    });
    expect(zeroGuard.isOnRequest).toBe(true);
    expect(zeroGuard.total).toBeNull();
  });

  it("computes per-person and per-booking optional extras accurately", () => {
    const result = calculateBookingPrice({
      priceRule: perPersonRule,
      adults: 2,
      children: 2,
      childAges: [3, 9], // 1 free child -> 3 billable participants
      selectedExtras: sampleExtras,
      paymentMode: "pay-later",
    });

    // baseTotal: 2*65 + 1*40 = 170
    // extras: (3 * 18) + (1 * 45) = 54 + 45 = 99
    expect(result.baseTotal).toBe(170);
    expect(result.extrasTotal).toBe(99);
    expect(result.total).toBe(269);
    expect(result.deposit.mode).toBe("pay-later");
    expect(result.deposit.amountDueNow).toBe(0);
    expect(result.deposit.amountRemaining).toBe(269);
  });
});

describe("pricing engine - getStartingPriceForTour", () => {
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
        availability: {
          availableDaysOfWeek: [1, 3, 5],
          blackoutDates: [],
          dateExceptions: [],
          minAdvanceHours: 12,
          maxAdvanceDays: 180,
          instantConfirmation: true,
        },
        pickupLocationIds: [],
        variants: [
          {
            id: "mon-private",
            tourType: "private",
            title: "Private SUV",
            description: "Private vehicle",
            languages: ["English"],
            priceRule: perVehicleRule,
          },
          {
            id: "mon-group",
            tourType: "group",
            title: "Shared Group",
            description: "Group coach",
            languages: ["English"],
            priceRule: perPersonRule,
          },
          {
            id: "mon-vip",
            tourType: "private",
            title: "VIP Custom",
            description: "Bespoke",
            languages: ["English"],
            priceRule: onRequestRule,
          },
        ],
      },
      {
        citySlug: "tunis",
        cityName: "Tunis",
        isAvailable: true,
        schedule: {
          departureTime: "08:30",
          returnTime: "17:00",
          durationHours: 8.5,
          durationDays: 1,
          overnightIncluded: false,
        },
        availability: {
          availableDaysOfWeek: [2, 4, 6],
          blackoutDates: [],
          dateExceptions: [],
          minAdvanceHours: 12,
          maxAdvanceDays: 180,
          instantConfirmation: false,
        },
        pickupLocationIds: [],
        variants: [
          {
            id: "tun-onreq",
            tourType: "private",
            title: "Bespoke Only",
            description: "Quote required",
            languages: ["English"],
            priceRule: onRequestRule,
          },
        ],
      },
    ],
  };

  it("returns the lowest priced non-on-request option overall with clear scope label", () => {
    const starting = getStartingPriceForTour(mockTour);
    expect(starting.isOnRequest).toBe(false);
    expect(starting.amount).toBe(65);
    expect(starting.basis).toBe("per-person");
    expect(starting.citySlug).toBe("monastir");
    expect(starting.matchesRequestedCity).toBe(true);
    expect(starting.priceScopeLabel).toBe("Lowest across departure cities");
  });

  it("identifies when starting price matches the requested city vs falls back across cities", () => {
    const monastirStarting = getStartingPriceForTour(mockTour, "monastir");
    expect(monastirStarting.isOnRequest).toBe(false);
    expect(monastirStarting.matchesRequestedCity).toBe(true);
    expect(monastirStarting.priceScopeLabel).toBe("From Monastir");

    const hammametFallback = getStartingPriceForTour(mockTour, "hammamet");
    expect(hammametFallback.isOnRequest).toBe(false);
    expect(hammametFallback.matchesRequestedCity).toBe(false);
    expect(hammametFallback.requestedCitySlug).toBe("hammamet");
    expect(hammametFallback.citySlug).toBe("monastir");
    expect(hammametFallback.priceScopeLabel).toBe(
      "Lowest across departure cities",
    );
  });

  it("filters starting price by departure city and returns on-request when city has no fixed price", () => {
    const tunisStarting = getStartingPriceForTour(mockTour, "tunis");
    expect(tunisStarting.isOnRequest).toBe(true);
    expect(tunisStarting.amount).toBeNull();
    expect(tunisStarting.basis).toBe("on-request");
    expect(tunisStarting.matchesRequestedCity).toBe(true);
    expect(tunisStarting.priceScopeLabel).toBe("Price on request");
  });

  it("never returns €0 as a starting price", () => {
    const zeroTour: Pick<Tour, "departureOptions"> = {
      departureOptions: [
        {
          ...mockTour.departureOptions[0],
          variants: [
            {
              id: "zero-var",
              tourType: "group",
              title: "Invalid Zero",
              description: "Test zero guard",
              languages: ["English"],
              priceRule: { ...perPersonRule, adultPrice: 0 },
            },
          ],
        },
      ],
    };

    const starting = getStartingPriceForTour(zeroTour, "monastir");
    expect(starting.isOnRequest).toBe(true);
    expect(starting.amount).toBeNull();
    expect(starting.priceScopeLabel).toBe("Price on request");
  });
});

describe("pricing engine - calculateTripSummaryTotal", () => {
  it("marks total as complete when every selected excursion has a fixed estimate", () => {
    const summary = calculateTripSummaryTotal([
      {
        id: "a",
        tourSlug: "el-jem",
        tourTitle: "El Jem",
        isOnRequest: false,
        estimatedTotal: 118,
      },
      {
        id: "b",
        tourSlug: "kuriat",
        tourTitle: "Kuriat",
        isOnRequest: false,
        estimatedTotal: 116,
      },
    ]);

    expect(summary.isCompleteTotal).toBe(true);
    expect(summary.hasOnRequestItems).toBe(false);
    expect(summary.pricedItemCount).toBe(2);
    expect(summary.onRequestCount).toBe(0);
    expect(summary.pricedSubtotal).toBe(234);
  });

  it("separates pricedSubtotal and onRequestCount so partial totals are never shown as complete", () => {
    const summary = calculateTripSummaryTotal([
      {
        id: "a",
        tourSlug: "el-jem",
        tourTitle: "El Jem",
        isOnRequest: false,
        estimatedTotal: 118,
      },
      {
        id: "b",
        tourSlug: "starlight",
        tourTitle: "Starlight Camp",
        isOnRequest: true,
        estimatedTotal: null,
      },
    ]);

    expect(summary.isCompleteTotal).toBe(false);
    expect(summary.hasOnRequestItems).toBe(true);
    expect(summary.pricedItemCount).toBe(1);
    expect(summary.onRequestCount).toBe(1);
    expect(summary.pricedSubtotal).toBe(118);
    expect(summary.displayLabel).toContain("Partial estimate");
    expect(summary.note).toContain("1 on-request");
  });

  it("returns null subtotal and Price on request when all items are on request", () => {
    const summary = calculateTripSummaryTotal([
      {
        id: "a",
        tourSlug: "starlight",
        tourTitle: "Starlight Camp",
        isOnRequest: true,
        estimatedTotal: null,
      },
    ]);

    expect(summary.isCompleteTotal).toBe(false);
    expect(summary.pricedSubtotal).toBeNull();
    expect(summary.onRequestCount).toBe(1);
    expect(summary.displayLabel).toBe("Price on request");
  });
});
