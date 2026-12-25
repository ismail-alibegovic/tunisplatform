"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  clearCheckoutCustomer,
  resolveTourAndSelection,
  type CheckoutCustomerInfo,
} from "@/components/checkout/checkoutSession";
import { useLocale } from "@/context/LocaleContext";
import { useTravelPreferences } from "@/context/TravelPreferencesContext";
import { calculateBookingPrice } from "@/lib/pricing";
import { bookingService } from "@/lib/services/bookingService";
import { getExperienceTierLabel } from "@/lib/terminology";
import type { CheckoutDraft, PaymentMode, Tour } from "@/types/domain";

/** The trip being booked: shared by the details page and the payment page. */
export function useCheckout(tours: Tour[]) {
  const { locale } = useLocale();
  const router = useRouter();
  const { checkoutDraft: draft, setCheckoutDraft, isHydrated } = useTravelPreferences();

  const resolved = useMemo(
    () =>
      draft
        ? resolveTourAndSelection(tours, draft.tourSlug, draft.departureCitySlug, draft.variantId, draft.vipOnly)
        : null,
    [tours, draft],
  );
  const mode: PaymentMode =
    resolved?.variant.priceRule.basis === "on-request" ? "pay-later" : (draft?.paymentMode ?? "deposit");

  const pricing = useMemo(() => {
    if (!resolved || !draft) return null;
    return calculateBookingPrice({
      priceRule: resolved.variant.priceRule,
      adults: draft.adults,
      children: draft.children,
      infants: draft.infants,
      childAges: draft.childAges,
      paymentMode: mode,
      promoCode: draft.promoCode,
      tourDurationHours: resolved.departureOption.schedule.durationHours,
      tourDurationDays: resolved.departureOption.schedule.durationDays,
      locale,
    });
  }, [resolved, draft, mode, locale]);

  const updateDraft = (patch: Partial<CheckoutDraft>) => {
    if (!draft) return;
    setCheckoutDraft({ ...draft, ...patch, locale, updatedAt: new Date().toISOString() });
  };

  /** Saves the demo booking in this browser and opens its confirmation. Throws when it cannot. */
  const book = (customer: CheckoutCustomerInfo, paymentMode: PaymentMode) => {
    if (!resolved || !draft) return;
    const { tour, departureOption, variant } = resolved;
    const lead = {
      firstName: customer.firstName,
      lastName: customer.lastName,
      type: "adult" as const,
    };
    const booking = bookingService.createBooking({
      countrySlug: draft.countrySlug ?? tour.countrySlug ?? "tunisia",
      tour,
      departureCitySlug: departureOption.citySlug,
      variantId: variant.id,
      date: draft.date,
      adults: draft.adults,
      children: draft.children,
      infants: draft.infants,
      childAges: draft.childAges,
      pickupLocationId: draft.pickupLocationId,
      pickupHotel: customer.pickupHotel,
      hotelName: customer.pickupHotel,
      pickupHotelId: draft.pickupHotelId,
      pickupSession: draft.pickupSession,
      pickupTime: draft.pickupTime,
      pickupTimeStatus: draft.pickupTimeStatus,
      leadTraveller: {
        ...lead,
        email: customer.email,
        phone: customer.phone,
        whatsapp: customer.whatsapp || undefined,
      },
      travellers: [lead],
      promoCode: draft.promoCode,
      paymentMode,
      specialRequests: customer.specialRequests || undefined,
      guidingLanguage: draft.guidingLanguage,
      locale,
      vipOnly: draft.vipOnly,
      experienceTierLabel: getExperienceTierLabel(variant.tourType, locale),
    });
    setCheckoutDraft(null);
    clearCheckoutCustomer();
    router.push(`/${locale}/booking/confirmation/${booking.reference}`);
  };

  return { draft, resolved, mode, pricing, isHydrated, updateDraft, book };
}

export type Checkout = ReturnType<typeof useCheckout>;
