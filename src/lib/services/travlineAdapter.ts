import type {
  Booking,
  CustomTripRequest,
  DepartureHubSlug,
} from "@/types/domain";

export interface TravlineReservationPayload {
  externalReference: string;
  productCode: string;
  departureHub: DepartureHubSlug;
  serviceDate: string;
  variantCode: string;
  pax: {
    adults: number;
    children: number;
    infants: number;
  };
  pickupHotel: string;
  leadGuest: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
  };
  currency: string;
  totalAmount: number | null;
  amountCollected: number | null;
  paymentMode: "full" | "deposit" | "pay-later";
  extras: {
    code: string;
    quantity: number;
    amount: number;
  }[];
  notes?: string;
}

export interface TravlineSyncReceipt {
  synced: boolean;
  provider: "mock-travline" | "travline-api";
  travlineReservationId: string;
  syncedAt: string;
  status: "queued" | "acknowledged" | "failed";
}

export interface TravlineAvailabilitySlot {
  productCode: string;
  departureHub: DepartureHubSlug;
  date: string;
  remainingSeats: number | null;
  instantConfirmation: boolean;
}

export interface TravlineAdapter {
  syncBooking(booking: Booking): Promise<TravlineSyncReceipt>;
  syncCustomQuoteLead(quote: CustomTripRequest): Promise<TravlineSyncReceipt>;
  checkLiveAvailability(
    tourSlug: string,
    departureHub: DepartureHubSlug,
    date: string,
  ): Promise<TravlineAvailabilitySlot>;
}

export function mapBookingToTravlinePayload(
  booking: Booking,
): TravlineReservationPayload {
  return {
    externalReference: booking.reference,
    productCode: booking.tourSlug,
    departureHub: booking.departureCitySlug,
    serviceDate: booking.date,
    variantCode: booking.variantId,
    pax: {
      adults: booking.adults,
      children: booking.children,
      infants: booking.infants,
    },
    pickupHotel: booking.pickupHotel,
    leadGuest: {
      firstName: booking.leadTraveller.firstName,
      lastName: booking.leadTraveller.lastName,
      email: booking.leadTraveller.email,
      phone: booking.leadTraveller.phone,
    },
    currency: booking.pricingSummary.currency,
    totalAmount: booking.pricingSummary.total,
    amountCollected: booking.payment.amountDueNow,
    paymentMode: booking.payment.mode,
    extras: booking.selectedExtras.map((extra) => ({
      code: extra.extraId,
      quantity: extra.quantity,
      amount: extra.lineTotal,
    })),
    notes: booking.specialRequests,
  };
}

export class MockTravlineAdapter implements TravlineAdapter {
  async syncBooking(booking: Booking): Promise<TravlineSyncReceipt> {
    const payload = mapBookingToTravlinePayload(booking);
    return {
      synced: true,
      provider: "mock-travline",
      travlineReservationId: `TRV-${payload.externalReference}`,
      syncedAt: new Date().toISOString(),
      status: "acknowledged",
    };
  }

  async syncCustomQuoteLead(
    quote: CustomTripRequest,
  ): Promise<TravlineSyncReceipt> {
    return {
      synced: true,
      provider: "mock-travline",
      travlineReservationId: `TRV-LEAD-${quote.reference ?? Date.now()}`,
      syncedAt: new Date().toISOString(),
      status: "queued",
    };
  }

  async checkLiveAvailability(
    tourSlug: string,
    departureHub: DepartureHubSlug,
    date: string,
  ): Promise<TravlineAvailabilitySlot> {
    return {
      productCode: tourSlug,
      departureHub,
      date,
      remainingSeats: null,
      instantConfirmation: true,
    };
  }
}

export const travlineAdapter: TravlineAdapter = new MockTravlineAdapter();
