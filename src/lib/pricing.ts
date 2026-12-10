import type {
  CurrencyCode,
  DepartureHubSlug,
  OptionalExtra,
  PaymentMode,
  PricingBasis,
  SelectedExtraSelection,
  Tour,
  TourPriceRule,
} from "@/types/domain";

export interface CalculateBookingPriceInput {
  priceRule: TourPriceRule;
  adults: number;
  children?: number;
  infants?: number;
  childAges?: number[];
  selectedExtras?: OptionalExtra[];
  paymentMode?: PaymentMode;
  depositPercentageOverride?: number;
}

export interface DepositBreakdown {
  mode: PaymentMode;
  depositPercentage: number;
  amountDueNow: number | null;
  amountRemaining: number | null;
}

export interface CalculateBookingPriceResult {
  basis: PricingBasis;
  currency: CurrencyCode;
  isOnRequest: boolean;
  adults: number;
  children: number;
  chargeableChildren: number;
  freeChildren: number;
  infants: number;
  totalParticipants: number;
  minParticipants: number;
  maxParticipants: number;
  capacityExceeded: boolean;
  belowMinimumParticipants: boolean;
  capacityWarning: string | null;
  baseTotal: number | null;
  extrasBreakdown: SelectedExtraSelection[];
  extrasTotal: number;
  total: number | null;
  deposit: DepositBreakdown;
}

export interface StartingPriceResult {
  isOnRequest: boolean;
  amount: number | null;
  basis: PricingBasis;
  currency: CurrencyCode;
  variantId?: string;
  citySlug?: DepartureHubSlug;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function resolveChargeableChildren(
  children: number,
  childAges: number[] | undefined,
  freeUnderAge: number | undefined,
): { chargeableChildren: number; freeChildren: number } {
  if (children <= 0) {
    return { chargeableChildren: 0, freeChildren: 0 };
  }
  if (freeUnderAge === undefined || !childAges || childAges.length === 0) {
    return { chargeableChildren: children, freeChildren: 0 };
  }

  let freeChildren = 0;
  for (let i = 0; i < children; i += 1) {
    const age = childAges[i];
    if (typeof age === "number" && age < freeUnderAge) {
      freeChildren += 1;
    }
  }

  return {
    chargeableChildren: Math.max(0, children - freeChildren),
    freeChildren,
  };
}

export function calculateExtrasBreakdown(
  selectedExtras: OptionalExtra[],
  billableParticipants: number,
): { extrasBreakdown: SelectedExtraSelection[]; extrasTotal: number } {
  const safeCount = Math.max(1, billableParticipants);
  const extrasBreakdown: SelectedExtraSelection[] = selectedExtras.map(
    (extra) => {
      const quantity = extra.pricingBasis === "per-person" ? safeCount : 1;
      const clampedQuantity = extra.maxQuantity
        ? Math.min(quantity, extra.maxQuantity)
        : quantity;
      const lineTotal = roundCurrency(extra.price * clampedQuantity);
      return {
        extraId: extra.id,
        title: extra.title,
        pricingBasis: extra.pricingBasis,
        unitPrice: extra.price,
        quantity: clampedQuantity,
        lineTotal,
      };
    },
  );

  const extrasTotal = roundCurrency(
    extrasBreakdown.reduce((sum, item) => sum + item.lineTotal, 0),
  );

  return { extrasBreakdown, extrasTotal };
}

export function calculateDepositBreakdown(
  total: number | null,
  paymentMode: PaymentMode,
  depositPercentage: number,
): DepositBreakdown {
  const clampedPct = Math.min(100, Math.max(0, depositPercentage));

  if (total === null) {
    return {
      mode: paymentMode,
      depositPercentage: clampedPct,
      amountDueNow: null,
      amountRemaining: null,
    };
  }

  if (paymentMode === "full") {
    return {
      mode: "full",
      depositPercentage: 100,
      amountDueNow: roundCurrency(total),
      amountRemaining: 0,
    };
  }

  if (paymentMode === "pay-later") {
    return {
      mode: "pay-later",
      depositPercentage: 0,
      amountDueNow: 0,
      amountRemaining: roundCurrency(total),
    };
  }

  const amountDueNow = roundCurrency(total * (clampedPct / 100));
  const amountRemaining = roundCurrency(Math.max(0, total - amountDueNow));

  return {
    mode: "deposit",
    depositPercentage: clampedPct,
    amountDueNow,
    amountRemaining,
  };
}

export function calculateBookingPrice(
  input: CalculateBookingPriceInput,
): CalculateBookingPriceResult {
  const {
    priceRule,
    adults,
    children = 0,
    infants = 0,
    childAges,
    selectedExtras = [],
    paymentMode = "deposit",
    depositPercentageOverride,
  } = input;

  const safeAdults = Math.max(0, Math.floor(adults));
  const safeChildren = Math.max(0, Math.floor(children));
  const safeInfants = Math.max(0, Math.floor(infants));
  const totalParticipants = safeAdults + safeChildren + safeInfants;

  const { chargeableChildren, freeChildren } = resolveChargeableChildren(
    safeChildren,
    childAges,
    priceRule.freeUnderAge,
  );
  const billableParticipants = safeAdults + chargeableChildren;

  const capacityExceeded = totalParticipants > priceRule.maxParticipants;
  const belowMinimumParticipants =
    totalParticipants < priceRule.minParticipants;

  let capacityWarning: string | null = null;
  if (capacityExceeded) {
    capacityWarning = `Maximum capacity for this option is ${priceRule.maxParticipants} participants.`;
  } else if (belowMinimumParticipants) {
    capacityWarning = `Minimum ${priceRule.minParticipants} participants required.`;
  }

  const { extrasBreakdown, extrasTotal } = calculateExtrasBreakdown(
    selectedExtras,
    billableParticipants,
  );

  const effectiveDepositPct =
    depositPercentageOverride ?? priceRule.depositPercentage ?? 30;

  if (priceRule.basis === "on-request") {
    return {
      basis: "on-request",
      currency: priceRule.currency,
      isOnRequest: true,
      adults: safeAdults,
      children: safeChildren,
      chargeableChildren,
      freeChildren,
      infants: safeInfants,
      totalParticipants,
      minParticipants: priceRule.minParticipants,
      maxParticipants: priceRule.maxParticipants,
      capacityExceeded,
      belowMinimumParticipants,
      capacityWarning,
      baseTotal: null,
      extrasBreakdown,
      extrasTotal,
      total: null,
      deposit: calculateDepositBreakdown(
        null,
        paymentMode,
        effectiveDepositPct,
      ),
    };
  }

  let baseTotal = 0;

  if (priceRule.basis === "per-person") {
    const adultUnit = priceRule.adultPrice ?? 0;
    const childUnit = priceRule.childPrice ?? adultUnit;
    baseTotal = roundCurrency(
      safeAdults * adultUnit + chargeableChildren * childUnit,
    );
  } else {
    // per-group and per-vehicle are fixed flat prices up to maxParticipants
    baseTotal = roundCurrency(priceRule.flatPrice ?? priceRule.adultPrice ?? 0);
  }

  const total = roundCurrency(baseTotal + extrasTotal);

  return {
    basis: priceRule.basis,
    currency: priceRule.currency,
    isOnRequest: false,
    adults: safeAdults,
    children: safeChildren,
    chargeableChildren,
    freeChildren,
    infants: safeInfants,
    totalParticipants,
    minParticipants: priceRule.minParticipants,
    maxParticipants: priceRule.maxParticipants,
    capacityExceeded,
    belowMinimumParticipants,
    capacityWarning,
    baseTotal,
    extrasBreakdown,
    extrasTotal,
    total,
    deposit: calculateDepositBreakdown(total, paymentMode, effectiveDepositPct),
  };
}

export function getStartingPriceForTour(
  tour: Pick<Tour, "departureOptions">,
  citySlug?: DepartureHubSlug,
): StartingPriceResult {
  const options = citySlug
    ? tour.departureOptions.filter(
        (opt) => opt.citySlug === citySlug && opt.isAvailable,
      )
    : tour.departureOptions.filter((opt) => opt.isAvailable);

  const candidateOptions =
    options.length > 0 ? options : tour.departureOptions;

  let bestFixed: StartingPriceResult | null = null;
  let fallbackOnRequest: StartingPriceResult | null = null;

  for (const option of candidateOptions) {
    for (const variant of option.variants) {
      const rule = variant.priceRule;
      if (rule.basis === "on-request") {
        if (!fallbackOnRequest) {
          fallbackOnRequest = {
            isOnRequest: true,
            amount: null,
            basis: "on-request",
            currency: rule.currency,
            variantId: variant.id,
            citySlug: option.citySlug,
          };
        }
        continue;
      }

      const candidateAmount =
        rule.basis === "per-person" ? rule.adultPrice : rule.flatPrice;

      if (candidateAmount === null || candidateAmount === undefined) {
        continue;
      }

      if (!bestFixed || candidateAmount < (bestFixed.amount ?? Infinity)) {
        bestFixed = {
          isOnRequest: false,
          amount: candidateAmount,
          basis: rule.basis,
          currency: rule.currency,
          variantId: variant.id,
          citySlug: option.citySlug,
        };
      }
    }
  }

  if (bestFixed) return bestFixed;
  if (fallbackOnRequest) return fallbackOnRequest;

  return {
    isOnRequest: true,
    amount: null,
    basis: "on-request",
    currency: "EUR",
    citySlug,
  };
}
