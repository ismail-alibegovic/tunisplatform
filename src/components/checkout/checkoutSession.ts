import { toVipTour } from "@/lib/inclusions";
import { z } from "zod";
import type { ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import type {
  DepartureHubSlug,
  PickupLocation,
  Tour,
  Traveller,
} from "@/types/domain";
import { tx } from "@/lib/i18n/catalog";

export const CHECKOUT_CUSTOMER_STORAGE_KEY = "adaymore_checkout_customer_v1";
export const CHECKOUT_CUSTOMER_DRAFT_STORAGE_KEY =
  "adaymore_checkout_customer_draft_v1";
export const CHECKOUT_PROGRESS_STORAGE_KEY = "adaymore_checkout_progress_v1";
export const CHECKOUT_TRAVELLERS_STORAGE_KEY =
  "adaymore_checkout_travellers_v1";

const LEGACY_CHECKOUT_CUSTOMER_KEY = "tunaya_checkout_customer_v1";
const LEGACY_CHECKOUT_CUSTOMER_DRAFT_KEY = "tunaya_checkout_customer_draft_v1";
const LEGACY_CHECKOUT_PROGRESS_KEY = "tunaya_checkout_progress_v1";

export type CheckoutPageStep = 1 | 2 | 3 | 4 | 5;

export function createCheckoutContactSchema(locale: ActiveLocale = "en") {
  const v = getMessages(locale).checkout.validation;
  return z.object({
    firstName: z.string().trim().min(1, v.firstNameRequired),
    lastName: z.string().trim().min(1, v.lastNameRequired),
    email: z.string().trim().email(v.emailInvalid),
    phone: z.string().trim().min(6, v.phoneRequired),
    whatsapp: z.string().trim().optional(),
    nationality: z
      .string()
      .trim()
      .min(
        2,
        tx(locale, "Country / nationality is required.", "Podaj kraj / narodowość."),
      ),
  });
}

export function createCheckoutPickupSchema(locale: ActiveLocale = "en") {
  const v = getMessages(locale).checkout.validation;
  return z.object({
    pickupHotel: z.string().trim().min(2, v.hotelRequired),
    leadTravellerNotes: z.string().trim().max(500).optional(),
    specialRequests: z.string().trim().max(1000).optional(),
  });
}

export function createCheckoutCustomerSchema(locale: ActiveLocale = "en") {
  return createCheckoutContactSchema(locale).merge(
    createCheckoutPickupSchema(locale),
  );
}

export const CheckoutCustomerSchema = createCheckoutCustomerSchema("en");

export type CheckoutContactInfo = z.infer<
  ReturnType<typeof createCheckoutContactSchema>
>;
export type CheckoutPickupInfo = z.infer<
  ReturnType<typeof createCheckoutPickupSchema>
>;
export type CheckoutCustomerInfo = z.infer<typeof CheckoutCustomerSchema>;
export type CheckoutCustomerDraft = Partial<CheckoutCustomerInfo>;

const CheckoutProgressSchema = z.object({
  step: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  maxReachableStep: z.union([
    z.literal(1),
    z.literal(2),
    z.literal(3),
    z.literal(4),
    z.literal(5),
  ]),
  tourSlug: z.string(),
});

export type CheckoutProgress = z.infer<typeof CheckoutProgressSchema>;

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

export function getSavedCheckoutTravellers(): Traveller[] {
  if (!hasBrowserStorage()) return [];
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_TRAVELLERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Traveller[]) : [];
  } catch {
    return [];
  }
}

export function saveCheckoutTravellers(travellers: Traveller[]): void {
  if (!hasBrowserStorage()) return;
  try {
    window.sessionStorage.setItem(
      CHECKOUT_TRAVELLERS_STORAGE_KEY,
      JSON.stringify(travellers),
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function getSavedCheckoutProgress(
  tourSlug: string,
): { step: CheckoutPageStep; maxReachableStep: CheckoutPageStep } | null {
  if (!hasBrowserStorage()) return null;
  try {
    const raw = readSessionItem(
      CHECKOUT_PROGRESS_STORAGE_KEY,
      LEGACY_CHECKOUT_PROGRESS_KEY,
    );
    if (!raw) return null;
    const parsed = CheckoutProgressSchema.safeParse(JSON.parse(raw));
    if (!parsed.success || parsed.data.tourSlug !== tourSlug) return null;
    return {
      step: parsed.data.step,
      maxReachableStep: parsed.data.maxReachableStep,
    };
  } catch {
    return null;
  }
}

export function saveCheckoutProgress(progress: CheckoutProgress): void {
  if (!hasBrowserStorage()) return;
  try {
    window.sessionStorage.setItem(
      CHECKOUT_PROGRESS_STORAGE_KEY,
      JSON.stringify(progress),
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function clearCheckoutProgress(): void {
  if (!hasBrowserStorage()) return;
  try {
    window.sessionStorage.removeItem(CHECKOUT_PROGRESS_STORAGE_KEY);
    window.sessionStorage.removeItem(LEGACY_CHECKOUT_PROGRESS_KEY);
  } catch {
    // Ignore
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

export function resolvePickupLocationsForOption(
  allPickups: PickupLocation[],
  citySlug: DepartureHubSlug,
  allowedIds: string[],
): PickupLocation[] {
  const cityPickups = allPickups.filter((loc) => loc.citySlug === citySlug);
  if (allowedIds.length === 0) return cityPickups;
  const matched = cityPickups.filter((loc) => allowedIds.includes(loc.id));
  return matched.length > 0 ? matched : cityPickups;
}
