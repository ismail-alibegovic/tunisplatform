import type { DepartureHubSlug } from "@/types/domain";
import type { SupportedCurrency } from "@/lib/currency";
import type { ActiveLocale, InlineLocale, SupportedLocale } from "@/config/locales";
import { pickLocalized } from "@/lib/i18n/catalog";

export type BrandKey = "discover-your-trip" | "tuniway" | "zayra";

export interface BrandConfig {
  key: BrandKey;
  name: string;
  legalName: string;
  tagline: string;
  workingBrandNote: string;
  demoDisclaimer: string;
  supportEmail: string | null;
  supportPhone: string | null;
  whatsappNumber: string | null;
  hasConfiguredContact: boolean;
  demoContactNotice: string;
  domain: string;
  primaryHubSlug: DepartureHubSlug;
  defaultLocale: SupportedLocale;
  defaultCurrency: SupportedCurrency;
  operatorRegion: string;
  /**
   * Facts only the operator can supply. Each stays null, and nothing is shown,
   * until it is set in the environment for the deployment.
   */
  operatorCredentials: OperatorCredentials;
}

export interface OperatorCredentials {
  /** Registered company name of the Tunisian operator. */
  legalEntity: string | null;
  /** Tourism licence or registration number, as issued. */
  licence: string | null;
  /** Insurer and policy for professional liability. */
  insurance: string | null;
}

export function resolveOperatorCredentials(
  env: Record<string, string | undefined> = process.env,
): OperatorCredentials {
  return {
    legalEntity: readOptionalEnv(env.NEXT_PUBLIC_OPERATOR_LEGAL_ENTITY),
    licence: readOptionalEnv(env.NEXT_PUBLIC_OPERATOR_LICENCE),
    insurance: readOptionalEnv(env.NEXT_PUBLIC_OPERATOR_INSURANCE),
  };
}

function readOptionalEnv(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function resolveContactChannels(): Pick<
  BrandConfig,
  "supportEmail" | "supportPhone" | "whatsappNumber" | "hasConfiguredContact"
> {
  const supportEmail = readOptionalEnv(process.env.NEXT_PUBLIC_CONTACT_EMAIL);
  const supportPhone = readOptionalEnv(process.env.NEXT_PUBLIC_CONTACT_PHONE);
  const whatsappNumber = readOptionalEnv(
    process.env.NEXT_PUBLIC_CONTACT_WHATSAPP,
  );
  return {
    supportEmail,
    supportPhone,
    whatsappNumber,
    hasConfiguredContact: Boolean(
      supportEmail || supportPhone || whatsappNumber,
    ),
  };
}

const BRAND_COPY_BY_LOCALE: Record<
  InlineLocale,
  {
    tagline: string;
    workingBrandNote: string;
    demoDisclaimer: string;
    demoContactNotice: string;
    operatorRegion: string;
    /** Stands where the agency's phone, email and address will be. */
    contactPlaceholder: string;
  }
> = {
  en: {
    tagline: "Make more of every day.",
    workingBrandNote:
      "Discover Your Trip is a preview platform for curated Mediterranean excursions and VIP journeys, prepared with a local excursion team in Tunisia.",
    demoDisclaimer:
      "Preview mode: illustrative schedules, seasonal availability, and prices remain subject to confirmation by our local Tunisia operator. Requests and bookings are saved only in your browser.",
    demoContactNotice:
      "Direct phone, email, and WhatsApp details will be published once confirmed by our local operator in Tunisia. Please use the preview inquiry form in the meantime.",
    operatorRegion: "Tunisia",
    contactPlaceholder: "[PLACEHOLDER: agency phone, email and address]",
  },
  pl: {
    tagline: "Wykorzystaj każdy dzień w pełni.",
    workingBrandNote:
      "Discover Your Trip to platforma podglądowa z wyselekcjonowanymi wycieczkami po Tunezji i ofertami VIP, przygotowana z lokalnym zespołem organizującym wycieczki w Tunezji.",
    demoDisclaimer:
      "Tryb podglądu: orientacyjne godziny, dostępność sezonowa i ceny wymagają potwierdzenia przez lokalnego organizatora w Tunezji. Zgłoszenia i rezerwacje zapisywane są wyłącznie w Twojej przeglądarce.",
    demoContactNotice:
      "Bezpośredni numer telefonu, adres e-mail oraz WhatsApp zostaną opublikowane po potwierdzeniu przez lokalnego organizatora w Tunezji. W międzyczasie skorzystaj z formularza zapytania.",
    operatorRegion: "Tunezja",
    contactPlaceholder: "[DO UZUPEŁNIENIA: telefon, e-mail i adres biura]",
  },
};

export function getBrandCopy(locale: ActiveLocale = "en") {
  return pickLocalized(BRAND_COPY_BY_LOCALE, locale);
}

const DEFAULT_DEMO_DISCLAIMER = BRAND_COPY_BY_LOCALE.en.demoDisclaimer;

const DEFAULT_CONTACT_NOTICE = BRAND_COPY_BY_LOCALE.en.demoContactNotice;

/**
 * Address used in links, the sitemap and structured data until the domain of the
 * new brand is registered; NEXT_PUBLIC_SITE_DOMAIN replaces it per deployment.
 */
const PREVIOUS_DOMAIN = "adaymore.com";

const BRAND_PRESETS: Record<
  BrandKey,
  Omit<
    BrandConfig,
    | "key"
    | "supportEmail"
    | "supportPhone"
    | "whatsappNumber"
    | "hasConfiguredContact"
    | "operatorCredentials"
  >
> = {
  "discover-your-trip": {
    name: "Discover Your Trip",
    legalName: "Discover Your Trip",
    tagline: "Make more of every day.",
    workingBrandNote:
      "Discover Your Trip is a preview platform for curated Mediterranean excursions and VIP journeys, prepared with a local excursion team in Tunisia.",
    demoDisclaimer: DEFAULT_DEMO_DISCLAIMER,
    demoContactNotice: DEFAULT_CONTACT_NOTICE,
    domain: process.env.NEXT_PUBLIC_SITE_DOMAIN?.trim() || PREVIOUS_DOMAIN,
    primaryHubSlug: "monastir",
    defaultLocale: "en",
    defaultCurrency: "EUR",
    operatorRegion: "Tunisia",
  },
  tuniway: {
    name: "Tuniway",
    legalName: "Tuniway Experiences Tunisia",
    tagline: "Curated Tunisia Excursions & VIP Journeys",
    workingBrandNote:
      "Preview platform for local Tunisia excursions and VIP journeys.",
    demoDisclaimer: DEFAULT_DEMO_DISCLAIMER,
    demoContactNotice: DEFAULT_CONTACT_NOTICE,
    domain: "tuniway.com",
    primaryHubSlug: "monastir",
    defaultLocale: "en",
    defaultCurrency: "EUR",
    operatorRegion: "Tunisia",
  },
  zayra: {
    name: "Zayra",
    legalName: "Zayra Tunisia Journeys",
    tagline: "Curated Tunisia Excursions & VIP Journeys",
    workingBrandNote:
      "Preview platform for local Tunisia excursions and VIP journeys.",
    demoDisclaimer: DEFAULT_DEMO_DISCLAIMER,
    demoContactNotice: DEFAULT_CONTACT_NOTICE,
    domain: "zayra.travel",
    primaryHubSlug: "monastir",
    defaultLocale: "en",
    defaultCurrency: "EUR",
    operatorRegion: "Tunisia",
  },
};

export function resolveBrandConfig(key: BrandKey = "discover-your-trip"): BrandConfig {
  const preset = BRAND_PRESETS[key] ?? BRAND_PRESETS["discover-your-trip"];
  const contacts = resolveContactChannels();
  return {
    key,
    ...preset,
    ...contacts,
    // Read one by one: Next.js only inlines NEXT_PUBLIC_ values it can see.
    operatorCredentials: resolveOperatorCredentials({
      NEXT_PUBLIC_OPERATOR_LEGAL_ENTITY:
        process.env.NEXT_PUBLIC_OPERATOR_LEGAL_ENTITY,
      NEXT_PUBLIC_OPERATOR_LICENCE: process.env.NEXT_PUBLIC_OPERATOR_LICENCE,
      NEXT_PUBLIC_OPERATOR_INSURANCE: process.env.NEXT_PUBLIC_OPERATOR_INSURANCE,
    }),
  };
}

export const brandConfig: BrandConfig = resolveBrandConfig(
  (process.env.NEXT_PUBLIC_BRAND_KEY as BrandKey | undefined) ?? "discover-your-trip",
);
