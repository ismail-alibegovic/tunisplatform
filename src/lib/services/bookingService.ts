import { isDateAvailableForTour } from "@/lib/availability";
import { calculateBookingPrice } from "@/lib/pricing";
import {
  getStoredBookings,
  resetStoredBookingsToDemo,
  saveStoredBookings,
} from "@/lib/storage";
import { generateBookingReference } from "@/lib/utils";
import {
  BookingSchema,
  LeadTravellerSchema,
  type Booking,
  type DepartureHubSlug,
  type LeadTraveller,
  type PaymentMode,
  type Tour,
  type Traveller,
} from "@/types/domain";

export interface CreateBookingInput {
  tour: Tour;
  departureCitySlug: DepartureHubSlug;
  variantId: string;
  date: string;
  adults: number;
  children?: number;
  infants?: number;
  childAges?: number[];
  selectedExtraIds?: string[];
  pickupLocationId?: string;
  pickupHotel: string;
  leadTraveller: LeadTraveller;
  travellers?: Traveller[];
  paymentMode?: PaymentMode;
  specialRequests?: string;
  locale?: "en" | "pl";
  experienceTierLabel?: string;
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
    const normalizedRef = reference.trim().toUpperCase();
    const booking = getStoredBookings().find(
      (b) => b.reference.toUpperCase() === normalizedRef,
    );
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
      input.tour,
      input.date,
      input.departureCitySlug,
    );
    if (!availabilityCheck.available) {
      throw new Error(
        availabilityCheck.reason ?? "Selected date is unavailable.",
      );
    }

    const selectedExtras = input.tour.optionalExtras.filter((extra) =>
      (input.selectedExtraIds ?? []).includes(extra.id),
    );

    const paymentMode: PaymentMode = input.paymentMode ?? "deposit";
    const pricing = calculateBookingPrice({
      priceRule: variant.priceRule,
      adults: input.adults,
      children: input.children ?? 0,
      infants: input.infants ?? 0,
      childAges: input.childAges,
      selectedExtras,
      paymentMode,
    });

    if (pricing.capacityExceeded || pricing.belowMinimumParticipants) {
      throw new Error(
        pricing.capacityWarning ?? "Participant count is outside allowed range.",
      );
    }

    const now = new Date().toISOString();
    const reference = generateBookingReference("TNY");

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
      selectedExtras: pricing.extrasBreakdown,
      pickupLocationId: input.pickupLocationId,
      pickupHotel: input.pickupHotel.trim(),
      leadTraveller: validatedLead,
      travellers: input.travellers ?? [],
      pricingSummary: {
        basis: pricing.basis,
        currency: pricing.currency,
        isOnRequest: pricing.isOnRequest,
        baseTotal: pricing.baseTotal,
        extrasTotal: pricing.extrasTotal,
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
      locale: input.locale,
      experienceTierLabel:
        input.experienceTierLabel ??
        (variant.tourType === "private"
          ? input.locale === "pl"
            ? "Wycieczka VIP"
            : "VIP Experience"
          : input.locale === "pl"
            ? "Wycieczka standardowa"
            : "Standard Experience"),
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
    const index = bookings.findIndex(
      (b) => b.reference.toUpperCase() === reference.trim().toUpperCase(),
    );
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
    const index = bookings.findIndex(
      (b) => b.reference.toUpperCase() === reference.trim().toUpperCase(),
    );
    if (index === -1) return undefined;

    const current = bookings[index];
    if (tour) {
      const check = isDateAvailableForTour(
        tour,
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
