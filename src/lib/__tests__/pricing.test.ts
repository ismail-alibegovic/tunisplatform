import { describe, expect, it } from "vitest";
import {
  calculateBookingPrice,
  calculateTripSummaryTotal,
  getStartingPriceForTour,
  validatePromoCode,
} from "@/lib/pricing";
import type { OptionalExtra, Tour, TourPriceRule } from "@/types/domain";

const perPersonRule: TourPriceRule = {
  id: "rule-per-person",
  basis: "per-person",
  currency: "EUR",
  adultPrice: 65,
  childPrice: 40,
  freeUnderAge: 4,
  childMaxAge: 11,
  minParticipants: 1,
  maxParticipants: 30,
  depositPercentage: 30,
};

const standardRule: TourPriceRule = {
  ...perPersonRule,
  id: "rule-standard",
  adultPrice: 59,
  childPrice: null,
};

const vipRule: TourPriceRule = {
  ...standardRule,
  id: "rule-vip",
  adultPrice: 89,
  maxParticipants: 6,
};

const onRequestRule: TourPriceRule = {
  id: "rule-on-request",
  basis: "on-request",
  currency: "EUR",
  adultPrice: null,
  childPrice: null,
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
    const result = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: perPersonRule,
      adults: 2,
      children: 2,
      infants: 1,
      paymentMode: "deposit",
    });

    expect(result.isOnRequest).toBe(false);
    expect(result.baseTotal).toBe(2 * 65 + 2 * 32.5);
    expect(result.total).toBe(195);
    expect(result.deposit.depositPercentage).toBe(30);
    expect(result.deposit.amountDueNow).toBe(58.5);
    expect(result.deposit.amountRemaining).toBe(136.5);
  });

  it("respects freeUnderAge when childAges are supplied", () => {
    const result = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: perPersonRule,
      adults: 2,
      children: 2,
      childAges: [2, 8],
      paymentMode: "full",
    });

    expect(result.freeChildren).toBe(1);
    expect(result.chargeableChildren).toBe(1);
    expect(result.baseTotal).toBe(2 * 65 + 1 * 32.5);
    expect(result.total).toBe(162.5);
    expect(result.deposit.amountDueNow).toBe(162.5);
    expect(result.deposit.amountRemaining).toBe(0);
  });

  it("charges children half the adult price whatever the rule says", () => {
    const result = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: { ...perPersonRule, childPrice: null },
      adults: 1,
      children: 1,
    });

    expect(result.baseTotal).toBe(97.5);
  });

  it("gives half price up to the age of 12 and the adult price from 13", () => {
    const total = (childAges: number[]) =>
      calculateBookingPrice({ childRatesConfirmed: true,
        priceRule: perPersonRule,
        adults: 1,
        children: childAges.length,
        childAges,
      }).total;
    expect(total([12])).toBe(97.5);
    expect(total([13])).toBe(130);
  });

  it("multiplies Standard (€59) and VIP (€89) by the number of travellers", () => {
    const totals = [standardRule, vipRule].map((priceRule) =>
      [2, 4].map((adults) => calculateBookingPrice({ childRatesConfirmed: true, priceRule, adults }).total),
    );
    expect(totals).toEqual([
      [118, 236],
      [178, 356],
    ]);
  });

  it("exposes adult and child subtotals that add up to the base total", () => {
    const result = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: perPersonRule,
      adults: 2,
      children: 1,
    });
    expect(result.adultSubtotal).toBe(130);
    expect(result.childSubtotal).toBe(32.5);
    expect(result.baseTotal).toBe(162.5);
  });

  it("flags party sizes above the maximum instead of capping the price", () => {
    const result = calculateBookingPrice({ childRatesConfirmed: true, priceRule: vipRule, adults: 7 });
    expect(result.capacityExceeded).toBe(true);
    expect(result.capacityWarning).toContain("6");
    expect(result.baseTotal).toBe(7 * 89);
  });

  it("stays cent-exact for decimal prices", () => {
    const result = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: { ...perPersonRule, adultPrice: 19.99 },
      adults: 3,
    });
    expect(result.total).toBe(59.97);
  });

  it("returns null totals (never 0) for on-request pricing and zero-priced rules", () => {
    const result = calculateBookingPrice({ childRatesConfirmed: true,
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

    const zeroGuard = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: { ...perPersonRule, adultPrice: 0 },
      adults: 2,
    });
    expect(zeroGuard.isOnRequest).toBe(true);
    expect(zeroGuard.total).toBeNull();
  });

  it("computes per-person and per-booking optional extras accurately", () => {
    const result = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: perPersonRule,
      adults: 2,
      children: 2,
      childAges: [3, 9], // 1 free child -> 3 billable participants
      selectedExtras: sampleExtras,
      paymentMode: "pay-later",
    });

    // baseTotal: 2*65 + 1*32.5 = 162.5
    // extras: (3 * 18) + (1 * 45) = 54 + 45 = 99
    expect(result.baseTotal).toBe(162.5);
    expect(result.extrasTotal).toBe(99);
    expect(result.total).toBe(261.5);
    expect(result.deposit.mode).toBe("pay-later");
    expect(result.deposit.amountDueNow).toBe(0);
    expect(result.deposit.amountRemaining).toBe(261.5);
  });

  it("applies DAYMORE10 (10%) and HOTEL5 (5%) promo codes before deposit computation and enforces guards", () => {
    // DAYMORE10 on €195 subtotal -> €19.50 discount -> €175.50 total -> 30% deposit €52.65
    const daymore = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: perPersonRule,
      adults: 2,
      children: 2,
      promoCode: " daymore10 ",
      paymentMode: "deposit",
      tourDurationHours: 8,
      tourDurationDays: 1,
      locale: "en",
    });

    expect(daymore.discount).toEqual({
      code: "DAYMORE10",
      label: "10% off (DAYMORE10)",
      percentage: 10,
      amount: 19.5,
    });
    expect(daymore.total).toBe(175.5);
    expect(daymore.deposit.amountDueNow).toBe(52.65);
    expect(daymore.deposit.amountRemaining).toBe(122.85);

    // HOTEL5 qualifies on 1-day <= 5.5h excursions
    const hotel5Valid = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: perPersonRule,
      adults: 2,
      promoCode: "HOTEL5",
      tourDurationHours: 3.5,
      tourDurationDays: 1,
      paymentMode: "full",
      locale: "pl",
    });
    expect(hotel5Valid.discount?.code).toBe("HOTEL5");
    expect(hotel5Valid.discount?.label).toBe("5% zniżki (HOTEL5)");
    expect(hotel5Valid.discount?.amount).toBe(6.5);
    expect(hotel5Valid.total).toBe(123.5);

    // HOTEL5 rejected on full-day (>5.5h) or 2-day excursions
    const hotel5FullDay = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: perPersonRule,
      adults: 2,
      promoCode: "HOTEL5",
      tourDurationHours: 9.5,
      tourDurationDays: 1,
      locale: "en",
    });
    expect(hotel5FullDay.discount).toBeNull();
    expect(hotel5FullDay.promoValidation?.valid).toBe(false);
    expect(hotel5FullDay.total).toBe(130);

    // DAYMORE10 requires minTotal €30
    const belowMin = validatePromoCode("DAYMORE10", {
      isOnRequest: false,
      basePlusExtrasTotal: 25,
      locale: "en",
    });
    expect(belowMin.valid).toBe(false);
    expect(belowMin.reason).toContain("€30");

    // Invalid promo code
    const unknown = validatePromoCode("NOPE99", {
      isOnRequest: false,
      basePlusExtrasTotal: 100,
      locale: "pl",
    });
    expect(unknown.valid).toBe(false);
    expect(unknown.reason).toContain("Nieznany");

    // Strict guard: never apply promo codes to on-request excursions
    const onRequestPromo = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: onRequestRule,
      adults: 2,
      promoCode: "DAYMORE10",
      locale: "en",
    });
    expect(onRequestPromo.isOnRequest).toBe(true);
    expect(onRequestPromo.discount).toBeNull();
    expect(onRequestPromo.total).toBeNull();
    expect(onRequestPromo.promoValidation?.valid).toBe(false);

    // VIP is per person too, so a discount applies to the multiplied total
    const vipDiscount = calculateBookingPrice({ childRatesConfirmed: true,
      priceRule: vipRule,
      adults: 4,
      promoCode: "DAYMORE10",
      tourDurationHours: 8,
      tourDurationDays: 1,
    });
    expect(vipDiscount.baseTotal).toBe(356);
    expect(vipDiscount.discount?.amount).toBe(35.6);
    expect(vipDiscount.total).toBe(320.4);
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
            title: "VIP Experience",
            description: "VIP",
            languages: ["English"],
            priceRule: vipRule,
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

describe("child rates before the operator confirms them", () => {
  const priceRule = {
    id: "r",
    basis: "per-person" as const,
    currency: "EUR" as const,
    adultPrice: 40,
    childPrice: null,
    childMaxAge: 12,
    minParticipants: 1,
    maxParticipants: 20,
    depositPercentage: 30,
  };

  it("prices the adults only and says the child rate is pending", () => {
    const result = calculateBookingPrice({ priceRule, adults: 2, children: 2, infants: 1 });
    expect(result.total).toBe(80);
    expect(result.childUnitPrice).toBeNull();
    expect(result.childSubtotal).toBeNull();
    expect(result.freeChildren).toBe(0);
    expect(result.hasChildRate).toBe(false);
    expect(result.childRatePending).toBe(true);
  });

  it("has nothing pending for adults alone", () => {
    expect(calculateBookingPrice({ priceRule, adults: 2 }).childRatePending).toBe(false);
  });
});
