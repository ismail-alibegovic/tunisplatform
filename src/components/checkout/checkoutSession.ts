import { getVipPath, toVipTour } from "@/lib/inclusions";
import { z } from "zod";
import type {
  CheckoutDraft,
  DepartureHubSlug,
  Tour,
  TourVariant,
} from "@/types/domain";

export const CHECKOUT_CUSTOMER_STORAGE_KEY = "adaymore_checkout_customer_v1";
export const CHECKOUT_CUSTOMER_DRAFT_STORAGE_KEY =
  "adaymore_checkout_customer_draft_v1";
export const CHECKOUT_PROGRESS_STORAGE_KEY = "adaymore_checkout_progress_v1";
export const CHECKOUT_TRAVELLERS_STORAGE_KEY =
  "adaymore_checkout_travellers_v1";

const LEGACY_CHECKOUT_CUSTOMER_KEY = "tunaya_checkout_customer_v1";
const LEGACY_CHECKOUT_CUSTOMER_DRAFT_KEY = "tunaya_checkout_customer_draft_v1";
const LEGACY_CHECKOUT_PROGRESS_KEY = "tunaya_checkout_progress_v1";

const CheckoutCustomerSchema = z.object({
  firstName: z.string().trim().min(1),
  lastName: z.string().trim().min(1),
  email: z.string().trim().email(),
  phone: z.string().trim().min(6),
  whatsapp: z.string().trim().optional(),
  pickupHotel: z.string().trim(),
  specialRequests: z.string().trim().max(1500).optional(),
});

export type CheckoutCustomerInfo = z.infer<typeof CheckoutCustomerSchema>;
export type CheckoutCustomerDraft = Partial<CheckoutCustomerInfo>;

function hasBrowserStorage(): boolean {
  return (
    typeof window !== "undefined" && typeof window.sessionStorage !== "undefined"
  );
}

function readSessionItem(key: string, legacyKey?: string): string | null {
  if (!hasBrowserStorage()) return null;
  try {
    return (
      window.sessionStorage.getItem(key) ??
      (legacyKey ? window.sessionStorage.getItem(legacyKey) : null)
    );
  } catch {
    return null;
  }
}

export function getSavedCheckoutCustomer(): CheckoutCustomerInfo | null {
  if (!hasBrowserStorage()) return null;
  try {
    const raw = readSessionItem(
      CHECKOUT_CUSTOMER_STORAGE_KEY,
      LEGACY_CHECKOUT_CUSTOMER_KEY,
    );
    if (!raw) return null;
    const parsed = CheckoutCustomerSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveCheckoutCustomer(customer: CheckoutCustomerInfo): void {
  if (!hasBrowserStorage()) return;
  try {
    window.sessionStorage.setItem(
      CHECKOUT_CUSTOMER_STORAGE_KEY,
      JSON.stringify(customer),
    );
    window.sessionStorage.setItem(
      CHECKOUT_CUSTOMER_DRAFT_STORAGE_KEY,
      JSON.stringify(customer),
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function getSavedCheckoutCustomerDraft(): CheckoutCustomerDraft | null {
  if (!hasBrowserStorage()) return null;
  try {
    const raw = readSessionItem(
      CHECKOUT_CUSTOMER_DRAFT_STORAGE_KEY,
      LEGACY_CHECKOUT_CUSTOMER_DRAFT_KEY,
    );
    if (!raw) return getSavedCheckoutCustomer();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as CheckoutCustomerDraft;
  } catch {
    return null;
  }
}

export function saveCheckoutCustomerDraft(draft: CheckoutCustomerDraft): void {
  if (!hasBrowserStorage()) return;
  try {
    window.sessionStorage.setItem(
      CHECKOUT_CUSTOMER_DRAFT_STORAGE_KEY,
      JSON.stringify(draft),
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function clearCheckoutCustomer(): void {
  if (!hasBrowserStorage()) return;
  try {
    window.sessionStorage.removeItem(CHECKOUT_CUSTOMER_STORAGE_KEY);
    window.sessionStorage.removeItem(CHECKOUT_CUSTOMER_DRAFT_STORAGE_KEY);
    window.sessionStorage.removeItem(CHECKOUT_PROGRESS_STORAGE_KEY);
    window.sessionStorage.removeItem(CHECKOUT_TRAVELLERS_STORAGE_KEY);
    window.sessionStorage.removeItem(LEGACY_CHECKOUT_CUSTOMER_KEY);
    window.sessionStorage.removeItem(LEGACY_CHECKOUT_CUSTOMER_DRAFT_KEY);
    window.sessionStorage.removeItem(LEGACY_CHECKOUT_PROGRESS_KEY);
  } catch {
    // Ignore
  }
}

export function resolveTourAndSelection(
  tours: Tour[],
  tourSlug: string,
  departureCitySlug: DepartureHubSlug,
  variantId: string,
  /** Started in the VIP section: Standard packages do not exist for this booking. */
  vipOnly = false,
) {
  const found = tours.find((item) => item.slug === tourSlug);
  const tour = found && vipOnly ? toVipTour(found) : found;
  if (!tour) return null;

  const departureOption =
    tour.departureOptions.find(
      (opt) => opt.citySlug === departureCitySlug && opt.isAvailable,
    ) ??
    tour.departureOptions.find((opt) => opt.isAvailable) ??
    tour.departureOptions[0];

  if (!departureOption) return null;

  const variant =
    departureOption.variants.find((v) => v.id === variantId) ??
    departureOption.variants[0];

  if (!variant) return null;

  return { tour, departureOption, variant };
}

/** Opens the booking on the excursion's page: the panel, or on a phone its sheet. */
export const BOOKING_HASH = "#book";

/** The excursion's page the trip was chosen on, with the choice filled in; a VIP booking goes back to the VIP section. */
export function bookingChoiceHref(draft: CheckoutDraft, variant: TourVariant): string {
  const page = draft.vipOnly ? getVipPath(draft.tourSlug) : `/tours/${draft.tourSlug}`;
  return `${page}?${bookingChoiceQuery(draft, variant)}${BOOKING_HASH}`;
}

/** The trip as chosen, in the form the excursion's page reads from its address. */
export function bookingChoiceQuery(draft: CheckoutDraft, variant: TourVariant): string {
  const query = new URLSearchParams({
    city: draft.departureCitySlug,
    date: draft.date,
    adults: String(draft.adults),
    children: String(draft.children),
    tier: variant.tourType === "private" ? "vip" : "standard",
    option: variant.id,
  });
  if (draft.pickupHotelId) query.set("hotel", draft.pickupHotelId);
  else if (draft.pickupHotel.trim()) query.set("hotelName", draft.pickupHotel.trim());
  if (draft.pickupSession) query.set("session", draft.pickupSession);
  return query.toString();
}
