import { z } from "zod";
import type { DepartureHubSlug, PickupLocation, Tour } from "@/types/domain";

export const CHECKOUT_CUSTOMER_STORAGE_KEY = "tunaya_checkout_customer_v1";

export const CheckoutCustomerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().email("Please enter a valid email address"),
  phone: z
    .string()
    .trim()
    .min(6, "Phone number is required (at least 6 characters)"),
  whatsapp: z.string().trim().optional(),
  nationality: z.string().trim().min(2, "Country / nationality is required"),
  pickupHotel: z
    .string()
    .trim()
    .min(2, "Hotel name or pickup address is required"),
  leadTravellerNotes: z.string().trim().max(500).optional(),
  specialRequests: z.string().trim().max(1000).optional(),
});

export type CheckoutCustomerInfo = z.infer<typeof CheckoutCustomerSchema>;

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
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function clearCheckoutCustomer(): void {
  if (!hasBrowserStorage()) return;
  try {
    window.sessionStorage.removeItem(CHECKOUT_CUSTOMER_STORAGE_KEY);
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
