import type { DepartureHubSlug } from "@/types/domain";
import type { SupportedCurrency } from "@/lib/currency";
import type { ActiveLocale, SupportedLocale } from "@/config/locales";

export type BrandKey = "adaymore" | "tuniway" | "zayra";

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
  ActiveLocale,
  {
    tagline: string;
    workingBrandNote: string;
    demoDisclaimer: string;
    demoContactNotice: string;
    operatorRegion: string;
  }
> = {
  en: {
    tagline: "Make more of every day.",
    workingBrandNote:
      "adaymore is a preview platform for curated Mediterranean excursions and VIP journeys, prepared for local Tunisia excursion operator Zohajr.",
    demoDisclaimer:
      "Preview mode: illustrative schedules, seasonal availability, and prices remain subject to confirmation by our local Tunisia operator. Requests and bookings are saved only in your browser.",
    demoContactNotice:
      "Direct phone, email, and WhatsApp details will be published once confirmed by our local operator in Tunisia. Please use the preview inquiry form in the meantime.",
    operatorRegion: "Tunisia",
  },
  pl: {
    tagline: "Wykorzystaj każdy dzień w pełni.",
    workingBrandNote:
      "adaymore to platforma podglądowa z wyselekcjonowanymi wycieczkami po Tunezji i ofertami VIP, przygotowana dla lokalnego organizatora wycieczek w Tunezji — Zohajra.",
    demoDisclaimer:
      "Tryb podglądu: orientacyjne godziny, dostępność sezonowa i ceny wymagają potwierdzenia przez lokalnego organizatora w Tunezji. Zgłoszenia i rezerwacje zapisywane są wyłącznie w Twojej przeglądarce.",
    demoContactNotice:
      "Bezpośredni numer telefonu, adres e-mail oraz WhatsApp zostaną opublikowane po potwierdzeniu przez lokalnego organizatora w Tunezji. W międzyczasie skorzystaj z formularza zapytania.",
    operatorRegion: "Tunezja",
  },
};

export function getBrandCopy(locale: ActiveLocale = "en") {
  return BRAND_COPY_BY_LOCALE[locale] ?? BRAND_COPY_BY_LOCALE.en;
}

const DEFAULT_DEMO_DISCLAIMER = BRAND_COPY_BY_LOCALE.en.demoDisclaimer;

const DEFAULT_CONTACT_NOTICE = BRAND_COPY_BY_LOCALE.en.demoContactNotice;

const BRAND_PRESETS: Record<
  BrandKey,
  Omit<
    BrandConfig,
    | "key"
    | "supportEmail"
    | "supportPhone"
    | "whatsappNumber"
    | "hasConfiguredContact"
  >
> = {
  adaymore: {
    name: "adaymore",
    legalName: "adaymore Mediterranean Experiences",
    tagline: "Make more of every day.",
    workingBrandNote:
      "adaymore is a preview platform for curated Mediterranean excursions and VIP journeys, prepared for local Tunisia excursion operator Zohajr.",
    demoDisclaimer: DEFAULT_DEMO_DISCLAIMER,
    demoContactNotice: DEFAULT_CONTACT_NOTICE,
    domain: "adaymore.com",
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

export function resolveBrandConfig(key: BrandKey = "adaymore"): BrandConfig {
  const preset = BRAND_PRESETS[key] ?? BRAND_PRESETS.adaymore;
  const contacts = resolveContactChannels();
  return {
    key,
    ...preset,
    ...contacts,
  };
}

export const brandConfig: BrandConfig = resolveBrandConfig(
  (process.env.NEXT_PUBLIC_BRAND_KEY as BrandKey | undefined) ?? "adaymore",
);
