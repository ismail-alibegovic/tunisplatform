import { describe, expect, it } from "vitest";
import {
  calculateBookingPrice,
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

  it("returns null totals (never 0) for on-request pricing", () => {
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

  it("returns the lowest priced non-on-request option overall", () => {
    const starting = getStartingPriceForTour(mockTour);
    expect(starting.isOnRequest).toBe(false);
    expect(starting.amount).toBe(65);
    expect(starting.basis).toBe("per-person");
    expect(starting.citySlug).toBe("monastir");
  });

  it("filters starting price by departure city and returns on-request when city has no fixed price", () => {
    const tunisStarting = getStartingPriceForTour(mockTour, "tunis");
    expect(tunisStarting.isOnRequest).toBe(true);
    expect(tunisStarting.amount).toBeNull();
    expect(tunisStarting.basis).toBe("on-request");
  });
});
