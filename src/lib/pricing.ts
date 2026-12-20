import { HALF_DAY_MAX_HOURS } from "@/lib/dayline";
import type { ActiveLocale } from "@/config/locales";
import { getDepartureHubMeta } from "@/config/navigation";
import {
  CHILD_DISCOUNT_FACTOR,
  DEFAULT_CHILD_MAX_AGE,
  type CurrencyCode,
  type DepartureHubSlug,
  type OptionalExtra,
  type PaymentMode,
  type PricingBasis,
  type PromoCodeValidationResult,
  type PromoDiscountSummary,
  type SelectedExtraSelection,
  type Tour,
  type TourPriceRule,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export { CHILD_DISCOUNT_FACTOR, DEFAULT_CHILD_MAX_AGE };

/**
 * Whether the operator has confirmed a child rate. Until then children and
 * under-3s are not priced anywhere: totals cover the adults, and every
 * summary says that child rates come with the quote (CC-U1). The half-price
 * rule below stays in place for the day the operator confirms one.
 */
export const CHILD_RATES_CONFIRMED = false;

export interface PromoCodeRule {
  code: "DAYMORE10" | "HOTEL5";
  percentage: number;
  minTotal?: number;
  maxDurationDays?: number;
  maxDurationHours?: number;
}

export const PROMO_CODES: Record<string, PromoCodeRule> = {
  DAYMORE10: {
    code: "DAYMORE10",
    percentage: 10,
    minTotal: 30,
  },
  HOTEL5: {
    code: "HOTEL5",
    percentage: 5,
    maxDurationDays: 1,
    maxDurationHours: HALF_DAY_MAX_HOURS,
  },
};

export interface ValidatePromoCodeContext {
  isOnRequest: boolean;
  basePlusExtrasTotal: number | null;
  tourDurationHours?: number;
  tourDurationDays?: number;
  locale?: ActiveLocale;
}

export interface CalculateBookingPriceInput {
  /** Defaults to CHILD_RATES_CONFIRMED; tests pass true to check the confirmed rule. */
  childRatesConfirmed?: boolean;
  priceRule: TourPriceRule;
  adults: number;
  children?: number;
  infants?: number;
  childAges?: number[];
  selectedExtras?: OptionalExtra[];
  paymentMode?: PaymentMode;
  depositPercentageOverride?: number;
  promoCode?: string;
  tourDurationHours?: number;
  tourDurationDays?: number;
  locale?: ActiveLocale;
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
  adultRateChildren: number;
  infants: number;
  hasChildRate: boolean;
  /** Children or under-3s are travelling and their rate is not set yet. */
  childRatePending: boolean;
  childMaxAge: number;
  childDiscountPercentage: number;
  totalParticipants: number;
  minParticipants: number;
  maxParticipants: number;
  capacityExceeded: boolean;
  belowMinimumParticipants: boolean;
  capacityWarning: string | null;
  baseTotal: number | null;
  adultUnitPrice: number | null;
  childUnitPrice: number | null;
  adultSubtotal: number | null;
  childSubtotal: number | null;
  extrasBreakdown: SelectedExtraSelection[];
  extrasTotal: number;
  discount: PromoDiscountSummary | null;
  promoValidation: PromoCodeValidationResult | null;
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
  requestedCitySlug?: DepartureHubSlug;
  matchesRequestedCity: boolean;
  priceScopeLabel: string;
}

export interface TripPricedItemInput {
  id: string;
  tourSlug: string;
  tourTitle: string;
  isOnRequest: boolean;
  estimatedTotal: number | null;
  currency?: CurrencyCode;
}

export interface TripTotalSummary {
  currency: CurrencyCode;
  pricedItemCount: number;
  onRequestCount: number;
  totalItemCount: number;
  pricedSubtotal: number | null;
  isCompleteTotal: boolean;
  hasOnRequestItems: boolean;
  displayLabel: string;
  note: string | null;
}

/** Prices are stored in EUR but every calculation runs on integer cents. */
export function toCents(value: number): number {
  return Math.round(value * 100);
}

function fromCents(cents: number): number {
  return cents / 100;
}

function roundCurrency(value: number): number {
  return fromCents(toCents(value));
}

/**
 * Enforces the platform-wide rule that children up to age 12 (inclusive) qualify
 * for the 50% child tariff across all per-person excursions.
 */
export function getEffectiveChildMaxAge(
  priceRule?: Pick<TourPriceRule, "childMaxAge">,
): number {
  return Math.max(
    priceRule?.childMaxAge ?? DEFAULT_CHILD_MAX_AGE,
    DEFAULT_CHILD_MAX_AGE,
  );
}

/**
 * Computes the 50%-off per-child unit price from an adult per-person price.
 * Returns null for on-request / unpriced rules.
 */
export function getChildUnitPrice(
  adultPrice: number | null | undefined,
): number | null {
  if (adultPrice === null || adultPrice === undefined || adultPrice <= 0) {
    return null;
  }
  return roundCurrency(adultPrice * CHILD_DISCOUNT_FACTOR);
}

function formatCityName(
  citySlug?: DepartureHubSlug,
  locale: ActiveLocale = "en",
): string | null {
  if (!citySlug) return null;
  return getDepartureHubMeta(citySlug, locale)?.name ?? citySlug;
}

function resolveChargeableChildren(
  children: number,
  childAges: number[] | undefined,
  freeUnderAge: number | undefined,
  childMaxAge: number,
): {
  chargeableChildren: number;
  freeChildren: number;
  adultRateChildren: number;
} {
  if (children <= 0) {
    return { chargeableChildren: 0, freeChildren: 0, adultRateChildren: 0 };
  }
  if (!childAges || childAges.length === 0) {
    return {
      chargeableChildren: children,
      freeChildren: 0,
      adultRateChildren: 0,
    };
  }

  let freeChildren = 0;
  let adultRateChildren = 0;
  for (let i = 0; i < children; i += 1) {
    const age = childAges[i];
    if (typeof age === "number") {
      if (freeUnderAge !== undefined && age < freeUnderAge) {
        freeChildren += 1;
      } else if (age > childMaxAge) {
        adultRateChildren += 1;
      }
    }
  }

  return {
    chargeableChildren: Math.max(
      0,
      children - freeChildren - adultRateChildren,
    ),
    freeChildren,
    adultRateChildren,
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
      const lineTotal = fromCents(toCents(extra.price) * clampedQuantity);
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

  const extrasTotal = fromCents(
    extrasBreakdown.reduce((sum, item) => sum + toCents(item.lineTotal), 0),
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

export function validatePromoCode(
  rawCode: string | undefined | null,
  context: ValidatePromoCodeContext,
): PromoCodeValidationResult {
  const locale = context.locale ?? "en";
  const normalizedCode = (rawCode ?? "").trim().toUpperCase();

  if (!normalizedCode) {
    return {
      valid: false,
      code: "",
      discountPercentage: 0,
      discountAmount: 0,
      label: null,
      reason:
        tx(locale, "Enter a promo code.", "Wpisz kod promocyjny."),
    };
  }

  if (
    context.isOnRequest ||
    context.basePlusExtrasTotal === null ||
    context.basePlusExtrasTotal <= 0
  ) {
    return {
      valid: false,
      code: normalizedCode,
      discountPercentage: 0,
      discountAmount: 0,
      label: null,
      reason:
        tx(locale, "Promo codes cannot be applied to on-request quoted excursions.", "Kody promocyjne nie dotyczą wycieczek wycenianych indywidualnie (na zapytanie)."),
    };
  }

  const rule = PROMO_CODES[normalizedCode];
  if (!rule) {
    return {
      valid: false,
      code: normalizedCode,
      discountPercentage: 0,
      discountAmount: 0,
      label: null,
      reason:
        tx(locale, "Promo code not recognized or expired.", "Nieznany lub wygasły kod promocyjny."),
    };
  }

  if (
    rule.minTotal !== undefined &&
    context.basePlusExtrasTotal < rule.minTotal
  ) {
    return {
      valid: false,
      code: normalizedCode,
      discountPercentage: 0,
      discountAmount: 0,
      label: null,
      reason:
        tx(locale, "{0} applies to excursions with a subtotal of at least €{1}.", "Kod {0} obowiązuje przy wartości zamówienia od {1} €.", rule.code, rule.minTotal),
    };
  }

  if (
    rule.maxDurationDays !== undefined &&
    rule.maxDurationHours !== undefined
  ) {
    const days = context.tourDurationDays;
    const hours = context.tourDurationHours;
    const qualifies =
      days === rule.maxDurationDays &&
      typeof hours === "number" &&
      hours > 0 &&
      hours <= rule.maxDurationHours;

    if (!qualifies) {
      return {
        valid: false,
        code: normalizedCode,
        discountPercentage: 0,
        discountAmount: 0,
        label: null,
        reason:
          locale === "pl"
            ? `Kod ${rule.code} dotyczy wyłącznie krótkich wycieczek półdniowych (do ${rule.maxDurationHours.toString().replace(".", ",")} godz.).`
            : tx(
                locale,
                "{0} is valid only on short or half-day hotel excursions (up to {1} hours).",
                undefined,
                rule.code,
                rule.maxDurationHours,
              ),
      };
    }
  }

  const rawDiscount = roundCurrency(
    context.basePlusExtrasTotal * (rule.percentage / 100),
  );
  const discountAmount = Math.min(
    rawDiscount,
    Math.max(0, roundCurrency(context.basePlusExtrasTotal - 0.01)),
  );
  const label =
    tx(locale, "{0}% off ({1})", "{0}% zniżki ({1})", rule.percentage, rule.code);

  return {
    valid: true,
    code: rule.code,
    discountPercentage: rule.percentage,
    discountAmount,
    label,
    reason: null,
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
    promoCode,
    tourDurationHours,
    tourDurationDays,
    locale = "en",
    childRatesConfirmed = CHILD_RATES_CONFIRMED,
  } = input;

  const safeAdults = Math.max(0, Math.floor(adults));
  const safeChildren = Math.max(0, Math.floor(children));
  const safeInfants = Math.max(0, Math.floor(infants));
  const totalParticipants = safeAdults + safeChildren + safeInfants;

  const effectiveChildMaxAge = getEffectiveChildMaxAge(priceRule);
  const childDiscountPercentage = Math.round((1 - CHILD_DISCOUNT_FACTOR) * 100);

  const { chargeableChildren, freeChildren, adultRateChildren } =
    resolveChargeableChildren(
      safeChildren,
      childAges,
      priceRule.freeUnderAge,
      effectiveChildMaxAge,
    );
  const billableParticipants =
    safeAdults + adultRateChildren + chargeableChildren;

  const capacityExceeded = totalParticipants > priceRule.maxParticipants;
  const belowMinimumParticipants =
    totalParticipants < priceRule.minParticipants;

  let capacityWarning: string | null = null;
  if (capacityExceeded) {
    capacityWarning =
      tx(locale, "Maximum capacity for this option is {0} participants.", "Maksymalna liczba uczestników dla tego wariantu to {0}.", priceRule.maxParticipants);
  } else if (belowMinimumParticipants) {
    capacityWarning =
      tx(locale, "Minimum {0} participants required.", "Minimalna wymagana liczba uczestników: {0}.", priceRule.minParticipants);
  }

  const { extrasBreakdown, extrasTotal } = calculateExtrasBreakdown(
    selectedExtras,
    billableParticipants,
  );

  const effectiveDepositPct =
    depositPercentageOverride ?? priceRule.depositPercentage ?? 30;

  const hasValidPerPersonPrice =
    priceRule.basis === "per-person" &&
    priceRule.adultPrice !== null &&
    priceRule.adultPrice > 0;

  if (!hasValidPerPersonPrice) {
    const promoValidation = promoCode?.trim()
      ? validatePromoCode(promoCode, {
          isOnRequest: true,
          basePlusExtrasTotal: null,
          tourDurationHours,
          tourDurationDays,
          locale,
        })
      : null;

    return {
      basis: "on-request",
      currency: priceRule.currency,
      isOnRequest: true,
      adults: safeAdults,
      children: safeChildren,
      chargeableChildren,
      freeChildren,
      adultRateChildren,
      infants: safeInfants,
      hasChildRate: false,
      childRatePending: !childRatesConfirmed && safeChildren + safeInfants > 0,
      childMaxAge: effectiveChildMaxAge,
      childDiscountPercentage,
      totalParticipants,
      minParticipants: priceRule.minParticipants,
      maxParticipants: priceRule.maxParticipants,
      capacityExceeded,
      belowMinimumParticipants,
      capacityWarning,
      baseTotal: null,
      adultUnitPrice: null,
      childUnitPrice: null,
      adultSubtotal: null,
      childSubtotal: null,
      extrasBreakdown,
      extrasTotal,
      discount: null,
      promoValidation,
      total: null,
      deposit: calculateDepositBreakdown(
        null,
        paymentMode,
        effectiveDepositPct,
      ),
    };
  }

  // Total = adult subtotal + child subtotal (50% off for children <= 12) + extras - discount.
  // Children aged > 12 (if passed in childAges) are billed at the adult rate; infants under freeUnderAge are €0.
  const adultUnitPrice = priceRule.adultPrice!;
  const childUnitPrice = childRatesConfirmed
    ? roundCurrency(adultUnitPrice * CHILD_DISCOUNT_FACTOR)
    : null;
  const adultSubtotal = fromCents(
    (safeAdults + (childRatesConfirmed ? adultRateChildren : 0)) * toCents(adultUnitPrice),
  );
  const childSubtotal =
    childUnitPrice === null ? null : fromCents(chargeableChildren * toCents(childUnitPrice));
  const baseTotal = roundCurrency(adultSubtotal + (childSubtotal ?? 0));

  const subtotal = roundCurrency(baseTotal + extrasTotal);
  const promoValidation = promoCode?.trim()
    ? validatePromoCode(promoCode, {
        isOnRequest: false,
        basePlusExtrasTotal: subtotal,
        tourDurationHours,
        tourDurationDays,
        locale,
      })
    : null;

  const discount: PromoDiscountSummary | null =
    promoValidation && promoValidation.valid && promoValidation.label
      ? {
          code: promoValidation.code,
          label: promoValidation.label,
          percentage: promoValidation.discountPercentage,
          amount: promoValidation.discountAmount,
        }
      : null;

  const total = roundCurrency(
    Math.max(0, subtotal - (discount?.amount ?? 0)),
  );

  return {
    basis: priceRule.basis,
    currency: priceRule.currency,
    isOnRequest: false,
    adults: safeAdults,
    children: safeChildren,
    chargeableChildren,
    freeChildren: childRatesConfirmed ? freeChildren : 0,
    adultRateChildren,
    infants: safeInfants,
    hasChildRate: childRatesConfirmed,
    childRatePending: !childRatesConfirmed && safeChildren + safeInfants > 0,
    childMaxAge: effectiveChildMaxAge,
    childDiscountPercentage,
    totalParticipants,
    minParticipants: priceRule.minParticipants,
    maxParticipants: priceRule.maxParticipants,
    capacityExceeded,
    belowMinimumParticipants,
    capacityWarning,
    baseTotal,
    adultUnitPrice,
    childUnitPrice,
    adultSubtotal,
    childSubtotal,
    extrasBreakdown,
    extrasTotal,
    discount,
    promoValidation,
    total,
    deposit: calculateDepositBreakdown(total, paymentMode, effectiveDepositPct),
  };
}

export function getStartingPriceForTour(
  tour: Pick<Tour, "departureOptions">,
  citySlug?: DepartureHubSlug,
  locale: ActiveLocale = "en",
): StartingPriceResult {
  const cityOptions = citySlug
    ? tour.departureOptions.filter(
        (opt) => opt.citySlug === citySlug && opt.isAvailable,
      )
    : [];

  const availableOptions = tour.departureOptions.filter(
    (opt) => opt.isAvailable,
  );

  const matchesRequestedCity = !citySlug || cityOptions.length > 0;
  const candidateOptions = citySlug
    ? cityOptions.length > 0
      ? cityOptions
      : availableOptions.length > 0
        ? availableOptions
        : tour.departureOptions
    : availableOptions.length > 0
      ? availableOptions
      : tour.departureOptions;

  let bestFixed: Omit<StartingPriceResult, "priceScopeLabel"> | null = null;
  let fallbackOnRequest: Omit<StartingPriceResult, "priceScopeLabel"> | null =
    null;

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
            requestedCitySlug: citySlug,
            matchesRequestedCity,
          };
        }
        continue;
      }

      const candidateAmount = rule.adultPrice;

      // Never allow 0 or negative amounts to display as a fixed price
      if (
        candidateAmount === null ||
        candidateAmount === undefined ||
        candidateAmount <= 0
      ) {
        if (!fallbackOnRequest) {
          fallbackOnRequest = {
            isOnRequest: true,
            amount: null,
            basis: "on-request",
            currency: rule.currency,
            variantId: variant.id,
            citySlug: option.citySlug,
            requestedCitySlug: citySlug,
            matchesRequestedCity,
          };
        }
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
          requestedCitySlug: citySlug,
          matchesRequestedCity,
        };
      }
    }
  }

  if (bestFixed) {
    const cityLabel = formatCityName(bestFixed.citySlug, locale);
    const priceScopeLabel =
      citySlug && matchesRequestedCity && cityLabel
        ? tx(locale, "From {0}", "Z: {0}", cityLabel)
        : tx(locale, "Lowest across departure cities", "Najniższa cena spośród miast wyjazdu");
    return {
      ...bestFixed,
      priceScopeLabel,
    };
  }

  if (fallbackOnRequest) {
    return {
      ...fallbackOnRequest,
      priceScopeLabel:
        tx(locale, "Price on request", "Cena na zapytanie"),
    };
  }

  return {
    isOnRequest: true,
    amount: null,
    basis: "on-request",
    currency: "EUR",
    citySlug,
    requestedCitySlug: citySlug,
    matchesRequestedCity,
    priceScopeLabel: tx(locale, "Price on request", "Cena na zapytanie"),
  };
}

/**
 * Calculates a transparent trip total for Build Your Trip.
 * Never presents a partial sum as a complete trip price when any selected
 * excursion is priced on request.
 */
export function calculateTripSummaryTotal(
  items: TripPricedItemInput[],
  locale: ActiveLocale = "en",
): TripTotalSummary {
  const currency: CurrencyCode = items[0]?.currency ?? "EUR";
  const totalItemCount = items.length;

  let pricedItemCount = 0;
  let onRequestCount = 0;
  let subtotal = 0;

  for (const item of items) {
    if (
      item.isOnRequest ||
      item.estimatedTotal === null ||
      item.estimatedTotal <= 0
    ) {
      onRequestCount += 1;
    } else {
      pricedItemCount += 1;
      subtotal = roundCurrency(subtotal + item.estimatedTotal);
    }
  }

  if (totalItemCount === 0) {
    return {
      currency,
      pricedItemCount: 0,
      onRequestCount: 0,
      totalItemCount: 0,
      pricedSubtotal: null,
      isCompleteTotal: true,
      hasOnRequestItems: false,
      displayLabel:
        tx(locale, "No excursions selected", "Nie wybrano jeszcze wycieczek"),
      note: null,
    };
  }

  if (pricedItemCount === 0 && onRequestCount > 0) {
    return {
      currency,
      pricedItemCount: 0,
      onRequestCount,
      totalItemCount,
      pricedSubtotal: null,
      isCompleteTotal: false,
      hasOnRequestItems: true,
      displayLabel:
        tx(locale, "Price on request", "Cena na zapytanie"),
      note:
        locale === "pl"
          ? `Wszystkie wybrane wycieczki (${onRequestCount}) wymagają indywidualnej wyceny organizatora.`
          : tx(
              locale,
              "{0, plural, one {All # selected experience requires an operator quote.} other {All # selected experiences require an operator quote.}}",
              undefined,
              onRequestCount,
            ),
    };
  }

  if (onRequestCount > 0) {
    return {
      currency,
      pricedItemCount,
      onRequestCount,
      totalItemCount,
      pricedSubtotal: subtotal,
      isCompleteTotal: false,
      hasOnRequestItems: true,
      displayLabel:
        tx(locale, "Partial estimate (excludes on-request experiences)", "Częściowa wycena (bez pozycji na zapytanie)"),
      note:
        locale === "pl"
          ? `Suma obejmuje ${pricedItemCount} wycenione wycieczki; ${onRequestCount} pozycje na zapytanie wycenia indywidualnie organizator.`
          : tx(
              locale,
              "{0, plural, one {Subtotal covers # priced excursion;} other {Subtotal covers # priced excursions;}} {1, plural, one {# on-request experience is quoted separately by the operator.} other {# on-request experiences are quoted separately by the operator.}}",
              undefined,
              pricedItemCount,
              onRequestCount,
            ),
    };
  }

  return {
    currency,
    pricedItemCount,
    onRequestCount: 0,
    totalItemCount,
    pricedSubtotal: subtotal,
    isCompleteTotal: true,
    hasOnRequestItems: false,
    displayLabel:
      tx(locale, "Illustrative trip subtotal", "Orientacyjna suma planu podróży"),
    note: null,
  };
}
