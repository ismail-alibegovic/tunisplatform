import { z } from "zod";
import type { ActiveLocale } from "@/config/locales";
import { getMessages } from "@/lib/i18n";
import type { DepartureHubSlug, PickupLocation, Tour } from "@/types/domain";

export const CHECKOUT_CUSTOMER_STORAGE_KEY = "tunaya_checkout_customer_v1";
export const CHECKOUT_CUSTOMER_DRAFT_STORAGE_KEY =
  "tunaya_checkout_customer_draft_v1";
export const CHECKOUT_PROGRESS_STORAGE_KEY = "tunaya_checkout_progress_v1";

export function createCheckoutCustomerSchema(locale: ActiveLocale = "en") {
  const v = getMessages(locale).checkout.validation;
  const isPl = locale === "pl";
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
        isPl
          ? "Podaj kraj / narodowość."
          : "Country / nationality is required",
      ),
    pickupHotel: z.string().trim().min(2, v.hotelRequired),
    leadTravellerNotes: z.string().trim().max(500).optional(),
    specialRequests: z.string().trim().max(1000).optional(),
  });
}

export const CheckoutCustomerSchema = createCheckoutCustomerSchema("en");

export type CheckoutCustomerInfo = z.infer<typeof CheckoutCustomerSchema>;
export type CheckoutCustomerDraft = Partial<CheckoutCustomerInfo>;

const CheckoutProgressSchema = z.object({
  step: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  maxReachableStep: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  tourSlug: z.string(),
});

export type CheckoutProgress = z.infer<typeof CheckoutProgressSchema>;

function hasBrowserStorage(): boolean {
  return (
    typeof window !== "undefined" && typeof window.sessionStorage !== "undefined"
  );
}

export function getSavedCheckoutCustomer(): CheckoutCustomerInfo | null {
  if (!hasBrowserStorage()) return null;
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_CUSTOMER_STORAGE_KEY);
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
    const raw = window.sessionStorage.getItem(
      CHECKOUT_CUSTOMER_DRAFT_STORAGE_KEY,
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

export function getSavedCheckoutProgress(
  tourSlug: string,
): { step: 1 | 2 | 3; maxReachableStep: 1 | 2 | 3 } | null {
  if (!hasBrowserStorage()) return null;
  try {
    const raw = window.sessionStorage.getItem(CHECKOUT_PROGRESS_STORAGE_KEY);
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
  } catch {
    // Ignore
  }
}

export function resolveTourAndSelection(
  tours: Tour[],
  tourSlug: string,
  departureCitySlug: DepartureHubSlug,
  variantId: string,
) {
  const tour = tours.find((item) => item.slug === tourSlug);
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
