import { inclusionsFor, tierOf } from "@/lib/inclusions";
import type { ActiveLocale } from "@/config/locales";
import { isDateAvailableForTour } from "@/lib/availability";
import { bookedOption, campNightOf } from "@/lib/campSeason";
import { calculateBookingPrice } from "@/lib/pricing";
import {
  getStoredBookings,
  resetStoredBookingsToDemo,
  resolveBookingReferenceAlias,
  saveStoredBookings,
} from "@/lib/storage";
import { generateBookingReference } from "@/lib/utils";
import {
  BookingSchema,
  LeadTravellerSchema,
  type Booking,
  type DepartureHubSlug,
  type GuideLanguage,
  type LeadTraveller,
  type PaymentMode,
  type Tour,
  type Traveller,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export interface CreateBookingInput {
  countrySlug?: string;
  tour: Tour;
  departureCitySlug: DepartureHubSlug;
  variantId: string;
  date: string;
  adults: number;
  children?: number;
  infants?: number;
  childAges?: number[];
  pickupLocationId?: string;
  pickupHotel: string;
  hotelName?: string;
  pickupHotelId?: string;
  pickupSession?: "morning" | "afternoon";
  pickupTime?: string;
  pickupTimeStatus?: "scheduled" | "guide-confirmed";
  leadTraveller: LeadTraveller;
  travellers?: Traveller[];
  promoCode?: string;
  paymentMode?: PaymentMode;
  specialRequests?: string;
  guidingLanguage?: GuideLanguage;
  locale?: ActiveLocale;
  experienceTierLabel?: string;
  /** Booked in the VIP section. */
  vipOnly?: boolean;
}

export interface BookingService {
  listBookings(): Booking[];
  getBookingByReference(
    reference: string,
    emailOrLastName?: string,
  ): Booking | undefined;
  createBooking(input: CreateBookingInput): Booking;
  cancelBooking(reference: string): Booking | undefined;
  rescheduleBooking(
    reference: string,
    newDate: string,
    tour?: Tour,
  ): Booking | undefined;
  resetDemoBookings(): Booking[];
}

export class LocalBookingService implements BookingService {
  listBookings(): Booking[] {
    return getStoredBookings();
  }

  getBookingByReference(
    reference: string,
    emailOrLastName?: string,
  ): Booking | undefined {
    const rawNormalized = reference.trim().toUpperCase();
    const resolvedRef = resolveBookingReferenceAlias(rawNormalized);
    const bookings = getStoredBookings();
    const booking =
      bookings.find((b) => b.reference.toUpperCase() === resolvedRef) ??
      bookings.find((b) => b.reference.toUpperCase() === rawNormalized);
    if (!booking) return undefined;
    if (!emailOrLastName?.trim()) return booking;

    const query = emailOrLastName.trim().toLowerCase();
    const matchesEmail = booking.leadTraveller.email.toLowerCase() === query;
    const matchesLastName =
      booking.leadTraveller.lastName.toLowerCase() === query;

    return matchesEmail || matchesLastName ? booking : undefined;
  }

  createBooking(input: CreateBookingInput): Booking {
    const validatedLead = LeadTravellerSchema.parse(input.leadTraveller);

    const departureOption = input.tour.departureOptions.find(
      (opt) => opt.citySlug === input.departureCitySlug && opt.isAvailable,
    );
    if (!departureOption) {
      throw new Error(
        `Departure city "${input.departureCitySlug}" is unavailable for "${input.tour.title}".`,
      );
    }

    const variant = departureOption.variants.find(
      (v) => v.id === input.variantId,
    );
    if (!variant) {
      throw new Error(`Variant "${input.variantId}" not found.`);
    }

    const availabilityCheck = isDateAvailableForTour(
      campNightOf(input.tour, variant.option),
      input.date,
      input.departureCitySlug,
    );
    if (!availabilityCheck.available) {
      throw new Error(
        availabilityCheck.reason ?? "Selected date is unavailable.",
      );
    }

    const paymentMode: PaymentMode = input.paymentMode ?? "deposit";
    const pricing = calculateBookingPrice({
      priceRule: variant.priceRule,
      adults: input.adults,
      children: input.children ?? 0,
      infants: input.infants ?? 0,
      childAges: input.childAges,
      paymentMode,
      promoCode: input.promoCode,
      tourDurationHours: departureOption.schedule.durationHours,
      tourDurationDays: departureOption.schedule.durationDays,
      locale: input.locale ?? "en",
    });

    if (pricing.capacityExceeded || pricing.belowMinimumParticipants) {
      throw new Error(
        pricing.capacityWarning ?? "Participant count is outside allowed range.",
      );
    }

    const now = new Date().toISOString();
    const reference = generateBookingReference("DYT");

    const paymentStatus = pricing.isOnRequest
      ? "on-request-quote"
      : paymentMode === "full"
        ? "paid"
        : paymentMode === "deposit"
          ? "deposit-paid"
          : "pay-on-arrival";

    const bookingStatus = pricing.isOnRequest
      ? "on-request"
      : departureOption.availability.instantConfirmation
        ? "confirmed"
        : "pending-confirmation";

    const booking: Booking = BookingSchema.parse({
      id: `booking-${Date.now()}`,
      reference,
      countrySlug: input.countrySlug ?? input.tour.countrySlug ?? "tunisia",
      tourSlug: input.tour.slug,
      tourTitle: input.tour.title,
      departureCitySlug: input.departureCitySlug,
      variantId: variant.id,
      variantTitle: variant.title,
      tourType: variant.tourType,
      date: input.date,
      departureTime: departureOption.schedule.departureTime,
      returnTime: departureOption.schedule.returnTime,
      adults: pricing.adults,
      children: pricing.children,
      infants: pricing.infants,
      pickupLocationId: input.pickupLocationId,
      pickupHotel: input.pickupHotel.trim(),
      hotelName: input.hotelName?.trim() || input.pickupHotel.trim(),
      pickupHotelId: input.pickupHotelId,
      pickupSession: input.pickupSession,
      pickupTime: input.pickupTime,
      pickupTimeStatus: input.pickupTimeStatus,
      leadTraveller: validatedLead,
      travellers: input.travellers ?? [],
      promoCode: pricing.discount?.code,
      discountAmount: pricing.discount?.amount,
      discountLabel: pricing.discount?.label,
      pricingSummary: {
        basis: pricing.basis,
        currency: pricing.currency,
        isOnRequest: pricing.isOnRequest,
        baseTotal: pricing.baseTotal,
        promoCode: pricing.discount?.code,
        discountAmount: pricing.discount?.amount ?? 0,
        discountLabel: pricing.discount?.label,
        total: pricing.total,
        adultsCount: pricing.adults,
        childrenCount: pricing.children,
        infantsCount: pricing.infants,
      },
      payment: {
        id: `pay-${Date.now()}`,
        method:
          paymentMode === "full"
            ? "card"
            : paymentMode === "deposit"
              ? "deposit"
              : "pay-later",
        mode: paymentMode,
        currency: pricing.currency,
        depositPercentage: pricing.deposit.depositPercentage,
        totalAmount: pricing.total,
        amountDueNow: pricing.deposit.amountDueNow,
        amountRemaining: pricing.deposit.amountRemaining,
        status: paymentStatus,
        paidAt:
          paymentStatus === "paid" || paymentStatus === "deposit-paid"
            ? now
            : undefined,
        transactionReference: `DEMO-${reference}`,
      },
      status: bookingStatus,
      specialRequests: input.specialRequests?.trim() || undefined,
      childAges:
        input.childAges && input.childAges.length > 0
          ? input.childAges
          : undefined,
      guidingLanguage: input.guidingLanguage,
      locale: input.locale,
      experienceTierLabel:
        input.experienceTierLabel ??
        (variant.tourType === "private"
          ? tx(input.locale, "VIP Experience", "Wycieczka VIP")
          : tx(input.locale, "Standard Experience", "Wycieczka standardowa")),
      inclusions: inclusionsFor(input.tour.slug, tierOf(variant.tourType)),
      vipOnly: input.vipOnly || undefined,
      createdAt: now,
      updatedAt: now,
      isDemoSeed: false,
    });

    const existing = getStoredBookings();
    saveStoredBookings([booking, ...existing]);
    return booking;
  }

  cancelBooking(reference: string): Booking | undefined {
    const bookings = getStoredBookings();
    const rawNormalized = reference.trim().toUpperCase();
    const resolvedRef = resolveBookingReferenceAlias(rawNormalized);
    let index = bookings.findIndex(
      (b) => b.reference.toUpperCase() === resolvedRef,
    );
    if (index === -1) {
      index = bookings.findIndex(
        (b) => b.reference.toUpperCase() === rawNormalized,
      );
    }
    if (index === -1) return undefined;

    const current = bookings[index];
    const updated: Booking = {
      ...current,
      status: "cancelled",
      payment: {
        ...current.payment,
        status:
          current.payment.status === "paid" ||
          current.payment.status === "deposit-paid"
            ? "refunded"
            : "cancelled",
      },
      updatedAt: new Date().toISOString(),
    };

    const next = [...bookings];
    next[index] = updated;
    saveStoredBookings(next);
    return updated;
  }

  rescheduleBooking(
    reference: string,
    newDate: string,
    tour?: Tour,
  ): Booking | undefined {
    const bookings = getStoredBookings();
    const rawNormalized = reference.trim().toUpperCase();
    const resolvedRef = resolveBookingReferenceAlias(rawNormalized);
    let index = bookings.findIndex(
      (b) => b.reference.toUpperCase() === resolvedRef,
    );
    if (index === -1) {
      index = bookings.findIndex(
        (b) => b.reference.toUpperCase() === rawNormalized,
      );
    }
    if (index === -1) return undefined;

    const current = bookings[index];
    if (tour) {
      const check = isDateAvailableForTour(
        campNightOf(tour, bookedOption(tour, current)),
        newDate,
        current.departureCitySlug,
      );
      if (!check.available) {
        throw new Error(check.reason ?? "New date is unavailable.");
      }
    }

    const updated: Booking = {
      ...current,
      date: newDate,
      status:
        current.status === "cancelled" ? "pending-confirmation" : current.status,
      updatedAt: new Date().toISOString(),
    };

    const next = [...bookings];
    next[index] = updated;
    saveStoredBookings(next);
    return updated;
  }

  resetDemoBookings(): Booking[] {
    return resetStoredBookingsToDemo();
  }
}

export const bookingService: BookingService = new LocalBookingService();
