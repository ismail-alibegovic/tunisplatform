import type { DepartureHubSlug } from "@/types/domain";
import type { SupportedCurrency } from "@/lib/currency";
import type { SupportedLocale } from "@/config/locales";

export type BrandKey = "tunaya" | "tuniway" | "zayra";

export interface BrandConfig {
  key: BrandKey;
  name: string;
  legalName: string;
  tagline: string;
  workingBrandNote: string;
  demoDisclaimer: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  domain: string;
  primaryHubSlug: DepartureHubSlug;
  defaultLocale: SupportedLocale;
  defaultCurrency: SupportedCurrency;
  operatorRegion: string;
}

const BRAND_PRESETS: Record<BrandKey, Omit<BrandConfig, "key">> = {
  tunaya: {
    name: "Tunaya",
    legalName: "Tunaya Mediterranean Experiences",
    tagline: "Curated Tunisia Excursions & Private Journeys",
    workingBrandNote:
      "Tunaya is a temporary working brand configured for this platform preview. Brand identity, domain, and legal details can be swapped in one config file (e.g. to Tuniway or Zayra).",
    demoDisclaimer:
      "Platform preview: illustrated reference prices, departure windows, and bookings stored in your browser are for demonstration and remain subject to operator confirmation.",
    supportEmail: "concierge@tunaya.travel",
    supportPhone: "+216 73 000 410",
    whatsappNumber: "+21673000410",
    domain: "tunaya.travel",
    primaryHubSlug: "monastir",
    defaultLocale: "en",
    defaultCurrency: "EUR",
    operatorRegion: "Tunisia",
  },
  tuniway: {
    name: "Tuniway",
    legalName: "Tuniway Experiences Tunisia",
    tagline: "Curated Tunisia Excursions & Private Journeys",
    workingBrandNote: "Configured for Tuniway brand identity.",
    demoDisclaimer:
      "Platform preview: illustrated reference prices, departure windows, and bookings stored in your browser are for demonstration and remain subject to operator confirmation.",
    supportEmail: "concierge@tuniway.com",
    supportPhone: "+216 73 000 410",
    whatsappNumber: "+21673000410",
    domain: "tuniway.com",
    primaryHubSlug: "monastir",
    defaultLocale: "en",
    defaultCurrency: "EUR",
    operatorRegion: "Tunisia",
  },
  zayra: {
    name: "Zayra",
    legalName: "Zayra Tunisia Journeys",
    tagline: "Curated Tunisia Excursions & Private Journeys",
    workingBrandNote: "Configured for Zayra brand identity.",
    demoDisclaimer:
      "Platform preview: illustrated reference prices, departure windows, and bookings stored in your browser are for demonstration and remain subject to operator confirmation.",
    supportEmail: "concierge@zayra.travel",
    supportPhone: "+216 73 000 410",
    whatsappNumber: "+21673000410",
    domain: "zayra.travel",
    primaryHubSlug: "monastir",
    defaultLocale: "en",
    defaultCurrency: "EUR",
    operatorRegion: "Tunisia",
  },
};

export function resolveBrandConfig(key: BrandKey = "tunaya"): BrandConfig {
  const preset = BRAND_PRESETS[key] ?? BRAND_PRESETS.tunaya;
  return {
    key,
    ...preset,
  };
}

export const brandConfig: BrandConfig = resolveBrandConfig(
  (process.env.NEXT_PUBLIC_BRAND_KEY as BrandKey | undefined) ?? "tunaya",
);
