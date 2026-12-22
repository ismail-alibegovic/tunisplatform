import { brandConfig } from "@/config/brand";
import { DEFAULT_COUNTRY_SLUG, getCountryBySlug } from "@/config/countries";
import type { PlannedTripItem } from "@/lib/availability";
import {
  SavedPlanSchema,
  TripPlanSchema,
  type SavedPlan,
  type TripPlan,
} from "@/lib/tripPlan";
import type {
  Booking,
  CheckoutDraft,
  CustomTripRequest,
  DepartureHubSlug,
  TransferRequest,
} from "@/types/domain";
import {
  BookingSchema,
  CheckoutDraftSchema,
  DEPARTURE_HUB_SLUGS,
} from "@/types/domain";

const STORAGE_KEYS = {
  savedTourSlugs: "adaymore_saved_tour_slugs_v1",
  savedCollectionSlugs: "adaymore_saved_collection_slugs_v1",
  preferredDepartureCity: "adaymore_preferred_departure_city_v1",
  preferredCountry: "adaymore_preferred_country_v1",
  bookings: "adaymore_bookings_v1",
  checkoutDraft: "adaymore_checkout_draft_v1",
  customTripQuotes: "adaymore_custom_trip_quotes_v1",
  plannedTripItems: "adaymore_planned_trip_items_v1",
  transferRequests: "adaymore_transfer_requests_v1",
  recentTourSlugs: "adaymore_recent_tour_slugs_v1",
  compareTourSlugs: "adaymore_compare_tour_slugs_v1",
  compareCircuitSlugs: "adaymore_compare_circuit_slugs_v1",
  stay: "adaymore_stay_v1",
  tripDraft: "adaymore_trip_draft_v1",
  savedPlans: "adaymore_saved_plans_v1",
  travelSeason: "adaymore_travel_season_v1",
  travelDates: "adaymore_travel_dates_v1",
} as const;

const LEGACY_STORAGE_KEYS = {
  savedTourSlugs: "tunaya_saved_tour_slugs_v1",
  savedCollectionSlugs: "tunaya_saved_collection_slugs_v1",
  preferredDepartureCity: "tunaya_preferred_departure_city_v1",
  bookings: "tunaya_bookings_v1",
  checkoutDraft: "tunaya_checkout_draft_v1",
  customTripQuotes: "tunaya_custom_trip_quotes_v1",
  plannedTripItems: "tunaya_planned_trip_items_v1",
  transferRequests: "tunaya_transfer_requests_v1",
} as const;

export const LEGACY_BOOKING_REFERENCE_MAP: Record<string, string> = {
  "TNY-2026-MON01": "DYT-2026-MON01",
  "TNY-2026-SAH02": "DYT-2026-SAH02",
  "TNY-2026-PVT03": "DYT-2026-VIP03",
  // The numbers from before the discoveryourtrip name.
  "ADM-2026-MON01": "DYT-2026-MON01",
  "ADM-2026-SAH02": "DYT-2026-SAH02",
  "ADM-2026-VIP03": "DYT-2026-VIP03",
};

export function resolveBookingReferenceAlias(reference: string): string {
  const normalized = reference.trim().toUpperCase();
  return LEGACY_BOOKING_REFERENCE_MAP[normalized] ?? normalized;
}

export const DEMO_SEED_BOOKINGS: Booking[] = [
  {
    id: "booking-demo-mon01",
    reference: "DYT-2026-MON01",
    countrySlug: "tunisia",
    tourSlug: "el-jem-kairouan-monastir-heritage",
    tourTitle: "El Jem Amphitheatre, Kairouan Great Mosque & Monastir Ribat",
    departureCitySlug: "monastir",
    variantId: "monastir-group",
    variantTitle: "Small-Group Coach & Certified Guide",
    tourType: "group",
    date: "2026-06-18",
    departureTime: "07:45",
    returnTime: "17:15",
    adults: 2,
    children: 0,
    infants: 0,
    pickupLocationId: "monastir-skanes-hotels",
    pickupHotel: "Iberostar Selection Kuriat Palace, Skanes",
    leadTraveller: {
      firstName: "Claire",
      lastName: "Bennett",
      email: "claire.bennett@example.test",
      phone: "+44 7700 900112",
      whatsapp: "+44 7700 900112",
      nationality: "United Kingdom",
      type: "adult",
    },
    travellers: [
      { firstName: "Claire", lastName: "Bennett", type: "adult" },
      { firstName: "Thomas", lastName: "Bennett", type: "adult" },
    ],
    pricingSummary: {
      basis: "per-person",
      currency: "EUR",
      isOnRequest: false,
      baseTotal: 118,
      discountAmount: 0,
      total: 118,
      adultsCount: 2,
      childrenCount: 0,
      infantsCount: 0,
    },
    payment: {
      id: "pay-demo-mon01",
      method: "deposit",
      mode: "deposit",
      currency: "EUR",
      depositPercentage: 30,
      totalAmount: 118,
      amountDueNow: 35.4,
      amountRemaining: 82.6,
      status: "deposit-paid",
      paidAt: "2026-05-12T09:15:00.000Z",
      transactionReference: "DEMO-TXN-MON01",
    },
    status: "confirmed",
    specialRequests: "Window seats preferred if available.",
    guidingLanguage: "en",
    createdAt: "2026-05-12T09:15:00.000Z",
    updatedAt: "2026-05-12T09:15:00.000Z",
    isDemoSeed: true,
  },
  {
    id: "booking-demo-sah02",
    reference: "DYT-2026-SAH02",
    countrySlug: "tunisia",
    tourSlug: "two-day-sahara-express",
    tourTitle: "2-Day Sahara Express: El Jem, Matmata, Douz Dunes & Chott El Jerid",
    departureCitySlug: "monastir",
    variantId: "mon-sah-grp",
    variantTitle: "2-Day Shared 4x4 / Coach Circuit + Hotel Night",
    tourType: "group",
    date: "2026-06-20",
    departureTime: "06:30",
    returnTime: "19:30 (+1 day)",
    adults: 2,
    children: 1,
    infants: 0,
    pickupLocationId: "monastir-marina-zone",
    pickupHotel: "Royal Thalassa Monastir",
    leadTraveller: {
      firstName: "Marek",
      lastName: "Kowalski",
      email: "marek.kowalski@example.test",
      phone: "+48 500 120 340",
      nationality: "Poland",
      type: "adult",
    },
    travellers: [
      { firstName: "Marek", lastName: "Kowalski", type: "adult" },
      { firstName: "Anna", lastName: "Kowalska", type: "adult" },
      { firstName: "Lukas", lastName: "Kowalski", type: "child", age: 9 },
    ],
    pricingSummary: {
      basis: "per-person",
      currency: "EUR",
      isOnRequest: false,
      baseTotal: 387.5,
      discountAmount: 0,
      total: 387.5,
      adultsCount: 2,
      childrenCount: 1,
      infantsCount: 0,
    },
    payment: {
      id: "pay-demo-sah02",
      method: "card",
      mode: "full",
      currency: "EUR",
      depositPercentage: 100,
      totalAmount: 387.5,
      amountDueNow: 387.5,
      amountRemaining: 0,
      status: "paid",
      paidAt: "2026-05-14T14:30:00.000Z",
      transactionReference: "DEMO-TXN-SAH02",
    },
    status: "confirmed",
    specialRequests: "Vegetarian dinner option for one adult at the hotel.",
    childAges: [9],
    guidingLanguage: "pl",
    createdAt: "2026-05-14T14:30:00.000Z",
    updatedAt: "2026-05-14T14:30:00.000Z",
    isDemoSeed: true,
  },
  {
    id: "booking-demo-vip03",
    reference: "DYT-2026-VIP03",
    countrySlug: "tunisia",
    tourSlug: "tunis-medina-carthage-sidi-bou-said",
    tourTitle: "VIP Tunis Medina, Carthage & Sidi Bou Saïd Cultural Day",
    departureCitySlug: "hammamet",
    variantId: "hammamet-private-vehicle",
    variantTitle: "VIP Experience",
    tourType: "private",
    date: "2026-07-04",
    departureTime: "08:00",
    returnTime: "17:15",
    adults: 4,
    children: 0,
    infants: 0,
    pickupLocationId: "hammamet-yasmine-marina",
    pickupHotel: "La Badira Hammamet",
    leadTraveller: {
      firstName: "Amira",
      lastName: "Hadzic",
      email: "amira.hadzic@example.test",
      phone: "+387 61 555 210",
      nationality: "Bosnia and Herzegovina",
      type: "adult",
    },
    travellers: [
      { firstName: "Amira", lastName: "Hadzic", type: "adult" },
      { firstName: "Emir", lastName: "Hadzic", type: "adult" },
      { firstName: "Selma", lastName: "Begovic", type: "adult" },
      { firstName: "Tarik", lastName: "Begovic", type: "adult" },
    ],
    pricingSummary: {
      basis: "per-person",
      currency: "EUR",
      isOnRequest: false,
      baseTotal: 360,
      discountAmount: 0,
      total: 360,
      adultsCount: 4,
      childrenCount: 0,
      infantsCount: 0,
    },
    payment: {
      id: "pay-demo-vip03",
      method: "pay-later",
      mode: "pay-later",
      currency: "EUR",
      depositPercentage: 0,
      totalAmount: 360,
      amountDueNow: 0,
      amountRemaining: 360,
      status: "pay-on-arrival",
      transactionReference: "DEMO-TXN-VIP03",
    },
    status: "pending-confirmation",
    specialRequests: "Extra time at Sidi Bou Saïd Café des Nattes.",
    guidingLanguage: "bs",
    locale: "en",
    experienceTierLabel: "VIP Experience",
    createdAt: "2026-05-18T11:05:00.000Z",
    updatedAt: "2026-05-18T11:05:00.000Z",
    isDemoSeed: true,
  },
];

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readJson<T>(key: string, fallback: T, legacyKey?: string): T {
  if (!isBrowser()) return fallback;
  try {
    const raw =
      window.localStorage.getItem(key) ??
      (legacyKey ? window.localStorage.getItem(legacyKey) : null);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota / privacy mode errors in browser
  }
}

export function getSavedTourSlugs(): string[] {
  return readJson<string[]>(
    STORAGE_KEYS.savedTourSlugs,
    [],
    LEGACY_STORAGE_KEYS.savedTourSlugs,
  );
}

export function setSavedTourSlugs(slugs: string[]): string[] {
  const unique = Array.from(new Set(slugs));
  writeJson(STORAGE_KEYS.savedTourSlugs, unique);
  return unique;
}

export function toggleSavedTourSlug(slug: string): {
  saved: boolean;
  slugs: string[];
} {
  const current = getSavedTourSlugs();
  const exists = current.includes(slug);
  const next = exists
    ? current.filter((item) => item !== slug)
    : [...current, slug];
  setSavedTourSlugs(next);
  return { saved: !exists, slugs: next };
}

/** A stored list of slugs, whatever an older version or a visitor left there. */
function readSlugs(key: string): string[] {
  const value = readJson<unknown>(key, []);
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export const MAX_RECENT_TOURS = 12;

/** Last excursions opened, newest first. */
export function getRecentTourSlugs(): string[] {
  return readSlugs(STORAGE_KEYS.recentTourSlugs);
}

export function setRecentTourSlugs(slugs: string[]): void {
  writeJson(
    STORAGE_KEYS.recentTourSlugs,
    [...new Set(slugs)].slice(0, MAX_RECENT_TOURS),
  );
}

export const MAX_COMPARE_TOURS = 3;

export function getCompareTourSlugs(): string[] {
  return readSlugs(STORAGE_KEYS.compareTourSlugs).slice(0, MAX_COMPARE_TOURS);
}

export function setCompareTourSlugs(slugs: string[]): void {
  writeJson(
    STORAGE_KEYS.compareTourSlugs,
    [...new Set(slugs)].slice(0, MAX_COMPARE_TOURS),
  );
}

/** Multi-day routes are weighed against each other, never against day trips. */
export function getCompareCircuitSlugs(): string[] {
  return readSlugs(STORAGE_KEYS.compareCircuitSlugs).slice(0, MAX_COMPARE_TOURS);
}

export function setCompareCircuitSlugs(slugs: string[]): void {
  writeJson(
    STORAGE_KEYS.compareCircuitSlugs,
    [...new Set(slugs)].slice(0, MAX_COMPARE_TOURS),
  );
}

/** Where the visitor is staying: a listed pickup area, a typed hotel, or both. */
export interface Stay {
  pickupId: string;
  hotel: string;
}

export const EMPTY_STAY: Stay = { pickupId: "", hotel: "" };

export function getStay(): Stay {
  const value = readJson<Partial<Stay> | null>(STORAGE_KEYS.stay, null);
  return {
    pickupId: typeof value?.pickupId === "string" ? value.pickupId : "",
    hotel: typeof value?.hotel === "string" ? value.hotel.slice(0, 120) : "",
  };
}

export function setStay(stay: Stay): void {
  writeJson(STORAGE_KEYS.stay, stay);
}

/** The plan being worked on. It survives a reload but is not a saved plan. */
export function getTripDraft(): TripPlan | null {
  const parsed = TripPlanSchema.safeParse(
    readJson<unknown>(STORAGE_KEYS.tripDraft, null),
  );
  return parsed.success ? parsed.data : null;
}

export function saveTripDraft(plan: TripPlan): void {
  writeJson(STORAGE_KEYS.tripDraft, plan);
}

export const MAX_SAVED_PLANS = 10;

export function getSavedPlans(): SavedPlan[] {
  const value = readJson<unknown>(STORAGE_KEYS.savedPlans, []);
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const parsed = SavedPlanSchema.safeParse(entry);
    return parsed.success ? [parsed.data] : [];
  });
}

export function setSavedPlans(plans: SavedPlan[]): void {
  writeJson(STORAGE_KEYS.savedPlans, plans.slice(0, MAX_SAVED_PLANS));
}

export function getSavedCollectionSlugs(): string[] {
  return readJson<string[]>(
    STORAGE_KEYS.savedCollectionSlugs,
    [],
    LEGACY_STORAGE_KEYS.savedCollectionSlugs,
  );
}

export function toggleSavedCollectionSlug(slug: string): {
  saved: boolean;
  slugs: string[];
} {
  const current = getSavedCollectionSlugs();
  const exists = current.includes(slug);
  const next = exists
    ? current.filter((item) => item !== slug)
    : [...current, slug];
  writeJson(STORAGE_KEYS.savedCollectionSlugs, Array.from(new Set(next)));
  return { saved: !exists, slugs: next };
}

export function getPreferredDepartureCity(): DepartureHubSlug {
  if (!isBrowser()) return brandConfig.primaryHubSlug;
  try {
    const stored =
      window.localStorage.getItem(STORAGE_KEYS.preferredDepartureCity) ??
      window.localStorage.getItem(LEGACY_STORAGE_KEYS.preferredDepartureCity);
    if (
      stored &&
      (DEPARTURE_HUB_SLUGS as readonly string[]).includes(stored)
    ) {
      return stored as DepartureHubSlug;
    }
  } catch {
    // ignore
  }
  return brandConfig.primaryHubSlug;
}

export function setPreferredDepartureCity(citySlug: DepartureHubSlug): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEYS.preferredDepartureCity, citySlug);
  } catch {
    // ignore
  }
}

export function getPreferredCountry(): string {
  if (!isBrowser()) return DEFAULT_COUNTRY_SLUG;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.preferredCountry);
    const country = getCountryBySlug(stored);
    if (country && country.status === "active") {
      return country.slug;
    }
  } catch {
    // ignore
  }
  return DEFAULT_COUNTRY_SLUG;
}

export function setPreferredCountry(countrySlug: string): void {
  if (!isBrowser()) return;
  try {
    const country = getCountryBySlug(countrySlug);
    if (country && country.status === "active") {
      window.localStorage.setItem(STORAGE_KEYS.preferredCountry, country.slug);
    }
  } catch {
    // ignore
  }
}

export function getStoredBookings(): Booking[] {
  if (!isBrowser()) return DEMO_SEED_BOOKINGS;
  const existing = readJson<unknown>(
    STORAGE_KEYS.bookings,
    null,
    LEGACY_STORAGE_KEYS.bookings,
  );
  if (!Array.isArray(existing)) {
    writeJson(STORAGE_KEYS.bookings, DEMO_SEED_BOOKINGS);
    return DEMO_SEED_BOOKINGS;
  }
  const migrated = migrateStoredBookings(existing);
  const needsPersist =
    migrated.length !== existing.length ||
    window.localStorage.getItem(STORAGE_KEYS.bookings) === null ||
    JSON.stringify(migrated) !== JSON.stringify(existing);
  if (needsPersist) {
    writeJson(STORAGE_KEYS.bookings, migrated);
  }
  return migrated;
}

/**
 * Optional extras were withdrawn from sale. A booking saved before that still
 * carries their charge inside its totals: read how much it was so the charge
 * can be taken out rather than silently kept.
 */
export function legacyExtrasTotal(entry: unknown): number {
  if (!entry || typeof entry !== "object") return 0;
  const record = entry as {
    pricingSummary?: { extrasTotal?: unknown };
    selectedExtras?: unknown;
  };
  const summary = record.pricingSummary?.extrasTotal;
  if (typeof summary === "number" && Number.isFinite(summary) && summary > 0) {
    return summary;
  }
  if (!Array.isArray(record.selectedExtras)) return 0;
  return record.selectedExtras.reduce((sum: number, item: unknown) => {
    const line = (item as { lineTotal?: unknown } | null)?.lineTotal;
    return typeof line === "number" && Number.isFinite(line) && line > 0 ? sum + line : sum;
  }, 0);
}

const roundCents = (value: number) => Math.round(value * 100) / 100;

/** The same booking with the withdrawn extras' charge taken out of every total. */
export function withoutLegacyExtras(booking: Booking, extras: number): Booking {
  const total =
    booking.pricingSummary.total === null
      ? null
      : Math.max(0, roundCents(booking.pricingSummary.total - extras));
  if (total === null) return booking;
  const paidInFull =
    booking.payment.mode === "full" && booking.payment.amountRemaining === 0;
  const dueNow = paidInFull
    ? total
    : Math.min(booking.payment.amountDueNow ?? 0, total);
  return {
    ...booking,
    pricingSummary: { ...booking.pricingSummary, total },
    payment: {
      ...booking.payment,
      totalAmount: total,
      amountDueNow: dueNow,
      amountRemaining: roundCents(Math.max(0, total - dueNow)),
    },
  };
}

/**
 * Browsers that used the earlier demo still hold bookings priced per vehicle or
 * with legacy non-50% child demo totals. Sample bookings are refreshed from the
 * seed; anything else that no longer matches the booking schema is dropped
 * instead of showing a stale price.
 */
export function migrateStoredBookings(stored: unknown[]): Booking[] {
  if (!Array.isArray(stored)) return [];
  const seeds = new Map(DEMO_SEED_BOOKINGS.map((b) => [b.id, b]));
  return stored.flatMap((entry) => {
    const parsed = BookingSchema.safeParse(entry);
    if (parsed.success) {
      parsed.data.reference = resolveBookingReferenceAlias(parsed.data.reference);
      const legacyExtras = legacyExtrasTotal(entry);
      if (legacyExtras > 0) {
        const seed = parsed.data.isDemoSeed ? seeds.get(parsed.data.id) : undefined;
        return [seed ?? withoutLegacyExtras(parsed.data, legacyExtras)];
      }
      const data = parsed.data;
      if (
        data.isDemoSeed &&
        data.id === "booking-demo-sah02" &&
        data.pricingSummary.baseTotal === 415 &&
        data.pricingSummary.total === 469
      ) {
        const seed = seeds.get("booking-demo-sah02")!;
        const nextTotal = seed.pricingSummary.total!;
        const isPaidMode =
          data.payment.mode === "full" && data.payment.amountRemaining === 0;
        return [
          {
            ...data,
            pricingSummary: {
              ...data.pricingSummary,
              baseTotal: seed.pricingSummary.baseTotal,
              total: nextTotal,
            },
            payment: {
              ...data.payment,
              totalAmount: nextTotal,
              amountDueNow: isPaidMode ? nextTotal : data.payment.amountDueNow,
            },
          },
        ];
      }
      return [data];
    }
    const id =
      entry && typeof entry === "object"
        ? (entry as { id?: unknown }).id
        : undefined;
    const seed = typeof id === "string" ? seeds.get(id) : undefined;
    return seed ? [seed] : [];
  });
}

export function saveStoredBookings(bookings: Booking[]): Booking[] {
  writeJson(STORAGE_KEYS.bookings, bookings);
  return bookings;
}

export function resetStoredBookingsToDemo(): Booking[] {
  writeJson(STORAGE_KEYS.bookings, DEMO_SEED_BOOKINGS);
  return DEMO_SEED_BOOKINGS;
}

export function getCheckoutDraft(): CheckoutDraft | null {
  const raw = readJson<unknown>(
    STORAGE_KEYS.checkoutDraft,
    null,
    LEGACY_STORAGE_KEYS.checkoutDraft,
  );
  if (!raw) return null;
  const parsed = CheckoutDraftSchema.safeParse(raw);
  if (!parsed.success) {
    clearCheckoutDraft();
    return null;
  }
  // Older drafts counted babies apart; every child up to 12 now pays the same.
  const { infants, children, childAges } = parsed.data;
  return {
    ...parsed.data,
    infants: 0,
    children: children + infants,
    childAges: [...childAges, ...Array.from({ length: infants }, () => 1)],
  };
}

export function saveCheckoutDraft(draft: CheckoutDraft): void {
  writeJson(STORAGE_KEYS.checkoutDraft, draft);
}

export function clearCheckoutDraft(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.checkoutDraft);
    window.localStorage.removeItem(LEGACY_STORAGE_KEYS.checkoutDraft);
  } catch {
    // ignore
  }
}

export function getStoredCustomTripQuotes(): CustomTripRequest[] {
  return readJson<CustomTripRequest[]>(
    STORAGE_KEYS.customTripQuotes,
    [],
    LEGACY_STORAGE_KEYS.customTripQuotes,
  );
}

export function saveCustomTripQuote(
  quote: CustomTripRequest,
): CustomTripRequest[] {
  const current = getStoredCustomTripQuotes();
  const next = [quote, ...current.filter((item) => item.id !== quote.id)];
  writeJson(STORAGE_KEYS.customTripQuotes, next);
  return next;
}

export function getPlannedTripItems(): PlannedTripItem[] {
  return readJson<PlannedTripItem[]>(
    STORAGE_KEYS.plannedTripItems,
    [],
    LEGACY_STORAGE_KEYS.plannedTripItems,
  );
}

export function savePlannedTripItems(
  items: PlannedTripItem[],
): PlannedTripItem[] {
  writeJson(STORAGE_KEYS.plannedTripItems, items);
  return items;
}

export function getTransferRequests(): TransferRequest[] {
  return readJson<TransferRequest[]>(
    STORAGE_KEYS.transferRequests,
    [],
    LEGACY_STORAGE_KEYS.transferRequests,
  );
}

export function saveTransferRequest(
  request: TransferRequest,
): TransferRequest[] {
  const current = getTransferRequests();
  const next = [
    request,
    ...current.filter((item) => item.reference !== request.reference),
  ];
  writeJson(STORAGE_KEYS.transferRequests, next);
  return next;
}

/** Fired in this tab when the season choice or the travel dates change. */
export const TRAVEL_SEASON_EVENT = "discoveryourtrip:travel-season";

function announceTravelSeason(): void {
  if (isBrowser()) window.dispatchEvent(new Event(TRAVEL_SEASON_EVENT));
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The season someone picked on the homepage, if they picked one. */
export function getTravelSeasonChoice(): string | null {
  const value = readJson<unknown>(STORAGE_KEYS.travelSeason, null);
  return typeof value === "string" ? value : null;
}

export function setTravelSeasonChoice(season: string | null): void {
  if (!isBrowser()) return;
  if (season === null) window.localStorage.removeItem(STORAGE_KEYS.travelSeason);
  else writeJson(STORAGE_KEYS.travelSeason, season);
  announceTravelSeason();
}

export interface TravelDates {
  from: string;
  /** Empty for a single day. */
  until: string;
}

/** The dates last searched for, so the homepage can follow the holiday. */
export function getTravelDates(): TravelDates | null {
  const value = readJson<Partial<TravelDates> | null>(STORAGE_KEYS.travelDates, null);
  if (!value || typeof value.from !== "string" || !ISO_DAY.test(value.from)) {
    return null;
  }
  return {
    from: value.from,
    until: typeof value.until === "string" && ISO_DAY.test(value.until) ? value.until : "",
  };
}

/**
 * New dates take over from an earlier season choice: the holiday is a better
 * guide than a tab picked before the dates were known.
 */
export function setTravelDates(dates: TravelDates): void {
  const current = getTravelDates();
  if (current?.from === dates.from && current.until === dates.until) return;
  writeJson(STORAGE_KEYS.travelDates, dates);
  if (isBrowser()) window.localStorage.removeItem(STORAGE_KEYS.travelSeason);
  announceTravelSeason();
}
